import * as THREE from 'three';
import { solarPosition } from './daylight.js';

// A locally simulated sky and approximate solar lighting, not a live weather feed.
export function createEnvironment(scene) {
  const hemisphere = new THREE.HemisphereLight('#e3efff', '#838075', 1.5);
  const sun = new THREE.DirectionalLight('#fff0dc', 2);
  scene.add(hemisphere, sun);
  scene.fog = new THREE.Fog('#b5c9d7', 300, 850);
  const uniforms = {
    sunDirection: {value:new THREE.Vector3(0,1,0)}, daylight:{value:1}, time:{value:0}
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 40, 24), new THREE.ShaderMaterial({
    uniforms, side:THREE.BackSide, depthWrite:false, fog:false,
    vertexShader:`varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader:`varying vec3 vDir; uniform vec3 sunDirection; uniform float daylight; uniform float time;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 d=normalize(vDir); float elevation=max(d.y,0.0);
        vec3 day=mix(vec3(.69,.78,.82),vec3(.24,.48,.70),pow(elevation,.55));
        vec3 night=mix(vec3(.09,.12,.18),vec3(.012,.025,.065),pow(elevation,.5));
        vec3 c=mix(night,day,daylight);
        float sunDisk=pow(max(dot(d,sunDirection),0.0),700.0);
        float glow=pow(max(dot(d,sunDirection),0.0),8.0);
        c += daylight*(vec3(1.0,.66,.35)*glow*.18 + vec3(1.0,.88,.67)*sunDisk*.8);
        vec2 uv=d.xz / max(.2,d.y+.4)*4.0 + vec2(time*.001,0.0);
        float clouds=smoothstep(.56,.76,noise(uv)+.32*noise(uv*2.2));
        c=mix(c,vec3(.85,.88,.88), clouds*.16*daylight*smoothstep(.02,.18,d.y));
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled = false; scene.add(sky);
  function update(date, lat, lon, camera, seconds) {
    const p = solarPosition(date, lat, lon);
    const day = THREE.MathUtils.smoothstep(p.up, -.12, .14);
    const direction = uniforms.sunDirection.value.set(p.east,p.up,-p.north).normalize();
    uniforms.daylight.value = day; uniforms.time.value = seconds;
    sky.position.copy(camera.position);
    sun.position.copy(direction).multiplyScalar(300);
    sun.intensity = .05 + day * 2.0;
    hemisphere.intensity = .65 + day * 1.05;
    hemisphere.color.set(day > .15 ? '#e4efff' : '#7086b3');
    scene.fog.color.set(day > .15 ? '#b4c7d1' : '#182438');
  }
  return { update, dispose() { scene.remove(sky, sun, hemisphere); sky.geometry.dispose(); sky.material.dispose(); } };
}

// Ripples are decorative and do not claim to represent live sea conditions.
export function animateWater(group, timeUniform) {
  group.traverse(mesh => {
    if (mesh.name !== 'water' || !mesh.material?.isMeshStandardMaterial) return;
    const material = mesh.material;
    material.color.set('#347e91'); material.roughness = .22; material.metalness = .12;
    material.onBeforeCompile = shader => {
      shader.uniforms.roohWaterTime = timeUniform;
      shader.vertexShader = 'varying vec3 roohWaterPosition;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nroohWaterPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = 'uniform float roohWaterTime; varying vec3 roohWaterPosition;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float rippleA = sin(roohWaterPosition.x * .38 + roohWaterPosition.z * .22 + roohWaterTime * .9);
        float rippleB = sin(roohWaterPosition.x * -.22 + roohWaterPosition.z * .53 + roohWaterTime * .65);
        normal = normalize(normal + vec3(rippleA * .055, rippleB * .055, 0.0));`);
    };
    material.customProgramCacheKey = () => 'rooh-animated-water-v1';
    material.needsUpdate = true;
  });
}
