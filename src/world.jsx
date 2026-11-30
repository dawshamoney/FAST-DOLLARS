import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, Footprints, LogOut, MessageCircle, Send, Sparkles, Users, Wind, X } from 'lucide-react';

const isStaticPreview = import.meta.env.VITE_STATIC_MODE === 'true';
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
function makeAvatar(color = '#f3cda1') {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color, roughness: .7 });
  const clothing = new THREE.MeshStandardMaterial({ color: '#e7ded0', roughness: .95 });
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

function makeScene(canvas, state) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#08071d'); scene.fog = new THREE.FogExp2('#100d2b', .012);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 250); camera.position.set(0, 5, 10);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  scene.add(new THREE.HemisphereLight('#b9a7ff', '#14122d', 1.8));
  const moonlight = new THREE.DirectionalLight('#b9c7ff', 2.5); moonlight.position.set(-10, 24, 6); scene.add(moonlight);
  const portalLight = new THREE.PointLight('#59eeff', 35, 24); portalLight.position.set(0, 4, -8); scene.add(portalLight);
  const violetLight = new THREE.PointLight('#b062ff', 35, 25); violetLight.position.set(8, 4, 3); scene.add(violetLight);
  const basic = color => new THREE.MeshBasicMaterial({ color });
  const stone = new THREE.MeshStandardMaterial({color:'#211c40',roughness:.8,metalness:.15});
  const darkStone = new THREE.MeshStandardMaterial({color:'#100f26',roughness:.85});
  const cyan = basic('#8cf9ff'), violet = basic('#c78aff');
  // A star field and a luminous moon give the island a recognizable night horizon.
  const starPositions = []; let seed=1824; const random=()=>{seed=(seed*16807)%2147483647; return (seed-1)/2147483646;};
  for(let i=0;i<850;i++){ const angle=random()*Math.PI*2, height=4+random()*85, radius=45+random()*100; starPositions.push(Math.cos(angle)*radius,height,Math.sin(angle)*radius); }
  const starGeometry=new THREE.BufferGeometry(); starGeometry.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));
  const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:'#d8d3ff',size:.2,transparent:true,opacity:.85})); scene.add(stars);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(5,32,24),basic('#c9c9ff')); moon.position.set(-48,38,-100); scene.add(moon);
  const moonHalo=new THREE.Mesh(new THREE.RingGeometry(5.4,7.6,48),new THREE.MeshBasicMaterial({color:'#a99cfc',transparent:true,opacity:.12,side:THREE.DoubleSide})); moonHalo.position.copy(moon.position); moonHalo.lookAt(0,0,0); scene.add(moonHalo);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({color:'#10102f',roughness:.28,metalness:.65})); ocean.rotation.x = -Math.PI / 2; ocean.position.y = -2.3; scene.add(ocean);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(14, 10, 2.6, 48), stone); island.position.y = -1.35; scene.add(island);
  const islandEdge = new THREE.Mesh(new THREE.TorusGeometry(13.85,.045,8,96),violet); islandEdge.rotation.x=Math.PI/2; islandEdge.position.y=-.05; scene.add(islandEdge);
  // Concentric inlays and stepping stones lead the visitor to the portal.
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(4,64),darkStone); plaza.rotation.x=-Math.PI/2; plaza.position.y=-.035; scene.add(plaza);
  for(const r of [2.7,3.75]){const line=new THREE.Mesh(new THREE.TorusGeometry(r,.025,6,80),cyan);line.rotation.x=Math.PI/2;line.position.y=.005;scene.add(line);}
  for(let i=0;i<5;i++){const step=new THREE.Mesh(new THREE.BoxGeometry(2.5,.06,.75),stone);step.position.set(0,.025,-4.1-i*1.05);scene.add(step); const edge=new THREE.Mesh(new THREE.BoxGeometry(2.5,.015,.025),cyan);edge.position.set(0,.065,-4.1-i*1.05+.37);scene.add(edge);}
  const portalBase=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.6,.55,48),darkStone);portalBase.position.set(0,.27,-9.5);scene.add(portalBase);
  const portalDisc=new THREE.Mesh(new THREE.CircleGeometry(2.25,64),new THREE.MeshBasicMaterial({color:'#53c5f2',transparent:true,opacity:.17,side:THREE.DoubleSide}));portalDisc.position.set(0,3.25,-9.7);scene.add(portalDisc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, .10, 12, 100), cyan); ring.position.set(0, 3.25, -9.65); scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.1, .035, 8, 100), violet); ring2.position.set(0, 3.25, -9.58); scene.add(ring2);
  const outerRing=new THREE.Mesh(new THREE.TorusGeometry(2.65,.025,8,100),violet);outerRing.position.set(0,3.25,-9.68);scene.add(outerRing);
  const trunkmat = new THREE.MeshStandardMaterial({color:'#302044',roughness:1});
  const leafMaterials=['#935ac7','#d08ed6','#7447a8'].map(color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.25,roughness:.9}));
  for(let i=0;i<22;i++){
    const a=i*2.399, r=7+(i%4)*1.45, x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(Math.abs(x)<3.5 && z < -5) continue;
    if(i%4===0){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.6+(i%3)*.15,0),stone);rock.position.set(x,.2,z);rock.scale.y=.7;scene.add(rock);}
    else {const tree=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.1,.19,1.6,7),trunkmat);trunk.position.y=.8;tree.add(trunk);
      for(let j=0;j<3;j++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.65+(j%2)*.18,1),leafMaterials[(i+j)%3]);crown.position.set((j-1)*.45,1.7+(j%2)*.38,(j%2)*.2);crown.scale.set(1,.72,1);tree.add(crown);}tree.position.set(x,0,z);scene.add(tree);}
  }
  // Lanterns make landmarks visible from the center of the island.
  for(let i=0;i<8;i++){const a=i*Math.PI/4, x=Math.cos(a)*5.7,z=Math.sin(a)*5.7;const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.12,1.1,8),darkStone);post.position.set(x,.55,z);scene.add(post);const orb=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),i%2?cyan:violet);orb.position.set(x,1.15,z);scene.add(orb);}
  for(let i=0;i<7;i++){const a=i*2.1, r=28+(i%3)*8;const floating=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(2.5+i%3,1,2.4,7),stone);floating.add(base);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.1,2.8,7),leafMaterials[i%3]);crown.position.y=2.3;floating.add(crown);floating.position.set(Math.cos(a)*r,2+(i%3)*3,Math.sin(a)*r);scene.add(floating);}
  const firefliesGeometry=new THREE.BufferGeometry();const fireflyPositions=[];for(let i=0;i<120;i++){const a=random()*Math.PI*2,r=random()*14;fireflyPositions.push(Math.cos(a)*r,.4+random()*6,Math.sin(a)*r);}firefliesGeometry.setAttribute('position',new THREE.Float32BufferAttribute(fireflyPositions,3));const fireflies=new THREE.Points(firefliesGeometry,new THREE.PointsMaterial({color:'#a5edff',size:.13,transparent:true,opacity:.8}));scene.add(fireflies);
  const local = makeAvatar(); scene.add(local);
  const remote = new Map(); const keys = state.keys; let y = 0; let last = performance.now(); let lastSent = 0; let frame;
  const resize = () => { const rect = canvas.getBoundingClientRect(); if (!rect.width || !rect.height) return; camera.aspect=rect.width/rect.height; camera.updateProjectionMatrix(); renderer.setSize(rect.width,rect.height,false); };
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  function tick(now) {
    frame = requestAnimationFrame(tick); const dt = Math.min((now-last)/1000,.05); last=now;
    const dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    const dz = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
    if (dx || dz) { const length=Math.hypot(dx,dz); local.position.x=clamp(local.position.x+dx/length*dt*4,-24,24); local.position.z=clamp(local.position.z+dz/length*dt*4,-24,24); local.rotation.y=Math.atan2(dx,dz); }
    if (!state.flying) { const distance=Math.hypot(local.position.x,local.position.z); if(distance>13.4){local.position.x*=13.4/distance;local.position.z*=13.4/distance;} }
    y += ((state.flying ? 4 : 0) - y) * Math.min(dt * 2, 1); local.position.y=y;
    camera.position.lerp(new THREE.Vector3(local.position.x, y+5.5, local.position.z+10), .035); camera.lookAt(local.position.x,y+1,local.position.z);
    ring.rotation.z += dt*.07; ring2.rotation.z -= dt*.045; outerRing.rotation.z += dt*.025; fireflies.rotation.y += dt*.012; portalDisc.material.opacity=.14 + .04 * Math.sin(now*.0015);
    for (const [id,p] of Object.entries(state.players)) { if(id === state.id) continue; if(!remote.has(id)) { const av=makeAvatar(p.color); av.position.set(p.x,p.y,p.z); scene.add(av); remote.set(id,av); } const av=remote.get(id); av.position.lerp(new THREE.Vector3(p.x,p.y,p.z),.1); }
    for (const [id,av] of remote) if (!state.players[id]) { scene.remove(av); av.traverse(o=>{if(o.isMesh){o.geometry.dispose(); o.material.dispose();}}); remote.delete(id); }
    if (now-lastSent > 100 && state.socket?.readyState === WebSocket.OPEN) { state.socket.send(JSON.stringify({type:'move',x:local.position.x,y:local.position.y,z:local.position.z})); lastSent=now; }
    renderer.render(scene,camera);
  }
  frame=requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(frame); observer.disconnect(); scene.traverse(o=>{if(o.isMesh || o.isPoints){o.geometry.dispose(); if(Array.isArray(o.material)) o.material.forEach(m=>m.dispose()); else o.material.dispose();}}); renderer.dispose(); };
}

