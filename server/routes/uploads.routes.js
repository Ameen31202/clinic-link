import fs from 'fs/promises';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.resolve(path.dirname(__filename), '..');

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

export function registerUploadRoutes(app) {
  // ---------- Uploads ----------
  app.post('/api/uploads/base64', uploadRateLimit, async (req, res) => {
    await requireAuthUser(req);
    requireFields(req.body, ['dataUrl', 'fileName']);
    await fs.mkdir(path.join(__dirname, '..', 'uploads'), { recursive: true });
    const match = String(req.body.dataUrl).match(new RegExp('^data:(image\\/(png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\\r\\n]+)$'));
    if (!match) return res.status(422).json({ message: 'يسمح فقط برفع صور PNG أو JPG أو WEBP أو GIF' });
    const buffer = Buffer.from(match[3], 'base64');
    const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || 3 * 1024 * 1024);
    if (buffer.length > maxBytes) return res.status(413).json({ message: `حجم الصورة أكبر من الحد المسموح (${Math.round(maxBytes / 1024 / 1024)}MB)` });
    const extByMime = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
    const ext = extByMime[match[1]] || '.png';
    const file = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
    await fs.writeFile(path.join(__dirname, '..', 'uploads', file), buffer, { flag: 'wx' });
    res.json(ok({ url: `/uploads/${file}` }));
  });
}
