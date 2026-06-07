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
  otpRateLimit,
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

export function registerAuthRoutes(app) {
  async function sendOtpEmailOrRespond({ email, code, purpose, clinicName = 'Clinic Link', clinicId = null }) {
    const result = await sendOtpEmail({ to: email, code, purpose, clinicName, clinicId });
    const includeDemoOtp = process.env.NODE_ENV !== 'production' && (!result.sent || String(process.env.MAIL_SHOW_DEV_OTP || '0') === '1');
    if (!result.sent && process.env.NODE_ENV === 'production' && String(process.env.EMAIL_STRICT_DELIVERY || '1') === '1') {
      throw appError(`فشل إرسال البريد الإلكتروني: ${result.error || 'SMTP error'}`, 502);
    }
    if (!result.sent) {
      console.warn(`[Email OTP skipped/failed] ${email} ${purpose}: ${code} :: ${result.error || 'SMTP not configured'}`);
    }
    return {
      sent: Boolean(result.sent) || process.env.NODE_ENV !== 'production',
      emailSent: Boolean(result.sent),
      emailConfigured: isEmailConfigured(),
      demo_otp: includeDemoOtp ? code : undefined,
      warning: !result.sent ? 'SMTP غير مفعّل، لذلك تم استخدام كود التطوير محليًا.' : undefined,
    };
  }

  // ---------- Auth ----------
  app.get('/api/auth/session', async (req, res) => {
    const user = await getAuthUser(req);
    res.json(ok({ user: mapUser(user) }));
  });

  app.post('/api/auth/send-otp', otpRateLimit, async (req, res) => {
    requireFields(req.body, ['email']);
    const email = String(req.body.email || '').trim().toLowerCase();
    const purpose = req.body.purpose || 'login';
    const code = otpCode();
    await query(
      `INSERT INTO auth_otps (id, email, purpose, channel, code_hash, expires_at)
       VALUES (?, ?, ?, 'email', ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE))`,
      [uuid(), email, purpose, sha256(code)]
    );
    const delivery = await sendOtpEmailOrRespond({ email, code, purpose, clinicName: 'Clinic Link' });
    res.json(ok(delivery));
  });

  async function verifyOtp(email, token, purpose) {
    const rows = await query(
      `SELECT * FROM auth_otps
       WHERE email = ? AND purpose = ? AND verified_at IS NULL AND consumed_at IS NULL AND expires_at > UTC_TIMESTAMP()
       ORDER BY created_at DESC LIMIT 1`,
      [email, purpose]
    );
    const otp = rows[0];
    if (!otp) return false;
    if (Number(otp.attempts || 0) >= Number(otp.max_attempts || 5)) return false;
    if (otp.code_hash !== sha256(token)) {
      await query(`UPDATE auth_otps SET attempts = attempts + 1 WHERE id = ?`, [otp.id]);
      return false;
    }
    await query(`UPDATE auth_otps SET verified_at = UTC_TIMESTAMP(), consumed_at = UTC_TIMESTAMP() WHERE id = ?`, [otp.id]);
    return true;
  }

  app.post('/api/auth/verify-signup', authRateLimit, async (req, res) => {
    requireFields(req.body, ['email', 'token', 'password', 'username']);
    assertStrongPassword(req.body.password);
    const valid = await verifyOtp(req.body.email, req.body.token, 'signup');
    if (!valid) return res.status(401).json({ message: 'Invalid or expired OTP' });

    const existing = await query('SELECT * FROM users WHERE email = ? LIMIT 1', [req.body.email]);
    let user = existing[0];
    if (!user) {
      const id = uuid();
      await query(
        `INSERT INTO users (id, full_name, email, phone, password_hash, global_role, email_verified_at, metadata)
         VALUES (?, ?, ?, ?, ?, 'clinic_owner', UTC_TIMESTAMP(), JSON_OBJECT('username', ?))`,
        [id, req.body.username, req.body.email, req.body.phone || null, hashPassword(req.body.password), req.body.username]
      );
      user = (await query('SELECT * FROM users WHERE id = ?', [id]))[0];
    } else {
      await query(
        `UPDATE users SET full_name = ?, password_hash = ?, email_verified_at = COALESCE(email_verified_at, UTC_TIMESTAMP()), status = 'active', metadata = JSON_OBJECT('username', ?) WHERE id = ?`,
        [req.body.username, hashPassword(req.body.password), req.body.username, user.id]
      );
      user = (await query('SELECT * FROM users WHERE id = ?', [user.id]))[0];
    }
    const token = await createSession(user.id, req);
    res.json(ok({ user: mapUser(user), token }));
  });

  app.post('/api/auth/login', authRateLimit, async (req, res) => {
    requireFields(req.body, ['email', 'password']);
    const rows = await query('SELECT * FROM users WHERE email = ? AND status = \'active\' LIMIT 1', [req.body.email]);
    const user = rows[0];
    if (!user || !verifyPassword(req.body.password, user.password_hash)) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    await query('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
    const token = await createSession(user.id, req);
    res.json(ok({ user: mapUser(user), token }));
  });

  app.post('/api/auth/verify-login-otp', authRateLimit, async (req, res) => {
    requireFields(req.body, ['email', 'token']);
    const valid = await verifyOtp(req.body.email, req.body.token, 'login');
    if (!valid) return res.status(401).json({ message: 'Invalid or expired OTP' });
    const user = (await query('SELECT * FROM users WHERE email = ? AND status = \'active\' LIMIT 1', [req.body.email]))[0];
    if (!user) return res.status(404).json({ message: 'User not found' });
    const token = await createSession(user.id, req);
    res.json(ok({ user: mapUser(user), token }));
  });

  app.post('/api/auth/reset-password/send', otpRateLimit, async (req, res) => {
    requireFields(req.body, ['email']);
    const email = String(req.body.email || '').trim().toLowerCase();
    const code = otpCode();
    await query(
      `INSERT INTO auth_otps (id, email, purpose, channel, code_hash, expires_at)
       VALUES (?, ?, 'password_reset', 'email', ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE))`,
      [uuid(), email, sha256(code)]
    );
    const delivery = await sendOtpEmailOrRespond({ email, code, purpose: 'password_reset', clinicName: 'Clinic Link' });
    res.json(ok(delivery));
  });

  app.post('/api/auth/reset-password/verify', authRateLimit, async (req, res) => {
    requireFields(req.body, ['email', 'token']);
    const valid = await verifyOtp(req.body.email, req.body.token, 'password_reset');
    if (!valid) return res.status(401).json({ message: 'Invalid or expired OTP' });
    const resetToken = randomToken(32);
    await query(
      `INSERT INTO auth_otps (id, email, purpose, channel, code_hash, expires_at, verified_at)
       VALUES (?, ?, 'password_reset', 'email', ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE), UTC_TIMESTAMP())`,
      [uuid(), req.body.email, sha256(resetToken)]
    );
    res.json(ok({ verified: true, resetToken }));
  });

  app.post('/api/auth/reset-password/update', authRateLimit, async (req, res) => {
    requireFields(req.body, ['email', 'password', 'resetToken']);
    assertStrongPassword(req.body.password);
    const resetRow = (await query(
      `SELECT * FROM auth_otps
       WHERE email = ? AND purpose = 'password_reset' AND code_hash = ? AND verified_at IS NOT NULL AND consumed_at IS NULL AND expires_at > UTC_TIMESTAMP()
       ORDER BY created_at DESC LIMIT 1`,
      [req.body.email, sha256(req.body.resetToken)]
    ))[0];
    if (!resetRow) return res.status(401).json({ message: 'رابط/رمز إعادة تعيين كلمة المرور غير صالح أو منتهي' });
    await query('UPDATE users SET password_hash = ? WHERE email = ?', [hashPassword(req.body.password), req.body.email]);
    await query('UPDATE auth_otps SET consumed_at = UTC_TIMESTAMP() WHERE id = ?', [resetRow.id]);
    await query(
      `UPDATE user_sessions s JOIN users u ON u.id = s.user_id
       SET s.revoked_at = UTC_TIMESTAMP(), s.revoked_reason = 'password_reset'
       WHERE u.email = ? AND s.revoked_at IS NULL`,
      [req.body.email]
    ).catch(() => undefined);
    res.json(ok({ updated: true }));
  });

  app.post('/api/auth/logout', async (req, res) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (token) await query('UPDATE user_sessions SET revoked_at = UTC_TIMESTAMP() WHERE refresh_token_hash = ?', [sha256(token)]);
    res.json(ok({ logged_out: true }));
  });
}
