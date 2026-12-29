(() => {
  const dialog = document.querySelector('#tracks-dialog');
  document.querySelector('#tracks-open').addEventListener('click', () => dialog.showModal());
  dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.querySelectorAll('[data-track]').forEach(button => {
    if (button.dataset.track === window.pistaAtual?.id) button.classList.add('current');
    button.addEventListener('click', () => {
      const url = new URL(location.href);
      url.searchParams.set('track', button.dataset.track);
      url.searchParams.delete('etapa13');
      location.assign(url.href);
    });
  });
})();

(() => {
  const game = window.raliGame;
  if (!game) return;
  const inicio = document.createElement('main');
  inicio.id = 'inicio';
  inicio.innerHTML = `
    <header><div><h1>Rali <i>Costeiro</i></h1><strong>Campeonato da Costa Azul</strong></div>
    <button id="teclas" aria-label="Controles"><svg width="25" height="22" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="1" y="3" width="22" height="14" rx="3"/><path d="M4 7h2m2 0h2m2 0h2m2 0h3M4 10h3m2 0h2m2 0h2m2 0h3M7 13h10"/></svg></button></header>
    <section class="partida"><div class="modos"><button aria-pressed="true">Corrida</button><button aria-pressed="false">Treino livre</button></div>
    <nav aria-label="Circuitos"></nav>
    <div class="acoes"><button id="correr">▶ &nbsp; Correr</button><button id="amigos">Jogar com amigos</button><button id="garagem">Garagem</button></div></section>`;
  document.body.append(inicio);
  const $ = id => document.getElementById(id);
  const nav = inicio.querySelector('nav');
  Object.entries(PISTAS_RALI).forEach(([id, p], i) => {
    const b = document.createElement('button');
    const imgIdx = i % 5;
    b.style.backgroundImage = `linear-gradient(0deg,#061836f5,transparent 85%),url(assets/pista-${imgIdx}.jpg)`;
    b.innerHTML = `<strong>${p.nome}</strong><small>${p.regiao} · ${(p.comprimento / 1000).toLocaleString('pt-BR')} km</small>`;
    b.setAttribute('aria-pressed', String(id === pistaId));
    b.onclick = () => {
      if (id === pistaId) return;
      const u = new URL(location.href); u.searchParams.set('track', id);
      location.assign(u);
    };
    nav.append(b);
  });
  const modos = inicio.querySelectorAll('.modos button');
  modos.forEach((el, i) => el.onclick = () => {
    game.state.treino = i === 1;
    modos.forEach(b => b.setAttribute('aria-pressed', String(b === el)));
    $('correr').textContent = i ? '▶  Treinar' : '▶  Correr';
    const url = new URL(location.href);
    if (i) url.searchParams.set('treino', '1'); else url.searchParams.delete('treino');
    history.replaceState(null, '', url);
  });
  if (game.state.menu && parametros.has('treino')) modos[1].click();
  $('correr').onclick = () => game.correr();
  $('amigos').onclick = () => $('friends-open').click();

  const panel = document.createElement('dialog');
  panel.className = 'painel-rali';
  document.body.append(panel);
  const tintas = { 'Vermelho': '#e53531', 'Azul': '#258afa', 'Ouro': '#ffbf14', 'Verde': '#33de99', 'Grafite': '#272d40' };
  let tinta = localStorage.getItem('rali-tinta') || 'Vermelho';
  if (!Object.hasOwn(tintas, tinta)) tinta = 'Vermelho';
  game.pintar(tintas[tinta]);

  function abrir(garagem) {
    game.state.garagem = garagem;
    panel.innerHTML = garagem
      ? '<small>GRUPO B</small><h2>Garagem</h2><p>Cor das faixas</p><div class="tintas"></div>'
      : '<h2>Controles</h2>' +
        '<p>Acelerar <b>W &nbsp; ↑</b></p>' +
        '<p>Frear / desacelerar <b>S &nbsp; ↓</b></p>' +
        '<p>Virar <b>A D &nbsp; ← →</b></p>' +
        '<p>Drift / freio de mão <b>Espaço</b></p>' +
        '<p>Nitro / Turbo <b>Shift</b></p>' +
        '<p>Câmera / Reposicionar <b>C &nbsp; R</b></p>' +
        '<p>Pausar / Mudo <b>P &nbsp; M</b></p>' +
        '<p style="opacity:.8;font-size:12px">Compatível com controles (Gamepad API) e botões virtuais no celular.</p>';
    if (garagem) for (const [nome, hex] of Object.entries(tintas)) {
      const b = document.createElement('button');
      b.style.background = hex; b.title = nome; b.setAttribute('aria-label', nome);
      b.setAttribute('aria-pressed', String(tinta === nome));
      b.onclick = () => {
        game.pintar(hex); tinta = nome; localStorage.setItem('rali-tinta', nome);
        panel.querySelectorAll('.tintas button').forEach(n => n.setAttribute('aria-pressed', String(n === b)));
      };
      panel.querySelector('.tintas').append(b);
    }
    const ok = document.createElement('button'); ok.textContent = 'Voltar'; ok.onclick = () => panel.close(); panel.append(ok);
    inicio.style.visibility = 'hidden'; panel.showModal();
  }
  panel.onclose = () => { game.state.garagem = false; inicio.style.visibility = ''; };
  $('garagem').onclick = () => abrir(true);
  $('teclas').onclick = () => abrir(false);

  const voltar = () => {
    const u = new URL(location.href);
    for (const k of ['jogar', 'close', 'room', 'treino']) u.searchParams.delete(k);
    location.assign(u);
  };
  const home = document.createElement('button'); home.textContent = 'MENU'; home.onclick = voltar; home.id = 'voltar-menu';
  document.querySelector('.quick-actions').prepend(home);
  const fim = home.cloneNode(true); fim.removeAttribute('id'); fim.onclick = voltar; $('restart').after(fim);
})();
