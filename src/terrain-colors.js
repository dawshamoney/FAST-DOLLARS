import * as THREE from 'three';
import { bbox, inPolygon } from './vendor/opengeoworld/nature.js';
import { buildSpatialIndex } from './spatial-index.js';

// A coarse OSM-based colour indication, not satellite imagery. Areas without
// landcover data are intentionally neutral rather than fabricated as pavement.
export function colorTerrain(mesh, vegetation, proj, radius) {
  const polygons=vegetation.map(p=>{
    const outer=p.outer.map(([lat,lon])=>proj.toLocal(lat,lon));
    return {outer, holes:(p.holes||[]).map(r=>r.map(([lat,lon])=>proj.toLocal(lat,lon))), box:bbox(outer)};
  }).filter(p=>p.outer.length>=3);
  const nearby=buildSpatialIndex(polygons,radius*1.2);
  const positions=mesh.geometry.getAttribute('position');
  const urban=new THREE.Color('#a7a49a'), green=new THREE.Color('#778e69'), colors=new Float32Array(positions.count*3);
  for(let i=0;i<positions.count;i++) {
    const east=positions.getX(i),north=-positions.getZ(i);
    const isGreen=nearby(east,north).some(p=>inPolygon(east,north,p));
    const c=isGreen?green:urban;
    colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b;
  }
  mesh.geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  mesh.material.color.set('#ffffff');mesh.material.vertexColors=true;mesh.material.needsUpdate=true;
}

// Generic subtle aggregate texture. Shared by neighbourhoods and disposed once
// when the scene closes; it does not claim to depict real ground materials.
export function createGroundTexture() {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'), image=ctx.createImageData(256,256);
  let seed=24613;
  for(let i=0;i<image.data.length;i+=4) {
    seed=(seed*1664525+1013904223)>>>0;
    const v=218 + ((seed>>>24)%27);
    image.data[i]=image.data[i+1]=image.data[i+2]=v;image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  // Texture, not CanvasTexture: neighbourhood disposal must not free the shared map.
  const texture=new THREE.Texture(canvas);texture.needsUpdate=true;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(55,55);
  texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
