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

export function registerHealthRoutes(app) {
  app.get('/api/health', async (_req, res) => {
    try {
      await query('SELECT 1');
      const requiredTables = ['users','user_sessions','clinics','clinic_subscriptions'];
      const tableRows = await query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = ? AND table_name IN (${requiredTables.map(() => '?').join(',')})`,
        [process.env.DB_NAME || 'clinic_link', ...requiredTables]
      );
      const existing = tableRows.map(row => String(row.TABLE_NAME || row.table_name));
      const missingTables = requiredTables.filter(name => !existing.includes(name));
      res.json(ok({
        status: missingTables.length ? 'database-incomplete' : 'ok',
        api: true,
        mysql: true,
        email: { configured: isEmailConfigured() },
        database: process.env.DB_NAME || 'clinic_link',
        missingTables,
      }));
    } catch (error) {
      res.status(500).json({
        message: 'API is running but MySQL connection failed',
        api: true,
        mysql: false,
        database: process.env.DB_NAME || 'clinic_link',
        error: error.message,
      });
    }
  });

  app.get('/api/debug/email', async (req, res) => {
    if (process.env.NODE_ENV === 'production') await requireAdminUser(req);
    const result = await verifyEmailTransport();
    res.status(result.ok ? 200 : 500).json(ok(result));
  });

  app.post('/api/debug/email/test', authRateLimit, async (req, res) => {
    if (process.env.NODE_ENV === 'production') await requireAdminUser(req);
    requireFields(req.body, ['email']);
    const code = otpCode();
    const result = await sendOtpEmail({
      to: String(req.body.email).trim().toLowerCase(),
      code,
      purpose: 'custom',
      clinicName: 'Clinic Link',
    });
    res.status(result.sent ? 200 : 502).json(ok({ ...result, demo_otp: process.env.NODE_ENV !== 'production' ? code : undefined }));
  });

  app.get('/api/debug/admin-login', async (req, res) => {
    if (process.env.NODE_ENV === 'production') await requireAdminUser(req);
    try {
      const tables = await query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = ? AND table_name IN ('users','user_sessions')`,
        [process.env.DB_NAME || 'clinic_link']
      );
      const admin = (await query(`SELECT id, email, global_role, status, password_hash IS NOT NULL AS has_password FROM users WHERE LOWER(email) = 'owner@cliniclink.app' LIMIT 1`))[0] || null;
      res.json(ok({ mysql: true, tables, admin }));
    } catch (error) {
      res.status(500).json({ message: error.message, mysql: false });
    }
  });
}
