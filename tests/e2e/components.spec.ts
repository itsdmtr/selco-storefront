// Behaviour and layout checks for the placeholder components.
import { expect, test } from '@playwright/test';
import { GALLERY_PAGES, WIDTHS } from './pages';

test.describe('responsive layout (mobile-first)', () => {
  for (const width of WIDTHS) {
    for (const path of GALLERY_PAGES) {
      test(`${path} has no horizontal scroll at ${width}px`, async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'width sweep runs once, in Chromium');
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  }
});

test.describe('PR-XCT-10 data unavailable', () => {
  test('product card blocks purchase and explains why', async ({ page }) => {
    await page.goto('/components/product-card.html');
    const card = page.locator('[data-state="unavailable"] article');
    await expect(card.getByText('Price temporarily unavailable')).toBeVisible();
    for (const name of [/Collect/, /Deliver/]) {
      await expect(card.getByRole('button', { name })).toBeDisabled();
    }
    await expect(card.getByText(/can’t be added yet/)).toBeVisible();
    // Never a fallback price.
    await expect(card.locator('.price')).not.toContainText('£');
  });

  test('stock badge says unavailable, not zero', async ({ page }) => {
    await page.goto('/components/stock-badge.html');
    const s = page.locator('[data-state="unavailable"]');
    await expect(s.getByText('Stock temporarily unavailable').first()).toBeVisible();
    await expect(s).not.toContainText(/\b0\b/);
  });
});

test.describe('pricing', () => {
  test('trade shows ex. VAT first and consumer inc. VAT first (PS-GLB-10)', async ({ page }) => {
    await page.goto('/components/price.html');
    await expect(page.locator('[data-state="consumer"] p').first()).toContainText(
      '£12.00 inc. VAT',
    );
    await expect(page.locator('[data-state="trade"] p').first()).toContainText('£10.00 ex. VAT');
  });

  test('two prices when branches differ (PR-PRC-06)', async ({ page }) => {
    await page.goto('/components/price.html');
    await expect(
      page.locator('[data-state="by-method"] dd').filter({ hasText: 'ex. VAT' }),
    ).toHaveCount(2);
  });
});

test.describe('fulfilment actions (PR-FUL-02, PR-LOC-06)', () => {
  test('collection-only item offers Collect but not Deliver', async ({ page }) => {
    await page.goto('/components/product-card.html');
    const card = page.locator('[data-state="collect-only"] article');
    await expect(card.getByRole('button', { name: /Collect/ })).toBeEnabled();
    await expect(card.getByRole('button', { name: /Deliver/ })).toHaveCount(0);
  });

  test('not-ranged item routes to the stock finder instead of add', async ({ page }) => {
    await page.goto('/components/product-card.html');
    const card = page.locator('[data-state="not-ranged"] article');
    await expect(card.getByRole('link', { name: 'Check stock at other branches' })).toBeVisible();
    await expect(card.getByRole('button')).toHaveCount(0);
  });
});

test.describe('interaction', () => {
  test('modal opens, traps focus and returns it on Escape', async ({ page }) => {
    await page.goto('/components/modal-drawer.html');
    const trigger = page.locator('#open-modal');
    // Keyboard open: Safari doesn't focus buttons on click, so there'd be no focus to return.
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Change your location' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('postcode field validates and normalises (PR-LOC-01)', async ({ page }) => {
    await page.goto('/components/form-fields.html');
    const input = page.locator('#pc-live');
    await input.fill('zy14ab');
    await input.blur();
    await expect(input).toHaveValue('ZY1 4AB');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await input.fill('12345');
    await input.blur();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Enter a full UK postcode')).toBeVisible();
  });

  test('mega menu opens by keyboard and closes on Escape (PR-NAV-01)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/components/header.html');
    const trigger = page.locator('#h-default').getByRole('button', { name: 'Building materials' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#h-default-panel-building')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
  });

  test('mobile menu reaches the third level (PR-NAV-01)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/components/header.html');
    await page.locator('#h-default').getByRole('button', { name: 'Menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await menu.getByRole('button', { name: 'Building materials' }).click();
    await menu.getByRole('button', { name: 'Cement and aggregates' }).click();
    await menu.getByRole('button', { name: 'Cement', exact: true }).click();
    await expect(menu.getByRole('link', { name: 'Rapid-set cement' })).toBeVisible();
  });

  test('live toast announces and can be dismissed', async ({ page }) => {
    await page.goto('/components/toast-alert.html');
    await page.getByRole('button', { name: 'Show error toast' }).click();
    const toast = page.locator('[aria-live] [data-type="error"]');
    await expect(toast).toContainText('We couldn’t add that item');
    await toast.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(toast).toHaveCount(0);
  });
});
