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

export function registerWhatsAppRoutes(app) {
  function mapWhatsAppTemplate(row) {
    return {
      id: row.template_key || row.id,
      dbId: row.id,
      name: row.name,
      description: row.description || '',
      trigger: row.trigger_event,
      body: row.body,
      isActive: !!row.is_active,
      delay: row.delay_minutes ? `${row.delay_minutes} دقيقة` : '',
    };
  }

  app.get('/api/clinics/:clinicId/whatsapp', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    await ensureDefaultWhatsAppTemplates(req.params.clinicId);
    const channel = (await query("SELECT * FROM notification_channels WHERE clinic_id = ? AND channel = 'whatsapp' AND is_active = 1 ORDER BY is_connected DESC, created_at DESC LIMIT 1", [req.params.clinicId]))[0];
    const templates = await query("SELECT * FROM notification_templates WHERE clinic_id = ? AND channel = 'whatsapp' ORDER BY FIELD(trigger_event,'booking_confirmed','appointment_reminder_24h','appointment_reminder_2h','queue_called','appointment_cancelled','appointment_no_show','visit_followup','custom'), created_at ASC", [req.params.clinicId]);
    const logs = await query("SELECT nl.*, nt.name AS template_name, p.full_name AS patient_name FROM notification_logs nl LEFT JOIN notification_templates nt ON nt.id = nl.template_id LEFT JOIN patients p ON p.id = nl.patient_id WHERE nl.clinic_id = ? AND nl.channel = 'whatsapp' ORDER BY nl.created_at DESC LIMIT 100", [req.params.clinicId]);
    res.json(ok({
      config: channel ? {
        provider: channel.provider,
        phoneNumber: channel.phone_number || '',
        apiKey: '',
        apiKeyConfigured: !!channel.api_key_ciphertext,
        apiKeyMasked: channel.api_key_ciphertext ? '••••••••••••' : '',
        instanceId: channel.instance_id || '',
        isConnected: !!channel.is_connected,
        lastSync: channel.last_sync_at || '',
      } : null,
      templates: templates.map(mapWhatsAppTemplate),
      logs: logs.map(l => ({ id: l.id, patient: l.patient_name || l.recipient, phone: l.recipient, template: l.template_name || 'رسالة', status: ['sent','delivered'].includes(l.status) ? 'delivered' : l.status === 'failed' ? 'failed' : 'pending', time: l.created_at, error: l.error_message || '' })),
    }));
  });

  app.put('/api/clinics/:clinicId/whatsapp/config', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    const provider = req.body.provider || 'whatsapp_business';
    if (!['whatsapp_business', 'twilio', 'ultramsg', 'wati'].includes(provider)) throw appError('مزود واتساب غير مدعوم', 422);
    const existing = (await query("SELECT api_key_ciphertext FROM notification_channels WHERE clinic_id = ? AND channel = 'whatsapp' AND provider = ? ORDER BY created_at DESC LIMIT 1", [req.params.clinicId, provider]))[0];
    const incomingApiKey = String(req.body.apiKey || '').trim();
    const shouldUpdateSecret = incomingApiKey && !incomingApiKey.includes('••');
    const encryptedKey = shouldUpdateSecret ? encryptSecret(incomingApiKey) : existing?.api_key_ciphertext || null;
    const phoneNumber = String(req.body.phoneNumber || '').trim();
    const instanceId = String(req.body.instanceId || '').trim();
    if ((provider === 'whatsapp_business' || provider === 'meta') && instanceId && !/^\d{6,}$/.test(instanceId)) {
      return res.status(422).json({ message: 'Phone Number ID من Meta يجب أن يكون أرقام فقط، وليس بريدًا إلكترونيًا أو رقم واتساب.' });
    }
    const requiredOk = provider === 'twilio'
      ? !!(phoneNumber && instanceId && encryptedKey)
      : provider === 'wati'
        ? !!(instanceId && encryptedKey)
        : !!(instanceId && encryptedKey);
    await query(
      `INSERT INTO notification_channels (id, clinic_id, channel, provider, phone_number, instance_id, api_key_ciphertext, is_connected, is_active, last_sync_at, config)
       VALUES (?, ?, 'whatsapp', ?, ?, ?, ?, ?, 1, UTC_TIMESTAMP(), CAST(? AS JSON))
       ON DUPLICATE KEY UPDATE phone_number = VALUES(phone_number), instance_id = VALUES(instance_id), api_key_ciphertext = VALUES(api_key_ciphertext), is_connected = VALUES(is_connected), is_active = 1, last_sync_at = UTC_TIMESTAMP(), config = VALUES(config)`,
      [uuid(), req.params.clinicId, provider, phoneNumber || null, instanceId || null, encryptedKey, requiredOk ? 1 : 0, JSON.stringify({ provider, phoneNumber, instanceId })]
    );
    await ensureDefaultWhatsAppTemplates(req.params.clinicId);
    res.json(ok({
      provider,
      phoneNumber,
      apiKey: '',
      apiKeyConfigured: !!encryptedKey,
      apiKeyMasked: encryptedKey ? '••••••••••••' : '',
      instanceId,
      isConnected: requiredOk,
      lastSync: new Date().toISOString(),
    }));
  });

  app.put('/api/clinics/:clinicId/whatsapp/templates', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    const triggerMap = {
      'tpl-confirm': 'booking_confirmed',
      'tpl-reminder-24h': 'appointment_reminder_24h',
      'tpl-reminder-2h': 'appointment_reminder_2h',
      'tpl-cancel': 'appointment_cancelled',
      'tpl-noshow': 'appointment_no_show',
      'tpl-queue-called': 'queue_called',
      'tpl-followup': 'visit_followup',
    };
    const templates = Array.isArray(req.body.templates) ? req.body.templates : [];
    await transaction(async (conn) => {
      for (const t of templates) {
        const key = t.id || createSlug(t.name);
        await conn.execute(
          `INSERT INTO notification_templates (id, clinic_id, template_key, channel, name, description, trigger_event, delay_minutes, body, is_active)
           VALUES (?, ?, ?, 'whatsapp', ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description), trigger_event=VALUES(trigger_event), delay_minutes=VALUES(delay_minutes), body=VALUES(body), is_active=VALUES(is_active)`,
          [uuid(), req.params.clinicId, key, t.name, t.description || '', triggerMap[key] || 'custom', parseInt(String(t.delay || '').replace(/\D/g,''), 10) || null, t.body || '', t.isActive === false ? 0 : 1]
        );
      }
    });
    const rows = await query("SELECT * FROM notification_templates WHERE clinic_id = ? AND channel = 'whatsapp' ORDER BY created_at ASC", [req.params.clinicId]);
    res.json(ok(rows.map(mapWhatsAppTemplate)));
  });

  app.post('/api/clinics/:clinicId/whatsapp/test', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    requireFields(req.body, ['phone']);
    const channel = (await query("SELECT * FROM notification_channels WHERE clinic_id = ? AND channel = 'whatsapp' AND is_active = 1 ORDER BY is_connected DESC, created_at DESC LIMIT 1", [req.params.clinicId]))[0];
    const message = req.body.message || 'رسالة اختبار من Clinic Link ✅';
    const logId = uuid();
    await query(
      `INSERT INTO notification_logs (id, clinic_id, channel, provider, recipient, message_body, status, scheduled_for)
       VALUES (?, ?, 'whatsapp', ?, ?, ?, 'pending', UTC_TIMESTAMP())`,
      [logId, req.params.clinicId, channel?.provider || 'pending', req.body.phone, message]
    );
    if (!channel?.is_connected) {
      await query("UPDATE notification_logs SET status='cancelled', error_message='WhatsApp is not connected' WHERE id = ?", [logId]);
      return res.status(400).json({ message: 'واتساب غير متصل. تأكد من اختيار المزود وإدخال Phone Number ID / Instance ID والتوكن الصحيح ثم اضغط حفظ الاتصال.' });
    }
    if (channel.provider === 'whatsapp_business' && channel.instance_id && !/^\d{6,}$/.test(String(channel.instance_id))) {
      await query("UPDATE notification_logs SET status='cancelled', error_message='Invalid Meta Phone Number ID' WHERE id = ?", [logId]);
      return res.status(422).json({ message: 'بيانات Meta غير صحيحة: حقل Phone Number ID يجب أن يكون رقمًا من لوحة Meta وليس البريد الإلكتروني أو رقم واتساب.' });
    }
    const result = await processNotificationLog(logId);
    if (!result?.sent) return res.status(502).json({ message: result?.error || 'فشل إرسال واتساب من المزود. راجع بيانات الاتصال.' });
    res.status(200).json(ok({ sent: true, result }));
  });

  app.post('/api/clinics/:clinicId/whatsapp/process-due', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    const results = await processDueWhatsAppNotifications(Number(req.body.limit || 25));
    res.json(ok({ processed: results.length, results }));
  });

  app.get('/api/whatsapp/webhook', (req, res) => {
    const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || process.env.APP_SECRET || '';
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token === verifyToken) return res.status(200).send(String(challenge || ''));
    return res.sendStatus(403);
  });

  app.post('/api/whatsapp/webhook', async (req, res) => {
    const payload = req.body || {};
    const statuses = [];
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        for (const status of value.statuses || []) statuses.push(status);
      }
    }
    for (const status of statuses) {
      const providerMessageId = status.id;
      const mapped = status.status === 'delivered' ? 'delivered' : status.status === 'read' ? 'delivered' : status.status === 'failed' ? 'failed' : null;
      if (providerMessageId && mapped) {
        await query(
          `UPDATE notification_logs
           SET status = ?, delivered_at = IF(? = 'delivered', COALESCE(delivered_at, UTC_TIMESTAMP()), delivered_at), provider_response = CAST(? AS JSON)
           WHERE provider_message_id = ?`,
          [mapped, mapped, JSON.stringify(status), providerMessageId]
        );
      }
    }
    res.json({ received: true });
  });
}
