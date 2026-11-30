// A tab kept open across a Pages deployment can ask for a removed Vite chunk.
// Refresh with a cache-busting document URL, at most once per minute per tab.
const KEY = 'rooh-chunk-reload-at';
const INTERVAL = 60_000;
export function freshUrl(href, now = Date.now()) {
  const url = new URL(href);
  url.searchParams.set('rooh_reload', String(now));
  return url.href;
}
export function installChunkRecovery(win = window) {
  const handler = event => {
    try {
      const now = Date.now(), previous = Number(win.sessionStorage.getItem(KEY)) || 0;
      if (previous && now - previous < INTERVAL) return;
      win.sessionStorage.setItem(KEY, String(now));
      event.preventDefault();
      win.location.replace(freshUrl(win.location.href, now));
    } catch (error) {
      // If storage/navigation is blocked, let React's error boundary show recovery UI.
      console.error('Could not automatically reload the application', error);
    }
  };
  win.addEventListener('vite:preloadError', handler);
  return () => win.removeEventListener('vite:preloadError', handler);
}
