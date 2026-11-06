// Mobile-first layout: no journey page scrolls sideways at the required
// widths (CLAUDE.md). Runs once, in Chromium.
import { expect, test } from '@playwright/test';
import { JOURNEY_PAGES, WIDTHS } from './pages';

for (const width of WIDTHS) {
  for (const path of JOURNEY_PAGES) {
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
