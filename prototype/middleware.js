// Vercel Routing Middleware (runs before the static files are served; the
// project's Root Directory is prototype/). Gives the deployment the same
// "hard refresh = fresh prototype" rule as the dev server: see
// hard-reload-rule.js. Every other request passes straight through.
import { next } from '@vercel/functions/middleware';
import { isHardReload, RESET_SET_COOKIE } from './hard-reload-rule.js';

export const config = {
  // Pages only – never the built assets or images.
  matcher: ['/', '/((?!assets/|fonts/|site/img/|site/icons/).*)'],
};

export default function middleware(request) {
  const hard = isHardReload({
    accept: request.headers.get('accept') ?? '',
    cacheControl: request.headers.get('cache-control') ?? '',
    pragma: request.headers.get('pragma') ?? '',
  });
  return hard ? next({ headers: { 'Set-Cookie': RESET_SET_COOKIE } }) : next();
}
