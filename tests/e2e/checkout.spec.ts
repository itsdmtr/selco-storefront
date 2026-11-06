// Checkout and order confirmation drafts: the basket's lines and delivery
// option carry over, required fields are checked, and placing the order
// lands on the confirmation with one reference.
import { expect, test } from '@playwright/test';

test.describe('checkout journey (design draft)', () => {
  test('the basket hands over its delivery option', async ({ page }) => {
    await page.goto('/design/basket.html');
    await page.locator('[data-option="timed"]').check();
    await page.locator('[data-summary]').getByRole('link', { name: 'Go to checkout' }).click();
    await expect(page).toHaveURL(/\/design\/checkout\.html$/);
    const summary = page.locator('[data-summary]');
    await expect(summary).toContainText('Delivery charge£25.00');
    await expect(summary).toContainText('5 items');
  });

  test('placing an order without details explains what to fix', async ({ page }) => {
    await page.goto('/design/checkout.html');
    const form = page.locator('#checkout-form');
    await form
      .getByRole('button', { name: /^Place order/ })
      .filter({ visible: true })
      .click();
    await expect(form.getByRole('alert')).toContainText('There are 3 problems');
    await expect(page.locator('#name')).toBeFocused();
    await expect(page.locator('#email')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#email-error')).toHaveText('Enter email address');
    await expect(page).toHaveURL(/\/design\/checkout\.html$/);
  });

  test('a complete order lands on the confirmation', async ({ page }) => {
    await page.goto('/design/checkout.html');
    const total = await page.locator('[data-summary] [data-total]').textContent();
    await page.getByLabel('Full name').fill('Sam Sample');
    await page.getByLabel('Mobile number').fill('07700 900000');
    await page.getByLabel('Email address').fill('sam@example.com');
    await page.getByRole('radio', { name: /^Trade account/ }).check();
    await page
      .locator('#checkout-form')
      .getByRole('button', { name: /^Place order/ })
      .filter({ visible: true })
      .click();
    await expect(page).toHaveURL(/\/design\/confirmation\.html$/);
    await expect(page.locator('[data-reference]')).toHaveText(/^TST-ORD-\d{6}$/);
    await expect(page.getByText('sam@example.com')).toBeVisible();
    await expect(page.getByText('Paid on trade account')).toBeVisible();
    await expect(page.locator('[data-total]')).toHaveText(total ?? '');
  });
});
