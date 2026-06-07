import { query } from '../db.js';
import { uuid } from '../utils.js';

export async function ensureDefaultWhatsAppTemplates(clinicId) {
  const defaults = [
    ['tpl-confirm', 'تأكيد الحجز', 'يُرسل فور تأكيد الموعد', 'booking_confirmed', null, 'مرحبًا {patient_name} 👋\n\nتم تأكيد موعدك في {clinic_name}\n📅 التاريخ: {date}\n🕐 الوقت: {time}\n👨‍⚕️ الطبيب: {doctor_name}\n📋 رقمك المرجعي: {ref_number}\n\nنراك قريبًا! ✨'],
    ['tpl-reminder-24h', 'تذكير قبل 24 ساعة', 'يُرسل قبل الموعد بيوم', 'appointment_reminder_24h', 1440, 'تذكير 🔔\n\nمرحبًا {patient_name}، لديك موعد غدًا:\n📅 {date} — الساعة {time}\n🏥 {clinic_name}\n👨‍⚕️ {doctor_name}\n\n📌 يرجى إحضار بطاقة الهوية والتقارير السابقة.\n\nللإلغاء أو التأجيل، تواصل معنا على: {clinic_phone}'],
    ['tpl-reminder-2h', 'تذكير قبل ساعتين', 'يُرسل قبل الموعد بساعتين', 'appointment_reminder_2h', 120, 'تنبيه ⏰\n\n{patient_name}، موعدك بعد ساعتين!\n🕐 الساعة {time}\n📍 {clinic_name}\n\nنحن بانتظارك 🙏'],
    ['tpl-cancel', 'إلغاء الموعد', 'يُرسل عند إلغاء الموعد', 'appointment_cancelled', null, 'مرحبًا {patient_name}\n\nتم إلغاء موعدك يوم {date} الساعة {time}.\n\nلإعادة الحجز، زر الرابط:\n{booking_link}\n\nشكرًا لتفهمك 🙏'],
    ['tpl-queue-called', 'استدعاء الدور', 'يُرسل عندما يتم استدعاء المريض في الطابور', 'queue_called', null, 'مرحبًا {patient_name}\n\nتم استدعاء دورك الآن في {clinic_name}.\n👨‍⚕️ الطبيب: {doctor_name}\n🚪 الغرفة: {room_number}\n🔢 رقمك: {queue_number}\n\nيرجى التوجه إلى الاستقبال/الغرفة.'],
    ['tpl-followup', 'متابعة بعد الزيارة', 'يُرسل بعد انتهاء الزيارة', 'visit_followup', 1440, 'مرحبًا {patient_name} 💙\n\nنأمل أنك بخير بعد زيارتك لـ {clinic_name}.\n\nإذا كان لديك أي استفسار، لا تتردد بالتواصل.\n\n⭐ نسعد بتقييمك:\n{review_link}\n\nسلامتك تهمنا!'],
  ];
  for (const [key, name, description, event, delay, body] of defaults) {
    await query(
      `INSERT IGNORE INTO notification_templates (id, clinic_id, template_key, channel, name, description, trigger_event, delay_minutes, body, is_active)
       VALUES (?, ?, ?, 'whatsapp', ?, ?, ?, ?, ?, 1)`,
      [uuid(), clinicId, key, name, description, event, delay, body]
    );
  }
}

export function formatArabicDateTime(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return { date: String(value || ''), time: '' };
  return {
    date: d.toLocaleDateString('ar-IQ', { year: 'numeric', month: 'long', day: 'numeric' }),
    time: d.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' }),
  };
}

export function renderMessageTemplate(templateBody, variables) {
  let output = String(templateBody || '');
  for (const [key, value] of Object.entries(variables || {})) {
    output = output.replaceAll(`{${key}}`, value == null ? '' : String(value));
  }
  return output;
}

