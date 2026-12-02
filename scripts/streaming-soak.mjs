// Long-running, deterministic browser soak: no external map requests. SOAK_MS defaults to 2 minutes.
// It drives repeatedly across 100m neighbourhoods, temporarily fails tiles and observes recovery.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const duration=Number(process.env.SOAK_MS || 120000), port=Number(process.env.SOAK_PORT || 4185), base=`http://127.0.0.1:${port}/FAST-DOLLARS/`;
if (!Number.isFinite(duration) || duration<30000) throw Error('SOAK_MS must be at least 30000');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
  const deadline=Date.now()+15000;
  while(true){try{if((await fetch(base)).ok)break;}catch{} if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,250));}
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:480,height:320}}), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/THREE\.WebGLProgram|shader error|VALIDATE_STATUS/i.test(m.text())) errors.push(m.text());});
  const tile=await readFile('tests/fixtures/road.pbf'); let fail=false, requests=0, failedRequests=0, recoveredRequests=0, recoveryWindow=false;
  await page.route('https://tiles.openfreemap.org/**',r=>{
    if(new URL(r.request().url()).pathname==='/planet')return r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}});
    requests++; if (fail) failedRequests++; else if (recoveryWindow) recoveredRequests++; return fail ? r.fulfill({status:503,body:'unavailable'}) : r.fulfill({status:200,body:tile,contentType:'application/x-protobuf',headers:{'cache-control':'no-store'}});
  });
  await page.route('https://s3.amazonaws.com/**',r=>r.abort());
  await page.goto(base); await page.getByRole('button',{name:'استكشف الإسكندرية'}).click(); await page.getByRole('button',{name:'اذهب لكورنيش الإسكندرية'}).click();
  await page.locator('.real-info').waitFor({state:'attached',timeout:60000});
  const canvas=page.locator('.world-canvas'); await page.waitForFunction(()=>!!document.querySelector('.world-canvas')?.dataset.geographic);
  await page.getByRole('button',{name:'طيران'}).click(); await page.keyboard.down('Shift'); await page.keyboard.down('w');
  const cdp=await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  const start=Date.now(), initial=await canvas.getAttribute('data-geographic'); let count=1, failed=false, recovered=false, startHeap, maxHeap=0;
  while(Date.now()-start<duration){
    await page.waitForTimeout(Math.min(30000,duration-(Date.now()-start)));
    const elapsed=Date.now()-start;
    if (!failed && elapsed > 45000) { fail=true; failed=true; console.log('Introducing temporary map service failure'); }
    if (failed && !recovered && elapsed > 75000) { fail=false; recoveryWindow=true; recovered=true; console.log('Map service available again'); }
    count=Number(await canvas.getAttribute('data-neighbourhoods'));
    assert.ok(count>=1); assert.equal(await page.getByRole('alert').count(),0); assert.deepEqual(errors,[]);
    const metrics=await cdp.send('Performance.getMetrics'); const heap=metrics.metrics.find(m=>m.name==='JSHeapUsedSize')?.value || 0;
    startHeap ??= heap; maxHeap=Math.max(maxHeap,heap);
    console.log(JSON.stringify({elapsed:Math.round(elapsed/1000),neighbourhoods:count,requests,heapMB:Math.round(heap/1048576),position:await canvas.getAttribute('data-geographic')}));
  }
  await page.keyboard.up('w'); await page.keyboard.up('Shift');
  assert.ok(count>2,'must cross multiple neighbourhoods'); assert.notEqual(await canvas.getAttribute('data-geographic'),initial); assert.deepEqual(errors,[]);
  if (duration >= 120000) { assert.ok(failedRequests > 0, 'temporary outage must affect actual requests'); assert.ok(recoveredRequests > 0, 'service must receive requests after restoration'); }
  console.log(`PASS: ${Math.round(duration/1000)}s movement, ${count} neighbourhoods; sampled JS heap ${Math.round(startHeap/1048576)}–${Math.round(maxHeap/1048576)} MB (not GPU memory); outage requests ${failedRequests}, post-recovery requests ${recoveredRequests}`);
} finally {await browser?.close();server.kill();}
