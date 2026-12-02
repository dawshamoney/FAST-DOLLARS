// Rooh adaptation of OpenGeoWorld: use only the public OpenFreeMap endpoint.
// CARTO requires a project-specific API key; do not silently use a keyless fallback.
export const LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
let probe = null, refresh = null, lastRefresh = -Infinity;
const REFRESH_COOLDOWN = 60000;
function discover() {
  return fetch('https://tiles.openfreemap.org/planet', { signal: AbortSignal.timeout(8000) })
    .then(r => { if (!r.ok) throw new Error(`OpenFreeMap HTTP ${r.status}`); return r.json(); })
    .then(tj => {
      const url = tj.tiles?.[0];
      if (typeof url !== 'string' || !url.startsWith('https://tiles.openfreemap.org/') || !['{z}', '{x}', '{y}'].every(p => url.includes(p))) throw new Error('Invalid OpenFreeMap tile URL');
      return { url, provider: 'openfreemap', label: 'OpenFreeMap' };
    });
}
export function vectorTiles() {
  if (!probe) probe = discover().catch(error => { probe = null; throw error; });
  return probe;
}
// A long-lived tab can retain yesterday's planet URL after the provider rotates it.
// Coalesce 404s and limit rediscovery: empty sea tiles must not cause a request storm.
export async function refreshVectorTiles(previousUrl) {
  if (refresh) return refresh;
  const current = await vectorTiles();
  if (refresh) return refresh; // another caller may have won while awaiting probe
  if (current.url !== previousUrl || Date.now() - lastRefresh < REFRESH_COOLDOWN) return current;
  lastRefresh = Date.now();
  refresh = discover().then(value => { probe = Promise.resolve(value); return value; })
    .finally(() => { refresh = null; });
  return refresh;
}
export async function setLibertyStyle(map) { await vectorTiles(); map.setStyle(LIBERTY_STYLE); }
