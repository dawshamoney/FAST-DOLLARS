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
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#a9c5bf'); scene.fog = new THREE.FogExp2('#a9c5bf', .018);
  const camera = new THREE.PerspectiveCamera(48, 1, .1, 200); camera.position.set(0, 5, 10);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const ambient = new THREE.HemisphereLight('#e7f3e8', '#6f8790', 2.2); scene.add(ambient);
  const sun = new THREE.DirectionalLight('#ffe6be', 2.1); sun.position.set(12, 24, 10); scene.add(sun);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({color:'#719e9e', roughness:.42, metalness:.1})); ocean.rotation.x = -Math.PI / 2; ocean.position.y = -2.2; scene.add(ocean);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(14, 12.8, 1.8, 64), new THREE.MeshStandardMaterial({color:'#738b72', roughness:1})); island.position.y = -1; scene.add(island);
  const path = new THREE.Mesh(new THREE.CircleGeometry(3.5, 64), new THREE.MeshStandardMaterial({color:'#cbbda0', roughness:1})); path.rotation.x=-Math.PI/2; path.position.y=-.08; scene.add(path);
  const ringMat = new THREE.MeshStandardMaterial({ color: '#e5ce9f', metalness: .5, roughness: .4 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, .045, 8, 90), ringMat); ring.position.set(0, 4.3, -10); scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, .02, 8, 90), ringMat); ring2.position.set(0, 4.3, -10); scene.add(ring2);
  const rockmat = new THREE.MeshStandardMaterial({ color:'#84998b', roughness:1 });
  const leafmat = new THREE.MeshStandardMaterial({ color:'#b8c5a1', roughness:1 });
  const trunkmat = new THREE.MeshStandardMaterial({ color:'#746e60', roughness:1 });
  for (let i = 0; i < 18; i++) {
    const a = i * 2.399; const r = 6 + (i % 4) * 1.55; const x = Math.cos(a)*r, z=Math.sin(a)*r;
    if (i % 3 === 0) { const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.55+(i%2)*.22,0),rockmat); rock.position.set(x,.12,z); rock.scale.y=.55; scene.add(rock); }
    else { const tree = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.09,.15,1.4,7),trunkmat); trunk.position.y=.7; tree.add(trunk); const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(.8+(i%3)*.12,1),leafmat); crown.position.y=1.7; crown.scale.set(1,.75,1); tree.add(crown); tree.position.set(x,0,z); scene.add(tree); }
  }
  for (let i=0;i<4;i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(2+i*.4, 1, 1.4, 7),rockmat); const a=i*1.7; m.position.set(Math.cos(a)*30, 4+i*2, Math.sin(a)*30); scene.add(m); }
  const local = makeAvatar(); scene.add(local);
  const remote = new Map(); const keys = state.keys; let y = 0; let last = performance.now(); let lastSent = 0; let frame;
  const resize = () => { const rect = canvas.getBoundingClientRect(); if (!rect.width || !rect.height) return; camera.aspect=rect.width/rect.height; camera.updateProjectionMatrix(); renderer.setSize(rect.width,rect.height,false); };
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  function tick(now) {
    frame = requestAnimationFrame(tick); const dt = Math.min((now-last)/1000,.05); last=now;
    const dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    const dz = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
    if (dx || dz) { const length=Math.hypot(dx,dz); local.position.x=clamp(local.position.x+dx/length*dt*4,-24,24); local.position.z=clamp(local.position.z+dz/length*dt*4,-24,24); local.rotation.y=Math.atan2(dx,dz); }
    y += ((state.flying ? 4 : 0) - y) * Math.min(dt * 2, 1); local.position.y=y;
    camera.position.lerp(new THREE.Vector3(local.position.x, y+5.5, local.position.z+10), .035); camera.lookAt(local.position.x,y+1,local.position.z);
    ring.rotation.z += dt*.07; ring2.rotation.z -= dt*.045;
    for (const [id,p] of Object.entries(state.players)) { if(id === state.id) continue; if(!remote.has(id)) { const av=makeAvatar(p.color); av.position.set(p.x,p.y,p.z); scene.add(av); remote.set(id,av); } const av=remote.get(id); av.position.lerp(new THREE.Vector3(p.x,p.y,p.z),.1); }
    for (const [id,av] of remote) if (!state.players[id]) { scene.remove(av); av.traverse(o=>{if(o.isMesh){o.geometry.dispose(); o.material.dispose();}}); remote.delete(id); }
    if (now-lastSent > 100 && state.socket?.readyState === WebSocket.OPEN) { state.socket.send(JSON.stringify({type:'move',x:local.position.x,y:local.position.y,z:local.position.z})); lastSent=now; }
    renderer.render(scene,camera);
  }
  frame=requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(frame); observer.disconnect(); scene.traverse(o=>{if(o.isMesh){o.geometry.dispose(); if(Array.isArray(o.material)) o.material.forEach(m=>m.dispose()); else o.material.dispose();}}); renderer.dispose(); };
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