export async function appointmentNotificationContext(appointmentId) {
  const row = (await query(
    `SELECT a.*, c.name AS clinic_name, c.phone AS clinic_phone, c.slug AS clinic_slug, c.city AS clinic_city,
            d.name AS doctor_name, d.room_number, s.name AS service_name
     FROM appointments a
     JOIN clinics c ON c.id = a.clinic_id
     LEFT JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN services s ON s.id = a.service_id
     WHERE a.id = ? LIMIT 1`,
    [appointmentId]
  ))[0];
  if (!row) return null;
  const dt = formatArabicDateTime(row.start_at);
  const publicBase = String(process.env.PUBLIC_APP_URL || process.env.CLIENT_ORIGIN?.split(',')?.[0] || 'http://localhost:8080').replace(/\/$/, '');
  return {
    row,
    variables: {
      patient_name: row.patient_name,
      clinic_name: row.clinic_name,
      clinic_phone: row.clinic_phone || '',
      clinic_city: row.clinic_city || '',
      doctor_name: row.doctor_name || 'غير محدد',
      service_name: row.service_name || '',
      date: dt.date,
      time: dt.time,
      ref_number: row.reference_number,
      booking_link: `${publicBase}/clinic/${row.clinic_slug || row.clinic_id}`,
      review_link: `${publicBase}/appointment/${encodeURIComponent(row.reference_number)}`,
      room_number: row.room_number || '',
      queue_number: '',
    },
  };
}

export async function queueNotificationContext(queueId) {
  const row = (await query(
    `SELECT q.*, c.name AS clinic_name, c.phone AS clinic_phone, c.slug AS clinic_slug,
            COALESCE(a.patient_phone, p.phone) AS patient_phone
     FROM live_queue q
     JOIN clinics c ON c.id = q.clinic_id
     LEFT JOIN appointments a ON a.id = q.appointment_id
     LEFT JOIN patients p ON p.id = q.patient_id
     WHERE q.id = ? LIMIT 1`,
    [queueId]
  ))[0];
  if (!row) return null;
  const publicBase = String(process.env.PUBLIC_APP_URL || process.env.CLIENT_ORIGIN?.split(',')?.[0] || 'http://localhost:8080').replace(/\/$/, '');
  return {
    row,
    variables: {
      patient_name: row.patient_name,
      clinic_name: row.clinic_name,
      clinic_phone: row.clinic_phone || '',
      doctor_name: row.doctor_name || '',
      room_number: row.room_number || '',
      queue_number: row.daily_sequence || '',
      ref_number: row.reference_number || '',
      booking_link: `${publicBase}/clinic/${row.clinic_slug || row.clinic_id}`,
      review_link: '',
      date: '',
      time: '',
    },
  };
}

export async function createNotificationLogFromTemplate({ clinicId, appointmentId = null, patientId = null, recipient, template, variables, scheduledForSql = 'UTC_TIMESTAMP()', idempotencyKey }) {
  if (!recipient || !template?.body) return null;
  const id = uuid();
  const body = renderMessageTemplate(template.body, variables);
  await query(
    `INSERT IGNORE INTO notification_logs (id, clinic_id, appointment_id, patient_id, template_id, channel, provider, recipient, message_body, status, scheduled_for, idempotency_key)
     VALUES (?, ?, ?, ?, ?, 'whatsapp', 'pending', ?, ?, 'pending', ${scheduledForSql}, ?)`,
    [id, clinicId, appointmentId, patientId, template.id, recipient, body, idempotencyKey || null]
  );
  const row = (await query('SELECT id FROM notification_logs WHERE idempotency_key = ? OR id = ? LIMIT 1', [idempotencyKey || id, id]))[0];
  return row?.id || id;
}

