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

export function registerAppointmentRoutes(app) {
  // ---------- Appointments ----------
  app.get('/api/clinics/:clinicId/appointments', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    const params = [req.params.clinicId];
    let where = 'clinic_id = ?';
    if (req.query.reference) { where += ' AND reference_number LIKE ?'; params.push(`%${req.query.reference}%`); }
    if (req.query.phone) {
      const variants = phoneSearchVariants(req.query.phone);
      if (variants.length) {
        where += ` AND (patient_phone IN (${variants.map(() => '?').join(',')}) OR REPLACE(REPLACE(REPLACE(patient_phone, '+', ''), ' ', ''), '-', '') IN (${variants.map(() => '?').join(',')}) OR patient_id IN (SELECT id FROM patients WHERE clinic_id = ? AND normalized_phone IN (${variants.map(() => '?').join(',')})))`;
        params.push(...variants, ...variants.map(v => v.replace(/^\+/, '')), req.params.clinicId, ...variants.map(v => v.replace(/^\+/, '')));
      }
    }
    const rows = await query(`SELECT * FROM appointments WHERE ${where} ORDER BY start_at DESC`, params);
    res.json(ok(rows.map(mapAppointment)));
  });

  app.get('/api/clinics/:clinicId/appointments/lookup', async (req, res) => {
    const clinicId = req.params.clinicId;
    const params = [clinicId];
    let where = 'clinic_id = ?';
    if (req.query.reference) {
      where += ' AND reference_number = ?';
      params.push(String(req.query.reference).trim());
    } else if (req.query.qr) {
      where += ' AND qr_token = ?';
      params.push(String(req.query.qr).trim());
    } else if (req.query.phone) {
      const variants = phoneSearchVariants(req.query.phone);
      if (!variants.length) return res.json(ok([]));
      const digits = variants.map(v => v.replace(/^\+/, ''));
      where += ` AND (patient_phone IN (${variants.map(() => '?').join(',')}) OR REPLACE(REPLACE(REPLACE(patient_phone, '+', ''), ' ', ''), '-', '') IN (${digits.map(() => '?').join(',')}) OR patient_id IN (SELECT id FROM patients WHERE clinic_id = ? AND normalized_phone IN (${digits.map(() => '?').join(',')})))`;
      params.push(...variants, ...digits, clinicId, ...digits);
    } else {
      return res.status(422).json({ message: 'أدخل رقم المرجع أو رقم الهاتف أو رمز QR' });
    }
    const rows = await query(`SELECT * FROM appointments WHERE ${where} ORDER BY start_at DESC LIMIT 20`, params);
    res.json(ok(rows.map(mapAppointment)));
  });

  app.get('/api/appointments/reference/:referenceNumber', async (req, res) => {
    const row = (await query('SELECT * FROM appointments WHERE reference_number = ? LIMIT 1', [req.params.referenceNumber]))[0];
    res.json(ok(row ? mapAppointment(row) : null));
  });

  app.post('/api/clinics/:clinicId/appointments', async (req, res) => {
    requireFields(req.body, ['patient_name', 'patient_phone', 'datetime', 'qr_token', 'reference_number']);
    const id = await transaction(async (conn) => {
      let patientId = req.body.patient_id || null;
      const normalizedPhone = normalizeIraqiPhone(req.body.patient_phone);
      if (!patientId && normalizedPhone) {
        await conn.execute(
          `INSERT INTO patients (id, clinic_id, full_name, phone, normalized_phone, email)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), email = COALESCE(VALUES(email), email)`,
          [uuid(), req.params.clinicId, req.body.patient_name, req.body.patient_phone, normalizedPhone, req.body.patient_email || null]
        );
        const [patients] = await conn.execute('SELECT id FROM patients WHERE clinic_id = ? AND normalized_phone = ? LIMIT 1', [req.params.clinicId, normalizedPhone]);
        patientId = patients[0]?.id || null;
      }
      const appointmentId = uuid();
      const startAt = toDateTime(req.body.datetime || req.body.start_at);
      const endAt = req.body.end_at ? toDateTime(req.body.end_at) : null;
      await conn.execute(
        `INSERT INTO appointments (id, clinic_id, patient_id, patient_name, patient_phone, patient_email, service_id, doctor_id, start_at, end_at, status, qr_token, reference_number, notes, booking_channel, otp_verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
        [appointmentId, req.params.clinicId, patientId, req.body.patient_name, req.body.patient_phone, req.body.patient_email || null, req.body.service_id || null, req.body.doctor_id || null, startAt, endAt, req.body.status || 'confirmed', req.body.qr_token, req.body.reference_number, req.body.notes || null, req.body.booking_channel || 'website']
      );
      await conn.execute(
        `INSERT IGNORE INTO appointment_receipts (appointment_id, receipt_number)
         VALUES (?, ?)`,
        [appointmentId, req.body.reference_number]
      );
      return appointmentId;
    });
    const row = (await query('SELECT * FROM appointments WHERE id = ?', [id]))[0];
    scheduleAppointmentWhatsAppNotifications(id).catch(error => console.warn('WhatsApp appointment notification failed:', error.message));
    res.status(201).json(ok(mapAppointment(row)));
  });

  app.patch('/api/appointments/:appointmentId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('appointments', 'id', req.params.appointmentId));
    const map = { datetime: 'start_at' };
    const allowed = ['patient_name','patient_phone','patient_email','service_id','doctor_id','datetime','start_at','end_at','status','qr_token','reference_number','notes','cancellation_reason'];
    const set = [];
    const params = [];
    for (const field of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        set.push(`${map[field] || field} = ?`);
        params.push(['datetime','start_at','end_at'].includes(field) ? toDateTime(req.body[field]) : req.body[field]);
      }
    }
    if (req.body.status === 'cancelled') set.push('cancelled_at = UTC_TIMESTAMP()');
    if (set.length) await query(`UPDATE appointments SET ${set.join(', ')} WHERE id = ?`, [...params, req.params.appointmentId]);
    const row = (await query('SELECT * FROM appointments WHERE id = ?', [req.params.appointmentId]))[0];
    if (req.body.status === 'cancelled') {
      queueAppointmentWhatsApp(req.params.appointmentId, 'appointment_cancelled')
        .then(ids => Promise.all(ids.map(id => processNotificationLog(id))))
        .catch(error => console.warn('WhatsApp cancellation notification failed:', error.message));
    }
    res.json(ok(mapAppointment(row)));
  });

  app.delete('/api/appointments/:appointmentId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('appointments', 'id', req.params.appointmentId));
    await query('DELETE FROM appointments WHERE id = ?', [req.params.appointmentId]);
    res.json(ok({ deleted: true }));
  });
}
