// The customer journey – the pages deployed to Vercel (SITE_ONLY build).
// Galleries and wireframes aren't tested: they're working material, not the site.
export const JOURNEY_PAGES = [
  '/site/index.html',
  '/site/listing.html',
  '/site/product/rugby-premium-cement-25kg.html',
  '/design/basket.html',
  '/design/checkout.html',
  '/design/confirmation.html',
] as const;

/** Required test widths (CLAUDE.md). */
export const WIDTHS = [360, 768, 1280, 1440] as const;

export const INTERACTIVE =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
