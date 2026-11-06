// WCAG contrast check for token pairs that must hold (PR-XCT-04, PR-AST-01).
// Text pairs need 4.5:1 (SC 1.4.3); UI/graphical pairs need 3:1 (SC 1.4.11).
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import StyleDictionary from 'style-dictionary';

const here = dirname(fileURLToPath(import.meta.url));
const sd = new StyleDictionary({
  source: [resolve(here, '../tokens/**/*.tokens.json')],
  log: { verbosity: 'silent' },
  platforms: { js: { transformGroup: 'js' } },
});
const { allTokens } = await sd.getPlatformTokens('js');
const colour = Object.fromEntries(
  allTokens
    .filter((t) => t.path[0] === 'color')
    .map((t) => [t.path.slice(1).join('.'), String(t.$value ?? t.value)]),
);

const TEXT = 4.5;
const UI = 3;
const S = (n) => `semantic.${n}`;
const ST = (n) => `status.${n}`;
const pairs = [
  [S('ink'), S('bg'), TEXT],
  [S('ink'), S('surface'), TEXT],
  [S('fg'), S('bg'), TEXT],
  [S('fg'), S('surface'), TEXT],
  [S('ink-muted'), S('bg'), TEXT],
  [S('ink-muted'), S('surface'), TEXT],
  [S('fg-secondary'), S('bg'), TEXT],
  [S('on-primary'), S('primary'), TEXT],
  [S('on-primary'), S('primary-hover'), TEXT],
  [S('on-secondary'), S('secondary'), TEXT],
  [S('on-secondary'), S('secondary-hover'), TEXT],
  [S('unavailable'), S('unavailable-subtle'), TEXT],
  [S('price-saving'), S('bg'), TEXT],
  [ST('success'), ST('success-subtle'), TEXT],
  [ST('warning'), ST('warning-subtle'), TEXT],
  [ST('error'), ST('error-subtle'), TEXT],
  [ST('info'), ST('info-subtle'), TEXT],
  [ST('error'), S('bg'), TEXT],
  [S('border'), S('bg'), UI],
  [S('border'), S('surface'), UI],
  [S('focus'), S('bg'), UI],
  [S('focus'), S('surface'), UI],
  // Brand (Figma homepage)
  [S('on-accent'), S('accent'), TEXT],
  [S('primary'), S('accent-subtle'), TEXT],
  [S('ink'), S('accent-subtle'), TEXT],
  [S('accent'), S('brand-deep'), TEXT],
  [S('on-brand-deep'), S('brand-deep'), TEXT],
  [S('primary'), S('brand-subtle'), TEXT],
  [S('focus'), S('accent'), UI],
  [S('focus-inverse'), S('primary'), UI],
  [S('focus-inverse'), S('brand-deep'), UI],
  [S('primary'), S('brand-muted'), UI],
  // Buttons (Figma Hyvä UI V2.8)
  [S('on-btn-primary'), S('btn-primary'), TEXT],
  [S('on-btn-primary'), S('btn-primary-hover'), TEXT],
  [S('on-btn-secondary'), S('btn-secondary'), TEXT],
  [S('on-btn-secondary'), S('btn-secondary-hover'), TEXT],
  [S('on-btn-secondary'), S('btn-secondary-active'), TEXT],
  [S('on-btn-tertiary'), S('btn-tertiary'), TEXT],
  [S('on-btn-transparent-hover'), S('bg'), TEXT],
  [S('on-btn-tertiary'), S('accent'), TEXT],
  // Homepage (Figma 11698:12356)
  [S('heading'), S('bg'), TEXT],
  [S('ink-strong'), S('bg'), TEXT],
  [S('ink-strong'), S('brand-subtle'), TEXT],
  [S('ink-strong'), S('accent'), TEXT],
  [S('ink-subtle'), S('bg'), TEXT],
  [S('on-badge-deal'), S('badge-deal'), TEXT],
  [S('price-deal'), S('bg'), TEXT],
  [S('link'), S('bg'), TEXT],
  [S('ink-secondary'), S('bg'), TEXT],
  [S('ink-secondary'), S('filter-chip'), TEXT],
  [S('modal-text'), S('filter-chip'), TEXT],
  [S('ink-strong'), S('filter-chip'), TEXT],
  [S('checkbox-checked'), S('bg'), UI],
  [S('on-badge-favourite'), S('badge-favourite'), TEXT],
  [S('availability-good'), S('bg'), TEXT],
  [S('availability-none'), S('bg'), TEXT],
  [S('field-value'), S('bg'), TEXT],
  [S('accent'), S('primary'), TEXT],
  [S('footer-link'), S('footer'), TEXT],
  [S('on-primary'), S('footer'), TEXT],
  [S('on-primary'), S('footer-aside'), TEXT],
  // Postcode modal (Figma 11811:7548)
  [S('modal-title'), S('bg'), TEXT],
  [S('modal-text'), S('bg'), TEXT],
  [S('field-placeholder'), S('bg'), TEXT],
  [S('on-btn-neutral'), S('bg'), TEXT],
  [S('on-btn-primary'), S('btn-primary'), TEXT],
  [S('primary'), S('modal-footer'), UI],
  // Input field (Hyvä UI V2.8 1331:14308)
  [S('field-label'), S('bg'), TEXT],
  [S('field-hint'), S('bg'), TEXT],
  [S('field-value'), S('field-disabled-bg'), TEXT],
  [S('field-error-text'), S('bg'), TEXT],
  [S('field-warning-text'), S('bg'), TEXT],
  [S('field-success-text'), S('bg'), TEXT],
  [S('field-error'), S('bg'), UI],
  [S('field-icon'), S('bg'), UI],
];

const toRgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};
const lum = (hex) => {
  const [r, g, b] = toRgb(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

let failed = 0;
for (const [fg, bg, min] of pairs) {
  if (!colour[fg] || !colour[bg]) {
    console.error(`✗ missing token: ${!colour[fg] ? fg : bg}`);
    failed++;
    continue;
  }
  const r = ratio(colour[fg], colour[bg]);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${fg} on ${bg}: ${r.toFixed(2)}:1 (min ${min}:1)`);
}
if (failed) {
  console.error(`\n${failed} contrast check(s) failed.`);
  process.exit(1);
}
console.log('\nAll token contrast checks pass.');
