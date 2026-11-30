// Diagnostic only: small, fixed sample around Bibliotheca Alexandrina, not user locations.
// OpenFreeMap/OpenMapTiles data © OpenStreetMap contributors (ODbL); retained briefly as a CI artifact.
import { mkdir, writeFile } from 'node:fs/promises';
const lat = 31.20889, lon = 29.90917, radius = 250, z = 14;
const d = radius * 1.15 / 111320, dl = d / Math.cos(lat * Math.PI / 180);
const x = lng => (lng + 180) / 360 * 2 ** z;
const y = lat => (1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z;
const res = await fetch('https://tiles.openfreemap.org/planet', {signal: AbortSignal.timeout(15000)});
if (!res.ok) throw new Error(`TileJSON HTTP ${res.status}`);
const json = await res.json();
const template = json.tiles?.[0];
if (typeof template !== 'string' || !template.startsWith('https://tiles.openfreemap.org/') || !['{z}', '{x}', '{y}'].every(p => template.includes(p))) throw new Error('Unexpected tile template');
await mkdir('map-diagnostic', {recursive: true});
await writeFile('map-diagnostic/metadata.json', JSON.stringify({lat, lon, radius, template}, null, 2));
for (let tx = Math.floor(x(lon - dl)); tx <= Math.floor(x(lon + dl)); tx++) {
  for (let ty = Math.floor(y(lat + d)); ty <= Math.floor(y(lat - d)); ty++) {
    const url = template.replace('{z}', z).replace('{x}', tx).replace('{y}', ty);
    const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error(`tile ${z}/${tx}/${ty}: HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    await writeFile(`map-diagnostic/${z}-${tx}-${ty}.pbf`, bytes);
    console.log(`saved ${z}/${tx}/${ty}: ${bytes.length} bytes`);
  }
}
