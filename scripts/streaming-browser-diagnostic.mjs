// Deterministic production browser check: stub map tiles and walk/fly across a streamed boundary.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:4189/FAST-DOLLARS/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4189','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
  const deadline=Date.now()+15000;
  while (true) { try { if ((await fetch(url)).ok) break; } catch {} if (Date.now()>deadline||server.exitCode!==null) throw Error('preview unavailable'); await new Promise(r=>setTimeout(r,200)); }
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:800,height:550}});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  let fail=false, requests=0; const body=await readFile('tests/fixtures/road.pbf');
  await page.route('https://tiles.openfreemap.org/**',r=>{
    const path=new URL(r.request().url()).pathname;
    if (path==='/planet') return r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}});
    requests++; return fail ? r.fulfill({status:503,body:'unavailable'}) : r.fulfill({status:200,contentType:'application/x-protobuf',body,headers:{'cache-control':'no-store'}});
  });
  await page.route('https://s3.amazonaws.com/**',r=>r.abort());
  await page.goto(url); await page.getByRole('button',{name:'استكشف الإسكندرية'}).click(); await page.getByRole('button',{name:'اذهب لكورنيش الإسكندرية'}).click();
  await page.locator('.real-info').waitFor({timeout:60000});
  const canvas=page.locator('.world-canvas'); await page.waitForFunction(()=>!!document.querySelector('.world-canvas')?.dataset.geographic);
  const before=(await canvas.getAttribute('data-geographic')).split(',').map(Number);
  await page.getByRole('button',{name:'طيران'}).click();
  await page.keyboard.down('w');
  await page.waitForFunction(()=>Number(document.querySelector('.world-canvas')?.dataset.neighbourhoods)>=2,null,{timeout:90000});
  await page.keyboard.up('w');
  const after=(await canvas.getAttribute('data-geographic')).split(',').map(Number);
  assert.ok(Math.abs(after[0]-before[0])+Math.abs(after[1]-before[1])>.0004,'geographic position must change');
  assert.ok(requests>1); assert.deepEqual(errors,[]);
  console.log('PASS: avatar moved across an asynchronously replaced neighbourhood without reset',before,after,`requests=${requests}`);
  // Drive toward another boundary with tiles failing; old neighbourhood must remain interactive.
  fail=true; await page.keyboard.down('w');
  await page.getByText('تعذّر تحميل المنطقة التالية؛ سنحاول مجددًا.').waitFor({timeout:90000});
  await page.keyboard.up('w');
  assert.equal(await canvas.getAttribute('data-neighbourhoods'),'2');
  assert.equal(await page.getByRole('alert').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: failed streaming keeps the existing world and reports a retry');
  fail=false;
  await page.waitForFunction(()=>Number(document.querySelector('.world-canvas')?.dataset.neighbourhoods)>=3,null,{timeout:30000});
  assert.deepEqual(errors,[]);
  console.log('PASS: streaming resumes when the data service recovers');
} finally {await browser?.close();server.kill();}
