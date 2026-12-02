import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4182/FAST-DOLLARS/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4182','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
 const deadline=Date.now()+15000;while(true){try{if((await fetch(base)).ok)break;}catch{}if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const mobile=process.env.MOBILE === 'true';
 const page=await browser.newPage({viewport:mobile?{width:375,height:667}:{width:800,height:550},isMobile:mobile,hasTouch:mobile}),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().includes('/vehicle/'))requests.push([r.url(),r.status()]);});
 const tile=await readFile('tests/fixtures/road.pbf');
 await page.route('https://tiles.openfreemap.org/**',r=>new URL(r.request().url()).pathname==='/planet'?r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}}):r.fulfill({status:200,body:tile,contentType:'application/x-protobuf',headers:{'cache-control':'no-store'}}));
 await page.route('https://s3.amazonaws.com/**',r=>r.abort());
 await page.goto(base);await page.getByRole('button',{name:'استكشف الإسكندرية'}).click();await page.getByRole('button',{name:'اذهب لكورنيش الإسكندرية'}).click();
 await page.locator('.real-info').waitFor({timeout:60000});
 const canvas=page.locator('.world-canvas');await page.waitForFunction(()=>!!document.querySelector('.world-canvas')?.dataset.geographic);
 await page.getByRole('button',{name:'استدعِ سيارة'}).click();await page.getByRole('button',{name:'اركب / استدعِ السيارة'}).click();
 await page.waitForFunction(()=>document.querySelector('.world-canvas')?.dataset.vehicle==='driving');
 await page.waitForFunction(()=>document.querySelector('.world-canvas')?.dataset.carModel==='ready',null,{timeout:30000});
 assert.equal(await canvas.getAttribute('data-car-wheels'),'4');
 const before=await canvas.getAttribute('data-geographic');
 if(mobile) { const b=await page.getByRole('button',{name:'تحرك للأمام'}).boundingBox(); const cdp=await page.context().newCDPSession(page); await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]}); await page.waitForTimeout(4000); await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); }
 else {await page.keyboard.down('w');await page.waitForFunction(()=>Number(document.querySelector('.world-canvas')?.dataset.neighbourhoods)>=2,null,{timeout:90000});await page.keyboard.up('w');}
 await page.waitForTimeout(500);
 assert.notEqual(await canvas.getAttribute('data-geographic'),before,'car moves');
 if(process.env.SCENE_SCREENSHOTS)await page.screenshot({path:'.cache/driving-in-car.png'});
 await page.waitForTimeout(3000);await page.getByRole('button',{name:/انزل من السيارة/}).click();
 await page.waitForFunction(()=>document.querySelector('.world-canvas')?.dataset.vehicle==='parked');
 assert.ok(requests.some(([url,status])=>url.endsWith('/vehicle/generic-sedan.glb')&&status===200));assert.deepEqual(errors,[]);
 if(process.env.SCENE_SCREENSHOTS)await page.screenshot({path:'.cache/driving.png'});
 console.log(`PASS: summoned, entered, drove ${mobile ? 'on touch' : 'across neighbourhoods'}, and exited a loaded car model; no browser exceptions`);
} finally {await browser?.close();server.kill();}
