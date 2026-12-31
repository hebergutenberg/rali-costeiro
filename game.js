// Todas as distâncias e velocidades internas usam metros e segundos.
const PISTAS_RALI = {
  'costa-pos-chuva': {
    nome: 'Costa após a chuva', regiao: 'COSTA JAPONESA ESPELHADA', tipo: 'costeira', comprimento: 4800, seed: 0x527a1,
    curva: { a: 36, p: 205, b: 18, q: 82, c: .62, r: 185, d: .42, t: 69 },
    elevacao: [[0,24],[220,20],[520,5],[920,3],[1250,10],[1560,5],[1860,16],[2140,7],[2480,14],[2850,4],[3250,18],[3650,6],[4050,15],[4450,5],[4800,9]],
    clima: {
      layout: 'coastal', centerLine: 'yellow',
      tint: 0xf9fcff, exposure: 0.94, saturation: 1.08, waterShallow: 0x4ebeb3, waterDeep: 0x095179, fogTint: 0x5c96b8,
      mountainColors: { forestA: 0x0f3b3c, forestB: 0x3b7a40, rockA: 0x1e3547, rockB: 0x52707a, fogA: 0x3b7ea6, fogB: 0x89bad4 }
    }
  },
  'rota-panoramica': {
    nome: 'Crepúsculo Sakura', regiao: 'PÔR DO SOL & CIDADE NEON', tipo: 'costeira', comprimento: 7500, seed: 0x9f31d,
    curva: { a: 42, p: 188, b: 16, q: 71, c: .95, r: 162, d: .48, t: 57 },
    elevacao: [[0,30],[360,22],[780,5],[1200,12],[1620,4],[2080,20],[2560,6],[3040,15],[3520,5],[4000,23],[4500,7],[5000,18],[5500,5],[6000,21],[6500,8],[7000,14],[7500,6]],
    clima: {
      layout: 'sakura-dusk', centerLine: 'double-white',
      tint: 0xffe4d6, exposure: 0.96, saturation: 1.16, waterShallow: 0x5c80b8, waterDeep: 0x1a2654, fogTint: 0x8a587e,
      groundLeft: 0x625a7c, groundRight: 0x6f5d78, treeColors: [0xffb7d5, 0xffd6e8, 0xf282b4],
      mountainColors: { forestA: 0x20183d, forestB: 0x4c2f62, rockA: 0x2a1d42, rockB: 0x6b456b, fogA: 0x70436b, fogB: 0xb06b82, low: 0x221638, high: 0x6e3d5e },
      sky: { zenith: [0.09, 0.08, 0.34], horizon: [0.88, 0.38, 0.28], cloudShade: [0.24, 0.14, 0.28], cloudLight: [2.10, 1.18, 0.94], sunAzimuth: 1.32, sunHeight: 0.22, sunColor: [1.3, 0.72, 0.44] }
    }
  },
  'porto-azul': {
    nome: 'Aurora da Meia-Noite', regiao: 'NOITE, AURORA & CIDADE', tipo: 'costeira', comprimento: 5400, seed: 0x3e91b,
    curva: { a: 28, p: 215, b: 15, q: 88, c: .45, r: 190, d: .28, t: 74 },
    elevacao: [[0,26],[300,19],[680,7],[1040,14],[1380,6],[1740,18],[2080,8],[2350,5],[2760,15],[3180,6],[3600,18],[4050,7],[4500,14],[4950,6],[5400,9]],
    clima: {
      layout: 'aurora-night', centerLine: 'orange', night: true,
      tint: 0xd4ecff, exposure: 0.92, saturation: 1.18, waterShallow: 0x0b2a4a, waterDeep: 0x040d20, fogTint: 0x0e1a36,
      groundLeft: 0x241828, groundRight: 0x161b2a, groundEdge: 0x222030, treeColors: [0x9e1b3e, 0xc22a5a, 0x6e1330],
      mountainColors: { forestA: 0x070d20, forestB: 0x132642, rockA: 0x0b1228, rockB: 0x1e2e4c, fogA: 0x0c1933, fogB: 0x1c3a5c, low: 0x060b1c, high: 0x16314a },
      sky: { night: true, stars: true, aurora: true, zenith: [0.008, 0.018, 0.068], horizon: [0.06, 0.09, 0.14], cloudShade: [0.02, 0.04, 0.08], cloudLight: [0.10, 0.24, 0.28], sunAzimuth: 1.4, sunHeight: 0.12, sunColor: [0.22, 0.45, 0.55] }
    }
  },
  'serra-do-mar': {
    nome: 'Primeira Neve', regiao: 'VILA ALPINA & NEVE FRESCA', tipo: 'costeira', comprimento: 6400, seed: 0x8ac31,
    curva: { a: 44, p: 178, b: 18, q: 66, c: .95, r: 152, d: .36, t: 54 },
    elevacao: [[0,34],[330,25],[680,6],[1080,4],[1420,15],[1780,6],[2100,19],[2450,6],[2800,13],[3200,22],[3620,7],[4050,18],[4480,5],[4920,24],[5400,9],[5900,16],[6400,7]],
    clima: {
      layout: 'alpine-snow', centerLine: 'orange',
      tint: 0xf4f9ff, exposure: 0.96, saturation: 1.02, waterShallow: 0x3b7fa6, waterDeep: 0x14385c, fogTint: 0xa4c6de,
      groundLeft: 0xf2f7fc, groundRight: 0xeaf2fa, groundEdge: 0xf7fbff,
      mountainColors: { snowCaps: true, forestA: 0x1e3848, forestB: 0x3d5c6e, rockA: 0x304254, rockB: 0x627c94, fogA: 0x86aec9, fogB: 0xcfe4f5, low: 0x365068, high: 0xdcebf7 },
      sky: { zenith: [0.16, 0.40, 0.78], horizon: [0.68, 0.80, 0.90], cloudShade: [0.46, 0.54, 0.68], cloudLight: [1.85, 1.72, 1.56], sunAzimuth: 1.48, sunHeight: 0.50, sunColor: [1.0, 0.93, 0.84] }
    }
  },
  'falésias-do-norte': {
    nome: 'Tempestade nas Falésias', regiao: 'RAIOS, CHUVA & FAROL', tipo: 'costeira', comprimento: 6000, seed: 0x427bd,
    curva: { a: 34, p: 164, b: 22, q: 58, c: .9, r: 137, d: .62, t: 53 },
    elevacao: [[0,29],[330,18],[720,5],[1030,12],[1400,4],[1760,18],[2100,7],[2470,16],[2900,6],[3360,21],[3800,8],[4250,15],[4720,4],[5180,17],[5600,6],[6000,8]],
    clima: {
      layout: 'storm-cliff', centerLine: 'yellow',
      tint: 0xd4e4f2, exposure: 0.84, saturation: 0.88, waterShallow: 0x204252, waterDeep: 0x061322, fogTint: 0x2c3c4c,
      groundLeft: 0x383e44, groundRight: 0x3a4248, groundEdge: 0x4a5258, treeColors: [0x2a3d34, 0x1e2e28, 0x364a40],
      mountainColors: { forestA: 0x0d151e, forestB: 0x1e2c36, rockA: 0x141a22, rockB: 0x36424c, fogA: 0x223040, fogB: 0x3c5064, low: 0x0d141c, high: 0x2c3a48 },
      sky: { zenith: [0.03, 0.055, 0.11], horizon: [0.12, 0.17, 0.24], cloudShade: [0.04, 0.06, 0.09], cloudLight: [0.38, 0.44, 0.52], sunAzimuth: 1.2, sunHeight: 0.26, sunColor: [0.5, 0.62, 0.78] }
    }
  },
  'baia-verde': {
    nome: 'Circuito Celeste', regiao: 'VIADUTO ACIMA DAS NUVENS', tipo: 'costeira', comprimento: 5000, seed: 0x6bd52,
    curva: { a: 30, p: 196, b: 14, q: 76, c: .75, r: 138, d: .38, t: 50 },
    elevacao: [[0,32],[280,26],[620,18],[980,24],[1340,30],[1680,19],[1980,27],[2400,20],[2850,31],[3320,21],[3780,28],[4250,18],[4650,25],[5000,20]],
    clima: {
      layout: 'sky-viaduct', centerLine: 'cyan-none',
      tint: 0xfefbe8, exposure: 1.0, saturation: 1.12, fogTint: 0xbac48c,
      sky: { zenith: [0.22, 0.44, 0.48], horizon: [0.76, 0.74, 0.46], cloudShade: [0.52, 0.56, 0.36], cloudLight: [2.05, 1.92, 1.38], sunAzimuth: 1.52, sunHeight: 0.58, sunColor: [1.15, 1.05, 0.68] }
    }
  }
};

