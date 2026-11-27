/* ==========================================================================
   Shared bits for the v2 / v3 concepts
   - WOI_CATALOG: real lamps (cut-out photos) with prices + links
   - WOI_SHOP: tiny cart (count badge + "added" toast + fly-to-cart)
   - version switcher pill for client review (remove before launch)
   ========================================================================== */
(function () {
  const L = 'assets/lamps/';
  const SITE = 'https://whispersofistanbul.com';
  window.WOI_CATALOG = [
    { id: 'tower-gold', title: 'Tower Lamp, Gold', variant: '10″ globe', price: 114.99, cut: L + 'gold-tower-1.webp', glow: '#ffc23a', mood: 'saffron', url: SITE + '/shop/tower-lamp-gold/' },
    { id: 'crescent', title: 'Crescent Arm Lamp', variant: 'Table lamp', price: 114.99, cut: L + 'crescent-1.webp', glow: '#e0405a', mood: 'ruby', url: SITE + '/shop/crescent-arm-lamp/' },
    { id: 'tower-blue', title: 'Tower Lamp, Blue Inlay', variant: '10″ globe', price: 99.99, cut: L + 'blue-01.webp', glow: '#2fb39a', mood: 'turquoise', url: SITE + '/shop/tower-lamp-10-globe-blue-inlay/' },
    { id: 'tower-silver', title: 'Tower Lamp, Silver Base', variant: '10″ globe', price: 114.99, cut: L + 'silver-tower-1.webp', glow: '#2f6bff', mood: 'cobalt', url: SITE + '/shop/tower-lamp-silver-10-globe/' },
    { id: 'jug', title: 'Jug Lamp', variant: 'Table lamp', price: 129.99, cut: L + 'jug-lamp-6.webp', glow: '#f3d9a6', mood: 'pearl', url: SITE + '/shop/jug-lamp/' },
    { id: 'tower-orange', title: 'Tower Lamp', variant: '10″ globe', price: 99.99, cut: L + 'tl3-or.webp', glow: '#ff7a3a', mood: 'amber', url: SITE + '/shop/5000/' },
    { id: 'swan', title: 'Swan Lamp, Brass Base', variant: '10″ globe', price: 114.99, cut: L + 'slb01.webp', glow: '#ffb020', mood: 'saffron', url: SITE + '/shop/swan-lamp/' },
    { id: 'minaret', title: 'Minaret Lamp', variant: 'Table lamp', price: 124.99, cut: L + 'mnl-1-3.webp', glow: '#ffb347', mood: 'amber', url: SITE + '/shop/minaret-lamp/' },
    { id: 'pendant-14', title: 'Single Globe Pendant', variant: '14″ round globe', price: 189.99, cut: L + 'size-14-01.webp', glow: '#ff5a2a', mood: 'ruby', hang: true, url: SITE + '/shop/single-globe-pendant-lights-14-round-globes/' },
    { id: 'cluster-5', title: '5 Globe Cluster Chandelier', variant: '10″ globes', price: 369.99, cut: L + '5-globe-chandelier-10-inch-blue-png.webp', glow: '#3f9dff', mood: 'cobalt', hang: true, url: SITE + '/shop/5-globe-cluster-chandelier-10-globes/' }
  ];

  const money = n => '$' + n.toFixed(2);
  let count = 0;
  let toastT;

  function toast(html) {
    let t = document.querySelector('.woi-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'woi-toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.innerHTML = html;
    t.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('is-on'), 2600);
  }

  window.WOI_SHOP = {
    money,
    add(p, fromEl) {
      count++;
      const done = () => {
        document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = count; el.classList.add('has'); });
        if (window.gsap) gsap.fromTo('[data-cart-btn]', { scale: 1.3 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1,0.4)' });
        toast(`<img src="${p.cut}" alt=""><span><b>${p.title}</b> added to your cart</span><em>${money(p.price)}</em>`);
      };
      const target = document.querySelector('[data-cart-btn]');
      if (!fromEl || !target || !window.gsap) return done();
      const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
      const img = document.createElement('img');
      img.src = p.cut;
      img.className = 'woi-fly';
      document.body.appendChild(img);
      gsap.set(img, { x: a.left + a.width / 2 - 30, y: a.top + a.height / 2 - 45 });
      gsap.timeline({ onComplete: () => { img.remove(); done(); } })
        .to(img, { x: b.left + b.width / 2 - 30, duration: 0.85, ease: 'power2.inOut' }, 0)
        .to(img, { y: b.top + b.height / 2 - 45, duration: 0.85, ease: 'back.in(1.5)' }, 0)
        .to(img, { scale: 0.25, opacity: 0.5, duration: 0.85, ease: 'power2.in' }, 0);
    }
  };

  // Version switcher (for presenting the concepts)
  const here = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  const nav = document.createElement('nav');
  nav.className = 'woi-versions';
  nav.setAttribute('aria-label', 'Design versions');
  nav.innerHTML = [['v1', 'V1', 'Boutique'], ['v2', 'V2', 'Kaleidoscope'], ['v3', 'V3', 'Gallery'], ['v4', 'V4', 'Night Bazaar'], ['v5', 'V5', 'Shatter']]
    .map(([f, v, l]) => `<a href="${f}.html" class="${here === f ? 'is-on' : ''}"><b>${v}</b><span> · ${l}</span></a>`).join('');
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(nav));
})();
