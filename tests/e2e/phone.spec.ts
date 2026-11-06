// Phone layout of the real prototype (below 1024 px), after walmart.com on
// phones (ADR 0016 decision 16). Runs in the phone projects only.
import { expect, test } from '@playwright/test';
import { choosePostcode, location, postcodeField } from './header';

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout');
  await page.addInitScript(() => {
    if (!localStorage.getItem('selco-location')) localStorage.setItem('selco-location', 'skipped');
  });
  await page.goto('/site/index.html');
});

test('header as the Figma mobile design: menu, centred logo, account and basket; search and location below', async ({
  page,
}) => {
  const box = async (sel: string) =>
    (await page.locator(sel).filter({ visible: true }).first().boundingBox())!;
  const mid = (b: { y: number; height: number }) => Math.round(b.y + b.height / 2);
  const bar = await box('[data-phone-bar]');
  expect(Math.round(bar.height)).toBe(80);
  const width = page.viewportSize()!.width;
  for (const sel of [
    '[data-menu-button]',
    '[data-phone-logo]',
    'a[href="#account"]',
    '[data-basket-button]',
  ])
    expect(Math.abs(mid(await box(sel)) - mid(bar)), sel).toBeLessThan(4);
  const logo = await box('[data-phone-logo]');
  expect(Math.abs(logo.x + logo.width / 2 - width / 2)).toBeLessThan(2);
  const search = await box('[data-search-button]');
  expect(Math.round(search.height)).toBe(56);
  expect(search.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  const loc = await box('[data-location-bar]');
  expect(Math.round(loc.height)).toBe(56);
  expect(loc.y).toBeGreaterThan(search.y);
  await expect(page.locator('nav[aria-label="Categories"]')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
});

test('the header row scrolls away, slides back in on scroll up, and settles at the top', async ({
  page,
}) => {
  const bar = page.locator('[data-phone-bar]');
  const top = () => bar.evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const scroll = async (y: number) => {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(80);
  };
  for (const y of [400, 800, 1200, 1600]) await scroll(y);
  await expect(bar).not.toBeInViewport();
  await scroll(1500); // scroll up
  await expect(bar).toHaveAttribute('data-state', 'shown');
  await expect.poll(top).toBe(0);
  await scroll(1700); // down again
  await expect(bar).toHaveAttribute('data-state', 'hidden');
  await scroll(0);
  await expect(bar).toHaveAttribute('data-state', 'static');
  expect(await top()).toBeGreaterThan(0); // back in place under the announcement
});

test('menu (Figma 11831:4569): slides in from the left, ease-out; Escape slides it out', async ({
  page,
}) => {
  const menuButton = page.locator('[data-menu-button]');
  await menuButton.click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS('transition-timing-function', /cubic-bezier\(0\.22, 1, 0\.36, 1\)/);
  await expect(menu).toHaveAttribute('data-state', 'open');
  await expect.poll(() => menu.evaluate((e) => Math.round(e.getBoundingClientRect().left))).toBe(0);
  await expect(menu.getByRole('button', { name: 'Close menu' }).first()).toBeFocused();
  await expect(menu.getByRole('link', { name: 'Log In' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Get a Trade Card' }).first()).toBeVisible();
  await expect(menu.getByRole('heading', { name: 'Categories' })).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Timber & Joinery' })).toBeVisible();
  await expect(menu.getByRole('switch', { name: 'VAT Setting: INC' })).toBeAttached();
  await expect(menu.getByRole('link', { name: 'All Trade Services' })).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('data-state', 'closing');
  await expect(menu).toBeHidden();
  await expect(menuButton).toBeFocused();
});

test('menu levels (Figma 11834:5726): any category opens Building Materials; sections open their subcategories; back and close', async ({
  page,
}) => {
  const menuButton = page.locator('[data-menu-button]');
  await menuButton.click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  const left = (n: number) =>
    menu.locator(`[data-panel="${n}"]`).evaluate((e) => Math.round(e.getBoundingClientRect().left));
  // Any category (here Plumbing & Heating) opens Building Materials, pushed in from the right.
  await menu.getByRole('button', { name: 'Plumbing & Heating' }).click();
  await expect(menu).toHaveAttribute('data-level', '2');
  const level2 = menu.getByRole('region', { name: 'Building Materials' });
  await expect(level2.getByRole('heading', { name: 'Building Materials' })).toBeVisible();
  await expect(level2.getByRole('button', { name: 'Back to menu' })).toBeFocused();
  await expect.poll(() => left(2)).toBe(0);
  await expect(menu.locator('[data-panel="2"]')).toHaveCSS(
    'transition-timing-function',
    /cubic-bezier\(0\.22, 1, 0\.36, 1\)/,
  );
  // Sections with subcategories have a chevron button; the rest are links.
  await expect(level2.getByRole('button', { name: 'Bricks & Blocks' })).toBeVisible();
  await expect(level2.getByRole('link', { name: 'Cladding' })).toBeVisible();
  // Level 3: the section's subcategories (names from selcobw.com).
  await level2.getByRole('button', { name: 'Lintels' }).click();
  await expect(menu).toHaveAttribute('data-level', '3');
  const level3 = menu.getByRole('group', { name: 'Lintels' });
  await expect(level3.getByRole('heading', { name: 'Lintels' })).toBeVisible();
  await expect(level3.getByRole('link')).toHaveText([
    'All Lintels',
    'Steel Lintels',
    'Concrete Lintels',
    'Cavity Trays & Closers',
    'Padstones',
  ]);
  await expect(level3.getByRole('button', { name: 'Back to Building Materials' })).toBeFocused();
  // Back: level 2 again, focus on the section that was opened.
  await level3.getByRole('button', { name: 'Back to Building Materials' }).click();
  await expect(menu).toHaveAttribute('data-level', '2');
  await expect(level2.getByRole('button', { name: 'Lintels' })).toBeFocused();
  // Close from a deeper level; the menu opens at the top level next time.
  await level2.getByRole('button', { name: 'Close menu' }).click();
  await expect(menu).toBeHidden();
  await menuButton.click();
  await expect(menu).toHaveAttribute('data-level', '1');
  await expect(menu.getByRole('button', { name: 'Close menu' }).first()).toBeFocused();
});

test('search opens full screen with suggestions; the arrow fills the field; Cancel closes', async ({
  page,
}) => {
  await page.locator('[data-search-button]').click();
  const sheet = page.getByRole('dialog', { name: 'Search' });
  const input = sheet.getByRole('combobox', { name: /Search everything/ });
  await expect(input).toBeFocused();
  await expect(sheet.getByRole('heading', { name: 'Popular searches' })).toBeVisible();
  await input.fill('drill');
  const options = sheet.getByRole('option');
  await expect(options).toHaveCount(2);
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await options
    .first()
    .getByRole('button', { name: /^Fill in:/ })
    .click();
  await expect(input).toHaveValue(/Drill Kit/);
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', 'site-search-option-0');
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toBeHidden();
});

test('postcode modal: a bottom sheet with Confirm first (Figma 11831:3252)', async ({ page }) => {
  await expect(location(page)).toContainText('Where do you want your items?');
  await location(page).click();
  const modal = page.getByRole('dialog', { name: 'Enter your postcode' });
  await expect(modal).toBeVisible();
  const box = (await modal.boundingBox())!;
  const view = page.viewportSize()!;
  expect(Math.round(box.width)).toBe(view.width);
  expect(Math.round(box.y + box.height)).toBe(view.height);
  const confirm = (await modal.getByRole('button', { name: 'Confirm' }).boundingBox())!;
  const skip = (await modal
    .getByRole('button', { name: 'Continue without postcode' })
    .boundingBox())!;
  expect(confirm.y).toBeLessThan(skip.y);
  // Confirm with nothing chosen says what to do, on the field.
  await modal.getByRole('button', { name: 'Confirm' }).click();
  await expect(postcodeField(page)).toHaveAccessibleDescription(
    'Enter your postcode, or continue without one.',
  );
});

test('the postcode field opens a full-screen search; a result fills the sheet (Figma 11831:4358)', async ({
  page,
}) => {
  await location(page).click();
  const field = postcodeField(page);
  await field.click();
  const search = page.getByRole('dialog', { name: 'Find your postcode' });
  await expect(search).toBeVisible();
  const input = search.getByRole('combobox', { name: 'Postcode' });
  await expect(input).toBeFocused();
  await expect(search.getByRole('heading', { name: 'Search results' })).toBeVisible();
  await expect(search.getByRole('option')).toHaveCount(5);
  // Keyboard: arrows move through the results.
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', 'postcode-result-0');
  // Cancel goes back to the sheet without a choice.
  await search.getByRole('button', { name: 'Cancel' }).click();
  await expect(search).toBeHidden();
  await expect(field).toBeFocused();
  await expect(field).toContainText('e.g. GU1 1LA');
  // Choosing a result fills the sheet; Confirm sets the location.
  await choosePostcode(page);
  await expect(search).toBeHidden();
  await expect(field).toContainText('GU1 1LA');
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(location(page)).toContainText('Delivery to GU1 1LA');
  await expect(location(page)).toContainText('Collect from Selco Guildford');
});

test('banners, offers, products, categories and services scroll sideways at the design sizes', async ({
  page,
}) => {
  for (const sel of [
    'section[aria-label="Featured ranges"] .rail',
    '[data-home-section="real-deals"] .rail',
    '#offers-track',
    '[data-home-section="categories"] .rail',
    '[data-home-section="services"] .rail',
  ]) {
    const rail = page.locator(sel);
    expect(await rail.evaluate((e) => e.scrollWidth > e.clientWidth), sel).toBe(true);
  }
  const width = page.viewportSize()!.width;
  const cards = page.locator('[data-home-section="real-deals"] [data-product-item]');
  const first = (await cards.nth(0).boundingBox())!;
  const second = (await cards.nth(1).boundingBox())!;
  expect(first.x + first.width).toBeLessThan(width);
  expect(second.x).toBeLessThan(width); // peeks in
  // Figma mobile 11824:10790 sizes.
  const size = async (sel: string) => {
    const b = (await page.locator(sel).first().boundingBox())!;
    return [Math.round(b.width), Math.round(b.height)];
  };
  expect(await size('[data-banner]')).toEqual([320, 420]);
  // Every banner – small ones too – has the same title, copy and button (Figma mobile).
  const banners = await page.locator('[data-banner]').evaluateAll((els) =>
    els.map((b) => {
      const top = b.getBoundingClientRect().top;
      const h = b.querySelector('h2')!;
      const p = b.querySelector('[data-banner-body]')!;
      const btn = b.querySelector('a.btn')!.getBoundingClientRect();
      return [
        getComputedStyle(h).fontSize,
        Math.round(h.getBoundingClientRect().top - top),
        // Copy 16 px below the title, however many lines the title takes.
        Math.round(p.getBoundingClientRect().top - h.getBoundingClientRect().bottom),
        Math.round(btn.height),
      ].join(' ');
    }),
  );
  expect(new Set(banners)).toEqual(new Set(['32px 24 16 40']));
  expect(await size('[data-offer]')).toEqual([320, 420]);
  expect((await size('[data-home-section="real-deals"] [data-product-item]'))[0]).toBe(272);
  expect((await size('[data-home-section="categories"] li'))[0]).toBe(130);
  expect(await size('[data-home-section="services"] li')).toEqual([256, 365]);
  // Every card in a row is the same height, whatever the name length (as on desktop).
  for (const sec of ['real-deals', 'patio', 'trending']) {
    const heights = await page
      .locator(`[data-home-section="${sec}"] [data-product-item]`)
      .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    expect(new Set(heights).size, sec).toBe(1);
  }
  // No "View all" or offer arrows on phones.
  await expect(page.getByRole('link', { name: /^View all/ }).first()).toBeHidden();
  await expect(page.getByRole('button', { name: 'Next offers' })).toBeHidden();
});

test('footer: Trustpilot and social centred', async ({ page }) => {
  const width = page.viewportSize()!.width;
  for (const name of ['Connect with us on Social']) {
    const b = (await page.getByRole('heading', { name }).boundingBox())!;
    expect(Math.abs(b.x + b.width / 2 - width / 2)).toBeLessThan(2);
  }
  const stars = (await page.getByRole('img', { name: /out of 5 stars/ }).boundingBox())!;
  expect(Math.abs(stars.x + stars.width / 2 - width / 2)).toBeLessThan(2);
});
