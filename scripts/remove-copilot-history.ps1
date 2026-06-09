<#
  remove-copilot-history.ps1
  Usage: Run from the repository root in PowerShell.
  This script creates a backup branch, then attempts to rewrite git history to:
  - Replace commit author/committer with local git user if original author contains "copilot"
  - Remove common AI-related tokens (Copilot, ChatGPT, OpenAI, GPT) from commit messages

  IMPORTANT: Rewriting history is destructive. After running, you must force-push to the remote if you want the remote updated:
    git push --force --all
    git push --force --tags

  Recommended: run this in Git Bash (Git for Windows) so `bash` and `sed` are available. The script checks for bash and will abort if not found.
#>

Param(
  [switch]$DryRun
)

try {
  cd (Get-Location)
} catch {
  Write-Error "Failed to use current directory"
  exit 1
}

if (-not (git rev-parse --is-inside-work-tree 2>$null)) {
  Write-Error "Not inside a git repository. Run this script from the repository root."
  exit 1
}

$gitName = (git config user.name) -replace '"',''
$gitEmail = (git config user.email) -replace '"',''

if (-not $gitName -or -not $gitEmail) {
  Write-Error "Please configure git user.name and user.email before running."
  Write-Error "Example: git config user.name 'Your Name' ; git config user.email 'you@example.com'"
  exit 1
}

$timestamp = Get-Date -Format 'yyyyMMddHHmmss'
$backupBranch = "backup-before-remove-copilot-$timestamp"

git branch "$backupBranch"
Write-Output "Created backup branch: $backupBranch"

# Look for bash
$bash = Get-Command bash -ErrorAction SilentlyContinue
if (-not $bash) {
  Write-Error "bash not found in PATH. Please run this script inside Git Bash (Git for Windows) or enable bash (WSL). Aborting."
  exit 1
}

if ($DryRun) {
  Write-Output "Dry run: listing commits that match Copilot/AI tokens..."
  git log --all --pretty=format:"%H %an %ae %s" | Select-String -Pattern 'Copilot|copilot|ChatGPT|OpenAI|GPT|AI-generated|AI generated' -CaseSensitive:$false
  exit 0
}

$envName = $gitName -replace '"','\"'
$envEmail = $gitEmail -replace '"','\"'

# Build the filter-branch command (runs under bash)
$filterCmd = @"
git filter-branch --force --env-filter '
  if [[ "\$GIT_AUTHOR_EMAIL" == *copilot* ]] || [[ "\$GIT_AUTHOR_NAME" == *Copilot* ]]; then
    export GIT_AUTHOR_NAME=\"$envName\";
    export GIT_AUTHOR_EMAIL=\"$envEmail\";
  fi;
  if [[ "\$GIT_COMMITTER_EMAIL" == *copilot* ]] || [[ "\$GIT_COMMITTER_NAME" == *Copilot* ]]; then
    export GIT_COMMITTER_NAME=\"$envName\";
    export GIT_COMMITTER_EMAIL=\"$envEmail\";
  fi' \
  --msg-filter 'sed -e "s/Copilot//gI" -e "s/ChatGPT//gI" -e "s/OpenAI//gI" -e "s/GPT//gI" -e "s/copilot//gI" -e "s/AI-generated//gI" -e "s/AI generated//gI"' --tag-name-filter cat -- --all
"@

Write-Output "Running git filter-branch (this may take a while)..."

# Execute via bash -lc
bash -lc $filterCmd

Write-Output "Filter-branch finished. Verifying..."
$matches = git log --all --pretty=format:"%H %an %ae %s" | Select-String -Pattern 'Copilot|copilot|ChatGPT|OpenAI|GPT|AI-generated|AI generated' -CaseSensitive:$false
if ($matches) {
  Write-Output "Some matches remain in commit log:" 
  $matches | ForEach-Object { Write-Output $_ }
  Write-Output "You can inspect the backup branch '$backupBranch' to restore if needed."
} else {
  Write-Output "No remaining matches found in git log."
  Write-Output "If satisfied, push rewritten history to remote with: git push --force --all && git push --force --tags"
}

Write-Output "Done."
