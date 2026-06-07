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

export function registerAnalyticsRoutes(app) {
  // ---------- Real analytics ----------
  app.get('/api/clinics/:clinicId/analytics', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    const clinicId = req.params.clinicId;
    const totals = (await query(
      `SELECT COUNT(*) AS total,
              SUM(status = 'completed') AS completed,
              SUM(status = 'cancelled') AS cancelled,
              SUM(status = 'no_show') AS no_show,
              COUNT(DISTINCT patient_id) AS patients
       FROM appointments WHERE clinic_id = ?`, [clinicId]
    ))[0] || {};
    const newPatients = (await query('SELECT COUNT(*) AS c FROM patients WHERE clinic_id = ?', [clinicId]))[0]?.c || 0;
    const rating = (await query('SELECT COALESCE(ROUND(AVG(rating),2),0) AS avg_rating, COUNT(*) AS count_reviews FROM reviews WHERE clinic_id = ? AND is_visible = 1 AND moderation_status = \'approved\'', [clinicId]))[0] || {};
    const weekly = await query(
      `SELECT DATE(start_at) AS date_key, DAYOFWEEK(start_at) AS dow,
              COUNT(*) AS bookings,
              SUM(status='completed') AS completed,
              SUM(status='cancelled') AS cancelled
       FROM appointments
       WHERE clinic_id = ? AND start_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 DAY)
       GROUP BY DATE(start_at), DAYOFWEEK(start_at)
       ORDER BY DATE(start_at)`, [clinicId]
    );
    const monthly = await query(
      `SELECT DATE_FORMAT(start_at, '%Y-%m') AS month_key,
              COUNT(*) AS bookings,
              SUM(status='completed') AS completed,
              SUM(status='cancelled') AS cancelled
       FROM appointments
       WHERE clinic_id = ? AND start_at >= DATE_SUB(CURRENT_DATE, INTERVAL 12 MONTH)
       GROUP BY DATE_FORMAT(start_at, '%Y-%m')
       ORDER BY month_key`, [clinicId]
    );
    const serviceDistribution = await query(
      `SELECT COALESCE(s.name, 'غير محدد') AS name, COUNT(*) AS value
       FROM appointments a LEFT JOIN services s ON s.id = a.service_id
       WHERE a.clinic_id = ?
       GROUP BY COALESCE(s.name, 'غير محدد')
       ORDER BY value DESC LIMIT 8`, [clinicId]
    );
    const doctorPerformance = await query(
      `SELECT d.id, d.name, d.specialty, d.avatar_url, d.status, d.rating_avg, d.rating_count,
              COUNT(a.id) AS appointments,
              SUM(a.status='completed') AS completed,
              SUM(a.status='cancelled') AS cancelled
       FROM doctors d LEFT JOIN appointments a ON a.doctor_id = d.id AND a.start_at >= DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)
       WHERE d.clinic_id = ?
       GROUP BY d.id, d.name, d.specialty, d.avatar_url, d.status, d.rating_avg, d.rating_count
       ORDER BY appointments DESC, d.display_order ASC`, [clinicId]
    );
    const peakRows = await query(
      `SELECT HOUR(start_at) AS hour, DAYOFWEEK(start_at) AS dow, COUNT(*) AS count
       FROM appointments WHERE clinic_id = ?
       GROUP BY HOUR(start_at), DAYOFWEEK(start_at)
       ORDER BY hour`, [clinicId]
    );
    const ratingDistribution = await query(
      `SELECT rating AS stars, COUNT(*) AS count
       FROM reviews WHERE clinic_id = ? AND is_visible = 1 AND moderation_status = 'approved'
       GROUP BY rating ORDER BY rating DESC`, [clinicId]
    );
    const total = Number(totals.total || 0);
    const completed = Number(totals.completed || 0);
    const completionRate = total ? Math.round((completed / total) * 1000) / 10 : 0;
    res.json(ok({
      kpis: {
        totalAppointments: total,
        completionRate,
        newPatients: Number(newPatients || 0),
        avgRating: Number(rating.avg_rating || 0),
        reviewsCount: Number(rating.count_reviews || 0),
      },
      weekly,
      monthly,
      serviceDistribution: serviceDistribution.map(r => ({ name: r.name, value: Number(r.value || 0) })),
      doctorPerformance: doctorPerformance.map(r => ({
        id: r.id, name: r.name, specialty: r.specialty, avatar_url: r.avatar_url, status: r.status,
        rating_avg: Number(r.rating_avg || 0), rating_count: Number(r.rating_count || 0),
        appointments: Number(r.appointments || 0), completed: Number(r.completed || 0), cancelled: Number(r.cancelled || 0),
        utilization: Number(r.appointments || 0) ? Math.min(100, Math.round(Number(r.appointments || 0) * 5)) : 0,
        avgTime: 30,
      })),
      peakHours: peakRows.map(r => ({ hour: Number(r.hour || 0), dow: Number(r.dow || 0), count: Number(r.count || 0) })),
      ratingDistribution: ratingDistribution.map(r => ({ stars: Number(r.stars || 0), count: Number(r.count || 0) })),
    }));
  });

  app.get('/api/clinics/:clinicId/public-data', async (req, res) => {
    const clinicRows = await getClinicRows('c.id = ? LIMIT 1', [req.params.clinicId]);
    if (!clinicRows[0]) return res.status(404).json({ message: 'Clinic not found' });
    const doctorsRows = await query("SELECT * FROM doctors WHERE clinic_id = ? AND status <> 'frozen' ORDER BY display_order ASC, created_at DESC", [req.params.clinicId]);
    const doctors = await Promise.all(doctorsRows.map(row => mapDoctor(row)));
    const services = (await query('SELECT * FROM services WHERE clinic_id = ? AND is_active = 1 ORDER BY sort_order ASC, created_at DESC', [req.params.clinicId])).map(mapService);
    const reviews = await query(
      `SELECT id, patient_name, rating, comment, created_at
       FROM reviews WHERE clinic_id = ? AND is_visible = 1 AND moderation_status = 'approved'
       ORDER BY created_at DESC LIMIT 20`, [req.params.clinicId]
    );
    res.json(ok({ clinic: mapClinic(clinicRows[0]), doctors, services, reviews: reviews.map(r => ({ id: r.id, patientName: r.patient_name, rating: Number(r.rating || 0), comment: r.comment || '', created_at: r.created_at })) }));
  });
}
