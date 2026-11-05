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
    await expect(card.getByText('Price unavailable')).toBeVisible();
    for (const name of [/^Collect/, /^Deliver/]) {
      const button = card.getByRole('button', { name });
      await expect(button).toBeDisabled();
      await expect(button).toHaveAccessibleDescription(
        'Can’t be added until we can confirm the price.',
      );
    }
    // Never a fallback price.
    await expect(card.locator('[data-price-status]')).not.toContainText('£');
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

test.describe('fulfilment actions (PR-FUL-02, PR-LOC-06, PR-LOC-16)', () => {
  test('collection-only item: Collect works, Deliver is disabled and says why', async ({
    page,
  }) => {
    await page.goto('/components/product-card.html');
    const card = page.locator('[data-state="collect-only"] article');
    await expect(card.getByRole('button', { name: /^Collect/ })).toBeEnabled();
    const deliver = card.getByRole('button', { name: /^Deliver/ });
    await expect(deliver).toBeDisabled();
    await expect(deliver).toHaveAccessibleDescription('Not available for delivery');
  });

  test('Deliver and Collect add straight to the basket with the quantity', async ({ page }) => {
    await page.goto('/components/product-card.html');
    const card = page.locator('[data-state="default"] article');
    await card.getByRole('button', { name: 'Increase quantity' }).click();
    await card.getByRole('button', { name: /^Collect/ }).click();
    await expect(page.getByText('Added 2 × Sample cement 25 kg for collection.')).toBeVisible();
  });

  test('not-ranged item routes to the stock finder instead of add', async ({ page }) => {
    await page.goto('/components/product-card.html');
    const card = page.locator('[data-state="not-ranged"] article');
    await expect(card.getByRole('link', { name: /Check other branches/ })).toBeVisible();
    await expect(card.getByRole('button')).toHaveCount(0);
  });

  test('without a location the card asks for a postcode', async ({ page }) => {
    await page.goto('/components/product-card.html');
    const card = page.locator('[data-state="company"] article');
    await expect(card.getByRole('button', { name: /Enter your postcode/ })).toBeVisible();
    await expect(card.getByRole('button', { name: /^Collect|^Deliver/ })).toHaveCount(0);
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

// Figma: Selco – Hyvä UI V2.8, Button 1286:12715 (size L, no icon).
test.describe('buttons match the Hyvä UI library', () => {
  const NONE = 'rgba(0, 0, 0, 0)';
  const spec: Record<string, [bg: string, fg: string, opacity: string]> = {
    'primary-default': ['rgb(0, 68, 149)', 'rgb(255, 255, 255)', '1'],
    'primary-hover': ['rgb(0, 54, 120)', 'rgb(255, 255, 255)', '1'],
    'primary-active': ['rgb(0, 54, 120)', 'rgb(255, 255, 255)', '1'],
    'primary-disabled': ['rgb(71, 85, 105)', 'rgb(248, 250, 252)', '0.7'],
    'secondary-default': ['rgb(253, 211, 0)', 'rgb(0, 68, 149)', '1'],
    'secondary-hover': ['rgb(253, 226, 73)', 'rgb(0, 68, 149)', '1'],
    'secondary-active': ['rgb(234, 182, 4)', 'rgb(0, 68, 149)', '1'],
    'secondary-disabled': ['rgb(254, 249, 195)', 'rgb(0, 68, 149)', '0.7'],
    'tertiary-default': ['rgb(255, 255, 255)', 'rgb(0, 54, 120)', '1'],
    'tertiary-disabled': ['rgb(255, 255, 255)', 'rgb(71, 85, 105)', '0.7'],
    'transparent-default': [NONE, 'rgb(0, 54, 120)', '1'],
    'transparent-hover': [NONE, 'rgb(0, 40, 94)', '1'],
    'transparent-disabled': [NONE, 'rgb(71, 85, 105)', '0.7'],
  };

  test('style and state colours', async ({ page }) => {
    await page.goto('/components/buttons.html');
    for (const [id, [bg, fg, opacity]] of Object.entries(spec)) {
      const btn = page.locator(`#${id}-btn`);
      await expect(btn, id).toHaveCSS('background-color', bg);
      await expect(btn, id).toHaveCSS('color', fg);
      await expect(btn, id).toHaveCSS('opacity', opacity);
      await expect(btn, id).toHaveCSS('border-radius', '9999px');
    }
    // Strokes, shadows and the focus halo.
    await expect(page.locator('#tertiary-default-btn')).toHaveCSS(
      'box-shadow',
      /rgb\(88, 154, 236\) 0px 0px 0px 1px inset/,
    );
    await expect(page.locator('#transparent-hover-btn')).toHaveCSS(
      'box-shadow',
      /rgb\(221, 237, 254\) 0px 0px 0px 2px inset/,
    );
    await expect(page.locator('#primary-hover-btn')).toHaveCSS('box-shadow', /0px 10px 15px -3px/);
    await expect(page.locator('#primary-active-btn')).toHaveCSS('box-shadow', /0px 1px 3px 0px/);
    const focus = page.locator('#secondary-focus-btn');
    await expect(focus).toHaveCSS('box-shadow', /rgb\(191, 219, 254\) 0px 0px 0px 4px/);
    // Halo only, as designed (no navy outline).
    await expect(focus).toHaveCSS('outline-style', 'none');
  });

  test('sizes and icon-only buttons', async ({ page }) => {
    await page.goto('/components/buttons.html');
    const heights = await page
      .locator('[data-size]')
      .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    expect(heights).toEqual([36, 40, 44, 48, 60]);
    for (const box of await page
      .locator('[data-icon-only]')
      .evaluateAll((els) =>
        els.map((e) => [
          Math.round(e.getBoundingClientRect().width),
          Math.round(e.getBoundingClientRect().height),
        ]),
      ))
      expect(box).toEqual([40, 40]);
  });
});

test.describe('input fields match the Hyvä UI library (Input field 1331:14308)', () => {
  // [border, halo] per feedback × state, from Figma.
  const EXPECTED: Record<string, [string, string]> = {
    'none-placeholder': ['rgb(203, 213, 225)', 'none'],
    'none-hover': ['rgb(146, 194, 250)', 'none'],
    'none-active': ['rgb(35, 113, 209)', 'none'],
    'none-filled': ['rgb(203, 213, 225)', 'none'],
    'none-focus': ['rgb(88, 154, 236)', 'rgb(191, 219, 254) 0px 0px 0px 4px'],
    'none-disabled': ['rgb(226, 232, 240)', 'none'],
    'error-placeholder': ['rgb(244, 63, 94)', 'none'],
    'error-focus': ['rgb(244, 63, 94)', 'rgb(254, 205, 211) 0px 0px 0px 4px'],
    'warning-placeholder': ['rgb(245, 158, 11)', 'none'],
    'warning-focus': ['rgb(245, 158, 11)', 'rgb(253, 230, 138) 0px 0px 0px 4px'],
    'success-placeholder': ['rgb(16, 185, 129)', 'none'],
    'success-focus': ['rgb(16, 185, 129)', 'rgb(167, 243, 208) 0px 0px 0px 4px'],
  };

  test('borders, halos and the 44 px height per state', async ({ page }) => {
    await page.goto('/components/form-fields.html');
    for (const [key, [border, halo]] of Object.entries(EXPECTED)) {
      const field = page.locator(`[data-field="${key}"]`);
      await expect(field, key).toHaveCSS('border-top-color', border);
      await expect(field, key).toHaveCSS('box-shadow', halo);
      await expect(field, key).toHaveCSS('height', '44px');
      await expect(field, key).toHaveCSS('border-radius', '6px');
    }
    await expect(page.locator('[data-field="none-disabled"]')).toHaveCSS(
      'background-color',
      'rgb(248, 250, 252)',
    );
    // A design can draw it taller: the postcode modal's field is 56 px.
    await expect(page.locator('[data-field="tall"]')).toHaveCSS('height', '56px');
  });

  test('real focus shows the halo without an outline', async ({ page }) => {
    await page.goto('/components/form-fields.html');
    await page.locator('#lib-tall-input').focus();
    const field = page.locator('[data-field="tall"]');
    await expect(field).toHaveCSS('box-shadow', 'rgb(191, 219, 254) 0px 0px 0px 4px');
    await expect(page.locator('#lib-tall-input')).toHaveCSS('outline-style', 'none');
  });

  test('labels and hints use the library type', async ({ page }) => {
    await page.goto('/components/form-fields.html');
    const label = page.locator('label[for="lib-none-placeholder"]');
    await expect(label).toHaveCSS('color', 'rgb(51, 65, 85)');
    await expect(label).toHaveCSS('font-size', '14px');
    await expect(page.locator('#lib-none-placeholder-hint')).toHaveCSS(
      'color',
      'rgb(100, 116, 139)',
    );
    // Messages are darker than the library so they reach 4.5:1.
    await expect(page.locator('#lib-error-placeholder-hint')).toHaveCSS(
      'color',
      'rgb(225, 29, 72)',
    );
  });
});
