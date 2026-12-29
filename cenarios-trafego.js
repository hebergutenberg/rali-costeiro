/* Cenários únicos por bioma (Torii/Sakura, palmeiras, porto/faróis, tempestade/chuva, serra) + tráfego contrário AAA + barricadas. */
function criarCenarioETrafego(THREE, scene, point, alturaAsfalto, comprimento, seed, pistaId, audio, opts = {}) {
  const { materiaisRali = null, sombraMaterial = null, prepararMaterial = null } = opts || {};

  function aplicarLuzCena(obj, surfaceType = 4) {
    if (!prepararMaterial || !obj) return;
    const vistos = new Set();
    obj.traverse(no => {
      if (!no.isMesh) return;
      for (const m of [].concat(no.material)) {
        if (!m || m.userData.corDireta || m.userData.semLuzCena || vistos.has(m)) continue;
        vistos.add(m);
        prepararMaterial(m, m.userData.surfaceType === undefined ? surfaceType : m.userData.surfaceType);
      }
    });
  }

  // Sprite circular suave para pétalas e gotas (sem quadrados duros)
  function softDotTex(colorHex, streak=false) {
    const c = document.createElement('canvas');
    c.width = streak ? 16 : 32; c.height = 32;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(c.width/2, 16, 1, c.width/2, 16, streak ? 7 : 14);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, colorHex);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  let rng = (seed ^ 0x4b1d9) >>> 0;
  const rand = () => ((rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296);

  // --- 1. MARCOS 3D EXCLUSIVOS POR BIOMA ---
  const isMobileCT = Boolean(window.RALI_MOBILE);
  let weatherParticles = null;
  let weatherType = null;
  let beaconLights = [];
  const landmarks = [];

  if (pistaId === 'rota-panoramica') {
    // Portais Torii japoneses vermelhos + pétalas Sakura flutuando!
    const toriiRed = new THREE.MeshStandardMaterial({ color: 0xc9221a, roughness: 0.48, metalness: 0.08 });
    const toriiDark = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.55, metalness: 0.2 });
    const pGeo = new THREE.CylinderGeometry(0.36, 0.44, 7.6, 10);
    const beamTopGeo = new THREE.BoxGeometry(19.2, 0.62, 0.85);
    const beamCapGeo = new THREE.BoxGeometry(20.6, 0.34, 1.05);
    const beamLowGeo = new THREE.BoxGeometry(16.8, 0.44, 0.56);
    const tabletGeo = new THREE.BoxGeometry(0.9, 1.35, 0.25);
    for (let s = 320; s < comprimento - 250; s += 560) {
      const c = point(s, 0, 0), a = point(s + 1, 0, 0);
      const yaw = Math.atan2(a.x - c.x, a.z - c.z);
      const g = new THREE.Group();
      g.name = `torii-${s}`;
      const pL = new THREE.Mesh(pGeo, toriiRed); pL.position.set(-7.6, 3.8, 0);
      const pR = new THREE.Mesh(pGeo, toriiRed); pR.position.set(7.6, 3.8, 0);
      const b1 = new THREE.Mesh(beamTopGeo, toriiRed); b1.position.set(0, 7.4, 0);
      const bCap = new THREE.Mesh(beamCapGeo, toriiDark); bCap.position.set(0, 7.82, 0);
      const b2 = new THREE.Mesh(beamLowGeo, toriiRed); b2.position.set(0, 5.9, 0);
      const tablet = new THREE.Mesh(tabletGeo, toriiDark);
      tablet.position.set(0, 6.65, 0);
      g.add(pL, pR, b1, bCap, b2, tablet);
      g.position.copy(c);
      g.rotation.y = yaw;
      scene.add(g);
      landmarks.push({ obj: g, s });
    }
    // Pétalas Sakura
    weatherType = 'petals';
    const count = isMobileCT ? 110 : 240, arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 38;
      arr[i * 3 + 1] = rand() * 14;
      arr[i * 3 + 2] = (rand() - 0.5) * 48;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    weatherParticles = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDotTex('rgba(255,183,213,0.9)'), color: 0xffcce2, size: 0.36, transparent: true, opacity: 0.92, depthWrite: false }));
    weatherParticles.frustumCulled = false;
    scene.add(weatherParticles);
  } else if (pistaId === 'baia-verde') {
    // Palmeiras tropicais em InstancedMesh (de ~1.500 draw calls para apenas 2!) + guarda-sóis
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5d3c, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x35a843, roughness: 0.65, side: THREE.DoubleSide });
    const frondGeo = new THREE.ConeGeometry(0.42, 3.6, 4);
    frondGeo.scale(1, 1, 0.22);
    frondGeo.rotateX(Math.PI * 0.42);
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.26, 8.2, 6);
    const palmTrunks = [], palmFronds = [];
    const umbPoleGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6);
    const umbTopGeo = new THREE.ConeGeometry(2.1, 0.65, 8);
    const umbPoleMat = new THREE.MeshStandardMaterial({ color: 0xeaeaea });
    const umbTopMats = [0xff4b4b, 0xffce22, 0x22b8ff, 0x28d17c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
    const tmpP = new THREE.Object3D(), tmpC = new THREE.Object3D();
    for (let s = 45; s < comprimento - 40; s += 34) {
      for (const side of [-1, 1]) {
        if (rand() < 0.32) continue;
        const l = side * (side > 0 ? (10.2 + rand() * 3.8) : (9.2 + rand() * 6.0));
        const pos = point(s + rand() * 8, l, -0.2);
        const sc = 0.8 + rand() * 0.45;
        const tilt = side * (0.08 + rand() * 0.14);
        tmpP.position.set(pos.x, pos.y + 4.0 * sc, pos.z);
        tmpP.rotation.set(0, 0, tilt);
        tmpP.scale.setScalar(sc);
        tmpP.updateMatrix();
        palmTrunks.push(tmpP.matrix.clone());
        const topX = pos.x - side * 0.6 * sc, topY = pos.y + 7.8 * sc, topZ = pos.z;
        for (let k = 0; k < 7; k++) {
          const ry = (k / 7) * Math.PI * 2 + rand() * 0.2;
          tmpC.position.set(topX + Math.sin(ry) * 1.3 * sc, topY + 0.1 * sc, topZ + Math.cos(ry) * 1.3 * sc);
          tmpC.rotation.set(0, ry, 0);
          tmpC.scale.setScalar(sc);
          tmpC.updateMatrix();
          palmFronds.push(tmpC.matrix.clone());
        }
      }
      // Guarda-sóis coloridos na areia (direita)
      if (s % 68 === 45) {
        const uPos = point(s, 18 + rand() * 8, -0.4);
        const umb = new THREE.Group();
        const pole = new THREE.Mesh(umbPoleGeo, umbPoleMat);
        pole.position.y = 1.4;
        const top = new THREE.Mesh(umbTopGeo, umbTopMats[Math.floor(rand() * 4)]);
        top.position.y = 2.75;
        umb.add(pole, top);
        umb.position.copy(uPos);
        scene.add(umb);
        landmarks.push({ obj: umb, s });
      }
    }
    if (palmTrunks.length) {
      const tMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, palmTrunks.length);
      palmTrunks.forEach((m, i) => tMesh.setMatrixAt(i, m));
      tMesh.instanceMatrix.needsUpdate = true;
      tMesh.name = 'palmeiras-troncos-inst';
      tMesh.frustumCulled = false;
      scene.add(tMesh);
    }
    if (palmFronds.length) {
      const fMesh = new THREE.InstancedMesh(frondGeo, leafMat, palmFronds.length);
      palmFronds.forEach((m, i) => fMesh.setMatrixAt(i, m));
      fMesh.instanceMatrix.needsUpdate = true;
      fMesh.name = 'palmeiras-folhas-inst';
      fMesh.frustumCulled = false;
      scene.add(fMesh);
    }
  } else if (pistaId === 'porto-azul') {
    // Contêineres coloridos em InstancedMesh + faróis costeiros + veleiros na baía
    const cColors = [0xd6362c, 0x2165a8, 0xeeaa1c, 0x1d947b];
    const boxGeo = new THREE.BoxGeometry(2.6, 2.6, 6.4);
    const contMats = [], contCols = [], tmp = new THREE.Object3D();
    for (let s = 120; s < comprimento - 120; s += 210) {
      const pos = point(s, -11.5, 1.3);
      const ahead = point(s + 1, -11.5, 1.3);
      const yaw = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
      tmp.position.copy(pos); tmp.rotation.set(0, yaw, 0); tmp.scale.setScalar(1); tmp.updateMatrix();
      contMats.push(tmp.matrix.clone()); contCols.push(cColors[Math.floor(rand() * 4)]);
      if (rand() > 0.35) {
        tmp.position.set(pos.x, pos.y + 2.62, pos.z); tmp.updateMatrix();
        contMats.push(tmp.matrix.clone()); contCols.push(cColors[Math.floor(rand() * 4)]);
      }
    }
    if (contMats.length) {
      const cMesh = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.25 }), contMats.length);
      contMats.forEach((m, i) => { cMesh.setMatrixAt(i, m); cMesh.setColorAt(i, new THREE.Color(contCols[i])); });
      cMesh.instanceMatrix.needsUpdate = true;
      if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
      cMesh.name = 'conteineres-porto-inst';
      cMesh.frustumCulled = false;
      scene.add(cMesh);
    }
    // Faróis listrados branco/vermelho + veleiros na água
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f7f5, roughness: 0.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd42c24, roughness: 0.5 });
    for (let s = 420; s < comprimento; s += 980) {
      const lh = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.6, 7, 10), whiteMat); base.position.y = 3.5;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.8, 4.5, 10), redMat); band.position.y = 9.2;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 3, 10), whiteMat); top.position.y = 12.9;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe680 })); bulb.position.y = 15.2;
      lh.add(base, band, top, bulb);
      const lPos = point(s, 36, 0);
      lh.position.set(lPos.x, 0, lPos.z);
      scene.add(lh);
      beaconLights.push(bulb);
      landmarks.push({ obj: lh, s });
    }
    const sailGeo = new THREE.ConeGeometry(2.4, 7.5, 3);
    const hullGeo = new THREE.BoxGeometry(2.2, 1.0, 6.2);
    for (let s = 180; s < comprimento; s += 280) {
      const bPos = point(s, 72 + rand() * 85, 0);
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(hullGeo, whiteMat); hull.position.y = 0.5;
      const sail = new THREE.Mesh(sailGeo, whiteMat); sail.position.y = 4.6;
      boat.add(hull, sail);
      boat.position.set(bPos.x, 0, bPos.z);
      boat.rotation.y = rand() * Math.PI * 2;
      scene.add(boat);
      landmarks.push({ obj: boat, s });
    }
  } else if (pistaId === 'falésias-do-norte') {
    // Chuva 3D intensa acompanhando o carro + luzes âmbar de alerta nos penhascos
    weatherType = 'rain';
    const count = isMobileCT ? 180 : 420, arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 34;
      arr[i * 3 + 1] = rand() * 18;
      arr[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    weatherParticles = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDotTex('rgba(207,232,255,0.85)', true), color: 0xd9efff, size: 0.28, transparent: true, opacity: 0.72, depthWrite: false }));
    weatherParticles.frustumCulled = false;
    scene.add(weatherParticles);
    const ambGeo = new THREE.SphereGeometry(0.28, 6, 6);
    const ambMat = new THREE.MeshBasicMaterial({ color: 0xffaa1c });
    for (let s = 100; s < comprimento; s += 160) {
      const b = new THREE.Mesh(ambGeo, ambMat);
      const bp = point(s, 7.85, 1.4);
      b.position.copy(bp);
      scene.add(b);
      beaconLights.push(b);
      landmarks.push({ obj: b, s });
    }
  } else if (pistaId === 'serra-do-mar') {
    // Muros de pedra de serra em InstancedMesh + mirantes de madeira
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.94 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x913b26, roughness: 0.85 });
    const wGeo = new THREE.BoxGeometry(1.1, 1.4, 24);
    const wallMats = [], tmpW = new THREE.Object3D();
    for (let s = 80; s < comprimento - 80; s += 90) {
      const wp = point(s, -8.35, 0.7);
      const wa = point(s + 1, -8.35, 0.7);
      tmpW.position.copy(wp);
      tmpW.rotation.set(0, Math.atan2(wa.x - wp.x, wa.z - wp.z), 0);
      tmpW.scale.setScalar(1);
      tmpW.updateMatrix();
      wallMats.push(tmpW.matrix.clone());
    }
    if (wallMats.length) {
      const wMesh = new THREE.InstancedMesh(wGeo, wallMat, wallMats.length);
      wallMats.forEach((m, i) => wMesh.setMatrixAt(i, m));
      wMesh.instanceMatrix.needsUpdate = true;
      wMesh.name = 'muros-serra-inst';
      wMesh.frustumCulled = false;
      scene.add(wMesh);
    }
    for (let s = 480; s < comprimento - 200; s += 820) {
      const tp = point(s, 10.6, 0);
      const tower = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.8, 3.2), woodMat); base.position.y = 2.4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.8, 4), roofMat);
      roof.position.y = 5.6; roof.rotation.y = Math.PI / 4;
      tower.add(base, roof);
      tower.position.set(tp.x, tp.y, tp.z);
      scene.add(tower);
      landmarks.push({ obj: tower, s });
    }
  }

  // --- 2. BARRICADAS E CONES DE OBRA (com faixa livre garantida) ---
  const bCanvas = document.createElement('canvas'); bCanvas.width = 256; bCanvas.height = 64;
  const bCtx = bCanvas.getContext('2d');
  bCtx.fillStyle = '#f8f9fa'; bCtx.fillRect(0, 0, 256, 64);
  bCtx.fillStyle = '#ff6a14';
  for (let x = -40; x < 300; x += 48) {
    bCtx.beginPath(); bCtx.moveTo(x, 0); bCtx.lineTo(x + 24, 0); bCtx.lineTo(x + 4, 64); bCtx.lineTo(x - 20, 64); bCtx.closePath(); bCtx.fill();
  }
  const bTex = new THREE.CanvasTexture(bCanvas); bTex.encoding = THREE.sRGBEncoding;
  const bBoardMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.55 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff5a14, roughness: 0.55 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2c343d, roughness: 0.6, metalness: 0.4 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffbe18 });

  const barricades = [];
  for (let s = 175, idx = 0; s < comprimento - 180; s += 380 + Math.floor(rand() * 140), idx++) {
    const side = idx % 2 === 0 ? -3.1 : 3.1;
    const g = new THREE.Group();
    g.name = `barricada-${s}`;
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.14), bBoardMat); board.position.y = 0.92;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.12), legMat); legL.position.set(-1.1, 0.55, 0);
    const legR = legL.clone(); legR.position.x = 1.1;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), lampMat); lamp.position.set(0, 1.32, 0);
    g.add(board, legL, legR, lamp);
    for (const cx of [-1.45, 0, 1.45]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 6), coneMat);
      cone.position.set(cx, 0.31, 0.55);
      g.add(cone);
    }
    const pos = point(s, side, alturaAsfalto(s, side));
    const ahead = point(s + 1, side, alturaAsfalto(s + 1, side));
    g.position.copy(pos);
    g.rotation.y = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
    scene.add(g);
    barricades.push({ group: g, lamp, s, side, hit: false });
  }

  // --- 3. TRÁFEGO NO SENTIDO CONTRÁRIO AAA (3 silhuetas 3D esculpidas + HDR + sombra + faróis volumétricos) ---
  const trafficPalette = [
    0xdce2e8, // prata pérola
    0x316296, // azul oceano metálico
    0x2f7c58, // verde floresta
    0xd89f38, // ocre clássico
    0x4a535f, // grafite urbano
    0x9f2e2b, // vinho bordô
    0x2b8599, // azul petróleo
    0xe6dfd0  // creme japonês
  ];
  const sedanTints = [0xc2d8ec, 0xede3d2, 0xb8dec6, 0xc9d0da, 0xe8b8c0, 0xf0d6a2];
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1d29,
    roughness: 0.06,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });
  glassMat.userData.surfaceType = 5;
  const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e232a, roughness: 0.62, metalness: 0.25 });
  trimDarkMat.userData.surfaceType = 6;
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9e1e8, roughness: 0.2, metalness: 0.88 });
  chromeMat.userData.surfaceType = 2;
  const roofCreamMat = new THREE.MeshPhysicalMaterial({ color: 0xf1ece2, roughness: 0.24, metalness: 0.06, clearcoat: 0.85, clearcoatRoughness: 0.14 });
  roofCreamMat.userData.surfaceType = 4;
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.92, metalness: 0.04 });
  tireMat.userData.surfaceType = 6;
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8d2db, roughness: 0.22, metalness: 0.85 });
  rimMat.userData.surfaceType = 2;

  const headlightLensMat = new THREE.MeshBasicMaterial({ color: 0xfff7dc, toneMapped: false });
  headlightLensMat.userData.corDireta = true;
  const taillightLensMat = new THREE.MeshBasicMaterial({ color: 0xff281c, toneMapped: false });
  taillightLensMat.userData.corDireta = true;

  // Textura radial quente para halos e feixes de farol
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 128;
  const haloCtx = haloCanvas.getContext('2d');
  const hg = haloCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  hg.addColorStop(0, 'rgba(255,252,232,0.95)');
  hg.addColorStop(0.28, 'rgba(255,232,168,0.52)');
  hg.addColorStop(0.62, 'rgba(255,212,128,0.12)');
  hg.addColorStop(1, 'rgba(255,200,110,0)');
  haloCtx.fillStyle = hg;
  haloCtx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  haloTex.encoding = THREE.sRGBEncoding;

  const haloSpriteMat = new THREE.SpriteMaterial({
    map: haloTex,
    color: 0xffe9b5,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  haloSpriteMat.userData.corDireta = true;

  const beamPoolGeo = new THREE.PlaneGeometry(3.2, 7.6);
  const beamPoolMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    color: 0xffe5a3,
    transparent: true,
    opacity: pistaId === 'falésias-do-norte' ? 0.48 : pistaId === 'rota-panoramica' ? 0.36 : 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  beamPoolMat.userData.corDireta = true;

  let shadowMatLocal = sombraMaterial;
  if (!shadowMatLocal) {
    const sc = document.createElement('canvas'); sc.width = 128; sc.height = 192;
    const sctx = sc.getContext('2d'); sctx.scale(1, 1.5);
    const sg = sctx.createRadialGradient(64, 64, 22, 64, 64, 63);
    sg.addColorStop(0, 'rgba(3,6,10,0.92)'); sg.addColorStop(0.45, 'rgba(4,9,14,0.62)'); sg.addColorStop(1, 'rgba(4,10,14,0)');
    sctx.fillStyle = sg; sctx.fillRect(0, 0, 128, 192);
    const st = new THREE.CanvasTexture(sc); st.encoding = THREE.sRGBEncoding;
    shadowMatLocal = new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    shadowMatLocal.userData.corDireta = true;
  }
  const shadowPlaneGeo = new THREE.PlaneGeometry(3.35, 4.55);

  function anexarSombraContato(g, sx = 1, sz = 1) {
    const sh = new THREE.Mesh(shadowPlaneGeo, shadowMatLocal);
    sh.name = 'sombra-contato-trafego';
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.02, 0);
    sh.scale.set(sx, sz, 1);
    sh.renderOrder = 1;
    g.add(sh);
  }

  function adicionarFaroisVolumetricos(g, y, zFront, halfW) {
    for (const side of [-1, 1]) {
      const halo = new THREE.Sprite(haloSpriteMat);
      halo.position.set(side * halfW, y, zFront + 0.08);
      halo.scale.set(1.05, 0.72, 1);
      g.add(halo);
    }
    // Luz suave projetada no asfalto molhado à frente do carro (+Z), zero bordas poligonais!
    const pool = new THREE.Mesh(beamPoolGeo, beamPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.045, zFront + 3.4);
    pool.renderOrder = 2;
    g.add(pool);
  }

  function criarRodaSculpted(radius, width) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.024, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.04, 8), trimDarkMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);
    return wg;
  }

  function makeKeiVan(g, bodyColor) {
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.22, metalness: 0.22, clearcoat: 0.88, clearcoatRoughness: 0.12 });
    bodyMat.userData.surfaceType = 4;

    // Perfil lateral 2D (+X = frente, +Y = altura) extrudado e girado -90° em Y => frente em +Z
    const s = new THREE.Shape();
    s.moveTo(-1.92, 0.36);
    s.lineTo(1.88, 0.36);
    s.quadraticCurveTo(2.04, 0.36, 2.04, 0.56);
    s.lineTo(2.02, 0.96);
    s.quadraticCurveTo(1.98, 1.12, 1.78, 1.18);
    s.lineTo(1.42, 1.74); // para-brisa inclinado
    s.quadraticCurveTo(1.28, 1.88, 1.0, 1.88);
    s.lineTo(-1.66, 1.88);
    s.quadraticCurveTo(-1.94, 1.88, -1.96, 1.56);
    s.lineTo(-1.96, 0.52);
    s.quadraticCurveTo(-1.96, 0.36, -1.92, 0.36);

    const width = 1.62;
    const bodyGeo = new THREE.ExtrudeGeometry(s, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.13,
      bevelSize: 0.1,
      bevelSegments: 3
    });
    bodyGeo.translate(0, 0, -width / 2);
    bodyGeo.rotateY(-Math.PI / 2); // +X -> +Z (frente!)
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    g.add(body);

    // Teto estilo camper dois tons (creme)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 3.02), roofCreamMat);
    roof.position.set(0, 1.9, -0.22);
    g.add(roof);

    // Bagageiro metálico no teto
    const rackL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 2.1), chromeMat); rackL.position.set(-0.68, 2.06, -0.25);
    const rackR = rackL.clone(); rackR.position.x = 0.68;
    g.add(rackL, rackR);
    for (const rz of [-1.2, -0.55, 0.1, 0.72]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.04, 0.05), chromeMat);
      bar.position.set(0, 2.09, rz);
      g.add(bar);
    }

    // Para-brisa dianteiro inclinado reflexivo (+Z)
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.62, 0.08), glassMat);
    ws.position.set(0, 1.5, 1.68);
    ws.rotation.x = -0.56;
    g.add(ws);

    // Janela traseira e janelas laterais embutidas
    const rw = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.56, 0.08), glassMat);
    rw.position.set(0, 1.48, -2.04);
    g.add(rw);
    for (const sx of [-0.94, 0.94]) {
      const sw1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 1.15), glassMat); sw1.position.set(sx, 1.52, 0.55);
      const sw2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 1.32), glassMat); sw2.position.set(sx, 1.52, -0.95);
      g.add(sw1, sw2);
      // Retrovisor lateral
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), trimDarkMat);
      mir.position.set(sx * 1.12, 1.24, 1.38);
      g.add(mir);
    }

    // Grade frontal + para-choques dianteiro/traseiro
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.1), trimDarkMat);
    grille.position.set(0, 0.72, 2.13);
    const bFront = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 0.24), trimDarkMat);
    bFront.position.set(0, 0.42, 2.08);
    const bRear = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 0.22), trimDarkMat);
    bRear.position.set(0, 0.42, -2.02);
    g.add(grille, bFront, bRear);

    // Faróis redondos com aro cromado (+Z)
    for (const sx of [-0.66, 0.66]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 8, 18), chromeMat);
      ring.position.set(sx, 0.82, 2.13);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), headlightLensMat);
      lens.position.set(sx, 0.82, 2.14);
      g.add(ring, lens);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), taillightLensMat);
      tl.position.set(sx, 0.76, -2.05);
      g.add(tl);
    }

    adicionarFaroisVolumetricos(g, 0.82, 2.14, 0.66);
    anexarSombraContato(g, 0.96, 1.02);

    const wheels = [];
    for (const wx of [-0.88, 0.88]) for (const wz of [-1.22, 1.24]) {
      const w = criarRodaSculpted(0.35, 0.24);
      w.position.set(wx, 0.35, wz);
      g.add(w);
      wheels.push(w);
    }
    return { wheels, wheelRadius: 0.35, isGlb: false };
  }

  function makePickupSUV(g, bodyColor) {
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.24, metalness: 0.32, clearcoat: 0.88, clearcoatRoughness: 0.12 });
    bodyMat.userData.surfaceType = 4;

    // Perfil lateral 2D (+X = frente, +Y = altura) extrudado e girado -90° em Y => frente em +Z
    const s = new THREE.Shape();
    s.moveTo(-2.12, 0.42);
    s.lineTo(1.98, 0.42);
    s.quadraticCurveTo(2.14, 0.42, 2.14, 0.62);
    s.lineTo(2.08, 0.98);
    s.quadraticCurveTo(1.98, 1.12, 1.72, 1.14);
    s.lineTo(0.95, 1.18); // capô longo
    s.lineTo(0.35, 1.78); // para-brisa aerodinâmico
    s.quadraticCurveTo(0.2, 1.88, -0.05, 1.88);
    s.lineTo(-0.78, 1.88);
    s.quadraticCurveTo(-0.98, 1.86, -1.04, 1.62);
    s.lineTo(-1.12, 1.16); // caçamba traseira
    s.lineTo(-2.1, 1.16);
    s.quadraticCurveTo(-2.18, 1.12, -2.18, 0.94);
    s.lineTo(-2.16, 0.56);
    s.quadraticCurveTo(-2.16, 0.42, -2.12, 0.42);

    const width = 1.68;
    const bodyGeo = new THREE.ExtrudeGeometry(s, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.09,
      bevelSegments: 3
    });
    bodyGeo.translate(0, 0, -width / 2);
    bodyGeo.rotateY(-Math.PI / 2); // +X -> +Z (frente!)
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    g.add(body);

    // Forro escuro da caçamba
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.05), trimDarkMat);
    bed.position.set(0, 1.24, -1.62);
    g.add(bed);

    // Santo-antônio (roll-bar) cromado na caçamba
    for (const sx of [-0.66, 0.66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.68, 8), chromeMat);
      post.position.set(sx, 1.54, -1.16);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.85, 8), chromeMat);
      strut.position.set(sx, 1.48, -1.52);
      strut.rotation.x = 0.82;
      g.add(post, strut);
    }
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.38, 8), chromeMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 1.86, -1.16);
    g.add(topBar);

    // Para-brisa e janelas laterais
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.72, 0.08), glassMat);
    ws.position.set(0, 1.52, 0.68);
    ws.rotation.x = -0.78;
    const rw = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.52, 0.08), glassMat);
    rw.position.set(0, 1.54, -1.04);
    g.add(ws, rw);
    for (const sx of [-0.95, 0.95]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 1.18), glassMat);
      sw.position.set(sx, 1.52, -0.18);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), trimDarkMat);
      mir.position.set(sx * 1.13, 1.24, 0.52);
      g.add(sw, mir);
    }

    // Grade com frisos cromados + para-choques robustos
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.28, 0.1), trimDarkMat);
    grille.position.set(0, 0.84, 2.2);
    const barC = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.12), chromeMat);
    barC.position.set(0, 0.84, 2.21);
    const bFront = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.26, 0.28), trimDarkMat);
    bFront.position.set(0, 0.48, 2.15);
    const bRear = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.24, 0.24), trimDarkMat);
    bRear.position.set(0, 0.48, -2.18);
    g.add(grille, barC, bFront, bRear);

    // Faróis duplos retangulares + lanternas traseiras
    for (const sx of [-0.7, 0.7]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.08), headlightLensMat);
      lens.position.set(sx, 0.86, 2.2);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.08), taillightLensMat);
      tl.position.set(sx * 1.05, 0.84, -2.23);
      g.add(lens, tl);
    }

    adicionarFaroisVolumetricos(g, 0.86, 2.22, 0.7);
    anexarSombraContato(g, 1.02, 1.08);

    const wheels = [];
    for (const wx of [-0.94, 0.94]) for (const wz of [-1.42, 1.38]) {
      const w = criarRodaSculpted(0.41, 0.28);
      w.position.set(wx, 0.41, wz);
      g.add(w);
      wheels.push(w);
    }
    return { wheels, wheelRadius: 0.41, isGlb: false };
  }

  function makeCivilianSedanGLB(g, i) {
    const tint = sedanTints[i % sedanTints.length];
    const glb = criarCarroRaliModelo(THREE, tint, false, materiaisRali, (mat, nome) => {
      if (nome.includes('paint')) {
        mat.color.setHex(tint);
        mat.clearcoat = 0.95;
        mat.clearcoatRoughness = 0.08;
        mat.roughness = 0.22;
        mat.metalness = 0.22;
        mat.envMapIntensity = 1.05;
      }
      if (nome.includes('light_front')) {
        mat.emissive.setHex(0xfff1c9);
        mat.emissiveIntensity = 1.3;
      }
    });
    // Orientação: GLB original tem frente em -Z; rotacionar 180° coloca a frente em +Z!
    glb.rotation.y = Math.PI;
    g.add(glb);

    adicionarFaroisVolumetricos(g, 0.62, 1.98, 0.66);
    anexarSombraContato(g, 1.0, 0.98);
    return {
      wheels: glb.userData.rodas || [],
      wheelRadius: glb.userData.tamanhoRoda || 0.35,
      isGlb: true
    };
  }

  function makeTrafficCar(i) {
    const g = new THREE.Group();
    g.name = `trafego-${i}`;
    g.rotation.order = 'YXZ';
    let info;
    if (i % 3 === 1 && typeof criarCarroRaliModelo === 'function' && materiaisRali) {
      info = makeCivilianSedanGLB(g, i);
    } else if (i % 3 === 0) {
      info = makeKeiVan(g, trafficPalette[i % trafficPalette.length]);
    } else {
      info = makePickupSUV(g, trafficPalette[(i + 2) % trafficPalette.length]);
    }
    aplicarLuzCena(g, 4);
    scene.add(g);
    return {
      group: g,
      wheels: info.wheels,
      wheelRadius: info.wheelRadius,
      isGlb: info.isGlb,
      s: 190 + i * 58,
      side: -3.2 + (i % 2) * 0.35,
      speed: 17 + (i % 4) * 1.9,
      hitCooldown: 0,
      nearMissed: false
    };
  }
  const traffic = Array.from({ length: 8 }, (_, i) => makeTrafficCar(i));
  let trafficEnabled = localStorage.getItem('rali-traffic') !== '0';

  function setTrafficEnabled(val) {
    trafficEnabled = !!val;
    try { localStorage.setItem('rali-traffic', trafficEnabled ? '1' : '0'); } catch {}
    for (const tc of traffic) tc.group.visible = trafficEnabled;
    for (const b of barricades) b.group.visible = trafficEnabled;
  }

  function reset() {
    for (let i = 0; i < traffic.length; i++) {
      traffic[i].s = 190 + i * 58;
      traffic[i].hitCooldown = 0;
      traffic[i].nearMissed = false;
    }
    for (const b of barricades) {
      b.hit = false;
      b.group.rotation.x = 0;
      b.group.rotation.z = 0;
    }
  }

  function update(t, dt, state, onHazardHit, onNearMiss) {
    // Atualiza clima (chuva / pétalas)
    if (weatherParticles) {
      const pos = weatherParticles.geometry.attributes.position;
      const base = point(state.s + 12, state.side, 0);
      weatherParticles.position.set(base.x, base.y, base.z);
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        let x = pos.getX(i);
        if (weatherType === 'rain') {
          y -= 28 * dt;
          if (y < 0) y = 18;
        } else {
          y -= 1.6 * dt;
          x += Math.sin(t * 2 + i) * 1.8 * dt;
          if (y < 0) y = 14;
        }
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    // Luzes piscantes dos faróis / alertas + distance culling dos marcos e barricadas
    const cullBack = isMobileCT ? 45 : 70;
    const cullAhead = isMobileCT ? 260 : 480;
    const blink = Math.sin(t * 7) > 0;
    for (const lm of landmarks) {
      lm.obj.visible = lm.s >= state.s - cullBack && lm.s <= state.s + cullAhead;
    }
    for (const bl of beaconLights) bl.visible = bl.visible && blink;

    const showHazards = trafficEnabled && !state.menu && !state.online;
    for (const tc of traffic) tc.group.visible = showHazards;
    for (const b of barricades) {
      const inRange = b.s >= state.s - cullBack && b.s <= state.s + cullAhead;
      b.group.visible = showHazards && inRange;
      b.lamp.visible = showHazards && inRange && !b.hit && blink;
    }
    if (!showHazards || state.finished || state.waiting || state.countdown > 0) return;

    // Barricadas: colisão real com o jogador
    for (const b of barricades) {
      if (b.hit) continue;
      if (Math.abs(state.s - b.s) < 2.5 && Math.abs(state.side - b.side) < 2.0) {
        b.hit = true;
        b.group.rotation.x = 1.25;
        b.group.rotation.z = 0.25;
        if (onHazardHit) onHazardHit('barricade', 0.85, b.group.position);
      }
    }

    // Tráfego no sentido contrário: posição, inclinação (pitch), rodas giratórias e colisão
    for (const tc of traffic) {
      if (tc.hitCooldown > 0) tc.hitCooldown -= dt;
      tc.s -= tc.speed * dt;
      if (tc.s < state.s - 35 || tc.s > state.s + 420) {
        tc.s = state.s + 220 + rand() * 210;
        tc.side = rand() < 0.78 ? (-3.25 + (rand() - 0.5) * 0.6) : (3.1 + (rand() - 0.5) * 0.5);
        tc.nearMissed = false;
      }
      const p = point(tc.s, tc.side, alturaAsfalto(tc.s, tc.side));
      const back = point(tc.s - 1, tc.side, alturaAsfalto(tc.s - 1, tc.side));
      const dx = back.x - p.x, dz = back.z - p.z;
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.atan2(back.y - p.y, Math.hypot(dx, dz));
      tc.group.position.copy(p);
      tc.group.rotation.order = 'YXZ';
      tc.group.rotation.set(pitch, yaw, 0);

      // Rodas girando proporcionalmente à velocidade real
      if (tc.wheels && tc.wheels.length) {
        const spinDelta = (tc.speed * dt) / (tc.wheelRadius || 0.36);
        for (const w of tc.wheels) {
          w.rotation.x += tc.isGlb ? -spinDelta : spinDelta;
        }
      }

      const ds = Math.abs(state.s - tc.s);
      const dl = Math.abs(state.side - tc.side);
      if (ds < 4.4 && dl < 2.0 && tc.hitCooldown <= 0) {
        tc.hitCooldown = 1.0;
        tc.nearMissed = true;
        if (onHazardHit) onHazardHit('traffic', 1.0, p);
      } else if (!tc.nearMissed && ds < 3.6 && dl >= 2.0 && dl < 3.9 && state.speed > 21) {
        tc.nearMissed = true;
        if (onNearMiss) onNearMiss(tc.side < state.side ? -0.5 : 0.5);
      }
    }
  }

  return {
    traffic,
    barricades,
    setTrafficEnabled,
    isTrafficEnabled: () => trafficEnabled,
    reset,
    update
  };
}
