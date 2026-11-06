// Hard refresh = fresh prototype: the shared rule, and Vercel's middleware
// applying it (the dev server's use is covered in tests/e2e/site.spec.ts).
import { describe, expect, it } from 'vitest';
import { isHardReload, RESET_SET_COOKIE } from '../../hard-reload-rule.js';
import middleware from '../../middleware.js';

const page = 'text/html,application/xhtml+xml';

describe('isHardReload', () => {
  it('is a page request with no-cache (Chrome, Firefox: Cache-Control; Safari: Pragma)', () => {
    expect(isHardReload({ accept: page, cacheControl: 'no-cache' })).toBe(true);
    expect(isHardReload({ accept: page, pragma: 'no-cache' })).toBe(true);
  });

  it('ignores a normal refresh and anything that isn’t a page', () => {
    expect(isHardReload({ accept: page, cacheControl: 'max-age=0' })).toBe(false);
    expect(isHardReload({ accept: 'image/avif,*/*', cacheControl: 'no-cache' })).toBe(false);
    expect(isHardReload({})).toBe(false);
  });
});

describe('Vercel middleware', () => {
  const request = (headers: Record<string, string>) =>
    new Request('https://example.test/site/index.html', { headers });

  it('sets the reset cookie on a hard refresh and lets the page through', () => {
    const res = middleware(request({ accept: page, 'cache-control': 'no-cache' }));
    expect(res.headers.get('x-middleware-next')).toBe('1');
    expect(res.headers.get('set-cookie')).toBe(RESET_SET_COOKIE);
  });

  it('only lets a normal refresh through', () => {
    const res = middleware(request({ accept: page, 'cache-control': 'max-age=0' }));
    expect(res.headers.get('x-middleware-next')).toBe('1');
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});
