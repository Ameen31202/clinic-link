import { query } from '../db.js';
import { ignoreDuplicateColumn } from '../auth/helpers.js';

export async function ensureWhatsAppSchema() {
  await ignoreDuplicateColumn(() => query(`ALTER TABLE notification_logs ADD COLUMN provider_response JSON NULL AFTER error_message`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE notification_logs ADD COLUMN attempts INT UNSIGNED NOT NULL DEFAULT 0 AFTER provider_response`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE notification_logs ADD COLUMN last_attempt_at DATETIME NULL AFTER attempts`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE notification_logs ADD COLUMN idempotency_key VARCHAR(180) NULL AFTER provider_message_id`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE notification_logs ADD UNIQUE KEY uq_notification_logs_idempotency (idempotency_key)`));
  await ignoreDuplicateColumn(() => query(`ALTER TABLE notification_channels ADD COLUMN webhook_verify_token VARCHAR(255) NULL AFTER api_key_ciphertext`));
}
