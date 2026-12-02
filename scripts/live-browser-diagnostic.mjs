// Run on GitHub's hosted runner, where the public map service is reachable.
// Optional diagnostic, not a substitute for the deterministic unit tests.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4177', '--strictPort'], {
  env: { ...process.env, GITHUB_PAGES:'true' }, stdio: 'inherit'
});
let browser;
let summary = 'Live Alexandria browser diagnostic failed';
await mkdir('map-diagnostic', {recursive:true});
try {
  const deadline = Date.now() + 15000;
  while (true) {
    try { if ((await fetch('http://127.0.0.1:4177/FAST-DOLLARS/')).ok) break; } catch {}
    if (Date.now() > deadline || server.exitCode !== null) throw new Error('Preview server failed to start');
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless:true, args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:{width:960,height:700}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:4177/FAST-DOLLARS/');
  await page.getByRole('button', {name:'استكشف الإسكندرية'}).click();
  await page.getByRole('button', {name:'اذهب لكورنيش الإسكندرية'}).click();
  await Promise.race([page.locator('.real-info').waitFor({timeout:90000}), page.getByRole('alert').waitFor({timeout:90000})]);
  const failure = page.getByRole('alert');
  if (await failure.count()) throw new Error('Map unavailable: ' + await failure.innerText());
  const info = await page.locator('.real-info').innerText();
  const avatar = page.locator('.world-canvas');
  await page.waitForFunction(() => !!document.querySelector('.world-canvas')?.dataset.position);
  let moved = false;
  for (const key of ['w','a','s','d']) {
    const before = await avatar.getAttribute('data-position');
    await page.keyboard.down(key); await page.waitForTimeout(1100); await page.keyboard.up(key); await page.waitForTimeout(300);
    if (await avatar.getAttribute('data-position') !== before) { moved = true; break; }
  }
  if (!moved) throw new Error('Character did not change position in any direction');
  await page.getByRole('button', {name:'استدعِ سيارة'}).click();
  if (!await page.getByRole('button',{name:'اركب / استدعِ السيارة'}).count()) throw new Error('Could not summon car at live Alexandria spawn');
  await page.getByRole('button',{name:'اركب / استدعِ السيارة'}).click();
  if (!await page.getByRole('button',{name:/انزل من السيارة/}).count()) throw new Error('Could not enter car at live Alexandria spawn');
  await page.waitForFunction(()=>document.querySelector('.world-canvas')?.dataset.carModel==='ready',null,{timeout:30000});
  await page.screenshot({path:'map-diagnostic/alexandria-driving.png', timeout:45000});
  await page.screenshot({path:'map-diagnostic/driving-review.jpg',type:'jpeg',quality:40,timeout:45000});
  await page.getByRole('button',{name:/انزل من السيارة/}).click();
  if (!await page.getByRole('button',{name:'اركب / استدعِ السيارة'}).count()) throw new Error('Could not exit car at live Alexandria spawn');
  await page.getByRole('button', {name:'طيران'}).click();
  if (!await page.getByRole('button',{name:'الهبوط'}).count()) throw new Error('Flight control did not switch');
  await page.getByRole('button', {name:'الهبوط'}).click();
  await page.getByRole('button', {name:'استعرض المدينة ثلاثي الأبعاد'}).click();
  await page.locator('.maplibregl-canvas').waitFor({timeout:30000});
  await page.waitForFunction(() => Number(document.querySelector('.maplibregl-canvas')?.dataset.buildings) > 0, null, {timeout:60000});
  const before = await page.locator('.city-map-bottom b').innerText();
  await page.mouse.move(460,340); await page.mouse.down(); await page.mouse.move(580,350,{steps:12}); await page.mouse.up();
  await page.waitForTimeout(1000);
  const after = await page.locator('.city-map-bottom b').innerText();
  if (before === after) throw new Error('3D city map did not pan');
  await page.screenshot({path:'map-diagnostic/alexandria-city-map.png', timeout:45000});
  await page.setViewportSize({width:1280,height:720});
  await page.waitForTimeout(500);
  await page.screenshot({path:'map-diagnostic/city-review.jpg',type:'jpeg',quality:65,timeout:45000});
  await page.setViewportSize({width:960,height:700});
  await page.getByRole('button',{name:'إغلاق استعراض المدينة'}).click();
  if (!await page.locator('.real-info').count()) throw new Error('Could not return to walk mode');
  if (errors.length) throw new Error('Browser errors: ' + errors.join('; '));
  summary = 'Live walk + 3D map pan OK: ' + info.replace(/\s+/g, ' ').slice(-70);
  console.log(summary);
} catch (error) {
  summary = 'Live browser FAILED: ' + String(error.message).replace(/\s+/g, ' ').slice(0,95);
  console.error(error);
  process.exitCode = 1;
} finally {
  await writeFile('map-diagnostic/result.txt', summary);
  await browser?.close();
  server.kill();
}
