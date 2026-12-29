'use strict';
const { chromium } = require('../../../work/browser-check/node_modules/playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRallyServer } = require('../server.cjs');

const outDir = path.resolve(__dirname, '..', '..');

async function captureBiome(browser, baseUrl, query, filename, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const errors = [];
  const requested = [];
  page.on('request', req => requested.push(new URL(req.url()).pathname));
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)); });

  await page.goto(`${baseUrl}/${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => Boolean(window.raliGame && window.__bootScripts), null, { timeout: 120000 });
  assert.equal(requested.includes('/cenarios-trafego.js'), true, 'cenarios-trafego.js MUST load');
  await page.waitForFunction(() => window.raliGame.state.raceTimeMs > 0, null, { timeout: 60000 });

  if (opts.accel) {
    await page.keyboard.down('w');
    await page.keyboard.down('Shift');
    await page.waitForFunction(() => window.raliGame.state.speed > 8, null, { timeout: 45000 });
    await page.evaluate(() => {
      window.raliGame.state.speed = 58; // ~209 km/h para validar Motion Blur radial + FOV + 6a marcha
      window.raliGame.state.nitro = 80;
    });
    await page.waitForTimeout(700);
  }
  if (opts.camera === 1) {
    await page.keyboard.press('c');
    await page.waitForFunction(() => !document.querySelector('#windshield-fx').hidden, null, { timeout: 15000 });
    await page.waitForTimeout(600);
  }
  if (opts.advanceS) {
    await page.evaluate(s => { window.raliGame.state.s = s; }, opts.advanceS);
    await page.waitForTimeout(900);
  }
  if (opts.verifyPause) {
    await page.keyboard.press('p');
    await page.waitForTimeout(100);
    const before = await page.evaluate(() => document.querySelector('#traffic-btn')?.textContent || '');
    await page.click('#traffic-btn');
    const after = await page.evaluate(() => document.querySelector('#traffic-btn')?.textContent || '');
    assert.notEqual(before, after, '#traffic-btn must toggle traffic');
    await page.click('#traffic-btn');
    await page.keyboard.press('p');
    await page.waitForTimeout(300);
  }

  const snap = await page.evaluate(() => ({
    track: window.raliGame.track.id,
    s: window.raliGame.state.s,
    speedKmh: Math.round(window.raliGame.state.speed * 3.6),
    gear: window.raliGame.state.gear
  }));
  await page.screenshot({ path: path.join(outDir, filename) });
  if (opts.accel) {
    await page.keyboard.up('Shift');
    await page.keyboard.up('w');
  }
  assert.deepEqual(errors, [], `${filename} errors: ${errors.join(' | ')}`);
  console.log('BIOME_PASS', filename, snap);
  await ctx.close();
}

(async () => {
  const server = createRallyServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    // 1. Sakura Sunset + Torii gate + oncoming traffic + barricades + radial motion blur (>144 km/h)
    await captureBiome(browser, baseUrl, '?track=rota-panoramica&jogar=1&auto=0', 'bioma-sakura-torii.png', {
      accel: true, advanceS: 278, verifyPause: true
    });
    // 2. Tropical Palm Beach
    await captureBiome(browser, baseUrl, '?track=baia-verde&jogar=1&auto=0', 'bioma-baia-palmeiras.png', {
      accel: true, advanceS: 140
    });
    // 3. Storm Cliffs + 3D Rain + clean windshield camera
    await captureBiome(browser, baseUrl, '?track=fal%C3%A9sias-do-norte&jogar=1&auto=0', 'bioma-tempestade.png', {
      accel: true, camera: 1, advanceS: 165
    });
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('BIOME_FAIL:', err);
  process.exitCode = 1;
});
