// Hard refresh = fresh prototype (see prototype/hard-reload-rule.js). Runs
// before any component reads storage: clears everything the prototype keeps
// on this device (keys starting "selco-") and this tab's session storage.
// A normal refresh keeps it all.
const COOKIE = 'selco-hard-reload';

if (document.cookie.split('; ').includes(`${COOKIE}=1`)) {
  document.cookie = `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith('selco-')) window.localStorage.removeItem(key);
    }
    window.sessionStorage.clear();
  } catch {
    // storage blocked – nothing was kept anyway
  }
}
