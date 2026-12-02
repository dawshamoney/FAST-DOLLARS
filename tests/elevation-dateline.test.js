import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeProjection,fetchElevation} from '../src/vendor/opengeoworld/data.js';
test('terrain requests wrap tile X across the date line',async()=>{
 const originalImage=globalThis.Image,originalDocument=globalThis.document,urls=[];
 const pixels=new Uint8ClampedArray(256*256*4);for(let i=0;i<pixels.length;i+=4){pixels[i]=128;pixels[i+3]=255;}
 globalThis.Image=class {set src(url){if(!url)return;urls.push(url);queueMicrotask(()=>this.onload());}};
 globalThis.document={createElement(){return {getContext(){return {drawImage(){},getImageData(){return {data:pixels}}}}};}};
 try {
  const sample=await fetchElevation(makeProjection(0,179.9999),250,()=>{},15);
  assert.ok(urls.some(x=>/\/15\/32767\//.test(x)));assert.ok(urls.some(x=>/\/15\/0\//.test(x)));
  for(const url of urls){const x=+url.match(/\/15\/(\d+)\//)[1];assert.ok(x>=0 && x<32768);}
  assert.equal(sample(0,180.0001),0);
 } finally {globalThis.Image=originalImage;globalThis.document=originalDocument;}
});
