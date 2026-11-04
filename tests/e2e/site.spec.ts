// Real prototype: homepage header and banners from Figma (node 11790:97).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

test.describe('homepage matches the Figma desktop frame (1600 px)', () => {
  test('section positions and banner sizes', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto('/site/index.html');
    const box = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((e) => {
          const r = e.getBoundingClientRect();
          return [Math.round(r.top), Math.round(r.width), Math.round(r.height)];
        });
    // [top, width, height] from the Figma frame.
    expect(await box('[aria-label="Announcement"]')).toEqual([0, 1600, 60]);
    expect(await box('header .bg-primary')).toEqual([60, 1600, 40]);
    expect(await box('header .bg-accent')).toEqual([100, 1600, 88]);
    expect(await box('nav[aria-label="Categories"]')).toEqual([188, 1600, 72]);
    expect(await box('section[aria-label="Ways to shop"]')).toEqual([260, 1600, 74]);
    expect(await box('[data-banner="wide"]')).toEqual([372, 620, 618]);
    expect(await box('[data-banner="long"]')).toEqual([372, 496, 297]);
    expect(await box('[data-banner="small"]')).toEqual([693, 236, 297]);
    expect(await box('[data-banner="thin"]')).toEqual([372, 356, 618]);
  });
});

test.describe('full-width layout: 12-col grid, 40 px margins, centred above 1600 px', () => {
  // Figma ratios (w / h): wide 620×618, long 496×297, small 236×297, thin 356×618.
  const RATIOS: Record<string, number> = {
    wide: 620 / 618,
    long: 496 / 297,
    small: 236 / 297,
    thin: 356 / 618,
  };

  for (const width of [1280, 1600, 2560]) {
    test(`banners keep their ratios and scale padding at ${width}px`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/site/index.html');
      const content = Math.min(width, 1600) - 80; // 40 px margins, 1600 max
      const scale = content / 1520;
      const offset = (width - Math.min(width, 1600)) / 2;
      const banners = await page.locator('[data-banner]').evaluateAll((els) =>
        els.map((b) => {
          const r = b.getBoundingClientRect();
          return {
            kind: (b as HTMLElement).dataset.banner!,
            left: r.left,
            w: r.width,
            h: r.height,
            pad: parseFloat(getComputedStyle(b.lastElementChild!).paddingLeft),
          };
        }),
      );
      const wide = banners.find((b) => b.kind === 'wide')!;
      expect(wide.left).toBeCloseTo(offset + 40, 0);
      expect(wide.w).toBeCloseTo(620 * scale, 0);
      for (const b of banners) {
        expect(b.w / b.h).toBeCloseTo(RATIOS[b.kind]!, 2);
        expect(b.pad).toBeCloseTo((b.kind === 'small' ? 24 : 40) * scale, 1);
      }
    });
  }

  test('bars stay full width while content centres above 1600 px', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
    await page.setViewportSize({ width: 2560, height: 1000 });
    await page.goto('/site/index.html');
    const box = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((e) => {
          const r = e.getBoundingClientRect();
          return [Math.round(r.left), Math.round(r.width)];
        });
    expect(await box('header .bg-accent')).toEqual([0, 2560]);
    // The utility bar and main header bar are never capped.
    expect(await box('header .bg-accent > div')).toEqual([0, 2560]);
    expect(await box('header > div:first-child > div')).toEqual([0, 2560]);
    // Everything else centres at 1600 px.
    for (const sel of [
      '[aria-label="Announcement"] > div',
      'nav[aria-label="Categories"] > div',
      'section[aria-label="Ways to shop"] > ul',
      'section[aria-label="Featured ranges"]',
    ])
      expect(await box(sel), sel).toEqual([480, 1600]);
  });

  test('?grid overlays 12 columns with 40 px gutters', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto('/site/index.html?grid');
    const cols = await page.locator('[data-grid-overlay] > div > div').evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return [Math.round(r.left), Math.round(r.width)];
      }),
    );
    expect(cols).toHaveLength(12);
    expect(cols[0]).toEqual([40, 90]);
    expect(cols[1]).toEqual([170, 90]);
    expect(cols[11]).toEqual([1470, 90]);
  });
});

