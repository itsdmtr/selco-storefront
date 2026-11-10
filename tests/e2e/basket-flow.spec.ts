// The real basket: starts empty; cards and product pages add to it, the
// "Added to basket" panel confirms and suggests, the header count follows,
// and the mini basket and basket page show the same lines.
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('selco-location')) localStorage.setItem('selco-location', 'skipped');
  });
});

const badge = (page) => page.locator('[data-basket-count]').filter({ visible: true });

test('add from a card, then a suggestion; the mini basket and basket page agree', async ({
  page,
}) => {
  await page.goto('/site/index.html');
  await expect(badge(page)).toHaveText('0');
  const card = page.locator('[data-home-section="real-deals"] [data-product-item]').first();
  const name = (await card.locator('[data-card-link]').textContent())?.trim() ?? '';
  await card.getByRole('button', { name: /^Deliver/ }).click();

  const panel = page.getByRole('dialog', { name: 'Added to basket for delivery' });
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-added-line]')).toContainText(name);
  await expect(panel.locator('[data-added-line]')).toContainText('Qty 1');
  await expect(badge(page)).toHaveText('1');
  // Also bought with this product: a row of cards, each with its own Add.
  const recs = panel.locator('[data-added-recs] li');
  await expect(recs).toHaveCount(6);
  const recName = (await recs.first().locator('a').nth(1).textContent())?.trim() ?? '';
  await recs.first().getByRole('button').click();
  await expect(panel.locator('[data-added-line]')).toContainText(recName);
  await expect(badge(page)).toHaveText('2');
  await expect(panel).toContainText('Your basket (2 items)');
  await panel.getByRole('button', { name: 'Continue shopping' }).click();
  await expect(panel).toBeHidden();

  // The header's basket opens the mini basket with both lines. (Phones: the
  // header bar slides away while scrolling down – back to the top first.)
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('[data-basket-button]').filter({ visible: true }).click();
  const mini = page.getByRole('dialog', { name: /^Your basket/ });
  await expect(mini).toBeVisible();
  await expect(mini.locator('[data-mini-line]')).toHaveCount(2);
  await mini.getByRole('button', { name: `Increase quantity of ${name}` }).click();
  await expect(badge(page)).toHaveText('3');
  await mini.getByRole('link', { name: 'View basket' }).click();
  await expect(page).toHaveURL(/\/design\/basket\.html$/);
  await expect(page.locator('[data-group="delivery"] [data-line-id]')).toHaveCount(2);
  await expect(page.locator('[data-group="delivery"]')).toContainText(name);
  await expect(badge(page)).toHaveText('3');
});

test('the product page adds for collection, at the chosen option', async ({ page }) => {
  await page.goto('/site/product/rugby-premium-cement-25kg.html');
  await page
    .locator('[data-actions] [data-panel="collection"]')
    .getByRole('button', { name: 'Collect 1' })
    .click();
  const panel = page.getByRole('dialog', { name: 'Added to basket for collection' });
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-added-line]')).toContainText('Rugby Premium Cement 25kg');
  await expect(panel.locator('[data-added-line]')).toContainText('/ bag');
  await expect(badge(page)).toHaveText('1');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  // A new page keeps the basket.
  await page.goto('/site/listing.html');
  await expect(badge(page)).toHaveText('1');
});
