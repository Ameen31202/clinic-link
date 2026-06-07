export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

  const isProd = process.env.NODE_ENV === 'production';
  const connectSrc = ["'self'"];
  if (!isProd) {
    connectSrc.push('http://localhost:5173', 'http://127.0.0.1:5173', `http://localhost:${process.env.API_PORT || 4000}`);
  }

  const csp = [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `connect-src ${connectSrc.join(' ')}`,
    "img-src 'self' data: https:",
    "font-src 'self' https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://www.googletagmanager.com https://www.google-analytics.com",
    "frame-ancestors 'self'",
  ].join('; ');

  res.setHeader('Content-Security-Policy', csp);

  if (isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}
