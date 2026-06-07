export function applyAsyncRouteWrapper(app) {
  // Express 4 does not catch rejected promises in async route handlers by default.
  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    const original = app[method].bind(app);
    app[method] = (routePath, ...handlers) => original(routePath, ...handlers.map(handler => {
      if (typeof handler !== 'function') return handler;
      return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
    }));
  }
}
