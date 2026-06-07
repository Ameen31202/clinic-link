import crypto from 'crypto';
import logger from '../logger.js';

export function secretKey() {
  const key = process.env.APP_ENCRYPTION_KEY || process.env.APP_SECRET;
  if (!key && process.env.NODE_ENV === 'production') {
    logger.fatal('FATAL: APP_ENCRYPTION_KEY must be set in production');
    process.exit(1);
  }
  return crypto.createHash('sha256').update(String(key || 'clinic-link-dev-secret')).digest();
}

export function encryptSecret(value) {
  if (!value) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', secretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.from(`enc:v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`);
}

export function decryptSecret(value) {
  if (!value) return '';
  const text = Buffer.isBuffer(value) ? value.toString('utf8') : String(value);
  if (!text.startsWith('enc:v1:')) return text;
  const [, , iv64, tag64, encrypted64] = text.split(':');
  if (!iv64 || !tag64 || !encrypted64) return '';
  const decipher = crypto.createDecipheriv('aes-256-gcm', secretKey(), Buffer.from(iv64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag64, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encrypted64, 'base64url')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}
