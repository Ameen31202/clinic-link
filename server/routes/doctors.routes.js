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

export function registerDoctorRoutes(app) {
  // ---------- Doctors ----------
  app.get('/api/clinics/:clinicId/doctors', async (req, res) => {
    const rows = await query('SELECT * FROM doctors WHERE clinic_id = ? ORDER BY display_order ASC, created_at DESC', [req.params.clinicId]);
    const doctors = await Promise.all(rows.map(row => mapDoctor(row)));
    res.json(ok(doctors));
  });

  app.post('/api/clinics/:clinicId/doctors', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    requireFields(req.body, ['name', 'specialty']);
    const id = await transaction(async (conn) => {
      const doctorId = uuid();
      await conn.execute(
        `INSERT INTO doctors (id, clinic_id, name, specialty, bio, avatar_url, status, room_number)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [doctorId, req.params.clinicId, req.body.name, req.body.specialty, req.body.bio || '', req.body.avatar_url || null, req.body.status || 'available', req.body.room_number || null]
      );
      if (Array.isArray(req.body.sub_specialties)) {
        for (const name of req.body.sub_specialties) await conn.execute('INSERT IGNORE INTO doctor_sub_specialties (doctor_id, name) VALUES (?, ?)', [doctorId, name]);
      }
      if (Array.isArray(req.body.certifications)) {
        let i = 0;
        for (const certification of req.body.certifications) await conn.execute('INSERT INTO doctor_certifications (doctor_id, certification, sort_order) VALUES (?, ?, ?)', [doctorId, certification, i++]);
      }
      if (Array.isArray(req.body.services)) {
        for (const serviceId of req.body.services) await conn.execute('INSERT IGNORE INTO doctor_services (doctor_id, service_id, is_active) VALUES (?, ?, 1)', [doctorId, serviceId]);
      }
      if (Array.isArray(req.body.schedule)) {
        for (const s of req.body.schedule) await conn.execute(
          `INSERT INTO doctor_schedule_slots (doctor_id, day_of_week, start_time, end_time, is_active)
           VALUES (?, ?, ?, ?, ?)`,
          [doctorId, s.day, `${s.startTime || '09:00'}:00`.slice(0,8), `${s.endTime || '17:00'}:00`.slice(0,8), s.isActive === false ? 0 : 1]
        );
      }
      return doctorId;
    });
    const row = (await query('SELECT * FROM doctors WHERE id = ?', [id]))[0];
    res.status(201).json(ok(await mapDoctor(row)));
  });

  app.patch('/api/doctors/:doctorId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('doctors', 'id', req.params.doctorId), ['owner','admin','manager']);
    await transaction(async (conn) => {
      const allowed = ['name','specialty','bio','avatar_url','status','next_available','room_number','display_order'];
      const set = [];
      const params = [];
      for (const field of allowed) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
          set.push(`${field} = ?`);
          params.push(field === 'next_available' ? toDateTime(req.body[field]) : req.body[field]);
        }
      }
      if (set.length) await conn.execute(`UPDATE doctors SET ${set.join(', ')} WHERE id = ?`, [...params, req.params.doctorId]);
      if (Array.isArray(req.body.sub_specialties)) {
        await conn.execute('DELETE FROM doctor_sub_specialties WHERE doctor_id = ?', [req.params.doctorId]);
        for (const name of req.body.sub_specialties) await conn.execute('INSERT IGNORE INTO doctor_sub_specialties (doctor_id, name) VALUES (?, ?)', [req.params.doctorId, name]);
      }
      if (Array.isArray(req.body.certifications)) {
        await conn.execute('DELETE FROM doctor_certifications WHERE doctor_id = ?', [req.params.doctorId]);
        let i = 0;
        for (const certification of req.body.certifications) await conn.execute('INSERT INTO doctor_certifications (doctor_id, certification, sort_order) VALUES (?, ?, ?)', [req.params.doctorId, certification, i++]);
      }
      if (Array.isArray(req.body.services)) {
        await conn.execute('DELETE FROM doctor_services WHERE doctor_id = ?', [req.params.doctorId]);
        for (const serviceId of req.body.services) await conn.execute('INSERT IGNORE INTO doctor_services (doctor_id, service_id, is_active) VALUES (?, ?, 1)', [req.params.doctorId, serviceId]);
      }
      if (Array.isArray(req.body.schedule)) {
        await conn.execute('DELETE FROM doctor_schedule_slots WHERE doctor_id = ?', [req.params.doctorId]);
        for (const s of req.body.schedule) await conn.execute(
          `INSERT INTO doctor_schedule_slots (doctor_id, day_of_week, start_time, end_time, is_active)
           VALUES (?, ?, ?, ?, ?)`,
          [req.params.doctorId, s.day, `${s.startTime || '09:00'}:00`.slice(0,8), `${s.endTime || '17:00'}:00`.slice(0,8), s.isActive === false ? 0 : 1]
        );
      }
    });
    const row = (await query('SELECT * FROM doctors WHERE id = ?', [req.params.doctorId]))[0];
    res.json(ok(await mapDoctor(row)));
  });

  app.get('/api/doctors/:doctorId', async (req, res) => {
    const row = (await query('SELECT * FROM doctors WHERE id = ? LIMIT 1', [req.params.doctorId]))[0];
    if (!row) return res.status(404).json({ message: 'Doctor not found' });
    const doctor = await mapDoctor(row);
    const clinicRows = await getClinicRows('c.id = ? LIMIT 1', [row.clinic_id]);
    const services = (await query(
      `SELECT s.* FROM services s JOIN doctor_services ds ON ds.service_id = s.id AND ds.doctor_id = ? WHERE s.is_active = 1 ORDER BY s.sort_order ASC`,
      [req.params.doctorId]
    )).map(mapService);
    const reviews = await query(
      `SELECT id, patient_name, rating, comment, created_at FROM reviews WHERE doctor_id = ? AND is_visible = 1 AND moderation_status = 'approved' ORDER BY created_at DESC LIMIT 20`,
      [req.params.doctorId]
    );
    res.json(ok({ doctor, clinic: clinicRows[0] ? mapClinic(clinicRows[0]) : null, services, reviews: reviews.map(r => ({ id: r.id, patientName: r.patient_name, rating: Number(r.rating || 0), comment: r.comment || '', created_at: r.created_at })) }));
  });

  app.delete('/api/doctors/:doctorId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('doctors', 'id', req.params.doctorId), ['owner','admin','manager']);
    await query('DELETE FROM doctors WHERE id = ?', [req.params.doctorId]);
    res.json(ok({ deleted: true }));
  });
}
