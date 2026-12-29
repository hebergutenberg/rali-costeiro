/* Áudio procedural realista: motor Grupo B turbo (WaveShaper + formantes), backfire/blow-off, ondas do mar, vento, gaivotas e flyby Doppler. */
function criarAudioRali() {
  let ctx = null;
  let master = null;
  // Motor Grupo B
  let engSub = null, engMain = null, engHarm = null, engCombustion = null;
  let engCombFilter = null, engDrive = null, exhaustFilt = null, intakeFilt = null, engineGain = null;
  let turboOsc = null, turboGain = null;
  // Pista & drift
  let roadNoise = null, roadFilter = null, roadGain = null;
  let driftNoise = null, driftFilter = null, driftGain = null;
  // Ambiente costeiro
  let oceanNoise = null, oceanFilter = null, oceanGain = null, oceanLfo = null, oceanLfoGain = null;
  let windNoise = null, windFilter = null, windGain = null;
  let noiseBuf = null, brownBuf = null;
  let seagullTimer = 0;
  let initialized = false;
  let muted = localStorage.getItem('rali-muted') === '1';

  function makeSoftClipCurve(amount = 3.2) {
    const n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
  }

  function createNoiseBuffer(audioCtx, brown = false) {
    const size = audioCtx.sampleRate * 3;
    const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < size; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.4;
      } else {
        data[i] = white;
      }
    }
    return buffer;
  }

  function unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (initialized) return;
      initialized = true;

      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.42;
      master.connect(ctx.destination);

      noiseBuf = createNoiseBuffer(ctx, false);
      brownBuf = createNoiseBuffer(ctx, true);

      // --- MOTOR GRUPO B TURBO ---
      const preMix = ctx.createGain();
      preMix.gain.value = 0.65;

      engSub = ctx.createOscillator();
      engSub.type = 'sine';
      engSub.frequency.value = 42;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.95;

      engMain = ctx.createOscillator();
      engMain.type = 'sawtooth';
      engMain.frequency.value = 84;
      const mainGain = ctx.createGain();
      mainGain.gain.value = 0.55;

      engHarm = ctx.createOscillator();
      engHarm.type = 'sawtooth';
      engHarm.frequency.value = 125;
      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.34;

      // Textura de combustão/escapamento áspero
      engCombustion = ctx.createBufferSource();
      engCombustion.buffer = noiseBuf;
      engCombustion.loop = true;
      engCombFilter = ctx.createBiquadFilter();
      engCombFilter.type = 'bandpass';
      engCombFilter.frequency.value = 280;
      engCombFilter.Q.value = 1.6;
      const combGain = ctx.createGain();
      combGain.gain.value = 0.38;

      engSub.connect(subGain).connect(preMix);
      engMain.connect(mainGain).connect(preMix);
      engHarm.connect(harmGain).connect(preMix);
      engCombustion.connect(engCombFilter).connect(combGain).connect(preMix);

      engDrive = ctx.createWaveShaper();
      engDrive.curve = makeSoftClipCurve(3.4);
      engDrive.oversample = '2x';
      preMix.connect(engDrive);

      // Formantes paralelos: grave de escapamento + ronco de admissão
      exhaustFilt = ctx.createBiquadFilter();
      exhaustFilt.type = 'lowpass';
      exhaustFilt.frequency.value = 240;
      exhaustFilt.Q.value = 2.1;

      intakeFilt = ctx.createBiquadFilter();
      intakeFilt.type = 'bandpass';
      intakeFilt.frequency.value = 780;
      intakeFilt.Q.value = 1.4;
      const intakeGain = ctx.createGain();
      intakeGain.gain.value = 0.42;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0;

      engDrive.connect(exhaustFilt).connect(engineGain);
      engDrive.connect(intakeFilt).connect(intakeGain).connect(engineGain);
      engineGain.connect(master);

      engSub.start(); engMain.start(); engHarm.start(); engCombustion.start();

      // Turbo spool (agudo sedoso no Nitro/alta carga)
      turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 1350;
      turboGain = ctx.createGain();
      turboGain.gain.value = 0;
      turboOsc.connect(turboGain).connect(master);
      turboOsc.start();

      // --- PNEU / ÁGUA / TERRA ---
      roadNoise = ctx.createBufferSource();
      roadNoise.buffer = noiseBuf;
      roadNoise.loop = true;
      roadFilter = ctx.createBiquadFilter();
      roadFilter.type = 'bandpass';
      roadFilter.frequency.value = 1100;
      roadFilter.Q.value = 0.85;
      roadGain = ctx.createGain();
      roadGain.gain.value = 0;
      roadNoise.connect(roadFilter).connect(roadGain).connect(master);
      roadNoise.start();

      // --- DRIFT ---
      driftNoise = ctx.createBufferSource();
      driftNoise.buffer = noiseBuf;
      driftNoise.loop = true;
      driftFilter = ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.value = 1650;
      driftFilter.Q.value = 5.0;
      driftGain = ctx.createGain();
      driftGain.gain.value = 0;
      driftNoise.connect(driftFilter).connect(driftGain).connect(master);
      driftNoise.start();

      // --- AMBIENTE COSTEIRO: ONDAS DO MAR (lado direito) ---
      oceanNoise = ctx.createBufferSource();
      oceanNoise.buffer = brownBuf;
      oceanNoise.loop = true;
      oceanFilter = ctx.createBiquadFilter();
      oceanFilter.type = 'lowpass';
      oceanFilter.frequency.value = 390;
      oceanFilter.Q.value = 0.7;
      oceanGain = ctx.createGain();
      oceanGain.gain.value = 0.14;
      oceanLfo = ctx.createOscillator();
      oceanLfo.type = 'sine';
      oceanLfo.frequency.value = 0.13; // ~7.7 s por onda
      oceanLfoGain = ctx.createGain();
      oceanLfoGain.gain.value = 0.08;
      oceanLfo.connect(oceanLfoGain).connect(oceanGain.gain);
      let oceanOut = oceanGain;
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = 0.45; // mar à direita
        oceanGain.connect(pan).connect(master);
      } else {
        oceanGain.connect(master);
      }
      oceanNoise.connect(oceanFilter).connect(oceanOut);
      oceanNoise.start(); oceanLfo.start();

      // --- BRISA COSTEIRA / VENTO ---
      windNoise = ctx.createBufferSource();
      windNoise.buffer = noiseBuf;
      windNoise.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 520;
      windFilter.Q.value = 1.8;
      windGain = ctx.createGain();
      windGain.gain.value = 0.04;
      windNoise.connect(windFilter).connect(windGain).connect(master);
      windNoise.start();
    } catch {}
  }

  function setMuted(val) {
    muted = !!val;
    try { localStorage.setItem('rali-muted', muted ? '1' : '0'); } catch {}
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.04);
  }
  function toggleMute() { setMuted(!muted); return muted; }

  function playSeagull() {
    if (!ctx || muted || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const base = 1850 + Math.random() * 650;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.68, t + 0.24);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.024, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      let dest = master;
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.random() * 1.4 - 0.5;
        g.connect(p).connect(master);
      } else {
        g.connect(master);
      }
      osc.connect(g);
      osc.start(t); osc.stop(t + 0.3);
    } catch {}
  }

  function playShiftPop() {
    if (!ctx || muted || ctx.state !== 'running' || !noiseBuf) return;
    try {
      const t = ctx.currentTime;
      // Estouro grave do escapamento (backfire)
      const pop = ctx.createOscillator();
      const pg = ctx.createGain();
      pop.type = 'triangle';
      pop.frequency.setValueAtTime(160 + Math.random() * 40, t);
      pop.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      pg.gain.setValueAtTime(0.22, t);
      pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      pop.connect(pg).connect(master);
      pop.start(t); pop.stop(t + 0.14);

      // Válvula blow-off do turbo ("psshh")
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2400, t + 0.01);
      filt.frequency.exponentialRampToValueAtTime(1100, t + 0.19);
      filt.Q.value = 3.2;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.085, t + 0.025);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);
      src.connect(filt).connect(bg).connect(master);
      src.start(t); src.stop(t + 0.22);
    } catch {}
  }

  function playFlyby(panValue = 0.2) {
    if (!ctx || muted || ctx.state !== 'running' || !noiseBuf) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const propFilt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(68, t + 2.6);
      propFilt.type = 'lowpass';
      propFilt.frequency.setValueAtTime(480, t);
      propFilt.frequency.exponentialRampToValueAtTime(190, t + 2.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 1.0);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.7);
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, panValue)), t);
        pan.pan.linearRampToValueAtTime(Math.max(-0.9, Math.min(0.9, -panValue)), t + 2.6);
        g.connect(pan).connect(master);
      } else g.connect(master);
      osc.connect(propFilt).connect(g);
      osc.start(t); osc.stop(t + 2.8);
    } catch {}
  }

  function update(state, active) {
    if (!ctx || !initialized || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const speed = Math.max(0, state.speed || 0);
      const speedNorm = Math.min(1, speed / 60);

      // Ambiente costeiro sempre presente (mesmo no menu / parado!)
      const isCoastal = !!window.etapas?.etapa13;
      if (oceanGain) oceanGain.gain.setTargetAtTime(isCoastal ? 0.16 : 0.03, t, 0.25);
      if (windFilter && windGain) {
        windFilter.frequency.setTargetAtTime(380 + speedNorm * 680 + (state.drafting ? 260 : 0), t, 0.12);
        windGain.gain.setTargetAtTime(0.04 + speedNorm * 0.11 + (state.drafting ? 0.06 : 0), t, 0.12);
      }
      if (isCoastal && !muted) {
        seagullTimer -= 0.016;
        if (seagullTimer <= 0) {
          seagullTimer = 6.5 + Math.random() * 9.0;
          if (Math.random() < 0.72) playSeagull();
        }
      }

      if (!active || muted) {
        engineGain.gain.setTargetAtTime(0, t, 0.08);
        roadGain.gain.setTargetAtTime(0, t, 0.08);
        driftGain.gain.setTargetAtTime(0, t, 0.08);
        turboGain.gain.setTargetAtTime(0, t, 0.08);
        return;
      }

      const rpm = Math.max(0, Math.min(1, state.rpm || 0));
      const gear = state.gear || 1;
      const freq = 58 + rpm * 124 + gear * 10 + (state.nitroActive ? 26 : 0);
      engSub.frequency.setTargetAtTime(freq * 0.5, t, 0.035);
      engMain.frequency.setTargetAtTime(freq, t, 0.035);
      engHarm.frequency.setTargetAtTime(freq * 1.495, t, 0.035);
      engCombFilter.frequency.setTargetAtTime(190 + rpm * 520, t, 0.04);
      exhaustFilt.frequency.setTargetAtTime(195 + rpm * 440 + (state.nitroActive ? 220 : 0), t, 0.04);
      intakeFilt.frequency.setTargetAtTime(640 + rpm * 980, t, 0.045);
      engineGain.gain.setTargetAtTime(0.11 + Math.min(0.24, speed * 0.0032 + rpm * 0.08), t, 0.05);

      turboOsc.frequency.setTargetAtTime(1120 + rpm * 1450 + (state.nitroActive ? 420 : 0), t, 0.05);
      turboGain.gain.setTargetAtTime(state.nitroActive ? 0.048 : rpm * 0.015, t, 0.06);

      if (state.offRoad) {
        roadFilter.frequency.setTargetAtTime(320 + speedNorm * 280, t, 0.07);
        roadFilter.Q.setTargetAtTime(0.7, t, 0.07);
        roadGain.gain.setTargetAtTime(speedNorm * 0.16, t, 0.06);
      } else {
        const wetBoost = state.inPuddle ? 1.7 : 1.0;
        roadFilter.frequency.setTargetAtTime(state.inPuddle ? 1680 : 920 + speedNorm * 560, t, 0.07);
        roadFilter.Q.setTargetAtTime(0.9, t, 0.07);
        roadGain.gain.setTargetAtTime(speedNorm * 0.095 * wetBoost, t, 0.06);
      }

      const driftMag = Math.abs(state.driftAngle || 0);
      const driftVol = driftMag > 0.13 && speed > 10 ? Math.min(0.14, (driftMag - 0.13) * 0.44) : 0;
      driftFilter.frequency.setTargetAtTime(1480 + driftMag * 720, t, 0.05);
      driftGain.gain.setTargetAtTime(driftVol, t, 0.05);
    } catch {}
  }

  function playBeep(freq = 520, duration = 0.12, gainVal = 0.16) {
    if (!ctx || muted || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainVal, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(g).connect(master || ctx.destination);
      osc.start(t); osc.stop(t + duration + 0.02);
    } catch {}
  }

  function playImpact(intensity = 0.6) {
    if (!ctx || muted || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.16);
      g.gain.setValueAtTime(Math.min(0.32, 0.14 + intensity * 0.18), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g).connect(master || ctx.destination);
      osc.start(t); osc.stop(t + 0.2);
    } catch {}
  }

  function playFinish() {
    if (!ctx || muted || ctx.state !== 'running') return;
    playBeep(523.25, 0.14, 0.14);
    setTimeout(() => playBeep(659.25, 0.14, 0.14), 120);
    setTimeout(() => playBeep(783.99, 0.28, 0.18), 240);
  }

  function playThunder() {
    if (!ctx || muted || ctx.state !== 'running' || !brownBuf) return;
    try {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = brownBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(220, t);
      f.frequency.exponentialRampToValueAtTime(58, t + 2.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      src.connect(f).connect(g).connect(master || ctx.destination);
      src.start(t); src.stop(t + 2.7);
    } catch {}
  }

  function playJump() {
    if (!ctx || muted || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, t);
      osc.frequency.exponentialRampToValueAtTime(780, t + 0.28);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g).connect(master || ctx.destination);
      osc.start(t); osc.stop(t + 0.36);
    } catch {}
  }

  let currentBiome = 'coastal';
  function setBiome(layout) {
    currentBiome = layout || 'coastal';
    if (oceanGain && ctx) {
      const hasOcean = currentBiome !== 'alpine-snow' && currentBiome !== 'sky-viaduct';
      oceanGain.gain.setTargetAtTime(hasOcean ? (currentBiome === 'storm-cliff' ? 0.22 : 0.14) : 0.001, ctx.currentTime, 0.25);
    }
    if (windGain && ctx) {
      const highWind = currentBiome === 'alpine-snow' || currentBiome === 'sky-viaduct' || currentBiome === 'storm-cliff';
      windGain.gain.setTargetAtTime(highWind ? 0.095 : 0.04, ctx.currentTime, 0.25);
    }
  }

  return {
    unlock, update, setMuted, toggleMute,
    isMuted: () => muted,
    playBeep, playImpact, playFinish, playShiftPop, playFlyby,
    playThunder, playJump, setBiome
  };
}
