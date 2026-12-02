import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchOSMVectorTiles} from '../src/vendor/opengeoworld/vectortiles.js';

test('truncated map data fails safely instead of producing a bogus world', async()=>{
  const old=globalThis.fetch;
  try {
    globalThis.fetch=async url=>String(url).endsWith('/planet')
      ? new Response(JSON.stringify({tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}))
      : new Response(new Uint8Array([0x1a,0xff,0xff,0xff]));
    await assert.rejects(fetchOSMVectorTiles(31.21439,29.91943,250),/truncated|invalid/);
  } finally {globalThis.fetch=old;}
});
test('oversized map responses are rejected before parsing',async()=>{
  const old=globalThis.fetch;
  try {
    globalThis.fetch=async ()=>new Response('',{headers:{'content-length':String(9*1024*1024)}});
    await assert.rejects(fetchOSMVectorTiles(31.21439,29.91943,250),/too large/);
  } finally {globalThis.fetch=old;}
});
test('oversized streamed response without content length is stopped',async()=>{
  const old=globalThis.fetch;
  try {
    globalThis.fetch=async ()=>new Response(new ReadableStream({start(controller){controller.enqueue(new Uint8Array(8*1024*1024+1));controller.close();}}));
    await assert.rejects(fetchOSMVectorTiles(31.21439,29.91943,250),/too large/);
  } finally {globalThis.fetch=old;}
});
