// Record 30 seconds of the actual fictional valley canvas, no audio.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:4193/FAST-DOLLARS/';await mkdir('showcase',{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4193','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});let browser;
try{
 const deadline=Date.now()+15000;while(true){try{if((await fetch(base)).ok)break;}catch{}if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:640,height:360}});await page.goto(base);await page.getByRole('button',{name:'ادخل العالم',exact:true}).click();await page.getByRole('button',{name:'ادخل التجربة'}).click();await page.locator('.world-canvas').waitFor();await page.waitForTimeout(3000);
 console.log('Starting 30s recording');
 await page.evaluate(()=>{
  const canvas=document.querySelector('.world-canvas');const rec=new MediaRecorder(canvas.captureStream(10),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:900000});window.recordingChunks=[];rec.ondataavailable=e=>{if(e.data.size)window.recordingChunks.push(e.data)};window.recorder=rec;rec.start();
  const key=(type,k)=>window.dispatchEvent(new KeyboardEvent(type,{key:k,bubbles:true}));
  key('keydown','w');setTimeout(()=>key('keyup','w'),10000);
  setTimeout(()=>{key('keydown',' ');key('keyup',' ');key('keydown','a')},10500);setTimeout(()=>key('keyup','a'),20500);
  setTimeout(()=>document.querySelector('.world-day-button')?.click(),21500);
 });
 await new Promise(r=>setTimeout(r,31000));
 console.log('Finishing recording');
 const b64=await page.evaluate(async()=>{await new Promise(resolve=>{window.recorder.onstop=resolve;window.recorder.stop()});const blob=new Blob(window.recordingChunks,{type:'video/webm'});return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})});
 await writeFile('showcase/rooh-valley-preview.webm',Buffer.from(b64,'base64'));console.log('Video saved');
}finally{await browser?.close();server.kill();}
