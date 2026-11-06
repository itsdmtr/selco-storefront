// Real prototype: homepage from Figma (header/banners 11790:97, full page 11698:12356).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { choosePostcode, closeMenu, location, postcodeField, vatSwitch } from './header';

// The postcode modal opens on the first visit and makes the page behind it
// inert. Other tests start as a returning visitor who skipped it.
test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.titlePath.some((t) => t.startsWith('postcode modal'))) return;
  await page.addInitScript(() => {
    if (!localStorage.getItem('selco-location')) localStorage.setItem('selco-location', 'skipped');
  });
});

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

  for (const width of [1200, 1280, 1600, 2560]) {
    test(`banners keep their ratios and scale padding at ${width}px`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/site/index.html');
      // Side margin: 24 px at 1200 px, growing to 40 px at 1280 px (as walmart.com).
      const margin = Math.min(40, Math.max(24, width * 0.2 - 216));
      const content = Math.min(width, 1600) - 2 * margin; // 1600 max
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
      expect(wide.left).toBeCloseTo(offset + margin, 0);
      expect(wide.w).toBeCloseTo(620 * scale, 0);
      for (const b of banners) {
        // Long and small banners may grow taller with a wider fallback font
        // (e.g. DejaVu on Linux CI) rather than cut off their button.
        if (b.kind === 'long' || b.kind === 'small')
          expect(b.w / b.h).toBeLessThanOrEqual(RATIOS[b.kind]! + 0.005);
        else expect(b.w / b.h).toBeCloseTo(RATIOS[b.kind]!, 2);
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
    // So are the trade card promo and the footer (design decision, 05/11/2026).
    expect(await box('[data-trade-card]')).toEqual([0, 2560]);
    expect(await box('[data-trade-card] > div')).toEqual([0, 2560]);
    expect(await box('[data-site-footer]')).toEqual([0, 2560]);
    // Footer keeps the Figma split 504 : 1096.
    expect(await box('[data-site-footer] > div:first-child')).toEqual([
      0,
      Math.round((2560 * 504) / 1600),
    ]);
    // Everything else centres at 1600 px.
    for (const sel of [
      '[aria-label="Announcement"] > div',
      'nav[aria-label="Categories"] > div.container-site',
      'section[aria-label="Ways to shop"] > ul',
      'section[aria-label="Featured ranges"]',
      'main > .container-site',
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

test.describe('homepage sections below the banners (Figma 11698:12356)', () => {
  test('section positions and sizes at 1600 px', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto('/site/index.html');
    const box = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((e) => {
          const r = e.getBoundingClientRect();
          return [
            Math.round(r.top + window.scrollY),
            Math.round(r.left),
            Math.round(r.width),
            Math.round(r.height),
          ];
        });
    // [top, left, width, height] from the Figma frame. Each section follows a
    // 1 px rule with 40 px above and below it.
    expect(await box('[data-home-section="real-deals"] [data-product-item]')).toEqual([
      1135, 40, 272, 634,
    ]);
    expect(await box('[data-offer]')).toEqual([1914, 40, 440, 618]);
    expect(await box('[data-home-section="categories"] img')).toEqual([2613, 65, 80, 80]);
    expect(await box('[data-home-section="patio"] [data-promo]')).toEqual([2830, 976, 584, 698]);
    expect(await box('[data-home-section="trending"] [data-promo]')).toEqual([3609, 40, 584, 698]);
    expect(await box('[data-home-section="services"] li')).toEqual([4388, 40, 362, 341]);
    // The trade card's height follows its copy, which wraps differently with
    // the font in use (Inter stands in for Gibson): 432 px
    // with the design's fonts, never less. The footer starts right below it.
    const trade = await box('[data-trade-card]');
    expect(trade.slice(0, 3)).toEqual([4809, 0, 1600]);
    expect(trade[3]).toBeGreaterThanOrEqual(432);
    const footer = await box('[data-site-footer]');
    expect(footer.slice(0, 3)).toEqual([trade[0] + trade[3], 0, 1600]);
    expect(await box('[data-site-footer] > div:first-child')).toEqual([
      footer[0],
      0,
      504,
      footer[3],
    ]);
  });

  // Like walmart.com at 1200 px: the desktop layout holds down to a 1200 px
  // window with 24 px margins; from 1280 px the design's 40 px margins.
  for (const [width, content] of [
    [1200, 1152],
    [1280, 1200],
  ] as const) {
    test(`the desktop layout holds in a ${width} px window`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/site/index.html');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const rows = await page.evaluate(() => {
        const tops = (sel: string) =>
          new Set(
            [...document.querySelectorAll(sel)].map((e) =>
              Math.round(e.getBoundingClientRect().top),
            ),
          ).size;
        const mid = (sel: string) => {
          const r = document.querySelector(sel)!.getBoundingClientRect();
          return Math.round(r.top + r.height / 2);
        };
        return {
          deals: tops('[data-home-section="real-deals"] [data-product-item]'),
          patio: tops('[data-home-section="patio"] [data-product-item]'),
          categories: tops('[data-home-section="categories"] li'),
          services: tops('[data-home-section="services"] li'),
          // Logo and search share one header row.
          headerRow:
            Math.abs(
              mid('header a.shrink-0[href="/site/index.html"]') - mid('header form[role="search"]'),
            ) < 4,
          width: document.querySelector('main > .container-site > div')!.getBoundingClientRect()
            .width,
        };
      });
      // Same single rows as the 1600 px design.
      expect(rows).toEqual({
        deals: 1,
        patio: 1,
        categories: 1,
        services: 1,
        headerRow: true,
        width: content,
      });
    });
  }

  test('Real Deals products lead with a red price; others stay blue (Figma 11842:9021)', async ({
    page,
  }) => {
    await page.goto('/site/index.html');
    const lead = (name: RegExp) =>
      page
        .getByRole('article', { name })
        .locator('[data-price-status] .text-xl')
        .filter({ visible: true });
    await expect(lead(/Rugby Fastset Cement/)).toHaveCSS('color', 'rgb(220, 38, 38)');
    await expect(lead(/Dulux Trade Vinyl Matt/)).toHaveCSS('color', 'rgb(0, 68, 149)');
  });

  test('product items: two separate actions; an unavailable method is disabled and says why (PR-NAV-02, PR-LOC-14)', async ({
    page,
  }) => {
    await page.goto('/site/index.html');
    const paint = page.getByRole('article', { name: /Dulux Trade Vinyl Matt/ });
    await expect(paint.getByRole('button', { name: /^Deliver/ })).toBeEnabled();
    const collect = paint.getByRole('button', { name: /^Collect/ });
    await expect(collect).toBeDisabled();
    await expect(collect).toHaveAccessibleDescription('Not available for collection');
    await expect(paint.getByRole('img', { name: 'Rated 3.5 out of 5' })).toBeVisible();
    // inc. VAT is calculated from ex. VAT (20%).
    await expect(paint).toContainText('£48.44');
    await expect(paint).toContainText('£58.13 inc. VAT');
    // Quantity stepper.
    const qty = paint.getByRole('textbox', { name: /Quantity/ });
    await paint.getByRole('button', { name: 'Increase quantity' }).click();
    await expect(qty).toHaveValue('2');
  });

  test('New Offers scroll with previous and next', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto('/site/index.html');
    const prev = page.getByRole('button', { name: 'Previous offers' });
    const next = page.getByRole('button', { name: 'Next offers' });
    const track = page.locator('#offers-track');
    await expect(prev).toBeDisabled();
    await next.click();
    await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(400);
    await expect(prev).toBeEnabled();
    // Let the smooth scroll settle first (a click mid-scroll stops short in WebKit).
    await expect
      .poll(() =>
        track.evaluate(
          (t) =>
            new Promise((resolve) => {
              const a = t.scrollLeft;
              setTimeout(() => resolve(t.scrollLeft === a), 150);
            }),
        ),
      )
      .toBe(true);
    await next.click();
    await expect(next).toBeDisabled();
  });

  test('footer links and social profiles have names', async ({ page }) => {
    await page.goto('/site/index.html');
    const nav = page.getByRole('navigation', { name: 'Footer' });
    for (const h of ['Help', 'Services', 'About'])
      await expect(nav.getByRole('heading', { name: h })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Get a Trade Card' })).toBeVisible();
    for (const s of ['YouTube', 'Facebook', 'X (Twitter)', 'LinkedIn'])
      await expect(page.getByRole('link', { name: `Selco on ${s}` })).toBeVisible();
  });
});

test.describe('postcode modal (Figma 11811:7548)', () => {
  test('opens on the first visit, with the header "Not specified"', async ({ page }) => {
    await page.goto('/site/index.html');
    const modal = page.getByRole('dialog', { name: 'Enter your postcode' });
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAccessibleDescription(
      'See accurate prices and stock availability for your area.',
    );
    await expect(postcodeField(page)).toBeFocused();
    await expect(location(page)).toContainText('Not specified');
  });

  test('matches the design at 1600 px', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/site/index.html');
    const box = await page
      .locator('#postcode-modal')
      .evaluate((e) => [Math.round(e.getBoundingClientRect().width)]);
    expect(box).toEqual([592]);
    for (const name of ['Continue without postcode', 'Confirm'])
      await expect(page.getByRole('button', { name })).toHaveCSS('height', '48px');
  });

  test('any text suggests GU1 1LA; choosing and confirming sets delivery and collection', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'suggestion list from 640 px; phones search full screen (phone.spec)');
    await page.goto('/site/index.html');
    const input = page.getByRole('combobox', { name: 'Postcode' });
    await input.fill('sw1');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    const option = page.getByRole('option', { name: /GU1 1LA/ });
    await expect(option).toBeVisible();
    await input.press('ArrowDown');
    await expect(option).toHaveAttribute('aria-selected', 'true');
    await expect(input).toHaveAttribute('aria-activedescendant', 'postcode-option-0');
    await input.press('Enter');
    await expect(input).toHaveValue('GU1 1LA');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByRole('dialog', { name: 'Enter your postcode' })).toBeHidden();
    await expect(location(page)).toContainText('Delivery to GU1 1LA');
    await expect(location(page)).toContainText('Collect from Selco Guildford');
    // Remembered: no modal on the next visit.
    await page.reload();
    await expect(page.getByRole('dialog', { name: 'Enter your postcode' })).toBeHidden();
    await expect(location(page)).toContainText('Delivery to GU1 1LA');
  });

  test('clicking the suggestion chooses it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'suggestion list from 640 px; phones search full screen (phone.spec)');
    await page.goto('/site/index.html');
    await page.getByRole('combobox', { name: 'Postcode' }).fill('g');
    await page.getByRole('option', { name: /GU1 1LA/ }).click();
    await expect(page.getByRole('combobox', { name: 'Postcode' })).toHaveValue('GU1 1LA');
  });

  test('Confirm without a chosen postcode explains what to do', async ({ page, isMobile }) => {
    test.skip(isMobile, 'combobox from 640 px; the phone message is checked in phone.spec');
    await page.goto('/site/index.html');
    await page.getByRole('button', { name: 'Confirm' }).click();
    const input = page.getByRole('combobox', { name: 'Postcode' });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription(
      'Enter your postcode, or continue without one.',
    );
    await input.fill('abc');
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(input).toHaveAccessibleDescription('Choose your postcode from the list.');
    await expect(page.getByRole('dialog', { name: 'Enter your postcode' })).toBeVisible();
  });

  test('Escape closes the list first, then skips', async ({ page, isMobile }) => {
    test.skip(isMobile, 'suggestion list from 640 px');
    await page.goto('/site/index.html');
    const input = page.getByRole('combobox', { name: 'Postcode' });
    await input.fill('a');
    await input.press('Escape');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('dialog', { name: 'Enter your postcode' })).toBeVisible();
    await input.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Enter your postcode' })).toBeHidden();
  });

  test('a normal refresh keeps choices; a hard refresh starts the prototype fresh', async ({
    page,
  }) => {
    await page.goto('/site/index.html');
    const modal = page.getByRole('dialog', { name: 'Enter your postcode' });
    await choosePostcode(page);
    await page.getByRole('button', { name: 'Confirm' }).click();
    await (await vatSwitch(page)).click();
    await closeMenu(page);
    await page
      .getByRole('region', { name: 'Announcement' })
      .getByRole('button', { name: 'Dismiss announcement' })
      .click();

    // Normal refresh: everything kept.
    await page.reload();
    await expect(modal).toBeHidden();
    await expect(location(page)).toContainText('Delivery to GU1 1LA');
    await expect(await vatSwitch(page)).toHaveAttribute('aria-checked', 'true');
    await closeMenu(page);
    await expect(page.getByRole('region', { name: 'Announcement' })).toBeHidden();

    // Hard refresh (Cmd+Shift+R / Ctrl+Shift+R) requests the page with no-cache.
    await page.setExtraHTTPHeaders({ 'Cache-Control': 'no-cache', Pragma: 'no-cache' });
    await page.reload();
    await expect(modal).toBeVisible();
    await page.getByRole('button', { name: 'Continue without postcode' }).click();
    await expect(location(page)).toContainText('Not specified');
    await expect(await vatSwitch(page)).toHaveAttribute('aria-checked', 'false');
    await closeMenu(page);
    await expect(page.getByRole('region', { name: 'Announcement' })).toBeVisible();

    // The reset happens once: later visits keep new choices. (A new tab,
    // because WebKit keeps the extra headers once set.)
    const next = await page.context().newPage();
    await next.goto('/site/index.html');
    await expect(next.getByRole('dialog', { name: 'Enter your postcode' })).toBeHidden();
    await expect(await vatSwitch(next)).toHaveAttribute('aria-checked', 'false');
  });

  test('continue without postcode: stays "Not specified", not asked again, reopens from the header', async ({
    page,
  }) => {
    await page.goto('/site/index.html');
    await page.getByRole('button', { name: 'Continue without postcode' }).click();
    const modal = page.getByRole('dialog', { name: 'Enter your postcode' });
    await expect(modal).toBeHidden();
    await expect(location(page)).toContainText('Not specified');
    await page.reload();
    await expect(modal).toBeHidden();
    await location(page).click();
    await expect(modal).toBeVisible();
    await expect(postcodeField(page)).toBeFocused();
  });
});

