// Shrink-wrap highlighted headings to their longest line (banner titles).
// CSS `width: fit-content` stops shrinking once text wraps, leaving the
// highlight wider than the words. For [data-fit-text] we measure the
// rendered lines and set the width to the longest one. Without JS the
// heading keeps `w-fit` + max-width, which is correct for single lines.
function fit(el) {
  el.style.width = '';
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines = Array.from(range.getClientRects());
  if (lines.length === 0) return;
  const longest = Math.max(...lines.map((r) => r.width));
  const style = getComputedStyle(el);
  const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  el.style.width = `${Math.ceil(longest + padding)}px`;
}

function fitAll() {
  document.querySelectorAll('[data-fit-text]').forEach(fit);
}

if ('ResizeObserver' in window) {
  // Re-fit when the container changes size (the heading's max-width scales).
  const observer = new ResizeObserver(fitAll);
  document.querySelectorAll('[data-fit-text]').forEach((el) => {
    if (el.parentElement) observer.observe(el.parentElement);
  });
}
document.fonts?.ready.then(fitAll);
fitAll();
