(() => {
  const dialog = document.querySelector('#friends-dialog');
  const panel = document.querySelector('#room-panel');
  const note = document.querySelector('#network-note');
  const status = document.querySelector('#room-status');
  const list = document.querySelector('#players');
  const codeInput = document.querySelector('#room-code');
  const standingsList = document.querySelector('#standings-list');
  const rematchBtn = document.querySelector('#rematch-btn');
  const storageKey = 'rali-room-session-v1';
  let room = null;
  let polling = false;
  let interval = 0;
  let started = false;
  let busy = false;
  const colors = ['#f1c94a', '#67c6de', '#e78067', '#95d48a'];

  function fmtMs(ms) {
    if (!ms || !Number.isFinite(ms)) return '—';
    const s = Math.floor(ms / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  const CLOUD_API = 'https://rali-costeiro-mp.cloudproject-cg.workers.dev';
  const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
  const customApi = new URLSearchParams(location.search).get('api');
  const apiBase = (customApi || (isLocalHost ? '' : CLOUD_API)).replace(/\/+$/, '');
  if (!isLocalHost && note) {
    note.textContent = 'Multiplayer online ativo via Cloudflare Workers.';
  }

  async function request(path, body = {}) {
    const response = await fetch(`${apiBase}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({ error: 'Resposta inválida do servidor.' }));
    if (!response.ok) throw new Error(data.error || `Falha de rede (${response.status}).`);
    return data;
  }
  function saveRoom() { if (room) sessionStorage.setItem(storageKey, JSON.stringify(room)); else sessionStorage.removeItem(storageKey); }
  function showDialog() { if (!dialog.open) dialog.showModal(); }
  function setStatus(message) { status.textContent = message; }

  function renderStandings(players) {
    if (!standingsList || !room) return;
    if (!window.raliGame?.state?.finished) { standingsList.hidden = true; return; }
    const sorted = [...players].sort((a, b) => {
      if (a.finishOrder && b.finishOrder) return a.finishOrder - b.finishOrder;
      if (a.finishOrder) return -1;
      if (b.finishOrder) return 1;
      return (b.state?.s || 0) - (a.state?.s || 0);
    });
    standingsList.replaceChildren();
    sorted.forEach((p, idx) => {
      const li = document.createElement('li');
      const left = document.createElement('span');
      const right = document.createElement('span');
      left.textContent = `${idx + 1}º · ${p.name}${p.id === room.playerId ? ' (VOCÊ)' : ''}`;
      right.textContent = p.finishTime ? fmtMs(p.finishTime) : `${Math.round(p.state?.s || 0)} m`;
      li.append(left, right);
      standingsList.append(li);
    });
    standingsList.hidden = false;
    if (rematchBtn) rematchBtn.hidden = !room.isHost;
  }

  function renderRoom(snapshot) {
    if (!room) return;
    panel.hidden = false;
    document.querySelector('#room-code-label').textContent = room.code;
    list.replaceChildren();
    for (const player of snapshot.players || []) {
      const item = document.createElement('li'), name = document.createElement('span'), role = document.createElement('i');
      if (player.connected === false) item.classList.add('offline');
      name.textContent = player.name;
      role.textContent = player.connected === false
        ? 'OFFLINE'
        : player.id === room.playerId ? 'VOCÊ' : player.host ? 'HOST' : `PILOTO ${player.seat + 1}`;
      role.style.color = colors[player.seat % colors.length];
      item.append(name, role); list.append(item);
    }
    const start = document.querySelector('#start-race');
    start.hidden = !room.isHost;
    if (snapshot.phase === 'racing') {
      setStatus('Corrida em andamento. W/S/A/D, Espaço drift, Shift nitro.');
      if (!started) {
        started = true;
        window.raliGame?.startRoom(room.seat);
        dialog.close();
      }
      renderStandings(snapshot.players || []);
    } else {
      if (started) {
        // Host acionou revanche (/reset)
        started = false;
        window.raliGame?.enterRoom(room.seat);
        if (standingsList) standingsList.hidden = true;
        if (rematchBtn) rematchBtn.hidden = true;
        showDialog();
      }
      setStatus(room.isHost ? 'Convide até três pilotos e inicie quando estiverem prontos.' : 'Aguardando o anfitrião iniciar a corrida.');
    }
    window.raliGame?.setRemotePlayers(snapshot.players || [], room.playerId);
  }

  function openRoom(roomInfo) {
    room = { code: roomInfo.code, playerId: roomInfo.playerId, seat: roomInfo.seat, isHost: !!roomInfo.isHost, track: roomInfo.track };
    saveRoom();
    window.raliGame?.enterRoom(room.seat);
    panel.hidden = false;
    note.hidden = true;
    renderRoom(roomInfo);
    showDialog();
    startPolling();
    const url = new URL(location.href); url.searchParams.set('room', room.code); history.replaceState(null, '', url.href);
  }

  async function createRoom() {
    if (busy) return; busy = true;
    try {
      const data = await request('/api/rooms', { name: cleanName(), track: window.pistaAtual?.id || 'costa-pos-chuva' });
      openRoom(data);
    } catch (error) {
      setStatus(error.message);
      note.textContent = isLocalHost
        ? 'Multiplayer local requer o servidor Node ativo. Inicie com npm start ou abra pelo GitHub Pages.'
        : 'Não foi possível conectar ao servidor multiplayer na Cloudflare. Tente novamente em instantes.';
    } finally { busy = false; }
  }

  function cleanName() {
    const field = document.querySelector('#racer-name');
    const name = field.value.trim().replace(/[<>]/g, '').slice(0, 20) || 'Piloto';
    field.value = name; localStorage.setItem('rali-player-name', name); return name;
  }

  async function joinRoom(code) {
    if (busy) return; busy = true; code = (code || codeInput.value).trim().toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(code)) { setStatus('Digite um código de sala com seis caracteres.'); busy = false; return; }
    try {
      const data = await request(`/api/rooms/${code}/join`, { name: cleanName() });
      if (data.track !== window.pistaAtual?.id) {
        room = { code: data.code, playerId: data.playerId, seat: data.seat, isHost: false, track: data.track }; saveRoom();
        const url = new URL(location.href); url.searchParams.set('track', data.track); url.searchParams.set('room', code); url.searchParams.delete('etapa13'); location.assign(url.href); return;
      }
      openRoom(data);
    } catch (error) {
      setStatus(error.message); note.textContent = 'Confira o código e se o anfitrião ainda está conectado.';
    } finally { busy = false; }
  }

  function startPolling() {
    if (polling) return; polling = true;
    const tick = async () => {
      if (!room) { polling = false; return; }
      try {
        const data = await request(`/api/rooms/${room.code}/poll`, {
          playerId: room.playerId,
          state: window.raliGame?.getState?.() || { s: 0, side: 0, speed: 0, steer: 0, drift: 0, time: 0, finished: false }
        });
        room.isHost = !!data.players.find(p => p.id === room.playerId)?.host;
        renderRoom(data);
      } catch (error) { setStatus(error.message); }
      if (room) interval = setTimeout(tick, 150); else polling = false;
    };
    clearTimeout(interval); tick();
  }

  async function leaveRoom() {
    clearTimeout(interval); polling = false;
    if (room) { try { await request(`/api/rooms/${room.code}/leave`, { playerId: room.playerId }); } catch {} }
    room = null; started = false; saveRoom(); window.raliGame?.leaveRoom();
    panel.hidden = true; note.hidden = false;
    if (standingsList) standingsList.hidden = true;
    if (rematchBtn) rematchBtn.hidden = true;
    dialog.close();
    const url = new URL(location.href); url.searchParams.delete('room'); history.replaceState(null, '', url.href);
  }

  document.querySelector('#friends-open').addEventListener('click', () => { showDialog(); if (room) startPolling(); });
  document.querySelector('#create-room').addEventListener('click', createRoom);
  document.querySelector('#join-room').addEventListener('click', () => joinRoom());
  codeInput.addEventListener('input', () => { codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6); });
  codeInput.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); joinRoom(); } });
  document.querySelector('#start-race').addEventListener('click', async () => {
    if (!room?.isHost) return;
    try { const data = await request(`/api/rooms/${room.code}/start`, { playerId: room.playerId, track: window.pistaAtual?.id }); renderRoom(data); }
    catch (error) { setStatus(error.message); }
  });
  rematchBtn?.addEventListener('click', async () => {
    if (!room?.isHost) return;
    try { const data = await request(`/api/rooms/${room.code}/reset`, { playerId: room.playerId, track: window.pistaAtual?.id }); renderRoom(data); }
    catch (error) { setStatus(error.message); }
  });
  document.querySelector('#leave-room').addEventListener('click', leaveRoom);
  document.querySelector('#copy-invite').addEventListener('click', async event => {
    if (!room) return;
    const url = new URL(location.href); url.searchParams.set('track', room.track); url.searchParams.set('room', room.code);
    try { await navigator.clipboard.writeText(url.href); event.currentTarget.textContent = 'COPIADO'; setTimeout(() => { event.currentTarget.textContent = 'COPIAR CONVITE'; }, 1400); }
    catch { setStatus(`Copie este link: ${url.href}`); }
  });
  dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  const savedName = localStorage.getItem('rali-player-name'); if (savedName) document.querySelector('#racer-name').value = savedName;
  const wanted = new URLSearchParams(location.search).get('room');
  if (wanted) {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (saved?.code === wanted) { openRoom(saved); }
    else { showDialog(); note.hidden = true; setStatus('Entrando na sala…'); joinRoom(wanted); }
  }
})();
