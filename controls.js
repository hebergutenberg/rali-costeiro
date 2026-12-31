/* Controles completos (teclado, gamepad, touch) e física arcade-sim de rali. */
function criarControlesRali(canvas, options = {}) {
  const params = new URLSearchParams(location.search);
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || params.get('touch') === '1';
  const forceAuto = params.get('close') === '1' || params.get('auto') === '1';
  const savedAuto = localStorage.getItem('rali-auto-throttle');

  const input = {
    left: false,
    right: false,
    throttle: false,
    brake: false,
    handbrake: false,
    boost: false
  };
  const touchInput = {
    left: false,
    right: false,
    brake: false,
    handbrake: false,
    boost: false
  };

  let autoThrottle = forceAuto ? true : (savedAuto === null ? isTouch : savedAuto === '1');
  let active = true;
  let lastCamBtn = false;
  let lastPauseBtn = false;
  let gamepadConnected = false;

  const callbacks = {
    onCamera: options.onCamera || (() => {}),
    onPause: options.onPause || (() => {}),
    onResetPos: options.onResetPos || (() => {}),
    onMute: options.onMute || (() => {}),
    onCollision: options.onCollision || (() => {}),
    onGesture: options.onGesture || (() => {})
  };

  function setAutoThrottle(val) {
    autoThrottle = !!val;
    try { localStorage.setItem('rali-auto-throttle', autoThrottle ? '1' : '0'); } catch {}
    document.body.classList.toggle('auto-throttle', autoThrottle);
  }
  document.body.classList.toggle('auto-throttle', autoThrottle);

  function setActive(val) {
    active = !!val;
    if (!active) clearKeys();
  }

  function clearKeys() {
    input.left = false;
    input.right = false;
    input.throttle = false;
    input.brake = false;
    input.handbrake = false;
    input.boost = false;
    touchInput.left = false;
    touchInput.right = false;
    touchInput.brake = false;
    touchInput.handbrake = false;
    touchInput.boost = false;
  }

  function handleKey(e, down) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (down) callbacks.onGesture();
    const k = e.key;
    const kl = k.toLowerCase();

    if (down && !e.repeat) {
      if (kl === 'p' || k === 'Escape') {
        callbacks.onPause();
        return;
      }
      if (kl === 'm') {
        callbacks.onMute();
        return;
      }
      if (!active) return;
      if (kl === 'c') {
        callbacks.onCamera();
        return;
      }
      if (kl === 'r') {
        callbacks.onResetPos();
        return;
      }
    }

    if (!active && down) return;
    if (k === 'ArrowLeft' || kl === 'a') { input.left = down; e.preventDefault(); }
    else if (k === 'ArrowRight' || kl === 'd') { input.right = down; e.preventDefault(); }
    else if (k === 'ArrowUp' || kl === 'w') { input.throttle = down; e.preventDefault(); }
    else if (k === 'ArrowDown' || kl === 's') { input.brake = down; e.preventDefault(); }
    else if (k === ' ') { input.handbrake = down; e.preventDefault(); }
    else if (k === 'Shift') { input.boost = down; }
  }

  addEventListener('keydown', e => handleKey(e, true));
  addEventListener('keyup', e => handleKey(e, false));
  addEventListener('blur', clearKeys);
  addEventListener('gamepadconnected', () => { gamepadConnected = true; });
  addEventListener('gamepaddisconnected', () => { gamepadConnected = false; });

  // Suporte legacy de pointer no canvas para quem clica/segura nas laterais
  let pointerId = null;
  canvas.addEventListener('pointerdown', e => {
    callbacks.onGesture();
    if (!active || e.pointerType === 'touch') return;
    pointerId = e.pointerId;
    try { canvas.setPointerCapture(pointerId); } catch {}
    input.left = e.clientX < innerWidth / 2;
    input.right = !input.left;
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === pointerId && active) {
      input.left = e.clientX < innerWidth / 2;
      input.right = !input.left;
    }
  });
  function releasePointer(e) {
    if (e.pointerId === pointerId) {
      pointerId = null;
      input.left = false;
      input.right = false;
    }
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  // Botões touch dedicados (mobile / ?touch=1)
  function bindTouchButtons() {
    const map = [
      ['#tc-left', 'left'],
      ['#tc-right', 'right'],
      ['#tc-brake', 'brake'],
      ['#tc-drift', 'handbrake'],
      ['#tc-nitro', 'boost']
    ];
    for (const [sel, prop] of map) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const on = ev => {
        ev.preventDefault();
        callbacks.onGesture();
        touchInput[prop] = true;
        el.classList.add('active');
      };
      const off = ev => {
        if (ev) ev.preventDefault();
        touchInput[prop] = false;
        el.classList.remove('active');
      };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
    }
    if (isTouch) document.body.classList.add('touch-device');
  }
  bindTouchButtons();

  function pollGamepad() {
    const gpOut = { steer: 0, throttle: 0, brake: 0, handbrake: false, boost: false, has: false };
    if (!navigator.getGamepads) return gpOut;
    let pads;
    try { pads = navigator.getGamepads(); } catch { return gpOut; }
    const gp = pads && [...pads].find(p => p && p.connected);
    if (!gp) return gpOut;
    gamepadConnected = true;
    gpOut.has = true;
    const rawX = gp.axes[0] || 0;
    gpOut.steer = Math.abs(rawX) > 0.12 ? (Math.abs(rawX) - 0.12) / 0.88 * Math.sign(rawX) : 0;
    gpOut.throttle = gp.buttons[7]?.value || (gp.buttons[7]?.pressed ? 1 : 0);
    gpOut.brake = gp.buttons[6]?.value || (gp.buttons[6]?.pressed ? 1 : 0);
    gpOut.handbrake = !!(gp.buttons[0]?.pressed || gp.buttons[1]?.pressed);
    gpOut.boost = !!(gp.buttons[2]?.pressed || gp.buttons[5]?.pressed);
    const camNow = !!gp.buttons[3]?.pressed;
    const pauseNow = !!gp.buttons[9]?.pressed;
    if (camNow && !lastCamBtn) callbacks.onCamera();
    if (pauseNow && !lastPauseBtn) callbacks.onPause();
    lastCamBtn = camNow;
    lastPauseBtn = pauseNow;
    return gpOut;
  }

  function readInput() {
    const gp = pollGamepad();
    const keySteer = ((input.right || touchInput.right) ? 1 : 0) - ((input.left || touchInput.left) ? 1 : 0);
    const steerTarget = gp.has && Math.abs(gp.steer) > Math.abs(keySteer) ? gp.steer : keySteer;
    const manualThrottle = (input.throttle ? 1 : 0) || gp.throttle;
    const brake = Math.max((input.brake || touchInput.brake) ? 1 : 0, gp.brake);
    const handbrake = input.handbrake || touchInput.handbrake || gp.handbrake;
    const boost = input.boost || touchInput.boost || gp.boost;
    const throttle = autoThrottle ? (brake > 0.15 ? 0 : 1) : manualThrottle;
    return { steerTarget, throttle, brake, handbrake, boost, autoThrottle };
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function step(state, dt, trackInfo) {
    if (typeof state.steer !== 'number') state.steer = 0;
    if (typeof state.vSide !== 'number') state.vSide = 0;
    if (typeof state.driftAngle !== 'number') state.driftAngle = 0;
    if (typeof state.nitro !== 'number') state.nitro = 40;
    if (typeof state.roll !== 'number') state.roll = 0;
    if (typeof state.pitchOffset !== 'number') state.pitchOffset = 0;
    if (typeof state.gear !== 'number') state.gear = 1;
    if (typeof state.rpm !== 'number') state.rpm = 0;
    if (typeof state.driftTime !== 'number') state.driftTime = 0;
    if (typeof state.throttle !== 'number') state.throttle = 0;

    const inp = readInput();
    const isCoastal = !!trackInfo.coastal;
    const L = trackInfo.length;
    const half = trackInfo.half || 7;
    // Limites reais alinhados com o muro/barreira visível (nunca atravessa a mureta!)
    const minSide = trackInfo.walledLeft ? -6.25 : (isCoastal ? -7.55 : -14.0);
    const maxSide = isCoastal ? 6.25 : 14.0;

    // Aderência por superfície (pista nevada é mais escorregadia e divertida no drift!)
    const isIcy = !!trackInfo.icy;
    const offRoad = Math.abs(state.side) > half - 0.85;
    const inPuddle = isCoastal && !offRoad && !isIcy && (Math.sin(state.s * 0.08 + state.side * 0.35) > 0.35);
    const grip = offRoad ? 0.58 : (isIcy ? 0.78 : (inPuddle ? 0.86 : 1.0));
    state.inPuddle = inPuddle;
    state.offRoad = offRoad;
    state.throttle = inp.throttle;

    // Aceleração, freio, nitro e marchas virtuais
    const nitroActive = inp.boost && state.nitro > 1 && inp.throttle > 0.1 && state.speed > 4;
    state.nitroActive = nitroActive;
    if (nitroActive) state.nitro = Math.max(0, state.nitro - dt * 26);

    const draftBonus = trackInfo.drafting ? 5.0 : 0;
    const maxSpeed = (nitroActive ? 71.0 : (offRoad ? 30.0 : 56.0)) + draftBonus;
    state.braking = inp.brake > 0.1 || inp.handbrake;
    let accel = 0;
    if (inp.throttle > 0.05) {
      const ratio = clamp(state.speed / maxSpeed, 0, 1);
      const baseAccel = nitroActive ? 35.0 : (25.5 * (1 - ratio * 0.56) + 5.0 + (trackInfo.drafting ? 3.5 : 0));
      accel = baseAccel * inp.throttle;
    } else if (inp.brake > 0.05) {
      accel = state.speed > 0.5 ? -44.0 * inp.brake : 0;
    } else {
      // Freio motor / arrasto natural
      accel = -Math.min(state.speed, 4.8 + state.speed * 0.13);
    }
    if (offRoad && state.speed > maxSpeed) accel -= 14.0;

    // Drift de rali: Espaço (freio de mão) OU toque de freio virando em alta velocidade!
    const wasDrifting = !!state.drifting;
    const driftTrigger = inp.handbrake || (inp.brake > 0.25 && state.speed > 24 && Math.abs(state.steer) > 0.35);
    const drifting = driftTrigger && state.speed > 13 && Math.abs(state.steer) > 0.08;
    state.drifting = drifting;
    if (drifting && inp.handbrake && state.speed > 2) accel -= 2.8; // perda mínima para manter embalo na curva!

    const prevSpeed = state.speed;
    state.speed = clamp(state.speed + accel * dt, 0, (nitroActive ? 72.0 : 58.0) + draftBonus);
    if (!nitroActive && state.speed > maxSpeed) {
      state.speed += (maxSpeed - state.speed) * Math.min(1, dt * 3.5);
    }

    // Marcha à ré suave caso parado encostado em barricada
    if (state.speed <= 0.3 && inp.brake > 0.1 && inp.throttle < 0.05) {
      state.s = Math.max(0, state.s - 6.0 * dt);
    }

    // Direção progressiva não-linear (micro-ajustes firmes na reta, curva decisiva no ápice!)
    const speedFactor = clamp(state.speed / 52, 0, 1);
    const steerRate = inp.steerTarget === 0 ? 13.5 : (8.8 - speedFactor * 2.2);
    state.steer += (inp.steerTarget - state.steer) * Math.min(1, dt * steerRate);
    const curvedSteer = Math.sign(state.steer) * Math.pow(Math.abs(state.steer), 1.28);

    // Resposta lateral + inércia de drift
    const latResponse = drifting ? 17.2 : 14.4 * grip;
    const targetVSide = curvedSteer * latResponse * clamp(state.speed / 13, 0.32, 1.15);
    const latLerp = drifting ? 4.2 : (7.8 * grip + 1.8);
    state.vSide += (targetVSide - state.vSide) * Math.min(1, dt * latLerp);

    // Força centrífuga com assistência de ápice no drift (morde por dentro em vez de escapar para fora!)
    const curveNow = trackInfo.curvature || 0;
    const intoCorner = drifting && Math.sign(state.steer) === Math.sign(curveNow) && Math.abs(curveNow) > 0.15;
    const curveFactor = intoCorner ? 0.55 : (drifting ? 0.92 : 0.78);
    const curveForce = curveNow * state.speed * state.speed * 0.0055;
    state.vSide -= clamp(curveForce, -7.2, 7.2) * dt * curveFactor;
    state.side += state.vSide * dt;

    // Ângulo visual de derrapagem (contra-esterço progressivo)
    const driftTarget = drifting
      ? clamp(-state.steer * 0.40, -0.40, 0.40)
      : clamp(-state.vSide * 0.017, -0.13, 0.13);
    state.driftAngle += (driftTarget - state.driftAngle) * Math.min(1, dt * (drifting ? 5.6 : 7.2));

    // Impulso AWD na saída de drift limpo (>0.35 s) + recarga de nitro
    if (drifting && !offRoad) {
      state.driftTime += dt;
      state.nitro = Math.min(100, state.nitro + dt * (20 + Math.abs(state.driftAngle) * 32));
    } else {
      if (wasDrifting && !offRoad && state.driftTime > 0.35 && inp.throttle > 0.2) {
        state.speed = Math.min(maxSpeed + 2.4, state.speed + 2.2);
        state.nitro = Math.min(100, state.nitro + 6);
      }
      state.driftTime = 0;
      if (trackInfo.drafting && !nitroActive) {
        state.nitro = Math.min(100, state.nitro + dt * 14);
      } else if (!nitroActive && state.speed > 12 && !offRoad) {
        state.nitro = Math.min(100, state.nitro + dt * 1.4);
      }
    }

    // Colisão com guarda-corpo / muro (raspão limpo em impactos leves!)
    if (state.side > maxSide) {
      const impact = clamp(Math.abs(state.vSide) / 10, 0.2, 1);
      state.side = maxSide;
      state.vSide = -Math.max(0.8, Math.abs(state.vSide) * (impact < 0.45 ? 0.25 : 0.42));
      state.speed *= impact < 0.45 ? 0.96 : (isCoastal ? 0.89 : 0.92);
      callbacks.onCollision(isCoastal ? 'rail' : 'bank', impact);
    } else if (state.side < minSide) {
      const impact = clamp(Math.abs(state.vSide) / 10, 0.2, 1);
      state.side = minSide;
      state.vSide = Math.max(0.8, Math.abs(state.vSide) * (impact < 0.45 ? 0.25 : 0.4));
      state.speed *= impact < 0.45 ? 0.96 : 0.87;
      callbacks.onCollision(trackInfo.walledLeft ? 'rail' : 'bank', impact);
    }

    // Colisão entre carros rivais ativos
    if (trackInfo.rivals && trackInfo.rivals.length) {
      for (const r of trackInfo.rivals) {
        if (!r.active || !r.car || !r.car.visible) continue;
        const rSide = r.currentSide !== undefined ? r.currentSide : r.side;
        const ds = state.s - r.s;
        const dl = state.side - rSide;
        if (Math.abs(ds) < 4.2 && Math.abs(dl) < 2.05) {
          const pushSign = dl >= 0 ? 1 : -1;
          const overlap = 2.05 - Math.abs(dl);
          state.side = clamp(state.side + pushSign * overlap * 0.65, minSide, maxSide);
          state.vSide += pushSign * 2.4;
          if (ds < -1.0 && state.speed > r.speed) {
            state.speed = Math.max(r.speed * 0.88, state.speed * 0.92);
          }
          callbacks.onCollision('car', clamp(overlap, 0.25, 0.85));
        }
      }
    }

    // Avanço longitudinal
    state.s = Math.min(L, state.s + state.speed * dt);

    // Body roll (inclinação lateral) e pitch (mergulho/aceleração)
    const targetRoll = clamp(-state.vSide * 0.0085 - state.steer * 0.032 * speedFactor, -0.095, 0.095);
    const dv = dt > 0 ? (state.speed - prevSpeed) / dt : 0;
    const targetPitch = clamp(dv * 0.0022, -0.045, 0.045);
    state.roll += (targetRoll - state.roll) * Math.min(1, dt * 8.5);
    state.pitchOffset += (targetPitch - state.pitchOffset) * Math.min(1, dt * 9.0);

    // Marchas virtuais (1 a 6) e RPM normalizado (0..1)
    const gearBounds = [0, 11, 20, 30, 41, 53, 75];
    let gear = 1;
    for (let g = 1; g <= 6; g++) {
      if (state.speed >= gearBounds[g - 1]) gear = g;
    }
    const low = gearBounds[gear - 1];
    const high = gearBounds[gear];
    state.gear = gear;
    state.rpm = clamp((state.speed - low) / Math.max(1, high - low), 0, 1);

    return inp;
  }

  return {
    input,
    readInput,
    step,
    setActive,
    setAutoThrottle,
    getAutoThrottle: () => autoThrottle,
    isTouch: () => isTouch,
    isGamepadConnected: () => gamepadConnected,
    clearKeys
  };
}
