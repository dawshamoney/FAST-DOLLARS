import {tr, useLanguage} from './language.jsx';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, Footprints, Globe2, LogOut, Map as MapIcon, MessageCircle, Moon, Send, Sparkles, Sun, Users, Wind, X } from 'lucide-react';

const EarthExplorer = lazy(() => import('./earth.jsx'));
const isStaticPreview = import.meta.env.VITE_STATIC_MODE === 'true';
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
function makeAvatar(color = '#f3cda1', outfit = '#e7ded0') {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color, roughness: .7 });
  const clothing = new THREE.MeshStandardMaterial({ color: outfit, roughness: .95 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(.28, 16, 12), skin); head.position.y = 1.52; group.add(head);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.29, .65, 4, 10), clothing); body.position.y = .88; group.add(body);
  const pants = new THREE.MeshStandardMaterial({ color: '#435f65', roughness: 1 });
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.105, .45, 4, 8), pants); leg.position.set(side * .14, .31, 0); group.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .52, 4, 8), clothing); arm.position.set(side * .37, .9, 0); arm.rotation.z = side * .16; group.add(arm);
  }
  group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return group;
}

// A compact, hand-authored landscape. Coordinates are local, not real-world GIS data.
const WORLD_RADIUS = 72;
function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const hills = 1.2 + 1.8 * Math.exp(-((x+29)**2+(z+28)**2)/400) + 2.5 * Math.exp(-((x-40)**2+(z-25)**2)/350);
  const detail = .35*Math.sin(x*.12)*Math.cos(z*.11) + .15*Math.sin(x*.29+z*.18);
  return Math.max(-1.8, (hills + detail) * Math.min(1, Math.max(0, (76-r)/12)) - Math.max(0,(r-70)*.18));
}
function makeScene(canvas, state) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bbd1db'); scene.fog = new THREE.FogExp2('#bdd1dd', .004);
  const camera = new THREE.PerspectiveCamera(52, 1, .1, 450);
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  const ambient=new THREE.HemisphereLight('#e3efff','#4b5144',2);scene.add(ambient);
  const sun=new THREE.DirectionalLight('#fff0d4',2.4);sun.position.set(-50,80,-35);scene.add(sun);
  const root=import.meta.env.BASE_URL+'assets/world/'; let disposed=false,skyTexture=null;
  new RGBELoader().load(root+'sky.hdr', texture=>{if(disposed){texture.dispose();return;}texture.mapping=THREE.EquirectangularReflectionMapping;skyTexture=texture;if(!state.night){scene.background=texture;scene.environment=texture;}});
  const nightSky=new THREE.Color('#111329');const starPositions=[];let skySeed=319;const skyRandom=()=>{skySeed=(skySeed*16807)%2147483647;return (skySeed-1)/2147483646;};
  for(let i=0;i<650;i++){const angle=skyRandom()*Math.PI*2, height=10+skyRandom()*170, radius=100+skyRandom()*110;starPositions.push(Math.cos(angle)*radius,height,Math.sin(angle)*radius);}
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:'#dce9ff',size:.65}));stars.visible=false;scene.add(stars);

  const texLoader=new THREE.TextureLoader();
  function groundTexture(name, color){const t=texLoader.load(root+name);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(42,42);if(color)t.colorSpace=THREE.SRGBColorSpace;return t;}
  const diffuse=groundTexture('grass-diff.jpg',true), normal=groundTexture('grass-normal.jpg',false);
  const geometry=new THREE.PlaneGeometry(180,180,180,180); geometry.rotateX(-Math.PI/2);
  const pos=geometry.attributes.position, colors=[];const c=new THREE.Color();
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z);pos.setY(i,terrainHeight(x,z));c.set(r>65?'#c6b39b':r>57?'#aab59c':'#a6b69b');colors.push(c.r,c.g,c.b);}
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const ground=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:diffuse,normalMap:normal,normalScale:new THREE.Vector2(.45,.45),vertexColors:true,roughness:1}));scene.add(ground);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshStandardMaterial({color:'#508596',roughness:.22,metalness:.22,transparent:true,opacity:.92}));water.rotation.x=-Math.PI/2;water.position.y=-.35;scene.add(water);
  // Reproducible placement makes every visitor see the same landscape.
  let seed=12809;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
  const trunkMat=new THREE.MeshStandardMaterial({color:'#514335',roughness:1});
  const leafMats=['#597154','#6c8058','#7d8c65','#4e6c53'].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
  const trunkGeo=new THREE.CylinderGeometry(.12,.28,1,7), leafGeo=new THREE.IcosahedronGeometry(1,2);
  const trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,130);const foliage=leafMats.map(m=>new THREE.InstancedMesh(leafGeo,m,400));
  const dummy=new THREE.Object3D(), leafCounts=[0,0,0,0];let trees=0;const treeSpots=[];
  for(let i=0;i<110;i++){
    const a=random()*Math.PI*2,r=13+random()*51,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(Math.abs(x)<4 && z<5 && z>-35)continue;
    const y=terrainHeight(x,z),h=5+random()*4, canopy=1.4+random()*.8;treeSpots.push({x,y,z,h,rotation:random()*Math.PI*2});
    dummy.position.set(x,y+h*.43,z);dummy.scale.set(1,h,1);dummy.rotation.set(0,random()*6.28,0);dummy.updateMatrix();trunks.setMatrixAt(trees++,dummy.matrix);
    const variety=i%4;
    for(let j=0;j<6;j++){dummy.position.set(x+(random()-.5)*canopy*1.8,y+h*.7+random()*canopy,z+(random()-.5)*canopy*1.8);dummy.scale.set(canopy*(.65+random()*.4),canopy*(.5+random()*.3),canopy*(.65+random()*.4));dummy.rotation.set(random(),random()*6,random());dummy.updateMatrix();foliage[variety].setMatrixAt(leafCounts[variety]++,dummy.matrix);}
    if(trees>=75)break;
  }
  trunks.count=trees;scene.add(trunks);foliage.forEach((mesh,i)=>{mesh.count=leafCounts[i];scene.add(mesh);});
  // Low-detail versions of Poly Haven's photogrammetry trees, instanced per material.
  const assetTextures=new Set(); let treeTypesLoaded=0;
  ['island_tree_01.glb','island_tree_02.glb'].forEach((file,type)=>{
    new GLTFLoader().load(root+file,gltf=>{
      if(disposed)return;gltf.scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(gltf.scene),height=bounds.max.y-bounds.min.y;
      if(!Number.isFinite(height)||height<=0)return;
      const spots=treeSpots.filter((_,i)=>i%2===type);
      gltf.scene.traverse(o=>{if(!o.isMesh)return;const mat=o.material;for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(mat[key])assetTextures.add(mat[key]);
        const instanced=new THREE.InstancedMesh(o.geometry,mat,spots.length);const transform=new THREE.Matrix4(),base=new THREE.Matrix4(),q=new THREE.Quaternion();
        spots.forEach((spot,i)=>{const scale=spot.h/height;q.setFromAxisAngle(new THREE.Vector3(0,1,0),spot.rotation);base.compose(new THREE.Vector3(spot.x,spot.y-bounds.min.y*scale,spot.z),q,new THREE.Vector3(scale,scale,scale));transform.multiplyMatrices(base,o.matrixWorld);instanced.setMatrixAt(i,transform);});scene.add(instanced);
      });
      if(++treeTypesLoaded===2){trunks.visible=false;foliage.forEach(mesh=>mesh.visible=false);}
    },undefined,()=>console.warn('Tree asset unavailable; using procedural foliage.'));
  });

  // Terrain rocks and architectural landmarks are symbolic, not religious sites.
  const rockGeo=new THREE.DodecahedronGeometry(1,1),rockMat=new THREE.MeshStandardMaterial({color:'#858678',roughness:1});
  const rocks=new THREE.InstancedMesh(rockGeo,rockMat,100);
  for(let i=0;i<100;i++){const a=random()*6.28,r=18+random()*50,x=Math.cos(a)*r,z=Math.sin(a)*r;dummy.position.set(x,terrainHeight(x,z)+.15,z);dummy.scale.set(.3+random()*1.2,.2+random()*.6,.3+random());dummy.rotation.set(random(),random()*6,random());dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);}scene.add(rocks);
  const stoneMat=new THREE.MeshStandardMaterial({color:'#837f70',roughness:.88});
  const plinth=new THREE.Mesh(new THREE.CylinderGeometry(5,5.3,.4,48),stoneMat);plinth.position.set(0,terrainHeight(0,0)+.13,0);scene.add(plinth);
  const markerMat=new THREE.MeshStandardMaterial({color:'#77d1d0',emissive:'#3c8d94',emissiveIntensity:.4,metalness:.45,roughness:.3});
  const arch=new THREE.Mesh(new THREE.TorusGeometry(3.1,.14,12,96,Math.PI),markerMat);arch.position.set(0,terrainHeight(0,-26)+3,-26);scene.add(arch);
  for(const side of [-1,1]){const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,3,12),stoneMat);pillar.position.set(side*3.1,terrainHeight(side*3.1,-26)+1.5,-26);scene.add(pillar);}
  for(let i=0;i<11;i++){let z=-5-i*1.75;const step=new THREE.Mesh(new THREE.BoxGeometry(1.9,.12,1.15),stoneMat);step.position.set(0,terrainHeight(0,z)+.07,z);scene.add(step);}
  const local=makeAvatar(state.appearance.skin,state.appearance.outfit);scene.add(local);let mixer=null,actions={},currentAction=null;
  new GLTFLoader().load(root+'survivor.glb',gltf=>{
    if(disposed){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return;}
    // Keep the simpler avatar available as a fallback until the model has loaded.
    while(local.children.length){const child=local.children[0];local.remove(child);child.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
    const model=gltf.scene;
    // Recolour the open mannequin for a calmer, human-like placeholder.
    model.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,colors=[];for(let i=0;i<p.count;i++){const y=p.getY(i),x=Math.abs(p.getX(i));const color=new THREE.Color(y>.65||x>.78?state.appearance.skin:y>-.1?state.appearance.outfit:'#323e52');colors.push(color.r,color.g,color.b);}o.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));o.material.color.set('#ffffff');o.material.vertexColors=true;o.material.roughness=.9;});
    local.add(model);mixer=new THREE.AnimationMixer(model);
    for(const clip of gltf.animations)if(['Idle_Loop','Walk_Loop','Jog_Fwd_Loop'].includes(clip.name))actions[clip.name]=mixer.clipAction(clip);
    currentAction=actions.Idle_Loop;currentAction?.play();
  },undefined,()=>console.warn('Avatar asset unavailable; using the fallback.'));
  const remote=new Map(),keys=state.keys;let last=performance.now(),lastSent=0,lastPosition=0,frame,lastNight=false;
  let yaw=0, zoom=9, dragging=false,lastPointerX=0;
  const pointerDown=e=>{if(e.button!==0)return;dragging=true;lastPointerX=e.clientX;canvas.setPointerCapture(e.pointerId);};
  const pointerMove=e=>{if(dragging){yaw-=(e.clientX-lastPointerX)*.006;lastPointerX=e.clientX;}};
  const pointerUp=()=>{dragging=false;};
  const wheel=e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.01,5,16);};
  canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);canvas.addEventListener('wheel',wheel,{passive:false});
  const resize=()=>{const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();renderer.setSize(rect.width,rect.height,false);};const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const targetCamera=new THREE.Vector3(),lookTarget=new THREE.Vector3();
  function tick(now){
    frame=requestAnimationFrame(tick);const dt=Math.min((now-last)/1000,.05);last=now;if(state.paused)return;
    if(state.night!==lastNight){lastNight=state.night;stars.visible=lastNight;scene.background=lastNight?nightSky:(skyTexture||new THREE.Color('#bbd1db'));scene.environment=lastNight?null:skyTexture;scene.fog.color.set(lastNight?'#14172d':'#bdd1dd');ambient.intensity=lastNight ? 1.35 : 2;ambient.color.set(lastNight?'#8d9dd2':'#e3efff');sun.intensity=lastNight ? 0.8 : 2.4;sun.color.set(lastNight?'#a9baff':'#fff0d4');renderer.toneMappingExposure=lastNight ? 1.0 : 1.05;}
    const dx=(keys.has('arrowright')||keys.has('d')?1:0)-(keys.has('arrowleft')||keys.has('a')?1:0);
    const dz=(keys.has('arrowdown')||keys.has('s')?1:0)-(keys.has('arrowup')||keys.has('w')?1:0);
    if(dx||dz){const len=Math.hypot(dx,dz),vx=(dx*Math.cos(yaw)+dz*Math.sin(yaw))/len,vz=(-dx*Math.sin(yaw)+dz*Math.cos(yaw))/len,speed=state.flying?10:4.6;local.position.x+=vx*dt*speed;local.position.z+=vz*dt*speed;local.rotation.y=Math.atan2(vx,vz);}
    const distance=Math.hypot(local.position.x,local.position.z);if(distance>WORLD_RADIUS){local.position.x*=WORLD_RADIUS/distance;local.position.z*=WORLD_RADIUS/distance;}
    const groundY=terrainHeight(local.position.x,local.position.z)+(Math.hypot(local.position.x,local.position.z)<5?.36:0);const destY=groundY+(state.flying?7:0);local.position.y+=(destY-local.position.y)*Math.min(dt*5,1);
    targetCamera.set(local.position.x+Math.sin(yaw)*zoom,local.position.y+zoom*.5,local.position.z+Math.cos(yaw)*zoom);camera.position.lerp(targetCamera,Math.min(dt*5,1));lookTarget.set(local.position.x,local.position.y+1.2,local.position.z);camera.lookAt(lookTarget);
    if(mixer){mixer.update(dt);const next=actions[dx||dz?'Walk_Loop':'Idle_Loop'];if(next&&next!==currentAction){next.reset().fadeIn(.2).play();currentAction?.fadeOut(.2);currentAction=next;}}
    for(const [id,p] of Object.entries(state.players)){if(id===state.id)continue;if(!remote.has(id)){const av=makeAvatar(p.color);av.position.set(p.x,p.y,p.z);scene.add(av);remote.set(id,av);}remote.get(id).position.lerp(new THREE.Vector3(p.x,p.y,p.z),.1);}
    for(const [id,av] of remote)if(!state.players[id]){scene.remove(av);av.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});remote.delete(id);}
    if(now-lastSent>100&&state.socket?.readyState===WebSocket.OPEN){state.socket.send(JSON.stringify({type:'move',x:local.position.x,y:local.position.y,z:local.position.z}));lastSent=now;}
    if(now-lastPosition>250){state.onPosition?.({x:local.position.x,z:local.position.z});lastPosition=now;}
    renderer.render(scene,camera);
  }
  frame=requestAnimationFrame(tick);
  return ()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerUp);canvas.removeEventListener('pointercancel',pointerUp);canvas.removeEventListener('wheel',wheel);scene.traverse(o=>{if(o.isMesh||o.isPoints){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});diffuse.dispose();normal.dispose();assetTextures.forEach(t=>t.dispose());skyTexture?.dispose();renderer.dispose();};
}

