import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4191/FAST-DOLLARS/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4191','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
 const deadline=Date.now()+15000;while(true){try{if((await fetch(base)).ok)break;}catch{}if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:1200,height:800},permissions:['geolocation'],geolocation:{latitude:31.21439,longitude:29.91943}}),page=await ctx.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const tile=await readFile('tests/fixtures/road.pbf');
 await page.route('https://tiles.openfreemap.org/**',r=>new URL(r.request().url()).pathname==='/planet'?r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}}):r.fulfill({status:200,body:tile,contentType:'application/x-protobuf'}));
 await page.route('https://s3.amazonaws.com/**',r=>r.abort());
 let searches=0;
 await page.route('https://photon.komoot.io/**',r=>{searches++;return r.fulfill({json:{features:[{geometry:{type:'Point',coordinates:[29.91943,31.21439]},properties:{name:'Alexandria',country:'Egypt'}}]}})});
 await page.goto(base); await page.getByRole('button',{name:'Switch language to English'}).click();
 assert.equal(await page.locator('html').getAttribute('lang'),'en');
 await page.getByRole('button',{name:'Explore Alexandria'}).click();
 await page.getByLabel('Search a city or place').fill('Alexandria'); assert.equal(searches,0,'no automatic search');
 await page.getByRole('button',{name:'Search',exact:true}).click();await page.getByRole('button',{name:'Alexandria, Egypt'}).waitFor();assert.equal(searches,1);
 await page.getByRole('button',{name:'Go to my location'}).click();
 await page.getByText('Experimental geographic exploration').waitFor({timeout:60000});
 const coords=await page.locator('.world-canvas').getAttribute('data-geographic');
 assert.ok(coords); const [lat,lng]=coords.split(',').map(Number); assert.ok(Math.abs(lat-31.21439)<.002 && Math.abs(lng-29.91943)<.002,coords);
 await page.getByRole('button',{name:'العربية'}).click(); await page.getByText('استكشاف جغرافي تجريبي').waitFor();
 await page.getByRole('button',{name:'اختر مكانًا',exact:true}).click(); await page.getByRole('button',{name:'انتقل إلى موقعي'}).waitFor();
 await ctx.clearPermissions();await page.getByRole('button',{name:'انتقل إلى موقعي'}).click();await page.getByText(/رُفض إذن الموقع/).waitFor();
 assert.deepEqual(errors,[]); await ctx.close();
 const mobile=await browser.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true});const phone=await mobile.newPage();await phone.goto(base);await phone.getByRole('button',{name:'استكشف الإسكندرية'}).click();await phone.getByRole('button',{name:'انتقل إلى موقعي'}).scrollIntoViewIfNeeded();await phone.locator('.earth-consent').evaluate(el=>{el.scrollTop=el.scrollHeight});assert.ok(await phone.locator('.earth-consent').evaluate(el=>el.scrollTop>0),'phone consent remains scrollable');await mobile.close();
 console.log('PASS: language switching, explicit search, geolocation consent, nearby spawn and denial');
} finally {await browser?.close();server.kill();}
