'use strict';
const { chromium } = require('../../../work/browser-check/node_modules/playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRallyServer } = require('../server.cjs');

const outDir = path.resolve(__dirname, '..', '..');

async function captureAndVerify(browser, baseUrl, query, filename, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const errors = [];
  const failedAssets = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 500)); });
  page.on('response', r => {
    const u = r.url();
    if (r.status() >= 400 && (u.includes('/assets/sfx/') || u.includes('/assets/facade-'))) {
      failedAssets.push(`${r.status()} ${u}`);
    }
  });

  await page.goto(`${baseUrl}/${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => Boolean(window.raliGame && window.__bootScripts), null, { timeout: 120000 });
  await page.waitForFunction(() => window.raliGame.state.raceTimeMs > 0, null, { timeout: 60000 });

  await page.evaluate(s => {
    window.raliGame.state.s = s;
    window.raliGame.state.speed = 46;
    window.raliGame.state.side = 0.8;
  }, opts.s || 220);

  if (opts.checkAudioAndControls) {
    await page.evaluate(() => { window.raliGame.audio.unlock(); });
    await page.waitForFunction(() => window.raliGame.audio.getLoadedSamples().length >= 12, null, { timeout: 20000 });
    const res = await page.evaluate(() => {
      const g = window.raliGame;
      const a = g.audio;
      const c = g.controls;
      const loadedSamples = a.getLoadedSamples();
      // Audio API smoke test (zero exceptions)
      a.setBiome(g.track.id === 'baia-verde' ? 'sky-viaduct' : 'coastal');
      const biome = a.getBiome();
      a.update({ speed: 48, rpm: 0.98, gear: 5, throttle: 1, nitroActive: false, driftAngle: 0.25, inPuddle: false, offRoad: false }, true);
      a.playShiftPop();
      a.playTurboFlutter(0.9);
      a.playAntiLagCrackle(2);
      a.playCarPass(0.7, true, 42);
      a.playCarPass(-0.7, false, 60);
      a.playFlyby(0.4);
      a.playThunder();
      a.playImpact(0.7);

      // Wall clamp test on sky-viaduct (walledLeft = true => must clamp >= -6.25!)
      const st = { s: 250, side: -5.8, speed: 35, vSide: -12, steer: -1, driftAngle: 0, nitro: 40, roll: 0, pitchOffset: 0, gear: 3, rpm: 0.6 };
      c.input.left = true; c.input.right = false; c.input.throttle = true; c.input.brake = false; c.input.handbrake = false;
      for (let i = 0; i < 30; i++) {
        c.step(st, 0.033, { coastal: true, walledLeft: true, length: 5000, half: 7, curvature: 0, drafting: false, rivals: [] });
      }
      const wallMinSide = Number(st.side.toFixed(3));

      // Drift + apex assist + nitro charge test
      const stD = { s: 250, side: 0, speed: 42, vSide: 0, steer: 1, driftAngle: 0, nitro: 40, roll: 0, pitchOffset: 0, gear: 4, rpm: 0.7 };
      c.input.left = false; c.input.right = true; c.input.throttle = true; c.input.handbrake = true;
      for (let i = 0; i < 20; i++) {
        c.step(stD, 0.033, { coastal: true, walledLeft: true, length: 5000, half: 7, curvature: 1.5, drafting: false, rivals: [] });
      }
      const driftNitroGain = Number((stD.nitro - 40).toFixed(2));
      const driftAngleMag = Number(Math.abs(stD.driftAngle).toFixed(3));

      // Reverse gear test when stopped holding brake
      const stR = { s: 100, side: 0, speed: 0, vSide: 0, steer: 0, driftAngle: 0, nitro: 40, roll: 0, pitchOffset: 0, gear: 1, rpm: 0 };
      c.clearKeys(); c.setAutoThrottle(false); c.input.brake = true;
      for (let i = 0; i < 10; i++) {
        c.step(stR, 0.05, { coastal: true, walledLeft: true, length: 5000, half: 7, curvature: 0, drafting: false, rivals: [] });
      }
      const reversedDist = Number((100 - stR.s).toFixed(2));
      c.clearKeys();
      return { biome, loadedCount: loadedSamples.length, loadedSamples, wallMinSide, driftNitroGain, driftAngleMag, reversedDist };
    });
    console.log('AUDIO_CONTROLS_CHECK', JSON.stringify(res));
    assert.equal(res.biome, 'sky-viaduct');
    assert.ok(res.loadedCount >= 12, `Expected >= 12 loaded MP3 samples, got ${res.loadedCount}`);
    assert.ok(res.wallMinSide >= -6.251, `Expected left wall clamp >= -6.25, got ${res.wallMinSide}`);
    assert.ok(res.driftNitroGain > 2, `Expected drift to charge nitro, got ${res.driftNitroGain}`);
    assert.ok(res.driftAngleMag > 0.15, `Expected visible drift angle, got ${res.driftAngleMag}`);
    assert.ok(res.reversedDist > 1.5, `Expected reverse gear to move back, got ${res.reversedDist}`);
  }

  await page.evaluate(async () => {
    for (let i = 0; i < 6; i++) await new Promise(r => requestAnimationFrame(r));
  });
  await page.screenshot({ path: path.join(outDir, filename) });
  assert.deepEqual(failedAssets, [], `Failed assets on ${filename}: ${failedAssets.join(' | ')}`);
  assert.deepEqual(errors, [], `Errors on ${filename}: ${errors.join(' | ')}`);
  console.log('SP_CHECK_PASS', filename);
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
    await captureAndVerify(browser, baseUrl, '?track=rota-panoramica&jogar=1&auto=0', 'predios-sakura-3404.png', { s: 3404 });
    await captureAndVerify(browser, baseUrl, '?track=rota-panoramica&jogar=1&auto=0', 'predios-sakura.png', { s: 2187 });
    await captureAndVerify(browser, baseUrl, '?track=porto-azul&jogar=1&auto=0', 'predios-aurora.png', { s: 220 });
    await captureAndVerify(browser, baseUrl, '?track=baia-verde&jogar=1&auto=0', 'predios-celeste.png', { s: 220, checkAudioAndControls: true });
    await captureAndVerify(browser, baseUrl, '?track=costa-pos-chuva&jogar=1&auto=0', 'casas-costa.png', { s: 180 });
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('SP_CHECK_FAIL:', err);
  process.exitCode = 1;
});
