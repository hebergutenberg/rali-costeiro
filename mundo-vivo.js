/* Mundo vivo e efeitos ultra realistas: gaivotas, aviões costeiros, chamas de escapamento, luzes de freio, faíscas e capô esportivo. */
function criarMundoVivo(THREE, scene, point, audio) {
  // --- 1. BANDOS DE PÁSSAROS (GAIVOTAS) ---
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xf7fbff, side: THREE.DoubleSide });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, -0.18,  0.72, 0.08, -0.05,  0.42, 0, 0.22,
    0, 0, -0.18,  0.42, 0, 0.22,      0, 0, 0.16
  ], 3));
  const bodyGeo = new THREE.ConeGeometry(0.08, 0.56, 4);
  bodyGeo.rotateX(Math.PI / 2);

  const flocks = [];
  for (let f = 0; f < 3; f++) {
    const birds = [];
    const baseS = 60 + f * 95;
    const baseSide = f === 0 ? 12 : (f === 1 ? -14 : 28);
    const baseAlt = 14 + f * 5.5;
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      g.name = `gaivota-${f}-${i}`;
      const body = new THREE.Mesh(bodyGeo, birdMat);
      const wl = new THREE.Mesh(wingGeo, birdMat);
      const wr = new THREE.Mesh(wingGeo, birdMat);
      wl.scale.x = -1;
      g.add(body, wl, wr);
      const scale = 1.05 + (i % 3) * 0.22;
      g.scale.setScalar(scale);
      scene.add(g);
      birds.push({
        group: g, wl, wr,
        ox: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2.2,
        oz: -Math.ceil(i / 2) * 1.9,
        oy: (i % 3 - 1) * 0.85,
        phase: f * 2.1 + i * 0.9
      });
    }
    flocks.push({ s: baseS, side: baseSide, alt: baseAlt, speed: 12 + f * 2.5, driftDir: f % 2 ? 1 : -1, birds });
  }

  // --- 2. AVIÕES COSTEIROS ---
  const planeBodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.35, metalness: 0.25 });
  const planeTrimMat = new THREE.MeshStandardMaterial({ color: 0xe94635, roughness: 0.38, metalness: 0.15 });
  const propMat = new THREE.MeshBasicMaterial({ color: 0x1c2530, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });

  function makePlane(idx) {
    const root = new THREE.Group();
    root.name = `aviao-costeiro-${idx}`;
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 5.2, 8), planeBodyMat);
    fuse.rotation.x = Math.PI / 2;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.16, 4.2), planeTrimMat);
    stripe.position.set(0, 0.05, 0.2);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 1.25), planeBodyMat);
    wing.position.set(0, 0.22, -0.35);
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 1.3), planeTrimMat);
    tipL.position.set(-4.3, 0.22, -0.35);
    const tipR = tipL.clone(); tipR.position.x = 4.3;
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.75), planeBodyMat);
    tailH.position.set(0, 0.12, 2.2);
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 1.0), planeTrimMat);
    tailV.position.set(0, 0.68, 2.15);
    const prop = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.18), propMat);
    prop.position.set(0, 0, -2.72);
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 18), trailMat);
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0, 11.5);
    root.add(fuse, stripe, wing, tipL, tipR, tailH, tailV, prop, trail);
    root.scale.setScalar(1.35);
    scene.add(root);
    return {
      root, prop,
      s: idx === 0 ? 180 : 480,
      side: idx === 0 ? 48 : -22,
      alt: idx === 0 ? 28 : 42,
      speed: idx === 0 ? 34 : -26,
      flybyPlayed: false
    };
  }
  const planes = [makePlane(0), makePlane(1)];

  // --- 3. FAÍSCAS METÁLICAS DE COLISÃO NO GUARDA-CORPO ---
  const MAX_SPARKS = 80;
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkVel = new Float32Array(MAX_SPARKS * 3);
  const sparkLife = new Float32Array(MAX_SPARKS);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0xffbe42, size: 0.28, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const sparksMesh = new THREE.Points(sparkGeo, sparkMat);
  sparksMesh.frustumCulled = false;
  sparksMesh.renderOrder = 25;
  scene.add(sparksMesh);
  let sparkCursor = 0;

  function dispararFaiscas(worldPos, count = 16) {
    for (let i = 0; i < count; i++) {
      const idx = sparkCursor % MAX_SPARKS;
      sparkCursor++;
      sparkPos[idx * 3] = worldPos.x + (Math.random() - 0.5) * 0.4;
      sparkPos[idx * 3 + 1] = worldPos.y + 0.35 + Math.random() * 0.3;
      sparkPos[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.6;
      sparkVel[idx * 3] = -2.5 - Math.random() * 5.0;
      sparkVel[idx * 3 + 1] = 2.0 + Math.random() * 5.2;
      sparkVel[idx * 3 + 2] = (Math.random() - 0.5) * 8.0;
      sparkLife[idx] = 0.28 + Math.random() * 0.28;
    }
  }

  // --- 4. EFEITOS NOS CARROS (CHAMAS DE ESCAPAMENTO + LUZES DE FREIO) ---
  function anexarEfeitosCarro(carro) {
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x3ec8ff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const flameGeo = new THREE.ConeGeometry(0.11, 0.72, 6);
    flameGeo.rotateX(Math.PI / 2);
    const flL = new THREE.Mesh(flameGeo, flameMat);
    const flR = new THREE.Mesh(flameGeo, flameMat);
    flL.position.set(-0.46, 0.36, 2.38);
    flR.position.set(0.46, 0.36, 2.38);
    flL.visible = false; flR.visible = false;

    const brakeMat = new THREE.MeshBasicMaterial({
      color: 0xff261b, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const brakeGeo = new THREE.SphereGeometry(0.22, 8, 6);
    const brL = new THREE.Mesh(brakeGeo, brakeMat);
    const brR = new THREE.Mesh(brakeGeo, brakeMat);
    brL.position.set(-0.66, 0.74, 2.15);
    brR.position.set(0.66, 0.74, 2.15);
    brL.visible = false; brR.visible = false;

    carro.add(flL, flR, brL, brR);
    carro.userData.fx = { flL, flR, flameMat, brL, brR, popTimer: 0 };
  }

  function atualizarEfeitosCarro(carro, nitroOn, braking, dt) {
    const fx = carro?.userData?.fx;
    if (!fx) return;
    if (fx.popTimer > 0) fx.popTimer = Math.max(0, fx.popTimer - dt);
    const showFlame = nitroOn || fx.popTimer > 0;
    fx.flL.visible = showFlame;
    fx.flR.visible = showFlame;
    if (showFlame) {
      const s = 0.75 + Math.random() * 0.85;
      fx.flL.scale.set(1, 1, s);
      fx.flR.scale.set(1, 1, s);
      fx.flameMat.color.setHex(nitroOn ? 0x3ec8ff : 0xff8b24);
    }
    fx.brL.visible = !!braking;
    fx.brR.visible = !!braking;
  }

  function dispararBackfire(carro) {
    if (carro?.userData?.fx) carro.userData.fx.popTimer = 0.14;
  }

  // --- 5. ATUALIZAÇÃO DE PÁSSAROS, AVIÕES E FAÍSCAS ---
  function update(t, dt, playerS, cameraPos) {
    // Gaivotas
    for (const flock of flocks) {
      flock.s += flock.speed * dt;
      if (flock.s < playerS - 45 || flock.s > playerS + 290) {
        flock.s = playerS + 185 + Math.random() * 90;
      }
      const centerSide = flock.side + Math.sin(t * 0.35 + flock.alt) * 14 * flock.driftDir;
      const basePt = point(flock.s, centerSide, flock.alt + Math.sin(t * 0.6) * 2.0);
      for (const b of flock.birds) {
        b.group.position.set(basePt.x + b.ox, basePt.y + b.oy, basePt.z + b.oz);
        const flap = Math.sin(t * 8.5 + b.phase) * 0.58;
        b.wl.rotation.z = flap;
        b.wr.rotation.z = -flap;
        b.group.rotation.y = Math.sin(t * 0.35) * 0.18;
      }
    }

    // Aviões
    for (const pl of planes) {
      pl.s += pl.speed * dt;
      pl.prop.rotation.z += dt * 42;
      if (pl.speed > 0 && pl.s > playerS + 340) {
        pl.s = playerS - 90;
        pl.side = 22 + Math.random() * 44;
        pl.flybyPlayed = false;
      } else if (pl.speed < 0 && pl.s < playerS - 90) {
        pl.s = playerS + 300 + Math.random() * 120;
        pl.side = -18 + Math.random() * 58;
        pl.flybyPlayed = false;
      }
      const sideAnim = pl.side + Math.sin(t * 0.25 + pl.alt) * 12;
      const pos = point(pl.s, sideAnim, pl.alt);
      const ahead = point(pl.s + (pl.speed > 0 ? 6 : -6), sideAnim + Math.cos(t * 0.25 + pl.alt) * 1.4, pl.alt);
      pl.root.position.copy(pos);
      pl.root.lookAt(ahead);
      pl.root.rotateZ(Math.sin(t * 0.25 + pl.alt) * 0.16);

      if (audio && !pl.flybyPlayed && Math.abs(pl.s - playerS) < 42) {
        pl.flybyPlayed = true;
        audio.playFlyby(sideAnim > 0 ? 0.65 : -0.65);
      }
    }

    // Faíscas
    let dirty = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (sparkLife[i] <= 0) continue;
      sparkLife[i] -= dt;
      dirty = true;
      if (sparkLife[i] <= 0) {
        sparkPos[i * 3 + 1] = -999;
        continue;
      }
      sparkVel[i * 3 + 1] -= 15.0 * dt;
      sparkPos[i * 3] += sparkVel[i * 3] * dt;
      sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt;
      sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
    }
    if (dirty) sparkGeo.attributes.position.needsUpdate = true;
  }

  return {
    flocks,
    planes,
    anexarEfeitosCarro,
    atualizarEfeitosCarro,
    dispararBackfire,
    dispararFaiscas,
    update
  };
}
