/* ==========================================================================
   Colour Studio — a 2D canvas mosaic globe
   Tiles are projected from a sphere every frame, so the globe spins.
   Changing colourway / pattern ripples the new colours across the tiles.
   ========================================================================== */
(function () {
  const W = window.WOI;
  const canvas = document.getElementById('studio-canvas');
  if (!canvas || !W) return;

  const g = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LAT = 1.3;                 // globe is open above/below this latitude
  const ROWS = 42, COLS = 92;
  const state = {
    palette: W.palettes[0],
    pattern: 'rosette',
    size: 10,
    style: 'pendant',
    rot: 0,
    spin: 0.35,
    R: 0, Rtarget: 0,
    cy: 0, cyTarget: 0,
    glow: W.hexToRgb(W.palettes[0].colors[0]),
    glowTarget: W.hexToRgb(W.palettes[0].colors[0])
  };

  const rand = W.rng(42);
  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const lat0 = -LAT + (2 * LAT * r) / ROWS;
      const lat1 = -LAT + (2 * LAT * (r + 1)) / ROWS;
      const t = {
        lat0, lat1,
        lon0: (c / COLS) * Math.PI * 2,
        lon1: ((c + 1) / COLS) * Math.PI * 2,
        u: (c + 0.5) / COLS,
        v: ((lat0 + lat1) / 2) / LAT,
        shade: 0.8 + rand() * 0.32,
        jit: Array.from({ length: 8 }, () => (rand() - 0.5) * 0.18),
        from: [0, 0, 0], to: [0, 0, 0], t0: 0, dur: 1
      };
      tiles.push(t);
    }
  }

  function targetColor(t) {
    const rgb = W.hexToRgb(state.palette.colors[W.patternIndex(state.pattern, t.u, t.v)]);
    return rgb.map(x => Math.min(255, x * t.shade));
  }
  function currentColor(t, now) {
    const k = Math.min(1, Math.max(0, (now - t.t0) / t.dur));
    const e = 1 - Math.pow(1 - k, 3);
    return [0, 1, 2].map(i => t.from[i] + (t.to[i] - t.from[i]) * e);
  }

  function recolor(animate) {
    const now = performance.now();
    tiles.forEach(t => {
      t.from = animate ? currentColor(t, now) : targetColor(t);
      t.to = targetColor(t);
      // ripple outward from the point of the globe facing the viewer
      const lonMid = (t.lon0 + t.lon1) / 2 + state.rot;
      const latMid = (t.lat0 + t.lat1) / 2;
      const d = Math.acos(Math.max(-1, Math.min(1, Math.cos(latMid) * Math.cos(lonMid))));
      t.t0 = now + (animate ? d * 380 + Math.random() * 90 : 0);
      t.dur = animate ? 420 : 1;
    });
    state.glowTarget = W.hexToRgb(state.palette.colors[0]);
  }

  let cssW = 0, cssH = 0, dpr = 1;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = rect.width; cssH = rect.height;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    setGeometry(true);
  }
  function setGeometry(instant) {
    const S = Math.min(cssW, cssH);
    const k = state.size === 6 ? 0.25 : state.size === 14 ? 0.37 : 0.31;
    state.Rtarget = S * k;
    state.cyTarget = cssH * (state.style === 'table' ? 0.42 : 0.53);
    if (instant) { state.R = state.Rtarget; state.cy = state.cyTarget; }
  }

  function brassGrad(x0, x1, y) {
    const gr = g.createLinearGradient(x0, y, x1, y);
    gr.addColorStop(0, '#5a3f1c');
    gr.addColorStop(0.35, '#e3bb73');
    gr.addColorStop(0.55, '#b7863f');
    gr.addColorStop(1, '#4a3317');
    return gr;
  }

  function draw(now) {
    const cx = cssW / 2, cy = state.cy, R = state.R;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cssW, cssH);

    // glow
    state.glow = state.glow.map((c, i) => c + (state.glowTarget[i] - c) * 0.06);
    const [gr, gg, gb] = state.glow.map(x => x | 0);
    const hr = Math.min(R * 1.75, cx, cssH - cy, cy);
    const halo = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, Math.max(hr, R * 1.05));
    halo.addColorStop(0, `rgba(${gr},${gg},${gb},0.5)`);
    halo.addColorStop(0.6, `rgba(${gr},${gg},${gb},0.12)`);
    halo.addColorStop(1, `rgba(${gr},${gg},${gb},0)`);
    g.fillStyle = halo;
    g.fillRect(0, 0, cssW, cssH);

    // dark body behind tiles (grout)
    g.fillStyle = '#140d07';
    g.beginPath();
    g.ellipse(cx, cy, R * 1.005, R * Math.sin(LAT) * 1.01, 0, 0, Math.PI * 2);
    g.fill();

    // tiles
    const P = (lat, lon) => [cx + R * Math.cos(lat) * Math.sin(lon), cy - R * Math.sin(lat)];
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      const l0 = t.lon0 + state.rot, l1 = t.lon1 + state.rot;
      const lm = (l0 + l1) / 2, am = (t.lat0 + t.lat1) / 2;
      const facing = Math.cos(am) * Math.cos(lm);
      if (facing < 0.04) continue;
      const pts = [P(t.lat0, l0), P(t.lat0, l1), P(t.lat1, l1), P(t.lat1, l0)];
      const mx = (pts[0][0] + pts[2][0]) / 2, my = (pts[0][1] + pts[2][1]) / 2;
      const shrink = 0.8;
      const col = currentColor(t, now);
      const light = 0.38 + 0.85 * facing;
      g.fillStyle = `rgb(${Math.min(255, col[0] * light) | 0},${Math.min(255, col[1] * light) | 0},${Math.min(255, col[2] * light) | 0})`;
      g.beginPath();
      for (let p = 0; p < 4; p++) {
        const x = mx + (pts[p][0] - mx) * shrink + t.jit[p * 2] * (R / 60);
        const y = my + (pts[p][1] - my) * shrink + t.jit[p * 2 + 1] * (R / 60);
        p ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
      g.fill();
    }

    // light from the bulb inside, shining through the glass
    g.globalCompositeOperation = 'lighter';
    const inner = g.createRadialGradient(cx, cy + R * 0.1, 0, cx, cy, R);
    inner.addColorStop(0, 'rgba(255,190,110,0.28)');
    inner.addColorStop(0.6, 'rgba(255,170,90,0.08)');
    inner.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = inner;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';

    // glass sheen
    const sheen = g.createRadialGradient(cx - R * 0.35, cy - R * 0.45, 0, cx - R * 0.35, cy - R * 0.45, R * 0.9);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();

    // fittings
    const topY = cy - R * Math.sin(LAT);
    const ringR = R * Math.cos(LAT) * 1.25;
    const botY = cy + R * Math.sin(LAT);

    if (state.style === 'pendant') {
      g.strokeStyle = '#6d5128';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx, 0);
      g.lineTo(cx, topY - R * 0.28);
      g.stroke();
    }
    // cap
    g.fillStyle = brassGrad(cx - ringR, cx + ringR, topY);
    g.beginPath();
    g.moveTo(cx - ringR, topY + 2);
    g.quadraticCurveTo(cx - ringR * 0.9, topY - R * 0.16, cx - R * 0.06, topY - R * 0.2);
    g.lineTo(cx - R * 0.03, topY - R * 0.3);
    g.lineTo(cx + R * 0.03, topY - R * 0.3);
    g.lineTo(cx + R * 0.06, topY - R * 0.2);
    g.quadraticCurveTo(cx + ringR * 0.9, topY - R * 0.16, cx + ringR, topY + 2);
    g.closePath();
    g.fill();
    // bottom finial
    g.fillStyle = brassGrad(cx - ringR, cx + ringR, botY);
    g.beginPath();
    g.moveTo(cx - ringR * 0.85, botY - 2);
    g.quadraticCurveTo(cx - ringR * 0.6, botY + R * 0.14, cx, botY + R * 0.16);
    g.quadraticCurveTo(cx + ringR * 0.6, botY + R * 0.14, cx + ringR * 0.85, botY - 2);
    g.closePath();
    g.fill();

    if (state.style === 'table') {
      const baseY = Math.min(cssH - 12, botY + R * 1.15);
      g.fillStyle = brassGrad(cx - R * 0.08, cx + R * 0.08, botY);
      g.fillRect(cx - R * 0.035, botY + R * 0.14, R * 0.07, baseY - botY - R * 0.24);
      // knots
      [0.35, 0.65].forEach(f => {
        const y = botY + R * 0.14 + (baseY - botY - R * 0.24) * f;
        g.beginPath();
        g.ellipse(cx, y, R * 0.08, R * 0.045, 0, 0, Math.PI * 2);
        g.fill();
      });
      g.fillStyle = brassGrad(cx - R * 0.55, cx + R * 0.55, baseY);
      g.beginPath();
      g.moveTo(cx - R * 0.12, baseY - R * 0.12);
      g.quadraticCurveTo(cx - R * 0.5, baseY - R * 0.06, cx - R * 0.55, baseY);
      g.lineTo(cx + R * 0.55, baseY);
      g.quadraticCurveTo(cx + R * 0.5, baseY - R * 0.06, cx + R * 0.12, baseY - R * 0.12);
      g.closePath();
      g.fill();
    }
  }

  // ---- spin & drag -------------------------------------------------------
  let dragging = false, lastX = 0, vel = 0;
  canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    vel = dx * 0.012;
    state.rot += vel;
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  let running = false, last = performance.now();
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!dragging) {
      vel *= 0.94;
      state.rot += vel + (reduced ? 0 : state.spin * dt);
    }
    state.R += (state.Rtarget - state.R) * Math.min(1, dt * 7);
    state.cy += (state.cyTarget - state.cy) * Math.min(1, dt * 7);
    draw(now);
    requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    else if (!e.isIntersecting) running = false;
  }).observe(canvas);

  // ---- controls ----------------------------------------------------------
  const sw = document.querySelector('[data-swatches]');
  const nameEl = document.querySelector('[data-studio-name]');
  const summary = document.querySelector('[data-studio-summary]');
  const glowEl = document.querySelector('[data-studio-glow]');

  W.palettes.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (i === 0 ? ' is-active' : '');
    b.setAttribute('aria-label', p.name);
    b.title = p.name;
    b.style.setProperty('--sw', `conic-gradient(${p.colors[0]} 0 30%, ${p.colors[1]} 0 50%, ${p.colors[2]} 0 68%, ${p.colors[3]} 0 88%, ${p.colors[4]} 0)`);
    b.addEventListener('click', () => {
      sw.querySelectorAll('.swatch').forEach(s => s.classList.remove('is-active'));
      b.classList.add('is-active');
      state.palette = p;
      recolor(true);
      update();
    });
    sw.appendChild(b);
  });

  document.querySelectorAll('[data-seg]').forEach(seg => {
    const key = seg.dataset.seg;
    seg.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        seg.querySelectorAll('button').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const v = btn.dataset.value;
        if (key === 'pattern') { state.pattern = v; recolor(true); }
        if (key === 'size') { state.size = +v; setGeometry(false); }
        if (key === 'style') { state.style = v; setGeometry(false); }
        update();
      });
    });
  });

  function update() {
    const pat = state.pattern[0].toUpperCase() + state.pattern.slice(1);
    if (nameEl) nameEl.textContent = state.palette.name;
    if (summary) summary.textContent = `${state.palette.name} · ${pat} · ${state.size}″ ${state.style}`;
    if (glowEl) glowEl.style.setProperty('--glow', state.palette.colors[0]);
    if (window.gsap && nameEl) gsap.fromTo(nameEl, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
  }

  window.addEventListener('resize', resize);
  resize();
  recolor(false);
  update();
})();
