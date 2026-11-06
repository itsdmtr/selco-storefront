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

/** Closes the phone menu if it's open. */
export async function closeMenu(page: Page) {
  const open = await page.locator('#site-menu').evaluate((d) => (d as HTMLDialogElement).open);
  if (open) await page.keyboard.press('Escape');
}

/** The VAT switch – in the menu on phones, which this opens first. */
export async function vatSwitch(page: Page) {
  await openMenuIfPhone(page);
  return page.getByRole('switch', { name: 'VAT Setting: INC' });
}
