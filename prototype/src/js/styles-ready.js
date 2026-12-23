// The built page puts its module script before its stylesheet, and the script
// can start before the stylesheet has arrived. Anything that opens or measures
// UI as the page starts waits for this, so it lays out styled and doesn't
// animate from unstyled browser defaults (see also fonts.js).

/** Resolves once every same-origin stylesheet <link> has loaded (or failed). */
export function stylesReady() {
  const pending = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(
    (link) => !link.sheet && new URL(link.href, location.href).origin === location.origin,
  );
  return Promise.all(
    pending.map(
      (link) =>
        new Promise((resolve) => {
          link.addEventListener('load', resolve, { once: true });
          link.addEventListener('error', resolve, { once: true });
        }),
    ),
  );
}
