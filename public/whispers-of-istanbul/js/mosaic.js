/* ==========================================================================
   Whispers of Istanbul — shared mosaic engine
   Colourways + pattern maths used by BOTH the three.js hero lamps
   and the 2D Colour Studio globe. Exposes window.WOI.
   Palette order: [primary, accent, secondary, ground (deep), bead (light)]
   ========================================================================== */
(function () {
  const palettes = [
    { key: 'turquoise', name: 'Bazaar Turquoise', colors: ['#22b8b0', '#f3c14a', '#e8692c', '#0b4f57', '#f6eedb'] },
    { key: 'ruby',      name: 'Ottoman Ruby',     colors: ['#c8182f', '#f2a93b', '#e86a5a', '#4a0b16', '#f7dfa0'] },
    { key: 'saffron',   name: 'Saffron Sun',      colors: ['#f5a623', '#e2502c', '#ffd86b', '#6b2a0c', '#fff1cf'] },
    { key: 'cobalt',    name: 'Iznik Cobalt',     colors: ['#2459b8', '#58b6e6', '#d63c2f', '#0e2456', '#f3efe4'] },
    { key: 'emerald',   name: 'Emerald Garden',   colors: ['#1f9a55', '#b6d84d', '#f1b72f', '#0b3d24', '#fbe9b7'] },
    { key: 'rose',      name: 'Rose Lokum',       colors: ['#e5678f', '#f9b8c8', '#f0b44c', '#5a1631', '#fff0e6'] },
    { key: 'pearl',     name: 'Midnight Pearl',   colors: ['#efe7d3', '#cdb57a', '#8ea0c2', '#2a2f45', '#ffffff'] }
  ];

  const patterns = ['rosette', 'chevron', 'starfield'];

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* u: 0..1 around the globe, v: -1 (bottom) .. 1 (top). Returns palette index 0..4 */
  function patternIndex(pattern, u, v) {
    const av = Math.abs(v);
    if (av > 0.88) return 3;            // dark rim at the openings
    if (av > 0.8) return 4;             // bead ring

    if (pattern === 'chevron') {
      const k = u * 12;
      const zig = Math.abs((k % 1) - 0.5) * 2;
      const y = (v + 0.8) * 4.4 + zig * 1.1;
      const band = Math.floor(y);
      if (y - band < 0.16) return 4;
      return [3, 0, 1, 2, 0, 3, 2, 1, 0][((band % 9) + 9) % 9];
    }

    if (pattern === 'starfield') {
      const n = 9;
      const rowsV = [-0.5, 0, 0.5];
      let best = 9, ang = 0, row = 0;
      for (let i = 0; i < rowsV.length; i++) {
        const off = i === 1 ? 0.5 : 0;
        const cu = u * n + off;
        const fu = cu - Math.floor(cu) - 0.5;
        const dx = fu * (6.283 / n);
        const dy = (v - rowsV[i]) * 1.3;
        const d = Math.hypot(dx, dy);
        if (d < best) { best = d; ang = Math.atan2(dy, dx); row = i; }
      }
      const star = 0.2 * (0.55 + 0.45 * Math.pow(Math.abs(Math.cos(4 * ang)), 2.2));
      if (best < 0.055) return 4;
      if (best < star * 0.55) return 1;
      if (best < star) return row === 1 ? 0 : 2;
      if (best < star + 0.04) return 4;
      return 3;
    }

    // rosette (default)
    const n = 8;
    let best = 9, ang = 0;
    const centres = [[0, 0], [0.5, 0.52], [0.5, -0.52]];
    for (let i = 0; i < centres.length; i++) {
      const cu = u * n + centres[i][0];
      const fu = cu - Math.floor(cu) - 0.5;
      const dx = fu * (6.283 / n);
      const dy = (v - centres[i][1]) * 1.35;
      const d = Math.hypot(dx, dy);
      if (d < best) { best = d; ang = Math.atan2(dy, dx); }
    }
    const r = best / 0.33;
    const petal = 0.72 + 0.28 * Math.cos(8 * ang);
    if (r < 0.2) return 4;
    if (r < 0.42) return 1;
    if (r < petal * 0.78) return 2;
    if (r < petal) return 0;
    if (r < petal + 0.1) return 1;
    return 3;
  }

  /* Equirectangular mosaic texture for a sphere */
  function makeTexture(palette, pattern, seed, w, h) {
    w = w || 1024; h = h || 512;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const rand = rng(seed || 1);
    const rgb = palette.colors.map(hexToRgb);
    g.fillStyle = '#1a120b';
    g.fillRect(0, 0, w, h);
    const cols = 96, rows = 52;
    const cw = w / cols, ch = h / rows, gap = 1.4;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const u = (col + 0.5) / cols;
        const v = 1 - (2 * (r + 0.5)) / rows;
        const [R, G, B] = rgb[patternIndex(pattern, u, v)];
        const j = 0.78 + rand() * 0.34;
        const x0 = col * cw + gap, y0 = r * ch + gap, x1 = (col + 1) * cw - gap, y1 = (r + 1) * ch - gap;
        const jt = () => (rand() - 0.5) * 1.6;
        g.fillStyle = `rgb(${Math.min(255, R * j) | 0},${Math.min(255, G * j) | 0},${Math.min(255, B * j) | 0})`;
        g.beginPath();
        g.moveTo(x0 + jt(), y0 + jt());
        g.lineTo(x1 + jt(), y0 + jt());
        g.lineTo(x1 + jt(), y1 + jt());
        g.lineTo(x0 + jt(), y1 + jt());
        g.closePath();
        g.fill();
        if (rand() > 0.55) {                      // glassy glint
          g.fillStyle = 'rgba(255,255,255,0.10)';
          g.fillRect(x0, y0, (x1 - x0) * 0.45, (y1 - y0) * 0.35);
        }
      }
    }
    return c;
  }

  window.WOI = { palettes, patterns, patternIndex, makeTexture, hexToRgb, rng };
})();
