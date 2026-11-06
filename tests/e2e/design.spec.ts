// Behaviour of the listing design drafts (ADR 0013): tile → method sheet,
// list view quick add, view toggle.
import { expect, test, type Page } from '@playwright/test';
import { choosePostcode, closeMenu, vatSwitch } from './header';

test.describe('listing grid uses the final product card (PR-NAV-02, PR-FUL-02)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/design/listing.html');
  });

  const card = (page: Page, name: string) =>
    page.locator('[data-product-item]').filter({ hasText: name }).first();

  test('each card shows availability per method and its own price per method', async ({ page }) => {
    const timber = card(page, 'Sample C24 treated timber');
    await expect(timber).toContainText('£9.80');
    await expect(timber).toContainText('Delivery £10.40 ex. VAT');
    await expect(timber).toContainText('Only 3 left for collection');
    await expect(timber).toContainText('Available for delivery');
  });

  test('Collect and Deliver add straight to the basket with the chosen quantity', async ({
    page,
  }) => {
    const cement = card(page, 'Sample cement 25 kg');
    await cement.getByRole('button', { name: 'Increase quantity' }).click();
    await cement.getByRole('button', { name: /^Deliver/ }).click();
    await expect(page.getByText('Added 2 × Sample cement 25 kg for delivery.')).toBeVisible();
  });

  test('a method that cannot supply is disabled with the reason', async ({ page }) => {
    const cleaner = card(page, 'Sample solvent cleaner');
    const deliver = cleaner.getByRole('button', { name: /^Deliver/ });
    await expect(deliver).toBeDisabled();
    await expect(deliver).toHaveAccessibleDescription('Collection only');
    await expect(cleaner.getByRole('button', { name: /^Collect/ })).toBeEnabled();
  });

  test('simulated add failure shows an error', async ({ page }) => {
    await page.goto('/design/listing.html?simulate=add-error');
    await card(page, 'Sample cement 25 kg')
      .getByRole('button', { name: /^Collect/ })
      .click();
    await expect(page.getByText(/couldn’t add Sample cement 25 kg/)).toBeVisible();
  });

  test('PR-XCT-10: unknown price blocks adding and never shows a price', async ({ page }) => {
    const plaster = card(page, 'Sample multi-purpose plaster');
    await expect(plaster.getByRole('button', { name: /^Collect/ })).toBeDisabled();
    await expect(plaster.getByText('Price unavailable')).toBeVisible();
    await expect(plaster.locator('[data-price-status]')).not.toContainText('£');
  });

  test('PR-LOC-06: not ranged routes to the stock finder instead of adding', async ({ page }) => {
    const brick = card(page, 'Sample white cement');
    await expect(brick.getByRole('button', { name: /^Collect|^Deliver/ })).toHaveCount(0);
    await expect(brick.getByRole('link', { name: /Check other branches/ })).toBeVisible();
  });

  test('the VAT switch in the header swaps which price leads (PS-GLB-10)', async ({ page }) => {
    const cement = card(page, 'Sample cement 25 kg');
    const lead = cement.locator('[data-price-status] .text-xl').filter({ visible: true });
    await expect(lead).toHaveText('£5.95');
    await (await vatSwitch(page)).click();
    await closeMenu(page);
    await expect(lead).toHaveText('£7.14');
  });
});

test.describe('list view (trade quick buy)', () => {
  test('toggle switches view and direct Collect adds with a toast', async ({ page }) => {
    await page.goto('/design/listing.html');
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('[data-view-list="grid"]')).toBeHidden();
    const row = page.locator('[data-row]').first();
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: /^Collect Sample cement/ }).click();
    await expect(page.getByText('Added 1 × Sample cement 25 kg for collection.')).toBeVisible();

    // Remembered on this device.
    await page.reload();
    await expect(page.locator('[data-row]').first()).toBeVisible();
  });
});

