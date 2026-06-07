import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { apiRateLimit, ensureSecuritySchema, whatsappWorkerTick } from './context.js';
import { applyAsyncRouteWrapper } from './middleware/asyncRouteWrapper.js';
import { errorHandler } from './middleware/errorHandler.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { registerRoutes } from './routes/index.js';
import logger from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = Number(process.env.API_PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:8080';
const allowedOrigins = String(CLIENT_ORIGIN)
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

applyAsyncRouteWrapper(app);

// Ensure encryption key presence in production
if (process.env.NODE_ENV === 'production' && !process.env.APP_ENCRYPTION_KEY) {
  console.error('FATAL: APP_ENCRYPTION_KEY must be set in production');
  process.exit(1);
}

app.disable('x-powered-by');
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

app.use(securityHeaders);

app.use(cors({
  origin(origin, callback) {
    // Allow curl/Postman/no-origin requests, and allow all localhost origins in development.
    if (!origin) return callback(null, true);
    if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '4mb' }));
app.use('/api', apiRateLimit);
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), {
  fallthrough: false,
  setHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
  },
}));

registerRoutes(app);

app.use(errorHandler);

let timer = null;
let firstRun = null;

ensureSecuritySchema()
  .catch(error => logger.warn({ msg: 'Security schema check skipped', error: error?.message }))
  .finally(() => {
    const server = app.listen(PORT, () => {
      logger.info({ port: PORT }, `Clinic Link API running on http://localhost:${PORT}`);
      if (process.env.WHATSAPP_WORKER_ENABLED === 'embedded') {
        const interval = Math.max(15000, Number(process.env.WHATSAPP_WORKER_INTERVAL_MS || 60000));
        timer = setInterval(whatsappWorkerTick, interval);
        if (typeof timer.unref === 'function') timer.unref();
        firstRun = setTimeout(whatsappWorkerTick, 5000);
        if (typeof firstRun.unref === 'function') firstRun.unref();
        logger.info({ interval }, `WhatsApp notification worker enabled (embedded mode, ${interval}ms)`);
      } else if (process.env.WHATSAPP_WORKER_ENABLED === '1') {
        logger.warn('WHATSAPP_WORKER_ENABLED=1 is deprecated. Run the worker separately with: npm run worker:whatsapp');
      } else {
        logger.info('WhatsApp notification worker is disabled in-process. Run `npm run worker:whatsapp` to start the Redis-backed worker.');
      }
    });

    // Graceful shutdown handler
    const gracefulShutdown = async (signal) => {
      logger.info({ signal }, `Received ${signal}. Starting graceful shutdown...`);
      process.env.IS_SHUTTING_DOWN = 'true';

      // 1. Stop accepting new HTTP requests
      server.close(() => {
        logger.info('HTTP server closed.');
      });

      // 2. Clear background worker timers
      if (timer) clearInterval(timer);
      if (firstRun) clearTimeout(firstRun);
      logger.info('Background timers stopped.');

      // 3. Give active workers a small window to complete, then close DB pool
      logger.info('Waiting for active workers/connections to finish...');
      setTimeout(async () => {
        try {
          const { pool } = await import('./db.js');
          await pool.end();
          logger.info('Database pool closed.');
        } catch (err) {
          logger.error({ err: err?.message }, 'Error closing database pool');
        }
        logger.info('Graceful shutdown completed. Exiting.');
        process.exit(0);
      }, 2000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  });

export { app };
