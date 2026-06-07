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

export function registerServiceRoutes(app) {
  // ---------- Services ----------
  app.get('/api/clinics/:clinicId/services', async (req, res) => {
    const rows = await query('SELECT * FROM services WHERE clinic_id = ? ORDER BY sort_order ASC, created_at DESC', [req.params.clinicId]);
    res.json(ok(rows.map(mapService)));
  });

  app.post('/api/clinics/:clinicId/services', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    requireFields(req.body, ['name']);
    const id = uuid();
    await query(
      `INSERT INTO services (id, clinic_id, name, type, description, price_range, duration_minutes, is_active, icon)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.clinicId, req.body.name, req.body.type || 'consultation', req.body.description || '', req.body.price_range || '', Number(req.body.duration || req.body.duration_minutes || 30), req.body.is_active === false ? 0 : 1, req.body.icon || 'Stethoscope']
    );
    const row = (await query('SELECT * FROM services WHERE id = ?', [id]))[0];
    res.status(201).json(ok(mapService(row)));
  });

  app.patch('/api/services/:serviceId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('services', 'id', req.params.serviceId), ['owner','admin','manager']);
    const map = { duration: 'duration_minutes', duration_minutes: 'duration_minutes' };
    const allowed = ['name','type','description','price_range','price_min_iqd','price_max_iqd','duration','duration_minutes','is_active','icon','sort_order'];
    const set = [];
    const params = [];
    for (const field of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        set.push(`${map[field] || field} = ?`);
        params.push(field === 'is_active' ? (bool(req.body[field]) ? 1 : 0) : req.body[field]);
      }
    }
    if (set.length) await query(`UPDATE services SET ${set.join(', ')} WHERE id = ?`, [...params, req.params.serviceId]);
    const row = (await query('SELECT * FROM services WHERE id = ?', [req.params.serviceId]))[0];
    res.json(ok(mapService(row)));
  });

  app.delete('/api/services/:serviceId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('services', 'id', req.params.serviceId), ['owner','admin','manager']);
    await query('DELETE FROM services WHERE id = ?', [req.params.serviceId]);
    res.json(ok({ deleted: true }));
  });
}
