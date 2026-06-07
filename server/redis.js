import IORedis from 'ioredis';
import logger from './logger.js';

const REDIS_URL = process.env.REDIS_URL || '';

export const redis = REDIS_URL
  ? new IORedis(REDIS_URL)
  : new IORedis({ host: process.env.REDIS_HOST || '127.0.0.1', port: Number(process.env.REDIS_PORT || 6379) });

redis.on('error', (err) => {
  logger.error({ err: err && err.message ? err.message : err }, 'Redis error');
});

export default redis;
