import { redis } from '../redis.js';

export function clientIp(req) {
  return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

export function createRateLimit({ windowMs, max, keyPrefix, message }) {
  const useRedis = Boolean(process.env.REDIS_URL || process.env.REDIS_HOST);
  const hits = new Map();
  const windowMsNum = Number(windowMs || 60000);
  const windowSec = Math.ceil(windowMsNum / 1000);

  if (useRedis) {
    return async (req, res, next) => {
      const identity = [
        keyPrefix,
        clientIp(req),
        String(req.body?.email || req.body?.phone || req.query?.email || '').toLowerCase(),
      ].join(':');

      const key = `ratelimit:${identity}`;
      try {
        const current = await redis.incr(key);
        if (current === 1) {
          await redis.expire(key, windowSec);
        }
        const pttl = await redis.pttl(key); // milliseconds remaining
        const resetAt = Math.ceil((Date.now() + (pttl > 0 ? pttl : windowMsNum)) / 1000);

        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - current)));
        res.setHeader('X-RateLimit-Reset', String(resetAt));

        if (current > max) {
          return res.status(429).json({ message: message || 'Too many requests. Please try again later.', retryAfterSeconds: Math.max(1, Math.ceil((pttl > 0 ? pttl : windowMsNum) / 1000)) });
        }

        next();
      } catch (err) {
        logger.error({ err }, 'RateLimit Redis error');
        next();
      }
    };
  }

  return (req, res, next) => {
    const identity = [
      keyPrefix,
      clientIp(req),
      String(req.body?.email || req.body?.phone || req.query?.email || '').toLowerCase(),
    ].join(':');
    const now = Date.now();
    const current = hits.get(identity) || { count: 0, resetAt: now + windowMsNum };
    if (current.resetAt <= now) {
      current.count = 0;
      current.resetAt = now + windowMsNum;
    }
    current.count += 1;
    hits.set(identity, current);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - current.count)));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(current.resetAt / 1000)));
    if (current.count > max) {
      return res.status(429).json({ message: message || 'Too many requests. Please try again later.', retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) });
    }
    next();
  };
}
