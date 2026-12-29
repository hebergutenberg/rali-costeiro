'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createRallyServer, tracks } = require('../server.cjs');

let server;
let baseUrl;

before(async () => {
  server = createRallyServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
});

async function postJson(path, body = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('Static serving (gzip, ETag, cache)', () => {
  it('serves game.js gzip-encoded with ETag and returns 304 on If-None-Match', async () => {
    const res1 = await fetch(`${baseUrl}/game.js`, { headers: { 'accept-encoding': 'gzip' } });
    assert.equal(res1.status, 200);
    assert.equal(res1.headers.get('content-encoding'), 'gzip');
    const etag = res1.headers.get('etag');
    assert.ok(etag, 'ETag header must be present');
    assert.equal(res1.headers.get('cache-control'), 'no-cache');
    await res1.arrayBuffer();

    const res2 = await fetch(`${baseUrl}/game.js`, { headers: { 'if-none-match': etag } });
    assert.equal(res2.status, 304);
  });

  it('marks heavy immutable assets with public cache-control', async () => {
    const res = await fetch(`${baseUrl}/three.min.js`, { headers: { 'accept-encoding': 'gzip' } });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('cache-control') || '', /public,\s*max-age=3600/);
    await res.arrayBuffer();
  });

  it('includes rota-panoramica in supported tracks', () => {
    assert.equal(tracks.has('rota-panoramica'), true);
    assert.equal(tracks.size, 6);
  });
});

describe('Multiplayer rooms lifecycle', () => {
  it('creates room, enforces 4-player cap, syncs steer/drift/finish, supports host reset/rematch, transfers host on leave', async () => {
    const created = await postJson('/api/rooms', { name: 'Ana', track: 'rota-panoramica' });
    assert.equal(created.status, 201);
    assert.equal(created.data.track, 'rota-panoramica');
    assert.equal(created.data.isHost, true);
    const code = created.data.code;
    const p1 = created.data.playerId;

    const j2 = await postJson(`/api/rooms/${code}/join`, { name: 'Beto' });
    const j3 = await postJson(`/api/rooms/${code}/join`, { name: 'Caio' });
    const j4 = await postJson(`/api/rooms/${code}/join`, { name: 'Dani' });
    assert.equal(j2.status, 201);
    assert.equal(j3.status, 201);
    assert.equal(j4.status, 201);

    const j5 = await postJson(`/api/rooms/${code}/join`, { name: 'Extra' });
    assert.equal(j5.status, 409);

    const nonHostStart = await postJson(`/api/rooms/${code}/start`, { playerId: j2.data.playerId, track: 'rota-panoramica' });
    assert.equal(nonHostStart.status, 403);

    const started = await postJson(`/api/rooms/${code}/start`, { playerId: p1, track: 'rota-panoramica' });
    assert.equal(started.status, 200);
    assert.equal(started.data.phase, 'racing');

    const poll1 = await postJson(`/api/rooms/${code}/poll`, {
      playerId: p1,
      state: { s: 120, side: 2.1, speed: 28, steer: 0.45, drift: -0.22, time: 5400, finished: false }
    });
    assert.equal(poll1.status, 200);
    const ana = poll1.data.players.find(p => p.id === p1);
    assert.equal(ana.state.steer, 0.45);
    assert.equal(ana.state.drift, -0.22);

    const fin2 = await postJson(`/api/rooms/${code}/poll`, {
      playerId: j2.data.playerId,
      state: { s: 7500, side: 0, speed: 30, steer: 0, drift: 0, time: 245120, finished: true }
    });
    const betoFin = fin2.data.players.find(p => p.id === j2.data.playerId);
    assert.equal(betoFin.finishOrder, 1);
    assert.equal(betoFin.finishTime, 245120);

    const nonHostReset = await postJson(`/api/rooms/${code}/reset`, { playerId: j2.data.playerId });
    assert.equal(nonHostReset.status, 403);

    const reset = await postJson(`/api/rooms/${code}/reset`, { playerId: p1, track: 'serra-do-mar' });
    assert.equal(reset.status, 200);
    assert.equal(reset.data.phase, 'lobby');
    assert.equal(reset.data.track, 'serra-do-mar');
    assert.equal(reset.data.players.find(p => p.id === j2.data.playerId).finishTime, null);

    const left = await postJson(`/api/rooms/${code}/leave`, { playerId: p1 });
    assert.equal(left.status, 200);
    assert.equal(left.data.hostId, j2.data.playerId);
  });
});
