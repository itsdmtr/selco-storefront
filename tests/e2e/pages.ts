// Gallery pages under test. The data demo needs Supabase, so it's covered
// separately and not in CI.
export const GALLERY_PAGES = [
  '/',
  '/components/buttons.html',
  '/components/form-fields.html',
  '/components/price.html',
  '/components/stock-badge.html',
  '/components/product-card.html',
  '/components/header.html',
  '/components/mini-basket.html',
  '/components/modal-drawer.html',
  '/components/toast-alert.html',
  '/wireframes/index.html',
  '/wireframes/homepage.html',
  '/wireframes/location.html',
  '/wireframes/mega-menu.html',
  '/wireframes/category.html',
  '/wireframes/listing.html',
  '/wireframes/product.html',
  '/wireframes/basket.html',
  '/wireframes/checkout.html',
  '/wireframes/confirmation.html',
  '/wireframes/viewer.html',
  '/design/index.html',
  '/design/product-card.html',
  '/design/listing.html',
  '/design/buy-box.html',
  '/design/product.html',
  '/design/basket.html',
  '/design/checkout.html',
  '/design/confirmation.html',
  '/site/index.html',
  '/site/listing.html',
] as const;

/** Required test widths (CLAUDE.md). */
export const WIDTHS = [360, 768, 1280, 1440] as const;

export const INTERACTIVE =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
