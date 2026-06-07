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

export function registerContentRoutes(app) {
  // ---------- Content ----------
  app.get('/api/clinics/:clinicId/content', async (req, res) => {
    const pages = await query(`SELECT * FROM clinic_content_pages WHERE clinic_id = ? AND page_key = 'home' ORDER BY version DESC LIMIT 1`, [req.params.clinicId]);
    if (!pages[0]) return res.json(ok(null));
    const blocks = await query('SELECT * FROM clinic_content_blocks WHERE page_id = ? ORDER BY sort_order ASC', [pages[0].id]);
    res.json(ok({
      id: pages[0].id,
      blocks: blocks.map(b => ({ id: b.id, type: b.type, visible: !!b.is_visible, order: b.sort_order, data: parseJson(b.data, {}) })),
      lastSaved: pages[0].last_saved_at || pages[0].updated_at,
      isDraft: pages[0].status !== 'published',
    }));
  });

  app.put('/api/clinics/:clinicId/content', async (req, res) => {
    await requireClinicAccess(req, req.params.clinicId, ['owner','admin','manager']);
    requireFields(req.body, ['blocks']);
    const pageId = await transaction(async (conn) => {
      const [pages] = await conn.execute(`SELECT * FROM clinic_content_pages WHERE clinic_id = ? AND page_key = 'home' ORDER BY version DESC LIMIT 1`, [req.params.clinicId]);
      let id = pages[0]?.id;
      if (!id) {
        id = uuid();
        await conn.execute(`INSERT INTO clinic_content_pages (id, clinic_id, page_key, title, status, last_saved_at, published_at) VALUES (?, ?, 'home', 'Home', ?, UTC_TIMESTAMP(), ?)`, [id, req.params.clinicId, req.body.isDraft ? 'draft' : 'published', req.body.isDraft ? null : new Date()]);
      } else {
        await conn.execute(`UPDATE clinic_content_pages SET status = ?, last_saved_at = UTC_TIMESTAMP(), published_at = ? WHERE id = ?`, [req.body.isDraft ? 'draft' : 'published', req.body.isDraft ? null : new Date(), id]);
        await conn.execute('DELETE FROM clinic_content_blocks WHERE page_id = ?', [id]);
      }
      for (const b of req.body.blocks) {
        await conn.execute(
          `INSERT INTO clinic_content_blocks (id, page_id, block_key, type, is_visible, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [b.id || uuid(), id, b.id || `${b.type}-${b.order}`, b.type, b.visible === false ? 0 : 1, Number(b.order || 0), JSON.stringify(b.data || {})]
        );
      }
      return id;
    });
    const blocks = await query('SELECT * FROM clinic_content_blocks WHERE page_id = ? ORDER BY sort_order ASC', [pageId]);
    res.json(ok({ blocks: blocks.map(b => ({ id: b.id, type: b.type, visible: !!b.is_visible, order: b.sort_order, data: parseJson(b.data, {}) })), lastSaved: new Date().toISOString(), isDraft: !!req.body.isDraft }));
  });
}
