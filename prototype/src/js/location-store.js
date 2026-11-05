// The customer's chosen location, kept on this device (PR-LOC-01/02/03).
// Shared by the postcode modal, the header and the draft pages.
//   'selco-location' = JSON {postcode, branch} once chosen, 'skipped' when the
//   modal was closed without one, missing on a first visit.
export const KEY = 'selco-location';
export const SKIPPED = 'skipped';

export function readRaw() {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null; // storage blocked – behave like a first visit
  }
}

export function writeRaw(value) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // storage blocked – the choice lasts for this page only
  }
}

/** {postcode, branch} or null when nothing is chosen. */
export function savedChoice() {
  const raw = readRaw();
  if (!raw || raw === SKIPPED) return null;
  try {
    const value = JSON.parse(raw);
    return value && value.postcode && value.branch ? value : null;
  } catch {
    return null;
  }
}

// Draft pages are rendered with the prototype's one choice (site.json
// locationChoice) already filled in; with no location chosen they say
// "your postcode" / "your branch" instead.
const WORDS = { postcode: 'your postcode', branch: 'your branch' };

/** Swap the rendered postcode and branch for the current choice. */
export function localise(text, rendered, choice = savedChoice()) {
  if (!text || !rendered) return text;
  let out = text;
  for (const kind of ['postcode', 'branch']) {
    if (!rendered[kind]) continue;
    const to = choice ? choice[kind] : WORDS[kind];
    // Several rendered names may stand for the one choice (split by |).
    for (const from of rendered[kind].split('|')) out = out.split(from).join(to);
  }
  // A sentence that now starts with "your …" gets its capital back (a lone
  // name, as in "From <strong>your branch</strong>", stays lower case).
  return out.replace(
    /(^\s*|[.!?]\s+)your (postcode|branch)(?=\S*\s+\S)/g,
    (m, lead, word) => `${lead}Your ${word}`,
  );
}
