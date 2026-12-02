import {tr, useLanguage} from './language.jsx';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Globe2, LogOut, Footprints, Wind, Plus, Minus, Eye, UserRound, FastForward, CarFront } from 'lucide-react';
import { makeProjection, fetchElevation } from './vendor/opengeoworld/data.js';
import { fetchOSMVectorTiles, VECTOR_TILES_ATTRIBUTION } from './vendor/opengeoworld/vectortiles.js';
import { buildModel } from './vendor/opengeoworld/mesh.js';
import { createNavigation } from './navigation.js';
import { findStreetSpawn } from './spawn.js';
import { stepCar, carClear, findCarPlacement, findCarExit } from './driving.js';
import { createElevationFrame } from './elevation-frame.js';
import { colorTerrain, createGroundTexture } from './terrain-colors.js';
import { disposeMeshes } from './dispose-meshes.js';
import { createEnvironment, animateWater } from './environment.js';
import { loadFacadeLibrary } from './vendor/opengeoworld/facades.js';

const EarthExplorer = lazy(() => import('./earth.jsx'));
const CityMap = lazy(() => import('./city-map.jsx'));
const RADIUS = 250; // The currently loaded neighbourhood; new neighbourhoods replace it as you move.
const STREAM_DISTANCE = 100;
const STREAM_RETRY_MS = 12000;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));


