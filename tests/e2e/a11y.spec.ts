// Automated accessibility gates (PR-XCT-04, ADR 0011). Automated checks catch
// only part of WCAG – manual screen-reader, zoom and CVD testing still apply.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { INTERACTIVE, JOURNEY_PAGES } from './pages';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const path of JOURNEY_PAGES) {
  test.describe(path, () => {
    test('has no axe WCAG 2.2 A/AA violations', async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      const summary = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
      expect(summary, summary.join('\n')).toEqual([]);
    });

    test('visible targets are at least 24 × 24 px (SC 2.5.8)', async ({ page }) => {
      await page.goto(path);
      const small = await page.locator(INTERACTIVE).evaluateAll((els) =>
        els
          .filter((el) => {
            // A control inside its <label>: the label is the target (a click on it activates the control).
            const target = el.matches('input') ? (el.closest('label') ?? el) : el;
            const r = target.getBoundingClientRect();
            const style = getComputedStyle(el);
            if (r.width === 0 || r.height === 0 || style.visibility === 'hidden') return false;
            // Visually hidden until focused (skip link) – checked when focused instead.
            if (r.width <= 1 && r.height <= 1) return false;
            // SC 2.5.8 "inline" exception: a link within a sentence of text.
            const parent = el.parentElement;
            if (
              el.tagName === 'A' &&
              style.display === 'inline' &&
              parent &&
              (parent.textContent ?? '').trim().length > (el.textContent ?? '').trim().length + 10
            )
              return false;
            return r.width < 24 || r.height < 24;
          })
          .map(
            (el) =>
              `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 40)}" ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`,
          ),
      );
      expect(small, small.join('\n')).toEqual([]);
    });

    test('every focusable element shows a visible focus indicator', async ({
      page,
      browserName,
    }) => {
      test.skip(
        browserName === 'webkit',
        'WebKit skips links when tabbing unless the OS setting is on',
      );
      await page.goto(path);
      const missing: string[] = [];
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          // Focus inside an iframe is indicated by the framed document itself.
          if (el.tagName === 'IFRAME') return { visible: true, label: 'iframe' };
          const ring = (n: Element) => {
            const s = getComputedStyle(n);
            return (
              (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) ||
              s.boxShadow !== 'none'
            );
          };
          // Search fields have no ring by design (ADR 0016) – the caret shows focus.
          if (el.closest('.search-pill')) return { visible: true, label: 'search field' };
          // Pill fields (.focus-ring-within) and library input fields (.field) draw
          // the ring – the halo – on the box around the input, not the bare input.
          const pill = el.closest('.focus-ring-within, .field');
          const visible = ring(el) || (pill !== null && ring(pill));
          return {
            visible,
            label: `${el.tagName.toLowerCase()} "${(el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 40)}"`,
          };
        });
        if (!info) break;
        if (!info.visible) missing.push(info.label);
      }
      expect(missing, missing.join('\n')).toEqual([]);
    });
  });
}

test('reduced motion removes transitions and animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/components/buttons.html');
  const durations = await page.evaluate(() => {
    const btn = document.querySelector('[data-state="primary-default"] button')!;
    const spin = document.querySelector('.animate-spin')!;
    return {
      token: getComputedStyle(document.documentElement)
        .getPropertyValue('--ds-motion-duration-base')
        .trim(),
      transition: parseFloat(getComputedStyle(btn).transitionDuration),
      animation: parseFloat(getComputedStyle(spin).animationDuration),
    };
  });
  expect(parseFloat(durations.token)).toBe(0);
  expect(durations.transition).toBeLessThanOrEqual(0.01);
  expect(durations.animation).toBeLessThanOrEqual(0.01);
});
