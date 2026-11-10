// The basket starts empty (prototype/src/js/basket-store.js). Tests that need
// lines put the design fixture's lines – with a scenario's changes – into the
// basket kept on this device before the page loads.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';

const fixture = JSON.parse(
  readFileSync(
    resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../../prototype/src/fixtures/basket-design.json',
    ),
    'utf8',
  ),
);

/** Lines for a scenario of fixtures/basket-design.json ('guest', 'trade', 'price', 'stock'). */
export function scenarioLines(id = 'guest') {
  const scenario = fixture.scenarios.find((s: { id: string }) => s.id === id);
  // knownExVat: the price "Try again" brings back when a scenario hides it.
  return fixture.lines.map((l: { id: string; exVat: number }) => ({
    ...l,
    knownExVat: l.exVat,
    ...(scenario?.patch?.[l.id] ?? {}),
  }));
}

/** Seed the basket (and the VAT switch) before the next navigation. */
export async function seedBasket(page: Page, id = 'guest', vat: 'inc' | 'ex' = 'inc') {
  const lines = scenarioLines(id);
  await page.addInitScript(
    ([value, mode]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('selco-basket', value);
        localStorage.setItem('selco-vat-mode', mode);
        sessionStorage.setItem('seeded', '1');
      }
    },
    [JSON.stringify(lines), vat],
  );
}
