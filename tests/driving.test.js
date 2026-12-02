import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stepCar,carClear,findCarExit,findCarPlacement} from '../src/driving.js';
const open={blocked:()=>false};
test('accelerates, steers and slows with arcade handling',()=>{
 let c={x:0,z:0,heading:0,speed:0};for(let i=0;i<40;i++)c=stepCar(c,{throttle:1,steering:0},.05,open);
 assert.ok(c.z < -5);assert.ok(c.speed>10);const h=c.heading;
 for(let i=0;i<20;i++)c=stepCar(c,{throttle:1,steering:1},.05,open);
 assert.ok(c.heading<h);let old=c.speed;for(let i=0;i<40;i++)c=stepCar(c,{throttle:0,steering:0},.05,open);assert.ok(c.speed<old);
});
test('whole vehicle stops before obstacles instead of tunnelling',()=>{
 const wall={blocked:(_x,z)=>z < -5};let c={x:0,z:0,heading:0,speed:19};
 for(let i=0;i<30;i++)c=stepCar(c,{throttle:1,steering:0},.05,wall);
 assert.ok(c.z>-3);assert.equal(c.speed,0);assert.equal(carClear(wall,c.x,c.z,c.heading),true);
});
test('only creates and exits a car at safe positions',()=>{
 const car=findCarPlacement(0,0,0,open);assert.ok(car);assert.ok(findCarExit(car,open));
 assert.equal(findCarPlacement(0,0,0,{blocked:()=>true}),null);
 assert.equal(findCarExit(car,{blocked:()=>true}),null);
});
