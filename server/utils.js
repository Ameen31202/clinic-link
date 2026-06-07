import crypto from 'crypto';

export function uuid() {
  return crypto.randomUUID();
}

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export function hashPassword(password) {
  const salt = crypto.randomBytes(24).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS).toString('hex');
  return `scrypt$v2$${SCRYPT_OPTIONS.N}$${SCRYPT_OPTIONS.r}$${SCRYPT_OPTIONS.p}$${salt}$${hash}`;
}

export function verifyPassword(password, storedHash = '') {
  try {
    const parts = String(storedHash || '').split('$');

    // Current secure format: scrypt$v2$N$r$p$salt$hash
    if (parts[0] === 'scrypt' && parts[1] === 'v2') {
      const [, , n, r, p, salt, hash] = parts;
      if (!salt || !hash) return false;
      const opts = { N: Number(n) || SCRYPT_OPTIONS.N, r: Number(r) || SCRYPT_OPTIONS.r, p: Number(p) || SCRYPT_OPTIONS.p, maxmem: 64 * 1024 * 1024 };
      const stored = Buffer.from(hash, 'hex');
      const candidate = crypto.scryptSync(String(password), salt, stored.length, opts);
      return stored.length === candidate.length && crypto.timingSafeEqual(stored, candidate);
    }

    // Backward compatibility with the first MySQL migration format: scrypt$salt$hash
    const [algo, salt, hash] = parts;
    if (algo !== 'scrypt' || !salt || !hash) return false;
    const stored = Buffer.from(hash, 'hex');
    const candidate = crypto.scryptSync(String(password), salt, stored.length);
    return stored.length === candidate.length && crypto.timingSafeEqual(stored, candidate);
  } catch (_error) {
    return false;
  }
}

export function randomToken(bytes = 48) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function otpCode() {
  // Development can keep the demo code. Production always generates a random 6-digit OTP.
  if (process.env.NODE_ENV !== 'production' && process.env.DEMO_OTP_CODE) return process.env.DEMO_OTP_CODE;
  return String(crypto.randomInt(100000, 1000000));
}

export function createSlug(text = 'clinic') {
  const normalized = String(text)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return normalized || `clinic-${Date.now().toString(36)}`;
}

export function toDateTime(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).replace('T', ' ').slice(0, 19);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

export function bool(value) {
  return value === true || value === 1 || value === '1';
}

export function parseJson(value, fallback = null) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return fallback; }
}
