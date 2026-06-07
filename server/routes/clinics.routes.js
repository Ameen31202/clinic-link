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

export function registerClinicRoutes(app) {
  // ---------- Clinics ----------
  app.get('/api/clinics', async (req, res) => {
    const { ownerId, active } = req.query;
    let where = '1=1';
    const params = [];
    if (ownerId) {
      const user = await requireAuthUser(req);
      if (!isAdminUser(user) && user.id !== ownerId) throw appError('لا يمكنك عرض عيادات مستخدم آخر', 403);
      where += ' AND c.owner_id = ?'; params.push(ownerId);
    }
    if (active === 'true') { where += " AND c.status = 'active' AND c.public_profile_enabled = 1 AND c.search_visible = 1"; }
    where += ' ORDER BY c.created_at DESC';
    const rows = await getClinicRows(where, params);
    res.json(ok(rows.map(mapClinic)));
  });

  app.get('/api/clinics/:idOrSlug', async (req, res) => {
    const rows = await getClinicRows('(c.id = ? OR c.slug = ?) LIMIT 1', [req.params.idOrSlug, req.params.idOrSlug]);
    if (!rows[0]) return res.status(404).json({ message: 'Clinic not found' });
    res.json(ok(mapClinic(rows[0])));
  });

  app.post('/api/clinics', async (req, res) => {
    const authUser = await requireAuthUser(req);
    requireFields(req.body, ['name', 'specialty', 'city']);
    req.body.ownerId = authUser.id;
    const clinic = await transaction(async (conn) => {
      const id = uuid();
      let slug = createSlug(req.body.slug || req.body.name);
      const [dupes] = await conn.execute('SELECT id FROM clinics WHERE slug = ? LIMIT 1', [slug]);
      if (dupes.length) slug = `${slug}-${Date.now().toString(36)}`;
      await conn.execute(
        `INSERT INTO clinics (id, owner_id, name, slug, specialty_text, city, address, phone, email, subscription_plan, subscription_start, subscription_end, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'trial', UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY), 'active')`,
        [id, req.body.ownerId, req.body.name, slug, req.body.specialty, req.body.city, req.body.address || null, req.body.phone || null, req.body.email || null]
      );
      await conn.execute(`INSERT IGNORE INTO clinic_members (id, clinic_id, user_id, role, accepted_at) VALUES (?, ?, ?, 'owner', UTC_TIMESTAMP())`, [uuid(), id, req.body.ownerId]);
      await conn.execute(`INSERT IGNORE INTO clinic_settings (clinic_id, demo_otp_enabled, demo_otp_code) VALUES (?, ?, ?)`, [id, process.env.NODE_ENV === 'production' ? 0 : 1, process.env.DEMO_OTP_CODE || null]);
      await conn.execute(`INSERT IGNORE INTO queue_display_settings (clinic_id, display_title) VALUES (?, ?)`, [id, req.body.name]);
      await conn.execute(
        `INSERT IGNORE INTO clinic_subscriptions (id, clinic_id, plan_id, status, current_period_start, current_period_end, trial_started_at, trial_ends_at)
         VALUES (?, ?, 'trial', 'trialing', UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY), UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 14 DAY))`,
        [uuid(), id]
      );
      return id;
    });
    const rows = await getClinicRows('c.id = ? LIMIT 1', [clinic]);
    res.status(201).json(ok(mapClinic(rows[0])));
  });

  app.patch('/api/clinics/:id', async (req, res) => {
    await requireClinicAccess(req, req.params.id, ['owner','admin','manager']);
    const allowed = ['name','city','address','phone','email','description','logo_url','cover_url','hero_title','hero_subtitle','about_text'];
    await transaction(async (conn) => {
      const set = [];
      const params = [];
      for (const field of allowed) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
          set.push(`${field} = ?`);
          params.push(req.body[field]);
        }
      }
      if (Object.prototype.hasOwnProperty.call(req.body, 'specialty')) {
        set.push('specialty_text = ?');
        params.push(req.body.specialty);
      }
      if (Object.prototype.hasOwnProperty.call(req.body, 'is_active')) {
        set.push('status = ?');
        params.push(bool(req.body.is_active) ? 'active' : 'inactive');
      }
      if (set.length) {
        params.push(req.params.id);
        await conn.execute(`UPDATE clinics SET ${set.join(', ')} WHERE id = ?`, params);
      }
      if (Array.isArray(req.body.working_hours)) {
        await conn.execute('DELETE FROM clinic_working_hours WHERE clinic_id = ?', [req.params.id]);
        for (const h of req.body.working_hours) {
          await conn.execute(
            `INSERT INTO clinic_working_hours (clinic_id, day_of_week, is_active, start_time, end_time)
             VALUES (?, ?, ?, ?, ?)`,
            [req.params.id, h.day, h.isActive ? 1 : 0, `${h.startTime || '09:00'}:00`.slice(0,8), `${h.endTime || '17:00'}:00`.slice(0,8)]
          );
        }
      }
      if (req.body.social_links && typeof req.body.social_links === 'object') {
        await conn.execute('DELETE FROM clinic_social_links WHERE clinic_id = ?', [req.params.id]);
        const platformMap = { googleMaps: 'google_maps' };
        for (const [platform, url] of Object.entries(req.body.social_links)) {
          if (!url) continue;
          const dbPlatform = platformMap[platform] || platform;
          await conn.execute(
            `INSERT INTO clinic_social_links (clinic_id, platform, url, is_active) VALUES (?, ?, ?, 1)`,
            [req.params.id, dbPlatform, url]
          );
        }
      }
    });
    const rows = await getClinicRows('c.id = ? LIMIT 1', [req.params.id]);
    res.json(ok(mapClinic(rows[0])));
  });


  app.get('/api/clinics/:clinicId/dashboard', async (req, res) => {
    const clinicId = req.params.clinicId;
    await requireClinicAccess(req, clinicId);
    const statsRows = await query(
      `SELECT
         SUM(CASE WHEN appointment_date = CURRENT_DATE THEN 1 ELSE 0 END) AS todayAppointments,
         SUM(CASE WHEN appointment_date = CURRENT_DATE AND status = 'completed' THEN 1 ELSE 0 END) AS completedToday,
         SUM(CASE WHEN appointment_date = CURRENT_DATE AND status IN ('pending','confirmed') THEN 1 ELSE 0 END) AS pendingToday,
         SUM(CASE WHEN appointment_date = CURRENT_DATE AND status = 'cancelled' THEN 1 ELSE 0 END) AS cancelledToday,
         SUM(CASE WHEN appointment_date = CURRENT_DATE AND status = 'no_show' THEN 1 ELSE 0 END) AS noShowToday
       FROM appointments
       WHERE clinic_id = ?`,
      [clinicId]
    );
    const totalPatients = (await query('SELECT COUNT(*) AS c FROM patients WHERE clinic_id = ?', [clinicId]))[0]?.c || 0;
    const queueLength = (await query(`SELECT COUNT(*) AS c FROM live_queue WHERE clinic_id = ? AND queue_date = CURRENT_DATE AND status IN ('waiting','called','in_consultation')`, [clinicId]))[0]?.c || 0;
    const clinic = (await query('SELECT * FROM clinics WHERE id = ? LIMIT 1', [clinicId]))[0];
    const appointments = (await query(`SELECT * FROM appointments WHERE clinic_id = ? AND appointment_date = CURRENT_DATE ORDER BY start_at ASC LIMIT 8`, [clinicId])).map(mapAppointment);
    const doctorsRows = await query(`SELECT * FROM doctors WHERE clinic_id = ? AND status = 'available' ORDER BY display_order ASC, created_at DESC LIMIT 8`, [clinicId]);
    const doctors = await Promise.all(doctorsRows.map(row => mapDoctor(row)));
    const s = statsRows[0] || {};
    res.json(ok({
      clinic: clinic ? mapClinic(clinic) : null,
      stats: {
        todayAppointments: Number(s.todayAppointments || 0),
        completedToday: Number(s.completedToday || 0),
        pendingToday: Number(s.pendingToday || 0),
        cancelledToday: Number(s.cancelledToday || 0),
        noShowToday: Number(s.noShowToday || 0),
        totalPatients: Number(totalPatients || 0),
        monthlyRevenue: 0,
        avgRating: Number(clinic?.rating_avg || 0),
        queueLength: Number(queueLength || 0),
        avgWaitTime: '—',
      },
      appointments,
      doctors,
      subscription: (await query(`SELECT cs.plan_id AS plan, cs.status, cs.current_period_start AS startDate, cs.current_period_end AS expiresAt, cs.trial_extended_days AS trialExtended FROM clinic_subscriptions cs WHERE cs.clinic_id = ? ORDER BY cs.created_at DESC LIMIT 1`, [clinicId]))[0] || null,
    }));
  });
}
