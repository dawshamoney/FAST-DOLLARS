import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4186/FAST-DOLLARS/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4186','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
 const deadline=Date.now()+15000;while(true){try{if((await fetch(base)).ok)break;}catch{}if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const tile=await readFile('tests/fixtures/scene.pbf');let osmRequests=0;
 await page.route('https://tile.openstreetmap.org/**',r=>{osmRequests++;return r.abort();});
 await page.route('https://tiles.openfreemap.org/**',r=>new URL(r.request().url()).pathname==='/planet'?r.fulfill({json:{tiles:['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf']}}):r.fulfill({status:200,body:tile,contentType:'application/x-protobuf'}));
 await page.route('https://s3.amazonaws.com/**',r=>r.abort());
 await page.goto(base);await page.getByRole('button',{name:'استكشف الإسكندرية'}).tap();
 await page.getByText('أو أدخل الإحداثيات مباشرة').tap();
 await page.getByLabel('خط العرض').fill('85');await page.getByLabel('خط الطول').fill('30');await page.getByRole('button',{name:'اذهب إلى الإحداثيات'}).tap();assert.equal(await page.getByRole('alert').count(),1);
 await page.getByLabel('خط العرض').fill('٣١٫٢١٤٣٩');await page.getByLabel('خط الطول').fill('٢٩٫٩١٩٤٣');await page.getByRole('button',{name:'اذهب إلى الإحداثيات'}).tap();
 await page.locator('.real-info').waitFor({timeout:60000});assert.match(await page.locator('.real-info h1').innerText(),/إحداثيات مختارة/);assert.equal(osmRequests,0);assert.deepEqual(errors,[]);
 console.log('PASS: validated coordinates travel directly to a 3D scene without opening 2D map');
} finally {await browser?.close();server.kill();}