function renderCity(canvas, initialData, state, appearance, loadNeighbourhood) {
  let data = initialData, streaming = false, disposed = false, retryAt = 0, chunks = 1;
  const scene = new THREE.Scene();
  const environment = createEnvironment(scene), waterTime = {value:0};
  const assetRoot = `${import.meta.env.BASE_URL}assets/world/`, groundTexture = createGroundTexture();
  const dressNeighbourhood = area => { animateWater(area.group, waterTime); const terrain=area.group.getObjectByName('terrain'); if(terrain) { terrain.material.map=groundTexture; terrain.material.needsUpdate=true; } };
  dressNeighbourhood(data); scene.add(data.group);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 1500);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const local = new THREE.Group(); scene.add(local);
  local.position.set(data.spawn.x, data.spawn.y - 1, data.spawn.z);
  // Approximate soft contact shadows, not live sunlight or real-world objects.
  const shadowCanvas=document.createElement('canvas'); shadowCanvas.width=shadowCanvas.height=128;
  const shadowContext=shadowCanvas.getContext('2d'), radial=shadowContext.createRadialGradient(64,64,1,64,64,64);
  radial.addColorStop(0,'rgba(0,0,0,.7)');radial.addColorStop(.55,'rgba(0,0,0,.3)');radial.addColorStop(1,'rgba(0,0,0,0)');
  shadowContext.fillStyle=radial;shadowContext.fillRect(0,0,128,128);
  const shadowTexture=new THREE.CanvasTexture(shadowCanvas);
  const makeShadow=(width,length)=>{const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,length),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,opacity:.55}));mesh.rotation.x=-Math.PI/2;scene.add(mesh);return mesh;};
  const personShadow=makeShadow(1.4,1.4),carShadow=makeShadow(3.3,5.4);carShadow.visible=false;
  // An inexpensive fallback remains usable if the larger character cannot be loaded.
  const fallback = new THREE.Mesh(new THREE.CapsuleGeometry(.23, .9, 4, 8), new THREE.MeshStandardMaterial({color: appearance.outfit})); fallback.position.y = .8; local.add(fallback);
  let mixer, idle, walk, run, current;
  new GLTFLoader().load(`${import.meta.env.BASE_URL}assets/world/survivor.glb`, gltf => {
    if (disposed) { disposeMeshes(gltf.scene); return; }
    local.remove(fallback); disposeMeshes(fallback);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, colors = [];
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = Math.abs(p.getX(i)); const c = new THREE.Color(y > .65 || x > .78 ? appearance.skin : y > -.1 ? appearance.outfit : '#323e52'); colors.push(c.r, c.g, c.b); }
      o.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); o.material.color.set('#fff'); o.material.vertexColors = true; o.material.roughness = .9;
    });
    local.add(gltf.scene); mixer = new THREE.AnimationMixer(gltf.scene);
    const idleClip = gltf.animations.find(c => c.name === 'Idle_Loop'), walkClip = gltf.animations.find(c => c.name === 'Walk_Loop');
    if (idleClip) idle = mixer.clipAction(idleClip); if (walkClip) walk = mixer.clipAction(walkClip); const runClip = gltf.animations.find(c => c.name === 'Jog_Fwd_Loop'); if (runClip) run = mixer.clipAction(runClip); current = idle; current?.play();
  }, undefined, () => console.warn('Character model unavailable; using the fallback.'));

  state.canLand = () => !data.navigation.blocked(local.position.x, local.position.z);
  state.currentPlace = () => {
    const [lat, lng] = data.proj.toLatLon(local.position.x, -local.position.z);
    return { name: tr("موقعك الحالي"), lat, lng };
  };
  const keys = state.keys; let yaw = data.initialYaw || 0, pitch = .28, distance = 8, dragging = false, pointerX = 0, pointerY = 0, frame, last = performance.now(), lastReport = 0, metresWalked = 0;
  let car = null, carModel = null, carWheels = [];
  const carRoot = new THREE.Group(); carRoot.visible = false; scene.add(carRoot);
  const disposeCarTextures = root => { const textures=new Set(); root.traverse(o => { for(const m of (Array.isArray(o.material) ? o.material : [o.material])) for(const value of Object.values(m || {})) if(value?.isTexture) textures.add(value); }); textures.forEach(t => t.dispose()); };
  function loadCar() {
    // A fallback keeps the control usable while the CC0 model loads.
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9,1,4.1), new THREE.MeshStandardMaterial({color:'#395b6b',roughness:.45,metalness:.2})); body.position.y=.65; carRoot.add(body);
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(`${assetRoot}vehicle/generic-sedan.glb`, gltf => {
      if(disposed) {disposeCarTextures(gltf.scene); disposeMeshes(gltf.scene); return;}
      carRoot.remove(body); disposeMeshes(body); carModel=gltf.scene;
      // This converted pack also contains four loose display wheels; hide them.
      const root = carModel.getObjectByName('RootNode');
      root?.children.forEach(o => { if(!o.name.startsWith('Wheel_A')) return; if(Math.abs(o.position.x)>2000) o.visible=false; else carWheels.push(o); });
      carModel.updateMatrixWorld(true);
      const bounds=new THREE.Box3();
      carModel.traverse(o => { if(!o.isMesh || !o.visible || o.parent?.visible === false) return; bounds.expandByObject(o); });
      const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      const scale=Math.min(1.9/size.x,4.1/size.z);
      if(Number.isFinite(scale) && scale>0) {carModel.scale.setScalar(scale);carModel.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);}
      carRoot.add(carModel); canvas.dataset.carModel='ready'; canvas.dataset.carWheels=String(carWheels.length);
    },undefined,()=>console.warn('Vehicle model unavailable; using the fallback.'));
  }
  state.toggleVehicle = () => {
    if(state.paused) return;
    if(state.flying) { state.onHint?.(tr("اهبط أولًا قبل استخدام السيارة.")); return; }
    if(state.driving) {
      if(Math.abs(car.speed)>1.5) { state.onHint?.(tr("اهدأ أو توقف قبل النزول من السيارة.")); return; }
      const exit=findCarExit(car,data.navigation);
      if(!exit) {state.onHint?.(tr("لا يوجد مكان آمن للنزول هنا."));return;}
      state.driving=false;car.speed=0;local.position.x=exit.x;local.position.z=exit.z;
      local.position.y=data.ground(exit.x,-exit.z);state.onCar?.('parked');state.onSpeed?.(0);return;
    }
    if(!car || Math.hypot(car.x-local.position.x,car.z-local.position.z)>7) {
      const placement=findCarPlacement(local.position.x,local.position.z,yaw,data.navigation);
      if(!placement) { state.onHint?.(tr("لا يوجد مكان آمن للسيارة هنا؛ جرّب قرب طريق واسع.")); return; }
      car=placement;carRoot.visible=true;if(!carRoot.children.length)loadCar();state.onCar?.('parked');
      state.onHint?.(tr("السيارة بجوارك. اضغط اركب السيارة."));return;
    }
    if(!carClear(data.navigation,car.x,car.z,car.heading)) {state.onHint?.(tr("المكان حول السيارة غير آمن."));return;}
    state.driving=true;state.firstPerson=false;state.onFirstPerson?.(false);yaw=car.heading;pitch=.28;distance=Math.max(distance,11);
    local.position.x=car.x;local.position.z=car.z;state.onCar?.('driving');state.onHint?.(tr("استخدم الأسهم للقيادة والتوجيه."));
  };
  camera.position.set(local.position.x, local.position.y + 4, local.position.z + distance);
  const down = e => { if (e.button !== 0) return; dragging = true; pointerX = e.clientX; pointerY = e.clientY; canvas.setPointerCapture(e.pointerId); };
  const move = e => { if (!dragging) return; yaw -= (e.clientX - pointerX) * .006; pitch = clamp(pitch + (e.clientY - pointerY) * .005, state.firstPerson ? -1.05 : .08, 1.15); pointerX = e.clientX; pointerY = e.clientY; };
  const up = () => { dragging = false; };
  const wheel = e => { e.preventDefault(); distance = clamp(distance + e.deltaY * .01, 4, 18); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false });
  const resize = () => { const { width, height } = canvas.getBoundingClientRect(); if (!width || !height) return; camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); };
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  const cameraTarget = new THREE.Vector3();
  function tick(now) {
    frame = requestAnimationFrame(tick); const dt = Math.min((now - last) / 1000, .05); last = now; if (state.paused) return;
    if (state.zoomDelta) { distance = clamp(distance + state.zoomDelta, 3, 18); state.zoomDelta = 0; }
    const dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    const dz = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
    const navigation = data.navigation;
    if (state.flying) { const altitude = clamp(state.altitude + ((keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0)) * dt * 8, 2, 85); if (!navigation.blocked(local.position.x, local.position.z, altitude, true)) state.altitude = altitude; }
    if (state.driving && car) {
      const before=car; car=stepCar(car,{throttle:-dz,steering:dx},dt,navigation);
      metresWalked += Math.hypot(car.x-before.x,car.z-before.z);
      local.position.x=car.x;local.position.z=car.z;yaw=car.heading;
      for(const wheel of carWheels) wheel.rotateX(car.speed * dt / .31);
    } else if (dx || dz) {
      const len = Math.hypot(dx, dz), vx = (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / len, vz = (-dx * Math.sin(yaw) + dz * Math.cos(yaw)) / len;
      const speed = state.flying ? (keys.has('shift') ? 18 : 12) : (keys.has('shift') ? 7.5 : 4.5), nx = local.position.x + vx * dt * speed, nz = local.position.z + vz * dt * speed;
      const next = navigation.move(local.position.x, local.position.z, nx - local.position.x, nz - local.position.z, state.flying ? state.altitude : 0, state.flying);
      metresWalked += Math.hypot(next.x - local.position.x, next.z - local.position.z);
      local.position.x = next.x; local.position.z = next.z;
      local.rotation.y = Math.atan2(vx, vz);
    }
    personShadow.visible=!state.driving;
    personShadow.position.set(local.position.x,data.ground(local.position.x,-local.position.z)+.18,local.position.z);
    personShadow.material.opacity=state.flying?Math.max(.08,.55-state.altitude*.025):.55;
    if(car) {
      carShadow.visible=Math.hypot(car.x,car.z)<RADIUS+10;
      carShadow.position.set(car.x,data.ground(car.x,-car.z)+.18,car.z);carShadow.rotation.z=-car.heading;
      carRoot.visible = Math.hypot(car.x,car.z) < RADIUS + 10;
      carRoot.position.set(car.x,data.ground(car.x,-car.z),car.z); carRoot.rotation.y=car.heading;
    }
    const targetY = data.ground(local.position.x, -local.position.z) + (state.flying ? state.altitude : 0);
    local.position.y += (targetY - local.position.y) * Math.min(dt * 5, 1);
    if (state.firstPerson) {
      camera.position.set(local.position.x, local.position.y + 1.6, local.position.z);
      const lookPitch = pitch - .28;
      camera.lookAt(local.position.x - Math.sin(yaw) * Math.cos(lookPitch), local.position.y + 1.6 - Math.sin(lookPitch), local.position.z - Math.cos(yaw) * Math.cos(lookPitch));
      local.visible = false;
    } else {
      pitch = clamp(pitch, .08, 1.15);
      const dirX = Math.sin(yaw) * Math.cos(pitch), dirY = Math.sin(pitch), dirZ = Math.cos(yaw) * Math.cos(pitch);
      const safeDistance = navigation.cameraDistance(local.position.x, local.position.z, local.position.y + 1.4, dirX, dirY, dirZ, distance, data.ground);
      cameraTarget.set(local.position.x + dirX * safeDistance, local.position.y + 1.4 + dirY * safeDistance, local.position.z + dirZ * safeDistance);
      camera.position.copy(cameraTarget); camera.lookAt(local.position.x, local.position.y + 1.4, local.position.z);
      local.visible = !state.driving && safeDistance > 1.5;
    }
    if (mixer) { mixer.update(dt); const next = dx || dz ? (keys.has('shift') && !state.flying ? run || walk : walk) : idle; if (next && next !== current) { next.reset().fadeIn(.2).play(); current?.fadeOut(.2); current = next; } }
    if (now - lastReport > 250) {
      lastReport = now;
      const [lat, lon] = data.proj.toLatLon(local.position.x, -local.position.z);
      canvas.dataset.position = `${local.position.x.toFixed(2)},${local.position.z.toFixed(2)}`;
      canvas.dataset.geographic = `${lat.toFixed(6)},${lon.toFixed(6)}`;
      canvas.dataset.neighbourhoods = String(chunks);
      canvas.dataset.vehicle = state.driving ? 'driving' : car ? 'parked' : 'none';
      canvas.dataset.surfaceY = data.ground(local.position.x,-local.position.z).toFixed(3);
      canvas.dataset.actorY = local.position.y.toFixed(3);
      if(state.driving) state.onSpeed?.(Math.round(Math.abs(car.speed)*3.6));
      state.onDistance?.(Math.floor(metresWalked));
      // One request at a time, retry slowly on failure; the old collision boundary stays active.
      if (!streaming && now >= retryAt && Math.hypot(local.position.x, local.position.z) > STREAM_DISTANCE) {
        if (Math.abs(lat) >= 84.9) { state.onStream?.(tr("حدود التغطية الحالية قرب القطب")); retryAt = now + STREAM_RETRY_MS; }
        else {
          streaming = true; state.onStream?.(tr("جارٍ تحميل المنطقة التالية…"));
          loadNeighbourhood(lat, lon).then(next => {
            if (disposed) { disposeMeshes(next.group); return; }
            const [currentLat, currentLon] = data.proj.toLatLon(local.position.x, -local.position.z);
            const [x, north] = next.proj.toLocal(currentLat, currentLon);
            const z = -north;
            // Never teleport the player or replace collision data under their feet.
            if (next.navigation.blocked(x, z, state.flying ? state.altitude : 0, state.flying) || (state.driving && !carClear(next.navigation,x,z,car.heading))) {
              disposeMeshes(next.group); throw new Error('new neighbourhood does not contain a safe player position');
            }
            const old = data;
            if(car) { const [carLat,carLon]=old.proj.toLatLon(car.x,-car.z); const [carX,carNorth]=next.proj.toLocal(carLat,carLon); car.x=carX;car.z=-carNorth; }
            scene.remove(old.group); data = next;
            local.position.x = x; local.position.z = z;
            local.position.y = next.ground(x, -z) + (state.flying ? state.altitude : 0);
            dressNeighbourhood(next); scene.add(next.group); disposeMeshes(old.group); chunks++;
            state.onStats?.(next.stats); state.onStream?.('');
          }).catch(error => {
            if (disposed) return;
            console.warn('Could not stream next neighbourhood', error);
            retryAt = performance.now() + STREAM_RETRY_MS;
            state.onStream?.(tr("تعذّر تحميل المنطقة التالية؛ سنحاول مجددًا."));
          }).finally(() => { streaming = false; });
        }
      }
    }
    waterTime.value = now / 1000;
    const [sunLat, sunLon] = data.proj.toLatLon(local.position.x, -local.position.z);
    environment.update(new Date(), sunLat, sunLon, camera, now / 1000);
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(tick);
  return () => { disposed = true; state.toggleVehicle = null; state.canLand = null; state.currentPlace = null; if(carModel) disposeCarTextures(carModel); cancelAnimationFrame(frame); observer.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); environment.dispose(); disposeMeshes(scene); groundTexture.dispose(); renderer.dispose(); };
}