export default function World({ name, appearance, onExit, onTravel }) {
  useLanguage();
  const canvasRef=useRef(null); const state=useRef({keys:new Set(), flying:false, players:{}, id:null, socket:null, appearance, paused:false, night:false});
  const [night,setNight]=useState(false); const [earthOpen,setEarthOpen]=useState(false); const [mapOpen,setMapOpen]=useState(false); const [position,setPosition]=useState({x:0,z:0}); state.current.onPosition=setPosition;
  const [online,setOnline]=useState(false); const [count,setCount]=useState(0); const [flying,setFlying]=useState(false); const [chatOpen,setChatOpen]=useState(false); const [messages,setMessages]=useState([]); const [text,setText]=useState(''); const [graphicsError,setGraphicsError]=useState(false);
  useEffect(() => {
    const s=state.current; let dispose=()=>{};
    try { dispose=makeScene(canvasRef.current,s); } catch (e) { console.error(e); setGraphicsError(true); }
    // Pages is static: do not attempt a WebSocket connection until a server is configured.
    let socket;
    if (!isStaticPreview) {
      socket = new WebSocket(`${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/world-socket`); s.socket=socket;
      socket.onopen=()=>{setOnline(true); socket.send(JSON.stringify({type:'join',name}));};
      socket.onclose=()=>{setOnline(false); s.players={}; setCount(0);};
      socket.onmessage=event=>{ try { const m=JSON.parse(event.data);
        if(m.type==='welcome'){s.id=m.id;s.players=Object.fromEntries(m.players.map(p=>[p.id,p]));}
        if(m.type==='joined')s.players[m.player.id]=m.player;
        if(m.type==='left')delete s.players[m.id];
        if(m.type==='move' && s.players[m.id])Object.assign(s.players[m.id],{x:m.x,y:m.y,z:m.z});
        if(m.type==='chat')setMessages(prev=>[...prev.slice(-29),m]);
        setCount(Object.keys(s.players).length);
      } catch {} };
    }
    const down=e=>{ if(s.paused)return; if(['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return; const key=e.key.toLowerCase(); if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault(); if(key===' '&&!e.repeat){s.flying=!s.flying;setFlying(s.flying);} else s.keys.add(key);};
    const up=e=>s.keys.delete(e.key.toLowerCase()); const blur=()=>s.keys.clear();
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    return ()=>{socket?.close();dispose();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};
  },[name]);
  const toggleFly=()=>{state.current.flying=!state.current.flying;setFlying(state.current.flying);};
  const moveButton=(key,Icon,label)=><button aria-label={label} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);state.current.keys.add(key);}} onPointerUp={()=>state.current.keys.delete(key)} onPointerCancel={()=>state.current.keys.delete(key)} onLostPointerCapture={()=>state.current.keys.delete(key)}><Icon size={19}/></button>;
  const send=e=>{e.preventDefault(); const value=text.trim(); if(!value || state.current.socket?.readyState!==WebSocket.OPEN)return; state.current.socket.send(JSON.stringify({type:'chat',text:value})); setText('');};
  return <div className="world-screen" dir={document.documentElement.dir}><canvas ref={canvasRef} className="world-canvas" aria-label={tr("عالم رُوح ثلاثي الأبعاد")}/>
    {graphicsError && <div className="graphics-error">{tr("المتصفح لم يتمكن من تشغيل العالم ثلاثي الأبعاد. جرّب متصفحًا أو جهازًا آخر.")}</div>}
    <div className="world-top"><button className="world-brand" onClick={onExit}><span className="brand-mark"><Sparkles size={19}/></span><span>{tr("رُوح")}<small>ROOH WORLD</small></span></button><div className="world-top-center"><span className="world-live-dot"/>{" " + tr("وادي البداية") + " "}<span className="world-beta">{tr("تجربة أولية")}</span></div><button className="exit-button" onClick={onExit}><LogOut size={16}/> <span>{tr("مغادرة العالم")}</span></button></div>
    <div className="world-welcome"><span className="world-overline">{tr("مَكَانٌ لِتَكُونَ أَنْتَ")}</span><h1>{tr("أهلًا،") + " "}{tr(name)} <span>✦</span></h1><p>{tr("أرض جديدة تنتظرك. امشِ، حلّق، واستكشف.")}</p><div className="connection"><span className={online?'connection-dot':'connection-dot offline'}/>{isStaticPreview ? tr("تجربة فردية · اللقاء قريبًا") : online ? (document.documentElement.lang === "en" ? `Online · ${count} in world` : `متصل · ${count} في العالم`) : tr("غير متصل · تحقق من السيرفر")}</div></div>
    <button className="world-day-button" onClick={()=>{state.current.night=!state.current.night;setNight(state.current.night);}} aria-pressed={night}>{night?<Sun size={17}/>:<Moon size={17}/>} {night?tr("وقت النهار"):tr("وقت الليل")}</button>
    <div className="world-hint"><Compass size={17}/><span>{tr("الأسهم أو WASD للحركة · المسافة للطيران · اسحب لتدوير الكاميرا")}</span></div>
    <div className="world-controls"><div className="dpad"><div/>{moveButton('arrowup',ArrowUp,tr("تحرك للأمام"))}<div/>{moveButton('arrowleft',ArrowLeft,tr("تحرك لليسار"))}{moveButton('arrowdown',ArrowDown,tr("تحرك للخلف"))}{moveButton('arrowright',ArrowRight,tr("تحرك لليمين"))}</div><button className={`fly-button ${flying?'flying':''}`} onClick={toggleFly}>{flying?<Footprints size={19}/>:<Wind size={19}/>}<span>{flying?tr("الهبوط"):tr("طيران")}</span></button></div>
    <button className="world-earth-button" onClick={()=>{state.current.keys.clear();state.current.paused=true;setEarthOpen(true);}}><Globe2 size={18}/>{" " + tr("خريطة الأرض")}</button>
    <button className="world-map-button" onClick={()=>setMapOpen(!mapOpen)} aria-expanded={mapOpen}><MapIcon size={18}/>{" " + tr("خريطة الوادي")}</button>
    {mapOpen && <div className="world-map-panel"><div className="world-map-head"><div><strong>{tr("وادي البداية")}</strong><small>{tr("منطقة خيالية قابلة للاستكشاف")}</small></div><button onClick={()=>setMapOpen(false)} aria-label={tr("إغلاق الخريطة")}><X size={18}/></button></div><div className="world-map-art"><div className="map-land"><span className="map-label">{tr("وَادِي الْبِدَايَة")}</span><span className="map-arch">✧</span><span className="map-you" style={{left:`${50+position.x/144*86}%`,top:`${50+position.z/144*86}%`}} title={tr("موقعك")}/></div></div><p>{tr("النقطة المضيئة هي موقعك · الخريطة رمزية وليست خريطة الأرض.")}</p></div>}
    {!isStaticPreview && <div className="world-actions"><button onClick={()=>setChatOpen(!chatOpen)} aria-label={tr("المحادثة")}><MessageCircle size={20}/><span>{tr("المحادثة")}</span></button><div className="people-indicator"><Users size={18}/><span>{count}</span></div></div>}
    {chatOpen && <div className="chat-panel"><div className="chat-heading"><div><strong>{tr("حديث العالم")}</strong><small>{tr("الرسائل مؤقتة ومرئية للجميع")}</small></div><button onClick={()=>setChatOpen(false)} aria-label={tr("إغلاق المحادثة")}><X size={18}/></button></div><div className="chat-messages">{messages.length===0?<p className="chat-empty">{tr("ابدأ حديثًا لطيفًا مع الموجودين. لا تشارك بيانات شخصية.")}</p>:messages.map((m,i)=><div className="chat-message" key={i}><strong>{m.name}</strong><p>{m.text}</p></div>)}</div><form className="chat-form" onSubmit={send}><input maxLength="160" value={text} onChange={e=>setText(e.target.value)} placeholder={tr("اكتب رسالة...")} aria-label={tr("رسالتك")}/><button type="submit" disabled={!online} aria-label={tr("إرسال")}><Send size={17}/></button></form></div>}
    {earthOpen && <Suspense fallback={<div className="earth-loading">{tr("جارٍ تجهيز مستكشف الأرض…")}</div>}><EarthExplorer onClose={()=>{state.current.paused=false;setEarthOpen(false);}} onTravel={place=>{setEarthOpen(false);onTravel(place);}}/></Suspense>}
    <div className="world-disclaimer">{tr("وادي خيالي وتجربة أولية · الشخصية لا تمثّل صورتك الحقيقية")}</div>
  </div>;
}
