// Captures the fictional Starter Valley from the actual browser build (not live map data).
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:4192/FAST-DOLLARS/',out='showcase';
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4192','--strictPort'],{env:{...process.env,GITHUB_PAGES:'true'},stdio:'inherit'});
let browser;
try{
 const deadline=Date.now()+15000;while(true){try{if((await fetch(base)).ok)break;}catch{}if(Date.now()>deadline||server.exitCode!==null)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:1280,height:720}}), errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('button',{name:'ادخل العالم',exact:true}).click();await page.getByRole('button',{name:'ادخل التجربة'}).click();await page.locator('.world-canvas').waitFor();await page.waitForTimeout(4000);
 await page.screenshot({path:`${out}/01-valley.png`});
 await page.getByRole('button',{name:'طيران',exact:true}).click();await page.keyboard.down('w');await page.waitForTimeout(3500);await page.keyboard.up('w');
 await page.screenshot({path:`${out}/02-flight.png`});
 await page.getByRole('button',{name:'وقت الليل'}).click();await page.waitForTimeout(1800);await page.screenshot({path:`${out}/04-night.png`});
 await page.getByRole('button',{name:'خريطة الوادي'}).click();await page.waitForTimeout(500);await page.screenshot({path:`${out}/03-valley-map.png`});
 if(errors.length)throw Error(errors.join('; '));console.log('PASS: fictional valley, flight, map and night screenshots captured');
} finally {await browser?.close();server.kill();}
