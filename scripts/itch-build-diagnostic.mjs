// Verify a relative-base HTML5 build at a nested iframe URL with deterministic map data.
import {chromium} from 'playwright-core';
import express from 'express';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const app=express();app.get('/',(req,res)=>res.send('<iframe src="/games/rooh/index.html" allow="geolocation" width="1100" height="700"></iframe>'));app.use('/games/rooh',express.static('.cache/itch-dist'));const server=app.listen(4194,'127.0.0.1');let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});const page=await browser.newPage({viewport:{width:1200,height:800}}),errors=[];page.on('response',r=>{if(r.status()>=400) console.log('HTTP',r.status(),r.url())});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const tile=await readFile('tests/fixtures/road.pbf');const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='rgb(128,0,0)';x.fillRect(0,0,256,256);return c.toDataURL().split(',')[1]}),'base64');
 await page.route('https://tiles.openfreemap.org/**',r=>new URL(r.request().url()).pathname==='/planet'?r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}}):r.fulfill({status:200,body:tile,contentType:'application/x-protobuf'}));
 await page.route('https://s3.amazonaws.com/**',r=>r.fulfill({body:png,contentType:'image/png',headers:{'access-control-allow-origin':'*'}}));
 await page.goto('http://127.0.0.1:4194/');const f=page.frameLocator('iframe');await f.getByRole('button',{name:'استكشف الإسكندرية'}).click();await f.getByRole('button',{name:'اذهب لكورنيش الإسكندرية'}).click();await f.locator('.real-info').waitFor({timeout:60000});await f.getByRole('button',{name:'استدعِ سيارة'}).click();await page.waitForTimeout(4000);
 assert.deepEqual(errors,[]);console.log('PASS: relative-base static build loads scene and car in a nested iframe without console errors (mock map data)');
}finally{await browser?.close();server.close();}
