import logger from '../logger.js';

export function errorHandler(err, _req, res, _next) {
  logger.error({ err }, 'Unhandled error');
  const status = err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';
  res.status(status).json({
    message: isProd && status >= 500 ? 'Internal server error' : (err.message || 'Internal server error'),
    details: isProd ? undefined : String(err.stack || err),
  });
}
