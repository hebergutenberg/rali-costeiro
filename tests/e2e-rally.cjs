'use strict';
const { chromium } = require('../../../work/browser-check/node_modules/playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRallyServer } = require('../server.cjs');

const outDir = path.resolve(__dirname, '..', '..');

async function run() {
  const server = createRallyServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });

  try {
    // 1. Menu + lazy loading check
    const ctx1 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx1.newPage();
    const requested = [];
    const errors = [];
    page.on('request', req => requested.push(new URL(req.url()).pathname));
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)); });

    await page.goto(`${baseUrl}/`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => Boolean(window.raliGame && window.__bootScripts), null, { timeout: 120000 });
    await page.waitForTimeout(2200);

    // Assert lazy loading skipped unused heavy bundles
    assert.equal(requested.includes('/modelos-rali.js'), false, 'modelos-rali.js must NOT load in coastal mode');
    assert.equal(requested.includes('/sky-rali-data.js'), false, 'sky-rali-data.js must NOT load with etapa19');
    assert.equal(requested.includes('/sky-costeiro-data.js'), false, 'sky-costeiro-data.js must NOT load with etapa19');
    assert.equal(requested.includes('/modelos-arvores-costeiras-data.js'), false, 'unused tree data must NOT load');
    assert.equal(requested.includes('/cumulos.js'), true, 'cumulos.js MUST load');
    assert.equal(requested.includes('/modelos-rali-core.js'), true, 'modelos-rali-core.js MUST load');
    assert.equal(requested.includes('/mundo-vivo.js'), true, 'mundo-vivo.js MUST load');

    await page.screenshot({ path: path.join(outDir, 'melhoria-menu.png') });
    console.log('MENU_PASS', { scriptsCount: requested.filter(p => p.endsWith('.js')).length, errors });

    // 2. Start race on Rota Panoramica (7.5 km) and verify controls, drift, nitro, guardrail, rival steering, camera, pause
    await page.goto(`${baseUrl}/?track=rota-panoramica&jogar=1&auto=0`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => Boolean(window.raliGame), null, { timeout: 120000 });

    const trackInfo = await page.evaluate(() => window.raliGame.track);
    assert.equal(trackInfo.id, 'rota-panoramica');
    assert.equal(trackInfo.length, 7500);

    // Wait for first WebGL frame to compile and run
    await page.waitForFunction(() => window.raliGame.state.raceTimeMs > 0, null, { timeout: 60000 });

    // Manual throttle W — hold until car actually advances under SwiftShader
    await page.keyboard.down('w');
    await page.waitForFunction(() => window.raliGame.state.s > 3 && window.raliGame.state.speed > 2, null, { timeout: 45000 });
    const afterAccel = await page.evaluate(() => ({
      s: window.raliGame.state.s,
      speed: window.raliGame.state.speed,
      gear: window.raliGame.state.gear,
      nitroBefore: window.raliGame.state.nitro
    }));

    // Check guardrail clamp & independent rival wheels
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down(' ');
    await page.waitForFunction(() => window.raliGame.state.side > 6.2, null, { timeout: 45000 });
    await page.waitForFunction(() => window.raliGame.state.raceTimeMs > 0, null, { timeout: 30000 });
    const steerCheck = await page.evaluate(() => {
      const p = window.raliGame.player;
      const r0 = window.raliGame.rivals[0].car;
      const pWheelY = p.userData.direcionais?.[0]?.rotation?.y ?? 0;
      const rWheelY = r0.userData.direcionais?.[0]?.rotation?.y ?? 0;
      return {
        side: window.raliGame.state.side,
        drift: window.raliGame.state.driftAngle,
        nitro: window.raliGame.state.nitro,
        pWheelY,
        rWheelY
      };
    });
    await page.keyboard.up(' ');
    await page.keyboard.up('ArrowRight');

    assert.ok(steerCheck.side <= 6.56, `Guardrail collision must clamp side <= 6.55, got ${steerCheck.side}`);
    assert.ok(Math.abs(steerCheck.pWheelY) > 0.05, `Player front wheel must turn, got ${steerCheck.pWheelY}`);
    assert.notEqual(Math.round(steerCheck.pWheelY * 100), Math.round(steerCheck.rWheelY * 100), 'Rival wheels must NOT mirror player keyboard');

    // Nitro burst + steer back to center for nice screenshot
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => window.raliGame.state.side < 2.2, null, { timeout: 45000 });
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.down('Shift');
    await page.waitForFunction(() => window.raliGame.state.nitroActive || window.raliGame.state.speed > 12, null, { timeout: 45000 });
    await page.keyboard.up('Shift');
    await page.keyboard.up('w');

    // Assert AAA HUD elements exist and old quick-actions bar is gone
    const hudCheck = await page.evaluate(() => ({
      rpmArc: !!document.querySelector('#hud-rpm-arc'),
      nitroArc: !!document.querySelector('#hud-nitro-arc'),
      minimap: !!document.querySelector('#hud-minimap-path'),
      speed: !!document.querySelector('#hud-speed'),
      gear: !!document.querySelector('#hud-gear'),
      pacenote: !!document.querySelector('#pacenote'),
      quickActionsGone: !document.querySelector('.quick-actions')
    }));
    assert.deepEqual(hudCheck, {
      rpmArc: true, nitroArc: true, minimap: true, speed: true, gear: true, pacenote: true, quickActionsGone: true
    }, `AAA HUD check failed: ${JSON.stringify(hudCheck)}`);

    // Camera toggle & screenshots (chase view + sculpted hood cam!)
    await page.screenshot({ path: path.join(outDir, 'aaa-final-corrida.png') });
    await page.keyboard.press('c');
    const camAfterC = await page.evaluate(() => window.raliGame.state.cameraMode);
    assert.equal(camAfterC, 1, 'Pressing C must switch to hood camera');
    // Wait one frame for hoodRig to render cleanly
    await page.waitForFunction(() => !window.raliGame.player.visible, null, { timeout: 25000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(outDir, 'aaa-final-capo.png') });

    // Pause toggle + accessible focus + reduce-shake + difficulty toggle
    await page.keyboard.press('p');
    await page.waitForTimeout(80);
    const pauseCheck = await page.evaluate(() => ({
      paused: window.raliGame.state.paused,
      focusedId: document.activeElement?.id || '',
      shakeBefore: document.querySelector('#shake-btn')?.textContent || '',
      diffBefore: document.querySelector('#diff-btn')?.textContent || ''
    }));
    assert.equal(pauseCheck.paused, true, 'Pressing P must pause');
    assert.equal(pauseCheck.focusedId, 'resume-btn', 'Pause overlay must focus #resume-btn');
    await page.click('#shake-btn');
    const shakeAfter = await page.evaluate(() => document.querySelector('#shake-btn')?.textContent || '');
    assert.notEqual(shakeAfter, pauseCheck.shakeBefore, '#shake-btn must toggle shake label');
    await page.click('#shake-btn');
    await page.click('#diff-btn');
    const diffAfter = await page.evaluate(() => document.querySelector('#diff-btn')?.textContent || '');
    assert.notEqual(diffAfter, pauseCheck.diffBefore, '#diff-btn must toggle difficulty');
    await page.keyboard.press('p');
    assert.equal(await page.evaluate(() => window.raliGame.state.paused), false, 'Pressing P again must resume');

    assert.deepEqual(errors, [], `Console/page errors found: ${errors.join(' | ')}`);
    console.log('RACE_PASS', { trackInfo, afterAccel, steerCheck, camAfterC, hudCheck, pauseCheck });
    await ctx1.close();

    // 3. Multiplayer E2E: real browser host tab + simulated remote guest joining, racing, finishing & rematch
    const ctxA = await browser.newContext({ viewport: { width: 900, height: 600 } });
    const pageA = await ctxA.newPage();
    const mpErrors = [];
    pageA.on('pageerror', e => mpErrors.push('A:' + e.message));

    await pageA.goto(`${baseUrl}/?track=costa-pos-chuva&close=1&etapa15=0&etapa07=0`, { waitUntil: 'load', timeout: 120000 });
    await pageA.waitForFunction(() => Boolean(window.raliGame), null, { timeout: 120000 });

    await pageA.keyboard.press('p');
    await pageA.waitForFunction(() => !document.querySelector('#pause-overlay').hidden, null, { timeout: 10000 });
    await pageA.click('#friends-open');
    await pageA.fill('#racer-name', 'PilotoA');
    await pageA.click('#create-room');
    await pageA.waitForFunction(() => document.querySelector('#room-code-label')?.textContent?.length === 6, null, { timeout: 15000 });
    const roomCode = (await pageA.locator('#room-code-label').textContent()).trim();

    const joinRes = await fetch(`${baseUrl}/api/rooms/${roomCode}/join`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'PilotoB' })
    });
    assert.equal(joinRes.status, 201);
    const guest = await joinRes.json();

    await pageA.waitForFunction(() => document.querySelectorAll('#players li').length === 2, null, { timeout: 15000 });
    await pageA.click('#start-race');
    await pageA.waitForFunction(() => window.raliGame.state.online && !window.raliGame.state.waiting, null, { timeout: 15000 });

    // Send moving remote state and confirm host sees interpolated remote car
    await fetch(`${baseUrl}/api/rooms/${roomCode}/poll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        playerId: guest.playerId,
        state: { s: 42, side: 1.5, speed: 24, steer: 0.2, drift: -0.05, time: 1800, finished: false }
      })
    });
    await pageA.waitForFunction(() => window.raliGame.rivals.some(r => r.active && r.net && r.net.s >= 40), null, { timeout: 15000 });
    const remoteState = await pageA.evaluate(() => {
      const r = window.raliGame.rivals.find(x => x.active);
      return { visible: r.car.visible, s: r.s, netS: r.net?.s, steer: r.net?.steer };
    });
    assert.equal(remoteState.visible, true, 'Remote player car must be visible in host tab');

    // Host triggers rematch (/reset)
    const resetRes = await fetch(`${baseUrl}/api/rooms/${roomCode}/reset`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId: await pageA.evaluate(() => JSON.parse(sessionStorage.getItem('rali-room-session-v1')).playerId) })
    });
    assert.equal(resetRes.status, 200);
    await pageA.waitForFunction(() => window.raliGame.state.waiting === true, null, { timeout: 15000 });

    assert.deepEqual(mpErrors, [], `Multiplayer errors: ${mpErrors.join(' | ')}`);
    console.log('MULTIPLAYER_PASS', { roomCode, remoteState, rematchReset: true });

    await ctxA.close();
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch(err => {
  console.error('E2E_FAIL:', err);
  process.exitCode = 1;
});