const parametros = new URLSearchParams(location.search);
const isMobile = parametros.get('mobile') === '1' || (
  parametros.get('mobile') !== '0' &&
  (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (window.matchMedia && matchMedia('(pointer: coarse)').matches))
);
window.RALI_MOBILE = isMobile;
if (isMobile) document.body.classList.add('mobile-perf');
const pistaId = PISTAS_RALI[parametros.get('track')] ? parametros.get('track') : 'costa-pos-chuva';
const pista = PISTAS_RALI[pistaId];
const etapas = {
  etapa01:true, etapa02:true, etapa03:true, etapa04:true, etapa05:true,
  etapa06:true, etapa07:true, etapa08:true, etapa09:true, etapa10:true,
  etapa11:true, etapa12:true, etapa13:pista.tipo==='costeira',
  etapa14:true, etapa15:true, etapa16:true, etapa17:true, etapa18:true, etapa19:true,
  realismo:true
};
for (const chave of Object.keys(etapas)) {
  if (parametros.get(chave) === '0') etapas[chave] = false;
  if (parametros.get(chave) === '1') etapas[chave] = true;
}
window.etapas = etapas;
window.pistaAtual = { id: pistaId, ...pista };
document.querySelector('.brand strong').textContent = 'RALI';
document.querySelector('.brand small').textContent = `${pista.nome.toLocaleUpperCase('pt-BR')} / ${pista.regiao}`;
document.querySelector('.mark').textContent = etapas.etapa13 ? '≈' : '❄';
document.body.classList.toggle('coastal-stage', etapas.etapa13);
document.body.classList.toggle('storm-track', pistaId === 'falésias-do-norte');
document.title = `${pista.nome} — Rali`;
document.querySelector('#game').setAttribute('aria-label', etapas.etapa13 ? 'Pista de rali costeira' : 'Pista de rali na neve');
const perto = parametros.get('close') === '1';

