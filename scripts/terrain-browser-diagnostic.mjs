// Synthetic Terrarium image exercises the real elevation-loading path in Chromium.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4180/FAST-DOLLARS/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4180','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
 const deadline=Date.now()+15000;while(true){try{if((await fetch(base)).ok)break;}catch{}if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:800,height:550}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const tile=await readFile('tests/fixtures/scene.pbf');
 // 0–30 m synthetic surface, Terrarium RGB, generated entirely locally.
 const png=Buffer.from(await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),im=ctx.createImageData(256,256);
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,h=Math.round(15+10*Math.sin(x/27)*Math.sin(y/31));im.data[i]=128;im.data[i+1]=h;im.data[i+2]=0;im.data[i+3]=255;}
   ctx.putImageData(im,0,0);return c.toDataURL('image/png').split(',')[1];
 }),'base64');
 await page.route('https://tiles.openfreemap.org/**',r=>new URL(r.request().url()).pathname==='/planet'?r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}}):r.fulfill({status:200,body:tile,contentType:'application/x-protobuf'}));
 await page.route('https://s3.amazonaws.com/**',r=>r.fulfill({status:200,body:png,contentType:'image/png',headers:{'access-control-allow-origin':'*'}}));
 await page.goto(base);await page.getByRole('button',{name:'استكشف الإسكندرية'}).click();await page.getByRole('button',{name:'اذهب لكورنيش الإسكندرية'}).click();
 await page.locator('.real-info').waitFor({timeout:60000});assert.doesNotMatch(await page.locator('.real-info').innerText(),/أرض مستوية مؤقتًا/);
 const canvas=page.locator('.world-canvas');await page.keyboard.down('w');await page.waitForTimeout(3000);await page.keyboard.up('w');await page.waitForTimeout(2000);
 const surface=Number(await canvas.getAttribute('data-surface-y')),actor=Number(await canvas.getAttribute('data-actor-y'));
 assert.ok(Number.isFinite(surface)&&Number.isFinite(actor));assert.ok(Math.abs(surface-actor)<.3,`actor ${actor} should stand on surface ${surface}`);
 assert.deepEqual(errors,[]);console.log('PASS: synthetic elevation loaded and avatar followed rendered surface');
} finally {await browser?.close();server.kill();}
