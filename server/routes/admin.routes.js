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

export function registerAdminRoutes(app) {
  function mapAdminClinic(row) {
    const plan = row.subscriptionTier || row.subscription_plan || 'trial';
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      specialty: row.specialty || row.specialty_text || '',
      city: row.city || '',
      phone: row.phone || '',
      email: row.email || '',
      status: ['active','frozen','suspended','pending'].includes(row.status) ? row.status : 'pending',
      subscriptionTier: ['trial','starter','pro','business'].includes(plan) ? plan : 'trial',
      doctorsCount: Number(row.doctorsCount || row.doctors_count || 0),
      appointmentsThisMonth: Number(row.appointmentsThisMonth || row.appointments_this_month || 0),
      revenue: Number(row.revenue || 0),
      createdAt: row.createdAt || row.created_at,
      lastActivity: row.lastActivity || row.last_activity || row.updated_at || row.created_at,
      ownerName: row.ownerName || row.owner_name || '—',
    };
  }

  function normalizeSubscriptionStatus(status) {
    if (status === 'trialing') return 'active';
    if (['active','frozen','expired','cancelled'].includes(status)) return status;
    if (status === 'past_due') return 'expired';
    return 'active';
  }

  function mapAdminSubscription(row) {
    return {
      id: row.id,
      clinicId: row.clinic_id,
      clinicName: row.clinicName || row.clinic_name || '',
      ownerName: row.ownerName || row.owner_name || '',
      city: row.city || '',
      plan: row.plan || row.plan_id || 'trial',
      status: normalizeSubscriptionStatus(row.status),
      startDate: row.startDate || row.current_period_start,
      expiresAt: row.expiresAt || row.current_period_end,
      autoRenew: !!row.auto_renew,
      trialExtended: Number(row.trial_extended_days || 0),
      lastPayment: row.lastPayment || row.last_payment || null,
      totalPaid: Number(row.totalPaid || row.total_paid || 0),
      doctorsCount: Number(row.doctorsCount || row.doctors_count || 0),
      appointmentsCount: Number(row.appointmentsCount || row.appointments_count || 0),
    };
  }

  app.post('/api/admin/login', authRateLimit, async (req, res) => {
    requireFields(req.body, ['email', 'password']);
    const email = String(req.body.email).trim().toLowerCase();
    const password = String(req.body.password);
    const demoPassword = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'admin123');
    const isLegacyDemoEmail = email === 'owner@cliniclink.app' || email === 'admin@cliniclink.app';

    let user;

    // Make the demo platform-owner account self-healing. This prevents 500 errors if the
    // seed data was partially imported, the old password hash is incompatible, or the row
    // existed before the MySQL migration.
    if (isLegacyDemoEmail && password === demoPassword) {
      const id = email === 'owner@cliniclink.app' ? 'user-admin-owner' : 'user-admin-001';
      await query(
        `INSERT INTO users (id, full_name, email, phone, password_hash, global_role, status, email_verified_at)
         VALUES (?, 'مالك المنصة', ?, '+9647700000000', ?, 'super_admin', 'active', UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE
           full_name = VALUES(full_name),
           password_hash = VALUES(password_hash),
           global_role = 'super_admin',
           status = 'active',
           email_verified_at = COALESCE(email_verified_at, UTC_TIMESTAMP())`,
        [id, email, hashPassword(password)]
      );
      user = (await query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [email]))[0];
    } else {
      user = (await query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [email]))[0];
    }

    if (!user || !['admin', 'super_admin'].includes(user.global_role) || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    await query('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
    const token = await createSession(user.id, req);
    res.json(ok({ user: mapUser(user), token }));
  });

  app.get('/api/admin/session', async (req, res) => {
    const user = await requireAdminUser(req);
    res.json(ok({ user: mapUser(user) }));
  });

  app.get('/api/admin/clinics', async (req, res) => {
    await requireAdminUser(req);
    const rows = await query(
      `SELECT c.id, c.name, c.slug, COALESCE(s.name_ar, c.specialty_text) AS specialty,
              c.city, c.phone, c.email, c.status, c.subscription_plan AS subscriptionTier,
              c.created_at AS createdAt, c.updated_at,
              u.full_name AS ownerName,
              (SELECT COUNT(*) FROM doctors d WHERE d.clinic_id = c.id) AS doctorsCount,
              (SELECT COUNT(*) FROM appointments a WHERE a.clinic_id = c.id AND YEAR(a.start_at)=YEAR(CURRENT_DATE) AND MONTH(a.start_at)=MONTH(CURRENT_DATE)) AS appointmentsThisMonth,
              (SELECT COALESCE(SUM(p.amount_iqd),0) FROM subscription_payments p WHERE p.clinic_id = c.id AND p.status='paid' AND YEAR(p.paid_at)=YEAR(CURRENT_DATE) AND MONTH(p.paid_at)=MONTH(CURRENT_DATE)) AS revenue,
              (SELECT COALESCE(MAX(a.updated_at), c.updated_at) FROM appointments a WHERE a.clinic_id = c.id) AS lastActivity
       FROM clinics c
       LEFT JOIN users u ON u.id = c.owner_id
       LEFT JOIN specialties s ON s.id = c.specialty_id
       WHERE c.status <> 'deleted'
       ORDER BY c.created_at DESC`
    );
    res.json(ok(rows.map(mapAdminClinic)));
  });

  app.patch('/api/admin/clinics/:clinicId', async (req, res) => {
    await requireAdminUser(req);
    await transaction(async (conn) => {
      const set = [];
      const params = [];
      const fieldMap = { subscriptionTier: 'subscription_plan', specialty: 'specialty_text', createdAt: 'created_at' };
      for (const field of ['name','slug','specialty','city','phone','email','status','subscriptionTier']) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
          set.push(`${fieldMap[field] || field} = ?`);
          params.push(req.body[field]);
        }
      }
      if (set.length) await conn.execute(`UPDATE clinics SET ${set.join(', ')} WHERE id = ?`, [...params, req.params.clinicId]);
      if (req.body.ownerName) {
        await conn.execute(`UPDATE users u JOIN clinics c ON c.owner_id = u.id SET u.full_name = ? WHERE c.id = ?`, [req.body.ownerName, req.params.clinicId]);
      }
      if (req.body.subscriptionTier) {
        await conn.execute(
          `UPDATE clinic_subscriptions SET plan_id = ?, status = IF(status='cancelled','active',status), updated_at = CURRENT_TIMESTAMP WHERE clinic_id = ? ORDER BY created_at DESC LIMIT 1`,
          [req.body.subscriptionTier, req.params.clinicId]
        );
      }
    });
    const row = (await query(
      `SELECT c.id, c.name, c.slug, COALESCE(s.name_ar, c.specialty_text) AS specialty, c.city, c.phone, c.email, c.status,
              c.subscription_plan AS subscriptionTier, c.created_at AS createdAt, c.updated_at, u.full_name AS ownerName,
              (SELECT COUNT(*) FROM doctors d WHERE d.clinic_id = c.id) AS doctorsCount,
              (SELECT COUNT(*) FROM appointments a WHERE a.clinic_id = c.id AND YEAR(a.start_at)=YEAR(CURRENT_DATE) AND MONTH(a.start_at)=MONTH(CURRENT_DATE)) AS appointmentsThisMonth,
              (SELECT COALESCE(SUM(p.amount_iqd),0) FROM subscription_payments p WHERE p.clinic_id = c.id AND p.status='paid') AS revenue,
              c.updated_at AS lastActivity
       FROM clinics c LEFT JOIN users u ON u.id = c.owner_id LEFT JOIN specialties s ON s.id = c.specialty_id WHERE c.id = ? LIMIT 1`,
      [req.params.clinicId]
    ))[0];
    res.json(ok(mapAdminClinic(row)));
  });

  app.delete('/api/admin/clinics/:clinicId', async (req, res) => {
    await requireAdminUser(req);
    await query("UPDATE clinics SET status = 'deleted' WHERE id = ?", [req.params.clinicId]);
    res.json(ok({ deleted: true }));
  });

  app.get('/api/admin/subscriptions', async (req, res) => {
    await requireAdminUser(req);
    const rows = await query(
      `SELECT cs.id, cs.clinic_id, c.name AS clinicName, u.full_name AS ownerName, c.city,
              cs.plan_id AS plan, cs.status, cs.current_period_start AS startDate, cs.current_period_end AS expiresAt,
              cs.auto_renew, cs.trial_extended_days,
              (SELECT MAX(p.paid_at) FROM subscription_payments p WHERE p.subscription_id = cs.id AND p.status='paid') AS lastPayment,
              (SELECT COALESCE(SUM(p.amount_iqd),0) FROM subscription_payments p WHERE p.subscription_id = cs.id AND p.status='paid') AS totalPaid,
              (SELECT COUNT(*) FROM doctors d WHERE d.clinic_id = c.id) AS doctorsCount,
              (SELECT COUNT(*) FROM appointments a WHERE a.clinic_id = c.id) AS appointmentsCount
       FROM clinic_subscriptions cs
       JOIN clinics c ON c.id = cs.clinic_id
       LEFT JOIN users u ON u.id = c.owner_id
       WHERE c.status <> 'deleted'
       ORDER BY cs.current_period_end ASC`
    );
    res.json(ok(rows.map(mapAdminSubscription)));
  });

  app.patch('/api/admin/subscriptions/:subscriptionId', async (req, res) => {
    await requireAdminUser(req);
    await transaction(async (conn) => {
      const [subs] = await conn.execute('SELECT * FROM clinic_subscriptions WHERE id = ? LIMIT 1', [req.params.subscriptionId]);
      if (!subs[0]) return;
      const sub = subs[0];
      const set = [];
      const params = [];
      if (req.body.plan) { set.push('plan_id = ?'); params.push(req.body.plan); }
      if (req.body.status) {
        const dbStatus = req.body.status === 'active' && sub.plan_id === 'trial' ? 'trialing' : req.body.status;
        set.push('status = ?'); params.push(dbStatus);
        if (req.body.status === 'cancelled') set.push('cancelled_at = UTC_TIMESTAMP()');
        if (req.body.status === 'frozen') set.push('frozen_at = UTC_TIMESTAMP()');
      }
      if (Object.prototype.hasOwnProperty.call(req.body, 'autoRenew')) { set.push('auto_renew = ?'); params.push(req.body.autoRenew ? 1 : 0); }
      if (req.body.expiresAt) { set.push('current_period_end = ?'); params.push(toDateTime(req.body.expiresAt)); }
      if (Number(req.body.extendDays || 0) > 0) {
        set.push('current_period_end = DATE_ADD(current_period_end, INTERVAL ? DAY)'); params.push(Number(req.body.extendDays));
        set.push('trial_extended_days = trial_extended_days + ?'); params.push(Number(req.body.extendDays));
        set.push("status = IF(status='cancelled','active',status)");
      }
      if (set.length) await conn.execute(`UPDATE clinic_subscriptions SET ${set.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [...params, req.params.subscriptionId]);
      const [updated] = await conn.execute('SELECT clinic_id, plan_id, status FROM clinic_subscriptions WHERE id = ? LIMIT 1', [req.params.subscriptionId]);
      if (updated[0]) await conn.execute('UPDATE clinics SET subscription_plan = ?, status = IF(? = \'frozen\', \'frozen\', status) WHERE id = ?', [updated[0].plan_id, updated[0].status, updated[0].clinic_id]);
    });
    const row = (await query(
      `SELECT cs.id, cs.clinic_id, c.name AS clinicName, u.full_name AS ownerName, c.city,
              cs.plan_id AS plan, cs.status, cs.current_period_start AS startDate, cs.current_period_end AS expiresAt,
              cs.auto_renew, cs.trial_extended_days,
              (SELECT MAX(p.paid_at) FROM subscription_payments p WHERE p.subscription_id = cs.id AND p.status='paid') AS lastPayment,
              (SELECT COALESCE(SUM(p.amount_iqd),0) FROM subscription_payments p WHERE p.subscription_id = cs.id AND p.status='paid') AS totalPaid,
              (SELECT COUNT(*) FROM doctors d WHERE d.clinic_id = c.id) AS doctorsCount,
              (SELECT COUNT(*) FROM appointments a WHERE a.clinic_id = c.id) AS appointmentsCount
       FROM clinic_subscriptions cs JOIN clinics c ON c.id = cs.clinic_id LEFT JOIN users u ON u.id = c.owner_id WHERE cs.id = ? LIMIT 1`,
      [req.params.subscriptionId]
    ))[0];
    res.json(ok(mapAdminSubscription(row)));
  });



  app.get('/api/admin/analytics', async (req, res) => {
    await requireAdminUser(req);
    const monthsAr = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const monthlyRows = await query(
      `SELECT YEAR(created_at) y, MONTH(created_at) m, COUNT(*) c
       FROM clinics
       WHERE created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 12 MONTH) AND status <> 'deleted'
       GROUP BY YEAR(created_at), MONTH(created_at)
       ORDER BY y, m`
    );
    let cumulative = 0;
    const monthlyGrowth = monthlyRows.map(r => {
      cumulative += Number(r.c || 0);
      return { month: monthsAr[Number(r.m) - 1] || String(r.m), clinics: Number(r.c || 0), cumulative };
    });
    const statusRows = await query(`SELECT status, COUNT(*) value FROM clinics WHERE status <> 'deleted' GROUP BY status`);
    const statusLabels = { active: 'نشطة', frozen: 'مجمّدة', suspended: 'موقوفة', pending: 'بانتظار التفعيل', inactive: 'غير نشطة' };
    const subscriptionData = statusRows.map(r => ({ name: statusLabels[r.status] || r.status, value: Number(r.value || 0) }));
    const tierRows = await query(`SELECT subscription_plan plan, COUNT(*) value FROM clinics WHERE status <> 'deleted' GROUP BY subscription_plan`);
    const tierLabels = { trial: 'تجريبية', starter: 'المبتدئة', pro: 'الاحترافية', business: 'المؤسسية' };
    const tierData = tierRows.map(r => ({ name: tierLabels[r.plan] || r.plan, value: Number(r.value || 0) }));
    const alertRows = await query(
      `SELECT cs.id, c.name clinicName, c.status clinicStatus, cs.status subStatus, cs.current_period_end expiresAt,
              TIMESTAMPDIFF(DAY, CURRENT_DATE, cs.current_period_end) daysLeft
       FROM clinic_subscriptions cs JOIN clinics c ON c.id = cs.clinic_id
       WHERE c.status IN ('frozen','suspended','pending') OR cs.current_period_end <= DATE_ADD(CURRENT_DATE, INTERVAL 30 DAY)
       ORDER BY cs.current_period_end ASC LIMIT 20`
    );
    const alerts = alertRows.map(r => ({
      id: r.id,
      clinicName: r.clinicName,
      type: r.clinicStatus === 'frozen' ? 'frozen' : Number(r.daysLeft) < 0 ? 'expired' : r.clinicStatus === 'pending' ? 'inactive' : 'expiring',
      message: Number(r.daysLeft) < 0 ? `الاشتراك منتهي منذ ${Math.abs(Number(r.daysLeft))} يوم` : `الاشتراك ينتهي خلال ${Number(r.daysLeft)} يوم`,
      daysLeft: Number(r.daysLeft),
      date: r.expiresAt,
      severity: Number(r.daysLeft) <= 7 || ['frozen','suspended'].includes(r.clinicStatus) ? 'high' : Number(r.daysLeft) <= 14 ? 'medium' : 'low',
    }));
    res.json(ok({ monthlyGrowth, subscriptionData, tierData, alerts }));
  });

  app.get('/api/admin/settings', async (req, res) => {
    await requireAdminUser(req);
    const rows = await query('SELECT setting_key, setting_value FROM admin_settings');
    const settings = {};
    for (const row of rows) settings[row.setting_key] = parseJson(row.setting_value, row.setting_value);
    res.json(ok(settings));
  });

  app.put('/api/admin/settings', async (req, res) => {
    await requireAdminUser(req);
    const user = await getAuthUser(req);
    await transaction(async (conn) => {
      for (const [key, value] of Object.entries(req.body || {})) {
        await conn.execute(
          `INSERT INTO admin_settings (setting_key, setting_value, updated_by_user_id)
           VALUES (?, CAST(? AS JSON), ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by_user_id = VALUES(updated_by_user_id)`,
          [key, JSON.stringify(value), user?.id || null]
        );
      }
    });
    res.json(ok({ saved: true }));
  });

  app.get('/api/preferences/theme', async (req, res) => {
    const user = await getAuthUser(req).catch(() => null);
    const metadata = parseJson(user?.metadata, {}) || {};
    let theme = metadata.theme;
    if (!theme) {
      const row = (await query("SELECT setting_value FROM admin_settings WHERE setting_key = 'ui_theme' LIMIT 1"))[0];
      theme = parseJson(row?.setting_value, 'light');
    }
    res.json(ok({ theme: theme === 'dark' ? 'dark' : 'light' }));
  });

  app.put('/api/preferences/theme', async (req, res) => {
    const theme = req.body.theme === 'dark' ? 'dark' : 'light';
    const user = await requireAuthUser(req);
    await query("UPDATE users SET metadata = JSON_SET(COALESCE(metadata, JSON_OBJECT()), '$.theme', ?) WHERE id = ?", [theme, user.id]);
    res.json(ok({ theme }));
  });

  app.get('/api/specialties', async (req, res) => {
    const customOnly = req.query.customOnly === 'true';
    const type = req.query.type;
    const where = [];
    const params = [];
    if (customOnly) where.push('is_custom = 1');
    if (type) { where.push("(type = ? OR type = 'both')"); params.push(type); }
    where.push('is_active = 1');
    const rows = await query(`SELECT id, name_ar, name_en, type, icon, is_custom FROM specialties WHERE ${where.join(' AND ')} ORDER BY is_custom ASC, name_ar ASC`, params);
    res.json(ok(rows));
  });

  app.post('/api/specialties', async (req, res) => {
    const user = await requireAuthUser(req);
    requireFields(req.body, ['name']);
    await query(
      `INSERT IGNORE INTO specialties (name_ar, name_en, type, icon, is_custom, created_by_user_id, is_active)
       VALUES (?, ?, ?, ?, 1, ?, 1)`,
      [String(req.body.name).trim(), req.body.name_en || null, req.body.type || 'both', req.body.icon || 'Stethoscope', user?.id || null]
    );
    const row = (await query('SELECT id, name_ar, name_en, type, icon, is_custom FROM specialties WHERE name_ar = ? LIMIT 1', [String(req.body.name).trim()]))[0];
    res.status(201).json(ok(row));
  });

  app.delete('/api/specialties/:idOrName', async (req, res) => {
    await requireAuthUser(req);
    const idOrName = req.params.idOrName;
    await query('UPDATE specialties SET is_active = 0 WHERE is_custom = 1 AND (id = ? OR name_ar = ?)', [idOrName, idOrName]);
    res.json(ok({ deleted: true }));
  });
}
