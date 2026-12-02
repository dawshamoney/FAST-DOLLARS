import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeProjection} from '../src/vendor/opengeoworld/data.js';
import {createElevationFrame} from '../src/elevation-frame.js';
test('adjacent streamed areas share the same height datum',()=>{
 const frame=createElevationFrame(), p=makeProjection(30,30), q=makeProjection(30.001,30);
 const elev=(lat,lon)=>100+(lat-30)*10000+(lon-30)*10000;
 const ground1=frame(elev,p),ground2=frame(elev,q);
 const [e,n]=p.toLocal(30.001,30);assert.ok(Math.abs(ground1(e,n)-ground2(0,0))<1e-7);
 assert.equal(frame(null,q)(1,2),0);
});
test('local elevation spikes are softened, not silently reported as raw measurement',()=>{
 const frame=createElevationFrame(),p=makeProjection(0,0);
 const spike=(lat,lon)=>Math.abs(lat)<1e-6&&Math.abs(lon)<1e-6?40:0;
 const ground=frame(spike,p);
 // Datum is the smoothed centre, 10 m, rather than the 40 m spike.
 assert.ok(Math.abs(ground(0,0))<1e-9);
 assert.ok(Math.abs(ground(100,100)+10)<1e-9);
});
