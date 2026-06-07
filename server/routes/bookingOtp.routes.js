import * as ctx from '../context.js';

const {
  apiRateLimit,
  appError,
  assertStrongPassword,
  authRateLimit,
  bool,
  clinicIdByEntity,
  createRateLimit,
  createSession,
  createSlug,
  decryptSecret,
  encryptSecret,
  ensureDefaultWhatsAppTemplates,
  getAuthUser,
  getClinicRows,
  hashPassword,
  isAdminUser,
  isEmailConfigured,
  mapAppointment,
  mapClinic,
  mapDoctor,
  mapService,
  mapUser,
  normalizeIraqiPhone,
  ok,
  otpCode,
  parseJson,
  phoneSearchVariants,
  pool,
  processDueWhatsAppNotifications,
  processNotificationLog,
  query,
  queueAppointmentWhatsApp,
  queueQueueCalledWhatsApp,
  randomToken,
  requireAdminUser,
  requireAuthUser,
  requireClinicAccess,
  requireFields,
  scheduleAppointmentWhatsAppNotifications,
  sendBookingOtpViaWhatsApp,
  sendOtpEmail,
  sha256,
  toDateTime,
  transaction,
  uploadRateLimit,
  uuid,
  verifyEmailTransport,
  verifyPassword,
} = ctx;

export function registerBookingOtpRoutes(app) {
  // ---------- Public booking OTP ----------
  const bookingOtpSendRateLimit = createRateLimit({ windowMs: 60 * 1000, max: Number(process.env.RATE_LIMIT_BOOKING_OTP_PER_MINUTE || 6), keyPrefix: 'booking-otp-send', message: 'تم إرسال كود سابقًا. انتظر دقيقة قبل طلب كود جديد.' });

  app.post('/api/clinics/:clinicId/booking-otp', bookingOtpSendRateLimit, async (req, res) => {
    const method = req.body.method || req.body.channel || 'email';
    if (!['phone', 'whatsapp', 'email'].includes(method)) throw appError('طريقة تحقق غير مدعومة', 422);
    if (method === 'email') requireFields(req.body, ['email']);
    else requireFields(req.body, ['phone']);

    const clinic = (await query('SELECT name FROM clinics WHERE id = ? LIMIT 1', [req.params.clinicId]))[0];
    const normalizedPhone = normalizeIraqiPhone(req.body.phone);
    const email = String(req.body.email || '').trim().toLowerCase();

    if (method === 'phone') {
      return res.status(501).json({ message: 'إرسال SMS غير مفعل حاليًا. اختر البريد الإلكتروني أو فعّل مزود SMS.' });
    }

    if (method === 'whatsapp') {
      const channel = (await query("SELECT id, is_connected FROM notification_channels WHERE clinic_id = ? AND channel = 'whatsapp' AND is_active = 1 AND is_connected = 1 LIMIT 1", [req.params.clinicId]))[0];
      if (!channel) {
        return res.status(400).json({ message: 'واتساب غير مربوط لهذه العيادة. اختر البريد الإلكتروني أو أكمل إعدادات واتساب.' });
      }
    }

    if (method === 'email' && !isEmailConfigured() && process.env.EMAIL_STRICT_DELIVERY === '1') {
      return res.status(400).json({ message: 'إرسال البريد غير مفعل. تأكد من إعدادات SMTP.' });
    }

    const recentParams = method === 'email'
      ? [req.params.clinicId, email]
      : [req.params.clinicId, normalizedPhone];
    const recentWhere = method === 'email'
      ? "clinic_id = ? AND patient_email = ? AND method = 'email'"
      : "clinic_id = ? AND REPLACE(REPLACE(REPLACE(patient_phone, '+', ''), ' ', ''), '-', '') IN (?, ?) AND method = ?";
    let recent = null;
    if (method === 'email') {
      recent = (await query(
        `SELECT id, TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS age_seconds
         FROM booking_verifications
         WHERE ${recentWhere} AND status = 'pending' AND expires_at > UTC_TIMESTAMP()
         ORDER BY created_at DESC LIMIT 1`,
        recentParams
      ))[0];
    } else {
      recent = (await query(
        `SELECT id, TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS age_seconds
         FROM booking_verifications
         WHERE clinic_id = ? AND method = ? AND status = 'pending' AND expires_at > UTC_TIMESTAMP()
           AND (patient_phone = ? OR REPLACE(REPLACE(REPLACE(patient_phone, '+', ''), ' ', ''), '-', '') IN (?, ?))
         ORDER BY created_at DESC LIMIT 1`,
        [req.params.clinicId, method, req.body.phone || null, normalizedPhone, normalizedPhone.replace(/^964/, '0')]
      ))[0];
    }
    if (recent && Number(recent.age_seconds || 999) < 60) {
      return res.json(ok({ verificationId: recent.id, sent: true, channel: method, reused: true, retryAfterSeconds: 60 - Number(recent.age_seconds || 0), expiresInSeconds: 600 }));
    }

    const code = otpCode();
    const verificationId = uuid();
    await query(
      `INSERT INTO booking_verifications (id, clinic_id, patient_phone, patient_email, method, code_hash, status, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE))`,
      [verificationId, req.params.clinicId, req.body.phone || null, email || null, method, sha256(code)]
    );

    let delivery = { sent: true };
    if (method === 'whatsapp') {
      const result = await sendBookingOtpViaWhatsApp({ clinicId: req.params.clinicId, phone: req.body.phone, patientName: req.body.patient_name || '', code });
      if (!result?.sent) return res.status(502).json({ message: result?.error || 'فشل إرسال كود واتساب. تأكد من إعدادات WhatsApp.' });
      delivery = { sent: true, whatsappSent: true };
    } else if (method === 'email') {
      delivery = await sendOtpEmailOrRespond({
        email,
        code,
        purpose: 'booking_verification',
        clinicName: clinic?.name || 'Clinic Link',
        clinicId: req.params.clinicId,
      });
    }

    res.json(ok({ verificationId, sent: true, channel: method, expiresInSeconds: 600, ...delivery }));
  });

  app.post('/api/clinics/:clinicId/booking-otp/verify', async (req, res) => {
    requireFields(req.body, ['verificationId', 'code']);
    const row = (await query(
      `SELECT * FROM booking_verifications
       WHERE id = ? AND clinic_id = ? AND status = 'pending' AND expires_at > UTC_TIMESTAMP()
       LIMIT 1`,
      [req.body.verificationId, req.params.clinicId]
    ))[0];
    if (!row) return res.status(401).json({ message: 'رمز التحقق منتهي أو غير موجود' });
    if (Number(row.attempts || 0) >= 5) return res.status(429).json({ message: 'تم تجاوز عدد المحاولات' });
    if (row.code_hash !== sha256(req.body.code)) {
      await query('UPDATE booking_verifications SET attempts = attempts + 1 WHERE id = ?', [row.id]);
      return res.status(401).json({ message: 'رمز التحقق غير صحيح' });
    }
    await query("UPDATE booking_verifications SET status = 'verified', verified_at = UTC_TIMESTAMP() WHERE id = ?", [row.id]);
    res.json(ok({ verified: true, verificationId: row.id }));
  });
}
