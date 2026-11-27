/* ==========================================================================
   Whispers of Istanbul — homepage interactions
   GSAP + ScrollTrigger + Flip, Lenis smooth scroll
   ========================================================================== */
(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const hasGsap = !!window.gsap;
  const IMG = 'https://whispersofistanbul.com/wp-content/uploads/';
  const money = n => '$' + n.toFixed(2);
  const srcOf = p => (/^(https?:|assets\/)/.test(p.img) ? p.img : IMG + p.img);

  if (hasGsap) gsap.registerPlugin(ScrollTrigger, window.Flip || {});

  /* ---------- Products (mirrors Shopify product JSON) ------------------ */
  const products = [
    { id: 'seven-globe-classic', title: '7 Globe Classic Chandelier', variant: '10″ globes', price: 509.99, type: 'lighting', img: '2022/07/7-webtop-02-600x600.jpg', img2: '2022/07/t-globe-webtop-01-600x600.jpg', badge: 'Bestseller', sw: ['#efe7d3', '#c8182f', '#22b8b0'] },
    { id: 'six-globe-mosaic', title: '6 Globe Chandelier, Centre Mosaic', variant: '6″ globes', price: 529.99, from: true, type: 'lighting', img: '2022/07/6-globe-6-03-600x600.jpg', img2: '2022/07/6-globe-6-01-600x600.jpg', sw: ['#f5a623', '#2459b8', '#1f9a55'] },
    { id: 'tower-blue-inlay', title: 'Tower Lamp, Blue Inlay', variant: '10″ globe', price: 99.99, type: 'lighting', img: '2021/03/blue-02-600x600.jpg', img2: '2021/03/blue-01-600x600.jpg', badge: 'Handmade', sw: ['#1f9a55', '#2459b8', '#c8182f'] },
    { promo: true },
    { id: 'bar-pendant-wide', title: 'Bar Pendant Light, Wide', variant: 'Ceiling', price: 149.99, type: 'lighting', img: '2022/07/WIDE-03-600x600.jpg', img2: '2022/07/wide-angle-bar-light-1-600x600.jpg', sw: ['#f5a623', '#e5678f', '#22b8b0'] },
    { id: 'plate-12', title: 'Decorative Ceramic Plate', variant: '12″ · hand-painted', price: 44.99, type: 'ceramics', img: '2019/11/CP25-04-600x600.jpg', img2: '2021/05/CP25-01-600x600.jpg', badge: 'Gift idea' },
    { id: 'dessert-bowl', title: 'Footed Dessert Bowl', variant: '15 cm', price: 17.99, type: 'ceramics', img: '2022/07/DB06-600x600.jpg', img2: '2022/07/DB01-1-600x600.jpg' },
    { id: 'spoon-rest', title: 'Spoon Rest', variant: 'Hand-painted', price: 19.99, type: 'ceramics', img: '2021/03/SPOON-REST-2-600x600.jpg', img2: '2021/03/SPOON-REST-1-600x600.jpg' }
  ];

  const grid = $('[data-product-grid]');
  if (grid) {
    grid.innerHTML = products.map(p => {
      if (p.promo) {
        return `<a href="#studio" class="card card--promo" data-type="all lighting">
          <span class="card__promo-eyebrow">Can’t pick a colour?</span>
          <span class="card__promo-title">Design a combination that’s <em>yours alone</em></span>
          <span class="card__promo-cta">Open the colour studio →</span>
          <span class="card__promo-orb"></span>
        </a>`;
      }
      return `<article class="card" data-type="all ${p.type}" data-id="${p.id}">
        <a href="#" class="card__media" data-cursor="View">
          ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
          <img src="${IMG + p.img}" alt="${p.title}" loading="lazy">
          <img class="card__alt" src="${IMG + p.img2}" alt="" loading="lazy">
          <button class="quick" data-add="${p.id}" aria-label="Add ${p.title} to cart"><span>Quick add</span><b>+</b></button>
        </a>
        <div class="card__info">
          <div>
            <h3 class="card__title"><a href="#">${p.title}</a></h3>
            <p class="card__variant">${p.variant}</p>
          </div>
          <p class="card__price">${p.from ? '<small>from</small> ' : ''}${money(p.price)}</p>
        </div>
        ${p.sw ? `<div class="card__sw">${p.sw.map(c => `<i style="background:${c}"></i>`).join('')}<span>+ custom</span></div>` : ''}
      </article>`;
    }).join('');
  }

  /* ---------- Loader -------------------------------------------------- */
  const loader = $('.loader');
  let loadedFired = false;
  function finishLoading() {
    if (loadedFired) return;
    loadedFired = true;
    document.documentElement.classList.add('is-loaded');
    const done = () => {
      window.dispatchEvent(new Event('woi:loaded'));
      heroIntro();
    };
    if (hasGsap && loader) {
      gsap.timeline({ onComplete: () => loader.remove() })
        .to('.loader__bar span', { scaleX: 1, duration: 0.35, ease: 'power2.out' })
        .to('.loader__inner', { opacity: 0, y: -20, duration: 0.4, ease: 'power2.in' })
        .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '-=0.1')
        .add(done, '-=0.55');
    } else {
      if (loader) loader.remove();
      done();
    }
  }
  if (hasGsap) gsap.to('.loader__bar span', { scaleX: 0.7, duration: 1.4, ease: 'power1.out' });
  window.addEventListener('load', () => setTimeout(finishLoading, 300));
  setTimeout(finishLoading, 3500); // never block on slow images

  function heroIntro() {
    if (!hasGsap) return;
    gsap.timeline()
      .from('.hero__title .line > span', { yPercent: 110, rotate: 3, duration: 1.2, stagger: 0.1, ease: 'expo.out' })
      .from('.hero .eyebrow', { opacity: 0, y: 14, duration: 0.8, ease: 'power3.out' }, 0.2)
      .from('.hero__sub, .hero__ctas > *', { opacity: 0, y: 24, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.45)
      .from('.pullchain', { y: -160, duration: 1.4, ease: 'elastic.out(1, 0.4)' }, 0.6)
      .from('.hero__foot', { opacity: 0, duration: 0.8 }, 0.9)
      .from('.header__row', { yPercent: -100, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.1);
  }

  /* ---------- Lenis smooth scroll ------------------------------------ */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    closeAll();
    lenis ? lenis.scrollTo(el, { offset: -60, duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- Header state ------------------------------------------- */
  const header = $('#header');
  const hero = $('#hero');
  let lastY = 0;
  function onScroll() {
    const y = window.scrollY;
    const heroH = hero ? hero.offsetHeight - 90 : 200;
    header.classList.toggle('is-solid', y > heroH);
    header.classList.toggle('is-hidden', y > 400 && y > lastY && !header.matches(':hover'));
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Hero lamp toast ---------------------------------------- */
  const toast = $('[data-lamp-toast]');
  let toastT;
  if (hero && toast) {
    hero.addEventListener('woi:lamp', e => {
      const { name, colors } = e.detail;
      toast.innerHTML = `<span class="hero__toast-sw" style="background:conic-gradient(${colors.join(',')})"></span> Now glowing in <b>${name}</b>`;
      toast.classList.add('is-on');
      clearTimeout(toastT);
      toastT = setTimeout(() => toast.classList.remove('is-on'), 2200);
    });
  }

  /* ---------- Custom cursor ------------------------------------------ */
  const cursor = $('.cursor');
  if (cursor && fine && hasGsap) {
    const label = $('.cursor__label', cursor);
    const xTo = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
    const yTo = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
    window.addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); cursor.classList.add('is-on'); });
    document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button');
      cursor.classList.toggle('is-label', !!t && !e.target.closest('.quick'));
      cursor.classList.toggle('is-link', !t && !!link);
      if (t) label.textContent = t.dataset.cursor;
    });
  }

  /* ---------- Magnetic buttons --------------------------------------- */
  if (fine && hasGsap) {
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.25);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Split headings + reveals ------------------------------- */
  $$('[data-split]').forEach(h => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.innerHTML = `<span>${part}</span>`;
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(h);
  });

  if (hasGsap && !reduced) {
    $$('[data-split]').forEach(h => {
      gsap.from($$('.w > span', h), {
        yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.05,
        scrollTrigger: { trigger: h, start: 'top 85%' }
      });
    });

    const revealSel = '.eyebrow:not(.hero .eyebrow), .cats__intro, .studio__lede, .control, .studio__summary, .iznik__copy > p, .motifs li, .workshop__lede, .facts li, .ticket, .visit__copy > p, .visit__copy address, .letter p, .letter__form, .footer__grid > *';
    ScrollTrigger.batch(revealSel, {
      start: 'top 90%',
      onEnter: els => gsap.from(els, { opacity: 0, y: 28, duration: 0.9, stagger: 0.07, ease: 'power3.out', overwrite: true }),
      once: true
    });

    ScrollTrigger.batch('.card', {
      start: 'top 92%',
      onEnter: els => gsap.from(els, { opacity: 0, y: 60, duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity' }),
      once: true
    });
  }

  /* ---------- Categories: horizontal pinned scroll ------------------- */
  const track = $('[data-cats-track]');
  const prog = $('[data-cats-progress]');
  if (hasGsap && track) {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const dist = () => track.scrollWidth - window.innerWidth + 64;
      const tween = gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: '.cats',
          pin: '.cats__pin',
          start: 'top top',
          end: () => '+=' + dist(),
          scrub: 0.8,
          invalidateOnRefresh: true,
          onUpdate: self => { if (prog) prog.style.transform = `scaleX(${self.progress})`; }
        }
      });
      $$('.cat__media img', track).forEach(img => {
        gsap.fromTo(img, { xPercent: -8 }, {
          xPercent: 8, ease: 'none',
          scrollTrigger: { trigger: img.closest('.cat'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
        });
      });
      return () => { gsap.set(track, { x: 0 }); };
    });
  }

  /* ---------- Product filter tabs (Flip) ----------------------------- */
  const tabs = $$('.tab');
  const ink = $('.tabs__ink');
  function moveInk(btn) {
    if (!ink || !btn) return;
    ink.style.width = btn.offsetWidth + 'px';
    ink.style.transform = `translateX(${btn.offsetLeft}px)`;
  }
  moveInk($('.tab.is-active'));
  window.addEventListener('resize', () => moveInk($('.tab.is-active')));
  tabs.forEach(tab => tab.addEventListener('click', () => {
    tabs.forEach(t => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
    tab.classList.add('is-active');
    tab.setAttribute('aria-selected', 'true');
    moveInk(tab);
    const f = tab.dataset.filter;
    const cards = $$('.card', grid);
    const st = window.Flip ? Flip.getState(cards) : null;
    cards.forEach(c => c.classList.toggle('is-hidden', !c.dataset.type.split(' ').includes(f)));
    if (st) {
      Flip.from(st, {
        duration: 0.7, ease: 'power3.inOut', absolute: true, scale: true,
        onEnter: els => gsap.fromTo(els, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.6 }),
        onLeave: els => gsap.to(els, { opacity: 0, scale: 0.9, duration: 0.4 }),
        onComplete: () => ScrollTrigger.refresh()
      });
    }
  }));

  /* ---------- Cart --------------------------------------------------- */
  const cart = [];
  const drawer = $('[data-cart]');
  const scrim = $('[data-scrim]');
  const FREE_LOCAL = 150; // e.g. free local delivery threshold — set real value in Shopify
  function renderCart() {
    const list = $('[data-cart-items]');
    const count = cart.reduce((a, i) => a + i.qty, 0);
    const total = cart.reduce((a, i) => a + i.qty * i.p.price, 0);
    $$('[data-cart-count]').forEach(el => { el.textContent = count; el.classList.toggle('has', count > 0); });
    $('[data-cart-count-label]').textContent = `(${count})`;
    $('[data-cart-total]').textContent = money(total);
    const left = FREE_LOCAL - total;
    $('[data-ship-msg]').innerHTML = !count ? 'Add something lovely to begin.' : left > 0
      ? `You’re <b>${money(left)}</b> away from free local delivery` : 'You’ve unlocked <b>free local delivery</b> ✦';
    $('[data-ship-bar]').style.transform = `scaleX(${Math.min(1, total / FREE_LOCAL)})`;
    list.innerHTML = cart.length ? cart.map(i => `
      <li class="line">
        <img src="${srcOf(i.p)}" alt="" class="${i.p.img.startsWith('assets/') ? 'is-cutout' : ''}">
        <div><p class="line__t">${i.p.title}</p><p class="line__v">${i.p.variant}</p>
          <div class="qty"><button data-q="-" data-id="${i.p.id}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-q="+" data-id="${i.p.id}" aria-label="Increase">+</button></div>
        </div>
        <b>${money(i.p.price * i.qty)}</b>
      </li>`).join('') : '<li class="drawer__empty">Your cart is empty — the lamps are waiting.</li>';
  }
  function openCart() {
    drawer.classList.add('is-open');
    scrim.classList.add('is-on');
    drawer.setAttribute('aria-hidden', 'false');
    lenis && lenis.stop();
  }
  function closeAll() {
    [drawer, $('[data-search]'), $('[data-mnav]'), $('[data-qv]')].forEach(el => { if (el) { el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true'); } });
    scrim && scrim.classList.remove('is-on');
    lenis && lenis.start();
  }
  function addToCart(id, fromEl) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const line = cart.find(i => i.p.id === id);
    line ? line.qty++ : cart.push({ p, qty: 1 });
    renderCart();
    flyToCart(fromEl, p);
  }
  function flyToCart(fromEl, p) {
    const target = $('.cart-btn');
    if (!hasGsap || !fromEl || !target) { openCart(); return; }
    const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    const dot = document.createElement('img');
    dot.src = srcOf(p);
    dot.className = 'fly';
    document.body.appendChild(dot);
    gsap.set(dot, { x: a.left + a.width / 2 - 30, y: a.top + a.height / 2 - 30 });
    gsap.timeline({ onComplete: () => { dot.remove(); bump(); setTimeout(openCart, 150); } })
      .to(dot, { x: b.left + b.width / 2 - 30, duration: 0.8, ease: 'power2.inOut' }, 0)
      .to(dot, { y: b.top + b.height / 2 - 30, duration: 0.8, ease: 'back.in(1.6)' }, 0)
      .to(dot, { scale: 0.2, opacity: 0.4, duration: 0.8, ease: 'power2.in' }, 0);
  }
  function bump() {
    if (hasGsap) gsap.fromTo('.cart-btn', { scale: 1.25 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,0.4)' });
  }
  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { e.preventDefault(); addToCart(add.dataset.add, add); return; }
    const q = e.target.closest('[data-q][data-id]');
    if (q) {
      const line = cart.find(i => i.p.id === q.dataset.id);
      if (line) {
        line.qty += q.dataset.q === '+' ? 1 : -1;
        if (line.qty <= 0) cart.splice(cart.indexOf(line), 1);
        renderCart();
      }
    }
  });
  /* ---------- Quick view (opened by clicking a lamp in the hero) ----- */
  const qv = $('[data-qv]');
  let qvProduct = null;
  window.addEventListener('woi:quickview', e => {
    const p = e.detail;
    if (!products.find(x => x.id === p.id)) products.push(p);
    qvProduct = p;
    $('[data-qv-img]').src = srcOf(p);
    $('[data-qv-img]').alt = p.title;
    $('[data-qv-title]').textContent = p.title;
    $('[data-qv-variant]').textContent = p.variant;
    $('[data-qv-price]').textContent = money(p.price);
    $('[data-qv-link]').href = p.url || '#';
    $('[data-qv-media]').style.setProperty('--glow', p.glow || '#e48a2e');
    qv.classList.add('is-open');
    qv.setAttribute('aria-hidden', 'false');
    scrim.classList.add('is-on');
    lenis && lenis.stop();
    if (hasGsap) {
      gsap.fromTo('[data-qv-img]', { y: -40, rotate: -4, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 1.1, ease: 'elastic.out(1, 0.55)', delay: 0.15 });
      gsap.fromTo('.qv__body > *', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', delay: 0.2 });
    }
    setTimeout(() => $('[data-qv-add]').focus(), 400);
  });
  $('[data-qv-add]') && $('[data-qv-add]').addEventListener('click', e => {
    if (!qvProduct) return;
    const from = $('[data-qv-img]');
    const id = qvProduct.id;
    qv.classList.remove('is-open');
    qv.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('is-on');
    addToCart(id, from);
  });

  $$('[data-open-cart]').forEach(b => b.addEventListener('click', openCart));
  $$('[data-close-cart], [data-close-search], [data-close-nav], [data-close-qv]').forEach(b => b.addEventListener('click', closeAll));
  scrim && scrim.addEventListener('click', closeAll);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  renderCart();

  /* ---------- Search overlay ----------------------------------------- */
  const search = $('[data-search]');
  const sInput = $('[data-search-input]');
  const sResults = $('[data-search-results]');
  function runSearch(q) {
    q = q.trim().toLowerCase();
    const hits = q ? products.filter(p => !p.promo && (p.title + ' ' + p.variant + ' ' + p.type).toLowerCase().includes(q)) : [];
    sResults.innerHTML = hits.map(p => `<li><a href="#"><img src="${srcOf(p)}" alt=""><span>${p.title}<small>${p.variant}</small></span><b>${money(p.price)}</b></a></li>`).join('')
      || (q ? '<li class="search__none">No pieces match that yet — try “lamp” or “plate”.</li>' : '');
    if (hasGsap) gsap.from($$('li', sResults), { opacity: 0, y: 12, stagger: 0.04, duration: 0.4 });
  }
  $$('[data-open-search]').forEach(b => b.addEventListener('click', () => {
    search.classList.add('is-open');
    search.setAttribute('aria-hidden', 'false');
    scrim.classList.add('is-on');
    lenis && lenis.stop();
    setTimeout(() => sInput.focus(), 300);
  }));
  sInput && sInput.addEventListener('input', () => runSearch(sInput.value));
  $$('[data-q]:not([data-id])').forEach(b => b.addEventListener('click', () => { sInput.value = b.dataset.q; runSearch(b.dataset.q); }));

  /* ---------- Mobile nav --------------------------------------------- */
  const mnav = $('[data-mnav]');
  $$('[data-open-nav]').forEach(b => b.addEventListener('click', () => {
    mnav.classList.add('is-open');
    mnav.setAttribute('aria-hidden', 'false');
    lenis && lenis.stop();
    if (hasGsap) gsap.from($$('a', mnav), { yPercent: 100, opacity: 0, stagger: 0.05, duration: 0.7, ease: 'expo.out', delay: 0.15 });
  }));

  /* ---------- Craft sticky steps ------------------------------------- */
  const steps = $$('.step');
  const frames = $$('.craft__frame img');
  const num = $('[data-craft-num]');
  function setStep(i) {
    frames.forEach((f, n) => f.classList.toggle('is-active', n === i));
    steps.forEach((s, n) => s.classList.toggle('is-active', n === i));
    if (num) num.textContent = String(i + 1).padStart(2, '0');
  }
  if (hasGsap) {
    steps.forEach((s, i) => ScrollTrigger.create({
      trigger: s, start: 'top 60%', end: 'bottom 60%',
      onToggle: self => { if (self.isActive) setStep(i); }
    }));
  }
  setStep(0);

  /* ---------- Parallax ------------------------------------------------ */
  if (hasGsap && !reduced) {
    $$('[data-speed]').forEach(el => {
      gsap.to(el, {
        yPercent: parseFloat(el.dataset.speed) * -100, ease: 'none',
        scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
    gsap.fromTo('.workshop__bg img', { yPercent: -10, scale: 1.15 }, {
      yPercent: 10, ease: 'none',
      scrollTrigger: { trigger: '.workshop', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    gsap.from('.visit__media img', {
      scale: 1.3, ease: 'none',
      scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'center center', scrub: true }
    });
    gsap.from('.visit__media', {
      clipPath: 'inset(18% 12% 18% 12% round 200px 200px 0 0)', ease: 'none',
      scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'center center', scrub: true }
    });
    gsap.to('.iznik__tulip', {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: { trigger: '.iznik', start: 'top 70%', end: 'center center', scrub: true }
    });
  }

  /* ---------- Workshop countdown ------------------------------------- */
  // Dates from the current site — update in Shopify via section settings / metafields
  const sessions = [new Date('2026-11-21T11:00:00-05:00'), new Date('2026-12-12T11:00:00-05:00')];
  const cd = $('[data-countdown]');
  if (cd) {
    const next = sessions.find(d => d > new Date());
    const dateEl = $('[data-ws-date]');
    if (!next) {
      dateEl.textContent = 'New dates soon';
      cd.style.display = 'none';
    } else {
      dateEl.textContent = next.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
      const set = (k, v) => { const el = $(`[data-cd="${k}"]`, cd); const s = String(v).padStart(2, '0'); if (el.textContent !== s) el.textContent = s; };
      const tickCd = () => {
        let s = Math.max(0, Math.floor((next - new Date()) / 1000));
        set('d', Math.floor(s / 86400)); s %= 86400;
        set('h', Math.floor(s / 3600)); s %= 3600;
        set('m', Math.floor(s / 60));
        set('s', s % 60);
      };
      tickCd();
      setInterval(tickCd, 1000);
    }
  }

  /* ---------- Newsletter (demo) -------------------------------------- */
  const form = $('[data-newsletter]');
  form && form.addEventListener('submit', e => {
    e.preventDefault();
    form.hidden = true;
    $('[data-newsletter-ok]').hidden = false;
  });

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
