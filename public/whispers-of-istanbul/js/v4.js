/* ==========================================================================
   V4 — "Night Bazaar"
   1. Flight: scroll flies the camera through a festival of real lamp cut-outs.
      Four featured lamps are "stops" with a shoppable card. Fast scrolling
      widens the lens (warp) and fills the speed bar.
   2. Deck: bestsellers stacked like cards, dealt off one per scroll step.
   3. Count-up numbers.
   4. Paint with light: a triangle-mosaic wall lit by the cursor.
   ========================================================================== */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 899px)').matches;
  const shop = window.WOI_SHOP;
  const cat = window.WOI_CATALOG;
  const byId = id => cat.find(p => p.id === id);
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(el, { duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  // intro
  gsap.from('.fly__title .ln > span', { yPercent: 115, skewY: 8, duration: 1.3, ease: 'expo.out', stagger: 0.12, delay: 0.3 });
  gsap.from('.fly__kicker, .fly__cue, .nb-head', { opacity: 0, y: 20, duration: 1, stagger: 0.1, delay: 0.7 });

  /* ======================================================================
     1. FLIGHT
     ====================================================================== */
  const fly = $('.fly');
  const STOPS = ['tower-gold', 'crescent', 'tower-blue', 'cluster-5'].map(byId);
  const STOP_Z = [-24, -48, -72, -96];
  const STOP_X = [3.2, -3.2, 3.2, -3.0];
  const stopEls = $$('[data-stop]');
  stopEls.forEach((el, i) => {
    const p = STOPS[i];
    el.classList.add(STOP_X[i] > 0 ? 'stop--l' : 'stop--r');   // card sits opposite the lamp
    el.innerHTML = `<span class="stop__n">STOP 0${i + 1} / 04</span><h3>${p.title}</h3><p>${p.variant} · handmade glass mosaic</p>
      <div class="stop__row"><b>${shop.money(p.price)}</b><button class="nb-btn" data-add="${p.id}">Add to cart</button></div>`;
  });
  fly.addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (b) shop.add(byId(b.dataset.add), b);
  });

  const flight = { p: 0, vel: 0 };
  const hudKm = $('[data-hud-km]'), hudSpeed = $('[data-hud-speed]');
  const intro = $('[data-fly-intro]'), end = $('[data-fly-end]');

  ScrollTrigger.create({
    trigger: fly, start: 'top top', end: '+=520%', pin: true, scrub: 1,
    onUpdate: s => {
      flight.p = s.progress;
      flight.vel = s.getVelocity();
      gsap.set(intro, { autoAlpha: 1 - gsap.utils.clamp(0, 1, s.progress / 0.07), y: -s.progress * 400 });
      const e = gsap.utils.clamp(0, 1, (s.progress - 0.9) / 0.07);
      gsap.set(end, { autoAlpha: e, scale: 0.92 + e * 0.08 });
      hudKm.textContent = (s.progress * 120).toFixed(1);
    }
  });

  (async () => {
    let THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
    try {
      THREE = await import('three');
      ({ EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js'));
      ({ RenderPass } = await import('three/addons/postprocessing/RenderPass.js'));
      ({ UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js'));
      ({ OutputPass } = await import('three/addons/postprocessing/OutputPass.js'));
    } catch (e) { return; }
    const canvas = $('#fly-canvas');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true }); } catch (e) { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#0d0918', 18, 60);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);

    const loader = new THREE.TextureLoader();
    const tex = {};
    await Promise.all(cat.map(async p => {
      const t = await loader.loadAsync(p.cut);
      t.colorSpace = THREE.SRGBColorSpace;
      tex[p.id] = t;
    }));

    const rnd = window.WOI.rng(7);
    const addSprite = (p, x, y, z, h) => {
      const t = tex[p.id];
      const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: true });
      const s = new THREE.Sprite(m);
      s.scale.set(h * t.image.width / t.image.height, h, 1);
      s.position.set(x, y, z);
      s.userData = { baseY: y, ph: rnd() * 6.28, sp: 0.4 + rnd() * 0.6 };
      scene.add(s);
      return s;
    };

    // the festival: lamps everywhere except a clear corridor for the camera
    const COUNT = mobile ? 130 : 250;
    const field = [];
    for (let i = 0; i < COUNT; i++) {
      const p = cat[Math.floor(rnd() * cat.length)];
      let x = (rnd() - 0.5) * 34, y = (rnd() - 0.5) * 16 + (p.hang ? 3 : -1);
      if (Math.abs(x) < 2.8 && Math.abs(y) < 2.4) x += Math.sign(x || 1) * 3.4;
      const z = 8 - rnd() * 130;
      field.push(addSprite(p, x, y, z, 1.3 + rnd() * 1.9));
    }
    const stops = STOPS.map((p, i) => addSprite(p, STOP_X[i], p.hang ? 0.6 : -0.4, STOP_Z[i], p.hang ? 4.2 : 3.2));

    // bokeh dust
    const dotTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    const DOTS = mobile ? 350 : 700;
    const pos = new Float32Array(DOTS * 3), col = new Float32Array(DOTS * 3);
    const pal = ['#ffc43d', '#ff7a2f', '#2ad1c0', '#ff4f7b', '#7aa2ff'].map(c => new THREE.Color(c));
    for (let i = 0; i < DOTS; i++) {
      pos[i * 3] = (rnd() - 0.5) * 40; pos[i * 3 + 1] = (rnd() - 0.5) * 22; pos[i * 3 + 2] = 10 - rnd() * 140;
      const c = pal[Math.floor(rnd() * pal.length)];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.35, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.55, 0.55));
    composer.addPass(new OutputPass());

    const resize = () => {
      const w = fly.clientWidth, h = fly.clientHeight;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    addEventListener('resize', resize);

    const mouse = { x: 0, y: 0 };
    addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(fly);
    const clock = new THREE.Clock();
    let fov = 55, roll = 0;
    gsap.ticker.add((time, deltaMs) => {
      if (!visible) return;
      const t = clock.getElapsedTime();
      const dt = Math.min(deltaMs, 1000) / 1000;
      const k = n => 1 - Math.exp(-dt * n);           // frame-rate independent easing
      const p = flight.p;
      const z = 12 - p * 116;
      camera.position.z += (z - camera.position.z) * k(7);
      camera.position.x += (Math.sin(p * 7) * 0.9 + mouse.x * 1.6 - camera.position.x) * k(3.5);
      camera.position.y += (Math.cos(p * 5) * 0.4 - mouse.y * 1.0 - camera.position.y) * k(3.5);
      const speed = gsap.utils.clamp(0, 1, Math.abs(flight.vel) / 4000);
      flight.vel *= Math.exp(-dt * 5);
      fov += ((reduced ? 55 : 55 + speed * 28) - fov) * k(5);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      roll += ((reduced ? 0 : mouse.x * -0.12 + Math.sin(t * 0.4) * 0.02) - roll) * 0.05;
      camera.rotation.set(-mouse.y * 0.08, -mouse.x * 0.12, roll);
      hudSpeed.style.transform = `scaleX(${speed})`;

      field.forEach(s => { s.position.y = s.userData.baseY + Math.sin(t * s.userData.sp + s.userData.ph) * 0.25; });

      // product stops: show the card while the lamp is just ahead
      stops.forEach((s, i) => {
        s.position.y += Math.sin(t * 1.2 + i) * 0.003;
        const d = camera.position.z - s.position.z;
        const o = gsap.utils.clamp(0, 1, 1 - Math.abs(d - 7.5) / 4.5);
        const el = stopEls[i];
        el.style.opacity = o;
        el.style.visibility = o > 0.02 ? 'visible' : 'hidden';
        el.style.transform = mobile ? `translateX(-50%) scale(${0.9 + o * 0.1})` : `translateY(-50%) scale(${0.9 + o * 0.1})`;
      });
      composer.render();
    });
  })();

  /* ======================================================================
     2. DECK
     ====================================================================== */
  const deckIds = ['tower-gold', 'crescent', 'tower-blue', 'jug', 'tower-silver', 'minaret'];
  const deckEl = $('[data-deck]');
  deckEl.innerHTML = deckIds.map((id, i) => {
    const p = byId(id);
    return `<article class="card4" style="--g:${p.glow}; z-index:${deckIds.length - i}">
      <div class="card4__img"><img src="${p.cut}" alt="${p.title}"></div>
      <div class="card4__meta"><h3>${p.title}</h3><b>${shop.money(p.price)}</b><p>${p.variant}</p><button class="nb-btn" data-add="${p.id}">Add +</button></div>
    </article>`;
  }).join('');
  const cards = $$('.card4', deckEl);
  const N = cards.length;
  $('[data-deck-n]').textContent = String(N).padStart(2, '0');
  const layout = k => ({ y: k * 14, scale: 1 - k * 0.045, rotate: k === 0 ? 0 : (k % 2 ? 3 : -3) * Math.min(k, 2), opacity: k > 3 ? 0 : 1 });
  cards.forEach((c, i) => gsap.set(c, layout(i)));
  const dtl = gsap.timeline({
    scrollTrigger: {
      trigger: '.deck', start: 'top top', end: '+=' + (N - 1) * 75 + '%', pin: true, scrub: 0.7,
      onUpdate: s => { $('[data-deck-i]').textContent = String(Math.min(N, Math.round(s.progress * (N - 1)) + 1)).padStart(2, '0'); }
    }
  });
  for (let i = 0; i < N - 1; i++) {
    dtl.to(cards[i], { xPercent: i % 2 ? 140 : -140, yPercent: -25, rotate: i % 2 ? 28 : -28, opacity: 0, duration: 1, ease: 'power2.in' }, i);
    cards.slice(i + 1).forEach((c, k) => dtl.to(c, { ...layout(k), duration: 1, ease: 'power2.out' }, i));
  }
  deckEl.addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (b) shop.add(byId(b.dataset.add), b.closest('.card4').querySelector('img'));
  });

  /* ======================================================================
     3. NUMBERS
     ====================================================================== */
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count, suf = el.dataset.suffix || '';
    const o = { v: to > 1000 ? 1900 : 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 2, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } })
    });
  });

  /* ======================================================================
     4. PAINT WITH LIGHT — triangle mosaic lit by the cursor
     ====================================================================== */
  const paint = $('.paint');
  const pc = $('#paint-canvas');
  const g = pc.getContext('2d');
  const W = window.WOI;
  let palIdx = 0;
  let tiles = [], cw = 0, ch = 0, dpr = 1;
  function buildTiles() {
    dpr = Math.min(devicePixelRatio, 2);
    cw = paint.clientWidth; ch = paint.clientHeight;
    pc.width = cw * dpr; pc.height = ch * dpr;
    const s = cw < 700 ? 34 : 44, h = s * Math.sqrt(3) / 2, gap = 1.6;
    const rand = W.rng(3);
    tiles = [];
    for (let r = -1; r * h < ch + h; r++) {
      for (let c = -1; c * s / 2 < cw + s; c++) {
        const x = c * s / 2, y = r * h, up = (r + c) % 2 === 0;
        const v = up ? [[x, y + h], [x + s / 2, y], [x + s, y + h]] : [[x, y], [x + s, y], [x + s / 2, y + h]];
        const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cy = (v[0][1] + v[1][1] + v[2][1]) / 3;
        const shrunk = v.map(([px, py]) => [cx + (px - cx) * (1 - gap * 2 / s), cy + (py - cy) * (1 - gap * 2 / s)]);
        tiles.push({ v: shrunk, cx, cy, e: 0, k: Math.floor(rand() * 5), base: 14 + rand() * 10 });
      }
    }
  }
  buildTiles();
  addEventListener('resize', buildTiles);

  const pals = $('[data-pals]');
  pals.innerHTML = W.palettes.slice(0, 6).map((p, i) => `<button aria-label="${p.name}" class="${i ? '' : 'is-on'}" style="--sw:conic-gradient(${p.colors.join(',')})"></button>`).join('');
  const setPal = i => { palIdx = i; $$('button', pals).forEach((b, n) => b.classList.toggle('is-on', n === i)); tiles.forEach(t => { if (t.e > 0.1) t.e = Math.min(1, t.e + 0.3); }); };
  $$('button', pals).forEach((b, i) => b.addEventListener('click', () => setPal(i)));
  pc.addEventListener('click', () => setPal((palIdx + 1) % 6));

  const brush = { x: -999, y: -999, active: false, last: 0 };
  paint.addEventListener('pointermove', e => {
    const r = paint.getBoundingClientRect();
    brush.x = e.clientX - r.left; brush.y = e.clientY - r.top; brush.active = true; brush.last = performance.now();
  });
  paint.addEventListener('pointerleave', () => { brush.active = false; });

  let paintOn = false;
  new IntersectionObserver(([e]) => { paintOn = e.isIntersecting; }).observe(paint);
  const rgbCache = {};
  const rgb = h => rgbCache[h] || (rgbCache[h] = W.hexToRgb(h));
  gsap.ticker.add(() => {
    if (!paintOn) return;
    const now = performance.now();
    let bx = brush.x, by = brush.y;
    if (!brush.active || now - brush.last > 2500) {          // idle: a light wanders by itself
      const t = now / 1000;
      bx = cw * (0.6 + 0.3 * Math.sin(t * 0.7)); by = ch * (0.45 + 0.35 * Math.sin(t * 1.1));
    }
    const R = cw < 700 ? 110 : 150;
    const colors = W.palettes[palIdx].colors;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#050409';
    g.fillRect(0, 0, cw, ch);
    for (const t of tiles) {
      const d = Math.hypot(t.cx - bx, t.cy - by);
      if (d < R) t.e = Math.max(t.e, 1 - d / R);
      else t.e *= 0.984;
      const [r, gg, b] = rgb(colors[t.k]);
      const e = t.e, base = t.base;
      g.fillStyle = `rgb(${(base + (r - base) * e) | 0},${(base + (gg - base) * e) | 0},${(base + 6 + (b - base - 6) * e) | 0})`;
      g.beginPath();
      g.moveTo(t.v[0][0], t.v[0][1]); g.lineTo(t.v[1][0], t.v[1][1]); g.lineTo(t.v[2][0], t.v[2][1]);
      g.closePath();
      g.fill();
    }
  });

  /* ---------- countdown + year ---------- */
  const next = [new Date('2026-12-12T11:00:00-05:00')].find(d => d > new Date());
  const cd = $('[data-countdown]');
  if (!next) cd.style.display = 'none';
  else {
    const set = (k, v) => { cd.querySelector(`[data-cd="${k}"]`).textContent = String(v).padStart(2, '0'); };
    const tick = () => {
      let s = Math.max(0, Math.floor((next - new Date()) / 1000));
      set('d', Math.floor(s / 86400)); s %= 86400; set('h', Math.floor(s / 3600)); s %= 3600; set('m', Math.floor(s / 60)); set('s', s % 60);
    };
    tick(); setInterval(tick, 1000);
  }
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
  gsap.from('.badge', { scale: 0.6, rotate: -90, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.ws4', start: 'top 70%' } });
})();
