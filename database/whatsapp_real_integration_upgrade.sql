USE clinic_link;

SET @schema_name = DATABASE();

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE notification_logs ADD COLUMN provider_response JSON NULL AFTER error_message',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'notification_logs' AND column_name = 'provider_response'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE notification_logs ADD COLUMN attempts INT UNSIGNED NOT NULL DEFAULT 0 AFTER provider_response',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'notification_logs' AND column_name = 'attempts'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE notification_logs ADD COLUMN last_attempt_at DATETIME NULL AFTER attempts',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'notification_logs' AND column_name = 'last_attempt_at'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE notification_logs ADD COLUMN idempotency_key VARCHAR(180) NULL AFTER provider_message_id',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'notification_logs' AND column_name = 'idempotency_key'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'CREATE UNIQUE INDEX uq_notification_logs_idempotency ON notification_logs (idempotency_key)',
    'SELECT 1')
  FROM information_schema.statistics
  WHERE table_schema = @schema_name AND table_name = 'notification_logs' AND index_name = 'uq_notification_logs_idempotency'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE notification_channels ADD COLUMN webhook_verify_token VARCHAR(255) NULL AFTER api_key_ciphertext',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'notification_channels' AND column_name = 'webhook_verify_token'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
