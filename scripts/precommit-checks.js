#!/usr/bin/env node
import { execSync } from 'child_process';
import fs from 'fs';

function getStagedFiles() {
  try {
    const out = execSync('git diff --cached --name-only --diff-filter=ACM', { encoding: 'utf8' });
    return out.split(/\r?\n/).filter(Boolean);
  } catch (err) {
    return [];
  }
}

const patterns = [
  /(?:^|\W)(?:API_KEY|APIKEY|APP_SECRET|APP_ENCRYPTION_KEY|DB_PASSWORD|SMTP_PASS|ACCESS_TOKEN|AUTH_TOKEN|PRIVATE_KEY|WHATSAPP_WEBHOOK_VERIFY_TOKEN)(?:$|\W)/i,
];

const files = getStagedFiles();
let found = false;
for (const f of files) {
  if (!fs.existsSync(f) || fs.lstatSync(f).isDirectory()) continue;
  const content = fs.readFileSync(f, 'utf8');
  for (const pat of patterns) {
    if (pat.test(content)) {
      console.error(`Potential secret found in ${f} matching ${pat}`);
      found = true;
    }
  }
}
if (found) {
  console.error('Commit aborted — possible secrets found. Remove them or move to environment variables.');
  process.exit(1);
}
process.exit(0);
