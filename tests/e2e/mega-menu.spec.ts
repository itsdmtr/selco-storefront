// All Categories – desktop mega menu: cascading columns (Walmart reference) in Selco's styles.
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop only – phones use the menu');
  await page.addInitScript(() => {
    if (!localStorage.getItem('selco-location')) localStorage.setItem('selco-location', 'skipped');
  });
});

test('a card under the category row; hover opens the next column after a short pause', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/site/index.html');
  await page.getByRole('button', { name: 'All Categories' }).click();
  const menu = page.getByRole('region', { name: 'All categories' });
  await expect(menu).toBeVisible();
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
  const nav = (await page.locator('[data-category-nav]').boundingBox())!;
  let box = (await menu.boundingBox())!;
  expect(Math.round(box.y)).toBe(Math.round(nav.y + nav.height));
  expect(Math.round(box.x)).toBe(40);
  expect(Math.round(box.width)).toBe(280); // only the categories until one is chosen
  expect(box.y + box.height).toBeLessThanOrEqual(876);

  const building = menu.getByRole('button', { name: 'Building Materials' });
  const timber = menu.getByRole('button', { name: 'Timber, MDF & Sheet Materials' });
  await building.hover();
  await expect(building).toHaveAttribute('aria-expanded', 'true');
  box = (await menu.boundingBox())!;
  expect(Math.round(box.width)).toBe(560); // two 280 px columns
  const subs = menu.getByRole('region', { name: 'Building Materials' });
  await expect(subs.getByRole('link', { name: 'Shop all' })).toBeVisible();

  // Passing quickly over another category doesn't switch.
  await timber.hover();
  await page.waitForTimeout(60);
  await building.hover();
  await page.waitForTimeout(300);
  await expect(building).toHaveAttribute('aria-expanded', 'true');
  await expect(timber).toHaveAttribute('aria-expanded', 'false');

  // A subcategory with its own list opens the third column.
  await subs.getByRole('button', { name: 'Bricks & Blocks' }).hover();
  const list = menu.getByRole('region', { name: 'Bricks & Blocks' });
  await expect(list.getByRole('link', { name: 'Concrete Blocks' })).toBeVisible();
  // One without closes it again.
  await subs.getByRole('link', { name: 'Render' }).hover();
  await expect(list).toBeHidden();

  // A click on the scrim closes the menu.
  await page.mouse.click(1420, 600);
  await expect(menu).toBeHidden();
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
});

test('keyboard: → opens a list and moves in, ← goes back, Escape returns to the button', async ({
  page,
}) => {
  await page.goto('/site/index.html');
  const button = page.getByRole('button', { name: 'All Categories' });
  await button.click();
  const menu = page.getByRole('region', { name: 'All categories' });
  await menu.getByRole('button', { name: 'Timber, MDF & Sheet Materials' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('button', { name: 'Building Materials' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const subs = menu.getByRole('region', { name: 'Building Materials' });
  await expect(subs.getByRole('link', { name: 'Shop all' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(
    menu.getByRole('region', { name: 'Bricks & Blocks' }).getByRole('link', { name: 'Shop all' }),
  ).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(subs.getByRole('button', { name: 'Bricks & Blocks' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
});
