// Product pages (Figma 1.4_PDP 11856:11233): one page per product, content
// from selcobw.com, price and stock from the product's card.
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('selco-location')) localStorage.setItem('selco-location', 'skipped');
  });
});

test('a homepage card opens its own product page', async ({ page }) => {
  await page.goto('/site/index.html');
  const card = page.locator('[data-home-section="real-deals"] [data-product-item]').nth(1);
  const name = (await card.locator('[data-card-link]').textContent())?.trim() ?? '';
  const sku = await card.getAttribute('data-sku');
  await card.locator('[data-card-link]').click();
  await expect(page).toHaveURL(/\/site\/product\/rugby-fastset-cement-25kg\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  await expect(page.getByText(`Item code: ${sku}`)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
});

test('Collect and Deliver: an option re-prices both and checks stock', async ({ page }) => {
  await page.goto('/site/product/rugby-premium-cement-25kg.html');
  const price = page.locator('[data-option-price]:visible');
  const collect = page.locator('[data-actions] [data-panel="collection"]');
  const deliver = page.locator('[data-actions] [data-panel="delivery"]');
  await expect(price).toContainText('£5.63 ex. VAT / bag');
  await expect(collect).toContainText('5 in stock');
  await page.getByRole('radio', { name: 'Pallet of 56 bags' }).check();
  await expect(price).toContainText('£315.28 ex. VAT / pallet');
  // 5 bags at the branch is less than a pallet; delivery can still supply one.
  await expect(collect).toContainText('Not enough stock');
  await expect(collect.getByRole('button', { name: 'Collect 1' })).toBeDisabled();
  await expect(deliver).toContainText('1 × £315.28 = £315.28');
  await deliver.getByRole('button', { name: 'Deliver 1' }).click();
  await expect(deliver.getByRole('status')).toContainText('Added 1 for delivery');
});

test('Collect "Change" opens the branch pop-up; a new branch updates Collect and the header', async ({
  page,
}) => {
  await page.goto('/site/product/rugby-premium-cement-25kg.html');
  const collect = page.locator('[data-actions] [data-panel="collection"]');
  await collect.getByRole('button', { name: 'Change collection branch' }).click();
  const modal = page.getByRole('dialog', { name: 'Choose your collection branch' });
  await expect(modal).toBeVisible();
  await expect(modal.getByLabel('Postcode or town')).toHaveValue('GU1 1LA');
  await expect(modal.getByRole('radio', { name: /Selco Guildford/ })).toBeChecked();
  await expect(modal.getByRole('radio')).toHaveCount(6);
  // Only branches with stock hides Camberley (out of stock).
  await modal.getByLabel('Only branches with stock').check();
  await expect(modal.getByRole('radio', { name: /Selco Camberley/ })).toBeHidden();
  await modal.getByLabel('Only branches with stock').uncheck();
  await modal.getByText('Selco Camberley').click();
  await modal.getByRole('button', { name: 'Collect from this branch' }).click();
  await expect(modal).toBeHidden();
  await expect(collect).toContainText('From Selco Camberley');
  await expect(collect).toContainText('Out of stock');
  await expect(collect.getByRole('button', { name: 'Collect 1' })).toBeDisabled();
  // Another branch with stock: Collect works again.
  await page.getByRole('link', { name: 'Check stock at other branches' }).click();
  await modal.getByText('Selco Chessington').click();
  await modal.getByRole('button', { name: 'Collect from this branch' }).click();
  await expect(collect).toContainText('120 in stock');
  await expect(collect.getByRole('button', { name: 'Collect 1' })).toBeEnabled();
  await page.reload();
  await expect(collect).toContainText('From Selco Chessington');
  await expect(collect).toContainText('120 in stock');
});
