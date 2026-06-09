-- Clinic Link - Session Records Upgrade
-- Adds: sessions, session_attachments, session_templates tables
-- For: dental, psychotherapy, physiotherapy, nutrition, cosmetic clinics

USE clinic_link;
SET NAMES utf8mb4;

-- =========================================================
-- Sessions: complete session records per patient
-- =========================================================

CREATE TABLE IF NOT EXISTS sessions (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  patient_id CHAR(36) NOT NULL,
  doctor_id CHAR(36) NULL,
  appointment_id CHAR(36) NULL,
  session_number INT UNSIGNED NOT NULL DEFAULT 1,
  session_date DATETIME NOT NULL,
  session_type VARCHAR(120) NOT NULL DEFAULT 'consultation',
  duration_minutes SMALLINT UNSIGNED NULL,
  status ENUM('scheduled','in_progress','completed','cancelled','no_show','postponed') NOT NULL DEFAULT 'scheduled',
  chief_complaint TEXT NULL,
  clinical_notes TEXT NULL,
  diagnosis TEXT NULL,
  procedures_performed TEXT NULL,
  medications TEXT NULL,
  recommendations TEXT NULL,
  treatment_plan TEXT NULL,
  sessions_required INT UNSIGNED NULL,
  sessions_completed INT UNSIGNED NULL,
  next_visit_date DATETIME NULL,
  follow_up_notes TEXT NULL,
  cost DECIMAL(12,2) NULL,
  amount_paid DECIMAL(12,2) NULL,
  amount_remaining DECIMAL(12,2) NULL,
  payment_method ENUM('cash','card','bank_transfer','other') NULL,
  doctor_signature VARCHAR(1000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sessions_clinic_patient (clinic_id, patient_id, session_date),
  KEY idx_sessions_clinic_doctor (clinic_id, doctor_id, session_date),
  KEY idx_sessions_patient (patient_id, session_number),
  KEY idx_sessions_status (clinic_id, status, session_date),
  KEY idx_sessions_appointment (appointment_id),
  KEY idx_sessions_next_visit (clinic_id, next_visit_date),
  CONSTRAINT fk_sessions_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_sessions_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  CONSTRAINT fk_sessions_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
  CONSTRAINT fk_sessions_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- Session Attachments: images, x-rays, lab results, PDFs
-- =========================================================

CREATE TABLE IF NOT EXISTS session_attachments (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  session_id CHAR(36) NOT NULL,
  file_url VARCHAR(1000) NOT NULL,
  file_type ENUM('before_after_image','xray','lab_result','pdf','document','photo','other') NOT NULL DEFAULT 'other',
  file_name VARCHAR(255) NULL,
  description VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_session_attachments_session (session_id, file_type),
  CONSTRAINT fk_session_attachments_session FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- Session Templates: reusable diagnosis/treatment templates
-- =========================================================

CREATE TABLE IF NOT EXISTS session_templates (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  name VARCHAR(220) NOT NULL,
  session_type VARCHAR(120) NOT NULL DEFAULT 'consultation',
  diagnosis TEXT NULL,
  procedures_performed TEXT NULL,
  medications TEXT NULL,
  recommendations TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_session_templates_clinic (clinic_id, is_active),
  CONSTRAINT fk_session_templates_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- Update clinicIdByEntity safe tables (handled in code)
-- =========================================================

-- Add session-related notification template
INSERT IGNORE INTO notification_templates (id, clinic_id, template_key, channel, name, description, trigger_event, delay_minutes, body, variables, is_active)
SELECT 
  CONCAT('tpl-session-reminder-', c.id),
  c.id,
  'tpl-session-reminder',
  'whatsapp',
  'تذكير بالجلسة القادمة',
  'يُرسل قبل الجلسة القادمة للمريض',
  'appointment_reminder_24h',
  -1440,
  'تذكير 🔔\n\nمرحبًا {patient_name}،\n\nلديك جلسة قادمة:\n📅 {date} — الساعة {time}\n🏥 {clinic_name}\n👨‍⚕️ {doctor_name}\n📋 نوع الجلسة: {session_type}\n\n📌 يرجى إحضار التقارير السابقة إن وجدت.\n\nللإلغاء أو التأجيل، تواصل معنا على: {clinic_phone}',
  JSON_ARRAY('patient_name','date','time','clinic_name','doctor_name','session_type','clinic_phone'),
  1
FROM clinics c WHERE c.status = 'active';

-- =========================================================
-- Demo session data for clinic-001
-- =========================================================

INSERT IGNORE INTO sessions (
  id, clinic_id, patient_id, doctor_id, appointment_id, session_number, session_date, session_type, duration_minutes, status,
  chief_complaint, clinical_notes, diagnosis, procedures_performed, medications, recommendations,
  treatment_plan, sessions_required, sessions_completed, next_visit_date, follow_up_notes,
  cost, amount_paid, amount_remaining, payment_method
) VALUES
('ses-001','clinic-001','pat-001','doc-003','apt-001',1,'2024-12-20 09:00:00','كشف أسنان',30,'completed',
 'ألم في الضرس السفلي الأيمن','تورم خفيف في اللثة، حساسية للبرودة','تسوس ضرس العقل','فحص سريري + أشعة بانوراما','مسكنات الألم حسب الحاجة','مراجعة بعد أسبوع لتحديد خطة العلاج',
 'خلع ضرس العقل + حشوة تجميلية',3,1,'2024-12-27 09:00:00','المريض يخاف من البنج، يفضل التخدير الموضعي',
 50000,50000,0,'cash'),

('ses-002','clinic-001','pat-002','doc-002','apt-002',1,'2024-12-20 10:30:00','جلسة ليزر',45,'completed',
 'تصبغات في الوجه وآثار حب الشباب','بشرة دهنية، مسام واسعة، تصبغات بنية في الخدين','تصبغات ما بعد الالتهاب + مسام واسعة','جلسة ليزر فراكشنال + peeling كيميائي','كريم ترطيب + واقي شمس SPF 50','تجنب التعرض المباشر للشمس ٤٨ ساعة',
 '٤ جلسات ليزر + العناية المنزلية',4,1,'2025-01-03 10:30:00','استخدمي الواقي يوميًا حتى داخل المنزل',
 125000,125000,0,'card'),

('ses-003','clinic-001','pat-003','doc-003','apt-003',1,'2024-12-20 11:00:00','تنظيف أسنان',30,'completed',
 'تراكم جير على الأسنان الأمامية','جير متوسط على الأسنان السفلى، لثة سليمة','التهاب لثة خفيف','تنظيف جير + تلميع بالفلورايد','غسول فم مطهر','تنظيف كل ٦ أشهر',
 'تنظيف دوري + تعليمات نظافة فموية',2,1,'2025-01-17 11:00:00','فرشاة أسنان كهربائية أنصح بها',
 35000,35000,0,'cash'),

('ses-004','clinic-001','pat-004','doc-004','apt-004',1,'2024-12-20 08:30:00','تحاليل مخبرية',20,'completed',
 'فحص دوري شامل','عامة جيدة، ضغط طبيعي','فحص دوري سنوي','سحب دم + تحاليل شاملة','لا يوجد','مراجعة النتائج بعد ٤٨ ساعة',
 'فحص دوري كل سنة',1,1,NULL,'النتائج ستُرسل عبر الواتساب',
 75000,75000,0,'cash'),

('ses-005','clinic-001','pat-005','doc-006','apt-005',1,'2024-12-20 09:30:00','كشف طبي',30,'completed',
 'صداع متكرر وإرهاق','ضغط دم 130/85، نبض 78، وزن زائد 5 كجم','ارتفاع ضغط دم خفيف + إرهاق مزمن','فحص سريري + نصائح غذائية','لا يوجد','تقليل الملح + ممارسة رياضة يومية ٣٠ دقيقة',
 'متابعة شهرية + تحاليل هرمونات',3,1,'2025-01-20 09:30:00','سجل ضغط الدم يوميًا في المنزل',
 40000,40000,0,'cash'),

('ses-006','clinic-001','pat-001','doc-003',NULL,2,'2024-12-27 09:00:00','حشوة تجميلية',45,'scheduled',
 NULL,NULL,NULL,NULL,NULL,NULL,
 NULL,NULL,NULL,NULL,NULL,
 65000,0,65000,NULL);

-- Session attachments demo
INSERT IGNORE INTO session_attachments (id, session_id, file_url, file_type, file_name, description) VALUES
('att-001','ses-002','https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=400&h=400&fit=crop','before_after_image','before_laser.jpg','صورة قبل جلسة الليزر'),
('att-002','ses-003','https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=400&h=400&fit=crop','xray','xray_panorama.jpg','أشعة بانوراما'),
('att-003','ses-004','https://images.unsplash.com/photo-1579154204601-01588f351e67?w=400&h=400&fit=crop','lab_result','lab_report.pdf','تقرير التحاليل المخبرية');

-- Session templates demo
INSERT IGNORE INTO session_templates (id, clinic_id, name, session_type, diagnosis, procedures_performed, medications, recommendations) VALUES
('tpl-001','clinic-001','تنظيف أسنان دوري','تنظيف أسنان','التهاب لثة خفيف','تنظيف جير + تلميع','غسول فم مطهر','تنظيف كل ٦ أشهر'),
('tpl-002','clinic-001','حشوة تجميلية','حشوة أسنان','تسوس سطحي','حشوة تجميلية composite','مسكن عند الحاجة','تجنب المضغ على الجانب المُعالج ٢٤ ساعة'),
('tpl-003','clinic-001','جلسة ليزر تصبغات','ليزر','تصبغات ما بعد الالتهاب','ليزر Q-switch + peeling','كريم تفتيح + واقي شمس','تجنب الشمس ٤٨ ساعة'),
('tpl-004','clinic-001','حقن بوتوكس','حقن تجميلية','تجاعيد جبين وجوانب العين','حقن بوتوكس','لا يوجد','عدم الاستلقاء ٤ ساعات + عدم تدليك المنطقة'),
('tpl-005','clinic-001','زراعة أسنان','جراحة أسنان','فقدان ضرس','زراعة implant','مضاد حيوي + مسكن','غسل الفم بالمطهر + نظام غذائي ناعم أسبوع');
