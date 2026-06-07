USE clinic_link;

CREATE TABLE IF NOT EXISTS email_delivery_logs (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NULL,
  purpose ENUM('signup','login','password_reset','booking_verification','booking_confirmed','appointment_reminder','queue_called','custom') NOT NULL DEFAULT 'custom',
  recipient VARCHAR(190) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  status ENUM('pending','sent','failed','skipped') NOT NULL DEFAULT 'pending',
  provider_message_id VARCHAR(255) NULL,
  error_message VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_email_logs_recipient (recipient, created_at),
  KEY idx_email_logs_clinic (clinic_id, created_at),
  CONSTRAINT fk_email_logs_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
