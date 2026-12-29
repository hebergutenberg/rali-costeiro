/* Cenários únicos por bioma (Torii/Sakura, palmeiras, porto/faróis, tempestade/chuva, serra) + tráfego contrário + barricadas. */
function criarCenarioETrafego(THREE, scene, point, alturaAsfalto, comprimento, seed, pistaId, audio) {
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
  let weatherParticles = null;
  let weatherType = null;
  let beaconLights = [];

  if (pistaId === 'rota-panoramica') {
    // Portais Torii japoneses vermelhos + pétalas Sakura flutuando!
    const toriiRed = new THREE.MeshStandardMaterial({ color: 0xc9221a, roughness: 0.48, metalness: 0.08 });
    const toriiDark = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.55, metalness: 0.2 });
    const pGeo = new THREE.CylinderGeometry(0.36, 0.44, 7.6, 10);
    const beamTopGeo = new THREE.BoxGeometry(19.2, 0.62, 0.85);
    const beamCapGeo = new THREE.BoxGeometry(20.6, 0.34, 1.05);
    const beamLowGeo = new THREE.BoxGeometry(16.8, 0.44, 0.56);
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
      const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.25), toriiDark);
      tablet.position.set(0, 6.65, 0);
      g.add(pL, pR, b1, bCap, b2, tablet);
      g.position.copy(c);
      g.rotation.y = yaw;
      scene.add(g);
    }
    // Pétalas Sakura
    weatherType = 'petals';
    const count = 240, arr = new Float32Array(count * 3);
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
    // Palmeiras tropicais + guarda-sóis coloridos na faixa de areia
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5d3c, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x35a843, roughness: 0.65, side: THREE.DoubleSide });
    const frondGeo = new THREE.ConeGeometry(0.42, 3.6, 4);
    frondGeo.scale(1, 1, 0.22);
    frondGeo.rotateX(Math.PI * 0.42);
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.26, 8.2, 6);
    for (let s = 45; s < comprimento - 40; s += 34) {
      for (const side of [-1, 1]) {
        if (rand() < 0.32) continue;
        const l = side * (side > 0 ? (10.2 + rand() * 3.8) : (9.2 + rand() * 6.0));
        const pos = point(s + rand() * 8, l, -0.2);
        const palm = new THREE.Group();
        const t = new THREE.Mesh(trunkGeo, trunkMat);
        t.position.y = 4.0;
        t.rotation.z = side * (0.08 + rand() * 0.14);
        palm.add(t);
        const top = new THREE.Group();
        top.position.set(-side * 0.6, 7.8, 0);
        for (let k = 0; k < 7; k++) {
          const f = new THREE.Mesh(frondGeo, leafMat);
          f.rotation.y = (k / 7) * Math.PI * 2 + rand() * 0.2;
          f.position.set(Math.sin(f.rotation.y) * 1.3, 0.1, Math.cos(f.rotation.y) * 1.3);
          top.add(f);
        }
        palm.add(top);
        const sc = 0.8 + rand() * 0.45;
        palm.scale.setScalar(sc);
        palm.position.copy(pos);
        scene.add(palm);
      }
      // Guarda-sóis coloridos na areia (direita)
      if (s % 68 === 45) {
        const uPos = point(s, 18 + rand() * 8, -0.4);
        const umb = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), new THREE.MeshStandardMaterial({ color: 0xeaeaea }));
        pole.position.y = 1.4;
        const top = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.65, 8), new THREE.MeshStandardMaterial({ color: [0xff4b4b, 0xffce22, 0x22b8ff, 0x28d17c][Math.floor(rand() * 4)], roughness: 0.7 }));
        top.position.y = 2.75;
        umb.add(pole, top);
        umb.position.copy(uPos);
        scene.add(umb);
      }
    }
  } else if (pistaId === 'porto-azul') {
    // Contêineres coloridos + faróis costeiros + veleiros na baía
    const cColors = [0xd6362c, 0x2165a8, 0xeeaa1c, 0x1d947b];
    const boxGeo = new THREE.BoxGeometry(2.6, 2.6, 6.4);
    for (let s = 120; s < comprimento - 120; s += 210) {
      const pos = point(s, -11.5, 1.3);
      const ahead = point(s + 1, -11.5, 1.3);
      const yaw = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
      const c1 = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: cColors[Math.floor(rand() * 4)], roughness: 0.65, metalness: 0.25 }));
      c1.position.copy(pos); c1.rotation.y = yaw;
      scene.add(c1);
      if (rand() > 0.35) {
        const c2 = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: cColors[Math.floor(rand() * 4)], roughness: 0.65, metalness: 0.25 }));
        c2.position.set(pos.x, pos.y + 2.62, pos.z); c2.rotation.y = yaw;
        scene.add(c2);
      }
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
    }
    const sailGeo = new THREE.ConeGeometry(2.4, 7.5, 3);
    for (let s = 180; s < comprimento; s += 280) {
      const bPos = point(s, 72 + rand() * 85, 0);
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 6.2), whiteMat); hull.position.y = 0.5;
      const sail = new THREE.Mesh(sailGeo, whiteMat); sail.position.y = 4.6;
      boat.add(hull, sail);
      boat.position.set(bPos.x, 0, bPos.z);
      boat.rotation.y = rand() * Math.PI * 2;
      scene.add(boat);
    }
  } else if (pistaId === 'falésias-do-norte') {
    // Chuva 3D intensa acompanhando o carro + luzes âmbar de alerta nos penhascos
    weatherType = 'rain';
    const count = 420, arr = new Float32Array(count * 3);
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
    for (let s = 100; s < comprimento; s += 160) {
      const b = new THREE.Mesh(ambGeo, new THREE.MeshBasicMaterial({ color: 0xffaa1c }));
      const bp = point(s, 7.85, 1.4);
      b.position.copy(bp);
      scene.add(b);
      beaconLights.push(b);
    }
  } else if (pistaId === 'serra-do-mar') {
    // Muros de pedra de serra na encosta esquerda + mirantes de madeira
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.94 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.9 });
    const wGeo = new THREE.BoxGeometry(1.1, 1.4, 24);
    for (let s = 80; s < comprimento - 80; s += 90) {
      const wp = point(s, -8.35, 0.7);
      const wa = point(s + 1, -8.35, 0.7);
      const w = new THREE.Mesh(wGeo, wallMat);
      w.position.copy(wp);
      w.rotation.y = Math.atan2(wa.x - wp.x, wa.z - wp.z);
      scene.add(w);
    }
    for (let s = 480; s < comprimento - 200; s += 820) {
      const tp = point(s, 10.6, 0);
      const tower = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.8, 3.2), woodMat); base.position.y = 2.4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.8, 4), new THREE.MeshStandardMaterial({ color: 0x913b26, roughness: 0.85 }));
      roof.position.y = 5.6; roof.rotation.y = Math.PI / 4;
      tower.add(base, roof);
      tower.position.set(tp.x, tp.y, tp.z);
      scene.add(tower);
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

  // --- 3. TRÁFEGO NO SENTIDO CONTRÁRIO (estilo Sora Drift) ---
  const trafficColors = [0xf2f4f5, 0x265d9c, 0x3b8c57, 0xe8a825, 0x5c6470, 0xb8382c, 0x3293a8, 0xd8d0be];
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x162432, roughness: 0.12, metalness: 0.6 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff6d2 });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xff2b1e });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181b1f, roughness: 0.9 });

  function makeTrafficCar(i) {
    const isVan = i % 3 === 0;
    const g = new THREE.Group();
    g.name = `trafego-${i}`;
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: trafficColors[i % trafficColors.length], roughness: 0.35, metalness: 0.2, clearcoat: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, isVan ? 1.25 : 0.72, isVan ? 4.8 : 4.2), bodyMat);
    body.position.y = isVan ? 0.95 : 0.66;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(isVan ? 1.98 : 1.78, isVan ? 0.72 : 0.56, isVan ? 3.8 : 2.1), isVan ? bodyMat : glassMat);
    cabin.position.set(0, isVan ? 1.72 : 1.24, isVan ? -0.15 : -0.1);
    if (isVan) {
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.52, 0.08), glassMat);
      ws.position.set(0, 1.68, 1.76);
      const rw = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.44, 0.08), glassMat);
      rw.position.set(0, 1.68, -2.06);
      const swL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 2.7), glassMat);
      swL.position.set(-1.0, 1.68, 0.0);
      const swR = swL.clone(); swR.position.x = 1.0;
      g.add(ws, rw, swL, swR);
    }
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.08), headlightMat); hlL.position.set(-0.66, 0.72, 2.12);
    const hlR = hlL.clone(); hlR.position.x = 0.66;
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), taillightMat); tlL.position.set(-0.66, 0.72, -2.12);
    const tlR = tlL.clone(); tlR.position.x = 0.66;
    g.add(body, cabin, hlL, hlR, tlL, tlR);
    for (const wx of [-0.98, 0.98]) for (const wz of [-1.35, 1.35]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 8), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.36, wz);
      g.add(w);
    }
    scene.add(g);
    return {
      group: g,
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

    // Luzes piscantes dos faróis / alertas
    const blink = Math.sin(t * 7) > 0;
    for (const bl of beaconLights) bl.visible = blink;
    for (const b of barricades) {
      b.lamp.visible = trafficEnabled && !state.menu && !b.hit && blink;
    }

    const showHazards = trafficEnabled && !state.menu && !state.online;
    for (const tc of traffic) tc.group.visible = showHazards;
    for (const b of barricades) b.group.visible = showHazards;
    if (!showHazards || state.finished || state.waiting || state.countdown > 0) return;

    // Barricadas: colisão real
    for (const b of barricades) {
      if (b.hit) continue;
      if (Math.abs(state.s - b.s) < 2.5 && Math.abs(state.side - b.side) < 2.0) {
        b.hit = true;
        b.group.rotation.x = 1.25;
        b.group.rotation.z = 0.25;
        if (onHazardHit) onHazardHit('barricade', 0.85, b.group.position);
      }
    }

    // Tráfego no sentido contrário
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
      tc.group.position.copy(p);
      tc.group.rotation.y = Math.atan2(back.x - p.x, back.z - p.z);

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
