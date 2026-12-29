'use strict';
const { chromium } = require('../../../work/browser-check/node_modules/playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRallyServer } = require('../server.cjs');

const outDir = path.resolve(__dirname, '..', '..');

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
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)); });

    await page.goto(`${baseUrl}/?track=rota-panoramica&jogar=1&auto=0`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => Boolean(window.raliGame && window.__bootScripts), null, { timeout: 120000 });
    await page.waitForFunction(() => window.raliGame.state.raceTimeMs > 0, null, { timeout: 60000 });

    // Wait 1 rendered frame so all traffic cars have valid world positions
    await page.waitForTimeout(800);

    // 1. Capture real 3D Hood camera (cameraMode === 1)
    await page.evaluate(() => {
      window.raliGame.state.side = 0.8;
      window.raliGame.state.speed = 46;
      window.raliGame.state.s = 250;
      window.raliGame.state.cameraMode = 1;
    });
    await page.keyboard.press('p'); // Wait — let's render 1 frame first before screenshot
    await page.keyboard.press('p');
    await page.waitForFunction(() => !document.querySelector('#windshield-fx').hidden, null, { timeout: 15000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(outDir, 'camera-capo.png') });
    console.log('CAPTURED camera-capo.png', await page.evaluate(() => ({
      s: Math.round(window.raliGame.state.s),
      cameraMode: window.raliGame.state.cameraMode,
      playerVisible: window.raliGame.player.visible
    })));

    // 2. Capture chase cam close-up of oncoming traffic cars on rota-panoramica
    await page.evaluate(() => {
      window.raliGame.state.cameraMode = 0;
      const elapsed = window.raliGame.state.raceTimeMs / 1000;
      // Place player right behind where trafego-0 (Van, s=190, speed=17), trafego-1 (Sedan GLB, s=248, speed=18.9), trafego-2 (SUV, s=306, speed=20.8) are approaching
      window.raliGame.state.side = 0.6;
      window.raliGame.state.speed = 0;
      window.raliGame.state.s = Math.max(40, 190 - 17 * elapsed - 22);
    });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(outDir, 'trafego-aaa-van.png') });
    console.log('CAPTURED trafego-aaa-van.png', await page.evaluate(() => ({
      s: Math.round(window.raliGame.state.s),
      raceTimeMs: Math.round(window.raliGame.state.raceTimeMs),
      playerVisible: window.raliGame.player.visible
    })));

    // Jump right ahead of trafego-1 (Sedan GLB)
    await page.evaluate(() => {
      const elapsed = window.raliGame.state.raceTimeMs / 1000;
      window.raliGame.state.s = Math.max(60, 248 - 18.9 * elapsed - 18);
      window.raliGame.state.side = 0.5;
    });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(outDir, 'trafego-aaa-sedan.png') });

    // Jump right ahead of trafego-2 (Pickup SUV)
    await page.evaluate(() => {
      const elapsed = window.raliGame.state.raceTimeMs / 1000;
      window.raliGame.state.s = Math.max(80, 306 - 20.8 * elapsed - 18);
      window.raliGame.state.side = 0.5;
    });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(outDir, 'trafego-aaa-suv.png') });

    // 3. Test rival obstacle avoidance & collision safety: put rival 0 right on the left lane facing oncoming traffic and wait 14 rendered frames
    const rivalStats = await page.evaluate(async () => {
      const g = window.raliGame;
      const r0 = g.rivals[0];
      const elapsed = g.state.raceTimeMs / 1000;
      r0.s = Math.max(80, 364 - 22.7 * elapsed - 35);
      r0.baseSide = -3.0;
      r0.currentSide = -3.0;
      const beforeSide = r0.currentSide;
      const samples = [];
      for (let f = 0; f < 14; f++) {
        await new Promise(res => requestAnimationFrame(res));
        samples.push(Number(r0.currentSide.toFixed(2)));
      }
      return {
        beforeSide,
        afterSide: Number(r0.currentSide.toFixed(2)),
        maxSide: Math.max(...samples),
        rS: Math.round(r0.s),
        steer: Number(r0.steer.toFixed(2))
      };
    });
    console.log('RIVAL_AVOID_CHECK', rivalStats);
    assert.ok(Math.abs(rivalStats.maxSide - rivalStats.beforeSide) > 0.35, `Expected rival to dodge obstacle, got ${JSON.stringify(rivalStats)}`);

    assert.deepEqual(errors, [], `Console/page errors: ${errors.join(' | ')}`);
    console.log('VERIFY_AAA_PASS');
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('VERIFY_AAA_FAIL:', err);
  process.exitCode = 1;
});
