import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bridgeSurface} from '../src/bridge-surface.js';
test('bridge deck height follows its span, but nearby ground is unchanged',()=>{
 const surface=bridgeSurface(()=>0,[{bridge:true,line:[[0,0],[0,100]],deck:[10,20],width:8}]);
 assert.ok(Math.abs(surface(0,50)-15.56)<.0001);
 assert.equal(surface(10,50),0);
});
test('does not use tunnels or non-bridge roads as elevated decks',()=>{
 const surface=bridgeSurface(()=>2,[{bridge:true,tunnel:true,line:[[0,0],[0,10]],deck:[30,30]}]);assert.equal(surface(0,5),2);
});
