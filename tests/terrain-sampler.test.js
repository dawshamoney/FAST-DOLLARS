import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sampleTilePixels} from '../src/terrain-sampler.js';
test('out-of-coverage elevations use tile edge, not invented sea level',()=>{
 const tile=new Float32Array(65536).fill(125), tiles=new Map([['2/3',tile]]);
 for(const [x,y] of [[511,768],[512,767],[9000,9000],[512.5,768.5]]) assert.equal(sampleTilePixels(tiles,2,2,3,3,x,y),125);
});
test('interpolation remains continuous across adjacent elevation tiles',()=>{
 const a=new Float32Array(65536).fill(100),b=new Float32Array(65536).fill(120), tiles=new Map([['0/0',a],['1/0',b]]);
 assert.equal(sampleTilePixels(tiles,0,1,0,0,255.5,100),110);
 assert.throws(()=>sampleTilePixels(new Map(),0,0,0,0,0,0),/Missing elevation tile/);
});
