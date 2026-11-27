/* ==========================================================================
   V3 — "Gallery of Light"
   1. Hero: a three.js turntable carrying eight real lamps. Drag to turn,
      it snaps to the nearest lamp, the page tints to that lamp's glow.
   2. Dusk: scrolling turns the day to night and switches a lamp on.
   3. Door: the shop video in an arch that opens to full height.
   4. Bento tiles with 3D tilt + glare, rotating reviews, giant wordmark.
   ========================================================================== */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const shop = window.WOI_SHOP;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ lerp: 0.085 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(el, { duration: 1.6 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- word rise ---------- */
  $$('[data-rise]').forEach(el => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) return f.appendChild(document.createTextNode(p));
          const w = document.createElement('span');
          w.className = 'rise-w';
          w.innerHTML = `<span>${p}</span>`;
          f.appendChild(w);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
  });
  gsap.from('.tt__title .rise-w > span', { yPercent: 110, duration: 1.6, ease: 'expo.out', stagger: 0.08, delay: 0.2 });
  gsap.from('.bar, .tt__info, .tt__lede', { opacity: 0, y: 20, duration: 1.2, ease: 'power3.out', delay: 0.8, stagger: 0.1 });
  $$('.rooms [data-rise]').forEach(h => gsap.from($$('.rise-w > span', h), { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: h, start: 'top 85%' } }));

  /* ---------- header colour follows the section underneath ---------- */
  const bar = $('#bar');
  const setNight = on => bar.classList.toggle('is-night', on);
  addEventListener('scroll', () => bar.classList.toggle('is-scrolled', scrollY > 40), { passive: true });

  /* ======================================================================
     1. TURNTABLE
     ====================================================================== */
  const tt = $('.tt');
  const canvas = $('#tt-canvas');
  const lamps = window.WOI_CATALOG.filter(p => !p.hang).slice(0, 8);
  const N = lamps.length;
  const STEP = (Math.PI * 2) / N;
  const info = { idx: $('[data-idx]'), total: $('[data-total]'), name: $('[data-name]'), variant: $('[data-variant]'), price: $('[data-price]') };
  info.total.textContent = String(N).padStart(2, '0');
  const ring = { rot: 0, target: 0, active: -1 };

  function setActive(i) {
    if (i === ring.active) return;
    ring.active = i;
    const p = lamps[i];
    tt.style.setProperty('--tint', p.glow);
    $('[data-pool]').style.setProperty('--tint', p.glow);
    const els = [info.name, info.variant, info.price];
    gsap.to(els, {
      opacity: 0, y: -10, duration: 0.2, onComplete: () => {
        info.idx.textContent = String(i + 1).padStart(2, '0');
        info.name.textContent = p.title;
        info.variant.textContent = p.variant;
        info.price.textContent = shop.money(p.price);
        gsap.fromTo(els, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
      }
    });
  }
  const goTo = i => { ring.target = -Math.round(i) * STEP; lastInteract = performance.now(); };
  const current = () => (((Math.round(-ring.target / STEP)) % N) + N) % N;
  $('[data-next]').addEventListener('click', () => goTo(Math.round(-ring.target / STEP) + 1));
  $('[data-prev]').addEventListener('click', () => goTo(Math.round(-ring.target / STEP) - 1));
  $('[data-add]', tt).addEventListener('click', e => shop.add(lamps[current()], e.currentTarget));
  let lastInteract = performance.now();

  (async () => {
    let THREE;
    try { THREE = await import('three'); } catch (e) { return; }
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    const R = 3.4;

    const disc = new THREE.Mesh(new THREE.CircleGeometry(R + 1.1, 120), new THREE.MeshBasicMaterial({ color: '#e4d7c0', transparent: true, opacity: 0.9 }));
    disc.rotation.x = -Math.PI / 2;
    scene.add(disc);
    const rim = new THREE.Mesh(new THREE.RingGeometry(R + 1.06, R + 1.12, 120), new THREE.MeshBasicMaterial({ color: '#b98a45' }));
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.002;
    scene.add(rim);

    const shadowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(60,40,20,.55)'); gr.addColorStop(1, 'rgba(60,40,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();

    const loader = new THREE.TextureLoader();
    const items = await Promise.all(lamps.map(async (p, i) => {
      const tex = await loader.loadAsync(p.cut);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const h = /tower-(gold|silver)/.test(p.id) ? 2.5 : 2.15;
      const w = h * tex.image.width / tex.image.height;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.geometry.translate(0, h / 2, 0);            // origin at the base so it stands on the disc
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, w * 0.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2;
      scene.add(mesh, sh);
      mesh.userData.i = i;
      return { mesh, sh, mat, a: i * STEP };
    }));

    function resize() {
      const w = tt.clientWidth, h = tt.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // pull the camera back on narrow screens so the whole ring fits
      const tall = w / h < 0.9;
      camera.position.set(0, tall ? 5 : 2.4, tall ? 24 : 12.5);
      camera.lookAt(0, tall ? 0.2 : 0.55, 0);
      camera.updateProjectionMatrix();
    }
    resize();
    addEventListener('resize', resize);

    // drag to turn
    let drag = false, sx = 0, st = 0, moved = 0;
    canvas.addEventListener('pointerdown', e => { drag = true; sx = e.clientX; st = ring.target; moved = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      moved = Math.abs(e.clientX - sx);
      ring.target = st + (e.clientX - sx) * 0.006;
      lastInteract = performance.now();
    });
    const ray = new THREE.Raycaster();
    canvas.addEventListener('pointerup', e => {
      drag = false;
      if (moved < 5) {            // a click: bring the clicked lamp to the front
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
        const hit = ray.intersectObjects(items.map(it => it.mesh))[0];
        if (hit) {
          const i = hit.object.userData.i;
          const base = Math.round(-ring.target / STEP);
          let diff = ((i - base) % N + N) % N;
          if (diff > N / 2) diff -= N;
          return goTo(base + diff);
        }
      }
      ring.target = Math.round(ring.target / STEP) * STEP;   // snap
    });

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(tt);
    const clock = new THREE.Clock();
    gsap.ticker.add(() => {
      if (!visible) return;
      const t = clock.getElapsedTime();
      if (!drag && !reduced && performance.now() - lastInteract > 4500) goTo(Math.round(-ring.target / STEP) + 1);
      ring.rot += (ring.target - ring.rot) * 0.07;
      setActive(current());
      items.forEach((it, i) => {
        const a = it.a + ring.rot;
        const x = Math.sin(a) * R, z = Math.cos(a) * R;
        const front = Math.max(0, Math.cos(a));
        const s = 1 + 0.22 * Math.pow(front, 6);
        const bob = i === current() && !reduced ? Math.sin(t * 2) * 0.04 : 0;
        it.mesh.position.set(x, bob, z);
        it.mesh.scale.setScalar(s);
        it.mesh.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), 0);   // stay upright, turn to face the viewer
        it.mat.color.setScalar(0.55 + 0.45 * (Math.cos(a) + 1) / 2);
        it.sh.position.set(x, 0.003, z);
        it.sh.scale.setScalar(s);
      });
      disc.rotation.z = ring.rot;
      renderer.render(scene, camera);
    });
    setActive(0);
  })();

  /* ======================================================================
     2. DUSK — scroll day into night
     ====================================================================== */
  const dusk = $('[data-dusk]');
  const lines = $$('[data-line]');
  const clockEl = $('[data-clock]');
  const sun = $('[data-sun]');
  const lampImg = $('[data-lamp]');
  const dtl = gsap.timeline({
    scrollTrigger: {
      trigger: dusk, start: 'top top', end: '+=220%', pin: true, scrub: 0.6,
      onUpdate: s => {
        const p = s.progress;
        const li = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;
        lines.forEach((l, i) => l.classList.toggle('is-on', i === li));
        dusk.classList.toggle('is-night', p > 0.55);
        setNight(p > 0.5 && s.isActive);
        const mins = 600 + Math.round(p * 720);          // 10:00 → 22:00
        clockEl.textContent = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60 - (mins % 60) % 5).padStart(2, '0')}`;
      },
      onLeave: () => setNight(true),
      onLeaveBack: () => setNight(false)
    }
  });
  dtl.to('[data-sky]', { backgroundColor: '#e7b98c', duration: 0.4, ease: 'none' }, 0)
    .to('[data-sky]', { backgroundColor: '#0b0f10', duration: 0.4, ease: 'none' }, 0.4)
    .fromTo(lampImg, { filter: 'brightness(0.55) saturate(0.25) contrast(1.05) drop-shadow(0px 0px 0px rgba(255,170,70,0))' },
      { filter: 'brightness(1.08) saturate(1.2) contrast(1.05) drop-shadow(0px 0px 40px rgba(255,170,70,0.85))', duration: 0.55, ease: 'power1.in' }, 0.3)
    .fromTo('[data-glow]', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.35, duration: 0.5, ease: 'power2.out' }, 0.45)
    .to(sun, { backgroundColor: '#eee8da', boxShadow: '0 0 40px rgba(238,232,218,.8)', scale: 0.7, duration: 0.3 }, 0.5)
    .to('[data-dusk-cta]', { opacity: 1, duration: 0.15 }, 0.85);

  /* ======================================================================
     3. DOOR — the shop video opens up
     ====================================================================== */
  const door = $('[data-door]');
  const arch = $('[data-door-arch]');
  gsap.timeline({
    scrollTrigger: { trigger: door, start: 'top top', end: '+=160%', pin: true, scrub: 0.6, invalidateOnRefresh: true, onToggle: s => s.isActive && setNight(true) }
  })
    .to(arch, { scale: () => (door.clientHeight / arch.offsetHeight) * 1.02, borderRadius: '0px', ease: 'power2.inOut', duration: 1 }, 0)
    .to('[data-door-l]', { xPercent: -60, opacity: 0.25, ease: 'power2.inOut', duration: 1 }, 0)
    .to('[data-door-r]', { xPercent: 60, opacity: 0.25, ease: 'power2.inOut', duration: 1 }, 0)
    .to('[data-door-info]', { opacity: 1, y: 0, duration: 0.3 }, 0.75);
  ScrollTrigger.create({ trigger: '.rooms', start: 'top 60px', end: 'bottom 60px', onToggle: s => s.isActive && setNight(false) });
  ScrollTrigger.create({ trigger: '.voices', start: 'top 60px', end: 'bottom 60px', onToggle: s => s.isActive && setNight(false) });
  ScrollTrigger.create({ trigger: '.end', start: 'top 60px', onToggle: s => setNight(s.isActive) });

  /* ======================================================================
     4. Bento tilt, reviews, wordmark
     ====================================================================== */
  if (fine) {
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = `rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 10}deg) translateZ(0)`;
        el.style.setProperty('--gx', x * 100 + '%');
        el.style.setProperty('--gy', y * 100 + '%');
        const img = el.querySelector('img');
        if (img) img.style.translate = `${(0.5 - x) * 18}px ${(0.5 - y) * 18}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; const img = el.querySelector('img'); if (img) img.style.translate = ''; });
    });
  }
  ScrollTrigger.batch('.tile', { start: 'top 90%', once: true, onEnter: els => gsap.from(els, { y: 70, opacity: 0, rotateX: -12, duration: 1.2, stagger: 0.08, ease: 'expo.out', clearProps: 'transform' }) });

  const reviews = [
    ['The lamps are stunning beyond words. I don’t even know how to choose — they are all so magnificent.', 'Devorah F.'],
    ['I walked in and had to literally talk myself out of buying something in every colour there!', 'La Patissiere'],
    ['Breathtaking display of hand painted bowls of all sizes and price ranges. Very affordable.', 'Beth C.'],
    ['Amazing customer service and I’m so pleased with my two Turkish lamps. I’ll be back!', 'M. Bradamore']
  ];
  const q = $('[data-quote]'), who = $('[data-who]'), dots = $('[data-dots]');
  dots.innerHTML = reviews.map((_, i) => `<button aria-label="Review ${i + 1}"></button>`).join('');
  let ri = -1, rT;
  function showReview(i) {
    ri = i;
    const [text, name] = reviews[i];
    q.innerHTML = '“' + text.split(' ').map(wd => `<span class="c">${wd}</span>`).join(' ') + '”';
    who.textContent = name;
    $$('button', dots).forEach((b, n) => { b.classList.remove('is-on'); void b.offsetWidth; b.classList.toggle('is-on', n === i); });
    gsap.from($$('.c', q), { opacity: 0, y: 24, filter: 'blur(6px)', duration: 0.8, stagger: 0.025, ease: 'power3.out' });
    clearTimeout(rT);
    rT = setTimeout(() => showReview((ri + 1) % reviews.length), 6000);
  }
  $$('button', dots).forEach((b, i) => b.addEventListener('click', () => showReview(i)));
  ScrollTrigger.create({ trigger: '.voices', start: 'top 75%', once: true, onEnter: () => showReview(0) });

  const mark = $('[data-mark]');
  mark.innerHTML = [...mark.textContent].map(c => `<span class="c">${c}</span>`).join('');
  gsap.from($$('.c', mark), { yPercent: 100, duration: 1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.end', start: 'top 70%' } });
})();