test.describe('header behaviour', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/site/index.html');
  });

  test('VAT switch toggles, says its state and is remembered (PS-GLB-10)', async ({ page }) => {
    const vat = page.getByRole('switch', { name: 'VAT Setting: INC' });
    await expect(vat).toHaveAttribute('aria-checked', 'false');
    await vat.click();
    await expect(vat).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-vat-mode', 'inc');
    await page.reload();
    await expect(page.getByRole('switch', { name: 'VAT Setting: INC' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('announcement can be dismissed and stays dismissed', async ({ page }) => {
    const bar = page.getByRole('region', { name: 'Announcement' });
    await expect(bar).toBeVisible();
    await bar.getByRole('button', { name: 'Dismiss announcement' }).click();
    await expect(bar).toBeHidden();
    await expect(page.locator('#site-header')).toBeFocused();
    await page.reload();
    await expect(page.getByRole('region', { name: 'Announcement' })).toBeHidden();
  });

  test('location names both the delivery postcode and the collection branch (PR-LOC-02)', async ({
    page,
  }) => {
    const loc = page.locator('[data-location]');
    await expect(loc).toContainText('Where do you want your items?');
    await expect(loc).toContainText('Delivery to ZY1 4AB');
    await expect(loc).toContainText('Collect from Northgate Trade Centre');
  });

  test('All Categories opens and closes with Escape', async ({ page }) => {
    const button = page.getByRole('button', { name: 'All Categories' });
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#all-categories')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#all-categories')).toBeHidden();
  });

  test('basket opens the basket preview (PR-CHK-01)', async ({ page }) => {
    await page.getByRole('button', { name: /^Basket, 0 items/ }).click();
    await expect(page.getByRole('dialog', { name: 'Your basket' })).toBeVisible();
  });
});

test('banner title highlight hugs one-line titles and fills the width once they wrap', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.goto('/site/index.html');
  await page.evaluate(() => document.fonts.ready);
  const titles = await page.locator('[data-banner] h2').evaluateAll((els) =>
    els.map((h) => {
      const range = document.createRange();
      range.selectNodeContents(h);
      const rects = Array.from(range.getClientRects());
      const s = getComputedStyle(h);
      return {
        lines: new Set(rects.map((r) => Math.round(r.top))).size,
        box: h.getBoundingClientRect().width,
        text:
          Math.max(...rects.map((r) => r.width)) +
          parseFloat(s.paddingLeft) +
          parseFloat(s.paddingRight),
        max: parseFloat(s.maxWidth),
      };
    }),
  );
  // Line breaks depend on the fallback font (Gibson isn't loaded), so check
  // the rule per title; the narrow banners always wrap.
  expect(titles.some((t) => t.lines > 1)).toBe(true);
  for (const t of titles) {
    if (t.lines === 1) expect(Math.abs(t.box - t.text)).toBeLessThan(1);
    else expect(Math.abs(t.box - t.max)).toBeLessThan(1);
  }
});

test('banner CTAs use the library Button sizes and styles', async ({ page }) => {
  await page.setViewportSize({ width: 1520, height: 1000 });
  await page.goto('/site/index.html');
  const ctas = await page
    .locator('[data-banner] a.btn')
    .evaluateAll((els) =>
      els.map((a) => [
        a.className.match(/btn-(primary|secondary)/)![1],
        Math.round(a.getBoundingClientRect().height),
      ]),
    );
  // Figma 11790:97: XL Secondary ×2, M Primary, M Secondary, XL Secondary.
  expect(ctas).toEqual([
    ['secondary', 48],
    ['secondary', 48],
    ['primary', 40],
    ['secondary', 40],
    ['secondary', 48],
  ]);
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toHaveCSS(
    'height',
    '36px',
  );
});

test('no temporary Figma asset URLs in the build', () => {
  const dist = join(process.cwd(), 'prototype/dist');
  const files = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) =>
    /\.(html|css|js)$/.test(f),
  );
  for (const f of files) {
    expect(readFileSync(join(dist, f), 'utf8'), f).not.toContain('figma.com/api/mcp/asset');
  }
});
