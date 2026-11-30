// Production-build browser checks for boot and lazy-chunk failure recovery.
// Run with playwright-core installed and a Chrome/Chromium executable in CHROME_PATH.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:4189/FAST-DOLLARS/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4189','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try {
  const deadline=Date.now()+15000;
  while(true){try{if((await fetch(url)).ok)break;}catch{} if(Date.now()>deadline||server.exitCode!==null)throw Error('preview not available');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
  // Open the exact fragment shown in the user's screenshot.
  let page=await browser.newPage({viewport:{width:1000,height:850}});
  await page.goto(url+'#about');
  await page.getByRole('heading',{name:/ليس مجرد عالم آخر/}).waitFor();
  assert.ok(await page.locator('#root').innerText());
  console.log('PASS: #about renders on a fresh production load');
  await page.close();

  // Entry JS can fail before React or its boundary exists.
  page=await browser.newPage();
  const entry='**/assets/index-*.js';
  await page.route(entry,r=>r.abort('failed'));
  await page.goto(url+'#about');
  await page.getByRole('heading',{name:'جارٍ تشغيل رُوح…'}).waitFor();
  await page.unroute(entry);
  await page.getByRole('link',{name:'إعادة تحميل الصفحة'}).click();
  await page.getByRole('heading',{name:/عالمٌ يشبه/}).waitFor();
  assert.match(page.url(),/rooh_reload=/); assert.match(page.url(),/#about$/);
  console.log('PASS: blocked entry shows fallback, and its retry restores the app');
  await page.close();

  const noJs = await browser.newContext({javaScriptEnabled:false});
  page = await noJs.newPage();
  await page.goto(url+'#about');
  await page.getByRole('heading',{name:'جارٍ تشغيل رُوح…'}).waitFor();
  assert.match(await page.locator('#root').innerHTML(), /يلزم تفعيل JavaScript/);
  assert.equal(await page.getByRole('link',{name:'إعادة تحميل الصفحة'}).count(),1);
  await noJs.close();
  console.log('PASS: fallback remains available when JavaScript is disabled');

  // A stale lazy chunk receives one guarded reload, then a visible fallback if still missing.
  page=await browser.newPage();
  await page.route('**/assets/earth-*.js',r=>r.abort('failed'));
  await page.goto(url+'#about');
  await page.getByRole('button',{name:'استكشف الإسكندرية'}).click();
  await page.waitForURL(/rooh_reload=/,{timeout:15000});
  await page.getByRole('button',{name:'استكشف الإسكندرية'}).click();
  await page.getByRole('heading',{name:'تعذّر فتح الصفحة'}).waitFor({timeout:15000});
  assert.equal(await page.getByRole('button',{name:'إعادة تحميل الصفحة'}).count(),1);
  console.log('PASS: missing lazy chunk reloads once then shows an actionable error');
  await page.close();
} finally { await browser?.close(); server.kill(); }
