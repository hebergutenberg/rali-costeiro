/* Áudio híbrido WRC / Grupo B com samples REAIS gravados (assets/sfx/*.mp3):
   - Crossfade multi-banda por RPM (rally-low / rally-mid / rally-high) com pitch natural
   - Turbo spool, sequential gear shift, tire squeal, gravel, crash, wind, ocean, birds, thunder, airplane & traffic pass-by reais
   - Fallback procedural automático enquanto os samples carregam ou em modo offline */
function criarAudioRali() {
  let ctx = null;
  let master = null;

  // --- SAMPLES REAIS (assets/sfx/*.mp3) ---
  const SAMPLE_FILES = [
    'rally-low', 'rally-mid', 'rally-high', 'rally-turbo', 'rally-shift',
    'tire-squeal', 'gravel', 'crash', 'wind', 'airplane',
    'birds', 'thunder', 'ocean', 'traffic-pass'
  ];
  const samples = {};
  const loadedSampleNames = new Set();
  let samplesLoadingStarted = false;

  // Camadas de loops reais
  let sampleEngineBus = null, sampleEngineFilter = null, sampleEngineDrive = null;
  let engLowSrc = null, engMidSrc = null, engHighSrc = null;
  let engLowGain = null, engMidGain = null, engHighGain = null;
  let sampleEngineReady = false;

  let turboSampleSrc = null, turboSampleGain = null;
  let squealSampleSrc = null, squealSampleGain = null;
  let gravelSampleSrc = null, gravelSampleGain = null;
  let windSampleSrc = null, windSampleGain = null, windSampleFilter = null;
  let oceanSampleSrc = null, oceanSampleGain = null, oceanSampleFilter = null;

  // --- FALLBACK PROCEDURAL (WRC 5-cilindros) ---
  let engSub = null, engMain = null, engHarm = null, eng5Cyl = null, engCombustion = null;
  let engCombFilter = null, engDrive = null, exhaustLow = null, exhaustMid = null, exhaustRasp = null, engineGain = null;
  let gearWhineOsc = null, gearWhineOsc2 = null, gearWhineFilt = null, gearWhineGain = null;
  let turboOsc = null, turboNoise = null, turboNoiseFilt = null, turboGain = null;
  let roadNoise = null, roadFilter = null, roadGain = null;
  let driftNoise = null, driftFilter = null, driftGain = null;
  let oceanNoise = null, oceanFilter = null, oceanGain = null, oceanLfo = null, oceanLfoGain = null;
  let windNoise = null, windFilter = null, windGain = null;
  let noiseBuf = null, brownBuf = null;

  let seagullTimer = 2.0;
  let initialized = false;
  let muted = false;
  try { muted = localStorage.getItem('rali-muted') === '1'; } catch {}
  let currentBiome = 'coastal';
  let prevThrottle = 0;
  let flutterCooldown = 0;
  let lastPopTime = 0;
  let revPhase = 0;

  function makeAsymDriveCurve(amount = 3.2) {
    const n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      const biased = x + 0.12 * x * x;
      curve[i] = Math.tanh(biased * amount) / Math.tanh(amount);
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

  // Evita clique/gap do padding MP3 (~26ms) nas pontas do loop
  function startLoopSample(buf, gainNode, targetNode, startOffset = 0.05) {
    if (!ctx || !buf) return null;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const pad = Math.min(0.05, buf.duration * 0.12);
    src.loopStart = pad;
    src.loopEnd = Math.max(pad + 0.1, buf.duration - pad);
    src.connect(gainNode);
    if (targetNode) gainNode.connect(targetNode);
    try { src.start(0, Math.min(startOffset, Math.max(0, src.loopEnd - 0.05))); } catch { src.start(); }
    return src;
  }

  function initSampleEngineIfReady() {
    if (sampleEngineReady || !ctx || !master) return;
    if (!samples['rally-low'] || !samples['rally-mid'] || !samples['rally-high']) return;
    try {
      sampleEngineBus = ctx.createGain();
      sampleEngineBus.gain.value = 0;

      sampleEngineDrive = ctx.createWaveShaper();
      sampleEngineDrive.curve = makeAsymDriveCurve(1.65);
      sampleEngineDrive.oversample = '2x';

      sampleEngineFilter = ctx.createBiquadFilter();
      sampleEngineFilter.type = 'lowpass';
      sampleEngineFilter.frequency.value = 2600;
      sampleEngineFilter.Q.value = 1.05;

      sampleEngineBus.connect(sampleEngineDrive).connect(sampleEngineFilter).connect(master);

      engLowGain = ctx.createGain(); engLowGain.gain.value = 0;
      engMidGain = ctx.createGain(); engMidGain.gain.value = 0;
      engHighGain = ctx.createGain(); engHighGain.gain.value = 0;

      engLowSrc = startLoopSample(samples['rally-low'], engLowGain, sampleEngineBus, 0.05);
      engMidSrc = startLoopSample(samples['rally-mid'], engMidGain, sampleEngineBus, 0.07);
      engHighSrc = startLoopSample(samples['rally-high'], engHighGain, sampleEngineBus, 0.09);

      sampleEngineReady = true;
    } catch {}
  }

  function attachLoopSample(name) {
    if (!ctx || !master || !samples[name]) return;
    try {
      if (name === 'rally-turbo' && !turboSampleSrc) {
        turboSampleGain = ctx.createGain(); turboSampleGain.gain.value = 0;
        turboSampleSrc = startLoopSample(samples['rally-turbo'], turboSampleGain, master, 0.05);
      } else if (name === 'tire-squeal' && !squealSampleSrc) {
        squealSampleGain = ctx.createGain(); squealSampleGain.gain.value = 0;
        squealSampleSrc = startLoopSample(samples['tire-squeal'], squealSampleGain, master, 0.05);
      } else if (name === 'gravel' && !gravelSampleSrc) {
        gravelSampleGain = ctx.createGain(); gravelSampleGain.gain.value = 0;
        gravelSampleSrc = startLoopSample(samples['gravel'], gravelSampleGain, master, 0.05);
      } else if (name === 'wind' && !windSampleSrc) {
        windSampleFilter = ctx.createBiquadFilter();
        windSampleFilter.type = 'lowpass';
        windSampleFilter.frequency.value = 1200;
        windSampleGain = ctx.createGain(); windSampleGain.gain.value = 0.02;
        windSampleSrc = startLoopSample(samples['wind'], windSampleFilter, null, 0.05);
        windSampleFilter.connect(windSampleGain).connect(master);
      } else if (name === 'ocean' && !oceanSampleSrc) {
        oceanSampleFilter = ctx.createBiquadFilter();
        oceanSampleFilter.type = 'lowpass';
        oceanSampleFilter.frequency.value = 820;
        oceanSampleGain = ctx.createGain(); oceanSampleGain.gain.value = 0.08;
        oceanSampleSrc = startLoopSample(samples['ocean'], oceanSampleFilter, null, 0.05);
        if (ctx.createStereoPanner) {
          const pan = ctx.createStereoPanner();
          pan.pan.value = 0.45;
          oceanSampleFilter.connect(oceanSampleGain).connect(pan).connect(master);
        } else {
          oceanSampleFilter.connect(oceanSampleGain).connect(master);
        }
      }
    } catch {}
  }

  function loadSamples() {
    if (samplesLoadingStarted || !ctx || typeof fetch !== 'function') return;
    samplesLoadingStarted = true;
    for (const name of SAMPLE_FILES) {
      fetch(`assets/sfx/${name}.mp3`)
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        })
        .then(ab => ctx.decodeAudioData(ab))
        .then(buf => {
          samples[name] = buf;
          loadedSampleNames.add(name);
          if (name === 'rally-low' || name === 'rally-mid' || name === 'rally-high') {
            initSampleEngineIfReady();
          } else {
            attachLoopSample(name);
          }
        })
        .catch(() => { /* fallback procedural permanece ativo */ });
    }
  }

  function unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (initialized) {
        loadSamples();
        return;
      }
      initialized = true;

      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.46;
      master.connect(ctx.destination);

      noiseBuf = createNoiseBuffer(ctx, false);
      brownBuf = createNoiseBuffer(ctx, true);

      // --- FALLBACK PROCEDURAL: MOTOR GRUPO B / WRC 5 CILINDROS ---
      const preMix = ctx.createGain();
      preMix.gain.value = 0.62;

      engSub = ctx.createOscillator(); engSub.type = 'sawtooth'; engSub.frequency.value = 42;
      const subGain = ctx.createGain(); subGain.gain.value = 0.78;
      engMain = ctx.createOscillator(); engMain.type = 'sawtooth'; engMain.frequency.value = 84;
      const mainGain = ctx.createGain(); mainGain.gain.value = 0.56;
      engHarm = ctx.createOscillator(); engHarm.type = 'triangle'; engHarm.frequency.value = 168;
      const harmGain = ctx.createGain(); harmGain.gain.value = 0.32;
      eng5Cyl = ctx.createOscillator(); eng5Cyl.type = 'sawtooth'; eng5Cyl.frequency.value = 210;
      const fiveGain = ctx.createGain(); fiveGain.gain.value = 0.28;

      engCombustion = ctx.createBufferSource(); engCombustion.buffer = noiseBuf; engCombustion.loop = true;
      engCombFilter = ctx.createBiquadFilter(); engCombFilter.type = 'bandpass'; engCombFilter.frequency.value = 340; engCombFilter.Q.value = 1.4;
      const combGain = ctx.createGain(); combGain.gain.value = 0.42;

      engSub.connect(subGain).connect(preMix);
      engMain.connect(mainGain).connect(preMix);
      engHarm.connect(harmGain).connect(preMix);
      eng5Cyl.connect(fiveGain).connect(preMix);
      engCombustion.connect(engCombFilter).connect(combGain).connect(preMix);

      engDrive = ctx.createWaveShaper();
      engDrive.curve = makeAsymDriveCurve(3.8);
      engDrive.oversample = '2x';
      preMix.connect(engDrive);

      exhaustLow = ctx.createBiquadFilter(); exhaustLow.type = 'lowpass'; exhaustLow.frequency.value = 210; exhaustLow.Q.value = 2.4;
      exhaustMid = ctx.createBiquadFilter(); exhaustMid.type = 'bandpass'; exhaustMid.frequency.value = 540; exhaustMid.Q.value = 2.0;
      const midGain = ctx.createGain(); midGain.gain.value = 0.68;
      exhaustRasp = ctx.createBiquadFilter(); exhaustRasp.type = 'bandpass'; exhaustRasp.frequency.value = 1480; exhaustRasp.Q.value = 1.85;
      const raspGain = ctx.createGain(); raspGain.gain.value = 0.34;

      engineGain = ctx.createGain(); engineGain.gain.value = 0;

      engDrive.connect(exhaustLow).connect(engineGain);
      engDrive.connect(exhaustMid).connect(midGain).connect(engineGain);
      engDrive.connect(exhaustRasp).connect(raspGain).connect(engineGain);
      engineGain.connect(master);

      engSub.start(); engMain.start(); engHarm.start(); eng5Cyl.start(); engCombustion.start();

      // --- CHIADO SUTIL DE CÂMBIO SEQUENCIAL DE DENTES RETOS ---
      gearWhineOsc = ctx.createOscillator(); gearWhineOsc.type = 'triangle'; gearWhineOsc.frequency.value = 520;
      gearWhineOsc2 = ctx.createOscillator(); gearWhineOsc2.type = 'sawtooth'; gearWhineOsc2.frequency.value = 1040;
      const gw2Gain = ctx.createGain(); gw2Gain.gain.value = 0.25;
      gearWhineFilt = ctx.createBiquadFilter(); gearWhineFilt.type = 'bandpass'; gearWhineFilt.frequency.value = 980; gearWhineFilt.Q.value = 3.2;
      gearWhineGain = ctx.createGain(); gearWhineGain.gain.value = 0;
      gearWhineOsc.connect(gearWhineFilt);
      gearWhineOsc2.connect(gw2Gain).connect(gearWhineFilt);
      gearWhineFilt.connect(gearWhineGain).connect(master);
      gearWhineOsc.start(); gearWhineOsc2.start();

      // --- TURBO SPOOL PROCEDURAL (fallback) ---
      turboOsc = ctx.createOscillator(); turboOsc.type = 'sine'; turboOsc.frequency.value = 1650;
      turboNoise = ctx.createBufferSource(); turboNoise.buffer = noiseBuf; turboNoise.loop = true;
      turboNoiseFilt = ctx.createBiquadFilter(); turboNoiseFilt.type = 'bandpass'; turboNoiseFilt.frequency.value = 3200; turboNoiseFilt.Q.value = 4.2;
      const tnGain = ctx.createGain(); tnGain.gain.value = 0.4;
      turboGain = ctx.createGain(); turboGain.gain.value = 0;
      turboOsc.connect(turboGain);
      turboNoise.connect(turboNoiseFilt).connect(tnGain).connect(turboGain);
      turboGain.connect(master);
      turboOsc.start(); turboNoise.start();

      // --- PNEU / ÁGUA / TERRA (fallback) ---
      roadNoise = ctx.createBufferSource(); roadNoise.buffer = noiseBuf; roadNoise.loop = true;
      roadFilter = ctx.createBiquadFilter(); roadFilter.type = 'bandpass'; roadFilter.frequency.value = 1100; roadFilter.Q.value = 0.85;
      roadGain = ctx.createGain(); roadGain.gain.value = 0;
      roadNoise.connect(roadFilter).connect(roadGain).connect(master);
      roadNoise.start();

      // --- DRIFT (fallback) ---
      driftNoise = ctx.createBufferSource(); driftNoise.buffer = noiseBuf; driftNoise.loop = true;
      driftFilter = ctx.createBiquadFilter(); driftFilter.type = 'bandpass'; driftFilter.frequency.value = 1650; driftFilter.Q.value = 5.0;
      driftGain = ctx.createGain(); driftGain.gain.value = 0;
      driftNoise.connect(driftFilter).connect(driftGain).connect(master);
      driftNoise.start();

      // --- AMBIENTE COSTEIRO: ONDAS DO MAR (fallback) ---
      oceanNoise = ctx.createBufferSource(); oceanNoise.buffer = brownBuf; oceanNoise.loop = true;
      oceanFilter = ctx.createBiquadFilter(); oceanFilter.type = 'lowpass'; oceanFilter.frequency.value = 390; oceanFilter.Q.value = 0.7;
      oceanGain = ctx.createGain(); oceanGain.gain.value = 0.12;
      oceanLfo = ctx.createOscillator(); oceanLfo.type = 'sine'; oceanLfo.frequency.value = 0.13;
      oceanLfoGain = ctx.createGain(); oceanLfoGain.gain.value = 0.06;
      oceanLfo.connect(oceanLfoGain).connect(oceanGain.gain);
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = 0.45;
        oceanGain.connect(pan).connect(master);
      } else {
        oceanGain.connect(master);
      }
      oceanNoise.connect(oceanFilter).connect(oceanGain);
      oceanNoise.start(); oceanLfo.start();

      // --- VENTO (fallback) ---
      windNoise = ctx.createBufferSource(); windNoise.buffer = noiseBuf; windNoise.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 520; windFilter.Q.value = 1.8;
      windGain = ctx.createGain(); windGain.gain.value = 0.03;
      windNoise.connect(windFilter).connect(windGain).connect(master);
      windNoise.start();

      // Inicia download/decode assíncrono dos samples reais!
      loadSamples();
    } catch {}
  }

  function setMuted(val) {
    muted = !!val;
    try { localStorage.setItem('rali-muted', muted ? '1' : '0'); } catch {}
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.46, ctx.currentTime, 0.04);
  }
  function toggleMute() { setMuted(!muted); return muted; }

  // Pássaros reais (fatia aleatória de birds.mp3 com pan estéreo) + fallback
  function playSeagull() {
    if (!ctx || muted || ctx.state !== 'running') return;
    const b = samples['birds'];
    if (b) {
      try {
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = b;
        src.playbackRate.value = 0.92 + Math.random() * 0.22;
        const dur = Math.min(b.duration - 0.15, 0.9 + Math.random() * 0.7);
        const maxStart = Math.max(0.05, b.duration - dur - 0.08);
        const offset = 0.05 + Math.random() * maxStart;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        if (ctx.createStereoPanner) {
          const p = ctx.createStereoPanner();
          p.pan.value = Math.random() * 1.4 - 0.5;
          src.connect(g).connect(p).connect(master);
        } else {
          src.connect(g).connect(master);
        }
        src.start(t, offset, dur);
        return;
      } catch {}
    }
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

  // Turbo Flutter ("stu-tu-tu-tu") ao soltar acelerador / trocar marcha
  function playTurboFlutter(intensity = 1.0) {
    if (!ctx || muted || ctx.state !== 'running' || !noiseBuf) return;
    try {
      const t0 = ctx.currentTime;
      const pulses = 4 + Math.floor(Math.random() * 2);
      for (let i = 0; i < pulses; i++) {
        const st = t0 + i * 0.056;
        const amp = Math.max(0.015, 0.08 * intensity * Math.pow(0.7, i));
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(2700 - i * 310, st);
        filt.frequency.exponentialRampToValueAtTime(Math.max(850, 1550 - i * 200), st + 0.048);
        filt.Q.value = 5.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(amp, st + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.05);
        src.connect(filt).connect(g).connect(master);
        src.start(st); src.stop(st + 0.055);
      }
    } catch {}
  }

  // Estalos secos de Anti-Lag System (ALS) de rali na redução / desaceleração
  function playAntiLagCrackle(count = 2) {
    if (!ctx || muted || ctx.state !== 'running' || !noiseBuf) return;
    const now = ctx.currentTime;
    if (now - lastPopTime < 0.14) return;
    lastPopTime = now;
    try {
      for (let i = 0; i < count; i++) {
        const st = now + i * (0.06 + Math.random() * 0.07);
        const pop = ctx.createOscillator();
        const pg = ctx.createGain();
        pop.type = 'triangle';
        pop.frequency.setValueAtTime(145 + Math.random() * 65, st);
        pop.frequency.exponentialRampToValueAtTime(36, st + 0.085);
        pg.gain.setValueAtTime(0.16 + Math.random() * 0.07, st);
        pg.gain.exponentialRampToValueAtTime(0.0001, st + 0.095);
        pop.connect(pg).connect(master);
        pop.start(st); pop.stop(st + 0.105);

        const crack = ctx.createBufferSource();
        crack.buffer = noiseBuf;
        const cf = ctx.createBiquadFilter();
        cf.type = 'bandpass';
        cf.frequency.value = 1400 + Math.random() * 900;
        cf.Q.value = 1.8;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.14, st);
        cg.gain.exponentialRampToValueAtTime(0.0001, st + 0.055);
        crack.connect(cf).connect(cg).connect(master);
        crack.start(st); crack.stop(st + 0.06);
      }
    } catch {}
  }

  // Troca de marcha sequencial real (rally-shift.mp3) + flutter/ALS
  function playShiftPop() {
    if (!ctx || muted || ctx.state !== 'running') return;
    const sh = samples['rally-shift'];
    if (sh) {
      try {
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = sh;
        src.playbackRate.value = 0.95 + Math.random() * 0.11;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.28, t);
        src.connect(g).connect(master);
        src.start(t);
      } catch {}
    } else {
      playAntiLagCrackle(1);
    }
    playTurboFlutter(0.75);
  }

  // Efeito Doppler estéreo REAL para carros de tráfego e rivais passando (traffic-pass.mp3)
  function playCarPass(panValue = 0.65, isRival = false, relSpeed = 32) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const dur = Math.max(0.38, Math.min(0.85, 26 / Math.max(18, relSpeed)));
    const tp = samples['traffic-pass'];
    if (tp) {
      try {
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = tp;
        const fStart = isRival ? 1.38 : 1.08;
        const fEnd = isRival ? 0.78 : 0.66;
        src.playbackRate.setValueAtTime(fStart, t);
        src.playbackRate.exponentialRampToValueAtTime(fEnd, t + dur);

        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(isRival ? 2400 : 1150, t);
        filt.frequency.exponentialRampToValueAtTime(isRival ? 650 : 340, t + dur);

        const mg = ctx.createGain();
        mg.gain.setValueAtTime(0.0001, t);
        mg.gain.linearRampToValueAtTime(isRival ? 0.28 : 0.18, t + dur * 0.34);
        mg.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        if (ctx.createStereoPanner) {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(Math.max(-0.92, Math.min(0.92, panValue)), t);
          src.connect(filt).connect(mg).connect(pan).connect(master);
        } else {
          src.connect(filt).connect(mg).connect(master);
        }
        src.start(t, 0.05, Math.min(dur + 0.06, Math.max(0.2, tp.duration - 0.06)));

        // Deslocamento aerodinâmico de ar complementar ("WHOOSH")
        if (noiseBuf) {
          const whoosh = ctx.createBufferSource();
          whoosh.buffer = noiseBuf;
          const wf = ctx.createBiquadFilter();
          wf.type = 'bandpass';
          wf.frequency.setValueAtTime(1150, t);
          wf.frequency.exponentialRampToValueAtTime(260, t + dur);
          wf.Q.value = 1.25;
          const wg = ctx.createGain();
          wg.gain.setValueAtTime(0.0001, t);
          wg.gain.linearRampToValueAtTime(isRival ? 0.10 : 0.09, t + dur * 0.38);
          wg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          if (ctx.createStereoPanner) {
            const p2 = ctx.createStereoPanner();
            p2.pan.value = Math.max(-0.92, Math.min(0.92, panValue));
            whoosh.connect(wf).connect(wg).connect(p2).connect(master);
          } else {
            whoosh.connect(wf).connect(wg).connect(master);
          }
          whoosh.start(t); whoosh.stop(t + dur + 0.04);
        }
        return;
      } catch {}
    }
    if (!noiseBuf) return;
    try {
      const t = ctx.currentTime;
      const out = ctx.createGain(); out.gain.value = 1;
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(Math.max(-0.92, Math.min(0.92, panValue)), t);
        out.connect(pan).connect(master);
      } else out.connect(master);
      const osc = ctx.createOscillator();
      osc.type = isRival ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(isRival ? 245 : 138, t);
      osc.frequency.exponentialRampToValueAtTime(isRival ? 92 : 58, t + dur);
      const mf = ctx.createBiquadFilter(); mf.type = 'lowpass';
      mf.frequency.setValueAtTime(isRival ? 1200 : 520, t);
      mf.frequency.exponentialRampToValueAtTime(isRival ? 320 : 180, t + dur);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(0.0001, t);
      mg.gain.linearRampToValueAtTime(isRival ? 0.14 : 0.085, t + dur * 0.35);
      mg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(mf).connect(mg).connect(out);
      osc.start(t); osc.stop(t + dur + 0.04);
    } catch {}
  }

  // Avião a hélice real (airplane.mp3) com Doppler + pan estéreo
  function playFlyby(panValue = 0.2) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const ap = samples['airplane'];
    if (ap) {
      try {
        const t = ctx.currentTime;
        const dur = Math.min(ap.duration - 0.08, 2.8);
        const src = ctx.createBufferSource();
        src.buffer = ap;
        src.playbackRate.setValueAtTime(1.18, t);
        src.playbackRate.exponentialRampToValueAtTime(0.78, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.19, t + dur * 0.38);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        if (ctx.createStereoPanner) {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, panValue)), t);
          pan.pan.linearRampToValueAtTime(Math.max(-0.9, Math.min(0.9, -panValue)), t + dur);
          src.connect(g).connect(pan).connect(master);
        } else {
          src.connect(g).connect(master);
        }
        src.start(t, 0.04, dur);
        return;
      } catch {}
    }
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

      // Respeita o bioma atual (ZERO som de mar em neve ou circuito celeste!)
      const hasOcean = !!window.etapas?.etapa13 && currentBiome !== 'alpine-snow' && currentBiome !== 'sky-viaduct';
      const oceanLevel = hasOcean ? (currentBiome === 'storm-cliff' ? 0.22 : 0.13) : 0.0001;
      if (oceanSampleSrc && oceanSampleGain) {
        oceanSampleGain.gain.setTargetAtTime(oceanLevel, t, 0.25);
        if (oceanGain) oceanGain.gain.setTargetAtTime(0, t, 0.15);
      } else if (oceanGain) {
        oceanGain.gain.setTargetAtTime(oceanLevel, t, 0.25);
      }

      const highWind = currentBiome === 'alpine-snow' || currentBiome === 'sky-viaduct' || currentBiome === 'storm-cliff';
      const windLevel = (highWind ? 0.09 : 0.04) + speedNorm * 0.11 + (state.drafting ? 0.06 : 0);
      if (windSampleSrc && windSampleGain && windSampleFilter) {
        windSampleSrc.playbackRate.setTargetAtTime(0.85 + speedNorm * 0.45, t, 0.12);
        windSampleFilter.frequency.setTargetAtTime(650 + speedNorm * 1400 + (state.drafting ? 450 : 0), t, 0.12);
        windSampleGain.gain.setTargetAtTime(windLevel * 1.1, t, 0.12);
        if (windGain) windGain.gain.setTargetAtTime(0, t, 0.12);
      } else if (windFilter && windGain) {
        windFilter.frequency.setTargetAtTime((highWind ? 460 : 380) + speedNorm * 720 + (state.drafting ? 260 : 0), t, 0.12);
        windGain.gain.setTargetAtTime(windLevel, t, 0.12);
      }

      if (hasOcean && currentBiome !== 'aurora-night' && currentBiome !== 'storm-cliff' && !muted) {
        seagullTimer -= 0.016;
        if (seagullTimer <= 0) {
          seagullTimer = 6.0 + Math.random() * 8.5;
          if (Math.random() < 0.78) playSeagull();
        }
      }

      if (!active || muted) {
        if (sampleEngineBus) sampleEngineBus.gain.setTargetAtTime(0, t, 0.08);
        if (turboSampleGain) turboSampleGain.gain.setTargetAtTime(0, t, 0.08);
        if (squealSampleGain) squealSampleGain.gain.setTargetAtTime(0, t, 0.08);
        if (gravelSampleGain) gravelSampleGain.gain.setTargetAtTime(0, t, 0.08);
        engineGain.gain.setTargetAtTime(0, t, 0.08);
        gearWhineGain.gain.setTargetAtTime(0, t, 0.08);
        roadGain.gain.setTargetAtTime(0, t, 0.08);
        driftGain.gain.setTargetAtTime(0, t, 0.08);
        turboGain.gain.setTargetAtTime(0, t, 0.08);
        return;
      }

      const rpm = Math.max(0, Math.min(1, state.rpm || 0));
      const gear = state.gear || 1;
      const thr = state.throttle !== undefined ? state.throttle : (speed > 1 ? 0.8 : 0);

      // Dispara Turbo Flutter + estalo ao tirar o pé em alta rotação
      if (flutterCooldown > 0) flutterCooldown -= 0.016;
      if (prevThrottle > 0.5 && thr < 0.12 && rpm > 0.42 && speed > 16 && flutterCooldown <= 0) {
        flutterCooldown = 0.45;
        playTurboFlutter(0.85);
        playAntiLagCrackle(2);
      }
      prevThrottle = thr;

      // Corte de giro (rev-limiter) acima de 96% da rotação
      let limiterMul = 1.0;
      if (rpm > 0.96 && thr > 0.4) {
        revPhase += 0.016 * 16;
        limiterMul = Math.sin(revPhase * Math.PI * 2) > 0 ? 1.05 : 0.35;
      }

      if (sampleEngineReady && sampleEngineBus) {
        // --- MULTI-SAMPLE RALLY ENGINE CROSSFADE (equal-power) ---
        // Low band: 0.00..0.48
        const wLow = rpm < 0.48 ? Math.cos(Math.max(0, (rpm - 0.18) / 0.30) * Math.PI * 0.5) : 0;
        // Mid band: 0.22..0.82
        let wMid = 0;
        if (rpm >= 0.22 && rpm <= 0.82) {
          wMid = rpm < 0.50
            ? Math.sin(((rpm - 0.22) / 0.28) * Math.PI * 0.5)
            : Math.cos(((rpm - 0.50) / 0.32) * Math.PI * 0.5);
        }
        // High band: 0.56..1.00
        const wHigh = rpm > 0.56 ? Math.sin(Math.min(1, (rpm - 0.56) / 0.34) * Math.PI * 0.5) : 0;

        engLowGain.gain.setTargetAtTime(wLow * 0.92, t, 0.035);
        engMidGain.gain.setTargetAtTime(wMid * 0.95, t, 0.035);
        engHighGain.gain.setTargetAtTime(wHigh * 1.02, t, 0.035);

        const nitroPitch = state.nitroActive ? 0.12 : 0;
        engLowSrc.playbackRate.setTargetAtTime(Math.max(0.75, Math.min(1.38, 0.78 + rpm * 0.65 + nitroPitch)), t, 0.03);
        engMidSrc.playbackRate.setTargetAtTime(Math.max(0.72, Math.min(1.38, 0.72 + (rpm - 0.2) * 0.72 + nitroPitch)), t, 0.03);
        engHighSrc.playbackRate.setTargetAtTime(Math.max(0.78, Math.min(1.42, 0.80 + (rpm - 0.55) * 0.68 + nitroPitch)), t, 0.03);

        sampleEngineFilter.frequency.setTargetAtTime(1100 + thr * 2200 + rpm * 1500 + (state.nitroActive ? 800 : 0), t, 0.045);
        const sLoad = 0.20 + Math.min(0.36, speed * 0.003 + rpm * 0.16 + thr * 0.10 + (state.nitroActive ? 0.08 : 0));
        sampleEngineBus.gain.setTargetAtTime(sLoad * limiterMul, t, 0.035);

        // Abaixa totalmente o synth procedural de motor
        engineGain.gain.setTargetAtTime(0, t, 0.10);

        // Chiado sutil de câmbio sequencial WRC complementando os samples reais
        const whineFreq = 420 + speedNorm * 1950 + gear * 110;
        gearWhineOsc.frequency.setTargetAtTime(whineFreq, t, 0.035);
        gearWhineOsc2.frequency.setTargetAtTime(whineFreq * 1.98, t, 0.035);
        gearWhineFilt.frequency.setTargetAtTime(whineFreq * 1.15, t, 0.04);
        gearWhineGain.gain.setTargetAtTime(speed > 8 ? (0.004 + speedNorm * 0.014 * (0.5 + thr * 0.5)) : 0, t, 0.06);
      } else {
        // Fallback procedural 5-cilindros enquanto os samples baixam
        const freq = 66 + rpm * 138 + gear * 11 + (state.nitroActive ? 28 : 0);
        engSub.frequency.setTargetAtTime(freq * 0.5, t, 0.025);
        engMain.frequency.setTargetAtTime(freq, t, 0.025);
        engHarm.frequency.setTargetAtTime(freq * 2.0, t, 0.025);
        eng5Cyl.frequency.setTargetAtTime(freq * 2.5, t, 0.025);
        engCombFilter.frequency.setTargetAtTime(220 + rpm * 640 + thr * 180, t, 0.03);
        exhaustLow.frequency.setTargetAtTime(165 + rpm * 260 + thr * 90, t, 0.035);
        exhaustMid.frequency.setTargetAtTime(390 + rpm * 780 + (state.nitroActive ? 200 : 0), t, 0.035);
        exhaustRasp.frequency.setTargetAtTime(1120 + rpm * 1480 + thr * 280, t, 0.04);
        const loadGain = 0.095 + Math.min(0.24, speed * 0.0028 + rpm * 0.09 + thr * 0.06);
        engineGain.gain.setTargetAtTime(loadGain * limiterMul, t, 0.03);

        const whineFreq = 380 + speedNorm * 1950 + gear * 120;
        gearWhineOsc.frequency.setTargetAtTime(whineFreq, t, 0.035);
        gearWhineOsc2.frequency.setTargetAtTime(whineFreq * 1.98, t, 0.035);
        gearWhineFilt.frequency.setTargetAtTime(whineFreq * 1.15, t, 0.04);
        gearWhineGain.gain.setTargetAtTime(speed > 6 ? (0.012 + speedNorm * 0.042 * (0.55 + thr * 0.45)) : 0, t, 0.05);
      }

      // Turbo spool (sample real quando disponível)
      if (turboSampleSrc && turboSampleGain) {
        turboSampleSrc.playbackRate.setTargetAtTime(0.85 + rpm * 0.55 + (state.nitroActive ? 0.14 : 0), t, 0.04);
        const tVol = state.nitroActive ? 0.16 : (rpm > 0.25 ? Math.min(0.11, (rpm - 0.25) * 0.13 * (0.35 + thr * 0.65)) : 0);
        turboSampleGain.gain.setTargetAtTime(tVol, t, 0.05);
        turboGain.gain.setTargetAtTime(0, t, 0.08);
      } else {
        turboOsc.frequency.setTargetAtTime(1500 + rpm * 2800 + (state.nitroActive ? 520 : 0), t, 0.04);
        turboNoiseFilt.frequency.setTargetAtTime(2400 + rpm * 2200, t, 0.05);
        turboGain.gain.setTargetAtTime(state.nitroActive ? 0.065 : (rpm * 0.028 * (0.4 + thr * 0.6)), t, 0.05);
      }

      // Pneu / água / terra (gravel.mp3 real no off-road!)
      if (state.offRoad) {
        if (gravelSampleSrc && gravelSampleGain) {
          gravelSampleSrc.playbackRate.setTargetAtTime(0.82 + speedNorm * 0.42, t, 0.06);
          gravelSampleGain.gain.setTargetAtTime(Math.min(0.28, speedNorm * 0.26), t, 0.06);
          roadGain.gain.setTargetAtTime(0, t, 0.06);
        } else {
          roadFilter.frequency.setTargetAtTime(320 + speedNorm * 280, t, 0.07);
          roadFilter.Q.setTargetAtTime(0.7, t, 0.07);
          roadGain.gain.setTargetAtTime(speedNorm * 0.16, t, 0.06);
        }
      } else {
        if (gravelSampleGain) gravelSampleGain.gain.setTargetAtTime(0, t, 0.08);
        const wetBoost = state.inPuddle ? 1.7 : (currentBiome === 'alpine-snow' ? 1.25 : 1.0);
        roadFilter.frequency.setTargetAtTime(state.inPuddle ? 1680 : (currentBiome === 'alpine-snow' ? 680 + speedNorm * 420 : 920 + speedNorm * 560), t, 0.07);
        roadFilter.Q.setTargetAtTime(0.9, t, 0.07);
        roadGain.gain.setTargetAtTime(speedNorm * 0.085 * wetBoost, t, 0.06);
      }

      // Drift / cantada de pneu (tire-squeal.mp3 real!)
      const driftMag = Math.abs(state.driftAngle || 0);
      const driftActive = driftMag > 0.12 && speed > 10;
      const driftVol = driftActive ? Math.min(0.24, (driftMag - 0.12) * 0.62) : 0;
      if (squealSampleSrc && squealSampleGain) {
        squealSampleSrc.playbackRate.setTargetAtTime(0.92 + driftMag * 0.45, t, 0.05);
        squealSampleGain.gain.setTargetAtTime(driftVol, t, 0.05);
        driftGain.gain.setTargetAtTime(0, t, 0.05);
      } else {
        driftFilter.frequency.setTargetAtTime(currentBiome === 'alpine-snow' ? 920 + driftMag * 480 : 1480 + driftMag * 720, t, 0.05);
        driftGain.gain.setTargetAtTime(driftVol * 0.7, t, 0.05);
      }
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

  // Impacto metálico real (crash.mp3)
  function playImpact(intensity = 0.6) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const cr = samples['crash'];
    if (cr) {
      try {
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = cr;
        src.playbackRate.value = 0.88 + Math.random() * 0.24;
        const g = ctx.createGain();
        g.gain.value = Math.min(0.45, 0.16 + intensity * 0.28);
        src.connect(g).connect(master || ctx.destination);
        src.start(t);
        return;
      } catch {}
    }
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

  // Trovão real (thunder.mp3)
  function playThunder() {
    if (!ctx || muted || ctx.state !== 'running') return;
    const th = samples['thunder'];
    if (th) {
      try {
        const t = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = th;
        src.playbackRate.value = 0.85 + Math.random() * 0.23;
        const g = ctx.createGain();
        g.gain.value = 0.42;
        src.connect(g).connect(master || ctx.destination);
        src.start(t);
        return;
      } catch {}
    }
    if (!brownBuf) return;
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

  function setBiome(layout) {
    currentBiome = layout || 'coastal';
  }

  return {
    unlock, update, setMuted, toggleMute,
    isMuted: () => muted,
    getBiome: () => currentBiome,
    getLoadedSamples: () => [...loadedSampleNames],
    playBeep, playImpact, playFinish, playShiftPop,
    playTurboFlutter, playAntiLagCrackle, playCarPass,
    playFlyby, playThunder, playJump, setBiome
  };
}
