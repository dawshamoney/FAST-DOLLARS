import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSpatialIndex} from '../src/spatial-index.js';
test('broad phase returns every box that overlaps the query margin',()=>{
 const boxes=[];let random=9;const next=()=>((random=(random*1664525+1013904223)>>>0)/2**32);
 for(let i=0;i<400;i++){const x=next()*560-280,y=next()*560-280,w=next()*30,h=next()*30;boxes.push({box:[x,y,x+w,y+h]});}
 const lookup=buildSpatialIndex(boxes,250,.35);
 for(let i=0;i<3000;i++){
   const x=next()*500-250,y=next()*500-250,candidates=new Set(lookup(x,y));
   for(const item of boxes){const [a,b,c,d]=item.box;if(x>=a-.35&&x<=c+.35&&y>=b-.35&&y<=d+.35)assert.ok(candidates.has(item));}
 }
});
