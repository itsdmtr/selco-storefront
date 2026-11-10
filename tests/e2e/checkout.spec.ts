// Checkout and order confirmation drafts: the basket's lines and delivery
// option carry over, required fields are checked, and placing the order
// lands on the confirmation with one reference.
import { expect, test } from '@playwright/test';
import { seedBasket } from './basket-seed';

test.describe('checkout journey (design draft)', () => {
  test.beforeEach(async ({ page }) => {
    await seedBasket(page);
  });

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
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Thanks, Sam. Your order is placed',
    );
    await expect(
      page.getByText('We’ve emailed your confirmation to sam@example.com.'),
    ).toBeVisible();
    // The order's own items and what to do next stay on the page.
    await expect(page.locator('[data-order-line]').filter({ visible: true })).not.toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Order progress' }).first()).toBeVisible();
    await expect(page.getByText('Paid on trade account')).toBeVisible();
    await expect(page.locator('[data-total]')).toHaveText(total ?? '');
    // The basket is empty once the order is placed.
    await expect(page.locator('[data-basket-count]').filter({ visible: true })).toHaveText('0');
  });
});
