'use strict';
const { chromium } = require('../../../work/browser-check/node_modules/playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRallyServer } = require('../server.cjs');

const outDir = path.resolve(__dirname, '..', '..');

async function checkMode(browser, baseUrl, query, filename, opts) {
  const ctx = await browser.newContext({
    viewport: opts.viewport,
    deviceScaleFactor: opts.dpr || 1,
    isMobile: !!opts.mobile,
    hasTouch: !!opts.mobile
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 500)); });

  await page.goto(`${baseUrl}/${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => Boolean(window.raliGame && window.__bootScripts), null, { timeout: 120000 });
  await page.waitForFunction(() => window.raliGame.state.raceTimeMs > 0, null, { timeout: 60000 });

  if (opts.advanceS) {
    await page.evaluate(s => { window.raliGame.state.s = s; window.raliGame.state.speed = 42; }, opts.advanceS);
  }
  await page.waitForFunction(() => window.raliGame.getRenderInfo().calls > 0, null, { timeout: 30000 });
  await page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r));
  });

  const info = await page.evaluate(() => ({
    isMobile: window.RALI_MOBILE,
    quality: window.raliGame.getQuality(),
    fpsBadgeVisible: !document.querySelector('#fps-badge')?.hidden,
    fpsBadgeText: document.querySelector('#fps-badge')?.textContent || '',
    render: window.raliGame.getRenderInfo()
  }));

  await page.screenshot({ path: path.join(outDir, filename) });
  assert.equal(info.isMobile, opts.expectMobile, `isMobile mismatch on ${filename}`);
  assert.equal(info.quality, opts.expectQuality, `quality mismatch on ${filename}`);
  if (opts.expectFpsBadge) assert.equal(info.fpsBadgeVisible, true, 'FPS badge must be visible');
  assert.deepEqual(errors, [], `Errors on ${filename}: ${errors.join(' | ')}`);
  console.log('PERF_CHECK_PASS', filename, JSON.stringify(info));
  await ctx.close();
  return info;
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
    const mobPalm = await checkMode(browser, baseUrl, '?track=baia-verde&jogar=1&mobile=1&fps=1', 'mobile-baia-palmeiras.png', {
      viewport: { width: 844, height: 390 }, dpr: 2.6, mobile: true, advanceS: 140,
      expectMobile: true, expectQuality: 'mobile', expectFpsBadge: true
    });
    const mobSakura = await checkMode(browser, baseUrl, '?track=rota-panoramica&jogar=1&mobile=1&fps=1', 'mobile-sakura.png', {
      viewport: { width: 844, height: 390 }, dpr: 2.6, mobile: true, advanceS: 270,
      expectMobile: true, expectQuality: 'mobile', expectFpsBadge: true
    });
    const deskSakura = await checkMode(browser, baseUrl, '?track=rota-panoramica&jogar=1&mobile=0', 'desktop-regressao.png', {
      viewport: { width: 1280, height: 720 }, dpr: 1, mobile: false, advanceS: 270,
      expectMobile: false, expectQuality: 'alto', expectFpsBadge: false
    });
    console.log('SUMMARY_COMPARISON', JSON.stringify({
      mobileCalls: mobSakura.render.calls,
      desktopCalls: deskSakura.render.calls,
      mobileTris: mobSakura.render.triangles,
      desktopTris: deskSakura.render.triangles,
      mobileDpr: mobSakura.render.pixelRatio,
      desktopDpr: deskSakura.render.pixelRatio,
      mobileBaiaCalls: mobPalm.render.calls
    }));
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('PERF_CHECK_FAIL:', err);
  process.exitCode = 1;
});
