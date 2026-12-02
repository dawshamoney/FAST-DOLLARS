// Captures the fictional Starter Valley from the actual browser build (not live map data).
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:4192/FAST-DOLLARS/',out='showcase';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4192','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try{
 const deadline=Date.now()+15000;while(true){try{if((await fetch(base)).ok)break;}catch{}if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:720}}), errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('button',{name:'ادخل العالم',exact:true}).click();await page.getByRole('button',{name:'ادخل التجربة'}).click();await page.locator('.world-canvas').waitFor();await page.waitForTimeout(4000);
 await page.screenshot({path:`${out}/01-valley.png`});
 await page.getByRole('button',{name:'طيران',exact:true}).click();await page.keyboard.down('w');await page.waitForTimeout(3500);await page.keyboard.up('w');
 await page.screenshot({path:`${out}/02-flight.png`});
 // Point the camera toward the coast by moving further through the fictional valley.
 await page.keyboard.down('w');await page.waitForTimeout(3500);await page.keyboard.up('w');await page.screenshot({path:`${out}/03-coast.png`});
 await page.getByRole('button',{name:'وقت الليل'}).click();await page.waitForTimeout(1500);await page.screenshot({path:`${out}/04-night.png`});
 await page.getByRole('button',{name:'وقت النهار'}).click();
 // Record only the actual WebGL canvas, no overlays or external footage.
 const supported=await page.evaluate(()=>MediaRecorder.isTypeSupported('video/webm;codecs=vp9'));if(!supported)throw Error('VP9 WebM recording unsupported');
 await page.evaluate(()=>{const canvas=document.querySelector('.world-canvas'); const rec=new MediaRecorder(canvas.captureStream(24),{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:2500000});window.roohChunks=[];rec.ondataavailable=e=>{if(e.data.size)window.roohChunks.push(e.data)};window.roohRecorder=rec;rec.start();});
 await page.keyboard.down('s');await page.waitForTimeout(8000);await page.keyboard.up('s');
 await page.mouse.move(650,350);await page.mouse.down();await page.mouse.move(850,355,{steps:30});await page.mouse.up();
 await page.keyboard.down('w');await page.waitForTimeout(8000);await page.keyboard.up('w');
 await page.getByRole('button',{name:'وقت الليل'}).click();await page.waitForTimeout(6500);await page.getByRole('button',{name:'وقت النهار'}).click();await page.waitForTimeout(7500);
 const data=await page.evaluate(async()=>{await new Promise(resolve=>{window.roohRecorder.onstop=resolve;window.roohRecorder.stop()});const blob=new Blob(window.roohChunks,{type:'video/webm'});return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})});
 await writeFile(`${out}/rooh-valley-preview.webm`,Buffer.from(data,'base64'));
 if(errors.length)throw Error(errors.join('; '));console.log('PASS: fictional valley screenshots and 30+ second WebM captured');
} finally {await browser?.close();server.kill();}
