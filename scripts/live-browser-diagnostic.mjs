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
  await page.getByRole('button', {name:'استكشف خريطة الأرض'}).click();
  await page.getByRole('button', {name:'افتح الخريطة'}).click();
  await page.getByRole('button', {name:/^الإسكندرية/}).click({timeout:20000});
  await page.getByRole('button', {name:'اذهب للمنطقة ثلاثية الأبعاد'}).click();
  await Promise.race([page.locator('.real-info').waitFor({timeout:90000}), page.getByRole('alert').waitFor({timeout:90000})]);
  const failure = page.getByRole('alert');
  if (await failure.count()) throw new Error('Map unavailable: ' + await failure.innerText());
  const info = await page.locator('.real-info').innerText();
  await page.getByRole('button', {name:'طيران'}).click();
  if (!await page.getByRole('button',{name:'الهبوط'}).count()) throw new Error('Flight control did not switch');
  await page.getByRole('button', {name:'الهبوط'}).click();
  await page.keyboard.down('w'); await page.waitForTimeout(800); await page.keyboard.up('w');
  const screenshot = await page.screenshot({path:'map-diagnostic/alexandria.png', timeout:45000});
  const thumbnail = await page.evaluate(async data => {
    const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 350;
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .3).split(',')[1];
  }, screenshot.toString('base64'));
  await writeFile('map-diagnostic/thumbnail.jpg', Buffer.from(thumbnail, 'base64'));
  if (errors.length) throw new Error('Browser errors: ' + errors.join('; '));
  summary = 'Live browser OK: ' + info.replace(/\s+/g, ' ').slice(-90);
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
