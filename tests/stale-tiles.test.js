import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fetchOSMVectorTiles } from '../src/vendor/opengeoworld/vectortiles.js';

test('rotated tile URL is rediscovered and retried once after 404', async () => {
  const original = globalThis.fetch, bytes = await readFile(new URL('./fixtures/road.pbf', import.meta.url));
  let discoveries=0, old=0, fresh=0;
  try {
    globalThis.fetch = async url => {
      url = String(url);
      if (url === 'https://tiles.openfreemap.org/planet') {
        discoveries++;
        return new Response(JSON.stringify({tiles:[`https://tiles.openfreemap.org/${discoveries===1?'old':'new'}/{z}/{x}/{y}.pbf`]}),{status:200});
      }
      if (url.includes('/old/')) { old++; return new Response('',{status:404}); }
      if (url.includes('/new/')) { fresh++; return new Response(bytes,{status:200}); }
      throw Error('unexpected URL '+url);
    };
    const data=await fetchOSMVectorTiles(31.21439,29.91943,250);
    assert.ok(data.roads.length>0); assert.equal(discoveries,2); assert.ok(old>0); assert.equal(fresh, old, 'all concurrent 404s must retry the new URL');
  } finally { globalThis.fetch=original; }
});

test('empty 404 tiles do not continuously rediscover the same planet', async () => {
  const original=globalThis.fetch; let discoveries=0;
  try {
    globalThis.fetch = async url => {
      if (String(url).endsWith('/planet')) { discoveries++; return new Response(JSON.stringify({tiles:['https://tiles.openfreemap.org/new/{z}/{x}/{y}.pbf']}),{status:200}); }
      return new Response('',{status:404});
    };
    const data=await fetchOSMVectorTiles(31.21439,29.91943,250);
    assert.equal(data.roads.length,0); assert.equal(discoveries,0); // within cooldown from previous test
  } finally { globalThis.fetch=original; }
});