export async function queueAppointmentWhatsApp(appointmentId, triggerEvent, scheduledForSql = 'UTC_TIMESTAMP()') {
  const ctx = await appointmentNotificationContext(appointmentId);
  if (!ctx) return [];
  await ensureDefaultWhatsAppTemplates(ctx.row.clinic_id);
  const templates = await query(
    `SELECT * FROM notification_templates
     WHERE clinic_id = ? AND channel = 'whatsapp' AND trigger_event = ? AND is_active = 1
     ORDER BY created_at ASC`,
    [ctx.row.clinic_id, triggerEvent]
  );
  const ids = [];
  for (const template of templates) {
    const idempotencyKey = `${triggerEvent}:${appointmentId}:${template.id}`;
    const id = await createNotificationLogFromTemplate({
      clinicId: ctx.row.clinic_id,
      appointmentId,
      patientId: ctx.row.patient_id,
      recipient: ctx.row.patient_phone,
      template,
      variables: ctx.variables,
      scheduledForSql,
      idempotencyKey,
    });
    if (id) ids.push(id);
  }
  return ids;
}

export async function scheduleAppointmentWhatsAppNotifications(appointmentId) {
  const confirmedIds = await queueAppointmentWhatsApp(appointmentId, 'booking_confirmed', 'UTC_TIMESTAMP()');
  await queueAppointmentWhatsApp(appointmentId, 'appointment_reminder_24h', 'GREATEST(UTC_TIMESTAMP(), DATE_SUB((SELECT start_at FROM appointments WHERE id = appointment_id), INTERVAL 24 HOUR))'.replace('appointment_id', `'${appointmentId.replaceAll("'", "''")}'`));
  await queueAppointmentWhatsApp(appointmentId, 'appointment_reminder_2h', 'GREATEST(UTC_TIMESTAMP(), DATE_SUB((SELECT start_at FROM appointments WHERE id = appointment_id), INTERVAL 2 HOUR))'.replace('appointment_id', `'${appointmentId.replaceAll("'", "''")}'`));
  for (const id of confirmedIds) await processNotificationLog(id);
}

export async function queueQueueCalledWhatsApp(queueId) {
  const ctx = await queueNotificationContext(queueId);
  if (!ctx?.row?.patient_phone) return [];
  await ensureDefaultWhatsAppTemplates(ctx.row.clinic_id);
  const templates = await query(
    `SELECT * FROM notification_templates
     WHERE clinic_id = ? AND channel = 'whatsapp' AND trigger_event = 'queue_called' AND is_active = 1
     ORDER BY created_at ASC`,
    [ctx.row.clinic_id]
  );
  const ids = [];
  for (const template of templates) {
    const id = await createNotificationLogFromTemplate({
      clinicId: ctx.row.clinic_id,
      appointmentId: ctx.row.appointment_id,
      patientId: ctx.row.patient_id,
      recipient: ctx.row.patient_phone,
      template,
      variables: ctx.variables,
      scheduledForSql: 'UTC_TIMESTAMP()',
      idempotencyKey: `queue_called:${queueId}:${template.id}:${Date.now()}`,
    });
    if (id) ids.push(id);
  }
  for (const id of ids) await processNotificationLog(id);
  return ids;
}

export async function sendBookingOtpViaWhatsApp({ clinicId, phone, patientName, code }) {
  const clinic = (await query('SELECT name FROM clinics WHERE id = ? LIMIT 1', [clinicId]))[0];
  const channel = (await query("SELECT * FROM notification_channels WHERE clinic_id = ? AND channel = 'whatsapp' AND is_active = 1 ORDER BY is_connected DESC, created_at DESC LIMIT 1", [clinicId]))[0];
  const message = `رمز التحقق لحجز موعدك في ${clinic?.name || 'العيادة'} هو: ${code}\n\nصالح لمدة 10 دقائق.`;
  const logId = uuid();
  await query(
    `INSERT INTO notification_logs (id, clinic_id, channel, provider, recipient, message_body, status, scheduled_for)
     VALUES (?, ?, 'whatsapp', ?, ?, ?, 'pending', UTC_TIMESTAMP())`,
    [logId, clinicId, channel?.provider || 'pending', phone, message]
  );
  const result = await processNotificationLog(logId);
  return result;
}
