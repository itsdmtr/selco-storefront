// Phone layout of the real prototype (below 1024 px), after walmart.com on
// phones (ADR 0016 decision 16). Runs in the phone projects only.
import { expect, test } from '@playwright/test';
import { location } from './header';

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout');
  await page.addInitScript(() => {
    if (!localStorage.getItem('selco-location')) localStorage.setItem('selco-location', 'skipped');
  });
  await page.goto('/site/index.html');
});

test('one header row – menu, logo, search, basket – over the location bar; no sideways scroll', async ({
  page,
}) => {
  const mid = async (sel: string) => {
    const b = (await page.locator(sel).filter({ visible: true }).first().boundingBox())!;
    return Math.round(b.y + b.height / 2);
  };
  const row = await mid('[data-menu-button]');
  for (const sel of [
    'header a[href="/site/index.html"]',
    '[data-search-button]',
    '[data-basket-button]',
  ])
    expect(Math.abs((await mid(sel)) - row), sel).toBeLessThan(4);
  const bar = (await page.locator('[data-location-bar]').boundingBox())!;
  expect(bar.y).toBeGreaterThan(row);
  await expect(page.locator('form[role="search"]').first()).toBeHidden();
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
});

test('the header stays at the top while scrolling', async ({ page }) => {
  await page.evaluate(() => window.scrollTo(0, 2000));
  await expect
    .poll(() =>
      page.evaluate(() => document.getElementById('site-header')!.getBoundingClientRect().top),
    )
    .toBe(0);
  await expect(page.locator('[data-location-bar]')).toBeInViewport();
});

test('menu: sign in first, categories as a second level, back and close', async ({ page }) => {
  const menuButton = page.locator('[data-menu-button]');
  await menuButton.click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Log in or create account' })).toBeVisible();
  await expect(menu.getByRole('switch', { name: 'VAT Setting: INC' })).toBeVisible();
  await menu.getByRole('button', { name: 'All Categories' }).click();
  const back = menu.getByRole('button', { name: 'Back to main menu' });
  await expect(back).toBeFocused();
  await expect(menu.getByRole('link', { name: 'Timber & Joinery' })).toBeVisible();
  await back.click();
  await expect(menu.getByRole('button', { name: 'All Categories' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(menuButton).toBeFocused();
});

test('the category row scrolls sideways and its grid button opens All Categories', async ({
  page,
}) => {
  const chips = page.locator('[data-category-chips]');
  expect(await chips.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  await chips.getByRole('button', { name: 'All Categories' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Back to main menu' }),
  ).toBeFocused();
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

test('the postcode modal opens from the location bar, full width at the top of the screen', async ({
  page,
}) => {
  await expect(location(page)).toContainText('Where do you want your items?');
  await location(page).click();
  const modal = page.getByRole('dialog', { name: 'Enter your postcode' });
  await expect(modal).toBeVisible();
  const box = (await modal.boundingBox())!;
  expect(Math.round(box.y)).toBe(0);
  expect(Math.round(box.width)).toBe(page.viewportSize()!.width);
  await page.getByRole('combobox', { name: 'Postcode' }).fill('g');
  await page.getByRole('option', { name: /GU1 1LA/ }).click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(location(page)).toContainText('Delivery to GU1 1LA');
  await expect(location(page)).toContainText('Collect from Selco Guildford');
});

test('banners and product rows scroll sideways, with the next item peeking in', async ({
  page,
}) => {
  for (const sel of [
    'section[aria-label="Featured ranges"] .rail',
    '[data-home-section="real-deals"] .rail',
  ]) {
    const rail = page.locator(sel);
    expect(await rail.evaluate((e) => e.scrollWidth > e.clientWidth), sel).toBe(true);
  }
  const width = page.viewportSize()!.width;
  const cards = page.locator('[data-home-section="real-deals"] [data-product-item]');
  const second = (await cards.nth(1).boundingBox())!;
  const third = (await cards.nth(2).boundingBox())!;
  expect(second.x + second.width).toBeLessThan(width);
  expect(third.x).toBeLessThan(width); // peeks in
});