function formatTime(ms) {
  const safe = Math.max(0, Math.floor(ms));
  const min = Math.floor(safe / 60000);
  const sec = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  return `${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
}

(() => {
  const canvas = document.querySelector('#game');
  const gl = canvas.getContext('webgl2', { antialias: !isMobile, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { document.querySelector('#error').hidden = false; return; }
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: !isMobile, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xc3e1ea);
  const camera = new THREE.PerspectiveCamera(57, 1, .1, isMobile ? 720 : 1200);
  const ceu = etapas.etapa05 ? criarEtapa5(THREE, renderer, scene, etapas.etapa06 && !isMobile, camera, etapas.etapa13, pista.clima) : null;
  if (ceu || etapas.etapa12) renderer.outputEncoding = THREE.sRGBEncoding;
  const materiaisRali = (etapas.realismo || etapas.etapa13) ? criarMateriaisRali(THREE) : null;
  if (etapas.etapa13 && materiaisRali?.costeira) {
    materiaisRali.costeira.grama.userData.coastalFoliage = true;
    materiaisRali.costeira.folha.userData.coastalFoliage = true;
  }
  const visual13 = etapas.etapa13 ? criarEtapa13(THREE) : null;
  const grade = etapas.etapa12 ? criarEtapa12(THREE, renderer, etapas.etapa13, pista.clima) : null;
  const motion = etapas.etapa11 && !etapas.etapa13 ? criarEtapa11(THREE, renderer, scene, camera, Boolean(ceu), grade) : null;
  const volume = etapas.etapa10 && !etapas.etapa13 ? criarEtapa10(THREE, renderer, camera, ceu ? ceu.particulas : null) : null;
  const oclusao = (etapas.etapa04 || volume || motion || grade) ? criarEtapa4(THREE, renderer, scene, camera, Boolean(ceu), etapas.etapa04, volume, motion, grade) : null;

  if (ceu) {
    const aviso = document.querySelector('#hdr-status');
    let pedidoHdr = 0, limparAviso;
    canvas.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
    canvas.addEventListener('drop', async e => {
      e.preventDefault();
      const arquivo = e.dataTransfer.files[0];
      if (!arquivo || !/\.hdr$/i.test(arquivo.name)) return;
      const pedido = ++pedidoHdr;
      try {
        const buffer = await arquivo.arrayBuffer();
        if (pedido !== pedidoHdr) return;
        ceu.carregarHdr(buffer);
        aviso.textContent = 'Céu HDR carregado.';
      } catch (error) {
        if (pedido !== pedidoHdr) return;
        aviso.textContent = error.message;
      }
      aviso.hidden = false;
      clearTimeout(limparAviso);
      limparAviso = setTimeout(() => { aviso.hidden = true; }, 4500);
    });
  }

  const mat = c => etapas.realismo ? new THREE.MeshStandardMaterial({ color: c, roughness: .84, metalness: 0, side: THREE.DoubleSide }) : new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
  const snow = materiaisRali ? materiaisRali.neve : mat(0xeaf2ec),
    snow2 = materiaisRali ? materiaisRali.neve.clone() : mat(0xddebe6),
    road = materiaisRali ? materiaisRali.neve.clone() : mat(0xc5d8d6),
    edge = mat(0xf7f9ee), lake = mat(0xa8d3df),
    pine = mat(0x3f7770), pine2 = mat(0x548d7f), trunk = mat(0x6c7360),
    stone = materiaisRali ? materiaisRali.rocha : mat(0xa4b7b1),
    mountain = materiaisRali ? materiaisRali.rocha : mat(0xa7c7c9),
    mountain2 = materiaisRali ? materiaisRali.neveMontanha : mat(0x91b7bd);
  const detalhe = etapas.etapa02 ? criarEtapa2(THREE, Boolean(ceu)) : null;
  if (detalhe) for (const m of [snow, snow2, road, lake, stone]) detalhe.apply(m, 0);
  const reflexo = etapas.etapa03 ? criarEtapa3(THREE, Boolean(ceu), materiaisRali ? materiaisRali.neveSujaCor : null, materiaisRali ? materiaisRali.neveSujaRough : null, etapas.etapa13, materiaisRali?.costeira?.asfalto.roughnessMap || null) : null;
  if (reflexo) {
    for (const m of [snow, snow2, road, edge]) reflexo.apply(m, 1);
    reflexo.apply(lake, 2); reflexo.apply(stone, 3);
    for (const m of [pine, pine2, trunk, mountain, mountain2]) reflexo.apply(m, 7);
  }

  const L = pista.comprimento, half = 7, seed = pista.seed;
  let rngState = seed;
  function rand() { rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0; return rngState / 4294967296; }

  const elevationKnots = pista.elevacao || [[0,0],[L,0]];
  const elevationSlopes = elevationKnots.slice(0,-1).map((p,i) => (elevationKnots[i+1][1]-p[1])/(elevationKnots[i+1][0]-p[0]));
  const elevationTangents = elevationKnots.map((_,i) => {
    if (i === 0) return elevationSlopes[0];
    if (i === elevationKnots.length - 1) return elevationSlopes[elevationSlopes.length - 1];
    const a = elevationSlopes[i - 1], b = elevationSlopes[i];
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
  function elevationAt(s) {
    const x = Math.max(elevationKnots[0][0], Math.min(elevationKnots[elevationKnots.length - 1][0], s));
    let i = 0; while (i < elevationKnots.length - 2 && x > elevationKnots[i + 1][0]) i++;
    const a = elevationKnots[i], b = elevationKnots[i + 1], h = b[0] - a[0], t = (x - a[0]) / h, t2 = t * t, t3 = t2 * t;
    return (2*t3-3*t2+1)*a[1] + (t3-2*t2+t)*h*elevationTangents[i] + (-2*t3+3*t2)*b[1] + (t3-t2)*h*elevationTangents[i+1];
  }
  function descida(s) {
    const fim = pista.elevacao[2][0];
    return etapas.etapa16 ? .108 * fim * Math.pow(Math.max(0, 1 - s / fim), 1.55) : 0;
  }
  function center(s) {
    const c = pista.curva;
    const x = c.a * Math.sin(s / c.p) + c.b * Math.sin(s / c.q);
    const original = c.c * Math.sin(s / c.r) + c.d * Math.sin(s / c.t);
    if (etapas.etapa13) return { x, z: -s, y: elevationAt(s) + descida(s) + original * .35 };
    const lk = c.c * Math.sin(900 / c.r) + c.d * Math.sin(900 / c.t);
    const blend = etapas.etapa07 ? Math.max(0, Math.min(1, (s - 730) / 30, (1080 - s) / 30)) : 0;
    return { x, z: -s, y: original + (lk - original) * blend };
  }
  function curvatureAt(s) {
    const a = center(s - 20).x, b = center(s).x, d = center(s + 20).x;
    return (d - 2 * b + a);
  }
  function point(s, side, height = 0) {
    const c = center(s), a = center(s + .1), dx = a.x - c.x, dz = a.z - c.z, len = Math.hypot(dx, dz);
    return new THREE.Vector3(c.x - dz / len * side, c.y + height, c.z + dx / len * side);
  }
  function mesh(g, m) { const o = new THREE.Mesh(g, m); scene.add(o); return o; }
  function strip(from, to, step, left, right, material, height) {
    let verts = [], idx = [], coords = [], uv = [];
    for (let s = from; s <= to + .01; s += step) {
      for (const side of [left, right]) {
        const p = point(s, side, typeof height === 'function' ? height(s, side) : height);
        verts.push(p.x, p.y, p.z); coords.push(s + 1, side); uv.push(p.x / 2, p.z / 2);
      }
    }
    for (let i = 0; i < verts.length / 3 - 2; i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('roadCoordEtapa2', new THREE.Float32BufferAttribute(coords, 2));
    g.setAttribute('roadEtapa4', g.getAttribute('roadCoordEtapa2'));
    g.setIndex(idx); g.computeVertexNormals(); mesh(g, material);
  }
  const coneGeo = new THREE.ConeGeometry(1, 1, 5), boxGeo = new THREE.BoxGeometry(1, 1, 1), rockGeo = new THREE.IcosahedronGeometry(1, 0);
  function objectAt(geo, material, s, side, y, sx, sy, sz) { const o = mesh(geo, material), p = point(s, side, y); o.position.copy(p); o.scale.set(sx, sy, sz); return o; }

  const pinheiros = etapas.etapa01 && etapas.realismo && !etapas.etapa13 ? criarPinheirosInstanciadosRali(THREE, scene, materiaisRali) : null;
  let paisagemCosteira = null;
  if (etapas.etapa01) {
    const terreno = etapas.etapa13
      ? ((paisagemCosteira = criarPaisagemCosteiraEtapa13(THREE, scene, point, L, seed, oclusao ? oclusao.marcarArvore : null, materiaisRali, pista.clima)), paisagemCosteira.terrain)
      : criarPaisagemEtapa1(THREE, scene, point, L, half, seed, oclusao ? oclusao.marcarArvore : null, materiaisRali, pinheiros);
    if (detalhe) detalhe.apply(terreno.material, 0);
    if (detalhe && paisagemCosteira) detalhe.apply(paisagemCosteira.road.material, 0);
    if (reflexo) reflexo.apply(terreno.material, 0);
    if (!etapas.etapa13) {
      for (const side of [-1,1]) for (let s=0;s<L;s+=40){if(s>=720&&s<1090)continue;rand();rand();rand();}
      for (let s=15;s<L;s+=9) for (const sign of [-1,1]){if(s>740&&s<1070)continue;rand();if(rand()<.78){rand();rand();}else rand();}
    }
  } else {
    strip(-80,L,10,-110,110,snow,-.35);
    strip(760,1050,10,-105,105,lake,-.23);
    strip(-80,L,5,-half,half,road,.02);
    strip(-80,L,5,-half,-half+.28,edge,.04); strip(-80,L,5,half-.28,half,edge,.04);
    for (let s=-72;s<L;s+=18) strip(s,s+6,2,-.11,.11,edge,.06);
    for (const side of [-1,1]) for (let s=0;s<L;s+=40){if(s>=720&&s<1090)continue;const h=5+rand()*8;let vs=[];for(const [ss,offset,y] of [[s,side*17,0],[s+40,side*17,0],[s+20,side*(35+rand()*15),h],[s,side*95,0],[s+40,side*95,0]]){let p=point(ss,offset,y);vs.push(p.x,p.y,p.z)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vs,3));g.setIndex([0,1,2,0,2,3,2,4,3,1,4,2]);mesh(g,rand()>.5?snow:snow2);}
    for (let s=15;s<L;s+=9){for(const sign of [-1,1]){if(s>740&&s<1070)continue;const lateral=sign*(17+rand()*65);if(rand()<.78){if(oclusao)oclusao.marcarArvore(s,lateral);let height=5+rand()*8;objectAt(boxGeo,trunk,s,lateral,height*.14,.65,height*.28,.65);objectAt(coneGeo,rand()<.5?pine:pine2,s,lateral,height*.57,height*.25,height*.85,height*.25);objectAt(coneGeo,snow,s,lateral,height*.88,height*.13,height*.25,height*.13);}else{let size=1+rand()*2.5;objectAt(rockGeo,stone,s,lateral,size*.4,size,size*.65,size);}}}
  }
  if (!etapas.etapa13) for (let s=-50;s<L+200;s+=100) for (const side of [-1,1]) {
    const h=35+rand()*32, distancia=side*(125+rand()*35), materialMontanha=rand()<.5?mountain:mountain2;
    if (etapas.realismo) criarMontanhaRali(THREE,scene,point,s,distancia,h,s*3+side,materiaisRali,etapas.etapa13);
    else { objectAt(coneGeo,materialMontanha,s,distancia,h*.48,55,h,55); objectAt(coneGeo,snow2,s,side*145,h*.85,16,h*.3,16); }
  }

  function car(color, comPlaca = false, numero = 1) {
    if (etapas.realismo) {
      const veiculo = criarCarroRaliModelo(THREE, color, comPlaca, materiaisRali, (material, nome) => {
        if (reflexo) {
          const tipo = nome.includes('glass') ? 5 : nome.includes('tire') || nome.includes('flap') ? 6 : nome.includes('paint') || nome.includes('livery') ? 4 : nome.includes('chrome') || nome.includes('rim') || nome.includes('reflector') ? 2 : 7;
          reflexo.apply(material, tipo);
        }
      });
      if (visual13) visual13.aplicarCarro(veiculo, numero, color);
      scene.add(veiculo);
      return veiculo;
    }
    let group = new THREE.Group();
    function part(m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);}
    const paint=mat(color),glass=mat(0x99c8d0),dark=mat(0x344b4b),light=mat(0xffe9bc);
    if(detalhe)detalhe.apply(paint,1);
    if(reflexo){reflexo.apply(paint,4);reflexo.apply(glass,5);reflexo.apply(dark,6);}
    part(paint,0,.65,0,2.5,.8,4.5);part(paint,0,1.25,.05,2.15,.55,2.4);
    part(glass,0,1.35,-1.05,1.8,.42,.06);part(glass,0,1.35,1.16,1.8,.4,.06);
    for(const x of [-1.2,1.2])for(const z of [-1.4,1.4])part(dark,x,.4,z,.48,.7,.9);
    for(const x of [-.8,.8])part(light,x,.74,-2.27,.5,.22,.05);
    if(comPlaca){
      const placa=document.createElement('canvas');placa.width=256;placa.height=64;
      const pincel=placa.getContext('2d');pincel.fillStyle='#f3f0dd';pincel.fillRect(0,0,256,64);
      pincel.fillStyle='#183a42';pincel.font='bold 42px Arial';pincel.textAlign='center';pincel.textBaseline='middle';pincel.fillText('RALI 01',128,34);
      const textura=new THREE.CanvasTexture(placa);textura.minFilter=THREE.LinearFilter;
      const face=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.28),new THREE.MeshBasicMaterial({map:textura,side:THREE.DoubleSide}));
      face.position.set(0,.68,2.29);group.add(face);
    }
    if(visual13)visual13.aplicarCarro(group,numero,color);
    scene.add(group);
    return group;
  }

  const player = car(0xea6349, true, 1);
  const DIFF_ORDER = ['normal', 'dificil', 'pro'];
  const DIFF_LABELS = { normal: 'NORMAL', dificil: 'DIFÍCIL', pro: 'PRO' };
  const DIFF_SPEEDS = {
    normal: [47.5, 49.5, 51.5],
    dificil: [51.5, 53.8, 56.0],
    pro: [54.5, 56.8, 59.0]
  };
  let difficulty = localStorage.getItem('rali-difficulty') || 'dificil';
  if (!DIFF_SPEEDS[difficulty]) difficulty = 'dificil';

  const rivals = [
    { s: 28, side: -3, baseSide: -3, currentSide: -3, speed: DIFF_SPEEDS[difficulty][0], baseSpeed: DIFF_SPEEDS[difficulty][0], steer: 0, drift: 0, nitroActive: false, car: car(0xe3b74b, false, 2), active: true, net: null },
    { s: 55, side: 2.7, baseSide: 2.7, currentSide: 2.7, speed: DIFF_SPEEDS[difficulty][1], baseSpeed: DIFF_SPEEDS[difficulty][1], steer: 0, drift: 0, nitroActive: false, car: car(0x5e9fa5, false, 3), active: true, net: null },
    { s: 84, side: 0, baseSide: 0, currentSide: 0, speed: DIFF_SPEEDS[difficulty][2], baseSpeed: DIFF_SPEEDS[difficulty][2], steer: 0, drift: 0, nitroActive: false, car: car(0xd68675, false, 4), active: true, net: null }
  ];
  if (oclusao) oclusao.finalizarArvores();
  if (ceu || oclusao) {
    const materiais = new Set();
    scene.traverse(objeto => {
      if (!objeto.isMesh) return;
      for (const material of [].concat(objeto.material)) {
        if (material.userData.corDireta || material.userData.serraDistante || materiais.has(material)) continue;
        materiais.add(material);
        if (reflexo && !material.userData.etapa3) reflexo.apply(material, material.userData.surfaceType === undefined ? 7 : material.userData.surfaceType);
        if (ceu) ceu.aplicar(material);
        if (oclusao && etapas.etapa04) oclusao.aplicar(material);
      }
    });
  }

  // Sombra suave de contato para os quatro carros
  const sombraCanvas = document.createElement('canvas'); sombraCanvas.width = 128; sombraCanvas.height = 192;
  const sombraCtx = sombraCanvas.getContext('2d'); sombraCtx.scale(1, 1.5);
  const gradienteSombra = sombraCtx.createRadialGradient(64, 64, 22, 64, 64, 63);
  gradienteSombra.addColorStop(0, 'rgba(3,6,10,.94)'); gradienteSombra.addColorStop(.42, 'rgba(4,9,14,.67)'); gradienteSombra.addColorStop(1, 'rgba(4,10,14,0)');
  sombraCtx.fillStyle = gradienteSombra; sombraCtx.fillRect(0, 0, 128, 192);
  const sombraTexture = new THREE.CanvasTexture(sombraCanvas); sombraTexture.encoding = THREE.sRGBEncoding; sombraTexture.minFilter = THREE.LinearFilter; sombraTexture.magFilter = THREE.LinearFilter;
  const sombraMaterial = new THREE.MeshBasicMaterial({ name: 'sombra suave de contato dos carros', map: sombraTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const sombraGeometry = new THREE.PlaneGeometry(3.5, 4.65);
  for (const carro of [player, ...rivals.map(r => r.car)]) {
    const sombraCarro = new THREE.Mesh(sombraGeometry, sombraMaterial);
    sombraCarro.name = 'sombra-de-contato-do-carro';
    sombraCarro.rotation.x = -Math.PI / 2;
    sombraCarro.position.set(0, etapas.etapa13 && etapas.realismo ? -.088 : .005, 0);
    sombraCarro.renderOrder = 1;
    carro.add(sombraCarro);
  }

  const reflexoPlanar = etapas.etapa07 && (!paisagemCosteira || paisagemCosteira.sea) ? criarEtapa7(THREE, renderer, scene, camera, etapas.etapa13 ? 0 : center(900).y - .24, etapas.etapa13) : null;
  const espelhoRua = paisagemCosteira && etapas.etapa15 && pista.clima?.layout !== 'sky-viaduct' ? criarEtapa7(THREE, renderer, scene, camera, 0, true, true) : null;
  if (espelhoRua) espelhoRua.aplicar(paisagemCosteira.road.material, false);
  if (reflexoPlanar) {
    if (etapas.etapa13 && paisagemCosteira && paisagemCosteira.sea) {
      const waterGeometry = paisagemCosteira.sea.geometry;
      waterGeometry.setAttribute('geloE7', waterGeometry.getAttribute('surfaceEtapa3'));
      waterGeometry.setAttribute('estradaE7', waterGeometry.getAttribute('roadCoordEtapa2'));
      reflexoPlanar.aplicar(paisagemCosteira.sea.material, false, true);
    } else if (etapas.etapa01) {
      const terreno = scene.children.find(o => o.isMesh && o.geometry.getAttribute('surfaceEtapa3'));
      terreno.geometry.setAttribute('geloE7', terreno.geometry.getAttribute('surfaceEtapa3'));
      terreno.geometry.setAttribute('estradaE7', terreno.geometry.getAttribute('roadCoordEtapa2'));
      reflexoPlanar.aplicar(terreno.material, true);
    } else reflexoPlanar.aplicar(lake, false);
  }
  if (etapas.etapa08 && !etapas.etapa13) {
    if (etapas.etapa01) {
      const terreno = scene.children.find(o => o.isMesh && o.geometry.getAttribute('surfaceEtapa3'));
      terreno.geometry.setAttribute('neveTipoE8', terreno.geometry.getAttribute('surfaceEtapa3'));
      terreno.geometry.setAttribute('neveEstradaE8', terreno.geometry.getAttribute('roadCoordEtapa2'));
      aplicarEtapa8(terreno.material, camera, true);
    } else {
      for (const material of [snow, snow2, road, edge]) aplicarEtapa8(material, camera, false);
    }
  }

  const neveRodas = etapas.etapa09 ? criarEtapa9(THREE, scene, ceu ? ceu.particulas : null, etapas.etapa13) : null;
  let tempoParticulas = 0;
  const vento = paisagemCosteira && etapas.etapa14 ? criarVentoCosteiro(THREE, scene) : null;

  // Qualidade gráfica configurável + Resolução Dinâmica (DRS) + FPS no mobile
  const QUALITY_PRESETS = ['alto', 'medio', 'mobile', 'baixo'];
  const QUALITY_LABELS = { alto: 'ALTO', medio: 'MÉDIO', mobile: 'MOBILE (AUTO)', baixo: 'ULTRA-LEVE' };
  const savedQuality = localStorage.getItem('rali-quality');
  let quality = QUALITY_PRESETS.includes(savedQuality) && parametros.get('mobile') === null ? savedQuality : (isMobile ? 'mobile' : 'alto');
  let baseDpr = 1;
  let drsScale = 1.0;
  let fpsAccum = 0, fpsFrames = 0, fpsCurrent = 0, fpsLowStreak = 0, fpsHighStreak = 0;
  let showFps = parametros.get('fps') === '1' || (parametros.get('fps') !== '0' && (isMobile || localStorage.getItem('rali-fps') === '1'));
  const fpsBadgeEl = document.querySelector('#fps-badge');
  function updateFpsLabel() {
    if (fpsBadgeEl) fpsBadgeEl.hidden = !showFps;
    const btn = document.querySelector('#fps-btn');
    if (btn) btn.textContent = `FPS: ${showFps ? 'LIGADO' : 'DESLIGADO'}`;
  }

  function resizeTargets() {
    renderer.setPixelRatio(baseDpr * drsScale);
    renderer.setSize(innerWidth, innerHeight);
    if (oclusao) oclusao.resize();
    if (volume) volume.resize();
    if (motion) motion.resize();
    if (grade) grade.resize();
    if (reflexoPlanar) reflexoPlanar.resize();
    if (espelhoRua) espelhoRua.resize();
  }

  function applyQuality(q, triggerResize = false) {
    quality = QUALITY_PRESETS.includes(q) ? q : (isMobile ? 'mobile' : 'alto');
    if (parametros.get('mobile') === null) {
      try { localStorage.setItem('rali-quality', quality); } catch {}
    }
    if (quality === 'alto') {
      baseDpr = Math.min(devicePixelRatio, 1.5);
      drsScale = 1.0;
      if (espelhoRua) espelhoRua.setQuality({ scale: 0.6, skipFrames: 1, enabled: true });
      if (reflexoPlanar) reflexoPlanar.setQuality({ scale: 0.6, skipFrames: 2, enabled: true });
      if (grade && grade.setLightMode) grade.setLightMode(false);
    } else if (quality === 'medio') {
      baseDpr = Math.min(devicePixelRatio, 1.0);
      drsScale = 1.0;
      if (espelhoRua) espelhoRua.setQuality({ scale: 0.42, skipFrames: 2, enabled: true });
      if (reflexoPlanar) reflexoPlanar.setQuality({ scale: 0.4, skipFrames: 3, enabled: true });
      if (grade && grade.setLightMode) grade.setLightMode(false);
    } else if (quality === 'mobile') {
      baseDpr = Math.min(devicePixelRatio, 0.92);
      if (espelhoRua) espelhoRua.setQuality({ scale: 0.32, skipFrames: 3, enabled: true });
      if (reflexoPlanar) reflexoPlanar.setQuality({ scale: 0.25, skipFrames: 4, enabled: false });
      if (grade && grade.setLightMode) grade.setLightMode(true);
    } else {
      baseDpr = 0.72;
      drsScale = 1.0;
      if (espelhoRua) espelhoRua.setQuality({ scale: 0.25, skipFrames: 3, enabled: false });
      if (reflexoPlanar) reflexoPlanar.setQuality({ scale: 0.25, skipFrames: 4, enabled: false });
      if (grade && grade.setLightMode) grade.setLightMode(true);
    }
    renderer.setPixelRatio(baseDpr * drsScale);
    if (triggerResize) resizeTargets();
    const qBtn = document.querySelector('#quality-btn');
    if (qBtn) qBtn.textContent = `QUALIDADE: ${QUALITY_LABELS[quality]}`;
  }
  updateFpsLabel();

  // Estado da corrida
  const state = {
    s: 0, side: 0, speed: 0, finished: false,
    steer: 0, vSide: 0, driftAngle: 0, nitro: 40,
    roll: 0, pitchOffset: 0, gear: 1, rpm: 0,
    drifting: false, nitroActive: false, inPuddle: false, offRoad: false,
    raceTimeMs: 0, paused: false, countdown: 0, sectorReached: 0,
    jumpY: 0, jumpVy: 0, airborne: false,
    cameraMode: 0 // 0: chase, 1: hood, 2: bumper
  };
  const CAM_SHORT = ['PERSEG.', 'CAPÔ', 'P-CHOQUE'];
  const audio = typeof criarAudioRali === 'function' ? criarAudioRali() : null;
  if (audio && audio.setBiome) audio.setBiome(pista.clima?.layout || 'coastal');
  const hud = typeof criarHudAAA === 'function' ? criarHudAAA() : null;
  const mundoVivo = etapas.etapa13 && typeof criarMundoVivo === 'function' ? criarMundoVivo(THREE, scene, point, audio) : null;
  if (mundoVivo) {
    mundoVivo.anexarEfeitosCarro(player);
    for (const r of rivals) mundoVivo.anexarEfeitosCarro(r.car);
  }

  let lightningFlash = 0;
  const cenarioTrafego = etapas.etapa13 && typeof criarCenarioETrafego === 'function'
    ? criarCenarioETrafego(THREE, scene, point, alturaAsfalto, L, seed, pistaId, audio, {
        clima: pista.clima,
        materiaisRali,
        sombraMaterial,
        onLightning: () => {
          lightningFlash = 0.72;
          if (audio && audio.playThunder) audio.playThunder();
        },
        prepararMaterial: (material, surfaceType = 4) => {
          if (!material || material.userData.corDireta || material.userData.semLuzCena) return;
          if (reflexo && !material.userData.etapa3) reflexo.apply(material, material.userData.surfaceType === undefined ? surfaceType : material.userData.surfaceType);
          if (ceu) ceu.aplicar(material);
          if (oclusao && etapas.etapa04) oclusao.aplicar(material);
        }
      })
    : null;
  const windshieldEl = document.querySelector('#windshield-fx');
  const sectorKey = `rali-sectors-${pistaId}`;
  let bestSectors = {};
  try { bestSectors = JSON.parse(localStorage.getItem(sectorKey) || '{}') || {}; } catch { bestSectors = {}; }
  let reduceShake = localStorage.getItem('rali-reduce-shake') === '1';
  let shakeTime = 0;
  state.trauma = 0;

  let lastCollisionSound = 0;
  function onCollision(kind, impact) {
    const nowMs = performance.now();
    if (audio && nowMs - lastCollisionSound > 140) {
      audio.playImpact(impact);
      lastCollisionSound = nowMs;
    }
    state.trauma = Math.min(1, (state.trauma || 0) + impact * 0.65);
    if (kind === 'rail' && mundoVivo) {
      mundoVivo.dispararFaiscas(player.position, 18);
    }
  }

  function updateMuteLabels() {
    const muted = audio ? audio.isMuted() : false;
    const m1 = document.querySelector('#mute-btn');
    if (m1) m1.textContent = `SOM: ${muted ? 'MUDO' : 'LIGADO'}`;
  }

  function updateShakeLabel() {
    const btn = document.querySelector('#shake-btn');
    if (btn) btn.textContent = `TREMOR: ${reduceShake ? 'REDUZIDO' : 'NORMAL'}`;
  }

  function cycleCamera() {
    state.cameraMode = (state.cameraMode + 1) % 3;
    const btn = document.querySelector('#cam-btn');
    if (btn) btn.textContent = `CÂMERA: ${CAM_SHORT[state.cameraMode]}`;
  }

  function setPaused(val) {
    if (state.menu || state.finished) return;
    state.paused = !!val;
    document.body.classList.toggle('paused', state.paused);
    const overlay = document.querySelector('#pause-overlay');
    if (overlay) overlay.hidden = !state.paused;
    if (controls) controls.setActive(!state.paused && state.countdown <= 0);
    if (state.paused) {
      setTimeout(() => document.querySelector('#resume-btn')?.focus(), 10);
    }
  }

  const controls = typeof criarControlesRali === 'function' ? criarControlesRali(canvas, {
    onCamera: cycleCamera,
    onPause: () => setPaused(!state.paused),
    onResetPos: () => {
      if (state.menu || state.finished || state.paused) return;
      state.side = 0; state.vSide = 0; state.driftAngle = 0; state.speed *= 0.6;
    },
    onMute: () => { if (audio) { audio.toggleMute(); updateMuteLabels(); } },
    onCollision,
    onGesture: () => { if (audio) audio.unlock(); }
  }) : null;

  function updateAutoLabel() {
    const btn = document.querySelector('#auto-throttle-btn');
    if (btn && controls) btn.textContent = `AUTO-ACELERAR: ${controls.getAutoThrottle() ? 'SIM' : 'NÃO'}`;
  }
  updateAutoLabel();
  updateMuteLabels();
  updateShakeLabel();
  function updateDiffLabel() {
    const btn = document.querySelector('#diff-btn');
    if (btn) btn.textContent = `DIFICULDADE: ${DIFF_LABELS[difficulty]}`;
  }
  updateDiffLabel();
  function updateTrafficLabel() {
    const btn = document.querySelector('#traffic-btn');
    if (btn && cenarioTrafego) btn.textContent = `TRÁFEGO: ${cenarioTrafego.isTrafficEnabled() ? 'LIGADO' : 'DESLIGADO'}`;
  }
  updateTrafficLabel();
  document.querySelector('#traffic-btn')?.addEventListener('click', () => {
    if (cenarioTrafego) { cenarioTrafego.setTrafficEnabled(!cenarioTrafego.isTrafficEnabled()); updateTrafficLabel(); }
  });
  document.querySelector('#diff-btn')?.addEventListener('click', () => {
    difficulty = DIFF_ORDER[(DIFF_ORDER.indexOf(difficulty) + 1) % DIFF_ORDER.length];
    try { localStorage.setItem('rali-difficulty', difficulty); } catch {}
    rivals.forEach((r, i) => { r.baseSpeed = DIFF_SPEEDS[difficulty][i]; });
    updateDiffLabel();
  });
  document.querySelector('#shake-btn')?.addEventListener('click', () => {
    reduceShake = !reduceShake;
    try { localStorage.setItem('rali-reduce-shake', reduceShake ? '1' : '0'); } catch {}
    updateShakeLabel();
  });

  // Botões do HUD / pausa
  document.querySelector('#cam-btn')?.addEventListener('click', cycleCamera);
  document.querySelector('#mute-btn')?.addEventListener('click', () => { if (audio) { audio.unlock(); audio.toggleMute(); updateMuteLabels(); } });
  document.querySelector('#pause-btn')?.addEventListener('click', () => setPaused(true));
  document.querySelector('#resume-btn')?.addEventListener('click', () => setPaused(false));
  document.querySelector('#pause-restart')?.addEventListener('click', () => { setPaused(false); reset(); });
  document.querySelector('#quality-btn')?.addEventListener('click', () => {
    const next = QUALITY_PRESETS[(QUALITY_PRESETS.indexOf(quality) + 1) % QUALITY_PRESETS.length];
    applyQuality(next, true);
  });
  document.querySelector('#fps-btn')?.addEventListener('click', () => {
    showFps = !showFps;
    try { localStorage.setItem('rali-fps', showFps ? '1' : '0'); } catch {}
    updateFpsLabel();
  });
  document.querySelector('#auto-throttle-btn')?.addEventListener('click', () => {
    if (controls) { controls.setAutoThrottle(!controls.getAutoThrottle()); updateAutoLabel(); }
  });
  document.querySelector('#pause-mute-btn')?.addEventListener('click', () => {
    if (audio) { audio.unlock(); audio.toggleMute(); updateMuteLabels(); }
  });
  document.querySelector('#pause-menu-btn')?.addEventListener('click', () => {
    const u = new URL(location.href);
    for (const k of ['jogar','close','room','treino']) u.searchParams.delete(k);
    location.assign(u);
  });

  function alturaAsfalto(s, side) { return etapas.etapa13 ? .025 + Math.sin(s * .13 + side * .7) * .012 : .02; }
  function place(o, s, side, steerAngle = 0, driftAngle = 0, roll = 0, pitchOffset = 0) {
    const ajusteRoda = etapas.etapa13 && etapas.realismo ? .12 : 0;
    const p = point(s, side, alturaAsfalto(s, side) + ajusteRoda);
    const q = point(s + 1, side, alturaAsfalto(s + 1, side) + ajusteRoda);
    const dx = q.x - p.x, dz = q.z - p.z;
    const pitch = Math.atan2(q.y - p.y, Math.hypot(dx, dz)) + pitchOffset;
    o.position.copy(p);
    o.rotation.order = 'YXZ';
    o.rotation.set(pitch, Math.atan2(-dx, -dz) + driftAngle, roll);
    if (o.userData.rodas) for (const roda of o.userData.rodas) roda.rotation.x = -s / (o.userData.tamanhoRoda || .45);
    if (o.userData.direcionais) {
      const angulo = Math.max(-0.34, Math.min(0.34, steerAngle * 0.30));
      for (const roda of o.userData.direcionais) roda.rotation.y = angulo;
    }
  }

  state.online = parametros.has('room');
  state.waiting = state.online;
  state.seat = 0;
  state.menu = etapas.etapa13 && !state.online && !parametros.has('close') && parametros.get('jogar') !== '1';
  document.body.classList.toggle('menu', state.menu);

  let tour = 0, last = null, lastCountdownInt = 0, prevGear = 1, prevPos = 4;
  const countdownEl = document.querySelector('#countdown');

  function startCountdown() {
    if (perto) {
      state.countdown = 0;
      if (countdownEl) countdownEl.hidden = true;
      if (controls) controls.setActive(true);
      return;
    }
    state.countdown = 2.4;
    lastCountdownInt = 4;
    if (controls) controls.setActive(false);
    if (countdownEl) { countdownEl.hidden = false; countdownEl.textContent = '3'; }
  }

  function showSector(idx, timeMs) {
    const prev = Number(bestSectors[idx] || 0);
    const deltaMs = prev > 0 ? (timeMs - prev) : null;
    if (!prev || timeMs < prev) {
      bestSectors[idx] = Math.round(timeMs);
      try { localStorage.setItem(sectorKey, JSON.stringify(bestSectors)); } catch {}
    }
    if (hud) hud.showSector(idx, timeMs, deltaMs);
    if (audio) audio.playBeep(deltaMs !== null && deltaMs <= 0 ? 740 : 620, 0.09, 0.11);
  }

  const tinta = { value: new THREE.Color() }, personalizar = { value: 0 };
  player.traverse(obj => {
    const m = obj.material;
    if (!m?.userData.coastalRallyCar || m.userData.garagem) return;
    m.userData.garagem = true;
    const prev = m.onBeforeCompile, cache = m.customProgramCacheKey();
    m.customProgramCacheKey = () => cache + '|garagem';
    m.onBeforeCompile = function (shader, renderer) {
      prev.call(this, shader, renderer);
      shader.uniforms.tinta = tinta; shader.uniforms.personalizar = personalizar;
      shader.fragmentShader = 'uniform vec3 tinta; uniform float personalizar;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float tintaMask=smoothstep(.025,.14,diffuseColor.r-max(diffuseColor.g,diffuseColor.b));
        diffuseColor.rgb=mix(diffuseColor.rgb,tinta*diffuseColor.r,tintaMask*personalizar);`);
    };
  });

  const laneForSeat = seat => (Math.max(0, Math.min(3, Number(seat) || 0)) - 1.5) * 2.15;
  function tagPiloto(rival, name, seat) {
    if (rival.playerName === name && rival.nameTag) return;
    rival.playerName = name;
    const canvasTag = document.createElement('canvas'); canvasTag.width = 512; canvasTag.height = 128;
    const ctxTag = canvasTag.getContext('2d');
    ctxTag.fillStyle = '#102d44e8'; ctxTag.fillRect(8, 8, 496, 112);
    ctxTag.fillStyle = ['#f1c94a', '#67c6de', '#e78067', '#95d48a'][seat % 4]; ctxTag.fillRect(8, 8, 14, 112);
    ctxTag.fillStyle = '#f8fbf5'; ctxTag.font = '800 58px Arial'; ctxTag.textAlign = 'center'; ctxTag.textBaseline = 'middle';
    ctxTag.fillText(String(name).slice(0, 20), 264, 65);
    const texture = new THREE.CanvasTexture(canvasTag); texture.encoding = THREE.sRGBEncoding;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    tag.scale.set(2.25, .56, 1); tag.position.set(0, 2.25, 0);
    rival.car.add(tag); rival.nameTag = tag;
  }

  function reset() {
    if (motion) motion.reset();
    tempoParticulas = 0;
    if (neveRodas) neveRodas.reset();
    if (detalhe) detalhe.reset();
    state.s = 0; state.side = state.online ? laneForSeat(state.seat) : 0; state.speed = 0; state.finished = false;
    state.steer = 0; state.vSide = 0; state.driftAngle = 0; state.nitro = 40;
    state.roll = 0; state.pitchOffset = 0; state.gear = 1; state.rpm = 0;
    state.jumpY = 0; state.jumpVy = 0; state.airborne = false;
    state.raceTimeMs = 0; state.sectorReached = 0; state.paused = false; state.trauma = 0;
    if (controls) controls.clearKeys();
    const starts = [[28,-3],[55,2.7],[84,0]];
    rivals.forEach((r, i) => {
      r.s = starts[i][0]; r.side = starts[i][1]; r.baseSide = starts[i][1]; r.currentSide = starts[i][1];
      r.speed = DIFF_SPEEDS[difficulty][i]; r.baseSpeed = DIFF_SPEEDS[difficulty][i];
      r.steer = 0; r.drift = 0; r.nitroActive = false; r.net = null;
    });
    prevGear = 1; prevPos = 4; state.drafting = false; state.braking = false;
    document.querySelector('#finish').hidden = true;
    document.querySelector('#pause-overlay').hidden = true;
    document.body.classList.remove('paused');
    if (hud) hud.reset();
    if (cenarioTrafego) cenarioTrafego.reset();
    if (!state.menu && !state.waiting) startCountdown();
    last = null;
  }

  window.raliGame = {
    track: { id: pistaId, name: pista.nome, length: L },
    audio, controls,
    state, rivals, player,
    isMobile,
    getQuality: () => quality,
    getRenderInfo: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      pixelRatio: Number(renderer.getPixelRatio().toFixed(2)),
      drsScale: Number(drsScale.toFixed(2)),
      fps: fpsCurrent
    }),
    pintar(hex) { tinta.value.set(hex); personalizar.value = hex === '#e53531' ? 0 : 1;  },
    correr() {
      if (audio) audio.unlock();
      state.menu = false;
      if (state.treino) { rivals.forEach(r => r.active = false); document.body.classList.add('treino'); }
      document.body.classList.remove('menu');
      reset();
    },
    enterRoom(seat = 0) {
      state.treino = false; document.body.classList.remove('treino');
      state.menu = false; document.body.classList.remove('menu');
      state.online = true; state.waiting = true; state.seat = seat;
      state.s = 0; state.side = laneForSeat(seat); state.speed = 0; state.finished = false;
      state.raceTimeMs = 0; last = null;
      document.querySelector('#finish').hidden = true;
      rivals.forEach(r => { r.active = false; r.car.visible = false; r.net = null; });
    },
    startRoom(seat = state.seat) {
      state.online = true; state.waiting = false; state.seat = seat;
      reset();
    },
    leaveRoom() {
      state.online = false; state.waiting = false; state.seat = 0;
      rivals.forEach((r, i) => {
        r.active = true; r.car.visible = true; r.net = null;
        r.s = [28, 55, 84][i]; r.side = [-3, 2.7, 0][i]; r.currentSide = r.side;
      });
      reset();
    },
    setRemotePlayers(players, myId) {
      const others = players.filter(p => p.id !== myId).sort((a, b) => a.seat - b.seat);
      const nowMs = performance.now();
      rivals.forEach((r, i) => {
        const p = others[i];
        r.active = !!p;
        r.car.visible = !!p;
        if (p) {
          const st = p.state || {};
          if (!r.net) {
            r.s = st.s || 0; r.side = st.side || 0; r.currentSide = r.side;
            r.speed = st.speed || 0; r.steer = st.steer || 0; r.drift = st.drift || 0;
          }
          r.net = {
            s: st.s || 0,
            side: st.side || 0,
            speed: st.speed || 0,
            steer: st.steer || 0,
            drift: st.drift || 0,
            connected: p.connected !== false,
            receivedAt: nowMs
          };
          tagPiloto(r, p.name, p.seat);
        } else {
          r.net = null;
        }
      });
    },
    getState() {
      return {
        s: state.s, side: state.side, speed: state.speed,
        steer: state.steer, drift: state.driftAngle,
        time: state.raceTimeMs, finished: state.finished
      };
    }
  };

  document.querySelector('#restart').addEventListener('click', reset);

  function resize() {
    applyQuality(quality, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = innerWidth < innerHeight ? 68 : etapas.etapa13 ? 56 : 57;
    camera.updateProjectionMatrix();
    resizeTargets();
  }
  addEventListener('resize', resize);
  resize();

  let sombraTrecho = -1, sombraLateral = 999;
  const bestKey = `rali-best-${pistaId}`;

  function updateFinishScreen() {
    const finishEl = document.querySelector('#finish');
    const resultEl = document.querySelector('#result');
    const bestEl = document.querySelector('#best-time-note');
    const pos = 1 + rivals.filter(r => r.active && r.s >= state.s).length;
    if (state.treino) {
      resultEl.textContent = `Treino concluído em ${formatTime(state.raceTimeMs)}.`;
    } else {
      resultEl.textContent = `Você terminou em ${pos}º lugar · Tempo: ${formatTime(state.raceTimeMs)}`;
    }
    const prevBest = Number(localStorage.getItem(bestKey) || 0);
    if (!prevBest || state.raceTimeMs < prevBest) {
      try { localStorage.setItem(bestKey, String(Math.round(state.raceTimeMs))); } catch {}
      if (bestEl) bestEl.textContent = `NOVO RECORDE NA PISTA!`;
    } else if (bestEl) {
      bestEl.textContent = `Recorde da pista: ${formatTime(prevBest)}`;
    }
    if (audio) audio.playFinish();
    finishEl.hidden = false;
    if (controls) controls.setActive(false);
  }

  function update(now) {
    const dt = last === null ? 0 : Math.max(0, Math.min((now - last) / 1000, .05));
    last = now;

    if (state.paused) {
      if (audio) audio.update(state, false);
      renderer.render(scene, camera);
      return;
    }

    if (state.countdown > 0 && !state.menu && !state.waiting) {
      state.countdown = Math.max(0, state.countdown - dt);
      const stepNum = Math.ceil(state.countdown / 0.8);
      if (countdownEl) {
        if (state.countdown <= 0.15) {
          countdownEl.textContent = 'VAI!';
          if (lastCountdownInt !== 0) { lastCountdownInt = 0; if (audio) audio.playBeep(880, 0.25, 0.18); }
        } else {
          countdownEl.textContent = String(Math.min(3, stepNum));
          if (stepNum < lastCountdownInt) { lastCountdownInt = stepNum; if (audio) audio.playBeep(440, 0.12, 0.14); }
        }
      }
      if (state.countdown <= 0) {
        if (countdownEl) setTimeout(() => { countdownEl.hidden = true; }, 350);
        if (controls) controls.setActive(true);
      }
    }

    if (state.menu) {
      if (!state.garagem) tour += dt;
      state.s = 46 + (tour * 9) % (L - 60);
      state.speed = 0; state.side = 1.15; state.steer = 0; state.driftAngle = 0; state.roll = 0; state.pitchOffset = 0;
    } else if (!state.finished && !state.waiting && state.countdown <= 0) {
      const previousS = state.s, previousSide = state.side;
      const previousRivals = rivals.map(r => ({ s: r.s, side: r.currentSide }));
      const curveNow = curvatureAt(state.s);

      // Detecção de vácuo (slipstream) atrás de um rival
      state.drafting = !state.offRoad && rivals.some(r =>
        r.active && r.car && r.car.visible &&
        (r.s - state.s) > 3 && (r.s - state.s) < 28 &&
        Math.abs(r.currentSide - state.side) < 2.2
      );

      if (controls) {
        controls.step(state, dt, {
          coastal: etapas.etapa13,
          walledLeft: ['sky-viaduct', 'storm-cliff', 'sakura-dusk'].includes(pista.clima?.layout),
          icy: pista.clima?.layout === 'alpine-snow',
          length: L,
          half,
          curvature: curveNow,
          drafting: state.drafting,
          rivals: state.online ? [] : rivals
        });
      } else {
        const off = Math.abs(state.side) > half - 1;
        state.speed += ((off ? 16 : 30) - state.speed) * Math.min(1, dt * .4);
        state.s = Math.min(L, state.s + state.speed * dt);
      }

      // Rampas de salto com física vertical de voo (Circuito Celeste!)
      if (cenarioTrafego && cenarioTrafego.ramps && cenarioTrafego.ramps.length) {
        for (const ramp of cenarioTrafego.ramps) {
          if (!state.airborne && state.speed > 18 && Math.abs(state.s - ramp.s) < 4.5 && Math.abs(state.side - ramp.side) < 3.4) {
            state.jumpVy = 9.5 + Math.min(5.5, state.speed * 0.08);
            state.airborne = true;
            state.nitro = Math.min(100, (state.nitro || 0) + 12);
            if (hud && hud.showToast) hud.showToast('SALTO CELESTE! +12 N₂O', 1.4);
            if (audio && audio.playJump) audio.playJump();
            break;
          }
        }
      }
      if (state.airborne || state.jumpY > 0) {
        state.jumpVy -= 22 * dt;
        state.jumpY += state.jumpVy * dt;
        if (state.jumpY <= 0) {
          state.jumpY = 0;
          state.jumpVy = 0;
          state.airborne = false;
          state.trauma = Math.min(1, (state.trauma || 0) + 0.32);
        }
      }

      // Estouro de escapamento + turbo flutter ao subir marcha; Anti-Lag crackles ao reduzir!
      if ((state.gear || 1) > prevGear && state.speed > 10) {
        if (audio && audio.playShiftPop) audio.playShiftPop();
        if (mundoVivo) mundoVivo.dispararBackfire(player);
      } else if ((state.gear || 1) < prevGear && state.speed > 14) {
        if (audio && audio.playAntiLagCrackle) audio.playAntiLagCrackle(2);
      }
      prevGear = state.gear || 1;

      state.raceTimeMs += dt * 1000;

      // Setores / parciais (25%, 50%, 75%)
      const sectorNow = Math.floor((state.s / L) * 4);
      if (sectorNow > state.sectorReached && sectorNow < 4) {
        state.sectorReached = sectorNow;
        showSector(sectorNow, state.raceTimeMs);
      }

      // IA competitiva dos rivais: mantém linha real, desvia de obstáculos/tráfego e respeita colisão física
      if (!state.online) {
        const hazardsActive = cenarioTrafego && cenarioTrafego.isTrafficEnabled();
        for (let i = 0; i < rivals.length; i++) {
          const r = rivals[i];
          if (!r.active) continue;
          r.hitCooldown = Math.max(0, (r.hitCooldown || 0) - dt);
          const curveAhead = curvatureAt(r.s + 30);
          const turnSlow = Math.min(3.8, Math.abs(curveAhead) * 0.9);
          const gap = r.s - state.s;
          const rubber = Math.max(-2.2, Math.min(3.4, -gap * 0.042));
          const straightBoost = Math.abs(curveAhead) < 0.8 && gap < 10 && r.s < L;
          r.nitroActive = straightBoost && (Math.sin(now * 0.0008 + i * 2) > 0.25);
          const finishSlow = r.s >= L ? Math.max(0.42, 1 - (r.s - L) / 220) : 1;

          const dsPass = r.s - state.s;
          if (Math.abs(dsPass) < 6 && !r.passSounded && state.speed > 10) {
            r.passSounded = true;
            if (audio && audio.playCarPass) audio.playCarPass(r.currentSide < state.side ? -0.65 : 0.65, true, Math.abs(state.speed - r.speed) + 25);
          } else if (Math.abs(dsPass) > 18) {
            r.passSounded = false;
          }
          // Linha ideal firme (só desvia se o PRÓPRIO rival estiver vindo mais rápido ATRÁS do jogador)
          let targetSide = r.baseSide + Math.sin(r.s / 115 + i * 2.1) * 1.25 - Math.max(-2.0, Math.min(2.0, curveAhead * 0.6));
          if (r.s < state.s - 2 && r.s > state.s - 18 && r.speed > state.speed + 1.0 && Math.abs(targetSide - state.side) < 2.3) {
            targetSide = state.side > 0 ? Math.max(-4.8, state.side - 3.2) : Math.min(4.8, state.side + 3.2);
          }

          // Desvio proativo de tráfego contrário e barricadas à frente
          let dodging = false;
          let dodgeSlow = 0;
          if (hazardsActive) {
            let closestDist = Infinity;
            let threat = null;
            for (const tc of cenarioTrafego.traffic) {
              const dist = tc.s - r.s;
              if (dist > -3 && dist < 82 && (Math.abs(targetSide - tc.side) < 3.1 || Math.abs(r.currentSide - tc.side) < 2.9)) {
                if (dist < closestDist) { closestDist = dist; threat = { side: tc.side, dist }; }
              }
            }
            for (const b of cenarioTrafego.barricades) {
              if (b.hit) continue;
              const dist = b.s - r.s;
              if (dist > -1.5 && dist < 56 && (Math.abs(targetSide - b.side) < 3.0 || Math.abs(r.currentSide - b.side) < 2.8)) {
                if (dist < closestDist) { closestDist = dist; threat = { side: b.side, dist }; }
              }
            }
            if (threat) {
              dodging = true;
              targetSide = threat.side >= 0
                ? Math.max(-4.9, threat.side - 3.7)
                : Math.min(4.9, threat.side + 3.7);
              if (threat.dist < 22) dodgeSlow = 8.0 * (1 - Math.max(0, threat.dist) / 22);
            }
          }

          const targetSpeed = Math.max(12, (r.baseSpeed - turnSlow - dodgeSlow + rubber + (r.nitroActive ? 2.6 : 0)) * finishSlow);
          r.speed += (targetSpeed - r.speed) * Math.min(1, dt * 1.6);
          // Continua após a linha de chegada (L + 160) para não ficar parado no meio da pista!
          r.s = Math.min(L + 160, r.s + r.speed * dt);

          targetSide = Math.max(-5.2, Math.min(5.2, targetSide));
          const dSide = targetSide - r.currentSide;
          const steerRate = dodging ? 5.2 : 1.85;
          r.currentSide += dSide * Math.min(1, dt * steerRate);
          r.steer = Math.max(-1, Math.min(1, dSide * 0.42));
          r.drift = Math.max(-0.12, Math.min(0.12, -r.steer * 0.07));

          // Colisão física de segurança: rivais nunca atravessam barricadas ou tráfego contrário
          if (hazardsActive) {
            for (const b of cenarioTrafego.barricades) {
              if (b.hit) continue;
              if (Math.abs(r.s - b.s) < 2.5 && Math.abs(r.currentSide - b.side) < 2.0) {
                b.hit = true;
                b.group.rotation.x = 1.25;
                b.group.rotation.z = 0.25;
                r.speed *= 0.62;
                if (mundoVivo && Math.abs(r.s - state.s) < 120) mundoVivo.dispararFaiscas(b.group.position, 14);
              }
            }
            for (const tc of cenarioTrafego.traffic) {
              if (Math.abs(r.s - tc.s) < 4.35 && Math.abs(r.currentSide - tc.side) < 1.98) {
                const pushDir = r.currentSide >= tc.side ? 1 : -1;
                r.currentSide = Math.max(-5.2, Math.min(5.2, tc.side + pushDir * 2.25));
                if (r.hitCooldown <= 0) {
                  r.hitCooldown = 0.9;
                  r.speed *= 0.56;
                  if (mundoVivo && Math.abs(r.s - state.s) < 120) mundoVivo.dispararFaiscas(tc.group.position, 16);
                }
              }
            }
          }
        }
      }

      // Bônus de ultrapassagem
      const posNow = 1 + rivals.filter(r => r.active && r.s >= state.s).length;
      if (state.s > 40 && posNow < prevPos && !state.treino) {
        state.nitro = Math.min(100, (state.nitro || 0) + 15);
        if (hud && hud.showToast) hud.showToast('ULTRAPASSAGEM! +15 N₂O', 1.8);
        if (audio) audio.playBeep(820, 0.1, 0.13);
      }
      prevPos = posNow;

      if (detalhe) {
        detalhe.record(previousS, previousSide, state.s, state.side);
        rivals.forEach((r, i) => {
          if (r.active) detalhe.record(previousRivals[i].s, previousRivals[i].side, r.s, r.currentSide);
        });
        detalhe.flush();
      }

      if (state.s >= L) {
        state.finished = true;
        updateFinishScreen();
      }
    }

    // Interpolação + dead-reckoning dos carros remotos (multiplayer suave a 60 FPS)
    if (state.online) {
      const nowMs = performance.now();
      for (const r of rivals) {
        if (!r.active || !r.net) continue;
        const elapsed = Math.min(0.45, Math.max(0, (nowMs - r.net.receivedAt) / 1000));
        const targetS = Math.min(L, r.net.s + r.net.speed * elapsed);
        const k = 1 - Math.exp(-dt * 12);
        r.s += (targetS - r.s) * k;
        r.currentSide += (r.net.side - r.currentSide) * k;
        r.side = r.currentSide;
        r.speed = r.net.speed;
        r.steer += (r.net.steer - r.steer) * k;
        r.drift += (r.net.drift - r.drift) * k;
      }
    }

    if (audio) audio.update(state, !state.menu && !state.waiting && !state.finished && state.countdown <= 0);

    // FOV dinâmico visceral (200-255 km/h) + Motion Blur radial na etapa 12
    const baseFov = innerWidth < innerHeight ? 68 : etapas.etapa13 ? 56 : 57;
    const nitroBoostFov = state.nitroActive ? 7 : 0;
    const targetFov = baseFov + Math.min(14, (state.speed / 56) * 14) + nitroBoostFov;
    if (grade && grade.setMotion) {
      const mbNorm = Math.min(1, Math.max(0, (state.speed - 28) / 40));
      grade.setMotion(state.menu ? 0 : mbNorm, (!state.menu && state.nitroActive) ? 1 : 0);
    }
    if (grade && grade.setFlash) {
      if (lightningFlash > 0) lightningFlash = Math.max(0, lightningFlash - dt * 3.8);
      grade.setFlash(state.menu ? 0 : lightningFlash);
    }
    if (Math.abs(targetFov - camera.fov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-dt * 4));
      camera.updateProjectionMatrix();
    }

    const inHoodCam = !state.menu && !perto && state.cameraMode === 1;
    const inBumperCam = !state.menu && !perto && state.cameraMode === 2;
    player.visible = !inBumperCam;
    if (windshieldEl) windshieldEl.hidden = !inHoodCam;
    const jumpPitch = state.airborne ? Math.max(-0.22, Math.min(0.26, state.jumpVy * 0.025)) : 0;
    place(player, state.s, state.side, state.steer, state.driftAngle, state.roll, state.pitchOffset + jumpPitch);
    if (state.jumpY > 0) player.position.y += state.jumpY;
    if (mundoVivo) {
      mundoVivo.atualizarEfeitosCarro(player, state.nitroActive, state.braking, dt);
      for (const r of rivals) {
        if (r.car.visible) mundoVivo.atualizarEfeitosCarro(r.car, !!r.nitroActive, false, dt);
      }
      mundoVivo.update(now * 0.001, dt, state.s, camera.position);
    }
    if (cenarioTrafego) {
      cenarioTrafego.update(now * 0.001, dt, state,
        (kind, impact, pos) => {
          state.trauma = Math.min(1, (state.trauma || 0) + impact * 0.85);
          state.speed *= 0.56;
          if (audio) audio.playImpact(impact);
          if (mundoVivo && pos) mundoVivo.dispararFaiscas(pos, 22);
          if (hud && hud.showToast) hud.showToast(kind === 'traffic' ? 'COLISÃO NO TRÁFEGO!' : 'BARRICADA!', 1.5);
        },
        () => {
          state.nitro = Math.min(100, (state.nitro || 0) + 10);
          if (audio) audio.playBeep(920, 0.08, 0.12);
          if (hud && hud.showToast) hud.showToast('QUASE! +10 N₂O', 1.4);
        }
      );
    }
    for (const r of rivals) {
      r.car.visible = !state.treino && !state.menu && (!state.online || r.active);
      if (r.car.visible) place(r.car, r.s, r.currentSide, r.steer, r.drift, -r.steer * 0.03, 0);
    }
    if (pinheiros) pinheiros.atualizar(state.s);

    if (neveRodas) {
      tempoParticulas += dt;
      const pose = (carObj, s, side, speed) => ({
        x: carObj.position.x, y: carObj.position.y, z: carObj.position.z,
        s, side, yaw: carObj.rotation.y, pitch: carObj.rotation.x,
        speed: carObj.visible && !state.finished && !state.waiting && s < L ? speed : 0
      });
      const demo = state.menu && !state.garagem;
      neveRodas.atualizar(tempoParticulas, [
        pose(player, state.s, state.side, demo ? 9 : state.speed),
        ...rivals.map(r => pose(r.car, r.s, r.currentSide, r.speed))
      ]);
      neveRodas.mesh.visible = false;
    }

    if (paisagemCosteira) paisagemCosteira.update(now * .001, state.s);
    if (vento && vento(now * .001)) sombraTrecho = -1;

    // Câmeras: chase / hood / bumper + shake de colisão
    let cp, look;
    if (state.menu) {
      const wide = innerWidth > innerHeight, garage = state.garagem;
      cp = point(state.s - (garage ? (wide ? 4.5 : 6.5) : wide ? 6.2 : 7.8), garage ? -2.25 : -.6, garage ? 1.24 : wide ? 2.17 : 2.8);
      look = point(state.s + (garage ? 0 : 9), garage ? (wide ? 2.45 : 1.55) : wide ? -2.7 : 3.65, garage ? (wide ? .79 : -1.2) : wide ? .78 : -2.55);
      if (!state.inicioCamera || camera.position.distanceTo(cp) > 50) { camera.position.copy(cp); state.inicioCamera = true; }
    } else if (state.cameraMode === 1 && !perto) {
      // Câmera real do capô (montada no espaço local do GLB do jogador, mostrando o capô 3D real!)
      player.updateMatrixWorld(true);
      cp = player.localToWorld(new THREE.Vector3(0, 1.40, -0.55));
      look = player.localToWorld(new THREE.Vector3(state.steer * 0.9, 0.96, -28));
      camera.position.copy(cp);
    } else if (state.cameraMode === 2 && !perto) {
      // Para-choque
      cp = point(state.s + 1.85, state.side, 0.72);
      look = point(state.s + 30, state.side + state.steer * 1.6, 0.68);
      camera.position.copy(cp);
    } else {
      cp = perto
        ? point(state.s - 5, state.side - 3, 1.15)
        : point(state.s - (etapas.etapa13 ? 7.5 : 9), state.side - (etapas.etapa13 ? 1.4 : .8) + state.driftAngle * 1.6, etapas.etapa13 ? 3.0 : 3.2);
      look = perto
        ? point(state.s + 8, state.side, 0.6)
        : point(state.s + (etapas.etapa13 ? 19 : 15), state.side * .35, etapas.etapa13 ? 1.45 : 1);
      if (camera.position.distanceTo(cp) > 12) camera.position.copy(cp);
      camera.position.lerp(cp, 1 - Math.exp(-dt * (etapas.etapa13 ? 10 : 4)));
    }
    if (state.jumpY > 0 && !state.menu && state.cameraMode === 0) {
      camera.position.y += state.jumpY * 0.85;
      look.y += state.jumpY * 0.65;
    }
    if ((state.trauma || 0) > 0) {
      state.trauma = Math.max(0, state.trauma - dt * 2.4);
      const shakeAmt = state.trauma * state.trauma * (reduceShake ? 0.14 : 0.62);
      shakeTime += dt;
      camera.position.x += Math.sin(shakeTime * 29.0) * shakeAmt;
      camera.position.y += Math.sin(shakeTime * 37.0 + 1.1) * shakeAmt * 0.55;
    }
    camera.lookAt(look);

    // HUD AAA (orientado a eventos)
    if (hud) {
      hud.update(state, rivals, { center, curvatureAt, length: L, pista }, dt);
    }

    // Monitoramento de FPS + Resolução Dinâmica (DRS) no preset Mobile
    if (dt > 0) {
      fpsAccum += dt;
      fpsFrames++;
      if (fpsAccum >= 0.5) {
        fpsCurrent = Math.round(fpsFrames / fpsAccum);
        if (showFps && fpsBadgeEl) {
          fpsBadgeEl.textContent = `${fpsCurrent} FPS${quality === 'mobile' && drsScale < 0.99 ? ` · ${Math.round(drsScale * 100)}%` : ''}`;
          fpsBadgeEl.classList.toggle('fps-warn', fpsCurrent < 42 && fpsCurrent >= 28);
          fpsBadgeEl.classList.toggle('fps-low', fpsCurrent < 28);
        }
        if (quality === 'mobile' && !state.menu && !state.paused && !state.finished) {
          if (fpsCurrent < 36) {
            fpsLowStreak++; fpsHighStreak = 0;
            if (fpsLowStreak >= 3 && drsScale > 0.72) {
              drsScale = Math.max(0.72, drsScale - 0.12);
              fpsLowStreak = 0;
              resizeTargets();
            }
          } else if (fpsCurrent > 54) {
            fpsHighStreak++; fpsLowStreak = 0;
            if (fpsHighStreak >= 6 && drsScale < 1.0) {
              drsScale = Math.min(1.0, drsScale + 0.08);
              fpsHighStreak = 0;
              resizeTargets();
            }
          } else {
            fpsLowStreak = 0; fpsHighStreak = 0;
          }
        }
        fpsAccum = 0;
        fpsFrames = 0;
      }
    }

    if (ceu) {
      const shadowStep = (isMobile || quality === 'mobile' || quality === 'baixo') ? 12 : 3;
      const trecho = Math.floor((state.s + 17) / shadowStep), lateral = Math.floor(state.side / 1.5), refazer = ceu.precisaAtualizarSombra && ceu.precisaAtualizarSombra();
      if (!etapas.etapa13 || trecho !== sombraTrecho || lateral !== sombraLateral || refazer) {
        ceu.atualizarSombra(point(state.s + 17, 0));
        sombraTrecho = trecho; sombraLateral = lateral;
      }
    }
    if (espelhoRua) {
      const s = state.s;
      espelhoRua.alinhar(point(s - 4, 0, .025), point(s + 4, 0, .025), point(s - 4, 1, .025));
      espelhoRua.render(s);
    }
    if (reflexoPlanar) {
      reflexoPlanar.setLevel(etapas.etapa13 ? 0 : center(state.s + 12).y - .24);
      reflexoPlanar.render(state.s);
    }
    if (neveRodas) neveRodas.mesh.visible = true;
    if (oclusao) {
      oclusao.atualizarCarros([{ s: state.s, side: state.side }, ...rivals.map(r => ({ s: r.s, side: r.currentSide }))]);
      if (etapas.etapa13) oclusao.renderSimple();
      else oclusao.render(player, rivals, neveRodas ? neveRodas.mesh : null);
    } else renderer.render(scene, camera);
  }

  const initial = perto ? point(-5, -3, 1.15) : point(etapas.etapa13 ? -5.8 : -9, -.8, etapas.etapa13 ? 2.05 : 3.2);
  camera.position.copy(initial);
  renderer.setAnimationLoop(update);
})();
