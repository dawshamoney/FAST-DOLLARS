// Rooh adaptation of OpenGeoWorld: use only the public OpenFreeMap endpoint.
// CARTO now requires a project-specific API key; do not silently use the old keyless fallback.
export const LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
let probe = null;
export function vectorTiles() {
  if (!probe) {
    probe = fetch('https://tiles.openfreemap.org/planet', { signal: AbortSignal.timeout(8000) })
      .then(r => { if (!r.ok) throw new Error(`OpenFreeMap HTTP ${r.status}`); return r.json(); })
      .then(tj => {
        const url = tj.tiles?.[0];
        if (typeof url !== 'string' || !url.startsWith('https://tiles.openfreemap.org/') || !['{z}', '{x}', '{y}'].every(p => url.includes(p))) throw new Error('Invalid OpenFreeMap tile URL');
        return { url, provider: 'openfreemap', label: 'OpenFreeMap' };
      }).catch(error => { probe = null; throw error; });
  }
  return probe;
}
export async function setLibertyStyle(map) { await vectorTiles(); map.setStyle(LIBERTY_STYLE); }
