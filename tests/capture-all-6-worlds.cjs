'use strict';
const { chromium } = require('../../../work/browser-check/node_modules/playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRallyServer } = require('../server.cjs');

const outDir = path.resolve(__dirname, '..', '..');

async function capture(browser, baseUrl, query, filename, opts = {}) {
  const ctx = await browser.newContext({
    viewport: opts.viewport || { width: 1280, height: 720 },
    isMobile: !!opts.mobile,
    hasTouch: !!opts.mobile
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 500)); });

  await page.goto(`${baseUrl}/${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => Boolean(window.raliGame && window.__bootScripts), null, { timeout: 120000 });
  if (!opts.menu) {
    await page.waitForFunction(() => window.raliGame.state.raceTimeMs > 0, null, { timeout: 60000 });
    await page.evaluate(s => {
      window.raliGame.state.s = s;
      window.raliGame.state.speed = 46;
      window.raliGame.state.side = 0.8;
    }, opts.s || 220);
  }
  await page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r));
  });
  await page.screenshot({ path: path.join(outDir, filename) });
  assert.deepEqual(errors, [], `Errors on ${filename}: ${errors.join(' | ')}`);
  console.log('WORLD_PASS', filename);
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
    await capture(browser, baseUrl, '?track=costa-pos-chuva', 'menu-6-mundos.png', { menu: true });
    await capture(browser, baseUrl, '?track=costa-pos-chuva&jogar=1&auto=0', 'mundo-1-costa.png', { s: 180 });
    await capture(browser, baseUrl, '?track=rota-panoramica&jogar=1&auto=0', 'mundo-2-sakura.png', { s: 270 });
    await capture(browser, baseUrl, '?track=porto-azul&jogar=1&auto=0', 'mundo-3-aurora.png', { s: 210 });
    await capture(browser, baseUrl, '?track=serra-do-mar&jogar=1&auto=0', 'mundo-4-neve.png', { s: 220 });
    await capture(browser, baseUrl, '?track=fal%C3%A9sias-do-norte&jogar=1&auto=0', 'mundo-5-tempestade.png', { s: 260 });
    await capture(browser, baseUrl, '?track=baia-verde&jogar=1&auto=0', 'mundo-6-celeste.png', { s: 220 });
    await capture(browser, baseUrl, '?track=baia-verde&jogar=1&mobile=1', 'mundo-6-celeste-mobile.png', {
      s: 220, mobile: true, viewport: { width: 844, height: 390 }
    });
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => {
  console.error('WORLD_FAIL:', err);
  process.exitCode = 1;
});
