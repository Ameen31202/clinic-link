import { query } from '../db.js';
import { uuid, parseJson } from '../utils.js';
import logger from '../logger.js';
import { decryptSecret } from '../auth/encryption.js';

export function parseChannelConfig(channel) {
  return parseJson(channel?.config, {}) || {};
}

export async function providerFetch(url, options = {}, timeoutMs = Number(process.env.WHATSAPP_PROVIDER_TIMEOUT_MS || 15000)) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const text = await response.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
    return { response, json, text };
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeWhatsappNumber(value, keepPlus = true) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  return keepPlus ? `+${digits}` : digits;
}

function appError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function sendWhatsAppText(channel, to, body) {
  const provider = channel?.provider || 'whatsapp_business';
  const token = decryptSecret(channel?.api_key_ciphertext);
  const config = parseChannelConfig(channel);
  const recipientPlus = normalizeWhatsappNumber(to, true);
  const recipientDigits = normalizeWhatsappNumber(to, false);
  const message = String(body || '').trim();
  if (!channel) throw appError('WhatsApp channel is not configured', 422);
  if (!token) throw appError('WhatsApp API key/token is missing', 422);
  if (!recipientDigits) throw appError('Recipient phone number is invalid', 422);
  if (!message) throw appError('Message body is empty', 422);

  if (provider === 'whatsapp_business' || provider === 'meta') {
    const phoneNumberId = String(config.phoneNumberId || channel.instance_id || '').trim();
    if (!phoneNumberId) throw appError('Meta Phone Number ID is required in Instance ID', 422);
    const version = String(config.apiVersion || process.env.WHATSAPP_META_VERSION || 'v22.0').replace(/^\//, '');
    const { response, json } = await providerFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipientDigits,
        type: 'text',
        text: { preview_url: false, body: message },
      }),
    });
    if (!response.ok) throw appError(json?.error?.message || `Meta WhatsApp failed (${response.status})`, 502);
    return { provider, providerMessageId: json?.messages?.[0]?.id || null, providerResponse: json };
  }

  if (provider === 'twilio') {
    const accountSid = String(config.accountSid || channel.instance_id || '').trim();
    const from = String(config.from || channel.phone_number || '').trim();
    if (!accountSid) throw appError('Twilio Account SID is required in Instance ID', 422);
    if (!from) throw appError('Twilio WhatsApp sender is required in phone number field', 422);
    const form = new URLSearchParams();
    form.set('From', from.startsWith('whatsapp:') ? from : `whatsapp:${normalizeWhatsappNumber(from, true)}`);
    form.set('To', `whatsapp:${recipientPlus}`);
    form.set('Body', message);
    const auth = Buffer.from(`${accountSid}:${token}`).toString('base64');
    const { response, json } = await providerFetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!response.ok) throw appError(json?.message || `Twilio WhatsApp failed (${response.status})`, 502);
    return { provider, providerMessageId: json?.sid || null, providerResponse: json };
  }

  if (provider === 'ultramsg') {
    const instanceId = String(config.instanceId || channel.instance_id || '').trim();
    if (!instanceId) throw appError('UltraMsg Instance ID is required', 422);
    const form = new URLSearchParams();
    form.set('token', token);
    form.set('to', recipientPlus);
    form.set('body', message);
    const { response, json } = await providerFetch(`https://api.ultramsg.com/${encodeURIComponent(instanceId)}/messages/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!response.ok || json?.error) throw appError(json?.error || json?.message || `UltraMsg failed (${response.status})`, 502);
    return { provider, providerMessageId: json?.id || json?.messageId || null, providerResponse: json };
  }

  if (provider === 'wati') {
    const baseUrl = String(config.baseUrl || channel.instance_id || '').trim().replace(/\/$/, '');
    if (!baseUrl) throw appError('WATI API base URL is required in Instance ID', 422);
    const form = new URLSearchParams();
    form.set('messageText', message);
    const { response, json } = await providerFetch(`${baseUrl}/api/v1/sendSessionMessage/${encodeURIComponent(recipientDigits)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!response.ok || json?.result === false) throw appError(json?.info || json?.message || `WATI failed (${response.status})`, 502);
    return { provider, providerMessageId: json?.messageId || json?.id || null, providerResponse: json };
  }

  throw appError(`Unsupported WhatsApp provider: ${provider}`, 422);
}

