/* ==========================================================================
   V5 — "Shatter"
   1. Hero: glass shards orbit a real lamp; scrolling shatters them toward you.
      The giant title thickens letter by letter as the cursor approaches.
   2. Collections: pinned slideshow with arch-shaped wipes + letter roll.
   3. Size finder: real tower-lamp sizes and prices, lamp scales against a mug.
   4. Lookbook: photos burst out of the cursor trail.
   5. Floating reviews + magnetic footer orb.
   ========================================================================== */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const mobile = matchMedia('(max-width: 899px)').matches;
  const shop = window.WOI_SHOP;
  const byId = id => window.WOI_CATALOG.find(p => p.id === id);
  const IMG = 'https://whispersofistanbul.com/wp-content/uploads/';
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ lerp: 0.09 });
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

  const splitChars = el => { el.innerHTML = [...el.textContent].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join(''); return $$('.ch', el); };

  /* ======================================================================
     1. HERO
     ====================================================================== */
  const hero = $('.shat');
  const titleChars = $$('.shat__title .row').flatMap(splitChars);
  gsap.from(titleChars, { yPercent: 100, opacity: 0, rotateX: -80, duration: 1.4, ease: 'expo.out', stagger: 0.04, delay: 0.2 });
  gsap.from('.shat__side, .shat__scroll, .sh-head', { opacity: 0, y: 20, duration: 1, stagger: 0.1, delay: 0.9 });
  $('[data-hero-add]').addEventListener('click', e => shop.add(byId('tower-gold'), e.currentTarget));

  // variable-weight letters follow the cursor
  if (fine && !reduced) {
    let rects = [];
    const measure = () => { rects = titleChars.map(c => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); };
    addEventListener('resize', measure);
    hero.addEventListener('pointerenter', measure);
    hero.addEventListener('pointermove', e => {
      if (!rects.length) measure();
      titleChars.forEach((c, i) => {
        const d = Math.hypot(rects[i][0] - e.clientX, rects[i][1] - e.clientY);
        c.style.fontWeight = Math.round(800 - Math.min(1, d / 420) * 380);
      });
    });
    hero.addEventListener('pointerleave', () => titleChars.forEach(c => { c.style.fontWeight = ''; }));
  }

  const shatter = { e: 0 };
  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: '+=140%', pin: true, scrub: 0.8,
    onUpdate: s => {
      shatter.e = s.progress;
      gsap.set(titleChars, { y: (i) => (i % 2 ? -1 : 1) * s.progress * 160, opacity: 1 - s.progress * 1.2 });
      gsap.set('.shat__side, .shat__scroll', { opacity: 1 - s.progress * 3 });
    }
  });

  (async () => {
    let THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, RoomEnvironment;
    try {
      THREE = await import('three');
      ({ EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js'));
      ({ RenderPass } = await import('three/addons/postprocessing/RenderPass.js'));
      ({ UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js'));
      ({ OutputPass } = await import('three/addons/postprocessing/OutputPass.js'));
      ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
    } catch (e) { return; }
    const canvas = $('#shat-canvas');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 12);

    const group = new THREE.Group();
    scene.add(group);

    // the real lamp in the middle
    const tex = await new THREE.TextureLoader().loadAsync('assets/lamps/gold-tower-1.webp');
    tex.colorSpace = THREE.SRGBColorSpace;
    const LH = mobile ? 3.6 : 4.4;
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(LH * tex.image.width / tex.image.height, LH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
    lamp.position.y = -0.2;
    lamp.renderOrder = 2;
    scene.add(lamp);
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 128;
    const gg = glowC.getContext('2d');
    const gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,190,90,.9)'); gr.addColorStop(.4, 'rgba(255,140,50,.25)'); gr.addColorStop(1, 'rgba(255,140,50,0)');
    gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowC), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.set(6, 6, 1);
    glow.position.set(0, 0.2, -0.5);
    scene.add(glow);

    // glass shards
    const rnd = window.WOI.rng(11);
    const colours = window.WOI.palettes.flatMap(p => p.colors.slice(0, 3));
    const COUNT = mobile ? 80 : 150;
    const shards = [];
    for (let i = 0; i < COUNT; i++) {
      const shape = new THREE.Shape();
      const sides = 3 + Math.floor(rnd() * 3), rad = 0.12 + rnd() * 0.26;
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2 + rnd() * 0.6;
        const r = rad * (0.6 + rnd() * 0.5);
        k ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false });
      geo.center();
      const c = new THREE.Color(colours[Math.floor(rnd() * colours.length)]);
      const mat = new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, metalness: 0.15, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
      const m = new THREE.Mesh(geo, mat);
      const ang = rnd() * Math.PI * 2;
      const r = (mobile ? 1.6 : 2.4) + rnd() * (mobile ? 1.8 : 2.6);
      const yy = (rnd() - 0.5) * 3.2;
      m.userData = { ang, r, yy, w: (0.12 + rnd() * 0.18) * (rnd() > 0.5 ? 1 : -1) / Math.sqrt(r), spin: new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(1.4), fly: 6 + rnd() * 12, out: 1.5 + rnd() * 3 };
      m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      group.add(m);
      shards.push(m);
    }

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.5, 0.6));
    composer.addPass(new OutputPass());
    const resize = () => {
      const w = hero.clientWidth, h = hero.clientHeight;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = w / h < 0.9 ? 15 : 12;
      camera.updateProjectionMatrix();
    };
    resize();
    addEventListener('resize', resize);

    const mouse = { x: 0, y: 0 };
    hero.addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });
    let visible = true;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(hero);
    const clock = new THREE.Clock();
    gsap.ticker.add((time, deltaMs) => {
      if (!visible) return;
      const t = clock.getElapsedTime();
      const dt = Math.min(deltaMs, 1000) / 1000;
      const k = 1 - Math.exp(-dt * 3);
      const e = gsap.parseEase('power2.in')(shatter.e);
      group.rotation.x += ((reduced ? 0 : mouse.y * 0.5) + 0.25 - group.rotation.x) * k;
      group.rotation.y += ((reduced ? 0 : mouse.x * 0.7) - group.rotation.y) * k;
      shards.forEach(m => {
        const u = m.userData;
        const a = u.ang + t * u.w * (reduced ? 0 : 1);
        const r = u.r * (1 + e * u.out);
        m.position.set(Math.cos(a) * r, u.yy * (1 + e * 1.5) + Math.sin(t * 0.8 + u.ang) * 0.12, Math.sin(a) * r + e * u.fly);
        m.rotation.x += u.spin.x * dt * (1 + e * 6);
        m.rotation.y += u.spin.y * dt * (1 + e * 6);
        m.material.opacity = 0.92 * (1 - Math.max(0, e - 0.6) / 0.4);
      });
      lamp.scale.setScalar(1 + e * 0.35);
      lamp.material.opacity = 1 - e * 0.85;
      glow.material.opacity = (0.75 + Math.sin(t * 2) * 0.08) * (1 - e * 0.5);
      glow.scale.setScalar(6 + e * 6);
      composer.render();
    });
  })();

  /* ---------- header colour over light sections ---------- */
  const head = $('.sh-head');
  addEventListener('scroll', () => head.classList.toggle('is-scrolled', scrollY > 40), { passive: true });
  // (light/dark header triggers are created at the end, after every pin, so their positions include pin spacing)

  /* ======================================================================
     2. COLLECTIONS SLIDESHOW
     ====================================================================== */
  const titles = $$('.slides__t');
  const titleSets = titles.map(splitChars);
  const frames = $$('[data-frames] figure');
  const descs = [
    'From 3 to 17 globes, in spirals, clusters and classic tiers.',
    'Swan, tower, minaret, crescent and half moon. From $99.99.',
    'Spiral floor lamps with 3 to 11 globes.',
    'Bar pendants, full moons and single-globe pendants.',
    'Hand-painted plates, bowls, vases and mugs.'
  ];
  $('.slides__titles').style.cssText += 'height:1.05em;overflow:hidden';
  titleSets.forEach((set, i) => { if (i) gsap.set(set, { yPercent: 110 }); });
  gsap.set(frames.map(f => $('img', f)), { filter: 'brightness(1)' });   // explicit start value so the dim tween never begins at black
  const S = frames.length;
  const stl = gsap.timeline({
    scrollTrigger: {
      trigger: '.slides', start: 'top top', end: '+=' + (S - 1) * 90 + '%', pin: true, scrub: 0.7,
      onUpdate: s => {
        const i = Math.min(S - 1, Math.round(s.progress * (S - 1)));
        $('[data-slide-n]').textContent = String(i + 1).padStart(2, '0');
        const d = $('[data-desc]');
        if (d.textContent !== descs[i]) d.textContent = descs[i];
        $('[data-slide-bar]').style.transform = `scaleX(${s.progress})`;
      }
    }
  });
  for (let i = 1; i < S; i++) {
    const at = i - 1;
    stl.to(frames[i], { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 24px 24px)', duration: 1, ease: 'power3.inOut' }, at)
      .to($('img', frames[i]), { scale: 1, duration: 1, ease: 'power3.out' }, at)
      .to($('img', frames[i - 1]), { scale: 1.15, filter: 'brightness(.5)', duration: 1 }, at)
      .to(titleSets[i - 1], { yPercent: -110, duration: 0.5, stagger: 0.02, ease: 'power3.in' }, at)
      .to(titleSets[i], { yPercent: 0, duration: 0.5, stagger: 0.02, ease: 'power3.out' }, at + 0.45);
  }

  /* ======================================================================
     3. SIZE FINDER (real tower-lamp sizes + prices from the current shop)
     ====================================================================== */
  const SIZES = [
    { in: 10, price: 99.99, s: 1, url: '/shop/5000/', use: 'Bedside tables and reading corners' },
    { in: 12, price: 144.99, s: 1.14, url: '/shop/tower-lamp-12-globe/', use: 'Consoles, dressers and desks' },
    { in: 14, price: 199.99, s: 1.28, url: '/shop/tower-lamp-14-globe/', use: 'A statement piece for the living room' },
    { in: 16, price: 279.99, s: 1.42, url: '/shop/tower-lamp-16%e2%80%b3-globe/', use: 'Entryways and large open rooms' }
  ];
  const btns = $('[data-size-btns]');
  btns.innerHTML = SIZES.map((z, i) => `<button role="radio" aria-checked="${i === 0}" class="${i ? '' : 'is-on'}">${z.in}″</button>`).join('');
  const range = $('[data-size-range]');
  const sizeLamp = $('[data-size-lamp]');
  let sizeIdx = 0;
  function setSize(i) {
    sizeIdx = i;
    const z = SIZES[i];
    $$('button', btns).forEach((b, n) => { b.classList.toggle('is-on', n === i); b.setAttribute('aria-checked', n === i); });
    range.value = i;
    $('[data-size-in]').textContent = z.in + '″';
    $('[data-size-use]').textContent = z.use;
    $('[data-size-link]').href = 'https://whispersofistanbul.com' + z.url;
    gsap.to(sizeLamp, { scale: z.s, duration: 0.9, ease: 'elastic.out(1, 0.6)' });
    gsap.to('.size__wall', { opacity: 0.6 + i * 0.13, duration: 0.6 });
    const o = { v: parseFloat($('[data-size-price]').textContent.replace('$', '')) || z.price };
    gsap.to(o, { v: z.price, duration: 0.6, ease: 'power2.out', onUpdate: () => { $('[data-size-price]').textContent = shop.money(o.v); } });
  }
  $$('button', btns).forEach((b, i) => b.addEventListener('click', () => setSize(i)));
  range.addEventListener('input', () => setSize(+range.value));
  $('[data-size-add]').addEventListener('click', e => {
    const z = SIZES[sizeIdx];
    shop.add({ id: 'tower-' + z.in, title: `Tower Lamp, ${z.in}″ globe`, variant: z.in + '″ globe', price: z.price, cut: 'assets/lamps/tl3-or.webp' }, e.currentTarget);
  });
  setSize(0);

  /* ======================================================================
     4. LOOKBOOK — cursor trail of photos
     ====================================================================== */
  const look = $('[data-look]');
  const photos = ['2026/03/half-moon-2.jpeg', '2026/02/1-3.png', '2026/03/7.png', '2021/03/blue-02-600x600.jpg', '2022/07/6-globe-6-03-600x600.jpg',
    '2023/02/typical-turkish-table-lamps-2022-05-04-22-33-54-utc-1-scaled-1-1.jpg', '2026/02/2-2.png', '2026/02/3-4.png', '2021/03/9-globe-floor-6-01-600x600.jpg',
    '2022/07/BAR-LIGHT-04-600x600.jpg', '2019/11/CP25-04-600x600.jpg', '2022/07/DB06-600x600.jpg', '2022/07/7-webtop-02-600x600.jpg'].map(p => IMG + p);
  photos.forEach(src => { const i = new Image(); i.src = src; });
  let pi = 0, lx = -999, ly = -999, live = 0, lastMove = 0, lookOn = false;
  function pop(x, y) {
    if (live > 14) return;
    live++;
    const img = document.createElement('img');
    img.className = 'pop';
    img.src = photos[pi++ % photos.length];
    img.alt = '';
    look.appendChild(img);
    gsap.set(img, { left: x, top: y, xPercent: -50, yPercent: -50 });
    let gone = false;
    const done = () => { if (gone) return; gone = true; img.remove(); live--; };
    setTimeout(done, 2200);                      // safety net if the tab is throttled
    gsap.timeline({ onComplete: done })
      .fromTo(img, { scale: 0.4, opacity: 0, rotate: gsap.utils.random(-14, 14) }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2)' })
      .to(img, { y: 80, scale: 0.85, opacity: 0, duration: 0.7, ease: 'power2.in' }, '+=0.5');
  }
  look.addEventListener('pointermove', e => {
    const r = look.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    lastMove = performance.now();
    if (Math.hypot(x - lx, y - ly) > (mobile ? 60 : 95)) { pop(x, y); lx = x; ly = y; }
  });
  new IntersectionObserver(([en]) => { lookOn = en.isIntersecting; }, { threshold: 0.4 }).observe(look);
  setInterval(() => {                          // auto-play when nobody is moving (touch screens, idle)
    if (!lookOn || performance.now() - lastMove < 1500 || reduced) return;
    const t = performance.now() / 1000, W = look.clientWidth, H = look.clientHeight;
    pop(W * (0.5 + 0.38 * Math.sin(t * 1.3)), H * (0.5 + 0.3 * Math.sin(t * 2.1)));
  }, 260);

  /* ======================================================================
     5. Floating reviews, orb, year
     ====================================================================== */
  if (!mobile && !reduced) {
    $$('.fl').forEach(el => gsap.to(el, { yPercent: parseFloat(el.dataset.speed) * -260, ease: 'none', scrollTrigger: { trigger: '.loved', start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.fromTo('.loved__t', { scale: 0.75, opacity: 0.2 }, { scale: 1.05, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.loved', start: 'top bottom', end: 'center center', scrub: true } });
  }
  const orb = $('[data-magnet]');
  if (fine) {
    const xTo = gsap.quickTo(orb, 'x', { duration: 0.6, ease: 'elastic.out(1,0.4)' });
    const yTo = gsap.quickTo(orb, 'y', { duration: 0.6, ease: 'elastic.out(1,0.4)' });
    orb.addEventListener('pointermove', e => { const r = orb.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.35); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
    orb.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  }
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  const lightOn = () => {
    const y = 40;
    head.classList.toggle('is-light', ['.slides', '.size'].some(sel => {
      const r = $(sel).getBoundingClientRect();
      return r.top <= y && r.bottom >= y;
    }));
  };
  addEventListener('scroll', lightOn, { passive: true });
  ScrollTrigger.addEventListener('refresh', lightOn);
  lightOn();
})();
