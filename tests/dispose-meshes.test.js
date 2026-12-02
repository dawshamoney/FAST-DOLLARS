import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {disposeMeshes} from '../src/dispose-meshes.js';

test('replacing a neighbourhood disposes owned canvas textures but preserves shared downloaded maps',()=>{
  const canvas=new THREE.CanvasTexture({}), shared=new THREE.Texture(), normal=new THREE.Texture();
  let canvasDisposed=0,sharedDisposed=0,normalDisposed=0,materialsDisposed=0,geometryDisposed=0;
  canvas.addEventListener('dispose',()=>canvasDisposed++);shared.addEventListener('dispose',()=>sharedDisposed++);normal.addEventListener('dispose',()=>normalDisposed++);
  const material=new THREE.MeshStandardMaterial({map:shared,normalMap:normal});material.emissiveMap=canvas;material.addEventListener('dispose',()=>materialsDisposed++);
  const group=new THREE.Group();for(let i=0;i<2;i++){const g=new THREE.BoxGeometry();g.addEventListener('dispose',()=>geometryDisposed++);group.add(new THREE.Mesh(g,material));}
  disposeMeshes(group);
  assert.equal(canvasDisposed,1);assert.equal(sharedDisposed,0);assert.equal(normalDisposed,0);assert.equal(materialsDisposed,1);assert.equal(geometryDisposed,2);
});