export async function processNotificationLog(logId) {
  const log = (await query('SELECT * FROM notification_logs WHERE id = ? LIMIT 1', [logId]))[0];
  if (!log || log.channel !== 'whatsapp' || ['sent', 'delivered', 'cancelled'].includes(log.status)) return null;
  const channel = (await query("SELECT * FROM notification_channels WHERE clinic_id = ? AND channel = 'whatsapp' AND is_active = 1 ORDER BY is_connected DESC, created_at DESC LIMIT 1", [log.clinic_id]))[0];
  try {
    // Only increment attempts if it was not already updated in a bulk claim step
    await query(
      `UPDATE notification_logs
       SET status = 'queued',
           attempts = CASE WHEN status = 'queued' THEN attempts ELSE attempts + 1 END,
           last_attempt_at = UTC_TIMESTAMP(),
           error_message = NULL
       WHERE id = ?`,
      [logId]
    );
    const result = await sendWhatsAppText(channel, log.recipient, log.message_body);
    await query(
      `UPDATE notification_logs
       SET status = 'sent', provider = ?, provider_message_id = ?, provider_response = CAST(? AS JSON), sent_at = UTC_TIMESTAMP(), error_message = NULL
       WHERE id = ?`,
      [result.provider, result.providerMessageId, JSON.stringify(result.providerResponse || {}), logId]
    );
    return { sent: true, ...result };
  } catch (error) {
    await query(
      `UPDATE notification_logs
       SET status = 'failed', error_message = ?, provider_response = CAST(? AS JSON)
       WHERE id = ?`,
      [String(error.message || error).slice(0, 1000), JSON.stringify({ error: String(error.message || error) }), logId]
    );
    return { sent: false, error: error.message || String(error) };
  }
}

export async function processDueWhatsAppNotifications(limit = 25) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 25, 100));
  const maxAttempts = Math.max(1, Math.min(Number(process.env.WHATSAPP_MAX_ATTEMPTS || 3), 10));
  
  // Select notification logs that are pending, failed, or stuck in queued for over 5 minutes (indicating a crashed worker instance)
  const rows = await query(
    `SELECT id FROM notification_logs
     WHERE channel = 'whatsapp'
       AND (
         status IN ('pending', 'failed')
         OR (status = 'queued' AND last_attempt_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 5 MINUTE))
       )
       AND COALESCE(attempts, 0) < ?
       AND (scheduled_for IS NULL OR scheduled_for <= UTC_TIMESTAMP())
     ORDER BY scheduled_for ASC, created_at ASC
     LIMIT ${safeLimit}`,
    [maxAttempts]
  );

  if (rows.length === 0) return [];
  const ids = rows.map(row => row.id);

  // Atomically claim these notifications immediately so other workers or cluster instances skip them
  const placeholders = ids.map(() => '?').join(',');
  await query(
    `UPDATE notification_logs
     SET status = 'queued',
         attempts = attempts + 1,
         last_attempt_at = UTC_TIMESTAMP(),
         error_message = NULL
     WHERE id IN (${placeholders})`,
     ids
  );

  // Process the claimed items concurrently with a limit of 5 parallel requests
  const concurrency = 5;
  const results = [];
  for (let i = 0; i < ids.length; i += concurrency) {
    const chunk = ids.slice(i, i + concurrency);
    const chunkResults = await Promise.all(chunk.map(id => processNotificationLog(id)));
    results.push(...chunkResults);
  }

  return results;
}

let whatsappWorkerRunning = false;
export async function whatsappWorkerTick() {
  if (whatsappWorkerRunning || process.env.IS_SHUTTING_DOWN === 'true') return;
  whatsappWorkerRunning = true;
  try {
    await processDueWhatsAppNotifications(Number(process.env.WHATSAPP_WORKER_BATCH || 25));
  } catch (error) {
    console.warn('WhatsApp worker failed:', error.message);
  } finally {
    whatsappWorkerRunning = false;
  }
}
