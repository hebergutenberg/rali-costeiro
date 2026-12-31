/* Cenários únicos por bioma (Torii/Sakura, palmeiras, porto/faróis, tempestade/chuva, serra) + tráfego contrário AAA + barricadas. */
function criarCenarioETrafego(THREE, scene, point, alturaAsfalto, comprimento, seed, pistaId, audio, opts = {}) {
  const { clima = null, materiaisRali = null, sombraMaterial = null, prepararMaterial = null, onLightning = null } = opts || {};
  const layout = clima?.layout || 'coastal';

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

  // --- 1. MARCOS 3D EXCLUSIVOS DOS 6 MUNDOS (100% InstancedMesh + culling!) ---
  const isMobileCT = Boolean(window.RALI_MOBILE);
  let weatherParticles = null;
  let weatherType = null;
  let beaconLights = [];
  const landmarks = [];
  const ramps = [];
  const rotatingBeams = [];
  let auroraGroup = null;
  let spireGroup = null;
  let lightningMesh = null, lightningTimer = 3.5 + rand() * 4.5, lightningActive = 0;

  // Gerador procedural de fachadas arquitetônicas estilo Sora Drift (gradiente atmosférico + colunas + lajes + janelas reais!)
  function criarTexturaFachadaSora(theme = 'dusk') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    if (theme === 'sky') {
      bg.addColorStop(0.0, '#728276');
      bg.addColorStop(0.55, '#54645c');
      bg.addColorStop(1.0, '#3e4c46');
    } else if (theme === 'aurora') {
      bg.addColorStop(0.0, '#1f3354');
      bg.addColorStop(0.45, '#121f3a');
      bg.addColorStop(1.0, '#0a1226');
    } else {
      bg.addColorStop(0.0, '#5a5078');
      bg.addColorStop(0.45, '#343054');
      bg.addColorStop(1.0, '#1c1d36');
    }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 512);

    // Colunas estruturais verticais
    ctx.fillStyle = theme === 'sky' ? 'rgba(38,48,42,0.55)' : 'rgba(10,14,28,0.45)';
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 4, 512);
    // Lajes horizontais de andares
    ctx.fillStyle = theme === 'sky' ? 'rgba(145,156,138,0.22)' : 'rgba(200,210,240,0.08)';
    for (let y = 0; y < 512; y += 14) ctx.fillRect(0, y, 256, 2);

    // Janelas arquitetônicas densas e harmônicas (nunca quadrados gigantes aleatórios!)
    const cols = theme === 'sky' ? 12 : 16;
    const rows = theme === 'sky' ? 34 : 36;
    const cw = 256 / cols, rh = 512 / rows;
    const palettes = {
      dusk: ['#ffe1b0', '#ffcae8', '#8ce8ff', '#fff4dc', '#d4a6ff'],
      aurora: ['#ffe29a', '#fff5d4', '#6ee8ff', '#ff98d6', '#a8ffdf'],
      sky: ['#d8e6c8', '#9eb8a8', '#eef4d8', '#6e8c80']
    };
    const pal = palettes[theme] || palettes.dusk;
    for (let y = 2; y < rows - 2; y++) {
      const floorRate = rand() < 0.78 ? (0.45 + rand() * 0.45) : 0.08;
      for (let x = 0; x < cols; x++) {
        if (rand() > floorRate) continue;
        if (theme === 'sky') {
          ctx.fillStyle = rand() < 0.7 ? 'rgba(42,56,48,0.72)' : pal[Math.floor(rand() * pal.length)];
        } else {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
        }
        ctx.fillRect(x * cw + 3, y * rh + 4, Math.max(3, cw - 6), Math.max(2, rh - 7));
      }
    }
    // Vegetação vertical sutil nas bordas para Sky Circuit
    if (theme === 'sky') {
      for (let i = 0; i < 18; i++) {
        const vx = rand() * 240;
        const vh = 80 + rand() * 220;
        ctx.fillStyle = `rgba(62,88,40,${(0.45 + rand() * 0.35).toFixed(2)})`;
        ctx.fillRect(vx, rand() * (460 - vh), 5 + rand() * 8, vh);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  const texLoader = new THREE.TextureLoader();
  function carregarFachada(path, repeatX = 1, repeatY = 1) {
    const t = texLoader.load(path);
    t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = isMobileCT ? 2 : 4;
    return t;
  }
  function addSurfAttrs(geometry, surface = 7) {
    const count = geometry.getAttribute('position').count;
    const rc = new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2);
    geometry.setAttribute('roadCoordEtapa2', rc);
    geometry.setAttribute('roadEtapa4', rc);
    geometry.setAttribute('surfaceEtapa3', new THREE.Float32BufferAttribute(new Float32Array(count).fill(surface), 1));
    geometry.setAttribute('aoEtapa4', new THREE.Float32BufferAttribute(new Float32Array(count), 1));
    return geometry;
  }

  // Helper: adiciona casas japonesas/alpinas fotorrealistas em InstancedMesh na encosta esquerda
  function adicionarCasasVila(step, wallHex, roofHex, winHex, comNeveNoTeto = false) {
    const walls = [], roofs = [], snowCaps = [];
    const tmp = new THREE.Object3D();
    for (let s = 90; s < comprimento - 90; s += step) {
      if (rand() < 0.16) continue;
      const l = -(13.8 + rand() * 4.6);
      const pos = point(s, l, 0);
      const ahead = point(s + 1, l, 0);
      const yaw = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
      const hBase = pos.y + 0.6;
      const wScale = 0.85 + rand() * 0.45;
      tmp.position.set(pos.x, hBase + 2.2 * wScale, pos.z);
      tmp.rotation.set(0, yaw, 0);
      tmp.scale.set(wScale, wScale, wScale);
      tmp.updateMatrix();
      walls.push(tmp.matrix.clone());

      tmp.position.set(pos.x, hBase + 6.1 * wScale, pos.z);
      tmp.rotation.set(0, yaw + Math.PI / 4, 0);
      tmp.scale.set(wScale * 1.16, wScale, wScale * 1.16);
      tmp.updateMatrix();
      roofs.push(tmp.matrix.clone());

      if (comNeveNoTeto) {
        tmp.position.set(pos.x, hBase + 6.38 * wScale, pos.z);
        tmp.scale.set(wScale * 1.19, wScale * 0.86, wScale * 1.19);
        tmp.updateMatrix();
        snowCaps.push(tmp.matrix.clone());
      }
    }
    if (!walls.length) return;
    const houseTex = carregarFachada('assets/facade-house.jpg', 1, 1);
    const wGeo = addSurfAttrs(new THREE.BoxGeometry(5.6, 5.8, 7.6), 7);
    const wMat = new THREE.MeshStandardMaterial({
      map: houseTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.04,
      emissiveMap: houseTex,
      emissive: new THREE.Color(0xffe0a8),
      emissiveIntensity: layout === 'aurora-night' ? 0.55 : 0.22
    });
    const wMesh = new THREE.InstancedMesh(wGeo, wMat, walls.length);
    walls.forEach((m, i) => wMesh.setMatrixAt(i, m));
    wMesh.instanceMatrix.needsUpdate = true; wMesh.frustumCulled = false; wMesh.name = 'vila-paredes-inst';
    aplicarLuzCena(wMesh, 7);
    scene.add(wMesh);

    const rGeo = addSurfAttrs(new THREE.ConeGeometry(6.2, 2.7, 4), 7);
    const rMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.68, metalness: 0.08 });
    const rMesh = new THREE.InstancedMesh(rGeo, rMat, roofs.length);
    roofs.forEach((m, i) => rMesh.setMatrixAt(i, m));
    rMesh.instanceMatrix.needsUpdate = true; rMesh.frustumCulled = false; rMesh.name = 'vila-telhados-inst';
    aplicarLuzCena(rMesh, 7);
    scene.add(rMesh);

    if (comNeveNoTeto && snowCaps.length) {
      const sGeo = addSurfAttrs(new THREE.ConeGeometry(6.25, 2.25, 4), 7);
      const sMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.9 });
      const sMesh = new THREE.InstancedMesh(sGeo, sMat, snowCaps.length);
      snowCaps.forEach((m, i) => sMesh.setMatrixAt(i, m));
      sMesh.instanceMatrix.needsUpdate = true; sMesh.frustumCulled = false; sMesh.name = 'vila-neve-telhados-inst';
      scene.add(sMesh);
    }
  }

  // Helper: Skyline fotorrealista multi-camadas ancorado na costa (ZERO flutuação ou corte de montanha!)
  function adicionarSkylineCidade(qtd, minDist, maxDist, minH, maxH, theme = 'dusk', comTorresGemeas = false) {
    const isAurora = theme === 'aurora';
    const tex = carregarFachada(isAurora ? 'assets/facade-aurora.jpg' : 'assets/facade-dusk.jpg', 1, 1);
    const bMat = new THREE.MeshStandardMaterial({
      map: tex,
      color: isAurora ? 0xcad8f2 : 0xf4e4ea,
      emissiveMap: tex,
      emissive: new THREE.Color(isAurora ? 0xdbeaff : 0xffdfd2),
      emissiveIntensity: isAurora ? 0.88 : 0.58,
      roughness: 0.32,
      metalness: 0.45,
      fog: false
    });
    const crownMat = new THREE.MeshStandardMaterial({
      color: isAurora ? 0x162442 : 0x3b345c,
      roughness: 0.42,
      metalness: 0.55,
      fog: false
    });
    const spireMat = new THREE.MeshBasicMaterial({ color: isAurora ? 0x70c8ff : 0xe4b8d0, fog: false });
    spireMat.userData.corDireta = true;
    const neonMats = [
      new THREE.MeshBasicMaterial({ color: 0x32ecff, fog: false, toneMapped: false }),
      new THREE.MeshBasicMaterial({ color: 0xff4ec8, fog: false, toneMapped: false })
    ];
    neonMats.forEach(m => m.userData.corDireta = true);

    const bGeo = addSurfAttrs(new THREE.BoxGeometry(1, 1, 1), 7);
    const cGeo = addSurfAttrs(new THREE.BoxGeometry(1, 1, 1), 7);
    const sGeo = new THREE.CylinderGeometry(0.18, 0.42, 1, 5);
    const nGeo = new THREE.BoxGeometry(0.14, 0.72, 1.04);

    const shafts = [], crowns = [], spires = [], neonsA = [], neonsB = [];
    const beacons = [];
    const tmp = new THREE.Object3D();

    for (let i = 0; i < qtd; i++) {
      const s = 60 + (i / qtd) * (comprimento + 480) + (rand() - 0.5) * 30;
      const distNorm = Math.pow(rand(), 0.75);
      const l = minDist + distNorm * (maxDist - minDist);
      const tallFactor = rand() < 0.24 ? (0.7 + rand() * 0.35) : (0.18 + rand() * 0.45);
      const h = minH + tallFactor * (maxH - minH);
      const w = 13 + rand() * 17;
      const d = 13 + rand() * 17;
      const yaw = (rand() - 0.5) * 0.42;
      const p = point(s, l, 0);
      const topY = h - 2;

      // Fundação estendida até y = -28 (impossível flutuar mesmo sobre a água!)
      const totalH = h + 26;
      tmp.position.set(p.x, (h - 26) * 0.5 - 2, p.z);
      tmp.rotation.set(0, yaw, 0);
      tmp.scale.set(w, totalH, d);
      tmp.updateMatrix();
      shafts.push(tmp.matrix.clone());

      // Coroa/penthouse escalonado encaixado rentinho no topo
      let spireBaseY = topY;
      if (rand() < 0.80) {
        const ch = h * (0.10 + rand() * 0.12);
        const cw = w * (0.58 + rand() * 0.18);
        const cd = d * (0.58 + rand() * 0.18);
        tmp.position.set(p.x, topY + ch * 0.5 - 0.6, p.z);
        tmp.scale.set(cw, ch + 1.2, cd);
        tmp.updateMatrix();
        crowns.push(tmp.matrix.clone());
        spireBaseY = topY + ch;
      }
      // Antena/espiral no topo de torres altas
      if (tallFactor > 0.56 && rand() < 0.65) {
        const sh = 14 + rand() * 24;
        tmp.position.set(p.x, spireBaseY + sh * 0.5 - 0.5, p.z);
        tmp.scale.set(1.8, sh + 1.0, 1.8);
        tmp.updateMatrix();
        spires.push(tmp.matrix.clone());
        if (isAurora) {
          tmp.position.set(p.x, spireBaseY + sh + 0.4, p.z);
          tmp.scale.set(1, 1, 1);
          tmp.updateMatrix();
          beacons.push(tmp.matrix.clone());
        }
      }
      // Faixas verticais neon ciano/magenta discretas
      if (rand() < (isAurora ? 0.15 : 0.20)) {
        tmp.position.set(p.x, h * 0.56 - 2, p.z);
        tmp.scale.set(w * (0.4 + rand() * 0.4), h * 0.82, d);
        tmp.updateMatrix();
        (rand() < 0.5 ? neonsA : neonsB).push(tmp.matrix.clone());
      }
    }

    const addInst = (geo, mat, list, name, lit = false) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, idx) => im.setMatrixAt(idx, m));
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.name = name;
      if (lit) aplicarLuzCena(im, 7);
      scene.add(im);
    };
    addInst(bGeo, bMat, shafts, 'skyline-torres-inst', true);
    addInst(cGeo, crownMat, crowns, 'skyline-coroas-inst', true);
    addInst(sGeo, spireMat, spires, 'skyline-antenas-inst');
    addInst(nGeo, neonMats[0], neonsA, 'skyline-neon-ciano');
    addInst(nGeo, neonMats[1], neonsB, 'skyline-neon-magenta');
    if (beacons.length) {
      const bcMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false }); bcMat.userData.corDireta = true;
      addInst(new THREE.SphereGeometry(1.1, 6, 6), bcMat, beacons, 'skyline-luzes-aviacao');
    }

    // Península/cais escuro sólido ancorando toda a cidade na baía (y = -18..+0.4)
    const penMin = minDist - 22;
    const penMax = maxDist + 35;
    const midL = (penMin + penMax) * 0.5;
    const penW = penMax - penMin;
    const penSteps = Math.ceil((comprimento + 650) / 80);
    const penMat = new THREE.MeshStandardMaterial({ color: isAurora ? 0x0a1122 : 0x221e33, roughness: 0.9, metalness: 0.08, fog: false });
    const penList = [];
    for (let s = 40; s < comprimento + 620 && penList.length < penSteps; s += 80) {
      const p = point(s, midL, 0), a = point(s + 1, midL, 0);
      const yaw = Math.atan2(a.x - p.x, a.z - p.z);
      tmp.position.set(p.x, -8.8, p.z); tmp.rotation.set(0, yaw, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
      penList.push(tmp.matrix.clone());
    }
    addInst(addSurfAttrs(new THREE.BoxGeometry(penW, 18.4, 94), 7), penMat, penList, 'skyline-peninsula', true);

    // Torres gêmeas esguias listradas vermelho/branco (l = 245, bem à frente da montanha em 560+)
    if (comTorresGemeas) {
      const redMat = new THREE.MeshBasicMaterial({ color: 0xec5548, fog: false, toneMapped: false }); redMat.userData.corDireta = true;
      const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfff0e8, fog: false, toneMapped: false }); whiteMat.userData.corDireta = true;
      for (const tS of [1180, 2680, 4600, 6100]) {
        if (tS > comprimento - 200) continue;
        for (const off of [0, 38]) {
          const tp = point(tS + off, 245 + off * 0.35, 0);
          const tw = new THREE.Group();
          for (let seg = 0; seg < 6; seg++) {
            const m = new THREE.Mesh(new THREE.CylinderGeometry(3.8 - seg * 0.25, 4.2 - seg * 0.25, 22, 8), seg % 2 === 0 ? whiteMat : redMat);
            m.position.y = 5 + seg * 22;
            tw.add(m);
          }
          tw.position.set(tp.x, -6, tp.z);
          scene.add(tw);
        }
      }
    }
  }

  // --- CONSTRUÇÃO ESPECÍFICA DE CADA UM DOS 6 MUNDOS ---
  if (layout === 'coastal') {
    // 1. COSTA APÓS A CHUVA: Casas japonesas 2 andares + muros + hortênsias roxas/azuis agrupadas!
    adicionarCasasVila(155, 0xdfd4c2, 0x34424f, 0xffe49c, false);
    const hGeo = new THREE.IcosahedronGeometry(0.55, 0);
    const hMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const hPalette = [0x6c42c4, 0x3b6ee0, 0x8c56d8, 0x5288ee];
    const hMats = [], hCols = [], tmp = new THREE.Object3D();
    for (let s = 35; s < comprimento - 35; s += 16) {
      if (rand() < 0.22) continue;
      for (let k = 0; k < 3; k++) {
        const l = -(8.2 + rand() * 2.8);
        const p = point(s + rand() * 4.5, l, 0.28);
        tmp.position.set(p.x, p.y + 0.28 + rand() * 0.18, p.z);
        tmp.rotation.set(rand() * 2, rand() * 6, rand() * 2);
        tmp.scale.set(0.75 + rand() * 0.45, 0.65 + rand() * 0.35, 0.75 + rand() * 0.45);
        tmp.updateMatrix();
        hMats.push(tmp.matrix.clone());
        hCols.push(hPalette[Math.floor(rand() * hPalette.length)]);
      }
    }
    if (hMats.length) {
      const hm = new THREE.InstancedMesh(hGeo, hMat, hMats.length);
      hMats.forEach((m, i) => { hm.setMatrixAt(i, m); hm.setColorAt(i, new THREE.Color(hCols[i])); });
      hm.instanceMatrix.needsUpdate = true; if (hm.instanceColor) hm.instanceColor.needsUpdate = true;
      hm.name = 'hortensias-inst'; hm.frustumCulled = false; scene.add(hm);
    }
  } else if (layout === 'sakura-dusk') {
    // 2. CREPÚSCULO SAKURA: Torii + Casas japonesas + Skyline neon + Torre estilo Tóquio + Pétalas!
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
      const g = new THREE.Group(); g.name = `torii-${s}`;
      const pL = new THREE.Mesh(pGeo, toriiRed); pL.position.set(-7.6, 3.8, 0);
      const pR = new THREE.Mesh(pGeo, toriiRed); pR.position.set(7.6, 3.8, 0);
      const b1 = new THREE.Mesh(beamTopGeo, toriiRed); b1.position.set(0, 7.4, 0);
      const bCap = new THREE.Mesh(beamCapGeo, toriiDark); bCap.position.set(0, 7.82, 0);
      const b2 = new THREE.Mesh(beamLowGeo, toriiRed); b2.position.set(0, 5.9, 0);
      const tablet = new THREE.Mesh(tabletGeo, toriiDark); tablet.position.set(0, 6.65, 0);
      g.add(pL, pR, b1, bCap, b2, tablet); g.position.copy(c); g.rotation.y = yaw;
      scene.add(g); landmarks.push({ obj: g, s });
    }
    adicionarCasasVila(190, 0xc8bcc4, 0x262138, 0xffd088, false);
    adicionarSkylineCidade(isMobileCT ? 130 : 210, 165, 295, 28, 128, 'dusk', true);
    weatherType = 'petals';
    const count = isMobileCT ? 110 : 240, arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 38; arr[i * 3 + 1] = rand() * 14; arr[i * 3 + 2] = (rand() - 0.5) * 48;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    weatherParticles = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDotTex('rgba(255,183,213,0.9)'), color: 0xffcce2, size: 0.36, transparent: true, opacity: 0.92, depthWrite: false }));
    weatherParticles.frustumCulled = false; scene.add(weatherParticles);
  } else if (layout === 'aurora-night') {
    // 3. AURORA DA MEIA-NOITE: Cortinas 3D Aurora + Postes duplos acesos + Cidade de luzes no vale!
    const aCanvas = document.createElement('canvas'); aCanvas.width = 256; aCanvas.height = 128;
    const aCtx = aCanvas.getContext('2d');
    for (let x = 0; x < 256; x++) {
      const wave = 0.45 + 0.55 * Math.sin(x * 0.09) * Math.sin(x * 0.037 + 1.2);
      const g = aCtx.createLinearGradient(0, 128, 0, 0);
      g.addColorStop(0.0, 'rgba(30,255,165,0)');
      g.addColorStop(0.25, `rgba(45,255,165,${(0.55 * wave).toFixed(2)})`);
      g.addColorStop(0.62, `rgba(40,210,255,${(0.38 * wave).toFixed(2)})`);
      g.addColorStop(1.0, 'rgba(90,100,255,0)');
      aCtx.fillStyle = g; aCtx.fillRect(x, 0, 1, 128);
    }
    const aTex = new THREE.CanvasTexture(aCanvas);
    aTex.encoding = THREE.sRGBEncoding; aTex.wrapS = THREE.RepeatWrapping;
    auroraGroup = new THREE.Group(); auroraGroup.name = 'aurora-boreal-3d';
    const aMat = new THREE.MeshBasicMaterial({ map: aTex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    aMat.userData.corDireta = true;
    for (let i = 0; i < 3; i++) {
      const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(520, 130, 18, 1), aMat);
      ribbon.position.set(-30 + i * 95, 118 + i * 22, -40 - i * 60);
      ribbon.rotation.y = (i - 1) * 0.28;
      ribbon.rotation.x = 0.22;
      auroraGroup.add(ribbon);
    }
    scene.add(auroraGroup);

    // Postes de rodovia com braço duplo acesos + poça quente no asfalto
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.45, metalness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49e, toneMapped: false }); bulbMat.userData.corDireta = true;
    const poolTex = softDotTex('rgba(255,216,130,0.65)');
    const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); poolMat.userData.corDireta = true;
    const poleList = [], armList = [], bulbList = [], poolList = [], tmp = new THREE.Object3D();
    for (let s = 40; s < comprimento; s += 55) {
      const p = point(s, -7.85, 0), a = point(s + 1, -7.85, 0);
      const yaw = Math.atan2(a.x - p.x, a.z - p.z);
      tmp.position.set(p.x, p.y + 4.4, p.z); tmp.rotation.set(0, yaw, 0); tmp.scale.setScalar(1); tmp.updateMatrix();
      poleList.push(tmp.matrix.clone());
      tmp.position.set(p.x, p.y + 8.65, p.z); tmp.scale.setScalar(1); tmp.updateMatrix();
      armList.push(tmp.matrix.clone());
      const rx = (a.z - p.z), rz = -(a.x - p.x);
      tmp.position.set(p.x + rx * 2.2, p.y + 8.5, p.z + rz * 2.2); tmp.updateMatrix(); bulbList.push(tmp.matrix.clone());
      tmp.position.set(p.x - rx * 1.4, p.y + 8.5, p.z - rz * 1.4); tmp.updateMatrix(); bulbList.push(tmp.matrix.clone());
      const rp = point(s, -3.5, 0.06);
      tmp.position.copy(rp); tmp.rotation.set(-Math.PI / 2, 0, yaw); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
      poolList.push(tmp.matrix.clone());
    }
    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 8.8, 6), poleMat, poleList.length);
    poleList.forEach((m, i) => pm.setMatrixAt(i, m)); pm.instanceMatrix.needsUpdate = true; pm.frustumCulled = false; scene.add(pm);
    const am = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 0.18, 0.18), poleMat, armList.length);
    armList.forEach((m, i) => am.setMatrixAt(i, m)); am.instanceMatrix.needsUpdate = true; am.frustumCulled = false; scene.add(am);
    const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 8, 6), bulbMat, bulbList.length);
    bulbList.forEach((m, i) => bm.setMatrixAt(i, m)); bm.instanceMatrix.needsUpdate = true; bm.frustumCulled = false; scene.add(bm);
    const plm = new THREE.InstancedMesh(new THREE.PlaneGeometry(11.5, 11.5), poolMat, poolList.length);
    poolList.forEach((m, i) => plm.setMatrixAt(i, m)); plm.instanceMatrix.needsUpdate = true; plm.frustumCulled = false; scene.add(plm);

    // Cidade iluminada inteira no vale da baía (bem à frente da montanha em 560+!)
    adicionarSkylineCidade(isMobileCT ? 150 : 240, 165, 305, 22, 102, 'aurora', false);
  } else if (layout === 'alpine-snow') {
    // 4. PRIMEIRA NEVE: Floresta de pinheiros nevados 3 camadas (InstancedMesh) + Vila alpina + Flocos de neve 3D!
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.94 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f3234, roughness: 0.88 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fd, roughness: 0.92 });
    const tList = [], pList = [], sList = [], tmp = new THREE.Object3D();
    for (let s = -40; s < comprimento + 60; s += isMobileCT ? 22 : 14) {
      for (const side of [-1, 1]) {
        if (side > 0 && rand() < 0.65) continue; // mantém vista do lago gelado!
        const rows = side < 0 ? 3 : 1;
        for (let r = 0; r < rows; r++) {
          if (rand() < 0.25) continue;
          const l = side * (side > 0 ? (10.5 + rand() * 8) : (10.2 + r * 9.5 + rand() * 7));
          const pos = point(s + rand() * 9, l, 0);
          const sc = 0.85 + rand() * 0.75;
          tmp.position.set(pos.x, pos.y + 1.8 * sc, pos.z); tmp.rotation.set(0, rand() * 6, 0); tmp.scale.setScalar(sc); tmp.updateMatrix();
          tList.push(tmp.matrix.clone());
          tmp.position.set(pos.x, pos.y + 4.4 * sc, pos.z); tmp.scale.set(sc * 1.1, sc * 0.9, sc * 1.1); tmp.updateMatrix(); pList.push(tmp.matrix.clone());
          tmp.position.set(pos.x, pos.y + 5.2 * sc, pos.z); tmp.scale.set(sc * 0.92, sc * 0.56, sc * 0.92); tmp.updateMatrix(); sList.push(tmp.matrix.clone());
          tmp.position.set(pos.x, pos.y + 7.1 * sc, pos.z); tmp.scale.set(sc * 0.82, sc * 0.82, sc * 0.82); tmp.updateMatrix(); pList.push(tmp.matrix.clone());
          tmp.position.set(pos.x, pos.y + 7.8 * sc, pos.z); tmp.scale.set(sc * 0.66, sc * 0.5, sc * 0.66); tmp.updateMatrix(); sList.push(tmp.matrix.clone());
          tmp.position.set(pos.x, pos.y + 9.4 * sc, pos.z); tmp.scale.set(sc * 0.52, sc * 0.72, sc * 0.52); tmp.updateMatrix(); pList.push(tmp.matrix.clone());
          tmp.position.set(pos.x, pos.y + 10.0 * sc, pos.z); tmp.scale.set(sc * 0.42, sc * 0.46, sc * 0.42); tmp.updateMatrix(); sList.push(tmp.matrix.clone());
        }
      }
    }
    if (tList.length) {
      const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 4.0, 6), trunkMat, tList.length);
      tList.forEach((m, i) => tm.setMatrixAt(i, m)); tm.instanceMatrix.needsUpdate = true; tm.frustumCulled = false; tm.name = 'pinheiros-neve-troncos'; scene.add(tm);
      const pm = new THREE.InstancedMesh(new THREE.ConeGeometry(2.7, 5.2, 7), pineMat, pList.length);
      pList.forEach((m, i) => pm.setMatrixAt(i, m)); pm.instanceMatrix.needsUpdate = true; pm.frustumCulled = false; pm.name = 'pinheiros-neve-copas'; scene.add(pm);
      const sm = new THREE.InstancedMesh(new THREE.ConeGeometry(2.5, 3.6, 7), snowMat, sList.length);
      sList.forEach((m, i) => sm.setMatrixAt(i, m)); sm.instanceMatrix.needsUpdate = true; sm.frustumCulled = false; sm.name = 'pinheiros-neve-topo'; scene.add(sm);
    }
    adicionarCasasVila(210, 0x4b3f36, 0x2c343e, 0xffd27a, true);
    weatherType = 'snow';
    const count = isMobileCT ? 160 : 320, arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 42; arr[i * 3 + 1] = rand() * 18; arr[i * 3 + 2] = (rand() - 0.5) * 48;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    weatherParticles = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDotTex('rgba(255,255,255,0.95)'), color: 0xffffff, size: 0.34, transparent: true, opacity: 0.9, depthWrite: false }));
    weatherParticles.frustumCulled = false; scene.add(weatherParticles);
  } else if (layout === 'storm-cliff') {
    // 5. TEMPESTADE NAS FALÉSIAS: Chuva 3D + Faróis com feixe giratório + Sinalizadores âmbar + Relâmpagos 3D!
    weatherType = 'rain';
    const count = isMobileCT ? 180 : 420, arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 34; arr[i * 3 + 1] = rand() * 18; arr[i * 3 + 2] = (rand() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    weatherParticles = new THREE.Points(geo, new THREE.PointsMaterial({ map: softDotTex('rgba(207,232,255,0.85)', true), color: 0xd9efff, size: 0.3, transparent: true, opacity: 0.78, depthWrite: false }));
    weatherParticles.frustumCulled = false; scene.add(weatherParticles);

    const ambGeo = new THREE.SphereGeometry(0.28, 6, 6);
    const ambMat = new THREE.MeshBasicMaterial({ color: 0xffaa1c, toneMapped: false }); ambMat.userData.corDireta = true;
    for (let s = 80; s < comprimento; s += 130) {
      const b = new THREE.Mesh(ambGeo, ambMat);
      b.position.copy(point(s, -7.45, 1.28));
      scene.add(b); beaconLights.push(b); landmarks.push({ obj: b, s });
    }
    // Faróis listrados com feixe volumétrico giratório!
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd42c24, roughness: 0.5 });
    const beamMatLH = new THREE.MeshBasicMaterial({ color: 0xfff1ba, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    beamMatLH.userData.corDireta = true;
    const beamGeoLH = new THREE.ConeGeometry(16, 120, 12, 1, true);
    beamGeoLH.translate(0, -60, 0); beamGeoLH.rotateZ(Math.PI / 2);
    for (let s = 380; s < comprimento; s += 920) {
      const lh = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 13, 10), whiteMat); base.position.y = 6.5;
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 7.5, 10), redMat); b1.position.y = 16.5;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 7.5, 10), whiteMat); b2.position.y = 24;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false })); lamp.position.y = 29;
      const pivot = new THREE.Group(); pivot.position.y = 29;
      const beam = new THREE.Mesh(beamGeoLH, beamMatLH);
      pivot.add(beam);
      lh.add(base, b1, b2, lamp, pivot);
      const lp = point(s, 58, 0);
      lh.position.set(lp.x, 0, lp.z);
      scene.add(lh); landmarks.push({ obj: lh, s });
      rotatingBeams.push(pivot);
    }
    // Relâmpago 3D no céu distante
    const lPts = [];
    for (let i = 0; i < 8; i++) lPts.push(new THREE.Vector3((i % 2 ? 12 : -12), 210 - i * 26, 0));
    const lGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lPts), 14, 1.5, 4, false);
    const lMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, toneMapped: false }); lMat.userData.corDireta = true;
    lightningMesh = new THREE.Mesh(lGeo, lMat);
    lightningMesh.visible = false;
    scene.add(lightningMesh);
  } else if (layout === 'sky-viaduct') {
    // 6. CIRCUITO CELESTE: Megaestruturas brutalistas fotorrealistas cobertas de hera (coroas + antenas!)
    const skyTex = carregarFachada('assets/facade-sky.jpg', 1, 2);
    const bMat = new THREE.MeshStandardMaterial({ map: skyTex, color: 0xdce4d4, roughness: 0.65, metalness: 0.25, fog: true });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x3b4842, roughness: 0.78, metalness: 0.3, fog: true });
    const bCount = isMobileCT ? 34 : 58;
    const bGeo = addSurfAttrs(new THREE.BoxGeometry(1, 1, 1), 7);
    const bMesh = new THREE.InstancedMesh(bGeo, bMat, bCount);
    const cList = [], spList = [];
    const tmp = new THREE.Object3D();
    for (let i = 0; i < bCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const s = 120 + (i / bCount) * (comprimento + 400);
      const l = side * (58 + rand() * 155);
      const w = 22 + rand() * 28, h = 115 + rand() * 165, d = 22 + rand() * 28;
      const rx = (rand() - 0.5) * 0.14, ry = rand() * Math.PI, rz = side * (0.05 + rand() * 0.14);
      const euler = new THREE.Euler(rx, ry, rz);
      const basePos = point(s, l, -42);
      const center = new THREE.Vector3(basePos.x, h * 0.38 - 32, basePos.z);

      tmp.position.copy(center);
      tmp.rotation.copy(euler);
      tmp.scale.set(w, h, d); tmp.updateMatrix(); bMesh.setMatrixAt(i, tmp.matrix);

      // Coroa escalonada brutalista travada EXATAMENTE no topo rotacionado da torre!
      const ch = h * 0.18;
      const topOff = new THREE.Vector3(0, h * 0.5 + ch * 0.5 - 1.5, 0).applyEuler(euler);
      tmp.position.copy(center).add(topOff);
      tmp.scale.set(w * 0.68, ch + 3.0, d * 0.68); tmp.updateMatrix(); cList.push(tmp.matrix.clone());

      // Pináculo / antena alinhado no eixo exato da torre inclinada
      if (rand() < 0.65) {
        const spH = 34 + rand() * 26;
        const spOff = new THREE.Vector3(0, h * 0.5 + ch + spH * 0.5 - 1.0, 0).applyEuler(euler);
        tmp.position.copy(center).add(spOff);
        tmp.scale.set(1.8, spH, 1.8); tmp.updateMatrix(); spList.push(tmp.matrix.clone());
      }
    }
    bMesh.instanceMatrix.needsUpdate = true; bMesh.frustumCulled = false; bMesh.name = 'arranha-ceus-celeste';
    aplicarLuzCena(bMesh, 7);
    scene.add(bMesh);
    if (cList.length) {
      const cm = new THREE.InstancedMesh(bGeo, crownMat, cList.length);
      cList.forEach((m, i) => cm.setMatrixAt(i, m)); cm.instanceMatrix.needsUpdate = true; cm.frustumCulled = false;
      aplicarLuzCena(cm, 7);
      scene.add(cm);
    }
    if (spList.length) {
      const sm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 1.2, 1, 5), crownMat, spList.length);
      spList.forEach((m, i) => sm.setMatrixAt(i, m)); sm.instanceMatrix.needsUpdate = true; sm.frustumCulled = false; scene.add(sm);
    }

    // Arcos de ruínas futuristas cruzando alto acima da pista
    const archMat = new THREE.MeshStandardMaterial({ color: 0x626e62, roughness: 0.85, metalness: 0.15 });
    const pGeo = new THREE.BoxGeometry(2.6, 22, 2.6), topGeo = new THREE.BoxGeometry(30, 3.0, 3.2);
    for (let s = 340; s < comprimento - 150; s += 580) {
      const c = point(s, 0, 0), a = point(s + 1, 0, 0);
      const yaw = Math.atan2(a.x - c.x, a.z - c.z);
      const g = new THREE.Group(); g.name = `arco-celeste-${s}`;
      const pL = new THREE.Mesh(pGeo, archMat); pL.position.set(-13.5, 11, 0);
      const pR = new THREE.Mesh(pGeo, archMat); pR.position.set(13.5, 11, 0);
      const top = new THREE.Mesh(topGeo, archMat); top.position.set(0, 21, 0);
      g.add(pL, pR, top); g.position.copy(c); g.rotation.y = yaw;
      scene.add(g); landmarks.push({ obj: g, s });
    }

    // Torre Espiral Central acompanhando o horizonte com feixe vertical de energia ciano!
    spireGroup = new THREE.Group(); spireGroup.name = 'torre-energia-ciano';
    const spMat = new THREE.MeshStandardMaterial({ color: 0x7a908c, roughness: 0.45, metalness: 0.55 });
    const beamMatC = new THREE.MeshBasicMaterial({ color: 0x26f2ff, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    beamMatC.userData.corDireta = true;
    const spBody = new THREE.Mesh(new THREE.ConeGeometry(28, 220, 6), spMat); spBody.position.y = 65;
    const spBeam = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 8.5, 520, 8, 1, true), beamMatC); spBeam.position.y = 220;
    spireGroup.add(spBody, spBeam);
    scene.add(spireGroup);

    // Rampas de Salto neon ciano na pista (com física vertical real de voo!)
    const rCanvas = document.createElement('canvas'); rCanvas.width = 128; rCanvas.height = 256;
    const rCtx = rCanvas.getContext('2d');
    rCtx.fillStyle = '#18242e'; rCtx.fillRect(0, 0, 128, 256);
    rCtx.strokeStyle = '#26f2ff'; rCtx.lineWidth = 10;
    for (let y = 220; y > 20; y -= 44) {
      rCtx.beginPath(); rCtx.moveTo(16, y); rCtx.lineTo(64, y - 26); rCtx.lineTo(112, y); rCtx.stroke();
    }
    const rTex = new THREE.CanvasTexture(rCanvas); rTex.encoding = THREE.sRGBEncoding;
    const rMat = new THREE.MeshBasicMaterial({ map: rTex, toneMapped: false }); rMat.userData.corDireta = true;
    const rGeo = new THREE.BoxGeometry(5.6, 0.35, 9.5);
    for (let s = 260; s < comprimento - 240; s += 380) {
      const side = (Math.floor(s / 380) % 2 === 0) ? 2.4 : -2.4;
      const p = point(s, side, alturaAsfalto(s, side) + 0.55);
      const a = point(s + 1, side, alturaAsfalto(s + 1, side) + 0.55);
      const yaw = Math.atan2(a.x - p.x, a.z - p.z);
      const m = new THREE.Mesh(rGeo, rMat);
      m.position.copy(p); m.rotation.order = 'YXZ'; m.rotation.set(-0.16, yaw, 0);
      m.name = `rampa-salto-${s}`;
      scene.add(m);
      ramps.push({ mesh: m, s, side });
      landmarks.push({ obj: m, s });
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
    // Atualiza clima (chuva / neve / pétalas)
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
        } else if (weatherType === 'snow') {
          y -= 2.4 * dt;
          x += Math.sin(t * 1.6 + i) * 1.2 * dt;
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

    // Animação da Aurora Boreal 3D (acompanhando o carro no horizonte)
    if (auroraGroup) {
      const hz = point(state.s + 380, 0, 0);
      auroraGroup.position.set(hz.x, 0, hz.z);
      auroraGroup.children.forEach((rb, i) => {
        rb.position.y = 118 + i * 22 + Math.sin(t * 0.45 + i) * 10;
      });
    }
    // Torre central com feixe de energia ciano no Circuito Celeste
    if (spireGroup) {
      const hz = point(state.s + 380, 0, 0);
      spireGroup.position.set(hz.x, -40, hz.z);
    }
    // Faróis giratórios na tempestade
    for (const piv of rotatingBeams) piv.rotation.y = t * 1.1;
    // Relâmpagos dinâmicos na tempestade
    if (lightningMesh && !state.menu) {
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightningTimer = 4.5 + rand() * 5.0;
        lightningActive = 0.18;
        const lp = point(state.s + 310, (rand() - 0.5) * 160, 0);
        lightningMesh.position.set(lp.x, 0, lp.z);
        lightningMesh.visible = true;
        if (onLightning) onLightning();
      } else if (lightningActive > 0) {
        lightningActive -= dt;
        if (lightningActive <= 0) lightningMesh.visible = false;
      }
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
        tc.passedSound = false;
      }
      if (!tc.passedSound && Math.abs(state.s - tc.s) < 9 && state.speed > 6) {
        tc.passedSound = true;
        if (audio && audio.playCarPass) audio.playCarPass(tc.side < state.side ? -0.78 : 0.78, false, state.speed + tc.speed);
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
    ramps,
    setTrafficEnabled,
    isTrafficEnabled: () => trafficEnabled,
    reset,
    update
  };
}
