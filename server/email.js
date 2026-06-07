import nodemailer from 'nodemailer';
import { uuid } from './utils.js';
import { query } from './db.js';

let cachedTransporter = null;
let cachedSignature = '';

export function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function smtpSignature() {
  return [
    process.env.SMTP_HOST || '',
    process.env.SMTP_PORT || '',
    process.env.SMTP_SECURE || '',
    process.env.SMTP_USER || '',
  ].join('|');
}

function getTransporter() {
  if (!isEmailConfigured()) return null;
  const signature = smtpSignature();
  if (cachedTransporter && cachedSignature === signature) return cachedTransporter;

  cachedSignature = signature;
  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: String(process.env.SMTP_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false',
    },
  });
  return cachedTransporter;
}

export async function ensureEmailSchema() {
  await query(`CREATE TABLE IF NOT EXISTS email_delivery_logs (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
}

function mailFrom() {
  return process.env.MAIL_FROM || process.env.SMTP_FROM || `Clinic Link <${process.env.SMTP_USER || 'no-reply@cliniclink.app'}>`;
}

function htmlShell({ title, intro, code, footer }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;background:#f6f8fb;font-family:Tahoma,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f8fb;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e7eb;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="padding:28px 28px 8px;text-align:right;">
              <div style="font-size:14px;color:#64748b;margin-bottom:8px;">Clinic Link</div>
              <h1 style="font-size:24px;line-height:1.5;margin:0;color:#111827;">${escapeHtml(title)}</h1>
              <p style="font-size:15px;line-height:1.9;color:#475569;margin:12px 0 0;">${escapeHtml(intro)}</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:22px 28px;">
              <div style="display:inline-block;direction:ltr;letter-spacing:10px;font-size:34px;font-weight:800;color:#0f172a;background:#eef6ff;border:1px solid #bfdbfe;border-radius:14px;padding:16px 18px;">${escapeHtml(code)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px 28px;text-align:right;">
              <p style="font-size:13px;line-height:1.8;color:#64748b;margin:0;">${escapeHtml(footer || 'الكود صالح لمدة 10 دقائق. إذا لم تطلب هذا الكود يمكنك تجاهل الرسالة.')}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function purposeLabel(purpose) {
  switch (purpose) {
    case 'signup': return 'إنشاء الحساب';
    case 'login': return 'تسجيل الدخول';
    case 'password_reset': return 'إعادة تعيين كلمة المرور';
    case 'booking_verification': return 'تأكيد الحجز';
    default: return 'التحقق';
  }
}

export async function sendEmail({ to, subject, text, html, clinicId = null, purpose = 'custom' }) {
  await ensureEmailSchema();
  const logId = uuid();
  await query(
    `INSERT INTO email_delivery_logs (id, clinic_id, purpose, recipient, subject, status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    [logId, clinicId, purpose, to, subject]
  ).catch(() => undefined);

  if (!isEmailConfigured()) {
    const message = 'SMTP is not configured. Add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM to .env';
    await query(
      `UPDATE email_delivery_logs SET status = 'skipped', error_message = ? WHERE id = ?`,
      [message, logId]
    ).catch(() => undefined);
    return { sent: false, skipped: true, error: message, logId };
  }

  try {
    const info = await getTransporter().sendMail({
      from: mailFrom(),
      to,
      subject,
      text,
      html,
    });
    await query(
      `UPDATE email_delivery_logs SET status = 'sent', provider_message_id = ?, sent_at = UTC_TIMESTAMP() WHERE id = ?`,
      [String(info.messageId || ''), logId]
    ).catch(() => undefined);
    return { sent: true, messageId: info.messageId, logId };
  } catch (error) {
    await query(
      `UPDATE email_delivery_logs SET status = 'failed', error_message = ? WHERE id = ?`,
      [String(error.message || error).slice(0, 1000), logId]
    ).catch(() => undefined);
    return { sent: false, error: error.message || String(error), logId };
  }
}

export async function sendOtpEmail({ to, code, purpose = 'signup', clinicName = 'Clinic Link', clinicId = null }) {
  const label = purposeLabel(purpose);
  const subject = `${clinicName || 'Clinic Link'} - رمز التحقق`;
  const intro = `رمز التحقق الخاص بعملية ${label} هو:`;
  const text = `Clinic Link\n\n${intro}\n\n${code}\n\nالكود صالح لمدة 10 دقائق. إذا لم تطلب هذا الكود يمكنك تجاهل الرسالة.`;
  const html = htmlShell({
    title: 'رمز التحقق',
    intro,
    code,
    footer: 'الكود صالح لمدة 10 دقائق. إذا لم تطلب هذا الكود يمكنك تجاهل الرسالة.',
  });
  return sendEmail({ to, subject, text, html, clinicId, purpose });
}

export async function verifyEmailTransport() {
  if (!isEmailConfigured()) return { ok: false, configured: false, message: 'SMTP is not configured' };
  try {
    await getTransporter().verify();
    return { ok: true, configured: true };
  } catch (error) {
    return { ok: false, configured: true, message: error.message || String(error) };
  }
}
