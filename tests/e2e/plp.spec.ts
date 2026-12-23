// Product listing (Figma 11822:9577 desktop, 11844:9216 mobile). Always the
// Cement listing in the prototype; every category link lands here.
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('selco-location')) localStorage.setItem('selco-location', 'skipped');
  });
});

test('category links on the homepage land on the Cement listing', async ({ page, isMobile }) => {
  await page.goto('/site/index.html');
  const link = isMobile
    ? page.locator('[data-home-section="categories"] a').first()
    : page.locator('nav[aria-label="Categories"] a').filter({ visible: true }).first();
  await link.click();
  await expect(page).toHaveURL(/\/site\/listing\.html$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Cement' })).toBeVisible();
  await expect(page.locator('[data-product-item]')).toHaveCount(11);
});

test('desktop layout matches the design at 1600 px', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/site/listing.html');
  const box = (sel: string) =>
    page
      .locator(sel)
      .first()
      .evaluate((e) => {
        const r = e.getBoundingClientRect();
        return [Math.round(r.left), Math.round(r.width * 2) / 2];
      });
  expect(await box('[data-filters-slot]')).toEqual([40, 350]);
  const cards = page.locator('[data-product-item]');
  expect(await cards.nth(0).evaluate((e) => Math.round(e.getBoundingClientRect().left))).toBe(430);
  expect(
    await cards.nth(0).evaluate((e) => Math.round(e.getBoundingClientRect().width * 2) / 2),
  ).toBe(264.5);
  // Every card the same height, one- or two-line name (two-line card: 16 px above the quantity).
  const heights = await cards.evaluateAll((els) =>
    els.map((e) => Math.round(e.getBoundingClientRect().height)),
  );
  expect(new Set(heights)).toEqual(new Set([627]));
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', '40px');
  await expect(page.getByText('22 items')).toBeVisible();
  await expect(page.getByLabel('Sort by:')).toHaveValue('Relevance');
});

test('1200 px: filter column kept, 3 cards a row, all the same height', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'geometry checked once, in Chromium');
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/site/listing.html');
  const aside = (await page.locator('[data-filters-slot]').boundingBox())!;
  expect(aside.width).toBeGreaterThan(250);
  const cards = page.locator('[data-product-item]');
  const tops = await cards.evaluateAll((els) =>
    els.slice(0, 4).map((e) => Math.round(e.getBoundingClientRect().top)),
  );
  expect(new Set(tops.slice(0, 3)).size).toBe(1);
  expect(tops[3]).toBeGreaterThan(tops[0]);
  const heights = await cards.evaluateAll((els) =>
    els.map((e) => Math.round(e.getBoundingClientRect().height)),
  );
  expect(new Set(heights).size).toBe(1);
});

test('filters: ticks and chips stay in step; Clear all; groups open and close', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'desktop column; phones use the Sort & Filter panel (below)');
  await page.goto('/site/listing.html');
  const chips = page.getByRole('list', { name: 'Active filters' });
  await expect(chips.getByRole('button', { name: /^Remove filter/ })).toHaveCount(3);
  // Two tones: the filter name lighter than the chosen value (Figma).
  const first = chips.locator('li').first();
  await expect(first.getByText('Product Type:')).toHaveCSS('color', 'rgb(71, 85, 105)');
  await expect(first.getByText('General Purpose Cement')).toHaveCSS('color', 'rgb(51, 65, 85)');
  await chips.getByRole('button', { name: 'Remove filter: Product Type: Premium Cement' }).click();
  await expect(page.getByRole('checkbox', { name: /Premium Cement/ })).not.toBeChecked();
  const brand = page.getByRole('button', { name: 'Brand' });
  await expect(brand).toHaveAttribute('aria-expanded', 'false');
  await brand.click();
  await expect(brand).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('checkbox', { name: /Rugby/ }).check();
  await expect(chips.getByRole('button', { name: 'Remove filter: Brand: Rugby' })).toBeVisible();
  await chips.getByRole('button', { name: 'Clear all' }).click();
  await expect(chips.getByRole('button')).toHaveCount(0);
  await expect(page.getByText('No filters applied.')).toBeVisible();
  await page.getByRole('button', { name: 'Show all' }).first().click();
  await expect(page.getByRole('checkbox', { name: /Rapid Hardening Cement/ })).toBeVisible();
});

test('sorting reorders the products', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop control; phones sort in the panel (below)');
  await page.goto('/site/listing.html');
  await page.getByLabel('Sort by:').selectOption('Price: high to low');
  await expect(page.locator('[data-plp-grid] > li').first()).toHaveAttribute('data-price', '23.46');
  await page.getByLabel('Sort by:').selectOption('Relevance');
  await expect(page.locator('[data-plp-grid] > li').first()).toHaveAttribute('data-index', '0');
});

test('phones: list cards and the Sort & Filter panel (Figma 11844:9216)', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'phone layout');
  await page.goto('/site/listing.html');
  const card = page.locator('[data-product-item]').first();
  const img = (await card.locator('img').first().boundingBox())!;
  expect([Math.round(img.width), Math.round(img.height)]).toEqual([80, 80]);
  await expect(card.getByText('Customers Favourite').filter({ visible: true })).toBeVisible();
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  // Sort & Filter: the filters move into a full-screen panel, sliding in from the right.
  const opener = page.getByRole('button', { name: 'Sort & Filter' });
  await opener.click();
  const panel = page.getByRole('dialog', { name: 'Sort & Filter' });
  await expect(panel).toHaveAttribute('data-state', 'open');
  await expect(panel.getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(panel.getByRole('checkbox', { name: /General Purpose Cement/ })).toBeChecked();
  await panel.getByLabel('Sort by').selectOption('Price: low to high');
  await panel.getByRole('button', { name: 'Show 22 results' }).click();
  await expect(panel).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.locator('[data-plp-grid] > li').first()).toHaveAttribute('data-price', '5.63');
});

test('anywhere on a product card opens the product page; its controls still work', async ({
  page,
}) => {
  for (const path of ['/site/index.html', '/site/listing.html']) {
    await page.goto(path);
    const card = page.locator('[data-product-item]').first();
    // A point on the image (the stretched name link covers it, as intended).
    await card.click({ position: { x: 60, y: 60 } });
    await expect(page).toHaveURL(/\/site\/product\/[a-z0-9-]+\.html$/);
  }
  await page.goto('/site/listing.html');
  const card = page.locator('[data-product-item]').first();
  await card.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(card.getByRole('textbox', { name: /Quantity/ })).toHaveValue('2');
  await card.getByRole('button', { name: /^Deliver/ }).click();
  await expect(page).toHaveURL(/\/site\/listing\.html$/);
  // Older draft cards too (list view row).
  await page.goto('/design/listing.html');
  await page.getByRole('button', { name: 'List view' }).click();
  const row = page.locator('[data-view-list="list"] article').first();
  // The list shows after Alpine reacts to the click: measure only once it's there.
  await expect(row.locator('.font-mono')).toBeVisible();
  const sku = (await row.locator('.font-mono').boundingBox())!;
  const box = (await row.boundingBox())!;
  await row.click({ position: { x: sku.x - box.x + 4, y: sku.y - box.y + 4 } });
  await expect(page).toHaveURL(/\/wireframes\/product\.html$/);
});
