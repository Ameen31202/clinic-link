import { pool, query } from '../db.js';
import { uuid, sha256, randomToken } from '../utils.js';
import { clientIp } from '../middleware/rateLimit.js';
import logger from '../logger.js';
import { redis } from '../redis.js';

export async function ensureUserSessionsTable() {
  await query(`CREATE TABLE IF NOT EXISTS user_sessions (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    refresh_token_hash VARCHAR(255) NOT NULL,
    ip_address VARCHAR(64) NULL,
    user_agent VARCHAR(500) NULL,
    expires_at DATETIME NOT NULL,
    revoked_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_user_sessions_user (user_id),
    KEY idx_user_sessions_token (refresh_token_hash),
    CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  async function ignoreDuplicateColumn(work) {
    try { await work(); } catch (error) {
      if (!['ER_DUP_FIELDNAME', 'ER_CANT_DROP_FIELD_OR_KEY', 'ER_DUP_KEYNAME'].includes(error.code)) throw error;
    }
  }

  await ignoreDuplicateColumn(() => query(`ALTER TABLE user_sessions ADD COLUMN last_seen_at DATETIME NULL AFTER created_at`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE user_sessions ADD COLUMN revoked_reason VARCHAR(120) NULL AFTER revoked_at`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE user_sessions ADD COLUMN session_fingerprint VARCHAR(128) NULL AFTER user_agent`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE user_sessions ADD INDEX idx_user_sessions_token (refresh_token_hash)`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE user_sessions ADD INDEX idx_user_sessions_expires (expires_at, revoked_at)`));
}

export function sessionFingerprint(req) {
  const userAgent = String(req?.headers?.['user-agent'] || '').slice(0, 500);
  return sha256(`${clientIp(req)}|${userAgent}`);
}

export async function createSession(userId, req = null) {
  const token = `cl1.${randomToken(64)}`;
  const id = uuid();
  const sessionDays = Math.max(1, Math.min(Number(process.env.SESSION_DAYS || 30), 90));
  await ensureUserSessionsTable();
  await query(
    `INSERT INTO user_sessions (id, user_id, refresh_token_hash, ip_address, user_agent, session_fingerprint, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY))`,
    [
      id,
      userId,
      sha256(token),
      req ? clientIp(req).slice(0, 64) : null,
      req ? String(req.headers['user-agent'] || '').slice(0, 500) : null,
      req ? sessionFingerprint(req) : null,
      sessionDays,
    ]
  );

  // Cache session in Redis for fast auth lookups (if configured)
  try {
    const tokenHash = sha256(token);
    if (redis) {
      const exSeconds = Math.max(1, sessionDays) * 24 * 60 * 60;
      await redis.set(`session:${tokenHash}`, JSON.stringify({ id, user_id: userId }), 'EX', exSeconds);
    }
  } catch (err) {
    logger.error({ err }, 'Redis set session error');
  }

  return token;
}

export async function getAuthUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  await ensureUserSessionsTable();

  const tokenHash = sha256(token);

  // Try redis cache first
  try {
    if (redis) {
      const cached = await redis.get(`session:${tokenHash}`);
      if (cached) {
        let parsed = null;
        try { parsed = JSON.parse(cached); } catch (e) { parsed = null; }
        if (parsed?.id) {
          const rows = await query(
            `SELECT u.*, s.id AS session_id
             FROM user_sessions s
             JOIN users u ON u.id = s.user_id
             WHERE s.id = ?
               AND s.revoked_at IS NULL
               AND s.expires_at > UTC_TIMESTAMP()
               AND u.status = 'active'
             LIMIT 1`,
            [parsed.id]
          );
          const user = rows[0] || null;
          if (user?.session_id) {
            await query('UPDATE user_sessions SET last_seen_at = UTC_TIMESTAMP() WHERE id = ?', [user.session_id]).catch(() => undefined);
          }
          if (user) return user;
          // Stale cache -> remove
          await redis.del(`session:${tokenHash}`).catch(() => undefined);
        }
      }
    }
  } catch (err) {
    console.error('Redis get session error:', err && err.message ? err.message : err);
  }

  // Fallback to DB lookup by refresh token hash
  const rows = await query(
    `SELECT u.*, s.id AS session_id
     FROM user_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.refresh_token_hash = ?
       AND s.revoked_at IS NULL
       AND s.expires_at > UTC_TIMESTAMP()
       AND u.status = 'active'
     LIMIT 1`,
    [tokenHash]
  );
  const user = rows[0] || null;
  if (user?.session_id) {
    await query('UPDATE user_sessions SET last_seen_at = UTC_TIMESTAMP() WHERE id = ?', [user.session_id]).catch(() => undefined);
  }
  return user;
}
