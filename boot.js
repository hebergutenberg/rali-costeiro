/* Carregador sob demanda: baixa apenas os assets do modo ativo. */
(() => {
  const params = new URLSearchParams(location.search);
  const isCoastal = params.get('etapa13') !== '0';
  const isRealismo = params.get('realismo') !== '0';
  const useEtapa19 = params.get('etapa15') !== '0' && params.get('etapa19') !== '0';

  const scripts = [
    'three.min.js',
    'etapa1.js',
    'etapa2.js',
    'etapa3.js',
    'etapa4.js'
  ];

  // Ceu: carrega somente o panorama ativo (economiza ~5.5 MB no modo costeiro padrao)
  if (isCoastal && useEtapa19) {
    scripts.push('cumulos.js', 'etapa5.js');
  } else if (isCoastal) {
    scripts.push('etapa5.js', 'sky-rali-data.js');
  } else {
    scripts.push('etapa5.js', 'sky-costeiro-data.js');
  }

  scripts.push(
    'etapa7.js',
    'etapa8.js',
    'etapa9.js',
    'etapa10.js',
    'etapa11.js',
    'etapa12.js',
    'paisagem-costeira.js',
    'etapa13.js',
    'realismo.js'
  );

  // Modelos: pula modelos-rali.js (5.9 MB de neve/pinheiros) no modo costeiro realista
  if (isCoastal && isRealismo) {
    scripts.push('modelos-carro-rali-realista-data.js', 'modelos-rali-core.js');
  } else if (!isCoastal && isRealismo) {
    scripts.push('modelos-rali.js', 'modelos-rali-core.js');
  } else {
    scripts.push('modelos-rali-core.js');
  }

  if (isCoastal) {
    scripts.push('modelos-costa.js');
  }

  scripts.push(
    'audio.js',
    'controls.js',
    'hud.js',
    'mundo-vivo.js',
    'cenarios-trafego.js',
    'game.js',
    'tracks.js',
    'multiplayer.js'
  );

  const screen = document.getElementById('loading-screen');
  const bar = document.getElementById('loading-bar');
  const label = document.getElementById('loading-status');

  const LABELS = {
    'three.min.js': 'Motor 3D',
    'cumulos.js': 'Céu costeiro',
    'sky-rali-data.js': 'Panorama HDR',
    'sky-costeiro-data.js': 'Panorama HDR',
    'modelos-carro-rali-realista-data.js': 'Carro Grupo B',
    'modelos-rali.js': 'Modelos de inverno',
    'modelos-costa.js': 'Vegetação costeira',
    'audio.js': 'Áudio procedural',
    'controls.js': 'Controles e física',
    'game.js': 'Montando pista…'
  };

  const BOOT_VER = '20261229d';
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `${src}?v=${BOOT_VER}`;
      s.async = false;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Falha ao carregar ${src}`));
      document.body.appendChild(s);
    });
  }

  function hideScreen() {
    if (!screen) return;
    screen.classList.add('done');
    setTimeout(() => { screen.hidden = true; }, 320);
  }

  (async () => {
    const total = scripts.length;
    for (let i = 0; i < total; i++) {
      const src = scripts[i];
      if (label && LABELS[src]) label.textContent = LABELS[src];
      if (bar) bar.style.width = `${Math.round((i / total) * 100)}%`;
      await loadScript(src);
    }
    if (bar) bar.style.width = '100%';
    window.__bootScripts = scripts.slice();
    hideScreen();
  })().catch(err => {
    console.error(err);
    if (label) label.textContent = err.message || 'Erro ao carregar o jogo.';
  });
})();
