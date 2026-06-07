import { query } from '../db.js';

export function appError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function ignoreDuplicateColumn(work) {
  try { await work(); } catch (error) {
    if (!['ER_DUP_FIELDNAME', 'ER_CANT_DROP_FIELD_OR_KEY', 'ER_DUP_KEYNAME'].includes(error.code)) throw error;
  }
}

export async function ensureSecuritySchema() {
  const { ensureUserSessionsTable } = await import('./sessions.js');
  const { ensureWhatsAppSchema } = await import('../whatsapp/schema.js');
  const { ensureEmailSchema } = await import('../email.js');
  
  await ensureUserSessionsTable();
  await ensureWhatsAppSchema();
  await ensureEmailSchema();
}

export function assertStrongPassword(password) {
  const value = String(password || '');
  if (value.length < 8 || !/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    throw appError('كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حروف وأرقام', 422);
  }
}

export function requireFields(body, fields) {
  for (const field of fields) {
    if (body[field] === undefined || body[field] === null || String(body[field]).trim() === '') {
      const error = new Error(`${field} is required`);
      error.status = 422;
      throw error;
    }
  }
}

export function isAdminUser(user) {
  return !!user && ['admin', 'super_admin'].includes(user.global_role);
}

export async function requireAuthUser(req) {
  const { getAuthUser } = await import('./sessions.js');
  const user = await getAuthUser(req);
  if (!user) throw appError('يجب تسجيل الدخول أولاً', 401);
  return user;
}

export async function requireAdminUser(req) {
  const user = await requireAuthUser(req);
  if (!isAdminUser(user)) throw appError('صلاحيات المالك/الأدمن مطلوبة', 401);
  return user;
}

export async function requireClinicAccess(req, clinicId, allowedRoles = ['owner','admin','manager','doctor','receptionist','staff','billing']) {
  if (!clinicId) throw appError('clinic_id is required', 422);
  const user = await requireAuthUser(req);
  if (isAdminUser(user)) return user;
  const rows = await query(
    `SELECT c.owner_id, cm.role
     FROM clinics c
     LEFT JOIN clinic_members cm ON cm.clinic_id = c.id AND cm.user_id = ? AND cm.is_active = 1
     WHERE c.id = ?
     LIMIT 1`,
    [user.id, clinicId]
  );
  const row = rows[0];
  const role = row?.owner_id === user.id ? 'owner' : row?.role;
  if (!role || !allowedRoles.includes(role)) throw appError('ليس لديك صلاحية على هذه العيادة', 403);
  return user;
}

export async function clinicIdByEntity(table, idColumn, id) {
  const safe = {
    services: ['id', 'clinic_id'],
    doctors: ['id', 'clinic_id'],
    appointments: ['id', 'clinic_id'],
    live_queue: ['id', 'clinic_id'],
  };
  if (!safe[table] || safe[table][0] !== idColumn) throw appError('Invalid permission lookup', 500);
  const row = (await query(`SELECT clinic_id FROM ${table} WHERE ${idColumn} = ? LIMIT 1`, [id]))[0];
  if (!row) throw appError('Record not found', 404);
  return row.clinic_id;
}

export function normalizeIraqiPhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00964')) digits = digits.slice(2);
  if (digits.startsWith('9640')) digits = `964${digits.slice(4)}`;
  if (digits.startsWith('0')) digits = `964${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith('7')) digits = `964${digits}`;
  return digits;
}

export function phoneSearchVariants(value) {
  const normalized = normalizeIraqiPhone(value);
  if (!normalized) return [];
  const local = normalized.startsWith('964') ? `0${normalized.slice(3)}` : normalized;
  return Array.from(new Set([normalized, `+${normalized}`, local, normalized.replace(/^964/, '')].filter(Boolean)));
}

export function sqlDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function sqlTime(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(11, 16);
}

export function ok(data = null, extra = {}) {
  return { data, ...extra };
}
