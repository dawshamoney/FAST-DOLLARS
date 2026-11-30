import { test } from 'node:test';
import assert from 'node:assert/strict';

// The live service is intentionally not contacted in the test suite.
test('OpenFreeMap discovery retries failure and rejects foreign tile URLs', async () => {
  const { vectorTiles } = await import('../src/vendor/opengeoworld/basemap.js');
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async url => {
      assert.equal(url, 'https://tiles.openfreemap.org/planet');
      calls++;
      if (calls === 1) return { ok: false, status: 503 };
      if (calls === 2) return { ok: true, json: async () => ({ tiles: ['https://other.example/{z}/{x}/{y}.pbf'] }) };
      return { ok: true, json: async () => ({ tiles: ['https://tiles.openfreemap.org/planet/v1/{z}/{x}/{y}.pbf'] }) };
    };
    await assert.rejects(vectorTiles(), /503/);
    await assert.rejects(vectorTiles(), /Invalid/);
    assert.equal((await vectorTiles()).provider, 'openfreemap');
    await vectorTiles();
    assert.equal(calls, 3);
  } finally { globalThis.fetch = original; }
});
