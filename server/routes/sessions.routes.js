import * as ctx from '../context.js';

const {
  clinicIdByEntity,
  ok,
  query,
  requireClinicAccess,
  requireFields,
  toDateTime,
  transaction,
  uuid,
} = ctx;

function mapSession(row) {
  if (!row) return null;
  return {
    id: row.id,
    clinic_id: row.clinic_id,
    patient_id: row.patient_id,
    doctor_id: row.doctor_id,
    appointment_id: row.appointment_id,
    session_number: Number(row.session_number || 1),
    session_date: row.session_date,
    session_type: row.session_type || '',
    duration_minutes: row.duration_minutes != null ? Number(row.duration_minutes) : null,
    status: row.status || 'scheduled',
    chief_complaint: row.chief_complaint || null,
    clinical_notes: row.clinical_notes || null,
    diagnosis: row.diagnosis || null,
    procedures_performed: row.procedures_performed || null,
    medications: row.medications || null,
    recommendations: row.recommendations || null,
    treatment_plan: row.treatment_plan || null,
    sessions_required: row.sessions_required != null ? Number(row.sessions_required) : null,
    sessions_completed: row.sessions_completed != null ? Number(row.sessions_completed) : null,
    next_visit_date: row.next_visit_date || null,
    follow_up_notes: row.follow_up_notes || null,
    cost: row.cost != null ? Number(row.cost) : null,
    amount_paid: row.amount_paid != null ? Number(row.amount_paid) : null,
    amount_remaining: row.amount_remaining != null ? Number(row.amount_remaining) : null,
    payment_method: row.payment_method || null,
    doctor_signature: row.doctor_signature || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    patient_name: row.patient_name || null,
    doctor_name: row.doctor_name || null,
  };
}

