import 'dotenv/config';
import IORedis from 'ioredis';
import pkg from 'bullmq';
const { Queue, Worker } = pkg;



import { query } from '../db.js';
import { processNotificationLog } from '../whatsapp/notifications.js';
import logger from '../logger.js';

const QUEUE_NAME = process.env.WHATSAPP_BULL_QUEUE || 'whatsapp-notifications';
const REDIS_URL = process.env.REDIS_URL || '';
const redisClient = REDIS_URL
  ? new IORedis(REDIS_URL, { maxRetriesPerRequest: null })
  : new IORedis({
      host: process.env.REDIS_HOST || '127.0.0.1',
      port: Number(process.env.REDIS_PORT || 6379),
      maxRetriesPerRequest: null,
    });


const queue = new Queue(QUEUE_NAME, { connection: redisClient });
// QueueScheduler can be optional depending on bullmq version/exports.
// Keeping it disabled to avoid runtime constructor issues.
// const scheduler = new QueueScheduler(QUEUE_NAME, { connection: redisClient });


const worker = new Worker(
  QUEUE_NAME,
  async (job) => {
    const id = job.data?.id;
    if (!id) throw new Error('Missing notification id');
    const result = await processNotificationLog(id);
    if (!result || !result.sent) throw new Error(result?.error || 'Failed to send notification');
    return result;
  },
  { connection: redisClient, concurrency: Number(process.env.WHATSAPP_WORKER_CONCURRENCY || 5) }
);

worker.on('completed', (job) => logger.info({ jobId: job.id, notifId: job.data?.id }, 'WhatsApp job completed'));
worker.on('failed', (job, err) => logger.error({ jobId: job.id, notifId: job.data?.id, err: err?.message }, 'WhatsApp job failed'));

let running = false;
async function claimAndEnqueue() {
  if (running) return;
  running = true;
  try {
    const safeLimit = Math.max(1, Math.min(Number(process.env.WHATSAPP_WORKER_BATCH || 25), 100));
    const maxAttempts = Math.max(1, Math.min(Number(process.env.WHATSAPP_MAX_ATTEMPTS || 3), 10));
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
       LIMIT ?`,
      [maxAttempts, safeLimit]
    );

    if (!rows || rows.length === 0) return;
    const ids = rows.map((r) => r.id);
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

    for (const id of ids) {
      await queue.add(`notif:${id}`, { id }, { removeOnComplete: 1000, removeOnFail: 1000 });
      console.log('Enqueued WhatsApp notification', id);
    }
  } catch (err) {
    logger.error({ err }, 'claimAndEnqueue error');
  } finally {
    running = false;
  }
}

const intervalMs = Math.max(15000, Number(process.env.WHATSAPP_WORKER_INTERVAL_MS || 60000));
claimAndEnqueue().catch((e) => console.error('Initial claim failed', e));
const pollTimer = setInterval(() => claimAndEnqueue().catch((e) => logger.error({ e }, 'claim loop failed')), intervalMs);
logger.info(`WhatsApp BullMQ worker started (poll interval ${intervalMs}ms). Queue: ${QUEUE_NAME}`);

async function shutdown() {
  logger.info('Shutting down WhatsApp worker...');
  clearInterval(pollTimer);
  try { await worker.close(); } catch (e) { console.error('Error closing worker', e); }
  try { await queue.close(); } catch (e) { console.error('Error closing queue', e); }
  // Scheduler is optional; close only if it exists.
  try { if (typeof scheduler !== 'undefined') await scheduler.close(); } catch (e) { console.error('Error closing scheduler', e); }

  try { await redisClient.quit(); } catch (e) { try { redisClient.disconnect(); } catch (e2) {} }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
