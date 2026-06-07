import dotenv from 'dotenv';
import { pool, query, transaction } from './db.js';
import { ensureEmailSchema, sendOtpEmail, verifyEmailTransport, isEmailConfigured } from './email.js';
import { uuid, sha256, hashPassword, verifyPassword, randomToken, otpCode, createSlug, toDateTime, bool, parseJson } from './utils.js';
import { clientIp, createRateLimit } from './middleware/rateLimit.js';

// Auth modules
import { ensureUserSessionsTable, createSession, getAuthUser, sessionFingerprint } from './auth/sessions.js';
import { encryptSecret, decryptSecret } from './auth/encryption.js';
import { 
  appError, ignoreDuplicateColumn, ensureSecuritySchema, assertStrongPassword,
  requireFields, isAdminUser, requireAuthUser, requireAdminUser, requireClinicAccess,
  clinicIdByEntity, normalizeIraqiPhone, phoneSearchVariants, sqlDate, sqlTime, ok
} from './auth/helpers.js';

// Mappers
import { mapUser, mapClinic, getClinicRows, mapService, mapDoctor, mapAppointment } from './mappers.js';

// WhatsApp modules
import { ensureWhatsAppSchema } from './whatsapp/schema.js';
import { 
  parseChannelConfig, providerFetch, normalizeWhatsappNumber, sendWhatsAppText,
  processNotificationLog, processDueWhatsAppNotifications, whatsappWorkerTick
} from './whatsapp/notifications.js';
import {
  ensureDefaultWhatsAppTemplates, formatArabicDateTime, renderMessageTemplate,
  appointmentNotificationContext, queueNotificationContext, createNotificationLogFromTemplate,
  queueAppointmentWhatsApp, scheduleAppointmentWhatsAppNotifications, queueQueueCalledWhatsApp,
  sendBookingOtpViaWhatsApp
} from './whatsapp/templates.js';

dotenv.config();

export { pool, query, transaction };
export { sendOtpEmail, verifyEmailTransport, isEmailConfigured };
export { uuid, sha256, hashPassword, verifyPassword, randomToken, otpCode, createSlug, toDateTime, bool, parseJson };
export { clientIp, createRateLimit };

// Rate limiters
export const apiRateLimit = createRateLimit({ windowMs: 60_000, max: Number(process.env.RATE_LIMIT_API_PER_MINUTE || 240), keyPrefix: 'api', message: 'طلبات كثيرة جدًا. حاول بعد دقيقة.' });
export const authRateLimit = createRateLimit({ windowMs: 15 * 60_000, max: Number(process.env.RATE_LIMIT_AUTH_PER_15_MIN || 10), keyPrefix: 'auth', message: 'محاولات تسجيل دخول كثيرة. حاول بعد 15 دقيقة.' });
export const otpRateLimit = createRateLimit({ windowMs: 60 * 60_000, max: Number(process.env.RATE_LIMIT_OTP_PER_HOUR || (process.env.NODE_ENV === 'production' ? 5 : 30)), keyPrefix: 'otp', message: 'تم إرسال عدة أكواد سابقًا. انتظر قليلًا قبل طلب كود جديد.' });
export const uploadRateLimit = createRateLimit({ windowMs: 60 * 60_000, max: Number(process.env.RATE_LIMIT_UPLOAD_PER_HOUR || 20), keyPrefix: 'upload', message: 'عمليات رفع كثيرة جدًا. حاول لاحقًا.' });
export {
  ensureUserSessionsTable, createSession, getAuthUser, sessionFingerprint,
  encryptSecret, decryptSecret,
  appError, ignoreDuplicateColumn, ensureSecuritySchema, assertStrongPassword,
  requireFields, isAdminUser, requireAuthUser, requireAdminUser, requireClinicAccess,
  clinicIdByEntity, normalizeIraqiPhone, phoneSearchVariants, sqlDate, sqlTime, ok
};

// Re-export all mappers
export { mapUser, mapClinic, getClinicRows, mapService, mapDoctor, mapAppointment };

// Re-export all WhatsApp functions
export {
  ensureWhatsAppSchema, parseChannelConfig, providerFetch, normalizeWhatsappNumber, sendWhatsAppText,
  processNotificationLog, processDueWhatsAppNotifications, whatsappWorkerTick,
  ensureDefaultWhatsAppTemplates, formatArabicDateTime, renderMessageTemplate,
  appointmentNotificationContext, queueNotificationContext, createNotificationLogFromTemplate,
  queueAppointmentWhatsApp, scheduleAppointmentWhatsAppNotifications, queueQueueCalledWhatsApp,
  sendBookingOtpViaWhatsApp
};

