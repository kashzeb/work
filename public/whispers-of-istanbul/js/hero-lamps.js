/* ==========================================================================
   Hero — "The boutique after dark"
   Real Whispers of Istanbul products (background-removed photos) placed in a
   three.js room: pendants hang from the ceiling, table lamps stand on a shelf.
   - Lamps switch on one by one after the loader
   - Sweeping the cursor sets the pendants swinging and the table lamps rocking
   - Hover a lamp to see its name + price, click it to open a quick view
   - The pull-chain dims the room
   Loaded as a classic script + dynamic import() so it also works from file://
   In Shopify, LAMPS comes from a product list / metafields instead.
   ========================================================================== */
(async function () {
  const canvas = document.getElementById('lamp-canvas');
  const hero = document.getElementById('hero');
  if (!canvas || !hero) return;

  /* ---- Products shown in the hero --------------------------------------
     gx / gy = where the globe sits inside the photo (0..1), used for the glow
     h      = height in scene units (keeps real-world proportions believable) */
  const LAMPS = {
    pendant14:  { file: 'size-14-01', w: 342, h: 939, gx: 0.5, gy: 0.63, glow: '#ff6a2a', size: 2.9, type: 'hang',
      id: 'single-globe-pendant-14', title: 'Single Globe Pendant Light', variant: '14″ round globe', price: 189.99, url: '/shop/single-globe-pendant-lights-14-round-globes/' },
    chandelier5:{ file: '5-globe-chandelier-10-inch-blue-png', w: 238, h: 649, gx: 0.5, gy: 0.66, glow: '#3f9dff', size: 3.3, type: 'hang',
      id: 'five-globe-cluster-10', title: '5 Globe Cluster Chandelier', variant: '10″ globes · blue', price: 369.99, url: '/shop/5-globe-cluster-chandelier-10-globes/' },
    towerBlue:  { file: 'blue-01', w: 304, h: 693, gx: 0.45, gy: 0.29, glow: '#46b3a0', size: 2.0, type: 'stand',
      id: 'tower-blue-inlay', title: 'Tower Lamp, Blue Inlay', variant: '10″ globe', price: 99.99, url: '/shop/tower-lamp-10-globe-blue-inlay/' },
    towerOrange:{ file: 'tl3-or', w: 337, h: 721, gx: 0.48, gy: 0.45, glow: '#ff7a3a', size: 2.0, type: 'stand',
      id: 'tower-lamp-10', title: 'Tower Lamp', variant: '10″ globe', price: 99.99, url: '/shop/5000/' },
    towerGold:  { file: 'gold-tower-1', w: 403, h: 1006, gx: 0.47, gy: 0.42, glow: '#ffc23a', size: 2.45, type: 'stand',
      id: 'tower-lamp-gold', title: 'Tower Lamp, Gold', variant: '10″ globe', price: 114.99, url: '/shop/tower-lamp-gold/' },
    towerSilver:{ file: 'silver-tower-1', w: 427, h: 1110, gx: 0.5, gy: 0.42, glow: '#2f6bff', size: 2.45, type: 'stand',
      id: 'tower-lamp-silver', title: 'Tower Lamp, Silver Base', variant: '10″ globe', price: 114.99, url: '/shop/tower-lamp-silver-10-globe/' },
    crescent:   { file: 'crescent-1', w: 364, h: 698, gx: 0.37, gy: 0.45, glow: '#e0405a', size: 2.0, type: 'stand',
      id: 'crescent-arm-lamp', title: 'Crescent Arm Lamp', variant: 'Table lamp', price: 114.99, url: '/shop/crescent-arm-lamp/' },
    swan:       { file: 'slb01', w: 338, h: 692, gx: 0.35, gy: 0.32, glow: '#ffb020', size: 2.0, type: 'stand',
      id: 'swan-lamp-brass-10', title: 'Swan Lamp, Brass Base', variant: '10″ globe', price: 114.99, url: '/shop/swan-lamp/' },
    minaret:    { file: 'mnl-1-3', w: 217, h: 722, gx: 0.48, gy: 0.37, glow: '#ffb347', size: 2.25, type: 'stand',
      id: 'minaret-lamp', title: 'Minaret Lamp', variant: 'Table lamp', price: 124.99, url: '/shop/minaret-lamp/' },
    jug:        { file: 'jug-lamp-6', w: 464, h: 778, gx: 0.57, gy: 0.68, glow: '#ffcf8a', size: 1.95, type: 'stand',
      id: 'jug-lamp', title: 'Jug Lamp', variant: 'Table lamp', price: 129.99, url: '/shop/jug-lamp/' }
  };

  /* ---- Layouts: x / z positions; pendants also get a chain length -------- */
  const LAYOUTS = {
    wide: {
      look: [1.4, 0.2], shelf: { y: -2.35, x0: 0.2, x1: 9.2 },
      lamps: [
        { k: 'pendant14', x: 3.4, z: -0.7, chain: 2.5 },
        { k: 'chandelier5', x: 6.4, z: -1.1, chain: 1.9 },
        { k: 'towerGold', x: 2.3, z: -1.3 },
        { k: 'towerSilver', x: 5.0, z: -1.3 },
        { k: 'swan', x: 7.6, z: -1.3 },
        { k: 'minaret', x: 1.0, z: 0.35 },
        { k: 'towerBlue', x: 3.6, z: 0.35 },
        { k: 'crescent', x: 6.1, z: 0.35 },
        { k: 'jug', x: 8.4, z: 0.35 },
        { k: 'towerOrange', x: 4.9, z: 0.75 }
      ]
    },
    tall: {
      look: [0, 1.25], shelf: { y: 2.35, x0: -2.6, x1: 2.6 },
      lamps: [
        { k: 'pendant14', x: -1.0, z: -0.9, chain: 0.2, scale: 0.75 },
        { k: 'chandelier5', x: 1.15, z: -1.3, chain: 0.0, scale: 0.72 },
        { k: 'towerGold', x: -0.75, z: -1.3, scale: 0.72 },
        { k: 'minaret', x: 0.8, z: -1.3, scale: 0.72 },
        { k: 'towerBlue', x: -1.45, z: 0.35, scale: 0.72 },
        { k: 'towerOrange', x: 0.05, z: 0.35, scale: 0.72 },
        { k: 'crescent', x: 1.5, z: 0.35, scale: 0.72 }
      ]
    }
  };

  let THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
  try {
    THREE = await import('three');
    ({ EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js'));
    ({ RenderPass } = await import('three/addons/postprocessing/RenderPass.js'));
    ({ UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js'));
    ({ OutputPass } = await import('three/addons/postprocessing/OutputPass.js'));
  } catch (e) {
    hero.classList.add('no-webgl');
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    hero.classList.add('no-webgl');
    return;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const bg = new THREE.Color('#060f0f');
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 16, 30);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  // Room: back wall + floor catch the coloured light
  const wallMat = new THREE.MeshStandardMaterial({ color: '#1a2a28', roughness: 0.95 });
  const wallBase = wallMat.color.clone();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), wallMat);
  wall.position.z = -3.6;
  scene.add(wall);
  scene.add(new THREE.AmbientLight('#3a5552', 0.5));

  // Shelf (rebuilt per layout)
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4428', roughness: 0.45, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#b98a45', roughness: 0.35, metalness: 0.9 });
  const shelf = new THREE.Group();
  scene.add(shelf);

  // Shared textures
  const loader = new THREE.TextureLoader();
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.08)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0.75)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();

  // Load every photo once, plus a small alpha map for pixel-accurate hovering
  const assets = {};
  await Promise.all(Object.entries(LAMPS).map(async ([k, d]) => {
    const tex = await loader.loadAsync(`assets/lamps/${d.file}.webp`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const img = tex.image;
    const mw = 48, mh = Math.round(48 * img.height / img.width);
    const c = document.createElement('canvas');
    c.width = mw; c.height = mh;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, mw, mh);
    assets[k] = { tex, mask: g.getImageData(0, 0, mw, mh).data, mw, mh };
  })).catch(() => { hero.classList.add('no-webgl'); });
  if (hero.classList.contains('no-webgl')) return;

  /* ---- Build lamps ------------------------------------------------------ */
  const TOP = 6.6;
  const lamps = [];
  let layoutKey = '';
  let layout = null;

  function buildShelf(s) {
    shelf.clear();
    const w = s.x1 - s.x0, cx = (s.x0 + s.x1) / 2;
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 2.6), woodMat);
    top.position.set(cx, s.y - 0.08, -0.4);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.05), brassMat);
    lip.position.set(cx, s.y - 0.02, 0.92);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.08), woodMat);
    apron.position.set(cx, s.y - 0.4, 0.86);
    shelf.add(top, lip, apron);
  }

  function makeLamp(p) {
    const d = LAMPS[p.k];
    const a = assets[p.k];
    const h = d.size * (p.scale || 1);
    const w = h * d.w / d.h;
    const hang = d.type === 'hang';

    const pivot = new THREE.Group();
    const body = new THREE.Group();
    pivot.add(body);

    if (hang) {
      const chain = p.chain || 0;
      pivot.position.set(p.x, TOP, p.z);
      body.position.y = -chain - h / 2;
      if (chain > 0) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, chain + 0.4, 6), new THREE.MeshBasicMaterial({ color: '#2a2016' }));
        c.position.y = -(chain + 0.4) / 2 + 0.2;
        pivot.add(c);
      }
    } else {
      pivot.position.set(p.x, layout.shelf.y, p.z);
      body.position.y = h / 2;
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.25, 0.55), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(p.x, layout.shelf.y + 0.005, p.z + 0.05);
      scene.add(sh);
      p._shadow = sh;
    }

    const mat = new THREE.MeshBasicMaterial({ map: a.tex, transparent: true, alphaTest: 0.04, toneMapped: false, depthWrite: true });
    mat.color.setScalar(0.12);
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    photo.renderOrder = 2;
    body.add(photo);

    // glow behind the globe + a real light that pools on the shelf and wall
    const gx = (d.gx - 0.5) * w, gy = (0.5 - d.gy) * h;
    const glowMat = new THREE.SpriteMaterial({ map: glowTex, color: d.glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const glow = new THREE.Sprite(glowMat);
    const gs = Math.max(w, h * 0.4) * 2.1;
    glow.scale.set(gs, gs, 1);
    glow.position.set(gx, gy, -0.05);
    glow.renderOrder = 1;
    body.add(glow);

    const light = new THREE.PointLight(new THREE.Color(d.glow).lerp(new THREE.Color('#ffb36b'), 0.4), 0, 0, 2);
    light.position.set(gx, gy, 0.25);
    body.add(light);

    scene.add(pivot);
    const lamp = {
      d, p, pivot, body, photo, mat, glow, glowMat, light, w, h, a, hang,
      theta: 0, omega: 0, phase: Math.random() * 6.28,
      k: hang ? 9.8 / ((p.chain || 0) + h * 0.6) * 0.6 : 38,
      power: 0, hover: 0, flicker: 0
    };
    photo.userData.lamp = lamp;
    lamps.push(lamp);
  }

  function clearLamps() {
    lamps.forEach(l => {
      scene.remove(l.pivot);
      if (l.p._shadow) { scene.remove(l.p._shadow); l.p._shadow.geometry.dispose(); }
      l.pivot.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== woodMat) o.material.dispose(); });
    });
    lamps.length = 0;
  }

  function buildLayout(aspect) {
    const key = aspect < 0.95 ? 'tall' : 'wide';
    if (key === layoutKey) return;
    const prevPower = lamps.length ? lamps[0].power : 0;
    layoutKey = key;
    layout = LAYOUTS[key];
    clearLamps();
    buildShelf(layout.shelf);
    layout.lamps.forEach(makeLamp);
    lamps.forEach(l => { l.power = prevPower; });
  }

  /* ---- Post processing --------------------------------------------------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.6, 0.62);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const sceneShift = { x: 0 };
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    const aspect = w / h;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    buildLayout(aspect);
    // on narrower desktops, pan the camera right so the lamps never sit under the headline
    sceneShift.x = layoutKey === 'wide' ? Math.max(0, (1.75 - aspect) * 3.2) : 0;
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---- Pointer: hover, sweep, click -------------------------------------- */
  const mouse = { x: 0, y: 0, px: -9999, py: -9999, vx: 0, inside: false };
  const ndc = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  let hovered = null;
  const tag = document.querySelector('[data-lamp-tag]');

  hero.addEventListener('pointermove', e => {
    const rect = hero.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (mouse.px > -9999) mouse.vx = mouse.vx * 0.6 + (x - mouse.px) * 0.4;
    mouse.px = x; mouse.py = y;
    mouse.x = (x / rect.width) * 2 - 1;
    mouse.y = -(y / rect.height) * 2 + 1;
    mouse.inside = true;
  });
  hero.addEventListener('pointerleave', () => { mouse.inside = false; mouse.px = -9999; });

  // only count a hit where the photo is actually opaque
  function pick() {
    ndc.set(mouse.x, mouse.y);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(lamps.map(l => l.photo), false);
    for (const h of hits) {
      const l = h.object.userData.lamp;
      const mx = Math.min(l.a.mw - 1, Math.floor(h.uv.x * l.a.mw));
      const my = Math.min(l.a.mh - 1, Math.floor((1 - h.uv.y) * l.a.mh));
      if (l.a.mask[(my * l.a.mw + mx) * 4 + 3] > 60) return l;
    }
    return null;
  }

  function productOf(l) {
    const d = l.d;
    return { id: d.id, title: d.title, variant: d.variant, price: d.price, img: `assets/lamps/${d.file}.webp`, url: 'https://whispersofistanbul.com' + d.url, glow: d.glow, type: 'lighting' };
  }

  canvas.addEventListener('click', () => {
    const l = pick();
    if (!l) return;
    l.omega += (Math.random() > 0.5 ? 1 : -1) * (l.hang ? 0.35 : 0.8);
    l.flicker = 1;
    window.dispatchEvent(new CustomEvent('woi:quickview', { detail: productOf(l) }));
  });

  // Room light (pull chain)
  const state = { master: 1, masterTarget: 1 };
  const chainBtn = document.querySelector('[data-pullchain]');
  if (chainBtn) {
    chainBtn.addEventListener('click', () => {
      state.masterTarget = state.masterTarget > 0.5 ? 0 : 1;
      hero.classList.toggle('is-dark', state.masterTarget < 0.5);
      chainBtn.setAttribute('aria-pressed', state.masterTarget < 0.5 ? 'true' : 'false');
    });
  }

  // Intro: switch the lamps on one at a time, left to right, with a flicker
  function lightUp() {
    const order = lamps.slice().sort((a, b) => a.p.x - b.p.x);
    order.forEach((l, n) => {
      const start = 200 + n * 170;
      [0.5, 0.08, 0.75, 0.3, 1].forEach((p, s) => setTimeout(() => { l.power = p; }, start + s * 65));
    });
  }
  if (document.documentElement.classList.contains('is-loaded')) lightUp();
  else window.addEventListener('woi:loaded', lightUp, { once: true });

  /* ---- Render loop ------------------------------------------------------- */
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }).observe(hero);

  const clock = new THREE.Clock();
  const v3 = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const DIM = 0.1;

  function tick() {
    requestAnimationFrame(tick);
    if (!visible) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    state.master += (state.masterTarget - state.master) * Math.min(1, dt * 4);
    mouse.vx *= 0.9;

    const h = mouse.inside ? pick() : null;
    if (h !== hovered) {
      hovered = h;
      canvas.style.cursor = h ? 'pointer' : '';
      if (tag) {
        tag.classList.toggle('is-on', !!h);
        if (h) tag.innerHTML = `<span>${h.d.title}</span><b>$${h.d.price.toFixed(2)}</b><i>Shop →</i>`;
      }
    }

    const W = hero.clientWidth, H = hero.clientHeight;
    lamps.forEach(l => {
      // cursor sweeping past the globe pushes the lamp
      l.glow.getWorldPosition(v3);
      v3.project(camera);
      const sx = (v3.x * 0.5 + 0.5) * W, sy = (-v3.y * 0.5 + 0.5) * H;
      const dist = Math.hypot(sx - mouse.px, sy - mouse.py);
      const reach = 200;
      let force = 0;
      if (mouse.inside && dist < reach && !reduced) force = mouse.vx * (l.hang ? 0.028 : 0.05) * (1 - dist / reach);

      const wind = reduced || !l.hang ? 0 : Math.sin(t * 0.7 + l.phase) * 0.012;
      const alpha = -l.k * l.theta - (l.hang ? 0.9 : 5) * l.omega + force;
      l.omega += alpha * dt;
      l.theta += l.omega * dt;
      l.pivot.rotation.z = l.theta + wind;

      l.hover += ((hovered === l ? 1 : 0) - l.hover) * Math.min(1, dt * 8);
      l.flicker *= 0.92;
      const p = l.power * state.master;
      const breathe = 1 + Math.sin(t * 2.1 + l.phase) * 0.03;
      l.mat.color.setScalar(DIM + (1 - DIM) * p);
      l.glowMat.opacity = p * (0.55 + l.hover * 0.35) * breathe + l.flicker * 0.5;
      l.light.intensity = p * (l.hang ? 7 : 4.5) * breathe + l.flicker * 6;
      l.body.scale.setScalar(1 + l.hover * 0.035);
    });

    // price tag follows the hovered lamp
    if (hovered && tag) {
      v3.set(0, hovered.h / 2, 0);
      hovered.body.localToWorld(v3);
      v3.project(camera);
      const tx = (v3.x * 0.5 + 0.5) * W, ty = (-v3.y * 0.5 + 0.5) * H;
      tag.style.transform = `translate(${tx}px, ${Math.max(90, ty - 12)}px) translate(-50%, -100%)`;
    }

    // camera drifts with the pointer
    const [lx, ly] = layout.look;
    const tx = (mouse.inside ? mouse.x * 0.5 : Math.sin(t * 0.15) * 0.25) + sceneShift.x;
    const ty = mouse.inside ? mouse.y * 0.3 : 0;
    camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 2);
    camera.position.y += (ty + ly * 0.4 - camera.position.y) * Math.min(1, dt * 2);
    camera.lookAt(lookTarget.set(lx + sceneShift.x, ly, 0));

    wallMat.color.copy(wallBase).multiplyScalar(0.3 + state.master * 0.7);
    composer.render();
  }
  hero.classList.add('has-webgl');
  tick();
})();
