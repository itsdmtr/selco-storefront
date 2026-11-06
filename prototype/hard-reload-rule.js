// Hard refresh = fresh prototype – the one rule, shared by the dev and
// preview servers (vite-plugin-hard-reload.js) and Vercel (middleware.js).
// A hard refresh (Cmd+Shift+R on macOS, Ctrl+Shift+R or Ctrl+F5 on Windows)
// requests the page with "Cache-Control: no-cache"; a normal refresh
// doesn't. Such page requests get a short-lived cookie, and src/js/reset.js
// clears everything the prototype remembers before any component starts.
export const RESET_COOKIE = 'selco-hard-reload';
export const RESET_SET_COOKIE = `${RESET_COOKIE}=1; Path=/; Max-Age=30; SameSite=Lax`;

/** True for a page request made by a hard refresh. Header values may be missing. */
export function isHardReload({ accept = '', cacheControl = '', pragma = '' }) {
  return accept.includes('text/html') && /no-cache/i.test(`${cacheControl} ${pragma}`);
}
