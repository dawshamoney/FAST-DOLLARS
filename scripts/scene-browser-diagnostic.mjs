// Synthetic map tiles exercise GPU shaders, camera modes, and day/night lighting.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4188/FAST-DOLLARS/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4188','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
  const deadline=Date.now()+15000;
  while(true){try{if((await fetch(base)).ok)break;}catch{} if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:800,height:550}});
  const errors=[],glErrors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(/THREE\.WebGLProgram|shader error|VALIDATE_STATUS/i.test(msg.text()))glErrors.push(msg.text());});
  const tile=await readFile('tests/fixtures/scene.pbf');
  await page.route('https://tiles.openfreemap.org/**',r=>new URL(r.request().url()).pathname==='/planet' ? r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}}) : r.fulfill({status:200,contentType:'application/x-protobuf',body:tile}));
  await page.route('https://s3.amazonaws.com/**',r=>r.abort());
  await page.clock.setFixedTime(new Date('2026-06-21T10:00:00Z'));
  await page.goto(base); await page.getByRole('button',{name:'استكشف الإسكندرية'}).click(); await page.getByRole('button',{name:'اذهب لكورنيش الإسكندرية'}).click();
  await page.locator('.real-info').waitFor({timeout:60000});
  const info=await page.locator('.real-info').innerText(); assert.match(info,/مساحة مياه/); assert.doesNotMatch(info,/0 مساحة مياه/);
  await page.waitForTimeout(1200);
  // Sample the same unobstructed patch of sky without moving the camera; motion or
  // animated water must not make a broken day/night implementation pass this check.
  const luminance = async buffer => page.evaluate(async encoded => {
    const image=new Image(); image.src='data:image/png;base64,'+encoded; await image.decode();
    const c=document.createElement('canvas'); c.width=image.width;c.height=image.height;
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(380,90,40,30).data; let sum=0;
    for(let i=0;i<pixels.length;i+=4)sum+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
    return sum/(pixels.length/4);
  },buffer.toString('base64'));
  const day=await page.screenshot();
  if (process.env.SCENE_SCREENSHOTS) await page.screenshot({path:'.cache/scene-day.png'});
  await page.clock.setFixedTime(new Date('2026-06-21T22:00:00Z'));
  await page.waitForTimeout(1000);
  const night=await page.screenshot();
  if (process.env.SCENE_SCREENSHOTS) await page.screenshot({path:'.cache/scene-night.png'});
  const daySky=await luminance(day),nightSky=await luminance(night);
  assert.ok(daySky > nightSky + 10,`sky should be brighter at noon: ${daySky} vs ${nightSky}`);
  await page.getByRole('button',{name:'منظور العين'}).click();
  assert.equal(await page.getByRole('button',{name:'منظور الشخصية'}).getAttribute('aria-pressed'),'true');
  const canvas=page.locator('.world-canvas'), pos=await canvas.getAttribute('data-geographic');
  await page.keyboard.down('w'); await page.waitForTimeout(1500); await page.keyboard.up('w');
  await page.waitForTimeout(350); assert.notEqual(await canvas.getAttribute('data-geographic'),pos);
  await page.keyboard.press('v'); assert.equal(await page.getByRole('button',{name:'منظور العين'}).getAttribute('aria-pressed'),'false');
  assert.deepEqual(errors,[]); assert.deepEqual(glErrors,[]);
  console.log('PASS: water and sky shaders compile, views move, and day/night changes render');
} finally { await browser?.close(); server.kill(); }