export default function World({ name, onExit }) {
  const canvasRef=useRef(null); const state=useRef({keys:new Set(), flying:false, players:{}, id:null, socket:null});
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
    const down=e=>{ if(['INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return; const key=e.key.toLowerCase(); if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault(); if(key===' '&&!e.repeat){s.flying=!s.flying;setFlying(s.flying);} else s.keys.add(key);};
    const up=e=>s.keys.delete(e.key.toLowerCase()); const blur=()=>s.keys.clear();
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    return ()=>{socket?.close();dispose();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};
  },[name]);
  const toggleFly=()=>{state.current.flying=!state.current.flying;setFlying(state.current.flying);};
  const moveButton=(key,Icon,label)=><button aria-label={label} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);state.current.keys.add(key);}} onPointerUp={()=>state.current.keys.delete(key)} onPointerCancel={()=>state.current.keys.delete(key)} onLostPointerCapture={()=>state.current.keys.delete(key)}><Icon size={19}/></button>;
  const send=e=>{e.preventDefault(); const value=text.trim(); if(!value || state.current.socket?.readyState!==WebSocket.OPEN)return; state.current.socket.send(JSON.stringify({type:'chat',text:value})); setText('');};
  return <div className="world-screen" dir="rtl"><canvas ref={canvasRef} className="world-canvas" aria-label="عالم رُوح ثلاثي الأبعاد"/>
    {graphicsError && <div className="graphics-error">المتصفح لم يتمكن من تشغيل العالم ثلاثي الأبعاد. جرّب متصفحًا أو جهازًا آخر.</div>}
    <div className="world-top"><button className="world-brand" onClick={onExit}><span className="brand-mark"><Sparkles size={19}/></span><span>رُوح<small>ROOH WORLD</small></span></button><div className="world-top-center"><span className="world-live-dot"/> الجزيرة الأولى <span className="world-beta">تجربة أولية</span></div><button className="exit-button" onClick={onExit}><LogOut size={16}/> <span>مغادرة العالم</span></button></div>
    <div className="world-welcome"><span className="world-overline">مَكَانٌ لِتَكُونَ أَنْتَ</span><h1>أهلًا، {name} <span>✦</span></h1><p>هذه بداية عالم رُوح. خذ وقتك، واستكشف.</p><div className="connection"><span className={online?'connection-dot':'connection-dot offline'}/>{isStaticPreview ? 'تجربة فردية · اللقاء قريبًا' : online ? `متصل · ${count} في العالم` : 'غير متصل · تحقق من السيرفر'}</div></div>
    <div className="world-hint"><Compass size={17}/><span>استخدم الأسهم أو WASD للتحرك، والمسافة للطيران</span></div>
    <div className="world-controls"><div className="dpad"><div/>{moveButton('arrowup',ArrowUp,'تحرك للأمام')}<div/>{moveButton('arrowleft',ArrowLeft,'تحرك لليسار')}{moveButton('arrowdown',ArrowDown,'تحرك للخلف')}{moveButton('arrowright',ArrowRight,'تحرك لليمين')}</div><button className={`fly-button ${flying?'flying':''}`} onClick={toggleFly}>{flying?<Footprints size={19}/>:<Wind size={19}/>}<span>{flying?'الهبوط':'طيران'}</span></button></div>
    {!isStaticPreview && <div className="world-actions"><button onClick={()=>setChatOpen(!chatOpen)} aria-label="المحادثة"><MessageCircle size={20}/><span>المحادثة</span></button><div className="people-indicator"><Users size={18}/><span>{count}</span></div></div>}
    {chatOpen && <div className="chat-panel"><div className="chat-heading"><div><strong>حديث العالم</strong><small>الرسائل مؤقتة ومرئية للجميع</small></div><button onClick={()=>setChatOpen(false)} aria-label="إغلاق المحادثة"><X size={18}/></button></div><div className="chat-messages">{messages.length===0?<p className="chat-empty">ابدأ حديثًا لطيفًا مع الموجودين. لا تشارك بيانات شخصية.</p>:messages.map((m,i)=><div className="chat-message" key={i}><strong>{m.name}</strong><p>{m.text}</p></div>)}</div><form className="chat-form" onSubmit={send}><input maxLength="160" value={text} onChange={e=>setText(e.target.value)} placeholder="اكتب رسالة..." aria-label="رسالتك"/><button type="submit" disabled={!online} aria-label="إرسال"><Send size={17}/></button></form></div>}
    <div className="world-disclaimer">شخصيات رمزية وتجربة أولية · ليست تجسيدًا حقيقيًا من صورة</div>
  </div>;
}
