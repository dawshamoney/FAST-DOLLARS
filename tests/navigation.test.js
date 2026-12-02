import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNavigation } from '../src/navigation.js';
const proj = { toLocal: (a, b) => [a, b] };
const rectangle = (x0,y0,x1,y1,extra={}) => ({outer:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],holes:[],...extra});
const make = options => createNavigation({ buildings:[], water:[], roads:[], proj, radius:100, ...options });
test('walking does not tunnel through buildings, can slide, and respects the area boundary', () => {
  const n = make({ buildings:[rectangle(2,-5,3,5,{height:10})] });
  assert.ok(n.move(0,0,8,0).x < 2);
  const slide = n.move(0,0,4,4);
  assert.ok(slide.x < 2 && slide.z > 2);
  assert.ok(n.move(98,0,10,0).x < 100);
});
test('flying respects building height and safely refuses a landing on water', () => {
  const n = make({buildings:[rectangle(2,-5,3,5,{height:10})],water:[rectangle(10,-5,20,5)]});
  assert.ok(n.move(0,0,8,0,5,true).x < 2);
  assert.ok(n.move(0,0,8,0,12,true).x > 3);
  assert.equal(n.blocked(15,0,10,true), false);
  assert.equal(n.blocked(15,0), true);
});
test('bridges are walkable over water and enclosed courtyards remain open', () => {
  const building = rectangle(30,-5,40,5,{height:10}); building.holes = [[[32,-2],[38,-2],[38,2],[32,2]]];
  const n = make({buildings:[building],water:[rectangle(10,-5,20,5)],roads:[{bridge:true,width:4,line:[[9,0],[21,0]]}]});
  assert.equal(n.blocked(15,0), false);
  assert.equal(n.blocked(15,4), true);
  assert.equal(n.blocked(35,0), false);
  assert.equal(n.blocked(32.1,0), true);
  assert.notEqual(n.nearestFree(35,4), null);
});

test('third-person camera stops before a building and can see over low walls', () => {
  const n = make({ buildings:[rectangle(2,-5,3,5,{height:10})] });
  assert.ok(n.cameraDistance(0,0,1.4,1,0,0,8,()=>0) < 2);
  assert.equal(n.cameraDistance(0,0,12,1,0,0,8,()=>0), 8);
});

test('indexed collision agrees with brute-force rectangles across a dense neighbourhood',()=>{
  let seed=98;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
  const buildings=[];
  for(let i=0;i<350;i++){
    const x=random()*450-225, n=random()*450-225, w=2+random()*12, h=2+random()*12;
    buildings.push({outer:[[n,x],[n,x+w],[n+h,x+w],[n+h,x]],holes:[],height:10});
  }
  const proj={toLocal:(lat,lon)=>[lon,lat]};
  const nav=createNavigation({buildings,water:[],roads:[],proj,radius:250});
  for(let i=0;i<5000;i++){
    const x=random()*480-240,n=random()*480-240;
    const expected=Math.hypot(x,n)>=249.65 || buildings.some(({outer})=>{
      const minX=outer[0][1],maxX=outer[1][1],minN=outer[0][0],maxN=outer[2][0];
      const dx=Math.max(minX-x,0,x-maxX),dn=Math.max(minN-n,0,n-maxN);
      return dx*dx+dn*dn<.35*.35;
    });
    assert.equal(nav.blocked(x,-n),expected);
  }
});
