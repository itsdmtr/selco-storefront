// Header helpers shared by the specs. Below 1024 px the VAT switch lives in
// the menu drawer and the location is a bar under the header row.
import type { Page } from '@playwright/test';

/** The visible location control: desktop pill or phone bar. */
export const location = (page: Page) =>
  page.locator('[data-location], [data-location-bar]').filter({ visible: true });

/** Opens the phone menu if the header has one; no-op on desktop. */
export async function openMenuIfPhone(page: Page) {
  const button = page.locator('[data-menu-button]');
  if (!(await button.isVisible())) return;
  const open = await page.locator('#site-menu').evaluate((d) => (d as HTMLDialogElement).open);
  if (!open) await button.click();
}

/** Closes the phone menu if it's open, and waits for it to slide out. */
export async function closeMenu(page: Page) {
  const menu = page.locator('#site-menu');
  const open = await menu.evaluate((d) => (d as HTMLDialogElement).open);
  if (!open) return;
  await page.keyboard.press('Escape');
  await menu.evaluate(
    (d) =>
      new Promise<void>((resolve) => {
        const check = () =>
          (d as HTMLDialogElement).open ? requestAnimationFrame(check) : resolve();
        check();
      }),
  );
}

/** The VAT switch – in the menu on phones, which this opens first. */
export async function vatSwitch(page: Page) {
  await openMenuIfPhone(page);
  return page.getByRole('switch', { name: 'VAT Setting: INC' });
}

/** The visible postcode control in the modal: the combobox, or on phones the field button. */
export function postcodeField(page: Page) {
  return page
    .locator('#postcode-input, [data-postcode-phone-field]')
    .filter({ visible: true })
    .first();
}

/**
 * Chooses GU1 1LA in the open postcode modal – from the suggestion list, or
 * on phones through the full-screen postcode search.
 */
export async function choosePostcode(page: Page) {
  const phone = page.locator('[data-postcode-phone-field]');
  if (await phone.isVisible()) {
    await phone.click();
    const search = page.getByRole('dialog', { name: 'Find your postcode' });
    await search.getByRole('combobox', { name: 'Postcode' }).fill('gu1');
    await search.getByRole('option', { name: /1 Waterside Mews/ }).click();
    return;
  }
  await page.getByRole('combobox', { name: 'Postcode' }).fill('g');
  await page.getByRole('option', { name: /GU1 1LA/ }).click();
}
