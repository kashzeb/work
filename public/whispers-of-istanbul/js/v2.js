/* ==========================================================================
   V2 — "Kaleidoscope"
   1. Hero: the real shop video is fed through a kaleidoscope + glass-mosaic
      shader. Scrolling folds it back into the real footage inside an arch.
   2. Moods: hover a colour, a real lamp in that colour swings after the cursor.
   3. Lamp wall: drag rail with momentum + skew.
   4. Torch: your cursor is the light that reveals a hand-painted plate.
   5. Workshop marquee that speeds up with scroll velocity.
   ========================================================================== */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const shop = window.WOI_SHOP;
  const catalog = window.WOI_CATALOG;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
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
    lenis ? lenis.scrollTo(el, { duration: 1.6 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- header hides on scroll down ---------- */
  const cap = $('#cap');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    cap.classList.toggle('is-hidden', y > 300 && y > lastY);
    lastY = y;
  }, { passive: true });

  /* ---------- word split for headings ---------- */
  $$('[data-split]').forEach(h => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) return f.appendChild(document.createTextNode(p));
          const w = document.createElement('span');
          w.className = 'w';
          w.innerHTML = `<span>${p}</span>`;
          f.appendChild(w);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(h);
    if (!reduced) gsap.from($$('.w > span', h), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: h, start: 'top 85%' } });
  });

  /* ---------- hero letters ---------- */
  const title = $('[data-scatter]');
  $$('.row', title).forEach(row => {
    const target = row.querySelector('em') || row;
    const txt = target.textContent;
    target.innerHTML = [...txt].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join('');
  });
  const chars = $$('.ch', title);
  gsap.from(chars, { yPercent: 120, rotate: () => gsap.utils.random(-25, 25), opacity: 0, duration: 1.4, ease: 'expo.out', stagger: { each: 0.035, from: 'center' }, delay: 0.3 });
  gsap.from('.kal__kicker, .kal__hint', { opacity: 0, y: 16, duration: 1, delay: 0.9, stagger: 0.15 });
  gsap.from('.cap', { y: -80, opacity: 0, duration: 1.1, ease: 'expo.out', delay: 0.5 });

  /* ---------- kaleidoscope (three.js shader on the shop video) ---------- */
  const kal = $('.kal');
  const win = $('[data-kal-window]');
  const video = $('#kal-video');
  const canvas = $('#kal-canvas');
  const U = {
    uTime: { value: 0 }, uRes: { value: [1, 1] }, uMouse: { value: [0, 0] },
    uSeg: { value: 8 }, uMix: { value: 0 }, uTile: { value: 1 }, uZoom: { value: 0.85 },
    uArch: { value: [0, 0, 1, 1] }, uVidAspect: { value: 360 / 640 }
  };
  let renderGL = null;

  (async () => {
    try { await video.play(); } catch (e) { /* autoplay can be blocked; poster still shows */ }
    let THREE;
    try { THREE = await import('three'); } catch (e) { kal.classList.add('no-webgl'); return; }
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch (e) { kal.classList.add('no-webgl'); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: tex }, ...U },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        precision highp float;
        uniform sampler2D uTex;
        uniform float uTime, uSeg, uMix, uTile, uZoom, uVidAspect;
        uniform vec2 uRes, uMouse;
        uniform vec4 uArch;
        varying vec2 vUv;

        vec3 kaleido(vec2 frag){
          vec2 p = (frag - .5 * uRes) / uRes.y;
          float r = length(p);
          float a = atan(p.y, p.x) + uTime * .05 + uMouse.x * .9;
          float seg = 6.2831853 / uSeg;
          a = mod(a, seg);
          a = abs(a - seg * .5);
          vec2 k = vec2(cos(a), sin(a)) * r * uZoom;
          k += vec2(.35 + uMouse.y * .12, .3 + sin(uTime * .08) * .2);
          k = abs(mod(k, 2.) - 1.);
          k.x = .5 + (k.x - .5) * .9;
          return texture2D(uTex, k).rgb;
        }

        vec2 hash2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }

        // Voronoi cells = irregular hand-cut glass shards. x: distance to edge, yz: shard seed
        vec3 shards(vec2 x){
          vec2 n = floor(x), f = fract(x), mg, mr;
          float md = 8.;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 r = g + hash2(n + g) - f;
            float d = dot(r, r);
            if (d < md) { md = d; mr = r; mg = g; }
          }
          md = 8.;
          for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
            vec2 g = mg + vec2(float(i), float(j));
            vec2 r = g + hash2(n + g) - f;
            if (dot(mr - r, mr - r) > .00001) md = min(md, dot(.5 * (mr + r), normalize(r - mr)));
          }
          return vec3(md, n + mg + hash2(n + mg));
        }

        void main(){
          vec2 frag = vUv * uRes;
          float dens = 34. / uRes.y;                       // shards per screen height
          vec3 v = shards(frag * dens);
          vec2 seed = v.yz / dens;
          vec3 kc = kaleido(mix(frag, seed, uTile));        // one colour per shard
          float grout = smoothstep(.015, .07, v.x);
          kc *= mix(1., .08 + .92 * grout, uTile);
          kc += uTile * .1 * smoothstep(.25, .0, v.x) * grout;   // bevelled glass edge glint
          vec3 glass = mix(vec3(dot(kc, vec3(.299, .587, .114))), kc, 1.75);  // richer glass colour
          glass = max(glass, 0.) * vec3(1.06, 1., .94);                       // warm, lamp-lit
          glass += glass * glass * .55;                                      // brights glow through the glass
          kc = mix(kc, glass, uTile);
          vec2 vp = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
          kc *= 1. - .6 * smoothstep(.35, 1.2, length(vp)) * (1. - uMix);    // vignette

          // the real footage, cover-fitted into the arch window
          vec2 q = (vUv - uArch.xy) / uArch.zw;
          float ra = (uArch.z * uRes.x) / (uArch.w * uRes.y);
          if (ra > uVidAspect) q.y = (q.y - .5) * (uVidAspect / ra) + .5;
          else q.x = (q.x - .5) * (ra / uVidAspect) + .5;
          vec3 real = texture2D(uTex, clamp(q, 0., 1.)).rgb;

          gl_FragColor = vec4(mix(kc, real, uMix), 1.);
        }`
    });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

    const resize = () => {
      const w = kal.clientWidth, h = kal.clientHeight;
      renderer.setSize(w, h, false);
      const pr = renderer.getPixelRatio();
      U.uRes.value = [w * pr, h * pr];
    };
    resize();
    addEventListener('resize', resize);

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(kal);
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    kal.addEventListener('pointermove', e => {
      const r = kal.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width - .5;
      mouse.ty = (e.clientY - r.top) / r.height - .5;
    });
    canvas.addEventListener('click', () => {
      const next = U.uSeg.value >= 14 ? 6 : Math.round(U.uSeg.value) + 2;
      gsap.to(U.uSeg, { value: next, duration: 0.9, ease: 'power3.inOut' });
      gsap.fromTo(U.uZoom, { value: 1.2 }, { value: 0.85, duration: 1.2, ease: 'expo.out' });
    });
    const clock = new THREE.Clock();
    renderGL = () => {
      if (!visible) return;
      U.uTime.value = clock.getElapsedTime();
      mouse.x += (mouse.tx - mouse.x) * .06;
      mouse.y += (mouse.ty - mouse.y) * .06;
      U.uMouse.value = [mouse.x, mouse.y];
      renderer.render(scene, cam);
    };
    gsap.ticker.add(renderGL);
  })();

  /* ---------- hero scroll sequence: scatter → arch window → step inside ---------- */
  const state = { p: 0 };
  function archRect(p) {
    const W = kal.clientWidth, H = kal.clientHeight;
    const mobile = W < 900;
    const ah = H * (mobile ? 0.5 : 0.8);
    const aw = Math.min(ah * (360 / 640), W * 0.8);
    const cx = W / 2, cy = H * (mobile ? 0.47 : 0.54);
    const e = gsap.parseEase('power2.inOut')(p);
    const L = gsap.utils.interpolate(0, cx - aw / 2, e);
    const R = gsap.utils.interpolate(0, W - (cx + aw / 2), e);
    const T = gsap.utils.interpolate(0, cy - ah / 2, e);
    const B = gsap.utils.interpolate(0, H - (cy + ah / 2), e);
    const rad = gsap.utils.interpolate(0, aw / 2, e);
    win.style.clipPath = `inset(${T}px ${R}px ${B}px ${L}px round ${rad}px ${rad}px ${18 * e}px ${18 * e}px)`;
    U.uArch.value = [L / W, B / H, (W - L - R) / W, (H - T - B) / H];
    U.uMix.value = gsap.utils.clamp(0, 1, (p - .2) / .6);
    U.uTile.value = 1 - gsap.utils.clamp(0, 1, (p - .1) / .7);
  }
  archRect(0);

  const tl = gsap.timeline({
    scrollTrigger: { trigger: kal, start: 'top top', end: '+=170%', pin: true, scrub: 0.6, invalidateOnRefresh: true }
  });
  tl.to(chars, {
    x: () => gsap.utils.random(-500, 500), y: () => gsap.utils.random(-300, 300), rotate: () => gsap.utils.random(-90, 90),
    opacity: 0, ease: 'power2.in', duration: 0.35, stagger: { each: 0.006, from: 'random' }
  }, 0)
    .to('.kal__kicker, .kal__hint', { opacity: 0, y: -20, duration: 0.15 }, 0)
    .to('[data-kal-intro]', { background: 'radial-gradient(60% 55% at 50% 50%, rgba(9,11,12,0), rgba(9,11,12,0) 75%)', duration: .3 }, 0)
    .to(state, { p: 1, duration: 0.7, ease: 'none', onUpdate: () => archRect(state.p) }, 0.1)
    .fromTo('[data-kal-side]', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.2, stagger: 0.06 }, 0.7)
    .to({}, { duration: 0.1 });
  addEventListener('resize', () => archRect(state.p));

  /* ---------- moods ---------- */
  const moods = $('.moods');
  const lamp = $('[data-mood-lamp]');
  const tint = $('[data-tint]');
  const byMood = m => catalog.find(p => p.mood === m && !p.hang) || catalog[0];
  $$('[data-moods] li').forEach(li => {
    const p = byMood(li.dataset.mood);
    li.style.setProperty('--c', p.glow);
    li.querySelector('.p').innerHTML = `<small>${p.title}</small>${shop.money(p.price)}`;
    li.addEventListener('pointerenter', () => {
      lamp.src = p.cut;
      lamp.style.setProperty('--c', p.glow);
      tint.style.setProperty('--tint', p.glow);
      moods.classList.add('is-active');
    });
    li.addEventListener('click', () => shop.add(p, fine ? lamp : li));
  });
  $('[data-moods]').addEventListener('pointerleave', () => moods.classList.remove('is-active'));
  if (fine) {
    const xTo = gsap.quickTo(lamp, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(lamp, 'y', { duration: 0.6, ease: 'power3' });
    const rTo = gsap.quickTo(lamp, 'rotate', { duration: 0.8, ease: 'power3' });
    let lx = 0;
    moods.addEventListener('pointermove', e => {
      xTo(e.clientX - lamp.offsetWidth / 2);
      yTo(e.clientY - lamp.offsetHeight * 0.45);
      rTo(gsap.utils.clamp(-18, 18, (e.clientX - lx) * -0.9));   // swings against the motion like it's hanging
      lx = e.clientX;
    });
  }

  /* ---------- lamp wall: drag rail with momentum ---------- */
  const track = $('[data-track]');
  const rail = $('[data-rail]');
  const bar = $('[data-wall-bar]');
  track.innerHTML = catalog.map(p => `
    <article class="lw ${p.hang ? 'lw--hang' : ''}">
      <div class="lw__stage" style="--g:${p.glow}"><img class="lw__lamp" src="${p.cut}" alt="${p.title}" draggable="false" loading="lazy"></div>
      <div class="lw__meta"><h3>${p.title}</h3><b>${shop.money(p.price)}</b><p>${p.variant}</p><button class="lw__add" data-add="${p.id}">Add +</button></div>
    </article>`).join('');
  const rs = { x: 0, target: 0, vel: 0, drag: false, startX: 0, startT: 0, moved: 0 };
  const maxX = () => Math.max(0, track.scrollWidth - rail.clientWidth);
  rail.addEventListener('pointerdown', e => {
    if (e.target.closest('[data-add]')) return;
    rs.drag = true; rs.startX = e.clientX; rs.startT = rs.target; rs.moved = 0;
    rail.classList.add('is-drag');
    rail.setPointerCapture(e.pointerId);
  });
  rail.addEventListener('pointermove', e => {
    if (!rs.drag) return;
    const dx = e.clientX - rs.startX;
    rs.moved = Math.abs(dx);
    rs.target = gsap.utils.clamp(-80, maxX() + 80, rs.startT - dx);
  });
  const endDrag = () => { rs.drag = false; rail.classList.remove('is-drag'); };
  rail.addEventListener('pointerup', endDrag);
  rail.addEventListener('pointercancel', endDrag);
  rail.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { rs.target = gsap.utils.clamp(0, maxX(), rs.target + e.deltaX); e.preventDefault(); }
  }, { passive: false });
  gsap.ticker.add(() => {
    if (!rs.drag) rs.target = gsap.utils.clamp(0, maxX(), rs.target);
    const prev = rs.x;
    rs.x += (rs.target - rs.x) * 0.1;
    rs.vel = rs.x - prev;
    track.style.transform = `translate3d(${-rs.x}px,0,0) skewX(${gsap.utils.clamp(-8, 8, rs.vel * -0.25)}deg)`;
    bar.style.transform = `scaleX(${0.1 + 0.9 * (maxX() ? rs.x / maxX() : 0)})`;
  });
  track.addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const p = catalog.find(x => x.id === b.dataset.add);
    shop.add(p, b.closest('.lw').querySelector('.lw__lamp'));
  });
  ScrollTrigger.batch('.lw', { start: 'top 90%', once: true, onEnter: els => gsap.from(els, { y: 80, opacity: 0, rotate: 2, stagger: 0.07, duration: 1.1, ease: 'expo.out' }) });

  /* ---------- torch ---------- */
  const torch = $('[data-torch]');
  const art = $('.torch__art');
  const lit = $('.torch__lit');
  const tpos = { x: 50, y: 40, r: 0 };
  const applyTorch = () => {
    lit.style.setProperty('--x', tpos.x + '%');
    lit.style.setProperty('--y', tpos.y + '%');
    lit.style.setProperty('--r', tpos.r + 'px');
  };
  ScrollTrigger.create({ trigger: torch, start: 'top 60%', once: true, onEnter: () => gsap.to(tpos, { r: Math.min(220, art.clientWidth * 0.38), duration: 1.4, ease: 'expo.out', onUpdate: applyTorch }) });
  art.addEventListener('pointermove', e => {
    const r = art.getBoundingClientRect();
    gsap.to(tpos, { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100, duration: 0.5, ease: 'power3', onUpdate: applyTorch });
  });
  if (!fine && !reduced) {   // on touch screens the light drifts by itself
    gsap.to(tpos, { x: 25, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, onUpdate: applyTorch });
    gsap.to(tpos, { y: 70, duration: 4.1, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
  art.addEventListener('pointerenter', () => $('.cursor2') && $('.cursor2').classList.add('is-torch'));
  art.addEventListener('pointerleave', () => $('.cursor2') && $('.cursor2').classList.remove('is-torch'));

  /* ---------- workshop marquee follows scroll velocity ---------- */
  const vt = $('[data-vel-track]');
  let mx = 0, boost = 0;
  ScrollTrigger.create({ trigger: '.ws', start: 'top bottom', end: 'bottom top', onUpdate: s => { boost = gsap.utils.clamp(-30, 30, s.getVelocity() / 120); } });
  gsap.ticker.add(() => {
    boost *= 0.94;
    mx -= 0.6 + Math.abs(boost);
    const half = vt.scrollWidth / 2;
    if (-mx > half) mx += half;
    vt.style.transform = `translate3d(${mx}px,0,0) skewX(${-boost * 0.4}deg)`;
  });

  /* ---------- countdown ---------- */
  const next = [new Date('2026-12-12T11:00:00-05:00')].find(d => d > new Date());
  const cd = $('[data-countdown]');
  if (!next) cd.style.display = 'none';
  else {
    const set = (k, v) => { cd.querySelector(`[data-cd="${k}"]`).textContent = String(v).padStart(2, '0'); };
    const tick = () => {
      let s = Math.max(0, Math.floor((next - new Date()) / 1000));
      set('d', Math.floor(s / 86400)); s %= 86400;
      set('h', Math.floor(s / 3600)); s %= 3600;
      set('m', Math.floor(s / 60)); set('s', s % 60);
    };
    tick(); setInterval(tick, 1000);
  }

  /* ---------- cursor ---------- */
  const cur = $('.cursor2');
  if (fine && cur) {
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.3, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.3, ease: 'power3' });
    addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); cur.classList.add('is-on'); });
    document.addEventListener('pointerover', e => cur.classList.toggle('is-big', !!e.target.closest('a, button, .moods__list li, .wall__rail')));
  }

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
