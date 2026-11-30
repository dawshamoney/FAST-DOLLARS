import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshUrl, installChunkRecovery} from '../src/recovery.js';

test('a fresh URL keeps existing query and fragment', () => {
  const url = new URL(freshUrl('https://example.com/FAST-DOLLARS/?a=one#about', 123));
  assert.equal(url.pathname, '/FAST-DOLLARS/');
  assert.equal(url.searchParams.get('a'), 'one');
  assert.equal(url.searchParams.get('rooh_reload'), '123');
  assert.equal(url.hash, '#about');
});

test('a failed dynamic chunk gets one cache-busted reload, never an endless loop', () => {
  let handler, target, prevented = 0; const memory = new Map();
  const win = {location:{href:'https://example.com/FAST-DOLLARS/#about',replace: u => target=u},sessionStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},addEventListener:(_type,fn)=>handler=fn,removeEventListener:()=>{}};
  installChunkRecovery(win);
  handler({preventDefault:()=>prevented++});
  assert.match(target, /rooh_reload=/); assert.match(target, /#about$/); assert.equal(prevented,1);
  target = null; handler({preventDefault:()=>prevented++});
  assert.equal(target,null); assert.equal(prevented,1);
});

test('when session storage is unavailable recovery falls through to the error boundary', () => {
  let handler, prevented = false, reloaded = false; const oldLog=console.error; console.error=()=>{};
  try {
    installChunkRecovery({location:{href:'https://example.com/',replace:()=>reloaded=true},sessionStorage:{getItem:()=>{throw new Error('denied')}},addEventListener:(_type,fn)=>handler=fn});
    handler({preventDefault:()=>prevented=true});
    assert.equal(prevented,false); assert.equal(reloaded,false);
  } finally { console.error=oldLog; }
});