test.describe('PDP buy box (PR-PDP-01, PR-FUL-02)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/design/buy-box.html');
  });

  test('one quantity drives both methods, each with its own price and total', async ({ page }) => {
    const box = page.locator('[data-buy-box="timber"]');
    const collect = box.locator('[data-panel="collection"]');
    const deliver = box.locator('[data-panel="delivery"]');
    await expect(collect.getByRole('button', { name: 'Collect 2' })).toBeEnabled();
    await expect(collect).toContainText('2 × £11.76 = £23.52');
    await expect(deliver).toContainText('2 × £12.48 = £24.96');

    // PR-LOC-08: above collection stock only Collect is disabled, with the reason.
    await box.getByLabel(/Quantity/).fill('5');
    await expect(collect.getByRole('button', { name: 'Collect 5' })).toBeDisabled();
    // No location chosen in a fresh browser, so the branch is "your branch".
    await expect(collect).toContainText('Only 3 available at your branch');
    await expect(deliver.getByRole('button', { name: 'Deliver 5' })).toBeEnabled();
  });

  test('adding confirms in the panel without moving focus', async ({ page }) => {
    const box = page.locator('[data-buy-box="default"]');
    const button = box.getByRole('button', { name: 'Collect 1' });
    // Keyboard, because Safari doesn't focus buttons on click.
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(box.locator('[data-panel="collection"] [role="status"]')).toContainText(
      'Added 1 for collection.',
    );
    await expect(button).toBeFocused();
    await box.getByRole('button', { name: 'View basket' }).click();
    await expect(page.getByRole('dialog', { name: 'Your basket' })).toBeVisible();
  });

  test('calculator fills the quantity, not the basket (PR-PDP-02)', async ({ page }) => {
    const box = page.locator('[data-buy-box="calc"]');
    await box.getByText('How many do I need?').click();
    await box.getByLabel('Length (m)').fill('5');
    await box.getByLabel('Width (m)').fill('4');
    // 20 m² × 1.1 / 2.98 = 7.38 → 8 sheets
    await expect(box.getByText('20 m² needs 8 sheets.')).toBeVisible();
    await box.getByRole('button', { name: 'Use 8' }).click();
    await expect(box.getByLabel(/Quantity/)).toHaveValue('8');
    await expect(box.getByRole('button', { name: 'Collect 8' })).toBeVisible();
  });

  test('edge states explain themselves (PR-FUL-08, PR-XCT-10, PR-LOC-06, PR-LOC-16)', async ({
    page,
  }) => {
    const restricted = page.locator('[data-buy-box="restricted"] [data-panel="delivery"]');
    await expect(restricted).toContainText('age-restricted');
    // No way to add it; only the location's Change button.
    await expect(restricted.locator('button:not([data-open-postcode])')).toHaveCount(0);

    const priceNa = page.locator('[data-buy-box="price-na"]');
    for (const name of [/^Collect/, /^Deliver/]) {
      await expect(priceNa.getByRole('button', { name })).toBeDisabled();
    }
    await expect(priceNa.locator('[data-panel]').first()).not.toContainText('£');

    await expect(
      page.locator('[data-buy-box="nr"]').getByRole('link', { name: /Find a branch/ }),
    ).toBeVisible();
    await expect(page.locator('[data-buy-box="noloc"]').getByLabel('Your postcode')).toBeVisible();
  });
});

test.describe('product page', () => {
  test('sticky bar appears on phones after the panels scroll away', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'sticky bar is phone only');
    await page.goto('/design/product.html');
    const bar = page.locator('[data-sticky-bar]');
    await expect(bar).toBeHidden();
    await page.locator('#reviews').scrollIntoViewIfNeeded();
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('button', { name: /Collect 10/ })).toBeEnabled();
  });

  test('check stock opens the stock finder', async ({ page }) => {
    await page.goto('/design/product.html');
    await page.getByRole('link', { name: 'Check stock at other branches' }).click();
    await expect(page.getByRole('dialog', { name: /Stock near/ })).toBeVisible();
  });
});