export default function RealWorld({ destination, appearance, onExit, onTravel }) {
  useLanguage();
  const canvas = useRef(null);
  const state = useRef({keys: new Set(), flying: false, altitude: 14, paused: false});
  const [status, setStatus] = useState(tr("نحمّل بيانات الشوارع والمباني للمنطقة المختارة…"));
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [walked, setWalked] = useState(0);
  const [streamStatus, setStreamStatus] = useState('');
  state.current.onDistance = setWalked;
  state.current.onStream = setStreamStatus;
  state.current.onStats = setStats;
  const [attempt, setAttempt] = useState(0);
  const [flying, setFlying] = useState(false);
  const [carStatus, setCarStatus] = useState('none');
  const [carSpeed, setCarSpeed] = useState(0);
  state.current.onCar = setCarStatus;
  state.current.onSpeed = setCarSpeed;
  const [firstPerson, setFirstPerson] = useState(false);
  state.current.onFirstPerson = setFirstPerson;
  const [earth, setEarth] = useState(false);
  const [overview, setOverview] = useState(false);
  const [overviewPlace, setOverviewPlace] = useState(null);
  const [hint, setHint] = useState('');
  const hintTimer = useRef(null);
  state.current.onHint = message => { setHint(message); clearTimeout(hintTimer.current); hintTimer.current = setTimeout(() => setHint(''), 3500); };
  const toggleView = () => { if(state.current.driving) return; state.current.firstPerson = !state.current.firstPerson; setFirstPerson(state.current.firstPerson); };
  const toggleFlight = () => {
    const s = state.current;
    if(s.driving) { s.onHint?.(tr("انزل من السيارة أولًا.")); return; }
    if (s.flying && !s.canLand?.()) {
      setHint(tr("لا يمكن الهبوط هنا؛ ابتعد عن الماء والمباني أولًا."));
      clearTimeout(hintTimer.current); hintTimer.current = setTimeout(() => setHint(''), 3500);
      return;
    }
    s.flying = !s.flying; setFlying(s.flying); setHint('');
  };

  useEffect(() => {
    const s = state.current; let canceled = false, dispose = null;
    s.keys.clear(); s.flying = false; s.driving = false; setCarStatus('none'); setCarSpeed(0); s.firstPerson = false; setFirstPerson(false); s.altitude = 14; s.paused = false; s.zoomDelta = 0; setFlying(false); setError(''); setStats(null); setWalked(0); setStreamStatus('');
    setStatus(tr("نحمّل بيانات الشوارع والمباني للمنطقة المختارة…"));
    const elevationFrame = createElevationFrame();
    const loadNeighbourhood = async (lat, lon) => {
      const proj = makeProjection(lat, lon);
      let timeout;
      const elevation = Promise.race([fetchElevation(proj, RADIUS, () => {}), new Promise((_, reject) => timeout = setTimeout(() => reject(new Error('terrain timeout')), 8000))]).catch(() => null).finally(() => clearTimeout(timeout));
      const [osm, elev, facades] = await Promise.all([fetchOSMVectorTiles(lat, lon, RADIUS), elevation, loadFacadeLibrary()]);
      if (canceled) throw new Error('scene closed');
      if (!osm.buildings.length && !osm.roads.length && !osm.water.length) throw new Error('no-data');
      const ground = elevationFrame(elev, proj);
      const model = buildModel({ buildings: osm.buildings, proj, ground, radius: RADIUS, nature: { water: osm.water, vegetation: osm.vegetation, trees: [], rows: [] }, roads: osm.roads, rails: osm.rails, facades, terrainRes: 128, terrainShelves: false });
      const terrainMesh = model.group.getObjectByName('terrain');
      if (terrainMesh) colorTerrain(terrainMesh, osm.vegetation, proj, RADIUS);
      const navigation = createNavigation({ buildings: osm.buildings, water: osm.water, roads: osm.roads, proj, radius: RADIUS });
      return { ...model, proj, ground: model.terrainHeight, navigation, roads: osm.roads, stats: { buildings: model.count, roads: model.roadCount, water: model.water.length, hasElevation: !!elev, attribution: VECTOR_TILES_ATTRIBUTION } };
    };
    (async () => {
      try {
        const data = await loadNeighbourhood(destination.lat, destination.lng);
        if (canceled) { disposeMeshes(data.group); return; }
        const street = findStreetSpawn(data.roads, data.proj, data.navigation);
        const safe = destination.precise ? data.navigation.nearestFree(0, 0) : (street || data.navigation.nearestFree(data.spawn.x, data.spawn.z));
        data.initialYaw = street?.yaw || 0;
        if (!safe) { disposeMeshes(data.group); throw new Error('no-spawn'); }
        data.spawn = { ...data.spawn, ...safe, y: data.ground(safe.x, -safe.z) + 1 };
        dispose = renderCity(canvas.current, data, s, appearance, loadNeighbourhood);
        setStats(data.stats);
        setStatus('');
      } catch (e) { console.error('Unable to build the geographic scene', e); if (!canceled) { setStatus(''); setError(e.message === 'no-data' ? tr("لا توجد بيانات كافية لهذا الموضع. جرّب نقطة أخرى على اليابسة أو قرب الساحل.") : e.message === 'no-spawn' ? tr("لم نجد نقطة آمنة للبدء هنا. جرّب نقطة أخرى على اليابسة أو قرب الساحل.") : /webgl|graphics context/i.test(e.message) ? tr("المتصفح لم يتمكن من تشغيل الرسومات ثلاثية الأبعاد. جرّب متصفحًا أحدث أو جهازًا آخر.") : tr("لم نتمكن من جلب بيانات المكان. قد تكون خدمة الخرائط غير متاحة أو محجوبة؛ تحقق من الاتصال ثم حاول مرة أخرى.")); } }
    })();
    const keyDown = e => { if (s.paused || ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return; const key = e.key.toLowerCase(); if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key)) e.preventDefault(); if (key === ' ' && !e.repeat) { if (s.canLand) toggleFlight(); } else if (key === 'v' && !e.repeat) toggleView(); else if (key === 'f' && !e.repeat) s.toggleVehicle?.(); else s.keys.add(key); };
    const keyUp = e => s.keys.delete(e.key.toLowerCase()), blur = () => s.keys.clear();
    const currentCanvas = canvas.current;
    const contextLost = e => { e.preventDefault(); s.paused = true; s.keys.clear(); setStatus(''); setStats(null); setError(tr("المتصفح أوقف الرسومات ثلاثية الأبعاد. حاول إعادة تشغيل المشهد أو افتحه من متصفح أو جهاز آخر.")); };
    currentCanvas?.addEventListener('webglcontextlost', contextLost);
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', blur);
    return () => { canceled = true; clearTimeout(hintTimer.current); currentCanvas?.removeEventListener('webglcontextlost', contextLost); dispose?.(); s.keys.clear(); window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', blur); };
  }, [destination, appearance, attempt]);

  const moveButton = (key, Icon, label) => <button aria-label={label} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); state.current.keys.add(key); }} onPointerUp={() => state.current.keys.delete(key)} onPointerCancel={() => state.current.keys.delete(key)} onLostPointerCapture={() => state.current.keys.delete(key)}><Icon size={19}/></button>;
  return <div className="world-screen real-world" dir={document.documentElement.dir}>
    <canvas className="world-canvas" ref={canvas} aria-label={tr("منطقة ثلاثية الأبعاد من بيانات الخرائط")}/>
    <div className="world-top"><button className="world-brand" onClick={onExit}><span className="brand-mark">✦</span><span>{tr("رُوح")}<small>ROOH WORLD</small></span></button><div className="world-top-center">{tr(destination.name)} <span className="world-beta">{tr("منطقة تجريبية")}</span></div><button className="exit-button" onClick={onExit} aria-label={tr("العودة للوادي")}><LogOut size={16}/><span>{tr("العودة للوادي")}</span></button></div>
    {status && <div className="real-status" role="status"><span className="real-spinner"/>{tr(status)}<small>{tr("تُحمَّل المنطقة حولك، وقد يستغرق ذلك وقتًا.")}</small></div>}
    {error && <div className="real-error" role="alert"><strong>{tr("تعذّر بناء المكان")}</strong><p>{tr(error)}</p><div><button onClick={() => setAttempt(n => n + 1)}>{tr("إعادة المحاولة")}</button><button onClick={() => { state.current.paused = true; setEarth(true); }}>{tr("اختر مكانًا آخر")}</button><button onClick={onExit}>{tr("العودة للوادي")}</button></div></div>}
    {stats && <><div className="real-info"><span>{tr("استكشاف جغرافي تجريبي")}</span><h1>{tr(destination.name)}</h1><p>{tr("خرائط متدفقة · مبانٍ مولّدة، وليست تصويرًا للشارع.")}</p><small>{stats.buildings}{" " + tr("مبنى ·") + " "}{stats.roads}{" " + tr("مقطع طريق ·") + " "}{stats.water}{" " + tr("مساحة مياه · تحركت") + " "}{walked}{" " + tr("م")}{!stats.hasElevation && tr(" · أرض مستوية مؤقتًا")}</small></div><details className="real-help"><summary>{tr("طريقة التحكم")}</summary><p>{tr("WASD أو الأسهم للحركة والقيادة · F للسيارة · Shift للسرعة · V للمنظور · المسافة للطيران · E و Q للارتفاع. اسحب لتدوير الكاميرا، واضغط مطولًا على الأسهم للمشي.")}</p><p>{tr("السماء والشمس تقريبيتان حسب وقت الجهاز والمكان، والماء محاكاة بصرية وليسا طقسًا مباشرًا.")}</p></details><div className="real-touch-hint">{tr("اضغط مطولًا على الأسهم للحركة · اسحب المشهد لتدوير الكاميرا")}</div><div className="world-controls"><div className="dpad"><div/>{moveButton('arrowup', ArrowUp, tr("تحرك للأمام"))}<div/>{moveButton('arrowleft', ArrowLeft, tr("تحرك لليسار"))}{moveButton('arrowdown', ArrowDown, tr("تحرك للخلف"))}{moveButton('arrowright', ArrowRight, tr("تحرك لليمين"))}</div>{moveButton('shift', FastForward, tr("اضغط مطولًا للسرعة"))}<button className={`fly-button ${flying ? 'flying' : ''}`} onClick={toggleFlight}>{flying ? <Footprints size={19}/> : <Wind size={19}/>}<span>{flying ? tr("الهبوط") : tr("طيران")}</span></button>{flying && <div className="altitude-controls">{moveButton('e', Plus, tr("ارتفاع"))}{moveButton('q', Minus, tr("انخفاض"))}</div>}</div><div className="real-credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · OpenFreeMap · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href={`${import.meta.env.BASE_URL}assets/terrain-attribution.html`} target="_blank" rel="noreferrer">{tr("مصادر التضاريس")}</a>{" " + tr("عند توفرها · OpenGeoWorld ·") + " "}<a href={`${import.meta.env.BASE_URL}assets/vehicle-attribution.html`} target="_blank" rel="noreferrer">{tr("نموذج السيارة")}</a></div></>}
    {stats && streamStatus && <div className="real-stream" role="status">{tr(streamStatus)}</div>}
    {stats && <button className="real-car-button" onClick={() => state.current.toggleVehicle?.()}><CarFront size={16}/>{carStatus === 'driving' ? (document.documentElement.lang === "en" ? `Exit car · ${carSpeed} km/h` : `انزل من السيارة · ${carSpeed} كم/س`) : carStatus === 'parked' ? tr("اركب / استدعِ السيارة") : tr("استدعِ سيارة")}</button>}
    {stats && !state.current.driving && <button className="real-view-button" aria-pressed={firstPerson} onClick={toggleView}>{firstPerson ? <UserRound size={16}/> : <Eye size={16}/>} {firstPerson ? tr("منظور الشخصية") : tr("منظور العين")}</button>}
    {stats && !firstPerson && <div className="real-zoom" aria-label={tr("التحكم في الكاميرا")}><button aria-label={tr("قرّب الكاميرا")} onClick={() => { state.current.zoomDelta -= 2; }}><Plus size={18}/></button><button aria-label={tr("أبعد الكاميرا")} onClick={() => { state.current.zoomDelta += 2; }}><Minus size={18}/></button></div>}
    {stats && <button className="city-overview-button" onClick={() => { state.current.keys.clear(); state.current.paused = true; setOverviewPlace(state.current.currentPlace?.() || destination); setOverview(true); }}><Globe2 size={16}/>{" " + tr("استعرض المدينة ثلاثي الأبعاد")}</button>}
    {overview && <Suspense fallback={<div className="earth-loading">{tr("جارٍ تجهيز استعراض المدينة…")}</div>}><CityMap destination={overviewPlace || destination} onClose={() => { state.current.paused = false; setOverview(false); }} onWalk={place => { setOverview(false); onTravel(place); }}/></Suspense>}
    {hint && <div className="real-hint" role="status">{tr(hint)}</div>}
    <button className="real-earth-button" onClick={() => { state.current.keys.clear(); state.current.paused = true; setEarth(true); }}><Globe2 size={17}/>{" " + tr("اختر مكانًا")}</button>
    {earth && <Suspense fallback={<div className="earth-loading">{tr("جارٍ فتح الخريطة…")}</div>}><EarthExplorer onClose={() => { state.current.paused = false; setEarth(false); }} onTravel={place => { setEarth(false); onTravel(place); }}/></Suspense>}
  </div>;
}
