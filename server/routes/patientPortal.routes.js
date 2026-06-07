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

export function registerPatientPortalRoutes(app) {
  // ---------- Patient portal public appointment lookup ----------
  app.get('/api/patient-portal/appointments', async (req, res) => {
    const reference = String(req.query.reference || '').trim();
    const qr = String(req.query.qr || '').trim();
    const phone = String(req.query.phone || '').trim();

    const where = [];
    const params = [];

    if (reference) {
      where.push('(a.reference_number = ? OR a.reference_number LIKE ?)');
      params.push(reference, `%${reference}%`);
    }
    if (qr) {
      where.push('(a.qr_token = ? OR a.qr_token LIKE ?)');
      params.push(qr, `%${qr}%`);
    }
    if (phone) {
      const variants = phoneSearchVariants(phone);
      if (variants.length) {
        const placeholders = variants.map(() => '?').join(',');
        where.push(`(REPLACE(REPLACE(REPLACE(a.patient_phone, ' ', ''), '-', ''), '+', '') IN (${placeholders}) OR a.patient_phone IN (${placeholders}) OR p.normalized_phone IN (${placeholders}))`);
        params.push(...variants, ...variants, ...variants);
      }
    }

    if (!where.length) return res.json(ok([]));

    const rows = await query(
      `SELECT a.*, c.name AS clinic_name, c.slug AS clinic_slug,
              d.name AS doctor_name, d.specialty AS doctor_specialty, d.avatar_url AS doctor_avatar_url,
              s.name AS service_name, s.type AS service_type
       FROM appointments a
       JOIN clinics c ON c.id = a.clinic_id
       LEFT JOIN patients p ON p.id = a.patient_id
       LEFT JOIN doctors d ON d.id = a.doctor_id
       LEFT JOIN services s ON s.id = a.service_id
       WHERE c.status <> 'deleted' AND (${where.join(' OR ')})
       ORDER BY a.start_at DESC
       LIMIT 20`,
      params
    );
    res.json(ok(rows.map(row => ({
      ...mapAppointment(row),
      clinic_name: row.clinic_name,
      clinic_slug: row.clinic_slug,
      doctor_name: row.doctor_name,
      doctor_specialty: row.doctor_specialty,
      doctor_avatar_url: row.doctor_avatar_url,
      service_name: row.service_name,
      service_type: row.service_type,
    }))));
  });
}