test.describe('header behaviour', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/site/index.html');
  });

  test('VAT switch toggles, says its state and is remembered (PS-GLB-10)', async ({ page }) => {
    const vat = await vatSwitch(page);
    await expect(vat).toHaveAttribute('aria-checked', 'false');
    await vat.click();
    await expect(vat).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-vat-mode', 'inc');
    await page.reload();
    await expect(await vatSwitch(page)).toHaveAttribute('aria-checked', 'true');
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

  test('location says "Not specified" until a postcode is chosen, and opens the modal (PR-LOC-02)', async ({
    page,
  }) => {
    await expect(location(page)).toContainText('Where do you want your items?');
    await expect(location(page)).toContainText('Not specified');
    await location(page).click();
    await expect(page.getByRole('dialog', { name: 'Enter your postcode' })).toBeVisible();
  });

  test('All Categories opens and closes with Escape', async ({ page, isMobile }) => {
    test.skip(isMobile, 'phones open the menu at All Categories instead (phone header tests)');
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

test('banners: white titles over a navy gradient, no highlight box (Figma 11811:7502)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/site/index.html');
  const titles = await page.locator('[data-banner] h2').evaluateAll((els) =>
    els.map((h) => {
      const s = getComputedStyle(h);
      return [s.color, s.backgroundColor];
    }),
  );
  expect(titles).toHaveLength(5);
  for (const t of titles) expect(t).toEqual(['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)']);
  const overlays = await page
    .locator('[data-banner] > [aria-hidden="true"]')
    .evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundImage));
  expect(overlays).toHaveLength(5);
  for (const o of overlays) expect(o).toContain('linear-gradient');
});

test('every banner shows its copy above the button, down to 1200 px', async ({ page }) => {
  for (const width of [1200, 1280, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/site/index.html');
    const gaps = await page.locator('[data-banner]').evaluateAll((els) =>
      els.map((b) => {
        const body = b.querySelector('[data-banner-body]')!.getBoundingClientRect();
        const btn = b.querySelector('a.btn')!.getBoundingClientRect();
        return body.height > 0 ? btn.top - body.bottom : -1;
      }),
    );
    expect(gaps).toHaveLength(5);
    for (const g of gaps) expect(g, `at ${width}px`).toBeGreaterThanOrEqual(8);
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
  // Figma 11811:7502: all Secondary (yellow) – XL on large banners, M on small.
  expect(ctas).toEqual([
    ['secondary', 48],
    ['secondary', 48],
    ['secondary', 40],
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
