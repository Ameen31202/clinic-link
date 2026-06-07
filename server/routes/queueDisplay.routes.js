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

export function registerQueueDisplayRoutes(app) {
  app.get('/api/clinics/:clinicId/queue-display-settings', async (req, res) => {
    let row = (await query('SELECT * FROM queue_display_settings WHERE clinic_id = ? LIMIT 1', [req.params.clinicId]))[0];
    if (!row) {
      await query('INSERT IGNORE INTO queue_display_settings (clinic_id) VALUES (?)', [req.params.clinicId]);
      row = (await query('SELECT * FROM queue_display_settings WHERE clinic_id = ? LIMIT 1', [req.params.clinicId]))[0];
    }
    res.json(ok({
      isLive: !!row.is_live,
      isFrozen: !!row.is_frozen,
      isMuted: !!row.is_muted,
      patientsPerPage: row.patients_per_page,
      pageFlipIntervalSeconds: row.page_flip_interval_seconds,
      announcementSoundEnabled: !!row.announcement_sound_enabled,
      displayTitle: row.display_title || '',
    }));
  });

  app.patch('/api/clinics/:clinicId/queue-display-settings', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager','receptionist']);
    await query('INSERT IGNORE INTO queue_display_settings (clinic_id) VALUES (?)', [req.params.clinicId]);
    const map = { isLive:'is_live', isFrozen:'is_frozen', isMuted:'is_muted', patientsPerPage:'patients_per_page', pageFlipIntervalSeconds:'page_flip_interval_seconds', announcementSoundEnabled:'announcement_sound_enabled', displayTitle:'display_title' };
    const set = [];
    const params = [];
    for (const [key, col] of Object.entries(map)) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        set.push(`${col} = ?`);
        params.push(typeof req.body[key] === 'boolean' ? (req.body[key] ? 1 : 0) : req.body[key]);
      }
    }
    if (set.length) await query(`UPDATE queue_display_settings SET ${set.join(', ')} WHERE clinic_id = ?`, [...params, req.params.clinicId]);
    const row = (await query('SELECT * FROM queue_display_settings WHERE clinic_id = ? LIMIT 1', [req.params.clinicId]))[0];
    res.json(ok({ isLive: !!row.is_live, isFrozen: !!row.is_frozen, isMuted: !!row.is_muted, patientsPerPage: row.patients_per_page, pageFlipIntervalSeconds: row.page_flip_interval_seconds, announcementSoundEnabled: !!row.announcement_sound_enabled, displayTitle: row.display_title || '' }));
  });
}
