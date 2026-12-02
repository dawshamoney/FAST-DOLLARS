import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {colorTerrain} from '../src/terrain-colors.js';
test('only mapped vegetation changes the neutral ground colour, including holes',()=>{
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([1,0,-1, 3,0,-3, 9,0,-9],3));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial());
 const vegetation=[{outer:[[0,0],[0,5],[5,5],[5,0]],holes:[[[2,2],[2,4],[4,4],[4,2]]]}];
 colorTerrain(mesh,vegetation,{toLocal:(lat,lon)=>[lon,lat]},250);
 const a=geometry.getAttribute('color');assert.notEqual(a.getY(0),a.getY(1));assert.equal(a.getY(1),a.getY(2));assert.equal(mesh.material.vertexColors,true);
});
