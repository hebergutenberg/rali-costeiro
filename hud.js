/* HUD AAA orientado a eventos: cluster SVG RPM/Nitro, minimapa ao vivo, placa WRC e delta de setor. */
function criarHudAAA() {
  const el = {
    speed: document.getElementById('hud-speed'),
    gear: document.getElementById('hud-gear'),
    rpmArc: document.getElementById('hud-rpm-arc'),
    nitroArc: document.getElementById('hud-nitro-arc'),
    shiftBar: document.getElementById('hud-shift-bar'),
    drift: document.getElementById('drift-badge'),
    draft: document.getElementById('draft-badge'),
    lensSpray: document.getElementById('lens-spray-fx'),
    posNum: document.getElementById('hud-pos-num'),
    posTotal: document.getElementById('hud-pos-total'),
    timer: document.getElementById('timer'),
    delta: document.getElementById('sector-delta'),
    distance: document.getElementById('distance'),
    progressBar: document.getElementById('progress-bar'),
    pacenote: document.getElementById('pacenote'),
    pacenoteGrade: document.getElementById('pacenote-grade'),
    pacenoteText: document.getElementById('pacenote-text'),
    pacenoteArrow: document.getElementById('pacenote-arrow-path'),
    mapPath: document.getElementById('hud-minimap-path'),
    mapRivals: document.getElementById('hud-minimap-rivals'),
    sectorToast: document.getElementById('sector-toast'),
    nitroFx: document.getElementById('nitro-fx'),
    hint: document.querySelector('.hint')
  };

  const RPM_LEN = 318.3;
  const NITRO_LEN = 198.0;
  const RIVAL_COLORS = ['#f1c94a', '#67c6de', '#e78067', '#95d48a'];

  // Cache de últimos valores emitidos para só tocar o DOM quando muda (event-driven)
  const last = {
    speed: -1,
    gear: -1,
    pos: -1,
    total: -1,
    drifting: null,
    drafting: null,
    lensSpray: null,
    nitroActive: null,
    redline: null,
    noteKey: '',
    distanceBucket: -1,
    timerStr: '',
    hintHidden: false,
    minimapTimer: 0,
    rpmOffset: -1,
    nitroOffset: -1,
    deltaTimer: 0,
    sectorTimer: 0,
    gearPopTimeout: 0
  };

  function fmtTime(ms) {
    const safe = Math.max(0, Math.floor(ms));
    const min = Math.floor(safe / 60000);
    const sec = Math.floor((safe % 60000) / 1000);
    const cs = Math.floor((safe % 1000) / 10);
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  function setRpm(rpm, nitroActive) {
    if (!el.rpmArc) return;
    const clamped = Math.max(0, Math.min(1, rpm || 0));
    const offset = RPM_LEN * (1 - clamped);
    if (Math.abs(offset - last.rpmOffset) > 0.4) {
      last.rpmOffset = offset;
      el.rpmArc.style.strokeDashoffset = offset.toFixed(1);
    }
    const redline = clamped > 0.82;
    const color = nitroActive ? '#32e6ff' : (redline ? '#ff3c2e' : (clamped > 0.62 ? '#ffbe20' : '#f4fbff'));
    el.rpmArc.style.stroke = color;
    if (last.redline !== redline) {
      last.redline = redline;
      el.rpmArc.classList.toggle('redline-pulse', redline);
      if (el.shiftBar) el.shiftBar.classList.toggle('redline-pulse', redline);
    }
    if (el.shiftBar) {
      const pips = el.shiftBar.children;
      const lit = Math.round(clamped * pips.length);
      for (let i = 0; i < pips.length; i++) {
        pips[i].classList.toggle('on', i < lit);
      }
    }
  }

  function setNitro(nitro, active) {
    if (el.nitroArc) {
      const norm = Math.max(0, Math.min(1, (nitro || 0) / 100));
      const offset = NITRO_LEN * (1 - norm);
      if (Math.abs(offset - last.nitroOffset) > 0.4) {
        last.nitroOffset = offset;
        el.nitroArc.style.strokeDashoffset = offset.toFixed(1);
      }
      el.nitroArc.classList.toggle('active', !!active);
    }
    if (last.nitroActive !== !!active) {
      last.nitroActive = !!active;
      if (el.nitroFx) el.nitroFx.classList.toggle('active', !!active);
    }
  }

  function updatePacenote(s, curvatureAt, hidden) {
    if (!el.pacenote) return;
    if (hidden) {
      if (last.noteKey !== 'NONE') {
        last.noteKey = 'NONE';
        el.pacenote.hidden = true;
      }
      return;
    }
    const c1 = curvatureAt(s + 45);
    const c2 = curvatureAt(s + 85);
    const c = Math.abs(c1) >= Math.abs(c2) ? c1 : c2;
    const mag = Math.abs(c);
    if (mag < 1.15) {
      if (last.noteKey !== 'NONE') {
        last.noteKey = 'NONE';
        el.pacenote.hidden = true;
      }
      return;
    }
    // Escala oficial de rali 1..6 (6 = leve, 1 = hairpin)
    const grade = mag > 3.6 ? 1 : mag > 2.9 ? 2 : mag > 2.25 ? 3 : mag > 1.75 ? 4 : mag > 1.38 ? 5 : 6;
    const isRight = c > 0;
    const noteKey = `${isRight ? 'R' : 'L'}${grade}`;
    if (last.noteKey === noteKey) return;
    last.noteKey = noteKey;

    const sevClass = grade <= 1 ? 'sev-1' : grade <= 2 ? 'sev-2' : grade <= 4 ? 'sev-3' : 'sev-5';
    el.pacenote.className = `pacenote ${sevClass} note-pop`;
    void el.pacenote.offsetWidth; // reinicia animação de pop
    el.pacenote.hidden = false;

    if (el.pacenoteGrade) el.pacenoteGrade.textContent = String(grade);
    if (el.pacenoteText) {
      const dir = isRight ? 'DIREITA' : 'ESQUERDA';
      const label = grade <= 1 ? 'HAIRPIN' : grade <= 2 ? 'FECHADA' : grade <= 4 ? 'MÉDIA' : 'RÁPIDA';
      el.pacenoteText.textContent = `${dir} · ${label}`;
    }
    if (el.pacenoteArrow) {
      // Vetor limpo da seta apontando na direção e severidade da curva
      const sx = isRight ? 1 : -1;
      let d;
      if (grade <= 1) {
        d = `M24 39 L24 19 Q24 11 ${24 + sx * 10} 11 Q${24 + sx * 14} 11 ${24 + sx * 14} 23 L${24 + sx * 14} 33 M${24 + sx * 9} 28 L${24 + sx * 14} 35 L${24 + sx * 19} 28`;
      } else if (grade <= 2) {
        d = `M22 39 L22 20 Q22 13 ${22 + sx * 13} 13 M${22 + sx * 8} 8 L${22 + sx * 16} 13 L${22 + sx * 8} 18`;
      } else if (grade <= 4) {
        d = `M24 39 L24 25 Q24 16 ${24 + sx * 12} 11 M${24 + sx * 5} 9 L${24 + sx * 14} 10 L${24 + sx * 10} 18`;
      } else {
        d = `M24 39 L24 26 Q24 18 ${24 + sx * 7} 10 M${24 + sx * 1} 13 L${24 + sx * 8} 8 L${24 + sx * 11} 16`;
      }
      el.pacenoteArrow.setAttribute('d', d);
    }
  }

  function updateMinimap(state, rivals, centerFn) {
    if (!el.mapPath || !centerFn) return;
    const s0 = state.s;
    const c0 = centerFn(s0);
    const c1 = centerFn(s0 + 1.5);
    const fx = c1.x - c0.x;
    const fz = c1.z - c0.z;
    const fl = Math.hypot(fx, fz) || 1;
    const ux = fx / fl, uz = fz / fl; // frente
    const rx = -uz, rz = ux;          // direita

    const scale = 0.42; // pixels por metro
    const ox = 60, oy = 96; // âncora do jogador no viewBox 120x120
    const proj = (px, pz) => {
      const dx = px - c0.x;
      const dz = pz - c0.z;
      const localRight = dx * rx + dz * rz;
      const localFwd = dx * ux + dz * uz;
      return [ox + localRight * scale, oy - localFwd * scale];
    };

    const pts = [];
    for (let ds = -28; ds <= 240; ds += 14) {
      const c = centerFn(Math.max(0, s0 + ds));
      const [x, y] = proj(c.x, c.z);
      pts.push(`${pts.length ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    el.mapPath.setAttribute('d', pts.join(' '));

    if (el.mapRivals) {
      let dots = '';
      for (let i = 0; i < rivals.length; i++) {
        const r = rivals[i];
        if (!r.active || !r.car || !r.car.visible) continue;
        const ds = r.s - s0;
        if (ds < -25 || ds > 235) continue;
        const rc = centerFn(r.s);
        const [x, y] = proj(rc.x, rc.z);
        const fill = RIVAL_COLORS[(i + 1) % RIVAL_COLORS.length];
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${fill}" stroke="#081421" stroke-width="1.2"/>`;
      }
      el.mapRivals.innerHTML = dots;
    }
  }

  function showSector(idx, timeMs, deltaMs = null) {
    if (el.sectorToast) {
      el.sectorToast.textContent = `SETOR ${idx} · ${fmtTime(timeMs)}`;
      el.sectorToast.hidden = false;
      last.sectorTimer = 2.2;
    }
    if (el.delta && deltaMs !== null && Number.isFinite(deltaMs)) {
      const ahead = deltaMs <= 0;
      const sign = ahead ? '-' : '+';
      el.delta.textContent = `${sign}${(Math.abs(deltaMs) / 1000).toFixed(2)}s`;
      el.delta.className = `sector-delta ${ahead ? 'ahead' : 'behind'}`;
      el.delta.hidden = false;
      last.deltaTimer = 3.2;
    }
  }

  function showToast(msg, duration = 2.0) {
    if (el.sectorToast) {
      el.sectorToast.textContent = msg;
      el.sectorToast.hidden = false;
      last.sectorTimer = duration;
    }
  }

  function reset() {
    last.speed = -1; last.gear = -1; last.pos = -1; last.total = -1;
    last.drifting = null; last.drafting = null; last.lensSpray = null; last.nitroActive = null; last.redline = null;
    last.noteKey = ''; last.distanceBucket = -1; last.timerStr = '';
    last.hintHidden = false; last.minimapTimer = 0;
    last.deltaTimer = 0; last.sectorTimer = 0;
    if (el.hint) el.hint.classList.remove('hint-hidden');
    if (el.delta) el.delta.hidden = true;
    if (el.sectorToast) el.sectorToast.hidden = true;
    if (el.pacenote) el.pacenote.hidden = true;
    if (el.draft) el.draft.hidden = true;
    if (el.lensSpray) el.lensSpray.classList.remove('active');
    if (el.nitroFx) el.nitroFx.classList.remove('active');
    setRpm(0, false);
    setNitro(40, false);
  }

  function update(state, rivals, info, dt) {
    if (state.menu) return;

    // Velocímetro
    const kmh = Math.round((state.speed || 0) * 3.6);
    if (kmh !== last.speed) {
      last.speed = kmh;
      if (el.speed) el.speed.textContent = String(kmh);
    }

    // Marcha com pop animado apenas quando troca
    const gear = state.gear || 1;
    if (gear !== last.gear) {
      const hadGear = last.gear !== -1;
      last.gear = gear;
      if (el.gear) {
        el.gear.textContent = String(gear);
        if (hadGear) {
          el.gear.classList.remove('gear-pop');
          void el.gear.offsetWidth;
          el.gear.classList.add('gear-pop');
        }
      }
    }

    setRpm(state.rpm || 0, state.nitroActive);
    setNitro(state.nitro ?? 40, state.nitroActive);

    // Badge de Drift, Vácuo e gotículas na lente
    if (last.drifting !== !!state.drifting) {
      last.drifting = !!state.drifting;
      if (el.drift) el.drift.hidden = !state.drifting;
    }
    if (last.drafting !== !!state.drafting) {
      last.drafting = !!state.drafting;
      if (el.draft) el.draft.hidden = !state.drafting;
    }
    const showLens = !!(state.drafting || (state.inPuddle && (state.speed || 0) > 20));
    if (last.lensSpray !== showLens) {
      last.lensSpray = showLens;
      if (el.lensSpray) el.lensSpray.classList.toggle('active', showLens);
    }

    // Posição
    const total = state.online ? 1 + rivals.filter(r => r.active).length : 4;
    const pos = 1 + rivals.filter(r => r.active && r.s >= state.s).length;
    if (pos !== last.pos || total !== last.total) {
      last.pos = pos;
      last.total = total;
      if (el.posNum) el.posNum.textContent = `${pos}º`;
      if (el.posTotal) el.posTotal.textContent = `/ ${total}`;
    }

    // Cronômetro
    const tStr = fmtTime(state.raceTimeMs || 0);
    if (tStr !== last.timerStr) {
      last.timerStr = tStr;
      if (el.timer) {
        const [mmss, cs] = tStr.split('.');
        el.timer.innerHTML = `${mmss}<em>.${cs}</em>`;
      }
    }

    // Progresso (atualiza a cada 1 metro)
    const dist = Math.floor(state.s || 0);
    if (dist !== last.distanceBucket) {
      last.distanceBucket = dist;
      if (el.distance) el.distance.textContent = `${dist.toLocaleString('pt-BR')} / ${info.length.toLocaleString('pt-BR')} m`;
      if (el.progressBar) el.progressBar.style.width = `${Math.min(100, (state.s / info.length) * 100).toFixed(2)}%`;
    }

    // Pace note WRC
    updatePacenote(state.s, info.curvatureAt, state.finished || state.waiting);

    // Minimapa (~10 Hz no mobile, ~20 Hz no PC para economia de CPU/DOM)
    last.minimapTimer -= dt;
    if (last.minimapTimer <= 0) {
      last.minimapTimer = window.RALI_MOBILE ? 0.10 : 0.05;
      updateMinimap(state, rivals, info.center);
    }

    // Timers de toasts
    if (last.sectorTimer > 0) {
      last.sectorTimer -= dt;
      if (last.sectorTimer <= 0 && el.sectorToast) el.sectorToast.hidden = true;
    }
    if (last.deltaTimer > 0) {
      last.deltaTimer -= dt;
      if (last.deltaTimer <= 0 && el.delta) el.delta.hidden = true;
    }

    // Auto-fade da legenda de controles após 5s de corrida
    if (!last.hintHidden && state.raceTimeMs > 5000) {
      last.hintHidden = true;
      if (el.hint) el.hint.classList.add('hint-hidden');
    }
  }

  return { update, showSector, showToast, reset, fmtTime };
}