export function registerSessionRoutes(app) {
  // ---------- Sessions by clinic (all sessions) ----------
  app.get('/api/clinics/:clinicId/sessions', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    const params = [req.params.clinicId];
    let where = 's.clinic_id = ?';
    if (req.query.patient_name) {
      where += ' AND p.full_name LIKE ?';
      params.push(`%${req.query.patient_name}%`);
    }
    if (req.query.doctor_id) {
      where += ' AND s.doctor_id = ?';
      params.push(req.query.doctor_id);
    }
    if (req.query.status) {
      where += ' AND s.status = ?';
      params.push(req.query.status);
    }
    if (req.query.from_date) {
      where += ' AND s.session_date >= ?';
      params.push(req.query.from_date);
    }
    if (req.query.to_date) {
      where += ' AND s.session_date <= ?';
      params.push(req.query.to_date);
    }
    const sql = `
      SELECT s.*, p.full_name AS patient_name, d.name AS doctor_name
      FROM sessions s
      LEFT JOIN patients p ON p.id = s.patient_id
      LEFT JOIN doctors d ON d.id = s.doctor_id
      WHERE ${where}
      ORDER BY s.session_date DESC
    `;
    const rows = await query(sql, params);
    res.json(ok(rows.map(mapSession)));
  });

  // ---------- Sessions for a specific patient ----------
  app.get('/api/clinics/:clinicId/patients/:patientId/sessions', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    const sql = `
      SELECT s.*, p.full_name AS patient_name, d.name AS doctor_name
      FROM sessions s
      LEFT JOIN patients p ON p.id = s.patient_id
      LEFT JOIN doctors d ON d.id = s.doctor_id
      WHERE s.clinic_id = ? AND s.patient_id = ?
      ORDER BY s.session_date DESC
    `;
    const rows = await query(sql, [req.params.clinicId, req.params.patientId]);
    res.json(ok(rows.map(mapSession)));
  });

  // ---------- Get session by ID ----------
  app.get('/api/sessions/:sessionId', async (req, res) => {
    const sql = `
      SELECT s.*, p.full_name AS patient_name, d.name AS doctor_name
      FROM sessions s
      LEFT JOIN patients p ON p.id = s.patient_id
      LEFT JOIN doctors d ON d.id = s.doctor_id
      WHERE s.id = ?
    `;
    const rows = await query(sql, [req.params.sessionId]);
    if (!rows[0]) return res.status(404).json({ message: 'الجلسة غير موجودة' });
    res.json(ok(mapSession(rows[0])));
  });

  // ---------- Create session ----------
  app.post('/api/clinics/:clinicId/sessions', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner', 'admin', 'manager', 'doctor']);
    requireFields(req.body, ['patient_id', 'session_date', 'session_type']);
    const id = await transaction(async (conn) => {
      // Get next session number for this patient
      const [numRows] = await conn.execute(
        'SELECT COALESCE(MAX(session_number), 0) + 1 AS next_num FROM sessions WHERE clinic_id = ? AND patient_id = ?',
        [req.params.clinicId, req.body.patient_id]
      );
      const sessionNumber = numRows[0]?.next_num || 1;

      const sessionId = uuid();
      await conn.execute(
        `INSERT INTO sessions (
          id, clinic_id, patient_id, doctor_id, appointment_id,
          session_number, session_date, session_type, duration_minutes, status,
          chief_complaint, clinical_notes, diagnosis, procedures_performed,
          medications, recommendations, treatment_plan, sessions_required,
          sessions_completed, next_visit_date, follow_up_notes,
          cost, amount_paid, amount_remaining, payment_method, doctor_signature
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sessionId,
          req.params.clinicId,
          req.body.patient_id,
          req.body.doctor_id || null,
          req.body.appointment_id || null,
          sessionNumber,
          toDateTime(req.body.session_date),
          req.body.session_type,
          req.body.duration_minutes || null,
          req.body.status || 'scheduled',
          req.body.chief_complaint || null,
          req.body.clinical_notes || null,
          req.body.diagnosis || null,
          req.body.procedures_performed || null,
          req.body.medications || null,
          req.body.recommendations || null,
          req.body.treatment_plan || null,
          req.body.sessions_required || null,
          req.body.sessions_completed || null,
          req.body.next_visit_date ? toDateTime(req.body.next_visit_date) : null,
          req.body.follow_up_notes || null,
          req.body.cost || null,
          req.body.amount_paid || null,
          req.body.amount_remaining || null,
          req.body.payment_method || null,
          req.body.doctor_signature || null,
        ]
      );
      return sessionId;
    });
    const row = (await query('SELECT * FROM sessions WHERE id = ?', [id]))[0];
    res.status(201).json(ok(mapSession(row)));
  });

  // ---------- Update session ----------
  app.patch('/api/sessions/:sessionId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('sessions', 'id', req.params.sessionId), ['owner', 'admin', 'manager', 'doctor']);
    const allowed = [
      'doctor_id', 'appointment_id', 'session_date', 'session_type', 'duration_minutes', 'status',
      'chief_complaint', 'clinical_notes', 'diagnosis', 'procedures_performed',
      'medications', 'recommendations', 'treatment_plan', 'sessions_required',
      'sessions_completed', 'next_visit_date', 'follow_up_notes',
      'cost', 'amount_paid', 'amount_remaining', 'payment_method', 'doctor_signature',
    ];
    const set = [];
    const params = [];
    for (const field of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        set.push(`${field} = ?`);
        if (['session_date', 'next_visit_date'].includes(field)) {
          params.push(toDateTime(req.body[field]));
        } else {
          params.push(req.body[field]);
        }
      }
    }
    if (set.length) {
      set.push('updated_at = UTC_TIMESTAMP()');
      await query(`UPDATE sessions SET ${set.join(', ')} WHERE id = ?`, [...params, req.params.sessionId]);
    }
    const row = (await query('SELECT * FROM sessions WHERE id = ?', [req.params.sessionId]))[0];
    res.json(ok(mapSession(row)));
  });

  // ---------- Delete session ----------
  app.delete('/api/sessions/:sessionId', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('sessions', 'id', req.params.sessionId), ['owner', 'admin', 'manager']);
    await query('DELETE FROM session_attachments WHERE session_id = ?', [req.params.sessionId]);
    await query('DELETE FROM sessions WHERE id = ?', [req.params.sessionId]);
    res.json(ok({ deleted: true }));
  });

  // ---------- Session attachments ----------
  app.post('/api/sessions/:sessionId/attachments', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('sessions', 'id', req.params.sessionId));
    requireFields(req.body, ['file_url', 'file_type', 'file_name']);
    const id = uuid();
    await query(
      `INSERT INTO session_attachments (id, session_id, file_url, file_type, file_name)
       VALUES (?, ?, ?, ?, ?)`,
      [id, req.params.sessionId, req.body.file_url, req.body.file_type, req.body.file_name]
    );
    const row = (await query('SELECT * FROM session_attachments WHERE id = ?', [id]))[0];
    res.status(201).json(ok(row));
  });

  app.delete('/api/session-attachments/:attachmentId', async (req, res) => {
    await query('DELETE FROM session_attachments WHERE id = ?', [req.params.attachmentId]);
    res.json(ok({ deleted: true }));
  });

  // ---------- Get sessions by patient phone ----------
  app.get('/api/clinics/:clinicId/sessions/patient-phone', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    if (!req.query.phone) return res.status(422).json({ message: 'رقم الهاتف مطلوب' });
    const phone = String(req.query.phone).trim();

    // Find patient by phone
    const patients = await query(
      'SELECT id, full_name, phone FROM patients WHERE clinic_id = ? AND (phone = ? OR normalized_phone = ?)',
      [req.params.clinicId, phone, phone.replace(/^\+/, '')]
    );
    if (!patients[0]) return res.json(ok(null));

    const patientId = patients[0].id;
    const sql = `
      SELECT s.*, p.full_name AS patient_name, d.name AS doctor_name
      FROM sessions s
      LEFT JOIN patients p ON p.id = s.patient_id
      LEFT JOIN doctors d ON d.id = s.doctor_id
      WHERE s.clinic_id = ? AND s.patient_id = ?
      ORDER BY s.session_date DESC
    `;
    const rows = await query(sql, [req.params.clinicId, patientId]);

    const completed = rows.filter(r => r.status === 'completed').length;
    const upcoming = rows.filter(r => ['scheduled', 'in_progress'].includes(r.status)).length;
    const totalCost = rows.reduce((sum, r) => sum + (Number(r.cost) || 0), 0);
    const totalPaid = rows.reduce((sum, r) => sum + (Number(r.amount_paid) || 0), 0);
    const lastSession = rows[0]?.session_date || null;
    const nextSession = rows.find(r => ['scheduled', 'in_progress'].includes(r.status))?.session_date || null;

    res.json(ok({
      patient_id: patientId,
      patient_name: patients[0].full_name,
      total_sessions: rows.length,
      completed_sessions: completed,
      upcoming_sessions: upcoming,
      total_cost: totalCost || null,
      total_paid: totalPaid || null,
      last_session_date: lastSession,
      next_session_date: nextSession,
      sessions: rows.map(mapSession),
    }));
  });

  // ---------- Session templates ----------
  app.get('/api/clinics/:clinicId/session-templates', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    const rows = await query(
      'SELECT * FROM session_templates WHERE clinic_id = ? ORDER BY name ASC',
      [req.params.clinicId]
    );
    res.json(ok(rows));
  });

  app.post('/api/clinics/:clinicId/session-templates', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner', 'admin', 'manager']);
    requireFields(req.body, ['name', 'session_type']);
    const id = uuid();
    await query(
      `INSERT INTO session_templates (id, clinic_id, name, session_type, diagnosis, procedures_performed, medications, recommendations)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.clinicId, req.body.name, req.body.session_type, req.body.diagnosis || null, req.body.procedures_performed || null, req.body.medications || null, req.body.recommendations || null]
    );
    const row = (await query('SELECT * FROM session_templates WHERE id = ?', [id]))[0];
    res.status(201).json(ok(row));
  });

  app.delete('/api/session-templates/:templateId', async (req, res) => {
    await query('DELETE FROM session_templates WHERE id = ?', [req.params.templateId]);
    res.json(ok({ deleted: true }));
  });

  // ---------- Get session attachments ----------
  app.get('/api/sessions/:sessionId/attachments', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('sessions', 'id', req.params.sessionId));
    const rows = await query(
      'SELECT * FROM session_attachments WHERE session_id = ? ORDER BY created_at DESC',
      [req.params.sessionId]
    );
    res.json(ok(rows));
  });

  // ---------- Copy previous session notes ----------
  app.post('/api/sessions/:sessionId/copy-previous', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('sessions', 'id', req.params.sessionId), ['owner', 'admin', 'manager', 'doctor']);
    const current = (await query('SELECT * FROM sessions WHERE id = ?', [req.params.sessionId]))[0];
    if (!current) return res.status(404).json({ message: 'الجلسة غير موجودة' });

    const previous = (await query(
      'SELECT * FROM sessions WHERE clinic_id = ? AND patient_id = ? AND session_number < ? ORDER BY session_number DESC LIMIT 1',
      [current.clinic_id, current.patient_id, current.session_number]
    ))[0];
    if (!previous) return res.status(404).json({ message: 'لا توجد جلسة سابقة لهذا المريض' });

    await query(
      `UPDATE sessions SET
        chief_complaint = COALESCE(chief_complaint, ?),
        clinical_notes = COALESCE(clinical_notes, ?),
        diagnosis = COALESCE(diagnosis, ?),
        procedures_performed = COALESCE(procedures_performed, ?),
        medications = COALESCE(medications, ?),
        recommendations = COALESCE(recommendations, ?),
        treatment_plan = COALESCE(treatment_plan, ?),
        updated_at = UTC_TIMESTAMP()
      WHERE id = ?`,
      [
        previous.chief_complaint, previous.clinical_notes, previous.diagnosis,
        previous.procedures_performed, previous.medications, previous.recommendations,
        previous.treatment_plan, req.params.sessionId
      ]
    );
    const row = (await query('SELECT * FROM sessions WHERE id = ?', [req.params.sessionId]))[0];
    res.json(ok(mapSession(row)));
  });

  // ---------- Convert session to invoice ----------
  app.post('/api/sessions/:sessionId/invoice', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('sessions', 'id', req.params.sessionId), ['owner', 'admin', 'manager', 'doctor']);
    const session = (await query('SELECT * FROM sessions WHERE id = ?', [req.params.sessionId]))[0];
    if (!session) return res.status(404).json({ message: 'الجلسة غير موجودة' });
    if (!session.cost || session.cost <= 0) return res.status(422).json({ message: 'الجلسة لا تحتوي على تكلفة' });

    const invoiceId = uuid();
    const invoiceNumber = `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    await query(
      `INSERT INTO subscription_payments (id, subscription_id, clinic_id, amount_iqd, status, payment_method, transaction_reference, notes, paid_at)
       VALUES (?, NULL, ?, ?, 'paid', ?, ?, ?, UTC_TIMESTAMP())`,
      [invoiceId, session.clinic_id, session.cost, session.payment_method || 'cash', invoiceNumber, `فاتورة جلسة #${session.session_number}`]
    );

    await query('UPDATE sessions SET amount_paid = COALESCE(amount_paid, 0) + ?, amount_remaining = GREATEST(0, cost - COALESCE(amount_paid, 0) - ?), updated_at = UTC_TIMESTAMP() WHERE id = ?',
      [session.cost, session.cost, req.params.sessionId]);

    res.json(ok({ invoice_id: invoiceId, invoice_number: invoiceNumber, amount: session.cost }));
  });

  // ---------- Send WhatsApp reminder for next session ----------
  app.post('/api/sessions/:sessionId/remind-whatsapp', async (req, res) => {
    await requireClinicAccess(req, await clinicIdByEntity('sessions', 'id', req.params.sessionId), ['owner', 'admin', 'manager', 'doctor']);
    const session = (await query('SELECT s.*, p.full_name AS patient_name, p.phone AS patient_phone, d.name AS doctor_name, c.name AS clinic_name, c.phone AS clinic_phone FROM sessions s LEFT JOIN patients p ON p.id = s.patient_id LEFT JOIN doctors d ON d.id = s.doctor_id LEFT JOIN clinics c ON c.id = s.clinic_id WHERE s.id = ?', [req.params.sessionId]))[0];
    if (!session) return res.status(404).json({ message: 'الجلسة غير موجودة' });
    if (!session.next_visit_date) return res.status(422).json({ message: 'لا يوجد موعد جلسة قادمة' });
    if (!session.patient_phone) return res.status(422).json({ message: 'المريض لا يملك رقم هاتف' });

    const { queueAppointmentWhatsApp, formatArabicDateTime } = await import('../whatsapp/templates.js');
    const dateStr = formatArabicDateTime ? formatArabicDateTime(session.next_visit_date) : session.next_visit_date;
    const message = `تذكير 🔔\n\nمرحبًا ${session.patient_name}،\n\nلديك جلسة قادمة:\n📅 ${dateStr}\n🏥 ${session.clinic_name}\n👨‍⚕️ ${session.doctor_name || ''}\n📋 نوع الجلسة: ${session.session_type}\n\n📌 يرجى إحضار التقارير السابقة إن وجدت.\n\nللإلغاء أو التأجيل، تواصل معنا على: ${session.clinic_phone || ''}`;

    try {
      await queueAppointmentWhatsApp(req.params.sessionId, 'appointment_reminder_24h');
      res.json(ok({ sent: true, message: 'تم إرسال التذكير بنجاح' }));
    } catch (error) {
      res.status(500).json({ message: 'فشل إرسال التذكير', error: error.message });
    }
  });

  // ---------- Session timeline for patient ----------
  app.get('/api/clinics/:clinicId/patients/:patientId/sessions/timeline', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    const sql = `
      SELECT s.*, p.full_name AS patient_name, d.name AS doctor_name,
        (SELECT COUNT(*) FROM session_attachments WHERE session_id = s.id) AS attachment_count
      FROM sessions s
      LEFT JOIN patients p ON p.id = s.patient_id
      LEFT JOIN doctors d ON d.id = s.doctor_id
      WHERE s.clinic_id = ? AND s.patient_id = ?
      ORDER BY s.session_number ASC
    `;
    const rows = await query(sql, [req.params.clinicId, req.params.patientId]);
    const patient = (await query('SELECT full_name, phone, birth_date FROM patients WHERE id = ?', [req.params.patientId]))[0];

    const stats = {
      total_sessions: rows.length,
      completed: rows.filter(r => r.status === 'completed').length,
      scheduled: rows.filter(r => r.status === 'scheduled').length,
      cancelled: rows.filter(r => r.status === 'cancelled').length,
      total_cost: rows.reduce((sum, r) => sum + (Number(r.cost) || 0), 0),
      total_paid: rows.reduce((sum, r) => sum + (Number(r.amount_paid) || 0), 0),
      total_remaining: rows.reduce((sum, r) => sum + (Number(r.amount_remaining) || 0), 0),
    };

    res.json(ok({
      patient: patient || null,
      stats,
      timeline: rows.map(mapSession),
    }));
  });

  // ---------- Patient search for session assignment ----------
  app.get('/api/clinics/:clinicId/patients/search', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId);
    if (!req.query.q) return res.json(ok([]));
    const q = `%${req.query.q}%`;
    const rows = await query(
      'SELECT id, full_name, phone FROM patients WHERE clinic_id = ? AND full_name LIKE ? LIMIT 20',
      [req.params.clinicId, q]
    );
    res.json(ok(rows));
  });
}
