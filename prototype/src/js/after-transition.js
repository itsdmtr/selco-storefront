// Shared by the sliding panels (mobile menu, Sort & Filter).

/** Run `done` once the element's transition ends (at once if it has none). */
export function afterTransition(el, done) {
  const ms = Math.max(
    ...getComputedStyle(el)
      .transitionDuration.split(',')
      .map((d) => parseFloat(d) * (d.trim().endsWith('ms') ? 1 : 1000)),
  );
  if (!ms) {
    done();
    return;
  }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    el.removeEventListener('transitionend', onEnd);
    done();
  };
  const onEnd = (event) => {
    if (event.target === el) finish();
  };
  el.addEventListener('transitionend', onEnd);
  setTimeout(finish, ms + 50); // in case transitionend doesn't fire
}
