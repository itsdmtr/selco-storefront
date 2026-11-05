// Hard refresh = fresh prototype. A hard refresh (Cmd+Shift+R on macOS,
// Ctrl+Shift+R or Ctrl+F5 on Windows) requests the page with
// "Cache-Control: no-cache"; a normal refresh doesn't. The server marks such
// page requests with a short-lived cookie, and src/js/reset.js clears
// everything the prototype remembers before any component starts.
// Dev and preview servers only – a static host needs the same rule.
export const RESET_COOKIE = 'selco-hard-reload';

function markHardReload(req, res, next) {
  const isPage = (req.headers.accept || '').includes('text/html');
  const noCache = /no-cache/i.test(
    `${req.headers['cache-control'] || ''} ${req.headers.pragma || ''}`,
  );
  if (isPage && noCache)
    res.setHeader('Set-Cookie', `${RESET_COOKIE}=1; Path=/; Max-Age=30; SameSite=Lax`);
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
