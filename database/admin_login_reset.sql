USE clinic_link;

INSERT INTO users (id, full_name, email, phone, password_hash, global_role, status, email_verified_at)
VALUES (
  'user-admin-owner',
  'مالك المنصة',
  'owner@cliniclink.app',
  '+9647700000000',
  'scrypt$v2$16384$8$1$0123456789abcdef0123456789abcdef0123456789abcdef$a76330d416c5a708d8b5f729012216062976dd180bbd2c94fe365bdf79dc788f9ac4d5caa7e1f07b9f6e110a7eff4ad3ca0195eece4621f726c1374311fb847f',
  'super_admin',
  'active',
  UTC_TIMESTAMP()
)
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  global_role = 'super_admin',
  status = 'active',
  email_verified_at = COALESCE(email_verified_at, UTC_TIMESTAMP());

CREATE TABLE IF NOT EXISTS user_sessions (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  user_id CHAR(36) NOT NULL,
  refresh_token_hash VARCHAR(255) NOT NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(500) NULL,
  session_fingerprint VARCHAR(128) NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  revoked_reason VARCHAR(120) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_user_sessions_user (user_id),
  KEY idx_user_sessions_token (refresh_token_hash),
  KEY idx_user_sessions_expires (expires_at, revoked_at),
  CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
