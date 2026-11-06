// Hard refresh = fresh prototype on the dev and preview servers. The rule
// lives in hard-reload-rule.js; Vercel applies it in middleware.js.
import { isHardReload, RESET_SET_COOKIE } from './hard-reload-rule.js';

export { RESET_COOKIE } from './hard-reload-rule.js';

function markHardReload(req, res, next) {
  const hard = isHardReload({
    accept: req.headers.accept,
    cacheControl: req.headers['cache-control'],
    pragma: req.headers.pragma,
  });
  if (hard) res.setHeader('Set-Cookie', RESET_SET_COOKIE);
  next();
}

export function hardReload() {
  return {
    name: 'selco-hard-reload',
    configureServer(server) {
      server.middlewares.use(markHardReload);
    },
    configurePreviewServer(server) {
      server.middlewares.use(markHardReload);
    },
  };
}
