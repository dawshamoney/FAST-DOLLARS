import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findStreetSpawn} from '../src/spawn.js';
const proj={toLocal:(lat,lon)=>[lon,lat]};
const road=(line,extra={})=>({kind:'road',width:8,line,...extra});
test('prefers the nearest safe sidewalk and looks along its mapped street',()=>{
  const result=findStreetSpawn([road([[10,-40],[10,40]])],proj,{blocked:()=>false});
  assert.ok(result); assert.equal(result.x,0); assert.ok(Math.abs(result.z+5.2)<1e-9); assert.ok(Number.isFinite(result.yaw));
});
test('does not select water, buildings, tunnels or distant roads',()=>{
  assert.equal(findStreetSpawn([road([[200,-40],[200,40]])],proj,{blocked:()=>false}),null);
  assert.equal(findStreetSpawn([road([[10,-40],[10,40]],{tunnel:true})],proj,{blocked:()=>false}),null);
  assert.equal(findStreetSpawn([road([[10,-40],[10,40]])],proj,{blocked:()=>true}),null);
});
test('tries the opposite sidewalk if one side is blocked',()=>{
  const result=findStreetSpawn([road([[0,-40],[0,40]])],proj,{blocked:(_x,z)=>z>0});
  assert.ok(result.z<0);
});
test('only places a character alongside a modelled sidewalk',()=>{
  const r=road([[0,-40],[0,40]],{sides:{left:false,right:true}});
  assert.ok(findStreetSpawn([r],proj,{blocked:()=>false}).z>0);
  assert.equal(findStreetSpawn([road([[0,-40],[0,40]],{sides:{left:false,right:false}})],proj,{blocked:()=>false}),null);
});
