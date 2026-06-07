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

export function registerLiveQueueRoutes(app) {
  // ---------- Live queue ----------
  app.get('/api/live-queue', async (req, res) => {
    const clinicId = req.query.clinicId || 'clinic-001';
    const activeOnly = req.query.activeOnly === 'true';
    const params = [clinicId];
    let where = 'clinic_id = ? AND queue_date = CURRENT_DATE';
    if (activeOnly) where += " AND status IN ('waiting','called','in_consultation')";
    const rows = await query(`SELECT * FROM live_queue WHERE ${where} ORDER BY daily_sequence ASC`, params);
    res.json(ok(rows));
  });

  app.post('/api/live-queue', async (req, res) => {
    const clinicId = req.body.clinic_id || req.body.clinicId || 'clinic-001';
    await requireClinicAccess(req, clinicId);
    requireFields({ ...req.body, clinic_id: clinicId }, ['clinic_id', 'patient_name', 'doctor_name']);
    const [resultSets] = await pool.query('CALL sp_add_queue_entry(?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      clinicId,
      req.body.appointment_id || null,
      req.body.patient_id || null,
      req.body.doctor_id || null,
      req.body.patient_name,
      req.body.reference_number || '',
      req.body.doctor_name,
      req.body.room_number || '1',
      req.body.notes || null,
    ]);
    const row = Array.isArray(resultSets) && Array.isArray(resultSets[0]) ? resultSets[0][0] : null;
    res.status(201).json(ok(row));
  });

  app.patch('/api/live-queue/:id', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('live_queue', 'id', req.params.id));
    const allowed = ['patient_name','reference_number','daily_sequence','doctor_name','room_number','status','priority','called_at','entered_at','completed_at','skipped_at','notes'];
    const set = [];
    const params = [];
    for (const field of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        set.push(`${field} = ?`);
        params.push(['called_at','entered_at','completed_at','skipped_at'].includes(field) ? toDateTime(req.body[field]) : req.body[field]);
      }
    }
    if (set.length) await query(`UPDATE live_queue SET ${set.join(', ')} WHERE id = ?`, [...params, req.params.id]);
    const row = (await query('SELECT * FROM live_queue WHERE id = ?', [req.params.id]))[0];
    if (req.body.status === 'called') {
      queueQueueCalledWhatsApp(req.params.id).catch(error => console.warn('WhatsApp queue-called notification failed:', error.message));
    }
    res.json(ok(row));
  });

  app.delete('/api/live-queue/:id', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('live_queue', 'id', req.params.id));
    await query('DELETE FROM live_queue WHERE id = ?', [req.params.id]);
    res.json(ok({ deleted: true }));
  });

  app.post('/api/live-queue/reset', async (req, res) => {
    const clinicId = req.body.clinicId || req.body.clinic_id || 'clinic-001';
    await requireClinicAccess(req, clinicId);
    const [resultSets] = await pool.query('CALL sp_reset_daily_queue(?)', [clinicId]);
    const count = Array.isArray(resultSets) && Array.isArray(resultSets[0]) ? resultSets[0][0]?.archived_deleted_count || 0 : 0;
    res.json(ok(count));
  });
}