test.describe('basket (PR-FUL-04/05/06/10, PR-XCT-10)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/design/basket.html');
  });

  const summary = (page: import('@playwright/test').Page) => page.locator('[data-summary]');
  const group = (page: import('@playwright/test').Page, m: string) =>
    page.locator(`[data-group="${m}"]`);

  test('groups lines by method with consistent totals', async ({ page }) => {
    await expect(group(page, 'collection').locator('[data-line-id]')).toHaveCount(3);
    await expect(group(page, 'delivery').locator('[data-line-id]')).toHaveCount(2);
    // Same product in both groups as separate lines (PR-FUL-04).
    await expect(group(page, 'collection')).toContainText('Sample cement 25 kg');
    await expect(group(page, 'delivery')).toContainText('Sample cement 25 kg');
    await expect(summary(page)).toContainText('£241.31');
    await expect(page.locator('[data-threshold]')).toContainText(
      'more on delivery items for free delivery. Items you collect don’t count.',
    );
  });

  test('changing quantity and delivery option updates the totals', async ({ page }) => {
    const line = page.locator('[data-line-id="c-sand"]');
    await line.getByRole('button', { name: 'Increase quantity' }).click();
    await expect(line).toContainText('£28.56');
    await expect(summary(page)).toContainText('£245.39');
    await page.getByLabel(/Timed slot/).check();
    await expect(summary(page)).toContainText('£30.00');
  });

  test('moving a line merges it into the same product in the other group', async ({ page }) => {
    const line = page.locator('[data-line-id="d-cement"]');
    await line.getByRole('button', { name: /Collect instead/ }).click();
    await expect(page.locator('[data-line-id="d-cement"]')).toHaveCount(0);
    const merged = page.locator('[data-line-id="c-cement"]');
    await expect(merged.getByRole('textbox')).toHaveValue('14');
    await expect(merged.locator('[data-line-name]')).toBeFocused();
    await expect(page.getByRole('status').filter({ hasText: 'Moved 4' })).toBeAttached();
  });

  test('a line that can only be collected says why instead of offering a move', async ({
    page,
  }) => {
    const line = page.locator('[data-line-id="c-cleaner"]');
    await expect(line.getByRole('button', { name: /Deliver instead/ })).toBeHidden();
    await expect(line).toContainText('Age-restricted, so it can only be collected');
  });

  test('remove offers undo and restores the line', async ({ page }) => {
    await page
      .locator('[data-line-id="c-sand"]')
      .getByRole('button', { name: /^Remove/ })
      .click();
    await expect(page.locator('[data-line-id="c-sand"]')).toHaveCount(0);
    const undo = page.getByRole('button', { name: 'Undo' });
    await expect(undo).toBeFocused();
    await undo.click();
    await expect(page.locator('[data-line-id="c-sand"]')).toHaveCount(1);
    await expect(summary(page)).toContainText('£241.31');
  });

  test('unknown price pauses checkout until it is back (PR-XCT-10)', async ({ page }) => {
    await page.getByLabel('Price unavailable').check();
    const line = page.locator('[data-line-id="d-timber"]');
    await expect(line).toContainText('Price temporarily unavailable');
    await expect(line.locator('[data-line-name]')).toBeVisible();
    await expect(summary(page).getByRole('button', { name: 'Go to checkout' })).toBeDisabled();
    await expect(summary(page)).toContainText('Checkout opens once we can confirm every price.');
    await line.getByRole('button', { name: 'Try again' }).click();
    await expect(summary(page).getByRole('link', { name: 'Go to checkout' })).toBeVisible();
  });

  test('over-stock blocks checkout and explains (PR-LOC-08)', async ({ page }) => {
    await page.getByLabel('Stock changed').check();
    await expect(page.locator('[data-line-id="c-sand"]')).toContainText(
      'so we reduced this from 10',
    );
    const timber = page.locator('[data-line-id="d-timber"]');
    await expect(timber).toContainText('Only 40 available for delivery');
    await expect(summary(page).getByRole('button', { name: 'Go to checkout' })).toBeDisabled();
    await timber.getByRole('textbox').fill('40');
    await timber.getByRole('textbox').press('Tab');
    await expect(summary(page).getByRole('link', { name: 'Go to checkout' })).toBeVisible();
  });

  test('trade shows ex. VAT, changed prices and free delivery (PR-PRC-12)', async ({ page }) => {
    await page.getByLabel(/Trade, signed in/).check();
    await expect(page.getByText('Signing in changed 2 prices')).toBeVisible();
    await expect(page.locator('[data-line-id="c-cement"]')).toContainText(
      'Price changed from £5.95',
    );
    await expect(summary(page)).toContainText('Subtotal ex. VAT');
    await expect(summary(page)).toContainText('£405.79');
    await expect(summary(page)).toContainText('£486.95');
    await expect(summary(page)).toContainText('Free');
  });

  test('empty basket offers a way back', async ({ page }) => {
    await page.getByLabel('Empty', { exact: true }).check();
    await expect(page.getByRole('heading', { name: 'Your basket is empty' })).toBeVisible();
    await expect(summary(page)).toBeHidden();
  });
});

test.describe('draft pages follow the location chosen in the header (PR-LOC-01/02/03)', () => {
  const chosen = { postcode: 'GU1 1LA', branch: 'Selco Guildford' };

  test('with no location they say "your branch" and "your postcode"', async ({ page }) => {
    await page.goto('/design/basket.html');
    await expect(page.locator('#grp-collect')).toHaveText('Collect from your branch');
    await expect(page.locator('#grp-deliver')).toHaveText('Delivery to your postcode');
    await page.goto('/design/listing.html');
    await expect(page.getByText('Your branch doesn’t stock these.')).toBeVisible();
  });

  test('choosing a postcode from the basket updates the page in place', async ({ page }) => {
    await page.goto('/design/basket.html');
    await page.getByRole('button', { name: 'Change postcode' }).click();
    const modal = page.getByRole('dialog', { name: 'Enter your postcode' });
    await choosePostcode(page);
    await modal.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.locator('#grp-collect')).toHaveText(`Collect from ${chosen.branch}`);
    await expect(page.locator('#grp-deliver')).toHaveText(`Delivery to ${chosen.postcode}`);
    await expect(page).toHaveURL(/\/design\/basket\.html$/);
  });

  test('a saved location names the branch on every draft page', async ({ page }) => {
    await page.addInitScript(
      (value) => localStorage.setItem('selco-location', value),
      JSON.stringify(chosen),
    );
    await page.goto('/design/listing.html');
    await expect(page.getByText(`${chosen.branch} doesn’t stock these.`)).toBeVisible();
    await page.goto('/design/product.html');
    await page.getByRole('link', { name: 'Check stock at other branches' }).click();
    const finder = page.getByRole('dialog', { name: `Stock near ${chosen.postcode}` });
    await expect(finder.getByText(`${chosen.branch} (your branch)`)).toBeVisible();
  });
});
