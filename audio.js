/* Áudio procedural via Web Audio API: motor com 5 marchas, spray, drift, turbo e SFX. */
function criarAudioRali() {
  let ctx = null;
  let master = null;
  let engineOsc1 = null, engineOsc2 = null, engineFilter = null, engineGain = null;
  let turboOsc = null, turboGain = null;
  let roadNoise = null, roadFilter = null, roadGain = null;
  let driftNoise = null, driftFilter = null, driftGain = null;
  let initialized = false;
  let muted = localStorage.getItem('rali-muted') === '1';

  function createNoiseBuffer(audioCtx) {
    const size = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (initialized) return;
      initialized = true;

      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.32;
      master.connect(ctx.destination);

      // Motor: sawtooth + triangle em filtro passa-baixa
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 260;
      engineFilter.Q.value = 3.2;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0;

      engineOsc1 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc1.frequency.value = 62;

      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'triangle';
      engineOsc2.frequency.value = 31;

      engineOsc1.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOsc1.start();
      engineOsc2.start();

      // Assobio suave do turbo no Nitro
      turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 920;
      turboGain = ctx.createGain();
      turboGain.gain.value = 0;
      turboOsc.connect(turboGain);
      turboGain.connect(master);
      turboOsc.start();

      const noiseBuf = createNoiseBuffer(ctx);

      // Ruído de spray na água / asfalto / terra
      roadNoise = ctx.createBufferSource();
      roadNoise.buffer = noiseBuf;
      roadNoise.loop = true;
      roadFilter = ctx.createBiquadFilter();
      roadFilter.type = 'bandpass';
      roadFilter.frequency.value = 1100;
      roadFilter.Q.value = 0.8;
      roadGain = ctx.createGain();
      roadGain.gain.value = 0;
      roadNoise.connect(roadFilter);
      roadFilter.connect(roadGain);
      roadGain.connect(master);
      roadNoise.start();

      // Chiado sutil de drift
      driftNoise = ctx.createBufferSource();
      driftNoise.buffer = noiseBuf;
      driftNoise.loop = true;
      driftFilter = ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.value = 1650;
      driftFilter.Q.value = 5.5;
      driftGain = ctx.createGain();
      driftGain.gain.value = 0;
      driftNoise.connect(driftFilter);
      driftFilter.connect(driftGain);
      driftGain.connect(master);
      driftNoise.start();
    } catch {
      // Silencioso em ambientes sem suporte ou bloqueados
    }
  }

  function setMuted(val) {
    muted = !!val;
    try { localStorage.setItem('rali-muted', muted ? '1' : '0'); } catch {}
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.32, ctx.currentTime, 0.04);
    }
  }

  function toggleMute() {
    setMuted(!muted);
    return muted;
  }

  function update(state, active) {
    if (!ctx || !initialized || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      if (!active || muted) {
        engineGain.gain.setTargetAtTime(0, t, 0.08);
        roadGain.gain.setTargetAtTime(0, t, 0.08);
        driftGain.gain.setTargetAtTime(0, t, 0.08);
        turboGain.gain.setTargetAtTime(0, t, 0.08);
        return;
      }
      const speed = Math.max(0, state.speed || 0);
      const rpm = Math.max(0, Math.min(1, state.rpm || 0));
      const baseHz = 54 + rpm * 108 + (state.gear || 1) * 8 + (state.nitroActive ? 22 : 0);
      engineOsc1.frequency.setTargetAtTime(baseHz, t, 0.04);
      engineOsc2.frequency.setTargetAtTime(baseHz * 0.5, t, 0.04);
      engineFilter.frequency.setTargetAtTime(220 + rpm * 680 + (state.nitroActive ? 350 : 0), t, 0.05);
      engineGain.gain.setTargetAtTime(0.08 + Math.min(0.16, speed * 0.0045), t, 0.06);

      turboOsc.frequency.setTargetAtTime(840 + rpm * 620, t, 0.05);
      turboGain.gain.setTargetAtTime(state.nitroActive ? 0.045 : 0, t, 0.06);

      const speedNorm = Math.min(1, speed / 32);
      if (state.offRoad) {
        roadFilter.frequency.setTargetAtTime(340 + speedNorm * 260, t, 0.07);
        roadFilter.Q.setTargetAtTime(0.7, t, 0.07);
        roadGain.gain.setTargetAtTime(speedNorm * 0.14, t, 0.06);
      } else {
        const wetBoost = state.inPuddle ? 1.55 : 1.0;
        roadFilter.frequency.setTargetAtTime(state.inPuddle ? 1550 : 980 + speedNorm * 520, t, 0.07);
        roadFilter.Q.setTargetAtTime(0.9, t, 0.07);
        roadGain.gain.setTargetAtTime(speedNorm * 0.085 * wetBoost, t, 0.06);
      }

      const driftMag = Math.abs(state.driftAngle || 0);
      const driftVol = driftMag > 0.13 && speed > 10 ? Math.min(0.11, (driftMag - 0.13) * 0.36) : 0;
      driftFilter.frequency.setTargetAtTime(1450 + driftMag * 680, t, 0.05);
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
      osc.connect(g);
      g.connect(master || ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch {}
  }

  function playImpact(intensity = 0.6) {
    if (!ctx || muted || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(125, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.14);
      g.gain.setValueAtTime(Math.min(0.28, 0.12 + intensity * 0.16), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(master || ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    } catch {}
  }

  function playFinish() {
    if (!ctx || muted || ctx.state !== 'running') return;
    playBeep(523.25, 0.14, 0.14);
    setTimeout(() => playBeep(659.25, 0.14, 0.14), 120);
    setTimeout(() => playBeep(783.99, 0.28, 0.18), 240);
  }

  return {
    unlock,
    update,
    setMuted,
    toggleMute,
    isMuted: () => muted,
    playBeep,
    playImpact,
    playFinish
  };
}
