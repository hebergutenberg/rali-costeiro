import { DurableObject } from "cloudflare:workers";

const CAPACITY = 4;
const STALE_MS = 15000;
const TRACKS = new Set([
  "costa-pos-chuva",
  "serra-do-mar",
  "porto-azul",
  "falésias-do-norte",
  "baia-verde",
  "rota-panoramica",
]);
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Content-Type",
  "access-control-max-age": "86400",
};

function jsonReply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

function generateCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function safeName(value) {
  return String(value || "Piloto")
    .replace(/[<>\u0000-\u001f]/g, "")
    .trim()
    .slice(0, 20) || "Piloto";
}

function clampNumber(value, min, max, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function initialPlayerState(seat) {
  return { s: 0, side: (seat - 1.5) * 2.15, speed: 0, steer: 0, drift: 0, time: 0, finished: false };
}

export class RallyRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.room = null;
  }

  _pruneStale() {
    if (!this.room) return;
    const now = Date.now();
    for (const [id, p] of this.room.players) {
      if (now - p.lastSeen > STALE_MS) {
        this.room.players.delete(id);
      }
    }
    if (this.room.players.size === 0 && now - this.room.createdAt > STALE_MS) {
      this.room = null;
      return;
    }
    if (this.room.hostId && !this.room.players.has(this.room.hostId) && this.room.players.size > 0) {
      this.room.hostId = [...this.room.players.values()].sort((a, b) => a.seat - b.seat)[0].id;
    }
  }

  _publicRoom() {
    const r = this.room;
    const now = Date.now();
    const players = [...r.players.values()]
      .sort((a, b) => a.seat - b.seat)
      .map((p) => ({
        id: p.id,
        name: p.name,
        seat: p.seat,
        host: p.id === r.hostId,
        state: p.state,
        finishTime: p.finishTime || null,
        finishOrder: p.finishOrder || null,
        connected: now - p.lastSeen < 5000,
      }));
    return { code: r.code, track: r.track, phase: r.phase, hostId: r.hostId, players };
  }

  _getPlayer(playerId) {
    const p = this.room?.players.get(String(playerId || ""));
    if (!p) return null;
    p.lastSeen = Date.now();
    return p;
  }

  async createRoom(code, name, track) {
    this._pruneStale();
    if (this.room) {
      return { status: 409, data: { error: "Código de sala já em uso. Tente novamente." } };
    }
    const playerId = crypto.randomUUID();
    const now = Date.now();
    this.room = {
      code,
      track,
      phase: "lobby",
      hostId: playerId,
      createdAt: now,
      startedAt: 0,
      finishCount: 0,
      players: new Map(),
    };
    this.room.players.set(playerId, {
      id: playerId,
      name: safeName(name),
      seat: 0,
      lastSeen: now,
      finishTime: null,
      finishOrder: null,
      state: initialPlayerState(0),
    });
    return { status: 201, data: { ...this._publicRoom(), playerId, seat: 0, isHost: true } };
  }

  async joinRoom(name) {
    this._pruneStale();
    if (!this.room) return { status: 404, data: { error: "Sala não existe ou expirou." } };
    if (this.room.phase !== "lobby") return { status: 409, data: { error: "A corrida já começou." } };
    if (this.room.players.size >= CAPACITY) return { status: 409, data: { error: "A sala já tem quatro pilotos." } };
    const playerId = crypto.randomUUID();
    const used = new Set([...this.room.players.values()].map((p) => p.seat));
    let seat = 0;
    while (used.has(seat)) seat++;
    this.room.players.set(playerId, {
      id: playerId,
      name: safeName(name),
      seat,
      lastSeen: Date.now(),
      finishTime: null,
      finishOrder: null,
      state: initialPlayerState(seat),
    });
    return { status: 201, data: { ...this._publicRoom(), playerId, seat, isHost: false } };
  }

  async pollRoom(playerId, incoming) {
    this._pruneStale();
    if (!this.room) return { status: 404, data: { error: "Sala não existe ou expirou." } };
    const player = this._getPlayer(playerId);
    if (!player) return { status: 404, data: { error: "Jogador ou sala não encontrado. Reentre pelo convite." } };
    const inc = incoming || {};
    const wasFinished = player.state.finished;
    const nowFinished = !!inc.finished;
    const raceTime = clampNumber(inc.time, 0, 3600000, player.state.time || 0);
    player.state = {
      s: clampNumber(inc.s, 0, 100000, player.state.s),
      side: clampNumber(inc.side, -15, 15, player.state.side),
      speed: clampNumber(inc.speed, 0, 100, player.state.speed),
      steer: clampNumber(inc.steer, -1, 1, player.state.steer || 0),
      drift: clampNumber(inc.drift, -0.6, 0.6, player.state.drift || 0),
      time: raceTime,
      finished: nowFinished,
    };
    if (!wasFinished && nowFinished && this.room.phase === "racing") {
      this.room.finishCount = (this.room.finishCount || 0) + 1;
      player.finishOrder = this.room.finishCount;
      player.finishTime = raceTime > 0 ? raceTime : Math.max(1, Date.now() - this.room.startedAt);
    }
    return { status: 200, data: this._publicRoom() };
  }

  async startRoom(playerId, track) {
    this._pruneStale();
    if (!this.room) return { status: 404, data: { error: "Sala não existe ou expirou." } };
    const player = this._getPlayer(playerId);
    if (!player) return { status: 404, data: { error: "Jogador ou sala não encontrado. Reentre pelo convite." } };
    if (player.id !== this.room.hostId) return { status: 403, data: { error: "Somente o anfitrião pode iniciar." } };
    if (track && track !== this.room.track) return { status: 409, data: { error: "A pista da sala mudou." } };
    this.room.phase = "racing";
    this.room.startedAt = Date.now();
    this.room.finishCount = 0;
    for (const p of this.room.players.values()) {
      p.finishTime = null;
      p.finishOrder = null;
      p.state = initialPlayerState(p.seat);
    }
    return { status: 200, data: this._publicRoom() };
  }

  async resetRoom(playerId, track) {
    this._pruneStale();
    if (!this.room) return { status: 404, data: { error: "Sala não existe ou expirou." } };
    const player = this._getPlayer(playerId);
    if (!player) return { status: 404, data: { error: "Jogador ou sala não encontrado. Reentre pelo convite." } };
    if (player.id !== this.room.hostId) return { status: 403, data: { error: "Somente o anfitrião pode reiniciar." } };
    if (track && TRACKS.has(String(track))) this.room.track = String(track);
    this.room.phase = "lobby";
    this.room.startedAt = 0;
    this.room.finishCount = 0;
    for (const p of this.room.players.values()) {
      p.finishTime = null;
      p.finishOrder = null;
      p.state = initialPlayerState(p.seat);
    }
    return { status: 200, data: this._publicRoom() };
  }

  async leaveRoom(playerId) {
    this._pruneStale();
    if (!this.room) return { status: 404, data: { error: "Sala não existe ou expirou." } };
    const player = this._getPlayer(playerId);
    if (!player) return { status: 404, data: { error: "Jogador ou sala não encontrado. Reentre pelo convite." } };
    this.room.players.delete(player.id);
    if (this.room.players.size === 0) {
      this.room = null;
      return { status: 200, data: { ok: true, closed: true } };
    }
    if (this.room.hostId === player.id) {
      this.room.hostId = [...this.room.players.values()].sort((a, b) => a.seat - b.seat)[0].id;
    }
    return { status: 200, data: { ok: true, ...this._publicRoom() } };
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return jsonReply({ ok: true, runtime: "cloudflare-workers" });
    }

    const route = url.pathname.match(/^\/api\/rooms(?:\/([A-Z2-9]{6})(?:\/(join|poll|start|leave|reset))?)?$/);
    if (!route) {
      return jsonReply({ error: "Rota não encontrada." }, 404);
    }
    if (request.method !== "POST") {
      return jsonReply({ error: "Use POST." }, 405);
    }

    let body = {};
    try {
      const text = await request.text();
      if (text.length > 12000) return jsonReply({ error: "Corpo da requisição muito grande." }, 413);
      body = text ? JSON.parse(text) : {};
    } catch {
      return jsonReply({ error: "JSON inválido." }, 400);
    }

    const roomCode = route[1];
    const action = route[2];

    if (!roomCode && !action) {
      const track = String(body.track || "costa-pos-chuva");
      if (!TRACKS.has(track)) return jsonReply({ error: "Pista inválida." }, 400);
      for (let attempt = 0; attempt < 5; attempt++) {
        const key = generateCode();
        const stub = env.ROOMS.getByName(key);
        const res = await stub.createRoom(key, body.name, track);
        if (res.status !== 409) return jsonReply(res.data, res.status);
      }
      return jsonReply({ error: "Não foi possível gerar uma sala agora." }, 503);
    }

    const stub = env.ROOMS.getByName(roomCode);
    let res;
    if (action === "join") res = await stub.joinRoom(body.name);
    else if (action === "poll") res = await stub.pollRoom(body.playerId, body.state);
    else if (action === "start") res = await stub.startRoom(body.playerId, body.track);
    else if (action === "reset") res = await stub.resetRoom(body.playerId, body.track);
    else if (action === "leave") res = await stub.leaveRoom(body.playerId);
    else return jsonReply({ error: "Ação não encontrada." }, 404);

    return jsonReply(res.data, res.status);
  },
};
