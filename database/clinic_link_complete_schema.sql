-- Clinic Link - Complete MySQL 8 schema
-- Generated from the uploaded React/Vite clinic project.
-- Covers: clinics, owners/staff, subscriptions, doctors, services, appointments,
-- OTP/QR booking, patients, reviews, landing-page content, WhatsApp templates/logs,
-- live queue display, uploads/media, admin/audit logs, and analytics views.

CREATE DATABASE IF NOT EXISTS clinic_link
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE clinic_link;

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- =========================================================
-- 1) Platform users, auth helpers, and clinic membership
-- =========================================================

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NULL,
  password_hash VARCHAR(255) NULL,
  avatar_url VARCHAR(1000) NULL,
  global_role ENUM('patient','clinic_owner','clinic_staff','doctor','admin','super_admin') NOT NULL DEFAULT 'patient',
  status ENUM('active','inactive','suspended','deleted') NOT NULL DEFAULT 'active',
  email_verified_at DATETIME NULL,
  phone_verified_at DATETIME NULL,
  last_login_at DATETIME NULL,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_phone (phone),
  KEY idx_users_role_status (global_role, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_otps (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  user_id CHAR(36) NULL,
  email VARCHAR(190) NULL,
  phone VARCHAR(40) NULL,
  purpose ENUM('signup','login','password_reset','booking_verification','phone_verify','email_verify') NOT NULL,
  channel ENUM('email','sms','whatsapp') NOT NULL,
  code_hash VARCHAR(255) NOT NULL,
  attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  max_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 5,
  expires_at DATETIME NOT NULL,
  verified_at DATETIME NULL,
  consumed_at DATETIME NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_auth_otps_user (user_id),
  KEY idx_auth_otps_lookup (email, phone, purpose, expires_at),
  CONSTRAINT fk_auth_otps_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

-- =========================================================
-- 2) Reference data: countries, cities, specialties, plans
-- =========================================================

CREATE TABLE IF NOT EXISTS countries (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name_ar VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  iso2 CHAR(2) NOT NULL,
  phone_code VARCHAR(10) NOT NULL,
  currency_code CHAR(3) NOT NULL DEFAULT 'IQD',
  currency_symbol VARCHAR(20) NOT NULL DEFAULT 'د.ع',
  PRIMARY KEY (id),
  UNIQUE KEY uq_countries_iso2 (iso2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cities (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  country_id SMALLINT UNSIGNED NOT NULL,
  name_ar VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cities_country_name (country_id, name_ar),
  CONSTRAINT fk_cities_country FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS specialties (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name_ar VARCHAR(160) NOT NULL,
  name_en VARCHAR(160) NULL,
  type ENUM('clinic','doctor','both') NOT NULL DEFAULT 'both',
  icon VARCHAR(80) NULL,
  is_custom TINYINT(1) NOT NULL DEFAULT 0,
  created_by_user_id CHAR(36) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_specialties_name_ar (name_ar),
  KEY idx_specialties_type (type),
  CONSTRAINT fk_specialties_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sub_specialties (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  specialty_id INT UNSIGNED NOT NULL,
  name_ar VARCHAR(160) NOT NULL,
  name_en VARCHAR(160) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sub_specialties (specialty_id, name_ar),
  CONSTRAINT fk_sub_specialties_specialty FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscription_plans (
  id VARCHAR(40) NOT NULL,
  name_ar VARCHAR(120) NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  monthly_price_iqd DECIMAL(12,2) NOT NULL DEFAULT 0,
  description_ar VARCHAR(500) NULL,
  max_doctors INT UNSIGNED NULL,
  max_bookings_per_month INT UNSIGNED NULL,
  supports_content TINYINT(1) NOT NULL DEFAULT 0,
  supports_queue TINYINT(1) NOT NULL DEFAULT 0,
  supports_multi_branch TINYINT(1) NOT NULL DEFAULT 0,
  supports_payments TINYINT(1) NOT NULL DEFAULT 0,
  features JSON NULL,
  limitations JSON NULL,
  is_highlighted TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 3) Clinics, members, settings, working hours, social links
-- =========================================================

CREATE TABLE IF NOT EXISTS clinics (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  owner_id CHAR(36) NOT NULL,
  name VARCHAR(220) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  specialty_id INT UNSIGNED NULL,
  specialty_text VARCHAR(220) NULL,
  country_id SMALLINT UNSIGNED NULL,
  city_id INT UNSIGNED NULL,
  city VARCHAR(120) NOT NULL,
  address VARCHAR(500) NULL,
  phone VARCHAR(40) NULL,
  email VARCHAR(190) NULL,
  description TEXT NULL,
  hero_title VARCHAR(300) NULL,
  hero_subtitle VARCHAR(800) NULL,
  about_text TEXT NULL,
  logo_url VARCHAR(1000) NULL,
  cover_url VARCHAR(1000) NULL,
  timezone VARCHAR(80) NOT NULL DEFAULT 'Asia/Baghdad',
  status ENUM('pending','active','inactive','frozen','suspended','deleted') NOT NULL DEFAULT 'active',
  subscription_plan VARCHAR(40) NOT NULL DEFAULT 'trial',
  subscription_start DATETIME NULL,
  subscription_end DATETIME NULL,
  booking_enabled TINYINT(1) NOT NULL DEFAULT 1,
  public_profile_enabled TINYINT(1) NOT NULL DEFAULT 1,
  search_visible TINYINT(1) NOT NULL DEFAULT 1,
  rating_avg DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  rating_count INT UNSIGNED NOT NULL DEFAULT 0,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clinics_slug (slug),
  KEY idx_clinics_owner (owner_id),
  KEY idx_clinics_city_status (city, status),
  KEY idx_clinics_specialty (specialty_id),
  KEY idx_clinics_plan (subscription_plan),
  CONSTRAINT fk_clinics_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_clinics_specialty FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE SET NULL,
  CONSTRAINT fk_clinics_country FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE SET NULL,
  CONSTRAINT fk_clinics_city FOREIGN KEY (city_id) REFERENCES cities(id) ON DELETE SET NULL,
  CONSTRAINT fk_clinics_plan FOREIGN KEY (subscription_plan) REFERENCES subscription_plans(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_members (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  role ENUM('owner','admin','manager','doctor','receptionist','staff','billing') NOT NULL DEFAULT 'staff',
  permissions JSON NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  invited_by_user_id CHAR(36) NULL,
  invited_at DATETIME NULL,
  accepted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clinic_members_user (clinic_id, user_id),
  KEY idx_clinic_members_user (user_id),
  KEY idx_clinic_members_role (clinic_id, role),
  CONSTRAINT fk_clinic_members_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_clinic_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_clinic_members_invited_by FOREIGN KEY (invited_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_working_hours (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  clinic_id CHAR(36) NOT NULL,
  day_of_week ENUM('sunday','monday','tuesday','wednesday','thursday','friday','saturday') NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  start_time TIME NOT NULL DEFAULT '09:00:00',
  end_time TIME NOT NULL DEFAULT '17:00:00',
  break_start TIME NULL,
  break_end TIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clinic_working_day (clinic_id, day_of_week),
  CONSTRAINT fk_clinic_working_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT chk_clinic_working_time CHECK (end_time > start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_social_links (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  clinic_id CHAR(36) NOT NULL,
  platform ENUM('whatsapp','telegram','instagram','facebook','google_maps','waze','website','tiktok','youtube','x') NOT NULL,
  label VARCHAR(120) NULL,
  url VARCHAR(1000) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clinic_social_platform (clinic_id, platform),
  CONSTRAINT fk_clinic_social_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_settings (
  clinic_id CHAR(36) NOT NULL,
  appointment_slot_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  booking_window_days SMALLINT UNSIGNED NOT NULL DEFAULT 7,
  require_booking_otp TINYINT(1) NOT NULL DEFAULT 1,
  demo_otp_enabled TINYINT(1) NOT NULL DEFAULT 0,
  demo_otp_code VARCHAR(12) NULL,
  auto_confirm_bookings TINYINT(1) NOT NULL DEFAULT 1,
  allow_patient_cancellation TINYINT(1) NOT NULL DEFAULT 1,
  cancellation_cutoff_hours SMALLINT UNSIGNED NOT NULL DEFAULT 4,
  default_language ENUM('ar','en') NOT NULL DEFAULT 'ar',
  theme JSON NULL,
  queue_settings JSON NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (clinic_id),
  CONSTRAINT fk_clinic_settings_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 4) Media and landing-page/content editor
-- =========================================================

CREATE TABLE IF NOT EXISTS media_assets (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NULL,
  uploaded_by_user_id CHAR(36) NULL,
  type ENUM('logo','cover','doctor_avatar','gallery','content_image','document','other') NOT NULL DEFAULT 'other',
  storage_provider ENUM('local','s3','cloudinary','supabase','external_url') NOT NULL DEFAULT 'external_url',
  url VARCHAR(1000) NOT NULL,
  file_name VARCHAR(255) NULL,
  mime_type VARCHAR(120) NULL,
  size_bytes BIGINT UNSIGNED NULL,
  width INT UNSIGNED NULL,
  height INT UNSIGNED NULL,
  alt_text VARCHAR(255) NULL,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_media_clinic_type (clinic_id, type),
  CONSTRAINT fk_media_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_media_uploader FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_content_pages (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  page_key VARCHAR(80) NOT NULL DEFAULT 'home',
  title VARCHAR(220) NULL,
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  version INT UNSIGNED NOT NULL DEFAULT 1,
  last_saved_at DATETIME NULL,
  published_at DATETIME NULL,
  created_by_user_id CHAR(36) NULL,
  updated_by_user_id CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_content_page (clinic_id, page_key, version),
  KEY idx_content_pages_clinic_status (clinic_id, status),
  CONSTRAINT fk_content_pages_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_content_pages_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_content_pages_updater FOREIGN KEY (updated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_content_blocks (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  page_id CHAR(36) NOT NULL,
  block_key VARCHAR(120) NOT NULL,
  type ENUM('hero','about','services','doctors','reviews','contact','faq','gallery','custom_html','map') NOT NULL,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_content_block_key (page_id, block_key),
  KEY idx_content_blocks_order (page_id, is_visible, sort_order),
  CONSTRAINT fk_content_blocks_page FOREIGN KEY (page_id) REFERENCES clinic_content_pages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content_posts (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  author_user_id CHAR(36) NULL,
  type ENUM('article','faq','guide','announcement') NOT NULL DEFAULT 'article',
  title VARCHAR(300) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  excerpt VARCHAR(700) NULL,
  body_html MEDIUMTEXT NOT NULL,
  cover_image_url VARCHAR(1000) NULL,
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  published_at DATETIME NULL,
  seo_title VARCHAR(300) NULL,
  seo_description VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_content_posts_clinic_slug (clinic_id, slug),
  KEY idx_content_posts_clinic_type (clinic_id, type, status),
  CONSTRAINT fk_content_posts_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_content_posts_author FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content_post_tags (
  post_id CHAR(36) NOT NULL,
  tag VARCHAR(80) NOT NULL,
  PRIMARY KEY (post_id, tag),
  CONSTRAINT fk_content_post_tags_post FOREIGN KEY (post_id) REFERENCES content_posts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 5) Services, doctors, schedules, and doctor-service mapping
-- =========================================================

CREATE TABLE IF NOT EXISTS services (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  name VARCHAR(220) NOT NULL,
  type ENUM('consultation','followup','lab','xray','procedure','other') NOT NULL DEFAULT 'consultation',
  description TEXT NULL,
  price_range VARCHAR(120) NULL,
  price_min_iqd DECIMAL(12,2) NULL,
  price_max_iqd DECIMAL(12,2) NULL,
  duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  icon VARCHAR(80) NOT NULL DEFAULT 'Stethoscope',
  sort_order INT NOT NULL DEFAULT 0,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_services_clinic_active (clinic_id, is_active),
  KEY idx_services_type (clinic_id, type),
  CONSTRAINT fk_services_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT chk_services_price CHECK (price_max_iqd IS NULL OR price_min_iqd IS NULL OR price_max_iqd >= price_min_iqd)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctors (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  user_id CHAR(36) NULL,
  name VARCHAR(220) NOT NULL,
  specialty_id INT UNSIGNED NULL,
  specialty VARCHAR(180) NOT NULL,
  bio TEXT NULL,
  avatar_url VARCHAR(1000) NULL,
  rating_avg DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  rating_count INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('available','busy','offline','frozen') NOT NULL DEFAULT 'available',
  next_available DATETIME NULL,
  room_number VARCHAR(40) NULL,
  display_order INT NOT NULL DEFAULT 0,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_doctors_clinic_status (clinic_id, status),
  KEY idx_doctors_specialty (clinic_id, specialty),
  KEY idx_doctors_user (user_id),
  CONSTRAINT fk_doctors_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_doctors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_doctors_specialty FOREIGN KEY (specialty_id) REFERENCES specialties(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctor_sub_specialties (
  doctor_id CHAR(36) NOT NULL,
  sub_specialty_id INT UNSIGNED NULL,
  name VARCHAR(180) NOT NULL,
  PRIMARY KEY (doctor_id, name),
  KEY idx_doctor_sub_specialty_id (sub_specialty_id),
  CONSTRAINT fk_doctor_subs_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  CONSTRAINT fk_doctor_subs_sub FOREIGN KEY (sub_specialty_id) REFERENCES sub_specialties(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctor_certifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  doctor_id CHAR(36) NOT NULL,
  certification VARCHAR(300) NOT NULL,
  issuer VARCHAR(180) NULL,
  issued_at DATE NULL,
  expires_at DATE NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_doctor_certifications_doctor (doctor_id),
  CONSTRAINT fk_doctor_certifications_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctor_services (
  doctor_id CHAR(36) NOT NULL,
  service_id CHAR(36) NOT NULL,
  custom_price_iqd DECIMAL(12,2) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (doctor_id, service_id),
  KEY idx_doctor_services_service (service_id),
  CONSTRAINT fk_doctor_services_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  CONSTRAINT fk_doctor_services_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctor_schedule_slots (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  doctor_id CHAR(36) NOT NULL,
  day_of_week ENUM('sunday','monday','tuesday','wednesday','thursday','friday','saturday') NOT NULL,
  start_time TIME NOT NULL DEFAULT '09:00:00',
  end_time TIME NOT NULL DEFAULT '17:00:00',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  slot_duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  max_patients_per_slot SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_doctor_schedule_day (doctor_id, day_of_week),
  CONSTRAINT fk_doctor_schedule_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  CONSTRAINT chk_doctor_schedule_time CHECK (end_time > start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS doctor_time_off (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  doctor_id CHAR(36) NOT NULL,
  clinic_id CHAR(36) NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  reason VARCHAR(300) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_doctor_time_off_doctor (doctor_id, start_at, end_at),
  CONSTRAINT fk_time_off_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  CONSTRAINT fk_time_off_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT chk_time_off_range CHECK (end_at > start_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 6) Patients, appointments, OTP verification, QR receipts, reviews
-- =========================================================

CREATE TABLE IF NOT EXISTS patients (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  full_name VARCHAR(220) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  normalized_phone VARCHAR(40) NOT NULL,
  email VARCHAR(190) NULL,
  gender ENUM('male','female','other','unknown') NOT NULL DEFAULT 'unknown',
  birth_date DATE NULL,
  address VARCHAR(500) NULL,
  notes TEXT NULL,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_patients_clinic_phone (clinic_id, normalized_phone),
  KEY idx_patients_clinic_name (clinic_id, full_name),
  KEY idx_patients_email (email),
  CONSTRAINT fk_patients_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS appointments (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  patient_id CHAR(36) NULL,
  patient_name VARCHAR(220) NOT NULL,
  patient_phone VARCHAR(40) NOT NULL,
  patient_email VARCHAR(190) NULL,
  service_id CHAR(36) NULL,
  doctor_id CHAR(36) NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NULL,
  appointment_date DATE GENERATED ALWAYS AS (DATE(start_at)) STORED,
  status ENUM('pending','confirmed','checked_in','in_queue','called','in_consultation','completed','cancelled','rescheduled','no_show') NOT NULL DEFAULT 'pending',
  qr_token VARCHAR(120) NOT NULL,
  reference_number VARCHAR(80) NOT NULL,
  otp_verified_at DATETIME NULL,
  booking_channel ENUM('website','dashboard','phone','whatsapp','walk_in','admin') NOT NULL DEFAULT 'website',
  notes TEXT NULL,
  cancellation_reason VARCHAR(500) NULL,
  cancelled_at DATETIME NULL,
  rescheduled_from_appointment_id CHAR(36) NULL,
  created_by_user_id CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_appointments_reference (reference_number),
  UNIQUE KEY uq_appointments_qr (qr_token),
  KEY idx_appointments_clinic_datetime (clinic_id, start_at),
  KEY idx_appointments_doctor_datetime (doctor_id, start_at),
  KEY idx_appointments_patient (patient_id),
  KEY idx_appointments_status_date (clinic_id, status, appointment_date),
  CONSTRAINT fk_appointments_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_rescheduled_from FOREIGN KEY (rescheduled_from_appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_appointments_time CHECK (end_at IS NULL OR end_at > start_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS appointment_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_id CHAR(36) NOT NULL,
  old_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  changed_by_user_id CHAR(36) NULL,
  reason VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appointment_history_appointment (appointment_id, created_at),
  CONSTRAINT fk_appointment_history_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  CONSTRAINT fk_appointment_history_user FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS booking_verifications (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  appointment_id CHAR(36) NULL,
  clinic_id CHAR(36) NOT NULL,
  patient_phone VARCHAR(40) NULL,
  patient_email VARCHAR(190) NULL,
  method ENUM('phone','whatsapp','email') NOT NULL DEFAULT 'phone',
  code_hash VARCHAR(255) NOT NULL,
  status ENUM('pending','verified','expired','failed') NOT NULL DEFAULT 'pending',
  attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  verified_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_booking_verifications_appointment (appointment_id),
  KEY idx_booking_verifications_lookup (clinic_id, patient_phone, patient_email, status),
  CONSTRAINT fk_booking_verifications_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  CONSTRAINT fk_booking_verifications_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS appointment_receipts (
  appointment_id CHAR(36) NOT NULL,
  receipt_number VARCHAR(80) NOT NULL,
  qr_image_url VARCHAR(1000) NULL,
  pdf_url VARCHAR(1000) NULL,
  sent_to_phone_at DATETIME NULL,
  sent_to_email_at DATETIME NULL,
  generated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (appointment_id),
  UNIQUE KEY uq_receipts_number (receipt_number),
  CONSTRAINT fk_receipts_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  doctor_id CHAR(36) NULL,
  appointment_id CHAR(36) NULL,
  patient_id CHAR(36) NULL,
  patient_name VARCHAR(220) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment TEXT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  moderation_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reviews_appointment (appointment_id),
  KEY idx_reviews_clinic_visible (clinic_id, is_visible, created_at),
  KEY idx_reviews_doctor (doctor_id),
  CONSTRAINT fk_reviews_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
  CONSTRAINT fk_reviews_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
  CONSTRAINT fk_reviews_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL,
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 7) Live queue and display
-- =========================================================

CREATE TABLE IF NOT EXISTS live_queue (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  appointment_id CHAR(36) NULL,
  patient_id CHAR(36) NULL,
  doctor_id CHAR(36) NULL,
  patient_name VARCHAR(220) NOT NULL,
  reference_number VARCHAR(80) NOT NULL,
  daily_sequence INT UNSIGNED NOT NULL,
  doctor_name VARCHAR(220) NOT NULL,
  room_number VARCHAR(40) NOT NULL DEFAULT '1',
  status ENUM('waiting','called','in_consultation','completed','skipped') NOT NULL DEFAULT 'waiting',
  priority INT NOT NULL DEFAULT 0,
  queue_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  called_at DATETIME NULL,
  entered_at DATETIME NULL,
  completed_at DATETIME NULL,
  skipped_at DATETIME NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_live_queue_sequence (clinic_id, queue_date, daily_sequence),
  KEY idx_live_queue_clinic_date_status (clinic_id, queue_date, status),
  KEY idx_live_queue_appointment (appointment_id),
  CONSTRAINT fk_live_queue_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_queue_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
  CONSTRAINT fk_live_queue_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL,
  CONSTRAINT fk_live_queue_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_queue_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  queue_id CHAR(36) NOT NULL,
  clinic_id CHAR(36) NOT NULL,
  old_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  changed_by_user_id CHAR(36) NULL,
  message VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_queue_events_queue (queue_id, created_at),
  KEY idx_queue_events_clinic (clinic_id, created_at),
  CONSTRAINT fk_queue_events_queue FOREIGN KEY (queue_id) REFERENCES live_queue(id) ON DELETE CASCADE,
  CONSTRAINT fk_queue_events_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_queue_events_user FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_queue_archive (
  archive_id CHAR(36) NOT NULL DEFAULT (UUID()),
  original_queue_id CHAR(36) NOT NULL,
  clinic_id CHAR(36) NOT NULL,
  appointment_id CHAR(36) NULL,
  patient_id CHAR(36) NULL,
  doctor_id CHAR(36) NULL,
  patient_name VARCHAR(220) NOT NULL,
  reference_number VARCHAR(80) NOT NULL,
  daily_sequence INT UNSIGNED NOT NULL,
  doctor_name VARCHAR(220) NOT NULL,
  room_number VARCHAR(40) NOT NULL,
  status VARCHAR(50) NOT NULL,
  priority INT NOT NULL DEFAULT 0,
  queue_date DATE NOT NULL,
  called_at DATETIME NULL,
  entered_at DATETIME NULL,
  completed_at DATETIME NULL,
  skipped_at DATETIME NULL,
  notes TEXT NULL,
  original_created_at DATETIME NOT NULL,
  archived_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (archive_id),
  UNIQUE KEY uq_queue_archive_original (original_queue_id),
  KEY idx_queue_archive_clinic_date (clinic_id, queue_date),
  CONSTRAINT fk_queue_archive_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS queue_display_settings (
  clinic_id CHAR(36) NOT NULL,
  is_live TINYINT(1) NOT NULL DEFAULT 1,
  is_frozen TINYINT(1) NOT NULL DEFAULT 0,
  is_muted TINYINT(1) NOT NULL DEFAULT 0,
  patients_per_page SMALLINT UNSIGNED NOT NULL DEFAULT 8,
  page_flip_interval_seconds SMALLINT UNSIGNED NOT NULL DEFAULT 8,
  announcement_sound_enabled TINYINT(1) NOT NULL DEFAULT 1,
  display_title VARCHAR(220) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (clinic_id),
  CONSTRAINT fk_queue_display_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 8) WhatsApp / notification settings, templates, logs
-- =========================================================

CREATE TABLE IF NOT EXISTS notification_channels (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  channel ENUM('whatsapp','sms','email') NOT NULL DEFAULT 'whatsapp',
  provider ENUM('whatsapp_business','twilio','ultramsg','wati','smtp','other') NOT NULL,
  phone_number VARCHAR(40) NULL,
  instance_id VARCHAR(255) NULL,
  api_key_ciphertext VARBINARY(2048) NULL,
  webhook_verify_token VARCHAR(255) NULL,
  sender_email VARCHAR(190) NULL,
  is_connected TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_sync_at DATETIME NULL,
  config JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_notification_channel (clinic_id, channel, provider),
  CONSTRAINT fk_notification_channels_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notification_templates (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  template_key VARCHAR(80) NOT NULL,
  channel ENUM('whatsapp','sms','email') NOT NULL DEFAULT 'whatsapp',
  name VARCHAR(160) NOT NULL,
  description VARCHAR(500) NULL,
  trigger_event ENUM('booking_confirmed','appointment_reminder_24h','appointment_reminder_2h','appointment_cancelled','appointment_no_show','visit_followup','queue_called','custom') NOT NULL,
  delay_minutes INT NULL,
  subject VARCHAR(255) NULL,
  body TEXT NOT NULL,
  variables JSON NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_notification_templates (clinic_id, template_key),
  KEY idx_notification_templates_event (clinic_id, trigger_event, is_active),
  CONSTRAINT fk_notification_templates_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notification_logs (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  appointment_id CHAR(36) NULL,
  patient_id CHAR(36) NULL,
  template_id CHAR(36) NULL,
  channel ENUM('whatsapp','sms','email') NOT NULL,
  provider VARCHAR(80) NULL,
  recipient VARCHAR(190) NOT NULL,
  message_body TEXT NULL,
  status ENUM('pending','queued','sent','delivered','failed','cancelled') NOT NULL DEFAULT 'pending',
  provider_message_id VARCHAR(255) NULL,
  idempotency_key VARCHAR(180) NULL,
  error_message VARCHAR(1000) NULL,
  provider_response JSON NULL,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  last_attempt_at DATETIME NULL,
  scheduled_for DATETIME NULL,
  sent_at DATETIME NULL,
  delivered_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notification_logs_clinic_status (clinic_id, status, created_at),
  KEY idx_notification_logs_appointment (appointment_id),
  UNIQUE KEY uq_notification_logs_idempotency (idempotency_key),
  CONSTRAINT fk_notification_logs_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_notification_logs_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
  CONSTRAINT fk_notification_logs_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL,
  CONSTRAINT fk_notification_logs_template FOREIGN KEY (template_id) REFERENCES notification_templates(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 9) Billing/subscriptions and payments
-- =========================================================

CREATE TABLE IF NOT EXISTS clinic_subscriptions (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  clinic_id CHAR(36) NOT NULL,
  plan_id VARCHAR(40) NOT NULL,
  status ENUM('trialing','active','frozen','expired','cancelled','past_due') NOT NULL DEFAULT 'trialing',
  current_period_start DATETIME NOT NULL,
  current_period_end DATETIME NOT NULL,
  trial_started_at DATETIME NULL,
  trial_ends_at DATETIME NULL,
  trial_extended_days INT NOT NULL DEFAULT 0,
  auto_renew TINYINT(1) NOT NULL DEFAULT 0,
  cancelled_at DATETIME NULL,
  frozen_at DATETIME NULL,
  freeze_reason VARCHAR(500) NULL,
  external_customer_id VARCHAR(255) NULL,
  external_subscription_id VARCHAR(255) NULL,
  metadata JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_clinic_subscriptions_clinic (clinic_id, status),
  KEY idx_clinic_subscriptions_plan (plan_id),
  KEY idx_clinic_subscriptions_end (current_period_end),
  CONSTRAINT fk_clinic_subscriptions_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_clinic_subscriptions_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans(id) ON DELETE RESTRICT,
  CONSTRAINT chk_subscription_period CHECK (current_period_end > current_period_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscription_payments (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  subscription_id CHAR(36) NOT NULL,
  clinic_id CHAR(36) NOT NULL,
  amount_iqd DECIMAL(14,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'IQD',
  status ENUM('pending','paid','failed','refunded','cancelled') NOT NULL DEFAULT 'pending',
  payment_method ENUM('cash','bank_transfer','card','stripe','manual','other') NOT NULL DEFAULT 'manual',
  transaction_reference VARCHAR(255) NULL,
  paid_at DATETIME NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_payments_subscription (subscription_id),
  KEY idx_payments_clinic_status (clinic_id, status, created_at),
  CONSTRAINT fk_payments_subscription FOREIGN KEY (subscription_id) REFERENCES clinic_subscriptions(id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscription_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  subscription_id CHAR(36) NOT NULL,
  clinic_id CHAR(36) NOT NULL,
  event_type ENUM('created','plan_changed','extended','frozen','activated','cancelled','expired','payment_received') NOT NULL,
  old_value JSON NULL,
  new_value JSON NULL,
  changed_by_user_id CHAR(36) NULL,
  notes VARCHAR(700) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_subscription_events_subscription (subscription_id, created_at),
  CONSTRAINT fk_subscription_events_subscription FOREIGN KEY (subscription_id) REFERENCES clinic_subscriptions(id) ON DELETE CASCADE,
  CONSTRAINT fk_subscription_events_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE,
  CONSTRAINT fk_subscription_events_user FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 10) Analytics, visits, admin settings, audit logs
-- =========================================================

CREATE TABLE IF NOT EXISTS page_views (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  clinic_id CHAR(36) NULL,
  path VARCHAR(500) NOT NULL,
  referrer VARCHAR(1000) NULL,
  visitor_id VARCHAR(120) NULL,
  user_id CHAR(36) NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_page_views_clinic_date (clinic_id, created_at),
  KEY idx_page_views_path (path(191)),
  CONSTRAINT fk_page_views_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE SET NULL,
  CONSTRAINT fk_page_views_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_daily_metrics (
  clinic_id CHAR(36) NOT NULL,
  metric_date DATE NOT NULL,
  appointments_total INT UNSIGNED NOT NULL DEFAULT 0,
  appointments_completed INT UNSIGNED NOT NULL DEFAULT 0,
  appointments_cancelled INT UNSIGNED NOT NULL DEFAULT 0,
  appointments_no_show INT UNSIGNED NOT NULL DEFAULT 0,
  new_patients INT UNSIGNED NOT NULL DEFAULT 0,
  queue_avg_wait_minutes DECIMAL(8,2) NULL,
  page_views INT UNSIGNED NOT NULL DEFAULT 0,
  revenue_iqd DECIMAL(14,2) NOT NULL DEFAULT 0,
  avg_rating DECIMAL(3,2) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (clinic_id, metric_date),
  CONSTRAINT fk_daily_metrics_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_settings (
  setting_key VARCHAR(120) NOT NULL,
  setting_value JSON NULL,
  description VARCHAR(500) NULL,
  updated_by_user_id CHAR(36) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key),
  CONSTRAINT fk_admin_settings_user FOREIGN KEY (updated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id CHAR(36) NULL,
  clinic_id CHAR(36) NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(120) NOT NULL,
  entity_id VARCHAR(120) NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_logs_actor (actor_user_id, created_at),
  KEY idx_audit_logs_clinic (clinic_id, created_at),
  KEY idx_audit_logs_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_audit_clinic FOREIGN KEY (clinic_id) REFERENCES clinics(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 11) Views used by public directory, dashboard, admin analytics
-- =========================================================

CREATE OR REPLACE VIEW v_clinic_directory AS
SELECT
  c.id,
  c.name,
  c.slug,
  COALESCE(s.name_ar, c.specialty_text, c.specialty_text) AS specialty,
  co.name_ar AS country,
  c.city,
  c.phone,
  c.email,
  c.logo_url,
  c.cover_url,
  c.rating_avg,
  c.rating_count,
  (SELECT COUNT(*) FROM doctors d WHERE d.clinic_id = c.id AND d.status <> 'frozen') AS doctors_count,
  c.description,
  c.status,
  c.public_profile_enabled,
  c.search_visible,
  c.created_at
FROM clinics c
LEFT JOIN specialties s ON s.id = c.specialty_id
LEFT JOIN countries co ON co.id = c.country_id
WHERE c.status = 'active' AND c.public_profile_enabled = 1 AND c.search_visible = 1;

CREATE OR REPLACE VIEW v_dashboard_overview AS
SELECT
  c.id AS clinic_id,
  c.name AS clinic_name,
  DATE(UTC_TIMESTAMP()) AS today_utc,
  SUM(CASE WHEN a.appointment_date = CURRENT_DATE THEN 1 ELSE 0 END) AS today_appointments,
  SUM(CASE WHEN a.appointment_date = CURRENT_DATE AND a.status = 'completed' THEN 1 ELSE 0 END) AS completed_today,
  SUM(CASE WHEN a.appointment_date = CURRENT_DATE AND a.status IN ('pending','confirmed') THEN 1 ELSE 0 END) AS pending_today,
  SUM(CASE WHEN a.appointment_date = CURRENT_DATE AND a.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_today,
  SUM(CASE WHEN a.appointment_date = CURRENT_DATE AND a.status = 'no_show' THEN 1 ELSE 0 END) AS no_show_today,
  (SELECT COUNT(*) FROM patients p WHERE p.clinic_id = c.id) AS total_patients,
  c.rating_avg AS avg_rating,
  (SELECT COUNT(*) FROM live_queue q WHERE q.clinic_id = c.id AND q.queue_date = CURRENT_DATE AND q.status IN ('waiting','called','in_consultation')) AS queue_length
FROM clinics c
LEFT JOIN appointments a ON a.clinic_id = c.id
GROUP BY c.id, c.name, c.rating_avg;

CREATE OR REPLACE VIEW v_subscription_overview AS
SELECT
  cs.id,
  cs.clinic_id,
  c.name AS clinic_name,
  u.full_name AS owner_name,
  c.city,
  cs.plan_id,
  sp.name_ar AS plan_name_ar,
  cs.status,
  cs.current_period_start,
  cs.current_period_end,
  TIMESTAMPDIFF(DAY, UTC_TIMESTAMP(), cs.current_period_end) AS days_remaining,
  cs.auto_renew,
  cs.trial_extended_days,
  (SELECT COALESCE(SUM(p.amount_iqd),0) FROM subscription_payments p WHERE p.subscription_id = cs.id AND p.status = 'paid') AS total_paid_iqd,
  (SELECT COUNT(*) FROM doctors d WHERE d.clinic_id = c.id) AS doctors_count,
  (SELECT COUNT(*) FROM appointments a WHERE a.clinic_id = c.id) AS appointments_count
FROM clinic_subscriptions cs
JOIN clinics c ON c.id = cs.clinic_id
JOIN users u ON u.id = c.owner_id
JOIN subscription_plans sp ON sp.id = cs.plan_id;

CREATE OR REPLACE VIEW v_live_queue_active AS
SELECT *
FROM live_queue
WHERE queue_date = CURRENT_DATE
  AND status IN ('waiting','called','in_consultation')
ORDER BY FIELD(status, 'called','in_consultation','waiting'), priority DESC, daily_sequence ASC;

-- =========================================================
-- 12) Procedures and triggers
-- =========================================================

DELIMITER $$

CREATE PROCEDURE sp_create_clinic_with_owner(
  IN p_owner_user_id CHAR(36),
  IN p_name VARCHAR(220),
  IN p_slug VARCHAR(180),
  IN p_specialty_text VARCHAR(220),
  IN p_city VARCHAR(120),
  IN p_address VARCHAR(500),
  IN p_phone VARCHAR(40),
  IN p_email VARCHAR(190),
  OUT p_clinic_id CHAR(36)
)
BEGIN
  SET p_clinic_id = UUID();

  INSERT INTO clinics (
    id, owner_id, name, slug, specialty_text, city, address, phone, email,
    subscription_plan, subscription_start, subscription_end, status
  ) VALUES (
    p_clinic_id, p_owner_user_id, p_name, p_slug, p_specialty_text, p_city, p_address, p_phone, p_email,
    'trial', UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY), 'active'
  );

  INSERT INTO clinic_members (clinic_id, user_id, role, accepted_at)
  VALUES (p_clinic_id, p_owner_user_id, 'owner', UTC_TIMESTAMP());

  INSERT INTO clinic_settings (clinic_id, demo_otp_enabled, demo_otp_code)
  VALUES (p_clinic_id, 1, '123456');

  INSERT INTO queue_display_settings (clinic_id, display_title)
  VALUES (p_clinic_id, p_name);

  INSERT INTO clinic_subscriptions (
    clinic_id, plan_id, status, current_period_start, current_period_end, trial_started_at, trial_ends_at
  ) VALUES (
    p_clinic_id, 'trial', 'trialing', UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY), UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY)
  );
END$$

CREATE PROCEDURE sp_add_queue_entry(
  IN p_clinic_id CHAR(36),
  IN p_appointment_id CHAR(36),
  IN p_patient_id CHAR(36),
  IN p_doctor_id CHAR(36),
  IN p_patient_name VARCHAR(220),
  IN p_reference_number VARCHAR(80),
  IN p_doctor_name VARCHAR(220),
  IN p_room_number VARCHAR(40),
  IN p_notes TEXT
)
BEGIN
  DECLARE v_seq INT UNSIGNED DEFAULT 1;
  DECLARE v_id CHAR(36) DEFAULT UUID();

  SELECT COALESCE(MAX(daily_sequence), 0) + 1
    INTO v_seq
  FROM live_queue
  WHERE clinic_id = p_clinic_id AND queue_date = CURRENT_DATE;

  INSERT INTO live_queue (
    id, clinic_id, appointment_id, patient_id, doctor_id, patient_name,
    reference_number, daily_sequence, doctor_name, room_number, status, notes
  ) VALUES (
    v_id, p_clinic_id, p_appointment_id, p_patient_id, p_doctor_id, p_patient_name,
    COALESCE(NULLIF(p_reference_number, ''), CONCAT('CL-', LPAD(v_seq, 3, '0'))),
    v_seq, p_doctor_name, COALESCE(NULLIF(p_room_number, ''), '1'), 'waiting', p_notes
  );

  SELECT * FROM live_queue WHERE id = v_id;
END$$

CREATE PROCEDURE sp_reset_daily_queue(IN p_clinic_id CHAR(36))
BEGIN
  INSERT IGNORE INTO live_queue_archive (
    original_queue_id, clinic_id, appointment_id, patient_id, doctor_id, patient_name,
    reference_number, daily_sequence, doctor_name, room_number, status, priority,
    queue_date, called_at, entered_at, completed_at, skipped_at, notes, original_created_at
  )
  SELECT
    id, clinic_id, appointment_id, patient_id, doctor_id, patient_name,
    reference_number, daily_sequence, doctor_name, room_number, status, priority,
    queue_date, called_at, entered_at, completed_at, skipped_at, notes, created_at
  FROM live_queue
  WHERE clinic_id = p_clinic_id AND queue_date < CURRENT_DATE;

  DELETE FROM live_queue
  WHERE clinic_id = p_clinic_id AND queue_date < CURRENT_DATE;

  SELECT ROW_COUNT() AS archived_deleted_count;
END$$

CREATE PROCEDURE sp_recalculate_doctor_rating(IN p_doctor_id CHAR(36))
BEGIN
  UPDATE doctors d
  SET
    d.rating_avg = COALESCE((
      SELECT ROUND(AVG(r.rating), 2)
      FROM reviews r
      WHERE r.doctor_id = p_doctor_id AND r.is_visible = 1 AND r.is_verified = 1 AND r.moderation_status = 'approved'
    ), 0),
    d.rating_count = COALESCE((
      SELECT COUNT(*)
      FROM reviews r
      WHERE r.doctor_id = p_doctor_id AND r.is_visible = 1 AND r.is_verified = 1 AND r.moderation_status = 'approved'
    ), 0)
  WHERE d.id = p_doctor_id;
END$$

CREATE TRIGGER trg_appointments_status_history
AFTER UPDATE ON appointments
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO appointment_status_history (appointment_id, old_status, new_status)
    VALUES (NEW.id, OLD.status, NEW.status);
  END IF;
END$$

CREATE TRIGGER trg_live_queue_status_event
AFTER UPDATE ON live_queue
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO live_queue_events (queue_id, clinic_id, old_status, new_status, message)
    VALUES (NEW.id, NEW.clinic_id, OLD.status, NEW.status, CONCAT(NEW.patient_name, ' -> ', NEW.status));
  END IF;
END$$

CREATE TRIGGER trg_reviews_after_insert
AFTER INSERT ON reviews
FOR EACH ROW
BEGIN
  IF NEW.doctor_id IS NOT NULL THEN
    CALL sp_recalculate_doctor_rating(NEW.doctor_id);
  END IF;
END$$

CREATE TRIGGER trg_reviews_after_update
AFTER UPDATE ON reviews
FOR EACH ROW
BEGIN
  IF NEW.doctor_id IS NOT NULL THEN
    CALL sp_recalculate_doctor_rating(NEW.doctor_id);
  END IF;
  IF OLD.doctor_id IS NOT NULL AND OLD.doctor_id <> NEW.doctor_id THEN
    CALL sp_recalculate_doctor_rating(OLD.doctor_id);
  END IF;
END$$

CREATE TRIGGER trg_reviews_after_delete
AFTER DELETE ON reviews
FOR EACH ROW
BEGIN
  IF OLD.doctor_id IS NOT NULL THEN
    CALL sp_recalculate_doctor_rating(OLD.doctor_id);
  END IF;
END$$

DELIMITER ;

-- =========================================================
-- 13) Starter/reference data
-- =========================================================

INSERT IGNORE INTO countries (id, name_ar, name_en, iso2, phone_code, currency_code, currency_symbol)
VALUES (1, 'العراق', 'Iraq', 'IQ', '+964', 'IQD', 'د.ع');

INSERT IGNORE INTO cities (country_id, name_ar, name_en) VALUES
(1,'بغداد','Baghdad'),(1,'البصرة','Basra'),(1,'أربيل','Erbil'),(1,'النجف','Najaf'),(1,'كربلاء','Karbala'),
(1,'الموصل','Mosul'),(1,'السليمانية','Sulaymaniyah'),(1,'الحلة','Hillah'),(1,'كركوك','Kirkuk'),(1,'الناصرية','Nasiriyah'),
(1,'الديوانية','Diwaniyah'),(1,'السماوة','Samawah'),(1,'العمارة','Amarah'),(1,'الكوت','Kut'),(1,'الرمادي','Ramadi'),
(1,'دهوك','Duhok'),(1,'بعقوبة','Baqubah'),(1,'تكريت','Tikrit'),(1,'الفلوجة','Fallujah'),(1,'سامراء','Samarra');

INSERT IGNORE INTO specialties (name_ar, type, icon) VALUES
('طب عام','both','Stethoscope'),('طب أسنان','both','SmilePlus'),('طب جلدية','both','Sparkles'),('طب عيون','both','Eye'),
('طب أطفال','both','Baby'),('طب نساء وتوليد','both','HeartPulse'),('طب باطني','both','Activity'),('جراحة عامة','both','Scissors'),
('طب عظام','both','Bone'),('طب نفسي','both','Brain'),('تجميل','both','Sparkles'),('حقن تجميلية','both','Syringe'),
('طب مخبري','doctor','TestTube2'),('أشعة تشخيصية','doctor','Scan'),('طب أسرة','both','Users'),('تخصصات متعددة','clinic','Building2'),
('طب عام وتخصصات متعددة','clinic','Building2');

INSERT IGNORE INTO sub_specialties (specialty_id, name_ar)
SELECT s.id, x.name_ar
FROM specialties s
JOIN (
  SELECT 'طب باطني' specialty, 'أمراض الجهاز الهضمي' name_ar UNION ALL SELECT 'طب باطني','مناظير تشخيصية' UNION ALL SELECT 'طب باطني','أمراض الكبد' UNION ALL SELECT 'طب باطني','أمراض الكلى' UNION ALL SELECT 'طب باطني','أمراض القلب'
  UNION ALL SELECT 'طب جلدية','ليزر' UNION ALL SELECT 'طب جلدية','فيلر وبوتوكس' UNION ALL SELECT 'طب جلدية','تجميل البشرة' UNION ALL SELECT 'طب جلدية','علاج حب الشباب' UNION ALL SELECT 'طب جلدية','علاج الصدفية'
  UNION ALL SELECT 'طب أسنان','زراعة الأسنان' UNION ALL SELECT 'طب أسنان','تجميل الأسنان' UNION ALL SELECT 'طب أسنان','تقويم الأسنان' UNION ALL SELECT 'طب أسنان','علاج العصب' UNION ALL SELECT 'طب أسنان','جراحة الفك'
  UNION ALL SELECT 'طب مخبري','كيمياء حيوية' UNION ALL SELECT 'طب مخبري','هرمونات' UNION ALL SELECT 'طب مخبري','أمراض الدم' UNION ALL SELECT 'طب مخبري','أحياء دقيقة'
  UNION ALL SELECT 'أشعة تشخيصية','تصوير مقطعي' UNION ALL SELECT 'أشعة تشخيصية','رنين مغناطيسي' UNION ALL SELECT 'أشعة تشخيصية','أشعة تداخلية' UNION ALL SELECT 'أشعة تشخيصية','موجات صوتية'
  UNION ALL SELECT 'طب عام','رعاية أولية' UNION ALL SELECT 'طب عام','طب وقائي' UNION ALL SELECT 'طب عام','طب الأسرة' UNION ALL SELECT 'طب عام','أمراض مزمنة'
  UNION ALL SELECT 'تجميل','تجميل الأنف' UNION ALL SELECT 'تجميل','زراعة الشعر' UNION ALL SELECT 'تجميل','شفط الدهون' UNION ALL SELECT 'تجميل','شد الوجه' UNION ALL SELECT 'تجميل','نحت الوجه' UNION ALL SELECT 'تجميل','فيلر وبوتوكس'
  UNION ALL SELECT 'حقن تجميلية','فيلر الشفاه' UNION ALL SELECT 'حقن تجميلية','بوتوكس' UNION ALL SELECT 'حقن تجميلية','بلازما PRP' UNION ALL SELECT 'حقن تجميلية','ميزوثيرابي' UNION ALL SELECT 'حقن تجميلية','خيوط شد' UNION ALL SELECT 'حقن تجميلية','كولاجين'
) x ON x.specialty = s.name_ar;

INSERT IGNORE INTO subscription_plans (
  id, name_ar, name_en, monthly_price_iqd, description_ar, max_doctors, max_bookings_per_month,
  supports_content, supports_queue, supports_multi_branch, supports_payments, features, limitations, is_highlighted, sort_order
) VALUES
('trial','تجريبية','Trial',0,'تجربة مجانية لمدة 14 يومًا',1,100,0,0,0,0,
 JSON_ARRAY('14 يوم مجانًا','صفحة عيادة أساسية','حجز مواعيد تجريبي'), JSON_ARRAY('قيود تجريبية'), 0, 0),
('starter','المبتدئة','Starter',25000,'مثالية للعيادات الفردية',1,500,0,0,0,0,
 JSON_ARRAY('طبيب واحد','صفحة هبوط احترافية','حجز مواعيد أساسي','إشعارات واتساب','تقارير شهرية','500 حجز/شهر'), JSON_ARRAY('بدون فروع','بدون محتوى طبي'), 0, 1),
('pro','الاحترافية','Pro',65000,'للعيادات المتعددة الأطباء',10,3000,1,1,0,0,
 JSON_ARRAY('حتى 10 أطباء','صفحة هبوط مخصصة بالكامل','حجز متقدم + طابور ذكي','إشعارات متعددة القنوات','محتوى طبي','تحليلات تفصيلية','دعم فني أولوية'), JSON_ARRAY(), 1, 2),
('business','المؤسسية','Business',120000,'للمجمعات الطبية والفروع المتعددة',NULL,NULL,1,1,1,1,
 JSON_ARRAY('أطباء غير محدودين','فروع متعددة','صفحات لكل فرع','حجز + طابور + إدارة كاملة','تكامل بوابات الدفع','API مخصص','مدير حساب مخصص'), JSON_ARRAY(), 0, 3);

-- =========================================================
-- 14) Demo data matching the uploaded project mock data
--     Remove this section in production if you want an empty DB.
-- =========================================================

INSERT IGNORE INTO users (id, full_name, email, phone, password_hash, global_role, status, email_verified_at)
VALUES
('user-owner-001', 'د. عبدالرحمن الشمري', 'owner@dijla-medical.iq', '+9647701234567', 'scrypt$28e9bafb231c40ec178390d7ea450b06$033a4057b2769c80f673ed32d0339fbcb10619bfd63986d9977a4fbc16ce0791cb6ee3d94a50e824befb5f12c13fa5a359fed033c6738a982ebe53b03c60b858', 'clinic_owner', 'active', UTC_TIMESTAMP()),
('user-admin-001', 'مدير النظام', 'admin@cliniclink.app', '+9647700000000', 'scrypt$28e9bafb231c40ec178390d7ea450b06$033a4057b2769c80f673ed32d0339fbcb10619bfd63986d9977a4fbc16ce0791cb6ee3d94a50e824befb5f12c13fa5a359fed033c6738a982ebe53b03c60b858', 'super_admin', 'active', UTC_TIMESTAMP()),
('user-admin-owner', 'مالك المنصة', 'owner@cliniclink.app', '+9647700000001', 'scrypt$28e9bafb231c40ec178390d7ea450b06$033a4057b2769c80f673ed32d0339fbcb10619bfd63986d9977a4fbc16ce0791cb6ee3d94a50e824befb5f12c13fa5a359fed033c6738a982ebe53b03c60b858', 'super_admin', 'active', UTC_TIMESTAMP());

INSERT IGNORE INTO clinics (
  id, owner_id, name, slug, specialty_id, specialty_text, country_id, city_id, city, address, phone, email,
  description, hero_title, hero_subtitle, about_text, logo_url, cover_url, status, subscription_plan,
  subscription_start, subscription_end, rating_avg, rating_count
)
SELECT
  'clinic-001', 'user-owner-001', 'عيادات دجلة الطبية', 'dijla-medical', s.id, 'طب عام وتخصصات متعددة', 1,
  (SELECT id FROM cities WHERE country_id=1 AND name_ar='بغداد' LIMIT 1), 'بغداد', 'بغداد، العراق', '+9647701234567', 'info@dijla-medical.iq',
  'مركز طبي متكامل يقدم خدمات صحية عالية الجودة في بغداد.',
  'رعاية صحية متميزة بأحدث التقنيات',
  'فريق طبي متخصص يضم نخبة الاستشاريين لتقديم أفضل رعاية صحية شاملة لك ولعائلتك',
  'تأسست عيادات دجلة الطبية في بغداد لتكون مركزًا طبيًا متكاملًا يقدم خدمات صحية عالية الجودة. نجمع بين الخبرة الطبية المتقدمة والتقنيات الحديثة لضمان أفضل نتائج علاجية لأهل العراق.',
  'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&h=400&fit=crop',
  'active','pro','2024-01-15 00:00:00','2025-01-15 00:00:00',4.70,8
FROM specialties s WHERE s.name_ar='طب عام وتخصصات متعددة'
LIMIT 1;

INSERT IGNORE INTO clinic_members (clinic_id, user_id, role, accepted_at)
VALUES ('clinic-001','user-owner-001','owner',UTC_TIMESTAMP());

INSERT IGNORE INTO clinic_settings (clinic_id, demo_otp_enabled, demo_otp_code, auto_confirm_bookings)
VALUES ('clinic-001', 1, '123456', 1);

INSERT IGNORE INTO queue_display_settings (clinic_id, display_title)
VALUES ('clinic-001', 'عيادات دجلة الطبية');

INSERT IGNORE INTO clinic_working_hours (clinic_id, day_of_week, is_active, start_time, end_time) VALUES
('clinic-001','sunday',1,'09:00','17:00'),('clinic-001','monday',1,'09:00','17:00'),('clinic-001','tuesday',1,'09:00','17:00'),('clinic-001','wednesday',1,'09:00','17:00'),('clinic-001','thursday',1,'09:00','14:00'),('clinic-001','friday',0,'00:00','00:01'),('clinic-001','saturday',0,'10:00','15:00');

INSERT IGNORE INTO clinic_social_links (clinic_id, platform, url) VALUES
('clinic-001','whatsapp','https://wa.me/9647701234567'),
('clinic-001','google_maps','https://maps.google.com/?q=Baghdad');

INSERT IGNORE INTO clinic_subscriptions (id, clinic_id, plan_id, status, current_period_start, current_period_end, auto_renew)
VALUES ('sub-001','clinic-001','pro','active','2024-01-15 00:00:00','2025-01-15 00:00:00',1);

INSERT IGNORE INTO subscription_payments (subscription_id, clinic_id, amount_iqd, status, payment_method, transaction_reference, paid_at)
VALUES ('sub-001','clinic-001',950000,'paid','manual','DEMO-PAY-001','2024-12-15 00:00:00');

INSERT IGNORE INTO services (id, clinic_id, name, type, description, price_range, price_min_iqd, price_max_iqd, duration_minutes, is_active, icon, sort_order) VALUES
('svc-001','clinic-001','كشف طبي شامل','consultation','فحص طبي شامل مع استشاري متخصص يشمل الفحص السريري والتاريخ المرضي','25,000 - 50,000 د.ع',25000,50000,30,1,'Stethoscope',1),
('svc-002','clinic-001','مراجعة طبية','followup','متابعة الحالة الصحية ومراجعة نتائج الفحوصات والعلاج','15,000 - 25,000 د.ع',15000,25000,15,1,'ClipboardCheck',2),
('svc-003','clinic-001','تحاليل مخبرية','lab','فحوصات مخبرية شاملة: دم، سكر، كلى، كبد، هرمونات','20,000 - 100,000 د.ع',20000,100000,20,1,'TestTube2',3),
('svc-004','clinic-001','أشعة تشخيصية','xray','أشعة سينية، موجات صوتية، وتصوير رقمي بأحدث الأجهزة','40,000 - 150,000 د.ع',40000,150000,25,1,'Scan',4),
('svc-005','clinic-001','استشارة جلدية','consultation','تشخيص وعلاج أمراض الجلد والشعر والأظافر','30,000 - 60,000 د.ع',30000,60000,25,1,'Sparkles',5),
('svc-006','clinic-001','طب أسنان','consultation','فحص وعلاج وتجميل الأسنان بأحدث التقنيات','25,000 - 75,000 د.ع',25000,75000,30,1,'SmilePlus',6);

INSERT IGNORE INTO doctors (id, clinic_id, name, specialty_id, specialty, bio, avatar_url, rating_avg, rating_count, status, next_available, display_order) VALUES
('doc-001','clinic-001','د. أحمد الشمري',(SELECT id FROM specialties WHERE name_ar='طب باطني'),'طب باطني','استشاري طب باطني بخبرة 15 عامًا. حاصل على البورد العراقي والزمالة البريطانية. متخصص في أمراض الجهاز الهضمي.','https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop',4.8,234,'available','2024-12-20 09:00:00',1),
('doc-002','clinic-001','د. سارة العتيبي',(SELECT id FROM specialties WHERE name_ar='طب جلدية'),'طب جلدية','استشارية أمراض جلدية وتجميل. خبرة 12 عامًا في علاج البشرة والليزر. حاصلة على الزمالة العربية.','https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&h=200&fit=crop',4.9,189,'available','2024-12-20 10:30:00',2),
('doc-003','clinic-001','د. محمد القحطاني',(SELECT id FROM specialties WHERE name_ar='طب أسنان'),'طب أسنان','أخصائي طب وتجميل الأسنان. خبرة 10 أعوام في التركيبات والزراعة. حاصل على ماجستير تجميل الأسنان.','https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=200&h=200&fit=crop',4.7,156,'available','2024-12-20 11:00:00',3),
('doc-004','clinic-001','د. فاطمة الحربي',(SELECT id FROM specialties WHERE name_ar='طب مخبري'),'طب مخبري','استشارية مختبرات طبية وكيمياء حيوية. مسؤولة قسم التحاليل. خبرة 8 أعوام.','https://images.unsplash.com/photo-1594824476967-48c8b964ac31?w=200&h=200&fit=crop',4.6,98,'available','2024-12-20 08:30:00',4),
('doc-005','clinic-001','د. خالد المالكي',(SELECT id FROM specialties WHERE name_ar='أشعة تشخيصية'),'أشعة تشخيصية','استشاري أشعة تشخيصية وتداخلية. خبرة 14 عامًا. متخصص في التصوير المقطعي والرنين المغناطيسي.','https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=200&h=200&fit=crop',4.8,112,'busy','2024-12-21 09:00:00',5),
('doc-006','clinic-001','د. نورة الدوسري',(SELECT id FROM specialties WHERE name_ar='طب عام'),'طب عام','طبيبة عامة بخبرة 6 أعوام. متخصصة في الرعاية الأولية والطب الوقائي.','https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=200&h=200&fit=crop',4.5,203,'available','2024-12-20 09:30:00',6),
('doc-007','clinic-001','د. ليلى الكاظمي',(SELECT id FROM specialties WHERE name_ar='تجميل'),'تجميل','استشارية جراحة تجميلية بخبرة 11 عامًا. متخصصة في عمليات تجميل الأنف وحقن الفيلر والبوتوكس.','https://images.unsplash.com/photo-1614608682850-e0d6ed316d47?w=200&h=200&fit=crop',4.9,287,'available','2024-12-20 10:00:00',7),
('doc-008','clinic-001','د. علي الجبوري',(SELECT id FROM specialties WHERE name_ar='تجميل'),'تجميل','جراح تجميل متخصص في زراعة الشعر بتقنية FUE وعمليات نحت الجسم. خبرة 9 أعوام مع أكثر من 2000 عملية ناجحة.','https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=200&h=200&fit=crop',4.8,195,'available','2024-12-20 11:30:00',8);

INSERT IGNORE INTO doctor_services (doctor_id, service_id) VALUES
('doc-001','svc-001'),('doc-001','svc-002'),('doc-002','svc-005'),('doc-002','svc-002'),('doc-003','svc-006'),('doc-003','svc-002'),('doc-004','svc-003'),('doc-005','svc-004'),('doc-006','svc-001'),('doc-006','svc-002'),('doc-007','svc-005'),('doc-008','svc-005');

INSERT IGNORE INTO doctor_schedule_slots (doctor_id, day_of_week, start_time, end_time, is_active)
SELECT d.id, x.day_of_week, x.start_time, x.end_time, x.is_active
FROM doctors d
JOIN (
  SELECT 'sunday' day_of_week, '09:00:00' start_time, '17:00:00' end_time, 1 is_active UNION ALL
  SELECT 'monday','09:00:00','17:00:00',1 UNION ALL
  SELECT 'tuesday','09:00:00','17:00:00',1 UNION ALL
  SELECT 'wednesday','09:00:00','17:00:00',1 UNION ALL
  SELECT 'thursday','09:00:00','14:00:00',1 UNION ALL
  SELECT 'friday','00:00:00','00:01:00',0 UNION ALL
  SELECT 'saturday','10:00:00','15:00:00',0
) x
WHERE d.clinic_id = 'clinic-001';

INSERT IGNORE INTO doctor_sub_specialties (doctor_id, name) VALUES
('doc-001','أمراض الجهاز الهضمي'),('doc-001','مناظير تشخيصية'),
('doc-002','ليزر'),('doc-002','فيلر وبوتوكس'),('doc-002','تجميل البشرة'),
('doc-003','زراعة الأسنان'),('doc-003','تجميل الأسنان'),('doc-003','تقويم الأسنان'),
('doc-004','كيمياء حيوية'),('doc-004','هرمونات'),('doc-004','أمراض الدم'),
('doc-005','تصوير مقطعي'),('doc-005','رنين مغناطيسي'),('doc-005','أشعة تداخلية'),
('doc-006','رعاية أولية'),('doc-006','طب وقائي'),('doc-006','طب الأسرة'),
('doc-007','تجميل الأنف'),('doc-007','فيلر وبوتوكس'),('doc-007','نحت الوجه'),
('doc-008','زراعة الشعر'),('doc-008','شفط الدهون'),('doc-008','شد الوجه');

INSERT IGNORE INTO doctor_certifications (doctor_id, certification, sort_order) VALUES
('doc-001','البورد العراقي في الطب الباطني',1),('doc-001','الزمالة البريطانية MRCP',2),('doc-001','شهادة المناظير المتقدمة',3),
('doc-002','الزمالة العربية في الأمراض الجلدية',1),('doc-002','دبلوم الليزر التجميلي - ألمانيا',2),('doc-002','شهادة حقن الفيلر المعتمدة',3),
('doc-003','ماجستير تجميل الأسنان - الأردن',1),('doc-003','دبلوم زراعة الأسنان ITI',2),('doc-003','البورد العراقي في طب الأسنان',3),
('doc-004','البورد العراقي في علم الأمراض',1),('doc-004','ماجستير الكيمياء الحيوية السريرية',2),('doc-004','شهادة ضبط الجودة المخبرية',3),
('doc-005','البورد العراقي في الأشعة التشخيصية',1),('doc-005','الزمالة الأمريكية في الأشعة التداخلية',2),('doc-005','دبلوم الرنين المغناطيسي المتقدم',3),
('doc-006','بكالوريوس الطب والجراحة - جامعة بغداد',1),('doc-006','دبلوم طب الأسرة',2),('doc-006','شهادة BLS/ACLS',3),
('doc-007','البورد العراقي في الجراحة التجميلية',1),('doc-007','زمالة الكلية الملكية البريطانية FRCS',2),('doc-007','دبلوم الطب التجميلي - فرنسا',3),
('doc-008','البورد العربي في الجراحة التجميلية',1),('doc-008','دبلوم زراعة الشعر FUE - تركيا',2),('doc-008','شهادة نحت الجسم بالفيزر',3);

INSERT IGNORE INTO patients (id, clinic_id, full_name, phone, normalized_phone, email) VALUES
('pat-001','clinic-001','عبدالله السبيعي','+9647701111111','+9647701111111',NULL),
('pat-002','clinic-001','منى الغامدي','+9647702222222','+9647702222222',NULL),
('pat-003','clinic-001','فهد العنزي','+9647703333333','+9647703333333',NULL),
('pat-004','clinic-001','هدى الزهراني','+9647704444444','+9647704444444',NULL),
('pat-005','clinic-001','سلطان المطيري','+9647705555555','+9647705555555',NULL),
('pat-006','clinic-001','ريم الشهري','+9647706666666','+9647706666666',NULL),
('pat-007','clinic-001','ناصر الحربي','+9647707777777','+9647707777777',NULL),
('pat-008','clinic-001','عائشة البقمي','+9647708888888','+9647708888888',NULL),
('pat-009','clinic-001','تركي الشمري','+9647709999999','+9647709999999',NULL),
('pat-010','clinic-001','لطيفة العمري','+9647701010101','+9647701010101',NULL);

INSERT IGNORE INTO appointments (id, clinic_id, patient_id, patient_name, patient_phone, patient_email, service_id, doctor_id, start_at, end_at, status, qr_token, reference_number, booking_channel, created_at) VALUES
('apt-001','clinic-001','pat-001','عبدالله السبيعي','+9647701111111',NULL,'svc-001','doc-001','2024-12-20 09:00:00','2024-12-20 09:30:00','confirmed','QR-A1B2C3','CL-20241220-001','website','2024-12-18 14:30:00'),
('apt-002','clinic-001','pat-002','منى الغامدي','+9647702222222',NULL,'svc-005','doc-002','2024-12-20 10:30:00','2024-12-20 10:55:00','checked_in','QR-D4E5F6','CL-20241220-002','website','2024-12-17 10:00:00'),
('apt-003','clinic-001','pat-003','فهد العنزي','+9647703333333',NULL,'svc-006','doc-003','2024-12-20 11:00:00','2024-12-20 11:30:00','pending','QR-G7H8I9','CL-20241220-003','website','2024-12-19 08:15:00'),
('apt-004','clinic-001','pat-004','هدى الزهراني','+9647704444444',NULL,'svc-003','doc-004','2024-12-20 08:30:00','2024-12-20 08:50:00','in_consultation','QR-J1K2L3','CL-20241220-004','website','2024-12-19 16:45:00'),
('apt-005','clinic-001','pat-005','سلطان المطيري','+9647705555555',NULL,'svc-001','doc-006','2024-12-20 09:30:00','2024-12-20 10:00:00','confirmed','QR-M4N5O6','CL-20241220-005','website','2024-12-18 11:20:00'),
('apt-006','clinic-001','pat-006','ريم الشهري','+9647706666666',NULL,'svc-004','doc-005','2024-12-21 09:00:00','2024-12-21 09:25:00','confirmed','QR-P7Q8R9','CL-20241221-001','website','2024-12-19 09:30:00'),
('apt-007','clinic-001','pat-007','ناصر الحربي','+9647707777777',NULL,'svc-002','doc-001','2024-12-20 14:00:00','2024-12-20 14:15:00','completed','QR-S1T2U3','CL-20241220-006','website','2024-12-15 12:00:00'),
('apt-008','clinic-001','pat-008','عائشة البقمي','+9647708888888',NULL,'svc-005','doc-002','2024-12-19 15:00:00','2024-12-19 15:25:00','completed','QR-V4W5X6','CL-20241219-001','website','2024-12-16 14:30:00'),
('apt-009','clinic-001','pat-009','تركي الشمري','+9647709999999',NULL,'svc-001','doc-001','2024-12-21 10:00:00','2024-12-21 10:30:00','pending','QR-Y7Z8A9','CL-20241221-002','website','2024-12-20 07:00:00'),
('apt-010','clinic-001','pat-010','لطيفة العمري','+9647701010101',NULL,'svc-006','doc-003','2024-12-21 11:30:00','2024-12-21 12:00:00','confirmed','QR-B1C2D3','CL-20241221-003','website','2024-12-19 18:00:00');

INSERT IGNORE INTO reviews (id, clinic_id, doctor_id, appointment_id, patient_id, patient_name, rating, comment, is_verified, is_visible, created_at) VALUES
('rev-001','clinic-001','doc-001','apt-007','pat-007','ناصر الحربي',5,'دكتور ممتاز وشرح الحالة بالتفصيل. أنصح الجميع بزيارته.',1,1,'2024-12-20 15:00:00'),
('rev-002','clinic-001','doc-002','apt-008','pat-008','عائشة البقمي',5,'دكتورة سارة رائعة! البشرة تحسنت بشكل ملحوظ بعد الجلسة الأولى.',1,1,'2024-12-19 16:00:00'),
('rev-003','clinic-001','doc-003','apt-003','pat-003','فهد العنزي',4,'علاج جيد وبدون ألم. العيادة نظيفة والاستقبال ممتاز.',1,1,'2024-12-18 12:00:00'),
('rev-004','clinic-001','doc-001','apt-001','pat-001','عبدالله السبيعي',5,'تجربة ممتازة من البداية للنهاية. الحجز سهل والطبيب متميز.',1,1,'2024-12-17 10:00:00'),
('rev-005','clinic-001','doc-006','apt-005','pat-005','سلطان المطيري',4,'دكتورة نورة ودودة ومتعاونة. الكشف كان شامل ومفصل.',1,1,'2024-12-16 14:00:00'),
('rev-006','clinic-001','doc-004','apt-004','pat-004','هدى الزهراني',5,'النتائج جاءت بسرعة والتحاليل دقيقة. شكرًا لفريق المختبر.',1,1,'2024-12-15 11:00:00'),
('rev-007','clinic-001','doc-002','apt-002','pat-002','منى الغامدي',5,'أفضل طبيبة جلدية زرتها. النصائح عملية والعلاج فعال.',1,1,'2024-12-14 09:00:00'),
('rev-008','clinic-001','doc-005','apt-006','pat-006','ريم الشهري',4,'قسم الأشعة ممتاز والأجهزة حديثة. الانتظار كان قصير.',1,1,'2024-12-13 16:00:00');

INSERT IGNORE INTO clinic_content_pages (id, clinic_id, page_key, title, status, version, last_saved_at, published_at)
VALUES ('page-home-clinic-001','clinic-001','home','صفحة عيادات دجلة الطبية','published',1,UTC_TIMESTAMP(),UTC_TIMESTAMP());

INSERT IGNORE INTO clinic_content_blocks (id, page_id, block_key, type, is_visible, sort_order, data) VALUES
('block-hero-clinic-001','page-home-clinic-001','block-hero','hero',1,0,JSON_OBJECT('title','رعاية صحية متميزة بأحدث التقنيات','subtitle','فريق طبي متخصص يضم نخبة الاستشاريين لتقديم أفضل رعاية صحية شاملة لك ولعائلتك','backgroundImage','https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=1200&h=400&fit=crop','ctaText','احجز موعدك الآن','ctaLink','/clinic/dijla-medical/book')),
('block-about-clinic-001','page-home-clinic-001','block-about','about',1,1,JSON_OBJECT('title','من نحن','description','تأسست عيادات دجلة الطبية في بغداد لتكون مركزًا طبيًا متكاملًا يقدم خدمات صحية عالية الجودة. نجمع بين الخبرة الطبية المتقدمة والتقنيات الحديثة لضمان أفضل نتائج علاجية.','image','https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=600&h=400&fit=crop','features',JSON_ARRAY('فريق طبي متخصص','أحدث الأجهزة','بيئة آمنة ومعقمة','خدمة على مدار الساعة'))),
('block-services-clinic-001','page-home-clinic-001','block-services','services',1,2,JSON_OBJECT('title','خدماتنا','subtitle','نقدم مجموعة متكاملة من الخدمات الطبية والتشخيصية')),
('block-doctors-clinic-001','page-home-clinic-001','block-doctors','doctors',1,3,JSON_OBJECT('title','فريقنا الطبي','subtitle','نخبة من الأطباء والاستشاريين المتخصصين')),
('block-reviews-clinic-001','page-home-clinic-001','block-reviews','reviews',1,4,JSON_OBJECT('title','آراء مرضانا','subtitle','تظهر التقييمات الحقيقية بعد استقبال آراء المرضى')),
('block-contact-clinic-001','page-home-clinic-001','block-contact','contact',1,5,JSON_OBJECT('title','تواصل معنا','phone','+9647701234567','email','info@dijla-medical.iq','address','بغداد، العراق','mapUrl','','workingHours','الأحد - الخميس: 9 ص - 5 م'));

INSERT IGNORE INTO notification_channels (id, clinic_id, channel, provider, phone_number, instance_id, is_connected, is_active, last_sync_at)
VALUES ('notif-channel-001','clinic-001','whatsapp','whatsapp_business','+9647701234567','instance_demo',0,1,NULL);

INSERT IGNORE INTO notification_templates (id, clinic_id, template_key, channel, name, description, trigger_event, delay_minutes, body, variables, is_active) VALUES
('tpl-confirm-clinic-001','clinic-001','tpl-confirm','whatsapp','تأكيد الحجز','يُرسل فور تأكيد الموعد','booking_confirmed',0,'مرحبًا {patient_name} 👋\n\nتم تأكيد موعدك في {clinic_name}\n📅 التاريخ: {date}\n🕐 الوقت: {time}\n👨‍⚕️ الطبيب: {doctor_name}\n📋 رقمك المرجعي: {ref_number}\n\nنراك قريبًا! ✨',JSON_ARRAY('patient_name','clinic_name','date','time','doctor_name','ref_number'),1),
('tpl-reminder-24h-clinic-001','clinic-001','tpl-reminder-24h','whatsapp','تذكير قبل 24 ساعة','يُرسل قبل الموعد بيوم','appointment_reminder_24h',-1440,'تذكير 🔔\n\nمرحبًا {patient_name}، لديك موعد غدًا:\n📅 {date} — الساعة {time}\n🏥 {clinic_name}\n👨‍⚕️ {doctor_name}\n\n📌 يرجى إحضار بطاقة الهوية والتقارير السابقة.\n\nللإلغاء أو التأجيل، تواصل معنا على: {clinic_phone}',JSON_ARRAY('patient_name','date','time','clinic_name','doctor_name','clinic_phone'),1),
('tpl-reminder-2h-clinic-001','clinic-001','tpl-reminder-2h','whatsapp','تذكير قبل ساعتين','يُرسل قبل الموعد بساعتين','appointment_reminder_2h',-120,'تنبيه ⏰\n\n{patient_name}، موعدك بعد ساعتين!\n🕐 الساعة {time}\n📍 {clinic_name}\n\nنحن بانتظارك 🙏',JSON_ARRAY('patient_name','time','clinic_name'),1),
('tpl-cancel-clinic-001','clinic-001','tpl-cancel','whatsapp','إلغاء الموعد','يُرسل عند إلغاء الموعد','appointment_cancelled',0,'مرحبًا {patient_name}\n\nتم إلغاء موعدك يوم {date} الساعة {time}.\n\nلإعادة الحجز، زر الرابط:\n{booking_link}\n\nشكرًا لتفهمك 🙏',JSON_ARRAY('patient_name','date','time','booking_link'),1),
('tpl-queue-called-clinic-001','clinic-001','tpl-queue-called','whatsapp','استدعاء الدور','يُرسل عندما يتم استدعاء المريض في الطابور','queue_called',0,'مرحبًا {patient_name}\n\nتم استدعاء دورك الآن في {clinic_name}.\n👨‍⚕️ الطبيب: {doctor_name}\n🚪 الغرفة: {room_number}\n🔢 رقمك: {queue_number}\n\nيرجى التوجه إلى الاستقبال/الغرفة.',JSON_ARRAY('patient_name','clinic_name','doctor_name','room_number','queue_number'),1),
('tpl-noshow-clinic-001','clinic-001','tpl-noshow','whatsapp','عدم الحضور','يُرسل إذا لم يحضر المريض','appointment_no_show',30,'{patient_name}، لاحظنا عدم حضورك لموعدك اليوم الساعة {time}.\n\nإذا كان لديك ظرف طارئ، يمكنك إعادة الحجز:\n{booking_link}\n\nصحتك تهمنا 💙',JSON_ARRAY('patient_name','time','booking_link'),0),
('tpl-followup-clinic-001','clinic-001','tpl-followup','whatsapp','متابعة بعد الزيارة','يُرسل بعد انتهاء الزيارة','visit_followup',1440,'مرحبًا {patient_name} 💙\n\nنأمل أنك بخير بعد زيارتك لـ {clinic_name}.\n\nإذا كان لديك أي استفسار، لا تتردد بالتواصل.\n\n⭐ نسعد بتقييمك:\n{review_link}\n\nسلامتك تهمنا!',JSON_ARRAY('patient_name','clinic_name','review_link'),1);

-- Example queue rows for display/testing.
INSERT IGNORE INTO live_queue (id, clinic_id, appointment_id, patient_id, doctor_id, patient_name, reference_number, daily_sequence, doctor_name, room_number, status, priority, queue_date, notes)
VALUES
('queue-001','clinic-001','apt-004','pat-004','doc-004','هدى الزهراني','CL-20241220-004',1,'د. فاطمة الحربي','1','in_consultation',0,CURRENT_DATE,'من المواعيد'),
('queue-002','clinic-001','apt-002','pat-002','doc-002','منى الغامدي','CL-20241220-002',2,'د. سارة العتيبي','2','called',0,CURRENT_DATE,'من المواعيد'),
('queue-003','clinic-001','apt-001','pat-001','doc-001','عبدالله السبيعي','CL-20241220-001',3,'د. أحمد الشمري','1','waiting',0,CURRENT_DATE,'من المواعيد');

-- End of schema.

-- =========================================================
-- Email OTP Upgrade
-- =========================================================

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

-- =========================================================
-- Security Upgrade
-- =========================================================

USE clinic_link;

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

SET @schema_name = DATABASE();

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE user_sessions ADD COLUMN last_seen_at DATETIME NULL AFTER created_at',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'user_sessions' AND column_name = 'last_seen_at'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE user_sessions ADD COLUMN revoked_reason VARCHAR(120) NULL AFTER revoked_at',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'user_sessions' AND column_name = 'revoked_reason'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE user_sessions ADD COLUMN session_fingerprint VARCHAR(128) NULL AFTER user_agent',
    'SELECT 1')
  FROM information_schema.columns
  WHERE table_schema = @schema_name AND table_name = 'user_sessions' AND column_name = 'session_fingerprint'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'CREATE INDEX idx_user_sessions_expires ON user_sessions (expires_at, revoked_at)',
    'SELECT 1')
  FROM information_schema.statistics
  WHERE table_schema = @schema_name AND table_name = 'user_sessions' AND index_name = 'idx_user_sessions_expires'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- =========================================================
-- WhatsApp Real Integration Upgrade
-- =========================================================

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

-- =========================================================
-- Admin Login Reset
-- =========================================================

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

-- =========================================================
-- Session Records Upgrade
-- =========================================================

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
