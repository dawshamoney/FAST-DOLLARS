// Exercise controls and layout with synthetic tiles on a small phone viewport.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4187/FAST-DOLLARS/', width=Number(process.env.PHONE_WIDTH || 375), height=Number(process.env.PHONE_HEIGHT || 667);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4187','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
  const deadline=Date.now()+15000;
  while(true){try{if((await fetch(base)).ok)break;}catch{} if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tile=await readFile('tests/fixtures/scene.pbf');
  await page.route('https://tiles.openfreemap.org/**',r=>new URL(r.request().url()).pathname==='/planet'?r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}}):r.fulfill({status:200,body:tile,contentType:'application/x-protobuf'}));
  await page.route('https://s3.amazonaws.com/**',r=>r.abort());
  await page.goto(base);await page.getByRole('button',{name:'استكشف الإسكندرية'}).click();await page.getByRole('button',{name:'اذهب لكورنيش الإسكندرية'}).click();
  await page.locator('.real-info').waitFor({state:'attached',timeout:60000}); const canvas=page.locator('.world-canvas');
  await page.waitForFunction(()=>!!document.querySelector('.world-canvas')?.dataset.geographic);
  const cdp=await context.newCDPSession(page), btn=page.getByRole('button',{name:'تحرك للأمام'}), rect=await btn.boundingBox();
  const point={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  const before=await canvas.getAttribute('data-geographic');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]}); await page.waitForTimeout(1800);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await page.waitForTimeout(400);
  const after=await canvas.getAttribute('data-geographic');assert.notEqual(before,after,'holding forward moves avatar');
  await page.waitForTimeout(600); assert.equal(await canvas.getAttribute('data-geographic'),after,'avatar stops after release');
  await page.getByRole('button',{name:'منظور العين'}).tap(); assert.equal(await page.getByRole('button',{name:'منظور الشخصية'}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'طيران'}).tap(); await page.getByRole('button',{name:'ارتفاع'}).waitFor();
  for (const name of ['ارتفاع','انخفاض','تحرك للأمام','اختر مكانًا','استعرض المدينة ثلاثي الأبعاد','استدعِ سيارة']) {
    const b=page.getByRole('button',{name}), box=await b.boundingBox();assert.ok(box && box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=height,`${name} must fit in viewport`);
    const hit=await b.evaluate((element,{x,y})=>element===document.elementFromPoint(x,y)?.closest('button'),{x:box.x+box.width/2,y:box.y+box.height/2});
    assert.ok(hit,`${name} is unobstructed`);
  }
  if(process.env.SCENE_SCREENSHOTS)await page.screenshot({path:'.cache/mobile-scene.png'});
  assert.deepEqual(errors,[]); console.log('PASS: phone movement stops on release, view and flight work, controls remain visible');
} finally {await browser?.close();server.kill();}
