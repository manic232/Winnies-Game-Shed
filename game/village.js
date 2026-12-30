// The view from the shed window: a sleepy English village, painted afresh for the time of year.
// It's painted on separate sheets, like the scenery in a theatre, so that when you're up at the window the near things can slide past
// the far ones: see layers(). paint() puts them together as one tall picture: daylight on top, and the same scene at dusk underneath.
const Village = (() => {
  const W = 1200, H = 760;
  // The month here, from 0. South of the equator the year's the other way round, so theirs is half a year on from the calendar.
  const month = (now = Daylight.now()) => (now.getMonth() + (Daylight.place(now)[0] < 0 ? 6 : 0)) % 12;
  const season = now => MONTHS[month(now)].season, lawn = () => MONTHS[month()].lawn, snowy = () => !!MONTHS[month()].snow, thick = () => MONTHS[month()].snow === 1, warmth = () => WARMTH[month()], falling = () => MONTHS[month()].falling || 0, wintry = () => [11, 0, 1].includes(month()); // wintry: December to February, when it's grey even while it's dry
  const LOOK = {
    spring: { sky: ['#6fa6d8', '#a9cdea', '#e6f0f2'], cloud: 0.9, far: ['#8fae9c', '#86aa8c'], fields: ['#86b04f', '#9abf58', '#74a348', '#b3c765', '#a5b957'], hedge: '#4d7436', grass: ['#5f9a35', '#7fb447', '#94c455'], leaf: ['#4f8a2e', '#79ae3f', '#b2d265'], lane: '#cdbb98', cover: 1 },
    summer: { sky: ['#3f86cf', '#82b6e4', '#dcebf0'], cloud: 0.6, far: ['#86a69e', '#7c9f84'], fields: ['#7d9d45', '#d3b65c', '#8fa94c', '#dcc473', '#6c9040'], hedge: '#38592a', grass: ['#4d8030', '#6b9a3c', '#8bb04c'], leaf: ['#2c5a22', '#4c7d2d', '#86a844'], lane: '#d8c6a0', cover: 1 },
    autumn: { sky: ['#7f9fbe', '#b9c8d0', '#f1e3c8'], cloud: 1.0, far: ['#a3a79f', '#9c9c84'], fields: ['#a08a4c', '#8c9148', '#b8954f', '#7c6a42', '#a39a52'], hedge: '#6b5528', grass: ['#68803a', '#869447', '#a7a552'], leaf: ['#9a3d14', '#cf6f1c', '#ecab36'], lane: '#bfa980', cover: 0.85 },
    winter: { sky: ['#8ba2b8', '#bccad4', '#efe9e2'], cloud: 1.2, far: ['#c2ccd4', '#cbd3d8'], fields: ['#e3e8ec', '#d7dfe5', '#eceff1', '#dce2e6', '#e6eaed'], hedge: '#6f6f68', grass: ['#d3dce4', '#e6ebf0', '#f6f7f8'], leaf: ['#5b4a3c', '#776353', '#e8edf1'], lane: '#cfd0cf', cover: 0 },
  };

  // The year goes round a month at a time. Each one's a season from above, and whatever's different about it: snow is how deep it is (1 is thick,
  // and less than that is melting), cover how much of the leaf is on the trees, falling how many leaves are blowing about, and lawn the green up close, for shed.js.
  const blend = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const between = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, Array.isArray(a[k]) ? a[k].map((v, i) => blend(v, b[k][i], t)) : typeof a[k] === 'string' ? blend(a[k], b[k], t) : a[k] + (b[k] - a[k]) * t]));
  const { spring, summer, autumn, winter } = LOOK, WHITE = [0.86, 0.90, 0.95], GREEN = [0.36, 0.47, 0.16], TWIGS = ['#4f4236', '#6b5a4a', '#8a7862'];
  const deep = { ...winter, season: 'winter', snow: 1, lawn: WHITE }, high = { ...summer, season: 'summer', lawn: GREEN };
  const MONTHS = [
    deep, // January: thick snow
    { ...winter, season: 'winter', snow: 0.5, lawn: [0.74, 0.78, 0.76], far: ['#b4bec2', '#b3bcba'], fields: ['#dde3e6', '#a4ab8b', '#d0d7da', '#98a07c', '#bfc6b4'], hedge: '#605a4c', grass: ['#7b865a', '#8f986d', '#a5ab84'], leaf: TWIGS, lane: '#bdb5a4' }, // February: it's melting, and the grass is showing
    { ...winter, season: 'winter', snow: 0, lawn: [0.43, 0.46, 0.24], far: ['#9daaa8', '#95a193'], fields: ['#8c8f5b', '#7e8a50', '#998e66', '#84794f', '#939a5e'], hedge: '#5a4e3c', grass: ['#6a7a42', '#7f8d50', '#959f62'], leaf: TWIGS, lane: '#bbad90' }, // March: the snow's gone, but nothing's growing yet
    { ...spring, season: 'spring', cover: 0.2, bud: ['#7c9a3a', '#9dbb4a', '#bdd56a'], leaf: ['#6d6c3e', '#8a9748', '#a9bd5a'], lawn: GREEN }, // April: buds
    { ...spring, season: 'spring', cover: 0.8, lawn: GREEN }, // May: the leaves are out
    high, high, high,
    { ...between(summer, autumn, 0.38), season: 'summer', autumnal: true, cover: 0.95, falling: 9, fallen: 260, leaf: ['#40591f', '#71862f', '#bc9a3b'], lawn: [0.40, 0.46, 0.17] }, // September: they're turning, and the first ones come down
    { ...autumn, season: 'autumn', falling: 30, fallen: 900, lawn: [0.46, 0.44, 0.20] },
    { ...autumn, season: 'autumn', cover: 0.12, falling: 14, fallen: 1100, sky: ['#8796a6', '#b3bcc2', '#e2dcd0'], cloud: 1.2, far: ['#9fa6a5', '#959a8d'], fields: ['#8b8355', '#7b8250', '#958259', '#6c6147', '#878856'], hedge: '#574a30', grass: ['#637240', '#79844a', '#8f955a'], bud: ['#6e3a1c', '#9a5626', '#b5823a'], leaf: ['#5f4326', '#83592c', '#9c7c42'], lane: '#b3a387', lawn: [0.42, 0.43, 0.23] }, // November: the trees are nearly bare
    deep,
  ];
  // The colour of the daylight in each month, in the shed, on the tables and through the window. 0 is about 5,800 K, as a colour temperature, 1 is a golden 5,400 and -1 a cool 6,300.
  // They go by what it's really like, but further apart, or you'd never notice. December to February don't use it, as their light's always grey: see wintry().
  const WARMTH = [0, 0, -0.85, -0.24, 0.42, 1, 1, 1, 1.16, 1.69, -1.04, 0];
  MONTHS[8].season = 'autumn'; // for the sounds, the smoke and so on: it's only the village that still looks like summer

  let stacks = [], pole = [396, 269, 1.02, 468], dial = [395, 391.5, 1.02, 468]; const wall = q => 688 + Math.sin(q * 0.011) * 5; // for life.js: the tops of the chimneys, where the flag goes (each with where it stands), and the top of the garden wall
  const hides = new Map(); // everything in front of the sky, for whatever's going on in it, or goes past behind something
  function front(special = '') { const key = month() + special; if (!hides.has(key)) { if (hides.size > 1) hides.clear(); hides.set(key, layers(month(), true, special).slice(1)); } return hides.get(key); }
  // How much a thing moves goes by how near it is, and that goes by how far down the picture it stands: not at all on the horizon, and 1 at the garden wall. A sheet's `foot` is where it stands, or null for the ground, which goes all the way.
  const OAK = 872; // where the big tree stands: half of it's in sight from inside the shed
  const HORIZON = 430, WALL = 800, by = foot => (foot - HORIZON) / (WALL - HORIZON);
  // The moon when it's full, as it really is from here: the seas where they are, and the bright craters with their rays. It's painted once, big, and it's shrunk to fit. Places on it go from -1 to 1 each way.
  const MOON = [605, 120, 19]; // where it is in the sky, and how big: across, down, and from the middle to the edge. From inside the shed that's two thirds of the way across the window
  let moon_ = null;
  function moon() {
    if (moon_) return moon_; const N = 384, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = N; let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, r = (a, b) => a + rnd() * (b - a);
    x.scale(N / 2, N / 2); x.translate(1, 1); x.beginPath(); x.arc(0, 0, 0.99, 0, 7); x.fillStyle = '#d9d3cb'; x.fill(); x.clip(); const soft = n => { x.filter = n ? `blur(${n * N / 2}px)` : 'none'; };
    const patch = (cx, cy, a, b, turn, colour, much) => { const p = r(0, 6), q = r(0, 6), rag = Array.from({ length: 9 }, (_, j) => r(-0.10, 0.10) / (1 + j * 0.45)); x.globalAlpha = much; x.fillStyle = colour; x.beginPath(); for (let i = 0; i < 110; i++) { const t = i / 110 * Math.PI * 2, k = 1 + 0.09 * Math.sin(t * 3 + p) + 0.07 * Math.sin(t * 5 + q) + rag.reduce((n, v, j) => n + v * Math.sin(t * (j * 2 + 4) + p * j * 3), 0) + r(-0.02, 0.02), u = Math.cos(t) * a * k, v = Math.sin(t) * b * k; x.lineTo(cx + u * Math.cos(turn) - v * Math.sin(turn), cy + u * Math.sin(turn) + v * Math.cos(turn)); } x.fill(); };
    soft(0.07); for (const [cx, cy, a, b] of [[0.26, 0.08, 0.26, 0.24], [0.14, 0.62, 0.34, 0.24], [0.52, 0.42, 0.32, 0.28]]) patch(cx, cy, a, b, 0, '#fffaf0', 0.75); // the bright uplands
    soft(0.012); for (const [cx, cy, a, b, turn, much] of [[0.27, -0.40, 0.09, 0.10, 0.6, 0.75], [0.62, -0.26, 0.12, 0.09, 0.3, 0.70], [0.56, -0.04, 0.09, 0.12, 0.2, 0.60], [-0.58, -0.38, 0.12, 0.16, 0.5, 0.55], [-0.14, 0.18, 0.12, 0.12, 0, 0.45], [-0.10, -0.62, 0.13, 0.05, 0.2, 0.25], [0.28, -0.70, 0.12, 0.05, 0.3, 0.35], [-0.38, -0.44, 0.27, 0.25, 0, 0.80], [-0.22, -0.79, 0.36, 0.045, -0.16, 0.40], [0.14, -0.49, 0.18, 0.16, 0, 0.85], [0.42, -0.28, 0.21, 0.18, 0.5, 0.95], [0.68, -0.52, 0.085, 0.105, -0.4, 0.95], [0.77, -0.17, 0.10, 0.19, -0.25, 0.80], [0.62, 0.09, 0.075, 0.08, 0, 0.75], [0.03, -0.20, 0.12, 0.07, 0, 0.55], [-0.12, -0.03, 0.12, 0.08, 0.4, 0.55],
      [-0.76, -0.06, 0.18, 0.42, 0.12, 0.80], [-0.52, -0.18, 0.24, 0.16, 0, 0.55], [-0.62, 0.27, 0.27, 0.18, 0.5, 0.85], [-0.31, 0.28, 0.20, 0.13, 0, 0.65], [-0.11, 0.41, 0.17, 0.17, 0, 0.85], [-0.39, 0.59, 0.10, 0.085, 0, 0.95], [-0.19, 0.64, 0.07, 0.05, 0, 0.60], [-0.84, 0.41, 0.022, 0.042, -0.3, 0.90]]) patch(cx, cy, a, b, turn, '#8b8582', much); // the seas, which run into each other
    soft(0.012); for (let i = 0; i < 260; i++) { const cx = r(-1, 1), cy = r(-1, 1); patch(cx, cy, r(0.02, 0.07), r(0.015, 0.05), r(0, 3), rnd() < 0.5 ? '#fffaf0' : '#6f6a68', r(0.05, 0.16)); } // none of it's one plain colour
    soft(0.004); patch(-0.34, -0.685, 0.028, 0.018, 0, '#6b6665', 0.9); x.lineCap = 'round';
    for (const [cx, cy, size, rays, far] of [[-0.37, -0.02, 0.040, 26, 0.24], [-0.77, -0.135, 0.022, 12, 0.10], [-0.61, 0.10, 0.026, 16, 0.14], [0.12, 0.70, 0.034, 22, 0.62]]) { // Copernicus, Aristarchus, Kepler and Tycho
      soft(0.05); patch(cx, cy, size * 2.6, size * 2.4, 0, '#fffaf0', 0.55); soft(0.005); x.strokeStyle = '#fffaf0'; for (let i = 0; i < rays; i++) { const t = (i + r(-0.4, 0.4)) / rays * Math.PI * 2, l = far * r(0.45, 1); x.globalAlpha = r(0.10, 0.34); x.lineWidth = r(0.006, 0.016); x.beginPath(); x.moveTo(cx + Math.cos(t) * size, cy + Math.sin(t) * size); x.lineTo(cx + Math.cos(t) * l, cy + Math.sin(t) * l); x.stroke(); } patch(cx, cy, size, size * 0.9, 0, '#fffdf6', 0.9);
    }
    soft(0.003); for (let i = 0; i < 330; i++) { const cx = r(-0.95, 0.95), cy = r(-0.95, 0.95), d = Math.hypot(cx, cy), big = r(0.006, 0.024); if (d > 0.96 || cx + cy * 1.6 < 0.35 && d < 0.84) continue; x.lineWidth = 0.007; const t = Math.atan2(cy, cx), flat = Math.sqrt(1 - d * d); for (const [o, colour] of [[-0.004, '#fffdf6'], [0.004, '#8b8582']]) { x.globalAlpha = 0.20; x.strokeStyle = colour; x.beginPath(); x.ellipse(cx + o, cy + o, big * Math.max(0.3, flat), big, t, 0, 7); x.stroke(); } } // craters, which look narrower towards the edge
    soft(0); x.globalAlpha = 1; const g = x.createRadialGradient(0.10, 0.06, 0.45, 0, 0, 1); g.addColorStop(0, '#4a464a00'); g.addColorStop(0.75, '#4a464a22'); g.addColorStop(1, '#4a464a78'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); // it's round
    return moon_ = c;
  }
  // It's lit from the side the sun's on, going by the real date: see Daylight.moon(). South of the equator they see it the other way up. For the shader: which side's lit, how far across the edge of the shadow comes, and how much of the moon that leaves.
  function phase() { const at = Daylight.moon(), c = Math.cos(at * Math.PI / 180), south = Daylight.place(Daylight.now())[0] < 0; return { at, south, side: (at < 180 ? 1 : -1) * (south ? -1 : 1), edge: c, much: at < 10 || at > 350 ? 0 : (1 - c) / 2 }; }
  function tonight() { // the moon with the dark part left out, but for a trace of it, lit by the light from the earth
    const { south, side, edge, much } = phase(), full = moon(), N = full.width, [c, mask] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: N, height: N })), x = c.getContext('2d'), y = mask.getContext('2d'); if (!much) return c;
    y.translate(N / 2, N / 2); y.scale(N / 2, N / 2); y.filter = `blur(${N * 0.012}px)`; y.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI; y.lineTo(side * Math.sin(t) * 1.1, -Math.cos(t) * 1.1); } for (let i = 60; i >= 0; i--) { const t = i / 60 * Math.PI; y.lineTo(side * edge * Math.sin(t), -Math.cos(t)); } y.fill();
    x.save(); if (south) { x.translate(N, N); x.rotate(Math.PI); } x.drawImage(full, 0, 0); x.restore(); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0);
    x.globalCompositeOperation = 'destination-over'; x.globalAlpha = 0.16 * (1 - much); if (south) { x.translate(N, N); x.rotate(Math.PI); } x.drawImage(full, 0, 0); return c;
  }
  let fine = 1; // how many dots there are to each of its own units. It's painted finer for when you're right up at the window
  function layers(when = month(), dusk = false, special = Daylight.special(), finer = 1) { fine = finer; try { return scene(when, dusk, special); } finally { fine = 1; } } // the furthest first, each as { foot, l, t, w, h, c }: where it goes, and a canvas
  function paint(when, special) {
    const c = document.createElement('canvas'); c.width = W; c.height = H * 2; const x = c.getContext('2d');
    for (const dusk of [false, true]) for (const s of layers(when, dusk, special)) x.drawImage(s.c, s.l, s.t + (dusk ? H : 0), s.w, s.h);
    return c;
  }

  function scene(which, dusk, special) {
    const L = MONTHS[which], { snow } = L, when = L.autumnal ? 'summer' : L.season, bare = L.cover < 0.5, cold = when === 'winter', thick = snow === 1, december = Daylight.special() === 'christmas'; // thick: not melting yet
    stacks = []; let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; // the same every time, so dusk falls on the same village
    const r = (a, b) => a + rnd() * (b - a), pick = v => v[Math.floor(rnd() * v.length)];
    const blur = n => `blur(${n * fine}px)`;
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
    const shade = (h, t) => mix(h, t < 0 ? '#1a1c22' : '#fffbe8', Math.abs(t));
    let x, cur, floor; const all = [], lamps = { push: v => cur.lamps.push(v) }, lights = { push: v => cur.lights.push(v) }; // lights: coloured ones, as [x, y, colour, size]
    // Everything painted after on() goes on a new sheet, only as big as it needs to be, and after ground() it's back on the ground.
    const on = (foot, l, t, r_, b) => { [l, t, r_, b] = [Math.max(0, Math.floor(l)), Math.max(0, Math.floor(t)), Math.min(W, Math.ceil(r_)), Math.min(H, Math.ceil(b))]; const c = document.createElement('canvas'); c.width = Math.ceil((r_ - l) * fine); c.height = Math.ceil((b - t) * fine); x = c.getContext('2d'); x.scale(fine, fine); x.translate(-l, -t); all.push(cur = { foot, l, t, x, lamps: [], lights: [] }); };
    const ground = () => { cur = floor; x = floor.x; }; // lamps: windows to light up after dark, as [x, y, width, height, strength]
    const blob = (cx, cy, rx, ry, fill, a = 1, turn = 0) => { x.globalAlpha = a; x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy, rx, ry, turn, 0, 7); x.fill(); x.globalAlpha = 1; };
    const poly = (pts, fill) => { x.fillStyle = fill; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
    const inside = (pts, fn) => { x.save(); x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); fn(); x.restore(); };
    const down = (y0, y1, ...stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v)); return g; };

    // ---- foliage: hundreds of dabs, lit from the top left ----
    function bush(cx, cy, rx, ry, colours = L.leaf, n = rx * ry * 0.16 + 14, size = 3.2) {
      blob(cx + rx * 0.1, cy + ry * 0.08, rx * 0.86, ry * 0.86, shade(colours[0], -0.35), 0.9);
      for (let i = 0; i < n; i++) {
        const a = r(0, 6.283), d = Math.sqrt(rnd()) * (0.94 + 0.12 * Math.sin(a * 5 + cx)), u = Math.cos(a) * d, v = Math.sin(a) * d, light = -u * 0.45 - v * 0.75 + r(-0.45, 0.45);
        const col = light > 0.42 ? colours[2] : light > -0.12 ? colours[1] : light > -0.55 ? colours[0] : shade(colours[0], -0.3);
        blob(cx + u * rx, cy + v * ry, size * r(0.6, 1.35), size * r(0.5, 1), col, 0.9, r(0, 3));
      }
    }
    function branch(px, py, a, len, w, depth, tips) {
      const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
      x.lineWidth = w; x.lineCap = 'round'; x.strokeStyle = shade('#5a4636', r(-0.15, 0.12)); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + ex) / 2 + r(-1, 1) * len * 0.12, (py + ey) / 2, ex, ey); x.stroke();
      if (thick && w > 1.1 && Math.abs(Math.cos(a)) > 0.35) { x.strokeStyle = '#f4f6f8'; x.lineWidth = w * 0.4; x.beginPath(); x.moveTo(px, py - w * 0.4); x.lineTo(ex, ey - w * 0.4); x.stroke(); }
      if (depth && depth < 4) tips.push([ex, ey], [(px + ex) / 2, (py + ey) / 2]); // leaves and blossom grow along the thin ones too
      if (depth) for (let i = 0, k = depth > 3 ? 3 : 2; i < k; i++) branch(ex, ey, a + r(-0.30, 0.30) + (i - (k - 1) / 2) * 0.62, len * r(0.66, 0.84), w * 0.64, depth - 1, tips); else tips.push([ex, ey]);
    }
    function tree(cx, foot, tall, colours = L.leaf, blossom) {
      on(foot, cx - tall * 0.8, foot - tall * 1.2, cx + tall * 0.8, foot + tall * 0.1); const tips = []; blob(cx + tall * 0.12, foot, tall * 0.36, tall * 0.05, '#1d2a18', snow ? 0.12 : 0.26);
      branch(cx, foot, -1.5708 + r(-0.05, 0.05), tall * (bare ? 0.27 : 0.21), tall * 0.045, bare ? 6 : 4, tips);
      if (bare) { if (L.bud) for (const [a, b] of tips) if (blossom || rnd() < (cold ? 0 : when === 'autumn' ? 0.20 : 0.62)) for (let i = 0, n = blossom ? 7 : when === 'autumn' ? 2 : 4; i < n; i++) { const d = tall * (blossom ? 0.034 : 0.020); blob(a + r(-d, d), b + r(-d, d), tall * r(0.004, 0.0105) + 0.5, tall * r(0.003, 0.008) + 0.4, blossom && rnd() < 0.86 ? pick(blossom) : pick(L.bud), 0.92, r(0, 3)); } return; } // buds, or the last few leaves
      const top = foot - tall * 0.62, clumps = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283 + r(-0.3, 0.3), d = i ? r(0.16, 0.25) : 0; return [cx + Math.cos(a) * tall * d * 1.12, top + Math.sin(a) * tall * d, tall * r(0.15, 0.21)]; }).sort((a, b) => b[1] - a[1]);
      for (const [a, b, q] of clumps) bush(a, b, q, q * 0.84, colours, q * q * 0.34 * L.cover + 10, Math.max(1.7, tall * 0.0165));
      if (blossom) for (let i = 0; i < tall * 2.6; i++) { const [a, b, q] = pick(clumps), t = r(0, 6.283), d = Math.sqrt(rnd()) * q; blob(a + Math.cos(t) * d, b + Math.sin(t) * d * 0.84, r(1.1, 2.4), r(1, 2), pick(blossom), 0.95); }
    }

    // The Christmas tree on the green, with its lights. It has its own run of numbers, so that it doesn't move anything else.
    
    function fir(cx, foot, tall) {
      on(foot, cx - tall * 0.6, foot - tall - 24, cx + tall * 0.6, foot + 14); const was = s; s = 99; blob(cx + 10, foot, tall * 0.34, 6, '#1d2a30', 0.22); x.fillStyle = '#4a3828'; x.fillRect(cx - 3, foot - 16, 6, 16);
      for (let k = 0; k < 15; k++) { const y = foot - 12 - (tall - 22) * k / 14, w = tall * 0.30 * (1 - k / 14.6) + 3; for (let i = 0; i < w * 3.4; i++) { const u = r(-1, 1), a = cx + u * w, b = y - tall * 0.045 * (1 - Math.abs(u)) + r(-2, 5); x.strokeStyle = pick(['#1c3a28', '#274a31', '#2f5a3a', '#3c6844']); x.lineWidth = r(1, 2); x.beginPath(); x.moveTo(a, b - 4); x.lineTo(a + u * 5, b + r(2, 5)); x.stroke(); } if (snow) for (let i = 0; i < w * 0.55; i++) { const u = r(-1, 1); blob(cx + u * w * 0.95, y - tall * 0.04 * (1 - Math.abs(u)) - 2, r(1.5, 4), r(0.8, 1.6), '#f2f6f9', 0.9); } }
      for (let i = 0; i < 46; i++) { const t = (i + 0.5) / 46, a = t * 34, w = tall * 0.29 * t + 2; if (Math.sin(a) > -0.15) lights.push([cx + Math.cos(a) * w, foot - tall + 14 + t * (tall - 32) + Math.sin(a) * 4, pick(['#ffcf6b', '#ff6a4a', '#ffe2a0', '#6fd07c', '#78b0ff'])]); }
      lights.push([cx, foot - tall + 4, '#fff0b8', 3.4]); s = was;
    }

    // ---- buildings ----
    function stone(pts, colour, size = 7) { // coursed stone, with the odd darker or paler block
      poly(pts, colour);
      inside(pts, () => {
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), l = Math.min(...xs), t = Math.min(...ys), e = Math.max(...xs), b = Math.max(...ys);
        for (let y = t, k = 0; y < b; y += size * 0.62, k++) for (let a = l - r(0, size); a < e;) { const w = size * r(0.8, 1.9); x.globalAlpha = 0.42; x.fillStyle = shade(colour, r(-0.22, 0.2)); x.fillRect(a, y, w - 0.8, size * 0.62 - 0.8); a += w; }
        x.globalAlpha = 1;
      });
    }
    function roof(pts, colour, thatch) { // pts: eaves left, ridge left, ridge right, eaves right
      poly(pts, colour);
      inside(pts, () => {
        const t = pts[1][1], b = pts[0][1], l = Math.min(pts[0][0], pts[1][0]), e = Math.max(pts[2][0], pts[3][0]);
        if (thatch) for (let i = 0; i < (e - l) * (b - t) * 0.16; i++) { const a = r(l, e), y = r(t, b); x.globalAlpha = 0.5; x.strokeStyle = shade(colour, r(-0.32, 0.28)); x.lineWidth = r(0.6, 1.3); x.beginPath(); x.moveTo(a, y); x.lineTo(a + r(-1.5, 1.5), y + r(5, 12)); x.stroke(); }
        else for (let y = t; y < b; y += 4.2) for (let a = l - r(0, 5); a < e; a += 5.2) { x.globalAlpha = 0.55; x.fillStyle = shade(colour, r(-0.28, 0.16)); x.fillRect(a, y, 4.7, 3.6); }
        x.globalAlpha = 1; x.fillStyle = down(t, b, '#ffffff30', '#00000026'); x.fillRect(l, t, e - l, b - t);
        if (snow) { x.fillStyle = '#f3f6f9'; x.globalAlpha = 0.93; x.beginPath(); x.moveTo(l, t - 4); x.lineTo(e, t - 4); for (let a = e; a >= l; a -= 9) { const n = r(0, 3); x.lineTo(a, thick ? b - 2 - 7 * Math.abs(Math.sin(a * 0.07)) - n : t + (b - t) * (0.66 + 0.10 * Math.sin(a * 0.041) + 0.05 * Math.sin(a * 0.11 + 2)) - n); } x.fill(); x.globalAlpha = 1; }
      });
      if (snow) { x.strokeStyle = '#fbfcfd'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(...pts[1]); x.lineTo(...pts[2]); x.stroke(); }
    }
    // In December there's a string of little lights round most of the windows.
    const BULB = ['#ffcf6b', '#ff6a4a', '#6fd07c', '#78b0ff', '#ffe2a0']; let strung = 0;
    const string = (pts, gap) => { if (special !== 'christmas') return; let left = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], l = Math.hypot(c - a, d - b); for (; left <= l; left += gap) lights.push([a + (c - a) * left / l, b + (d - b) * left / l, BULB[strung++ % 5], 1.25]); left -= l; } };
    function pane(cx, cy, w, h, strength = 1, cols = 2) { // a small leaded window in a pale frame
      x.fillStyle = '#e9e3d2'; x.fillRect(cx - w / 2 - 1.6, cy - h / 2 - 1.6, w + 3.2, h + 3.2); x.fillStyle = down(cy - h / 2, cy + h / 2, '#5d7484', '#26313a'); x.fillRect(cx - w / 2, cy - h / 2, w, h);
      x.fillStyle = '#e9e3d2'; for (let i = 1; i < cols; i++) x.fillRect(cx - w / 2 + w * i / cols - 0.7, cy - h / 2, 1.4, h); x.fillRect(cx - w / 2, cy - 0.6, w, 1.2);
      if (snow) { x.fillStyle = '#f7f9fb'; x.fillRect(cx - w / 2 - 2.5, cy + h / 2 + 0.6, w + 5, 2.2); }
      if (strength) { lamps.push([cx, cy, w, h, strength, cols]); if (strength > 0.55) string([[cx - w / 2 - 1.5, cy + h / 2], [cx - w / 2 - 1.5, cy - h / 2 - 1.5], [cx + w / 2 + 1.5, cy - h / 2 - 1.5], [cx + w / 2 + 1.5, cy + h / 2]], 5.4); }
    }
    function chimney(cx, foot, w, h) { // the smoke's in life.js
      stacks.push([cx, foot - h - 8, w / 11, cur.foot]);
      stone([[cx - w / 2, foot], [cx - w / 2, foot - h], [cx + w / 2, foot - h], [cx + w / 2, foot]], '#a5673f', 4.5); x.fillStyle = '#6f5a48'; x.fillRect(cx - w / 2 - 1.5, foot - h - 2.5, w + 3, 3.5);
      for (const d of [-0.22, 0.22]) { x.fillStyle = '#b5673c'; x.fillRect(cx + w * d - 2, foot - h - 8, 4, 6); } if (snow) { x.fillStyle = '#f5f8fa'; x.fillRect(cx - w / 2 - 1.5, foot - h - 4, w + 3, 2.2); }
    }
    // A cottage facing us, with its near gable turned a little to the right.
    function cottage(left, foot, w, wall, tall, { colour = '#d8c08e', tiles = '#8a8076', thatch = false, door = '#3f6a5c', side = 0.26, roses, windows = 2, wreath, broom } = {}) {
      const g = w * side, e = left + w, eaves = foot - wall, ridge = eaves - tall, drop = wall * 0.04;
      on(foot, left - 24, ridge - tall - 24, left + w * 1.5, foot + 14); blob(left + w * 0.62, foot + 2, w * 0.72, wall * 0.10, '#151d12', snow ? 0.14 : 0.3);
      chimney(left + w * 0.16, ridge + tall * 0.2, w * 0.085, tall * 0.62);
      stone([[e, foot], [e, eaves], [e + g * 0.5, ridge + 3], [e + g, eaves - drop], [e + g, foot - drop]], shade(colour, -0.20)); // the gable
      stone([[left, foot], [left, eaves], [e, eaves], [e, foot]], colour); x.fillStyle = down(eaves, foot, '#00000040', '#0000', '#0000'); x.fillRect(left, eaves, w, wall);
      const over = thatch ? 7 : 4; roof([[left - over, eaves + over], [left + g * 0.42, ridge], [e + g * 0.5, ridge], [e + over * 0.6, eaves + over]], tiles, thatch);
      x.strokeStyle = thatch ? shade(tiles, -0.3) : '#efe9da'; x.lineWidth = thatch ? 5 : 2.4; x.beginPath(); x.moveTo(e + over * 0.6, eaves + over); x.lineTo(e + g * 0.5, ridge); x.lineTo(e + g + 3, eaves - drop + over); x.stroke();
      const dx = left + w * 0.5, dh = wall * 0.60, dw = dh * 0.46; x.fillStyle = '#e6dfcd'; x.fillRect(dx - dw / 2 - 2, foot - dh - 2, dw + 4, dh + 2); x.fillStyle = door; x.fillRect(dx - dw / 2, foot - dh, dw, dh); x.fillStyle = shade(door, -0.3); for (let i = 1; i < 4; i++) x.fillRect(dx - dw / 2 + dw * i / 4, foot - dh, 0.9, dh);
      blob(dx + dw * 0.33, foot - dh * 0.44 + 0.5, 1.35, 1.35, '#1a1512', 0.45); blob(dx + dw * 0.33, foot - dh * 0.44, 1.25, 1.25, '#d9c48a'); blob(dx + dw * 0.33 - 0.35, foot - dh * 0.44 - 0.4, 0.45, 0.45, '#fff6d8'); // the knob
      { const up = wreath && december; lamps.push([dx, foot - dh * (up ? 0.82 : 0.78), dw * 0.5, dh * (up ? 0.15 : 0.2), 0.7, 1]); } // the glass in the door, which is a little higher over a wreath
      if (wreath && december) { // a Christmas wreath on the door: holly and berries, and a red bow. It and the broom have their own run of numbers, so that they don't move anything else
        const was = s, R = dw * 0.29, cy = foot - dh * 0.57; s = 57; for (let i = 0; i < 90; i++) { const a = r(0, 6.283), d = R + r(-1, 1) * dw * 0.085; blob(dx + Math.cos(a) * d, cy + Math.sin(a) * d, r(0.7, 1.5), r(0.5, 1), pick(['#1f4a2a', '#2c6338', '#3d7c48', '#173a20']), 1, r(0, 3)); }
        for (let i = 0; i < 9; i++) { const a = i * 0.698 + r(-0.15, 0.15); blob(dx + Math.cos(a) * R, cy + Math.sin(a) * R, 0.75, 0.75, '#d3202a'); } const by = cy + R; for (const d of [-1, 1]) { poly([[dx, by], [dx + d * 3.2, by - 1.7], [dx + d * 3.2, by + 1.6]], '#c8202a'); poly([[dx, by], [dx + d * 2.5, by + 4.2], [dx + d * 0.9, by + 4.4]], '#a51720'); } blob(dx, by, 0.9, 0.9, '#e2434a'); s = was;
      }
      const ww = w * 0.15, wh = wall * 0.27; for (const d of [-0.30, 0.30]) { pane(dx + w * d, foot - wall * 0.34, ww, wh, d < 0 ? 1 : 0.8); if (windows > 1) pane(dx + w * d, eaves + over + 4 + wh * 0.425, ww * 0.9, wh * 0.85, d > 0 ? 0.9 : 0); /* just clear of the roof */ }
      pane(e + g * 0.5, foot - wall * 0.40, g * 0.28, wh, 0.5); if (wall > 50) pane(e + g * 0.5, eaves + 4, g * 0.22, wh * 0.7, 0);
      if (broom) { // left out, leaning against the wall with its twigs up
        const was = s, b = left + w * broom, tall_ = wall * 0.47, lean = 2.6, at = (h, d = 0) => [b + lean * h + d, foot - 1 - (tall_ - 1) * h]; s = 83; x.lineCap = 'round'; x.strokeStyle = '#1a171440'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(...at(0, 1.6)); x.lineTo(...at(0.95, 1.5)); x.stroke(); x.strokeStyle = '#8b6238'; x.lineWidth = 1.15; x.beginPath(); x.moveTo(...at(0)); x.lineTo(...at(0.74)); x.stroke(); x.strokeStyle = '#b98a55'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(...at(0, -0.25)); x.lineTo(...at(0.72, -0.25)); x.stroke();
        for (let i = 0; i < 26; i++) { const d = r(-1, 1); x.strokeStyle = pick(['#7a5a30', '#94713f', '#5f4526', '#a98650']); x.lineWidth = r(0.4, 0.7); x.beginPath(); x.moveTo(...at(0.62, d * 0.8)); x.quadraticCurveTo(...at(0.74, d * 2.1), ...at(r(0.93, 1.02), d * 2.6)); x.stroke(); } x.strokeStyle = '#d8c79a'; x.lineWidth = 0.6; for (const h of [0.665, 0.70]) { x.beginPath(); x.moveTo(...at(h, -1.15)); x.lineTo(...at(h, 1.15)); x.stroke(); } x.lineCap = 'butt'; s = was;
      }
      if (roses && !cold) for (let i = 0; i < 150 * Math.max(0.35, L.cover); i++) { const a = rnd(), up = Math.sin(a * 3.1416) * dh * 1.22, px = dx + (a - 0.5) * dw * 2.4; blob(px + r(-4, 4), foot - Math.max(0, up) * r(0.72, 1.08), r(1.2, 2.8), r(1, 2.2), i % 4 || bare || when === 'autumn' ? pick(L.leaf) : pick(when === 'summer' ? ['#e87f97', '#f6c3cd', '#d84a66'] : ['#f3ecf0', '#e9b7c9']), 0.95); }
    }
    // A farm, a long way off on the far hills, and a cottage or two, with lanes that go on out of sight. They're only a few dabs each, and faded like the hills they're on. far and nearer: how high those hills are, all the way along.
    function farm(far, nearer) {
      on(434, 640, 262, 1110, 352); const was = s; s = 29; const haze = (c, t = 0.40) => mix(c, L.far[0], t), white = '#f4f6f8', lane = haze(snow === 1 ? '#aeb6bb' : L.lane, 0.30), hedge = haze(snow ? '#77756e' : L.hedge, 0.42), roofOf = c => haze(snow === 1 ? white : snow ? mix(c, white, 0.5) : c, 0.28);
      const road = (w, ...p) => { x.strokeStyle = lane; x.lineCap = x.lineJoin = 'round'; for (let i = 1; i < p.length; i++) { const at = k => p[Math.max(0, Math.min(p.length - 1, k))]; for (let u = 0; u < 1; u += 0.05) { const f = t => [0, 1].map(k => { const [a, b, c, d] = [-2, -1, 0, 1].map(n => at(i + n)[k]); return Bits.between(a, b, c, d, t); }); x.lineWidth = w * (0.55 + 0.45 * (f(u)[1] - 272) / 55); x.beginPath(); x.moveTo(...f(u)); x.lineTo(...f(u + 0.05)); x.stroke(); } } };
      const row = (a, b, c, d, n) => { for (let i = 0; i <= n; i++) { const u = i / n; blob(a + (c - a) * u + r(-0.6, 0.6), b + (d - b) * u + Math.sin(u * 3.1) * 1.6 + r(-0.4, 0.4), r(0.9, 1.7), r(0.7, 1.3), hedge, 0.75); } }, trees = (a, b, n, big = 1) => { for (let i = 0; i < n; i++) { const q = a + r(-1, 1) * n * 1.5, k = big * r(2.0, 3.4); blob(q, b - k, k, k * 1.05, haze(snow ? '#6d6a63' : L.leaf[0], 0.36)); blob(q - k * 0.3, b - k * 1.35, k * 0.62, k * 0.6, haze(snow === 1 ? '#dfe5e9' : snow ? '#8b8880' : L.leaf[1], 0.36), 0.9); } };
      const house = (l, f, w, h, up, wall_, roof_, glow) => { const e = l + w, g = w * 0.20; poly([[l, f], [l, f - h], [e, f - h], [e, f]], haze(wall_, 0.24)); poly([[e, f], [e, f - h], [e + g / 2, f - h - up], [e + g, f - h], [e + g, f]], haze(shade(wall_, -0.24), 0.24)); poly([[l - 0.6, f - h + 0.5], [l + g / 2, f - h - up], [e + g / 2, f - h - up], [e + 0.3, f - h + 0.5]], roofOf(roof_)); for (const u of glow) { x.fillStyle = haze('#3a4450', 0.25); x.fillRect(l + w * u - 0.8, f - h * 0.68, 1.6, 1.9); if (dusk) lights.push([ox + (l + w * u - ox) * size, oy + (f - h * 0.68 + 1 - oy) * size, '#ffc766', 0.8 * size]); } };
      let ox = 0, oy = 0, size = 1; const small = (a, b, k, draw) => { ox = a; oy = b; size = k; x.save(); x.translate(a - a * k, b - b * k); x.scale(k, k); draw(); x.restore(); size = 1; }; // everything there is this much smaller than it's given, about (a, b)
      const land = []; for (let q = 640; q <= 1110; q += 10) land.push([q, far(q)]); for (let q = 1110; q >= 640; q -= 10) land.push([q, nearer(q)]);
      inside(land, () => { road(2.0, [850, 346], [836, 330], [812, 322], [822, 314], [802, 308], [778, 305]); road(1.6, [778, 305], [756, 301], [748, 294], [762, 288], [752, 281], [738, 266]); road(1.6, [802, 308], [838, 302], [872, 305], [912, 296], [958, 300], [1002, 297], [1036, 307], [1064, 338]); }); // one comes up from behind the nearer fields, one goes on over the top of the hill, and one goes along it and down behind the next. None of them goes near the horse
      row(706, 303, 758, 311, 30); row(758, 311, 752, 304, 5); row(836, 303, 848, 318, 11); row(848, 318, 906, 313, 32); row(764, 292, 822, 287, 32); row(822, 287, 832, 299, 9); row(880, 288, 926, 285, 24); trees(766, 302, 3, 0.8); trees(822, 304, 3, 0.7); trees(705, 293, 3, 0.65); trees(932, 294, 3, 0.65); trees(1012, 294, 3, 0.6);
      small(794, 304, 0.68, () => { house(786, 300, 26, 8.5, 6.5, '#8d5a44', '#6e4a3e', []); x.fillStyle = haze('#33261f', 0.25); x.fillRect(796, 300 - 6, 5.4, 6); blob(782, 300 - 12, 2.6, 1.5, roofOf('#8f969b')); x.fillStyle = haze('#a3aaad', 0.25); x.fillRect(779.4, 300 - 12, 5.2, 12); x.fillStyle = haze('#7c8387', 0.25); x.fillRect(782.8, 300 - 12, 1.8, 12); // the barn, and a silo
      x.fillStyle = haze('#8a4f3a', 0.2); x.fillRect(768.5, 291.4, 1.8, 5); house(764, 305, 15, 7.4, 5, '#e6dcc4', '#7f6a5a', [0.24, 0.72]); house(805, 307, 17, 4.6, 3, '#9a8f7c', '#7d7770', []); }); // the farmhouse, and a long low shed
      small(898, 296, 0.75, () => house(892, 296, 9, 5, 3.6, '#e2d8c2', '#8a6a50', [0.5])); small(738, 291, 0.75, () => house(730, 291, 8, 4.4, 3.4, '#d9ceb6', '#77716b', [0.5])); if (!snow) for (let i = 0; i < 9; i++) blob(r(852, 900), r(308, 313), 0.7, 0.5, haze('#f6f2e6', 0.15)); x.lineCap = 'butt'; s = was; // two cottages, and some sheep
    }
    function church(cx, foot, k) { // a squat tower with battlements, and the nave beside it
      const st = '#b8ac93', w = 62 * k, h = 150 * k, l = cx - w / 2;
      on(foot, cx - 80 * k, foot - 215 * k, cx + 240 * k, foot + 14); blob(cx + 70 * k, foot + 2, 130 * k, 8 * k, '#151d12', snow ? 0.14 : 0.28);
      stone([[l + w, foot], [l + w, foot - 58 * k], [l + w + 138 * k, foot - 58 * k], [l + w + 138 * k, foot]], shade(st, -0.04), 7 * k); roof([[l + w - 2, foot - 55 * k], [l + w - 2, foot - 100 * k], [l + w + 128 * k, foot - 100 * k], [l + w + 142 * k, foot - 55 * k]], '#7d7a78');
      for (let i = 0; i < 4; i++) { // pointed windows, and buttresses between them
        const a = l + w + (21 + i * 32) * k; const arch = (q, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(a - q, foot - 12 * k); x.lineTo(a - q, foot - 34 * k); x.quadraticCurveTo(a - q, foot - 42 * k - q * 0.6, a, foot - 47 * k - q * 0.3); x.quadraticCurveTo(a + q, foot - 42 * k - q * 0.6, a + q, foot - 34 * k); x.lineTo(a + q, foot - 12 * k); x.fill(); };
        arch(8 * k, '#d9d0bb'); arch(5.6 * k, '#34434f'); x.fillStyle = '#d9d0bb'; x.fillRect(a - 0.6, foot - 46 * k, 1.2, 34 * k); lamps.push([a, foot - 27 * k, 10 * k, 30 * k, 0.75, 2]); string([[a - 7 * k, foot - 13 * k], [a - 7 * k, foot - 35 * k], [a - 4 * k, foot - 44 * k], [a, foot - 48 * k], [a + 4 * k, foot - 44 * k], [a + 7 * k, foot - 35 * k], [a + 7 * k, foot - 13 * k]], 6.4 * k);
        stone([[a + 14 * k, foot], [a + 14.6 * k, foot - 44 * k], [a + 18 * k, foot - 44 * k], [a + 20 * k, foot]], shade(st, -0.12), 5 * k);
      }
      stone([[l, foot], [l, foot - h], [l + w, foot - h], [l + w, foot]], st, 7 * k); const g = x.createLinearGradient(l, 0, l + w, 0); g.addColorStop(0, '#fff4d830'); g.addColorStop(0.6, '#0000'); g.addColorStop(1, '#00000038'); x.fillStyle = g; x.fillRect(l, foot - h, w, h);
      const staff = () => { x.strokeStyle = '#e7e2d4'; x.lineWidth = 1.8 * k; x.beginPath(); x.moveTo(cx, foot - h - 4); x.lineTo(cx, foot - h - 46 * k); x.stroke(); blob(cx, foot - h - 47 * k, 2 * k, 2 * k, '#d9b24c'); }; if (special === 'fool') { staff(); cow(cx + 3 * k, foot - h + 1, 1.08 * k); }
      x.fillStyle = shade(st, -0.28); x.fillRect(l - 2 * k, foot - h, w + 4 * k, 3 * k); x.fillRect(l - k, foot - h * 0.62, w + 2 * k, 2.4 * k);
      for (let i = 0; i < 5; i++) { stone([[l - 2 * k + i * 14.4 * k, foot - h], [l - 2 * k + i * 14.4 * k, foot - h - 10 * k], [l + 6.4 * k + i * 14.4 * k, foot - h - 10 * k], [l + 6.4 * k + i * 14.4 * k, foot - h]], st, 5 * k); if (snow) { x.fillStyle = '#f6f8fa'; x.fillRect(l - 2 * k + i * 14.4 * k, foot - h - 12 * k, 8.4 * k, 3 * k); } }
      for (const d of [-9, 9]) { x.fillStyle = '#3c3a36'; x.beginPath(); x.moveTo(cx + (d - 6) * k, foot - h * 0.68); x.lineTo(cx + (d - 6) * k, foot - h * 0.82); x.quadraticCurveTo(cx + d * k, foot - h * 0.93, cx + (d + 6) * k, foot - h * 0.82); x.lineTo(cx + (d + 6) * k, foot - h * 0.68); x.fill(); x.fillStyle = '#8d8471'; for (let i = 0; i < 5; i++) x.fillRect(cx + (d - 6) * k, foot - h * (0.69 + i * 0.033), 12 * k, 1.5 * k); }
      blob(cx, foot - h * 0.50, 12 * k, 12 * k, '#c7a74c'); blob(cx, foot - h * 0.50, 10.4 * k, 10.4 * k, '#1f2a44'); dial = [cx, foot - h * 0.50, k, foot]; // its hands are drawn by the shader, as it tells the right time
      if (special !== 'fool') staff();
      pole = [cx - 1, foot - h - 45 * k, k, foot];
      { // the west door, at the foot of the tower
        const door = (q, top, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(cx - q, foot + 1); x.lineTo(cx - q, foot - top * 0.62); x.quadraticCurveTo(cx - q, foot - top * 0.88, cx, foot - top); x.quadraticCurveTo(cx + q, foot - top * 0.88, cx + q, foot - top * 0.62); x.lineTo(cx + q, foot + 1); x.fill(); };
        door(13.5 * k, 41 * k, shade(st, 0.22)); door(11.4 * k, 38 * k, shade(st, -0.30)); door(9.2 * k, 35 * k, '#5d3a22'); x.fillStyle = '#3f2614'; for (let i = -2; i <= 2; i++) x.fillRect(cx + i * 3.4 * k - 0.4, foot - 28 * k, 0.8, 28 * k); x.fillStyle = '#23201e'; for (const d of [8, 21]) x.fillRect(cx - 8.6 * k, foot - d * k, 17.2 * k, 1.5 * k); x.strokeStyle = '#cdb98c'; x.lineWidth = 0.9 * k; x.beginPath(); x.arc(cx + 5.2 * k, foot - 14.6 * k, 1.9 * k, 0, 7); x.stroke(); blob(cx + 5.2 * k, foot - 16.4 * k, 1.05 * k, 1.05 * k, '#e4d3a4'); /* a ring to turn it by */ if (snow) { x.fillStyle = '#f6f8fa'; x.fillRect(cx - 13 * k, foot - 0.5, 26 * k, 2); }
      }
      { // ivy, wandering up the front of the tower on both sides of the door, and a little at the far end. It keeps off the door, the clock and the windows, and it's green all the year round
        const was = s; s = 71; const LEAVES = ['#1f4220', '#2d5a2a', '#437637', '#5f9148'], end = l + w + 138 * k;
        const leaf = (a, b, q, up, lo, hi) => { // it uses the same run of numbers whatever the season, so that it's the same ivy all year
          const c = r(-0.5, 0.5) + up, turn = r(0, 3), u = rnd(); if (a < lo - 1.6 || a > hi + 1.6) return;
          blob(a + 0.5, b + 0.8, q, q * 0.8, '#14240f', 0.30); blob(a, b, q, q * 0.78, when === 'autumn' && u < 0.13 ? '#8a4a26' : LEAVES[c > 0.42 ? 3 : c > 0.12 ? 2 : c > -0.22 ? 1 : 0], 0.95, turn); if (snow && u > (thick ? 0.83 : 0.94)) blob(a, b - q * 0.5, q * 0.9, q * 0.42, '#f4f7f9', 0.95);
        };
        const vine = (a, tall, lean, thickly, lo, hi) => { // a stem that wanders on up between lo and hi, with leaves about it that thin out towards the tip, and a shoot now and then
          let b = foot, way = lean; const n = tall / 1.6; for (let i = 0; i < n; i++) {
            const v = i / n, c = a, d = b; way += r(-0.22, 0.22) + (lean - way) * 0.12; a += way * 1.5; b -= r(0.9, 2.1); if (a < lo + 1 || a > hi - 1) { a = Math.max(lo + 1, Math.min(hi - 1, a)); way *= -0.5; }
            x.strokeStyle = '#4d3f2c'; x.lineWidth = 0.8 - 0.4 * v; x.beginPath(); x.moveTo(c, d); x.lineTo(a, b); x.stroke(); const far = (5.2 * (1 - v) + 1.7) * thickly;
            for (let j = 0; j < 7 * (1 - v * 0.55); j++) leaf(a + r(-1, 1) * far, b + r(-2.4, 2.4), r(1, 2) * (1 - v * 0.3), 0.12 - v * 0.05, lo, hi);
            if (rnd() < 0.10 && v < 0.8) { const d = rnd() < 0.5 ? -1 : 1; for (let j = 1; j < 8; j++) leaf(a + d * j * 1.7, b - j * r(0.5, 1.1), r(0.9, 1.6) * (1 - j * 0.05), 0.1, lo, hi); }
          }
        };
        const left = [l, cx - 16.5 * k], right = [cx + 16.5 * k, l + w], corner = [end - 11 * k, end];
        for (const [a, tall, lean, thickly, side] of [[l + 2, 116, 0.04, 1, left], [l + 5, 92, 0.12, 1, left], [l + 9, 70, 0.10, 0.9, left], [l + 12, 52, 0.06, 0.8, left], [l + 4, 132, 0.03, 0.6, left], [l + w - 3, 62, -0.06, 0.9, right], [l + w - 8, 40, -0.05, 0.8, right], [l + w - 2, 88, -0.04, 0.55, right], [end - 2, 50, -0.03, 0.8, corner], [end - 5, 32, -0.05, 0.6, corner]]) vine(a, tall * k, lean, thickly, ...side);
        s = was;
      }
    }

    // The white horse on the left-hand hill, cut into the chalk like the one at Uffington. It's drawn 1665 across.
    function horse(l, t, wide) {
      const k = wide / 1665, chalk = new Path2D(), draw = ['M562 985C700 830 800 690 930 645C980 632 1010 630 1045 628L1045 644C1000 647 960 657 930 667C830 712 720 852 570 992Z', 'M1040 630C1120 616 1300 622 1420 626C1520 630 1620 640 1672 648C1730 560 1780 523 1850 514C1900 510 1950 516 1995 512C2008 510 2014 505 2020 494C2024 515 2018 528 2012 540C2025 552 2040 560 2052 560C2075 553 2095 543 2112 530L2118 542C2105 552 2098 555 2098 556C2122 568 2152 590 2164 605C2160 625 2150 640 2142 645L2150 676L2138 674L2130 657L2124 664L2116 662L2120 644C2083 627 2061 602 2046 572C2030 567 2013 557 2003 544C1960 534 1900 530 1850 536C1790 547 1740 602 1702 655C1707 683 1740 698 1768 704L1774 690L1786 712C1802 743 1842 773 1882 786C1952 813 2024 860 2038 908L2022 912C2008 872 1948 837 1868 802C1808 772 1778 732 1758 720C1728 707 1705 694 1690 680C1660 694 1560 696 1500 692C1400 684 1200 667 1100 650ZM2064 572C2080 602 2106 624 2134 632L2148 607C2130 590 2110 574 2092 564Z', 'M1050 645L1064 640C1070 660 1077 675 1087 683C1122 700 1137 740 1129 765C1112 797 1082 807 1042 817C982 837 942 882 862 917L822 917C848 870 878 818 955 781C985 798 1010 803 1040 796C1073 778 1088 755 1080 720C1076 690 1063 670 1050 645Z', 'M1130 988C1106 930 1108 848 1148 806C1190 772 1262 782 1318 828L1308 844C1260 819 1210 814 1182 832C1154 870 1154 930 1142 988Z', 'M1982 736C2010 729 2042 729 2072 743C2112 778 2172 838 2228 898C2158 848 2108 803 2058 756C2040 748 2010 751 1988 749Z']; for (const d of draw) chalk.addPath(new Path2D(d));
      x.save(); x.translate(l, t); x.scale(k, k); x.translate(-562, -494); x.lineJoin = 'round'; x.globalAlpha = 0.94; if (thick) { x.globalAlpha = dusk ? 0.30 : 0.26; x.save(); x.translate(-5, -9); x.fillStyle = x.strokeStyle = '#8d9dab'; x.lineWidth = 9; x.stroke(chalk); x.fill(chalk, 'evenodd'); x.restore(); } // under thick snow there's only a trace of it, where the edge of the trench catches the light
      x.fillStyle = x.strokeStyle = thick ? '#ffffff' : '#f7f7f0'; x.lineWidth = 7; x.stroke(chalk); x.fill(chalk, 'evenodd'); x.beginPath(); x.arc(2112, 590, 7, 0, 7); x.fill(); x.restore();
    }
    // What goes round a cottage's garden: a white picket fence, or a dry stone wall. It's from l to e along the front, with a gap at the gate, and goes right round the back.
    // The back of it is painted before the cottage, and the front and the two sides after. They have their own run of numbers, so that they don't move anything else.
    const BACK = [14, -22]; // from a front corner to the one behind it
    function fence(l, e, y, gate, behind) {
      const was = s; s = behind ? 61 : 57; if (behind) on(y + BACK[1], l + 4, y - 42, e + 24, y - 16); else on(y, l - 6, y - 42, e + 24, y + 6); const TALL = 12.5, rail = (a, b, c, d, k = 1, m = k) => { for (const h of [3.6, 8.4]) { x.strokeStyle = shade('#efece0', -0.13); x.lineWidth = 1.5 * k; x.beginPath(); x.moveTo(a, b - h * k); x.lineTo(c, d - h * m); x.stroke(); } };
      const stake = (a, b, k = 1, w = 2.3) => { const h = TALL * k + r(-0.35, 0.35); x.fillStyle = shade('#f4f1e6', r(-0.09, 0.05)); x.beginPath(); x.moveTo(a - w / 2, b); x.lineTo(a - w / 2, b - h + 1.6); x.lineTo(a, b - h); x.lineTo(a + w / 2, b - h + 1.6); x.lineTo(a + w / 2, b); x.fill(); x.fillStyle = '#00000022'; x.fillRect(a + w / 2 - 0.6, b - h + 1.8, 0.6, h - 1.8); if (snow) { x.fillStyle = '#fbfcfd'; x.beginPath(); x.ellipse(a, b - h + 1, w * 0.62, 1, 0, 3.14, 6.29); x.fill(); } };
      const FAR = 0.78, [dx, dy] = BACK; if (behind) { x.fillStyle = '#151d1226'; x.fillRect(l + dx, y + dy - 0.4, e - l, 1.4); rail(l + dx, y + dy, e + dx, y + dy, FAR); const n = Math.round((e - l) / 3.4); for (let i = 0; i <= n; i++) stake(l + dx + (e - l) * i / n, y + dy, FAR, 1.8); s = was; return; }
      x.fillStyle = '#151d1226'; x.fillRect(l, y - 0.4, gate - 8 - l, 1.8); x.fillRect(gate + 8, y - 0.4, e - gate - 8, 1.8); // its shadow in the grass
      for (const a of [l, e]) { rail(a, y, a + dx, y + dy, 1, FAR); for (let i = 10; i > 0; i--) stake(a + dx * i / 10, y + dy * i / 10, 1 - (1 - FAR) * i / 10, 1.5 - 0.03 * i); } // the sides
      for (const [a, b] of [[l, gate - 8], [gate + 8, e]]) { rail(a, y, b, y); const n = Math.max(2, Math.round((b - a) / 4.1)); for (let i = 0; i <= n; i++) stake(a + (b - a) * i / n, y, i && i < n ? 1 : 1.16, i && i < n ? 2.3 : 3); } s = was;
    }
    function drystone(l, e, y, gate, behind) {
      const was = s; s = behind ? 63 : 67; if (behind) on(y + BACK[1], l + 4, y - 42, e + 24, y - 16); else on(y, l - 6, y - 42, e + 24, y + 6); const [dx, dy] = BACK, FAR = 0.78, STONES = ['#a49c88', '#938c7c', '#b3a88e', '#8a8577', '#aba08a'];
      const run = (a, b, c, d, k, m, dark = 0) => { // from (a, b) to (c, d), and how big it is at each end: rough courses, with a row of stones on edge along the top
        const long = Math.hypot(c - a, d - b), at = (u, h) => { const z = k + (m - k) * u; return [a + (c - a) * u, b + (d - b) * u - h * z]; }, block = (u, v, lo, hi, col) => poly([at(u, lo), at(u, hi), at(v, hi), at(v, lo)], col); block(0, 1, 0, 9.4, '#4b4840');
        for (let row = 0; row < 3; row++) for (let q = -r(0, 4); q < long;) { const w = r(4, 9.5) * (1 - row * 0.12), lo = row * 2.9 + 0.3 + r(-0.15, 0.2); block(Math.max(0, q) / long, Math.min(long, q + w - 0.6) / long, lo, lo + 2.5 + r(-0.15, 0.15), shade(pick(STONES), r(-0.16, 0.14) - dark)); q += w; }
        for (let q = 0; q < long;) { const w = Math.min(r(1.9, 3.1), long - q), u = q / long, v = (q + w - 0.35) / long, hi = 11.4 + r(-0.7, 0.8); if (v > u) { block(u, v, 8.5, hi, shade(pick(STONES), r(-0.12, 0.16) - dark)); if (snow && (thick || rnd() < 0.55)) block(u, v, hi - 0.5, hi + 0.8, '#f7f9fb'); } q += w; }
        if (snow !== 1) for (let i = 0; i < long * 0.16; i++) { const u = rnd(), [p, q] = at(u, r(0.5, 10.5)); blob(p, q, r(0.7, 1.9), r(0.4, 0.9), pick(['#6d7d3c', '#8b9450', '#5c6a35']), 0.5); } // moss
      };
      const tuft = (a, b, c, d) => { for (let i = 0; i < Math.hypot(c - a, d - b) * 0.5; i++) { const u = rnd(); blob(a + (c - a) * u, b + (d - b) * u + 0.3, r(0.8, 1.9), r(0.5, 1), pick(L.grass), 0.9); } }; // the grass along the foot of it
      if (behind) { run(l + dx, y + dy, e + dx, y + dy, FAR, FAR, 0.05); tuft(l + dx, y + dy, e + dx, y + dy); s = was; return; }
      for (const a of [l, e]) { run(a + dx, y + dy, a, y, FAR, 1, 0.14); tuft(a + dx, y + dy, a, y); }
      for (const [a, b] of [[l, gate - 8], [gate + 8, e]]) { x.fillStyle = '#151d1230'; x.fillRect(a, y - 0.4, b - a, 1.9); run(a, y, b, y, 1, 1); tuft(a, y, b, y); }
      for (const a of [gate - 9.2, gate + 9.2]) { for (let i = 0; i < 4; i++) { x.fillStyle = shade(pick(STONES), r(-0.12, 0.10)); x.beginPath(); x.roundRect(a - 2.6, y - 3.6 * (i + 1), 5.2, 3.3, 0.8); x.fill(); } blob(a, y - 14.8, 3.3, 1.2, snow ? '#f7f9fb' : '#b9af98'); } s = was; // two pillars at the gate
    }

    // ---- what's only there on a special day ---- Each has its own run of numbers, so that it doesn't move anything else.
    function cow(cx, foot, k) { // on 1 April there's one on top of the church tower. Nobody knows how. It's looking out to the left, with its feet behind the battlements
      const WHITE_ = '#f3efe6', INK = '#26242a'; x.save(); x.translate(cx, foot); x.scale(k, k); x.lineCap = x.lineJoin = 'round'; const shape = (d, c) => { x.fillStyle = c; x.fill(new Path2D(d)); };
      x.strokeStyle = shade(WHITE_, -0.12); x.lineWidth = 1.3; x.beginPath(); x.moveTo(18, -26); x.quadraticCurveTo(23.5, -24, 22.4, -13); x.stroke(); blob(22.2, -11.4, 1.5, 3, INK); // its tail
      for (const [a, c] of [[-10.5, -0.22], [12.5, -0.22], [-15, 0], [16.4, 0]]) { x.fillStyle = shade(WHITE_, c); x.fillRect(a - 1.8, -14, 3.6, 14); }
      blob(9, -10.4, 4.2, 2.7, '#e9a9a0'); const BODY = 'M-17 -26C-8 -28.4 8 -27 17 -27.6C20.6 -26.6 20.8 -19 19 -13.6C13 -9.6 -8 -9.2 -15.4 -12C-20.6 -16 -20.4 -24.6 -17 -26Z'; shape(BODY, WHITE_);
      x.save(); x.clip(new Path2D(BODY)); for (const [a, b, p, q, turn] of [[-8, -24, 7.4, 6, 0.3], [9, -25, 6.6, 7.6, -0.2], [18, -17, 4.4, 6, 0.2], [-1, -13, 5, 3.4, 0]]) blob(a, b, p, q, INK, 1, turn); const g = x.createLinearGradient(0, -28, 0, -9); g.addColorStop(0, '#ffffff22'); g.addColorStop(0.5, '#0000'); g.addColorStop(1, '#1a1c2a55'); x.fillStyle = g; x.fillRect(-22, -30, 46, 24); x.restore();
      shape('M-14 -26.4C-17 -30 -20 -33 -23 -34.6L-28 -26C-25 -22 -21 -18.6 -17.6 -15.6Z', INK); // its neck
      for (const [a, b, turn] of [[-19.4, -33.6, 0.5], [-29.8, -34.6, -0.5]]) blob(a, b, 3.6, 1.5, INK, 1, turn); x.strokeStyle = '#d8cba6'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-22.4, -36.4); x.quadraticCurveTo(-20.4, -38, -20.8, -40.2); x.moveTo(-27.4, -36.8); x.quadraticCurveTo(-29.8, -38, -29.6, -40.4); x.stroke(); // ears and horns
      shape('M-21.4 -36C-23 -38.2 -27.4 -38.4 -28.8 -36.4C-30 -32 -30.4 -27 -30 -23.6C-28.6 -20.6 -23.6 -20.6 -22 -23.4C-20.8 -27 -20.6 -32 -21.4 -36Z', INK); shape('M-24 -37.4C-25 -37.8 -26 -37.8 -26.8 -37.4C-26.4 -33 -27 -29 -28.6 -26L-23 -26C-24.4 -29 -24.6 -33 -24 -37.4Z', WHITE_); // its face, with a blaze down it
      blob(-26, -23.6, 4.2, 3.1, '#e6a79c'); for (const d of [-1.7, 1.7]) { blob(-26 + d, -23.8, 0.65, 0.85, '#5d2f2c'); blob(-25.4 + d * 1.75, -31.2, 0.85, 1, '#f7f4ee'); blob(-25.5 + d * 1.75, -31, 0.6, 0.75, '#0e0d10'); } x.strokeStyle = '#8a4a44'; x.lineWidth = 0.4; x.beginPath(); x.arc(-26, -22.8, 1.7, 0.4, 2.7); x.stroke(); x.restore();
    }
    const FLAGS = ['#d23b34', '#f4efdf', '#2f62ad', '#f0bd35', '#3c8a4c'];
    function bunting(foot, a, b, c, d, sag, big = 7) { // a string of little flags from (a, b) to (c, d). After dark there are fairy lights along it as well
      on(foot, Math.min(a, c) - 6, Math.min(b, d) - 6, Math.max(a, c) + 6, Math.max(b, d) + sag + big * 2 + 6); const at = u => [a + (c - a) * u, b + (d - b) * u + sag * 4 * u * (1 - u)], n = Math.round(Math.hypot(c - a, d - b) / (big * 1.45)); x.strokeStyle = '#e9e4d4'; x.lineWidth = 0.8; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(...at(i / 40)); x.stroke();
      for (let i = 0; i < n; i++) { const [p, q] = at((i + 0.14) / n), [e, f] = at((i + 0.86) / n), lean = r(-1.4, 0.4), c_ = FLAGS[i % 5]; poly([[p, q], [e, f], [(p + e) / 2 + lean, (q + f) / 2 + big * 1.15]], c_); poly([[(p + e) / 2, (q + f) / 2], [e, f], [(p + e) / 2 + lean, (q + f) / 2 + big * 1.15]], '#0b10201c'); if (dusk) lights.push([p - 0.6, q + 1, '#ffd27a', 1.0]); }
    }
    function striped(pts, base, n, one, two) { for (let i = 0; i < n; i++) poly([pts(i / n), pts((i + 1) / n), base((i + 1) / n), base(i / n)], i % 2 ? two : one); }
    function fete() { // the stalls are set out on the green for the weekend of the Summer Games, which there's a poster for in the shed
      const was = s; s = 103; const RED = '#c8372f', CREAM = '#f5eeda'; bunting(476, 362, 346, 236, 398, 22); bunting(476, 428, 344, 716, 386, 30);
      const pole_ = (a, f, h) => { on(f, a - 8, f - h - 8, a + 8, f + 4); blob(a + 3, f, 6, 1.4, '#10160e', 0.28); x.fillStyle = '#8a6a48'; x.fillRect(a - 1.2, f - h, 2.4, h); x.fillStyle = '#b8936a'; x.fillRect(a - 1.2, f - h, 0.9, h); blob(a, f - h - 1, 2, 2, '#e6c25a'); };
      { // the big tent
        const c = 757, f = 652, w = 60, eave = f - 38, peak = [c, f - 88], arc = (u, y, dip) => [c + (u * 2 - 1) * w, y + dip * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2))]; pole_(640, 640, 50); pole_(850, 648, 50);
        on(f, c - w - 26, f - 112, c + w + 30, f + 14); blob(c + 12, f + 3, w + 14, 8, '#10160e', 0.30); x.strokeStyle = '#d8cfb4'; x.lineWidth = 0.7; for (const [u, e] of [[0, -20], [0.06, -8], [0.94, 8], [1, 20]]) { const [p, q] = arc(u, eave, 7); x.beginPath(); x.moveTo(p, q); x.lineTo(p + e, f + 4); x.stroke(); }
        striped(u => arc(u, eave, 7), u => arc(u, f - 2, 6), 14, RED, CREAM); x.fillStyle = dusk ? '#4a2f1c' : '#33261e'; x.beginPath(); x.moveTo(c - 3, eave + 7); x.quadraticCurveTo(c - 7, f - 14, c - 17, f + 4); x.lineTo(c + 17, f + 4); x.quadraticCurveTo(c + 7, f - 14, c + 3, eave + 7); x.fill(); // the walls, with the way in
        for (const d of [-1, 1]) { x.fillStyle = CREAM; x.beginPath(); x.moveTo(c + d * 1, eave + 7); x.quadraticCurveTo(c + d * 5, f - 18, c + d * 14, f - 14); x.quadraticCurveTo(c + d * 17, f - 6, c + d * 19, f + 4); x.lineTo(c + d * 23, f + 3.5); x.quadraticCurveTo(c + d * 20, f - 18, c + d * 10, eave + 7); x.fill(); }
        for (let i = 0; i < 14; i++) { const [p, q] = arc(i / 14, eave, 7), [e, g] = arc((i + 1) / 14, eave, 7); x.fillStyle = i % 2 ? CREAM : RED; x.beginPath(); x.moveTo(...peak); x.quadraticCurveTo(c + (p - c) * 0.42, f - 60, p, q); x.lineTo(e, g); x.quadraticCurveTo(c + (e - c) * 0.42, f - 60, ...peak); x.fill(); } // the roof
        const side = x.createLinearGradient(c - w, 0, c + w, 0); side.addColorStop(0, '#fff4d828'); side.addColorStop(0.5, '#0000'); side.addColorStop(1, '#1420304a'); x.fillStyle = side; x.globalCompositeOperation = 'source-atop'; x.fillRect(c - w - 2, f - 90, w * 2 + 4, 96); x.fillStyle = down(eave + 6, eave + 14, '#10182440', '#10182400'); x.fillRect(c - w, eave, w * 2, 16); x.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 14; i++) { const [p, q] = arc(i / 14, eave, 7), [e, g] = arc((i + 1) / 14, eave, 7); x.fillStyle = i % 2 ? RED : CREAM; x.beginPath(); x.moveTo(p, q - 1.4); x.lineTo(e, g - 1.4); x.lineTo(e, g + 2); x.quadraticCurveTo((p + e) / 2, (q + g) / 2 + 8, p, q + 2); x.fill(); } // and a frill round the edge
        x.strokeStyle = '#8a6a48'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(...peak); x.lineTo(c, f - 106); x.stroke(); poly([[c, f - 106], [c - 17, f - 101.5], [c, f - 97]], '#2f62ad'); if (dusk) for (const d of [-7, 0, 7]) lights.push([c + d, f - 13 - (d ? 0 : 4), '#ffc46a', 1.6]);
      }
      bunting(652, 642, 591, 701, 618, 7, 5.5); bunting(652, 813, 618, 848, 599, 5, 5.5);
      const stall = (c, f, k, one, goods) => { // a table with a cloth on it, under a striped awning
        on(f, c - 44 * k, f - 84 * k, c + 44 * k, f + 8); const w = 31 * k, h = 52 * k, t = 19 * k; blob(c + 6, f + 1, w * 1.24, 5 * k, '#10160e', 0.30); x.fillStyle = '#7a5a3c'; for (const d of [-1, 1]) x.fillRect(c + d * (w - 2) - 1.2 * k, f - h + 6, 2.4 * k, h - 6); x.fillStyle = '#2a2a2430'; x.fillRect(c - w + 2, f - h + 8, w * 2 - 4, h - t - 6);
        goods(c, f - t, k); x.fillStyle = '#efe7d2'; x.fillRect(c - w - 1, f - t, w * 2 + 2, t - 1); x.fillStyle = '#0b10201a'; for (let i = 0; i < 9; i++) x.fillRect(c - w + 2 + i * w * 0.23, f - t + 3, 1.5 * k, t - 4); x.fillStyle = '#ffffff55'; x.fillRect(c - w - 1, f - t, w * 2 + 2, 1.5 * k);
        striped(u => [c + (u * 2 - 1) * w * 0.82, f - h - 13 * k], u => [c + (u * 2 - 1) * (w + 5 * k), f - h + 6 * k], 10, one, CREAM); for (let i = 0; i < 10; i++) { const a = c + (i / 5 - 1) * (w + 5 * k), q = (w + 5 * k) / 5; x.fillStyle = shade(i % 2 ? CREAM : one, -0.10); x.beginPath(); x.moveTo(a, f - h + 6 * k); x.lineTo(a + q, f - h + 6 * k); x.lineTo(a + q, f - h + 9 * k); x.quadraticCurveTo(a + q / 2, f - h + 14 * k, a, f - h + 9 * k); x.fill(); } if (dusk) for (const d of [-0.6, 0, 0.6]) lights.push([c + d * w, f - h + 17 * k, '#ffc46a', 1.4]);
      };
      const balloons = (a, b, k) => { for (const [d, e, c] of [[-9, -40, '#d23b34'], [2, -47, '#f0bd35'], [12, -39, '#2f62ad'], [3, -33, '#3c8a4c']]) { x.strokeStyle = '#e8e2d2aa'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + d * k * 0.3, b + e * k * 0.5, a + d * k, b + (e + 6) * k); x.stroke(); blob(a + d * k, b + e * k, 5.4 * k, 6.6 * k, c); blob(a + d * k - 1.7 * k, b + e * k - 2.2 * k, 1.4 * k, 2 * k, '#ffffff', 0.55); } };
      const cakes = (c, y, k) => { for (const [d, w, h, c_, top] of [[-20, 6, 7, '#e9b7c4', '#fff4ee'], [-6, 5, 5, '#8a5a36', '#5d3820'], [6, 6, 8, '#f3e3b0', '#d23b34'], [20, 5.4, 6, '#d9a25a', '#fff4ee']]) { x.fillStyle = c_; x.fillRect(c + (d - w) * k, y - h * k, w * 2 * k, h * k); blob(c + d * k, y - h * k, w * k, 1.7 * k, top); blob(c + d * k, y - (h + 1.6) * k, 1.1 * k, 1.1 * k, '#c8372f'); } };
      const jars = (c, y, k) => { for (let i = 0; i < 9; i++) { const a = c + (i - 4) * 6.2 * k, h = (i % 2 ? 7 : 8.6) * k; x.fillStyle = pick(['#a8262a', '#d9862c', '#6c2f58', '#e0b23c']); x.fillRect(a - 2.3 * k, y - h, 4.6 * k, h); x.fillStyle = pick(['#f4efdf', '#d23b34', '#2f62ad']); x.fillRect(a - 2.6 * k, y - h - 1.4 * k, 5.2 * k, 2 * k); } };
      stall(446, 604, 0.92, '#2f62ad', cakes); on(604, 470, 520, 500, 606); balloons(476, 602, 0.95); stall(936, 640, 1.08, '#3c8a4c', jars);
      { // and a coconut shy
        const c = 1052, f = 632, w = 46; on(f, c - w - 8, f - 66, c + w + 8, f + 8); blob(c + 5, f + 1, w + 6, 5, '#10160e', 0.28); striped(u => [c + (u * 2 - 1) * w, f - 58], u => [c + (u * 2 - 1) * w, f - 5], 12, '#e2b13a', CREAM); x.fillStyle = '#10182422'; x.fillRect(c - w, f - 58, w * 2, 53); x.fillStyle = '#7a5a3c'; for (const d of [-1, 1]) x.fillRect(c + d * w - 1.5, f - 62, 3, 62);
        for (let i = 0; i < 5; i++) { const a = c + (i - 2) * 17, h = i % 2 ? 26 : 32; x.fillStyle = '#c8372f'; x.fillRect(a - 1.3, f - h, 2.6, h); poly([[a - 4, f - h - 3], [a + 4, f - h - 3], [a + 2.4, f - h + 2], [a - 2.4, f - h + 2]], '#f5eeda'); if (i === 3) continue; blob(a, f - h - 6.6, 4.8, 5.2, '#6b4527'); blob(a - 1.3, f - h - 8.2, 2.2, 2.2, '#8f6238', 0.8); for (const [d, e] of [[-1.2, 0], [1.4, 0.2], [0.2, 2]]) blob(a + d, f - h - 6 + e, 0.6, 0.6, '#2c1a0e'); } blob(c + 21, f - 1, 4.8, 4.4, '#6b4527'); // somebody's won one
      } s = was;
    }
    function egg(a, b, big, turn, base, ...bands) { // a painted one, sitting in the grass
      x.save(); x.translate(a, b); x.rotate(turn); const shell = new Path2D(`M0 ${-big * 1.35}C${big * 0.62} ${-big * 1.35} ${big} ${-big * 0.35} ${big} ${big * 0.12}C${big} ${big * 0.72} ${big * 0.52} ${big} 0 ${big}C${-big * 0.52} ${big} ${-big} ${big * 0.72} ${-big} ${big * 0.12}C${-big} ${-big * 0.35} ${-big * 0.62} ${-big * 1.35} 0 ${-big * 1.35}Z`); x.fillStyle = base; x.fill(shell); x.clip(shell);
      x.lineJoin = 'round'; bands.forEach((c, i) => { const y = big * (0.42 - i * 0.62); x.strokeStyle = c; x.lineWidth = big * 0.24; x.beginPath(); for (let k = -5; k <= 5; k++) x.lineTo(k * big * 0.25, y + (i % 2 ? 0 : k % 2 ? -1 : 1) * big * 0.13); x.stroke(); }); const g = x.createRadialGradient(-big * 0.35, -big * 0.55, 0, 0, 0, big * 1.4); g.addColorStop(0, '#ffffff88'); g.addColorStop(0.35, '#ffffff00'); g.addColorStop(1, '#1a1c3055'); x.fillStyle = g; x.fillRect(-big, -big * 1.4, big * 2, big * 2.4); x.restore();
    }
    const nest = (a, b, size, ...how) => { const big = size * 1.2; blob(a + big * 0.4, b + big * 0.9, big * 1.4, big * 0.4, '#10160e', 0.28); egg(a, b, big, ...how); for (let i = 0; i < 9; i++) { x.strokeStyle = pick(L.grass); x.lineWidth = 0.5 + big * 0.07; x.beginPath(); const q = a + r(-1.3, 1.3) * big; x.moveTo(q, b + big * 1.15); x.lineTo(q + r(-0.4, 0.4) * big, b + big * r(0.1, 0.6)); x.stroke(); } };

    // ---- sky ----
    on(HORIZON, 0, 0, W, H); const sky = x; { const g = sky.createLinearGradient(0, 0, 0, H * 0.56); (dusk ? (cold ? ['#17233f', '#3c4a6b', '#b5868a', '#eab58c'] : ['#15264a', '#3b5080', '#b27f90', '#f2ad77']) : L.sky).forEach((v, i, all) => g.addColorStop(i / (all.length - 1), v)); sky.fillStyle = g; sky.fillRect(0, 0, W, H); }
    if (dusk) { for (let i = 0; i < 70; i++) { sky.globalAlpha = r(0.2, 0.9); sky.fillStyle = '#fff8e6'; const a = r(0, W), b = r(0, H * 0.26), big = r(0.5, 1.4); if (Math.hypot(a - MOON[0], b - MOON[1]) < MOON[2] * 1.7) continue; sky.beginPath(); sky.arc(a, b, big, 0, 7); sky.fill(); } sky.globalAlpha = 1; } else for (let i = 0; i < 280; i++) rnd();
    sky.save(); sky.filter = blur(9);
    for (let i = 0; i < 9; i++) { const cx = r(-40, W + 40), cy = r(40, H * 0.36), w = r(70, 190), flat = 0.16 + (cy / H) * 0.1; for (let k = 0; k < 26; k++) { const u = r(-1, 1), v = rnd(); sky.globalAlpha = (dusk ? 0.10 : 0.20) * L.cloud * 0.9; sky.fillStyle = dusk ? (v < 0.5 ? '#e3a18c' : '#5b5f85') : v > 0.72 ? '#c9d2da' : '#ffffff'; sky.beginPath(); sky.ellipse(cx + u * w, cy + v * w * flat - (1 - u * u) * w * 0.16, r(0.14, 0.32) * w, r(0.07, 0.15) * w, 0, 0, 7); sky.fill(); } }
    sky.restore();
    if (dusk) { const [a, b, big] = MOON, g = sky.createRadialGradient(a, b, 8, a, b, 120); g.addColorStop(0, '#f6f1e270'); g.addColorStop(1, '#f6f1e200'); sky.fillStyle = g; sky.globalAlpha = Math.sqrt(phase().much); sky.fillRect(a - 155, 0, 320, 280); sky.globalAlpha = 1; cur.moon = true; }

    // ---- hills, fading into the distance, with fields and hedgerows on the nearer ones ----
    const line = (y, a, b, p) => q => y + Math.sin(q * a + p) * b + Math.sin(q * a * 2.3 + p * 2) * b * 0.35, hill = f => [[0, H], ...Array.from({ length: 61 }, (_, i) => [i * W / 60, f(i * W / 60)]), [W, H]];
    on(HORIZON, 0, 230, W, 490); { const far = line(300, 0.0046, 20, 1.0), nearer = line(326, 0.0060, 17, 3.2); poly(hill(far), L.far[0]); poly(hill(nearer), L.far[1]); if (special !== 'midsummer' || !dusk) horse(207, 314, 132); /* on midsummer's night he's down on the green: see specials.js */ farm(far, nearer); }
    on(438, 0, 280, W, 490); for (const [y, a, b, p, size, veil] of [[348, 0.0052, 20, 0.4, 92, 0.34], [386, 0.0043, 17, 4.4, 130, 0.14]]) {
      const f = line(y, a, b, p), shape = hill(f); poly(shape, L.fields[0]);
      inside(shape, () => {
        for (let row = 0; row < 3; row++) for (let q = -size + r(0, size); q < W;) {
          const w = size * r(0.8, 1.7), t = row * size * 0.22, u = t + size * 0.24, lean = r(-18, 18), at = (a_, d) => [a_, f(a_) + d], pts = [at(q, t), at(q + w, t), at(q + w + lean, u), at(q + lean, u)];
          poly(pts, pick(L.fields)); if (rnd() < 0.4) inside(pts, () => { x.strokeStyle = '#00000014'; x.lineWidth = 1.2; for (let k = 0; k < w; k += 5) { x.beginPath(); x.moveTo(q + k, f(q + k) + t); x.lineTo(q + k + lean, f(q + k) + u); x.stroke(); } });
          for (let k = 0; k < w; k += 3) { const [hx, hy] = at(q + k, t); blob(hx, hy, r(1.6, 3.4), r(1.3, 2.8), shade(L.hedge, r(-0.2, 0.2)), 0.85); } for (let k = 0; k < 1; k += 0.09) blob(q + w + lean * k, f(q + w) + t + (u - t) * k, 2.2, 2, L.hedge, 0.8);
          if (rnd() < 0.5) bush(q + r(0, w), f(q) + t - 4, r(6, 11), r(6, 10), thick ? ['#68655d', '#85827a', '#e2e7ea'] : L.leaf, 60, 2);
          q += w;
        }
        if (!snow) for (let i = 0; i < 13; i++) { const q = r(0, W); blob(q, f(q) + r(14, 44), 2.6, 1.7, '#f6f2e6'); blob(q + 2.4, f(q) + 14, 0, 0, '#333'); } // sheep
      });
      poly(shape, (dusk ? '#4a5578' : mix(L.sky[2], L.far[0], 0.4)) + Math.round(veil * 255).toString(16).padStart(2, '0'));
    }
    on(448, 0, 350, W, 490); for (let q = -10; q < W; q += r(22, 46)) { const t = r(14, 30); bush(q, 432 - t * 0.5, t * 0.8, t, thick ? ['#57524a', '#77716a', '#dfe5e9'] : L.leaf, t * 7, 2.6); } // trees behind the village

    // ---- the village, round its green ----
    on(null, 0, HORIZON, W, H); floor = cur; const green = q => 452 + Math.sin(q * 0.004 + 1) * 8; poly([[0, H], [0, green(0)], ...Array.from({ length: 40 }, (_, i) => [i * W / 39, green(i * W / 39)]), [W, H]], down(440, H, L.grass[1], L.grass[1], L.grass[0]));
    for (let i = 0; i < 5200; i++) { const y = 452 + Math.pow(rnd(), 0.8) * (H - 452), k = (y - 430) / 300; x.globalAlpha = 0.55; x.fillStyle = pick(L.grass); x.fillRect(r(0, W), y, r(2, 8) * k + 1, r(0.8, 2.6) * k + 0.6); } x.globalAlpha = 1;
    x.save(); x.beginPath(); x.rect(0, 470, W, H); x.clip(); x.filter = blur(16); // the ground rises and dips
    for (let i = 0; i < 34; i++) { const y = r(490, 700), k = (y - 430) / 270; blob(r(0, W), y, 190 * k + 30, 17 * k + 5, i % 2 ? shade(L.grass[0], thick ? -0.10 : -0.3) : L.grass[2], thick ? 0.30 : 0.34); } x.restore();
    if (snow && !thick) { const was = s; s = 77; for (let i = 0; i < 21000; i++) { const y = 454 + Math.pow(rnd(), 0.75) * (H - 454), k = (y - 425) / 300, q = r(0, W), u = (q - 600) / (k * 100), v = 9 / k; if (Math.sin(u * 1.3 + v * 0.7) + Math.sin(v * 1.9 - u * 0.6 + 1) + 0.6 * Math.sin(u * 3.1 + v * 2.3) + r(-0.25, 0.25) > -0.62) blob(q, y, 9 * k * r(0.5, 1) + 1, 2.6 * k * r(0.5, 1) + 0.6, pick(['#e4eaee', '#eef2f5', '#f6f8f9']), 0.9); } s = was; } // what's left of the snow
    tree(60, 470, 150); church(395, 468, 1.02); tree(330, 474, 92); tree(612, 470, 118);
    on(478, 420, 455, 630, 495); for (let i = 0; i < 12; i++) { const gx = r(440, 600), gy = r(472, 484); x.fillStyle = shade('#a8a295', r(-0.2, 0.1)); x.beginPath(); x.roundRect(gx, gy - 9, 6, 10, [3, 3, 0, 0]); x.fill(); } // the churchyard
    const GARDENS = [[drystone, -100, 108, 545, -5], [fence, 100, 292, 499, 186], [drystone, 680, 847, 493, 758], [fence, 845, 1040, 505, 924], [drystone, 1062, 1290, 523, 1153]]; for (const [round, ...where] of GARDENS) round(...where, true);
    cottage(120, 488, 128, 62, 50, { thatch: true, tiles: snow ? '#8d7a58' : '#a78a55', colour: '#efe6d0', door: '#2f5d7c', roses: true, windows: 1, wreath: true, broom: 0.925 });
    { const was = s; s = 71; cottage(-70, 533, 130, 72, 52, { colour: '#d0b58a', tiles: '#7c6a5f', door: '#39604a', wreath: true }); s = was; } // one that's mostly out of sight, past the left edge, so that the village looks as if it goes on. It has its own run of numbers, so that it doesn't move anything else
    cottage(700, 482, 118, 70, 44, { colour: '#cdb07c', tiles: '#7f746b', door: '#7c2f2b', wreath: true, broom: 0.335 });
    cottage(858, 494, 136, 76, 50, { colour: '#d6bd8a', tiles: '#8f5a41', door: '#39604a', roses: true }); tree(1075, 500, 176); cottage(1080, 512, 150, 78, 56, { thatch: true, tiles: snow ? '#8d7a58' : '#9c7e4b', colour: '#ece2ca', door: '#54406b', windows: 1, wreath: true });

    for (const [round, ...where] of GARDENS) round(...where);
    if (!dusk) { // the vicar's bike, leaning on the church tower. By night they've gone home on it
      on(471, 404, 446, 446, 476); const [a, b, R] = [415, 469.6, 5.3], c = a + 17.4, y = b - R; blob(424, b + 0.6, 15, 1.5, '#151d12', 0.30); x.save(); x.translate(424, b); x.transform(1, 0, 0.10, 1, 0, 0); x.translate(-424, -b); x.lineCap = x.lineJoin = 'round';
      const lines = (col, w, ...p) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (const [i, q] of p.entries()) i && q !== 0 && p[i - 1] !== 0 ? x.lineTo(...q) : q !== 0 && x.moveTo(...q); x.stroke(); }; for (const q of [a, c]) { x.strokeStyle = '#8f948f'; x.lineWidth = 0.25; for (let i = 0; i < 8; i++) { const t = i * 0.785; x.beginPath(); x.moveTo(q, y); x.lineTo(q + Math.cos(t) * R, y + Math.sin(t) * R); x.stroke(); } x.strokeStyle = '#17181a'; x.lineWidth = 1.1; x.beginPath(); x.arc(q, y, R, 0, 7); x.stroke(); x.lineWidth = 0.8; x.beginPath(); x.arc(q, y, R + 1.2, 3.5, 5.6); x.stroke(); } // wheels and mudguards
      const crank = [a + 7.6, y + 0.8], seat = [a + 5.6, y - 7.4], head = [c - 2.4, y - 7.6]; lines('#1d2326', 1.15, [a, y], crank, head, seat, crank, 0, [a, y], seat, 0, [c, y], [c - 3.1, y - 10.2]); lines('#1d2326', 0.9, seat, [seat[0] - 0.5, y - 9.6], 0, [c - 3.1, y - 10.2], [c - 5.4, y - 10.6]); lines('#7a4a28', 1.7, [seat[0] - 2.6, y - 10], [seat[0] + 1.8, y - 9.8]); lines('#9aa0a2', 0.7, [crank[0] - 1.6, crank[1] + 1.9], [crank[0] + 1.6, crank[1] - 1.9]); // the frame, the saddle and the pedals
      x.fillStyle = '#a9824c'; x.beginPath(); x.moveTo(c - 2.0, y - 10.4); x.lineTo(c + 4.2, y - 10.4); x.lineTo(c + 3.4, y - 5.9); x.lineTo(c - 1.3, y - 5.9); x.fill(); x.strokeStyle = '#6f5128'; x.lineWidth = 0.4; for (const h of [-9, -7.5]) { x.beginPath(); x.moveTo(c - 1.8, y + h); x.lineTo(c + 3.9, y + h); x.stroke(); } if (snow) { x.fillStyle = '#f7f9fb'; x.fillRect(c - 2, y - 11.2, 6.2, 1.2); x.fillRect(seat[0] - 3, y - 11.4, 5, 1); } x.restore(); // and a wicker basket for the hymn books
    }

    // A path along these points. wide: half its width, from how far down the picture it is and how far along. `open` is where it runs into the lane, and has no edge.
    function path(p, wide, open = 1, edge = true, top = true, fade = 0.001) { // edge: the dark rim round it. top: all the rest. fade: how much of the end of it fades into the lane, under snow
      const at = t => { const q = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(q)), u = q - i, g = k => p[Math.max(0, Math.min(p.length - 1, i + k))]; return [0, 1].map(k => { const [a, b, c, d] = [-1, 0, 1, 2].map(n => g(n)[k]); return Bits.between(a, b, c, d, u); }); }, N = 170;
      for (const [grow, up, fill] of [[1.7, 0.5, shade(L.grass[0], thick ? -0.14 : -0.22)], [0, 0]]) if (grow ? edge : top) for (let i = 0; i <= N * (grow ? open : 1); i++) { const [a, b] = at(i / N), w = wide(b, i / N) + grow; blob(a, b + up, w, w * 0.42, fill ?? (thick ? shade(L.lane, -0.10 * Math.min(1, (1 - i / N) / fade)) : L.lane), 1); } // under snow it's darker than the lane
      if (!top) return; for (let i = 0; i < 260; i++) { const t = rnd(), [a, b] = at(t), w = wide(b, t); x.globalAlpha = 0.35; x.fillStyle = shade(L.lane, r(-0.3, 0.25)); x.fillRect(a + r(-0.8, 0.5) * w, b + r(-0.32, 0.28) * w, r(1, 3.5), r(0.6, 1.1)); } x.globalAlpha = 1;
      for (let i = 0; i < 230; i++) { // grass along both sides of it, whichever way it's going
        const t = r(0.06, 0.995) * open, [a, b] = at(t), [c, d] = at(t + 0.005), w = wide(b, t), l = Math.hypot(c - a, d - b) || 1, side = (rnd() < 0.5 ? -1 : 1) * r(0.86, 1.24) * w; blob(a - (d - b) / l * side + r(-1, 1), b + (c - a) / l * side * 0.42, r(0.9, 2.2), r(0.5, 1), pick(L.grass), 0.9);
      }
    }
    const POST = [[850, 611], [834, 610], [820, 602], [817, 589], [815, 577], [803, 567]];
    // Paths from the lane to the church and to everybody's front door. They have their own run of numbers, like the tree's.
    ground(); { const was = s; s = 41; const PATHS = [[[395, 469], [397, 484], [418, 497], [520, 502], [640, 503]], [[184, 489], [188, 502], [230, 512], [340, 510], [430, 498]], [[759, 483], [757, 497], [735, 509], [690, 514], [636, 516]], [[926, 495], [922, 512], [890, 526], [800, 527], [700, 518]], [[1155, 513], [1150, 530], [1090, 540], [980, 534], [880, 527]], [[811, 567], [770, 567], [700, 566], [640, 563], [590, 562]], [[-5, 536], [-4, 549], [40, 555], [110, 549], [160, 533], [205, 517], [240, 511]]];
      const slim = b => 6.6 + (b - 566) * 0.03; path(POST, slim, 0.86, true, false); // and a short one, from the bench to the post-box
      const wide = b => 4.2 + (b - 484) * 0.055; for (const p of PATHS) path(p, wide, 1, true, false); for (const p of PATHS) path(p, wide, 0.97, false); s = 47; path(POST, slim, 0.86, false); // all the rims first, so that they run into each other
      s = was; }

    // The lane, winding down past the green.
    const lane = [[640, 486, 6], [650, 506, 11], [622, 536, 20], [560, 574, 34], [520, 622, 54], [560, 690, 84], [660, 770, 130]], edge = d => lane.map(([a, b, w]) => [a + w * d, b]);
    const ribbon = (grow, fill) => { x.fillStyle = fill; x.beginPath(); const a = edge(-1 - grow), b = edge(1 + grow).reverse(), run = v => { for (let i = 1; i < v.length - 1; i++) x.quadraticCurveTo(...v[i], (v[i][0] + v[i + 1][0]) / 2, (v[i][1] + v[i + 1][1]) / 2); x.lineTo(...v.at(-1)); }; x.moveTo(...a[0]); run(a); x.lineTo(...b[0]); run(b); x.closePath(); x.fill(); };
    x.save(); x.filter = blur(2); ribbon(0.06, shade(L.grass[0], -0.12)); x.restore(); ribbon(0, L.lane); x.save(); x.clip(); for (let i = 0; i < 1500; i++) { const y = 486 + Math.pow(rnd(), 0.7) * 280, k = (y - 470) / 290; x.globalAlpha = 0.35; x.fillStyle = shade(L.lane, r(-0.3, 0.25)); x.fillRect(r(440, 800), y, r(2, 12) * k + 1, r(0.8, 3) * k + 0.5); } for (const d of [-0.42, 0.42]) for (let i = 0; i < 160; i++) { const t = rnd() * 5.99, k = Math.floor(t), u = t - k, [a, b, w] = lane[k], [e, f, v] = lane[k + 1]; blob(a + (e - a) * u + (w + (v - w) * u) * d, b + (f - b) * u, 1 + w * 0.10, 0.8 + w * 0.03, shade(L.lane, -0.22), 0.16); } x.restore(); x.globalAlpha = 1; // wheel tracks
    for (let i = 0; i < 1500; i++) { const t = Math.pow(rnd(), 0.6) * 5.99, k = Math.floor(t), u = t - k, [a, b, w] = lane[k], [e, f, v] = lane[k + 1], z = w + (v - w) * u, d = rnd() < 0.5 ? -1 : 1; blob(a + (e - a) * u + z * d * r(0.82, 1.12), b + (f - b) * u + r(-3, 3), 1 + z * r(0.02, 0.07), 0.8 + z * 0.022, pick(L.grass), 0.85); } // grass creeping over the edges

    // The top of the lane narrows into a path that goes on round to a door on the far side of the church. It's all one, so it starts from the church and runs into the lane.
    { const was = s; s = 43; const WIDE = [2.7, 3.1, 3.7, 4.7, 6.1, 8.4]; path([[558, 460], [586, 463], [612, 466], [632, 473], [640, 486], [644.5, 499]], (b, t) => { const q = t * 5, i = Math.min(4, Math.floor(q)); return WIDE[i] + (WIDE[i + 1] - WIDE[i]) * (q - i); }, 0.93, true, true, 0.4); s = was; }

    // A duck pond on the green, broad at the back, and reaching round towards the church. RIM goes round its edge, and it's the shape that all the rest goes by.
    let water = []; { const RIM = [[189, 567], [193, 552], [216, 538], [256, 528], [304, 522], [352, 519], [398, 518], [438, 520], [467, 527], [475, 537], [455, 546], [429, 553], [420, 562], [431, 572], [416, 583], [372, 590], [318, 593], [262, 590], [212, 582]], n = RIM.length, px = 330, py = 558;
      const rim = t => { const i = Math.floor(t), u = t - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => RIM[(i + k + n) % n]); return [0, 1].map(k => Bits.between(a[k], b[k], c[k], d[k], u)); };
      const round = Array.from({ length: n * 8 }, (_, i) => rim(i / 8)), edge = u => rim((u % 1) * n); water = round;
      x.save(); x.filter = blur(3); x.globalAlpha = 0.8; poly(round.map(([a, b]) => [px + (a - px) * 1.035, py + (b - py) * 1.09 + 2]), shade(L.grass[0], -0.22)); x.restore(); poly(round, thick ? '#c3d3df' : '#7c9db0');
      x.save(); x.beginPath(); round.forEach(p => x.lineTo(...p)); x.clip(); x.fillStyle = down(520, 594, thick ? '#dfe8ee' : cold ? '#66747a' : shade(L.leaf[0], -0.1), thick ? '#b4c6d4' : '#8fb2c8', thick ? '#e8eff4' : '#bcd5e2'); x.globalAlpha = 0.8; x.fillRect(180, 510, 310, 90);
      for (let i = 0; i < 34; i++) { const y = r(526, 590), k = (y - 440) / 126; x.globalAlpha = 0.3; x.fillStyle = '#fff'; x.fillRect(r(196, 456), y, r(8, 34) * k, 0.9 * k); }
      x.globalAlpha = 0.34; x.lineWidth = 5; x.strokeStyle = thick ? '#8fa5b5' : shade(L.grass[0], -0.35); x.beginPath(); round.forEach(([a, b]) => x.lineTo(a, b + 1.5)); x.closePath(); x.stroke(); x.restore(); x.globalAlpha = 1; // the bank's shadow on the water
      if (!thick) for (const [a, b, d, body, k] of [[402, 535, 1, '#f5f2ea', 0.72], [425, 539, 1, '#8d7558', 0.74], [262, 564, 1, '#f5f2ea', 1], [290, 573, 1, '#f5f2ea', 1], [362, 563, -1, '#8d7558', 0.96]].slice(0, special === 'fool' ? -1 : 5)) { /* on 1 April there's a much bigger one where the last of them would be */ blob(a, b, 8 * k, 4 * k, body); blob(a + 7 * d * k, b - 6 * k, 3 * k, 2.8 * k, body === '#8d7558' ? '#2c6145' : body); x.fillStyle = '#e8982a'; x.fillRect(a + (d > 0 ? 9 : -13) * k, b - 6 * k, 4 * k, 1.7 * k); }
      const bank = () => { const [a, b] = edge(r(0, 0.9999)), k = (b - 440) / 126, d = r(-0.4, 1.3); blob(a + Math.sign(a - px) * d * 3, b + Math.sign(b - py) * d * 1.3, r(1.5, 4) * k, r(0.8, 1.8) * k, pick(L.grass), 0.9); };
      for (let i = 0; i < 420; i++) bank();
      const reeds = (from, to) => { const [q, y] = edge((r(from, to) + 1) % 1), k = (y - 440) / 126; x.strokeStyle = cold ? '#a59a82' : pick(L.leaf); x.lineWidth = 1.3 * k; x.beginPath(); x.moveTo(q, y + 3 * k); x.lineTo(q + r(-4, 4) * k, y - r(8, 22) * k); x.stroke(); };
      for (let i = 0; i < 90; i++) reeds(-0.09, 0.13); const was = s; s = 59; for (let i = 0; i < 330; i++) bank(); for (let i = 0; i < 34; i++) reeds(0.47, 0.54); s = was; } // what's extra has its own run of numbers, so that nothing else in the village moves

    if (special === 'christmas') fir(655, 566, 158);
    // A telephone box, with a bench beside it, down by the lane where you can see them from the shed.
    on(562, 690, 480, 770, 575); { const a = 724, f = 562, w = 12.5, h = 62, red = '#c01f22', deep = '#8c1014', top = f - h; blob(a + 12, f + 0.5, 21, 3.4, '#10160e', 0.32); x.fillStyle = '#8f8a80'; x.fillRect(a - w - 1.5, f - 2.5, w * 2 + 3, 3.5);
      x.fillStyle = red; x.fillRect(a - w, top + 6, w * 2, h - 8); x.fillStyle = deep; x.fillRect(a + w - 3.5, top + 6, 3.5, h - 8); x.fillStyle = red; x.beginPath(); x.moveTo(a - w - 1, top + 6.5); x.quadraticCurveTo(a, top - 5, a + w + 1, top + 6.5); x.fill(); x.fillStyle = '#d8494a'; x.fillRect(a - w - 1, top + 5.6, w * 2 + 2, 1.3);
      x.fillStyle = '#f5efdd'; x.fillRect(a - w + 2.5, top + 8.4, w * 2 - 7, 4); x.fillStyle = '#4a3f3a'; for (let i = 0; i < 8; i++) x.fillRect(a - w + 4 + i * 1.95, top + 9.8, 1.1, 1.3); // TELEPHONE, if you could read it from here
      x.fillStyle = deep; x.fillRect(a - w + 2, top + 14, w * 2 - 6.5, h - 24); x.fillStyle = '#b5cad0'; for (let i = 0; i < 8; i++) for (const [q, v] of [[0, 3.4], [4.3, 8.6], [13.8, 3.4]]) x.fillRect(a - w + 2.9 + q * 0.98, top + 15 + i * 4.6, v, 3.6); x.fillStyle = '#e8f0f0'; x.fillRect(a - w + 7.4, top + 15, 1.6, 36.4);
      lamps.push([a - 1.5, top + 33, w * 2 - 8, 36, 0.7, 3]); cur.late = () => { // the telephone, seen dimly through the glass: on the right, a box on a board with its receiver at the side, and a shelf under it
        x.save(); x.beginPath(); if (dusk) for (let i = 0; i < 3; i++) for (const v of [15, 33.8]) x.rect(a - 10 + i * 5.67 + (i ? 0.8 : 0), top + v, i === 1 ? 4.2 : 4.9, 17.2); else for (let i = 0; i < 8; i++) for (const [q, v] of [[0, 3.4], [4.3, 8.6], [13.8, 3.4]]) x.rect(a - w + 2.9 + q * 0.98, top + 15 + i * 4.6, v, 3.6); x.clip(); x.translate(3.9, 0);
        x.globalAlpha = dusk ? 0.62 : 0.34; x.fillStyle = dusk ? '#4a2c12' : '#2d3a40'; x.fillRect(a - 3.6, top + 18, 11.4, 19); x.globalAlpha = dusk ? 0.85 : 0.80; x.fillStyle = '#1c1d1f'; x.beginPath(); x.roundRect(a - 2.6, top + 20, 7.2, 14.5, 1.2); x.fill(); x.fillRect(a - 4.6, top + 38.4, 12, 1.5);
        x.lineCap = 'round'; x.strokeStyle = '#141517'; x.lineWidth = 1.7; x.beginPath(); x.moveTo(a - 5.2, top + 21.6); x.quadraticCurveTo(a - 6.6, top + 26, a - 5.2, top + 30.4); x.stroke(); blob(a - 4.7, top + 21.4, 1.5, 1.3, '#141517'); blob(a - 4.7, top + 30.6, 1.5, 1.3, '#141517'); x.lineWidth = 0.6; x.beginPath(); x.moveTo(a - 5, top + 31.6); x.quadraticCurveTo(a - 4.6, top + 37.6, a + 0.6, top + 34.4); x.stroke(); x.lineCap = 'butt'; blob(a + 1, top + 25, 2.3, 2.3, dusk ? '#c98f4c' : '#a9b3b5', 0.9); blob(a + 1, top + 25, 0.95, 0.95, '#1c1d1f'); x.restore(); x.globalAlpha = 1; };
      if (special === 'easter') egg(a - 3, top - 3.4, 4, 0.12, '#f3e6c4', '#d2536a', '#5a86c8'); if (snow) { x.fillStyle = '#f7f9fb'; x.beginPath(); x.ellipse(a, top + 3, w - 0.5, 5, 0, 3.14, 6.29); x.fill(); x.fillRect(a - w - 2, f - 3.4, w * 2 + 4, 1.4); } }
    on(562, 735, 520, 830, 575); { const a = 782, f = 562; blob(a, f + 1, 32, 4, '#10160e', 0.28); x.fillStyle = '#6b4b2f'; for (const d of [-25, 22]) x.fillRect(a + d, f - 20, 3.4, 21); for (const [d, k] of [[-21, 3], [-16, 3], [-9, 4]]) { x.fillStyle = shade('#7a5737', r(-0.1, 0.15)); x.fillRect(a - 28, f + d, 56, k); } if (snow) { x.fillStyle = '#f7f9fb'; x.fillRect(a - 28, f - 23, 56, 3); x.fillRect(a - 28, f - 11, 56, 3); } }

    { // another bench, at the left-hand end of the pond and looking across it, with a litter bin beside it. Its own run of numbers again
      const was = s; s = 73; const [A, B] = [[141, 583], [172, 567]], F = [12, 3.4], up = ([a, b], h, f = 0) => [a + F[0] * f, b + F[1] * f - h], slat = (h, d, f, col, g = f) => poly([up(A, h, f), up(B, h * 0.9, f), up(B, (h - d) * 0.9, g), up(A, h - d, g)], col), leg = (p, f, h, k) => { const [a, b] = up(p, 0, f); x.fillRect(a - 1.7 * k, b - h * k, 3.4 * k, h * k); };
      on(584, 112, 546, 200, 594); blob(163, 580, 30, 6, '#10160e', 0.26); x.fillStyle = '#5d4028'; leg(B, 0, 24, 0.88); leg(B, 1, 11, 0.88); leg(A, 0, 24, 1);
      for (const h of [25, 19.5]) slat(h, 3.8, 0, shade('#7a5737', r(-0.06, 0.14)), 0.08); for (const f of [0.08, 0.40, 0.72]) poly([up(A, 12, f), up(B, 10.8, f), up(B, 10.8, f + 0.27), up(A, 12, f + 0.27)], shade('#84603e', r(-0.06, 0.14))); slat(11.8, 2.2, 1, shade('#7a5737', -0.18)); x.fillStyle = '#6b4b2f'; leg(A, 1, 11, 1); // the back, the seat, and its near leg
      x.strokeStyle = '#6b4b2f'; for (const [p, k] of [[B, 0.9], [A, 1]]) { x.lineWidth = 2.4 * k; x.beginPath(); x.moveTo(...up(p, 18 * k, 0)); x.lineTo(...up(p, 18 * k, 0.95)); x.lineTo(...up(p, 11 * k, 0.95)); x.stroke(); } /* an arm at each end */ if (snow) { x.fillStyle = '#f7f9fb'; poly([up(A, 28, 0), up(B, 25.4, 0), up(B, 22.6, 0), up(A, 25, 0)], '#f7f9fb'); poly([up(A, 13.6, 0.08), up(B, 12.4, 0.08), up(B, 11.2, 0.95), up(A, 12.4, 0.95)], '#f7f9fb'); }
      const a = 125, f = 586, w = 6.8, h = 20; blob(a + 5, f, 11, 2.4, '#10160e', 0.28); x.fillStyle = '#26332a'; x.beginPath(); x.moveTo(a - w * 0.86, f - 1); x.lineTo(a - w, f - h); x.lineTo(a + w, f - h); x.lineTo(a + w * 0.86, f - 1); x.quadraticCurveTo(a, f + 1.6, a - w * 0.86, f - 1); x.fill(); // the bin: dark green slats round a drum, with two hoops
      for (let i = 0; i < 5; i++) { x.fillStyle = shade('#3f6147', 0.16 - i * 0.10); x.fillRect(a - w * 0.94 + i * w * 0.385, f - h + 1.4, w * 0.30, h - 2.4); } x.fillStyle = '#1d2620'; x.fillRect(a - w, f - h * 0.78, w * 2, 1.3); x.fillRect(a - w * 0.9, f - h * 0.24, w * 1.8, 1.3); blob(a, f - h, w + 0.6, 2.3, '#2f4a37'); blob(a, f - h + 0.2, w - 1, 1.5, '#0f1512'); if (snow) blob(a, f - h - 0.6, w + 0.4, 1.9, '#f7f9fb'); else { poly([[a - 3.4, f - h + 0.6], [a - 2.4, f - h - 3.4], [a + 1.4, f - h - 2.6], [a + 1, f - h + 0.8]], '#e9e4d6'); } s = was; // somebody's chip paper
    }

    // ---- nearer trees, what's on the ground, and the garden wall under the window ----
    const wet = (a, b) => water.reduce((in_, [c, d], i) => { const [e, f] = water[(i + 1) % water.length]; return (d > b) !== (f > b) && a < c + (e - c) * (b - d) / (f - d) ? !in_ : in_; }, false);
    { // a sapling this side of the pond, tied to its stake
      const was = s, a = 322, f = 634; s = 91; on(f, a - 40, f - 84, a + 40, f + 8); blob(a + 7, f, 15, 2.6, '#1d2a18', snow ? 0.12 : 0.24); const tips = [], young = L.leaf.map(c => bare ? c : mix(c, '#a9c95a', 0.24));
      x.lineCap = 'round'; x.strokeStyle = '#6b5644'; for (const [p, q, d, e, w] of [[0, 0, 0.8, -36, 2.1], [0.8, -36, -0.6, -63, 1.3], [0.4, -25, -9, -40, 0.9], [0.7, -31, 10, -47, 0.9], [0.5, -40, -8, -54, 0.8], [0, -47, 7.5, -60, 0.7]]) { x.lineWidth = w; x.beginPath(); x.moveTo(a + p, f + q); x.quadraticCurveTo(a + (p + d) / 2 + (d - p) * 0.16, f + (q + e) / 2 + 1, a + d, f + e); x.stroke(); tips.push([d, e], [p + (d - p) * 0.62, q + (e - q) * 0.62]); } tips.splice(0, 2);
      if (!bare) for (const [d, e] of tips) bush(a + d, f + e - 1, 6.4, 5.4, young, 34 * L.cover, 1.75); else for (const [d, e] of tips) { for (let i = 0; i < 3; i++) { const q = r(-4, 4), v = -r(4, 9); x.lineWidth = 0.5; x.beginPath(); x.moveTo(a + d, f + e); x.lineTo(a + d + q, f + e + v); x.stroke(); if (L.bud) blob(a + d + q, f + e + v, 1.1, 0.9, pick(L.bud), 0.9); } }
      x.lineCap = 'butt'; x.fillStyle = '#8a6a45'; x.fillRect(a - 6.4, f - 25, 2.6, 25.5); x.fillStyle = '#a98659'; x.fillRect(a - 6.4, f - 25, 1, 25.5); x.strokeStyle = '#2b2a28'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a - 6.6, f - 20.6); x.lineTo(a + 1.8, f - 19.8); x.stroke(); blob(a - 1, f + 0.6, 8.5, 2.1, snow === 1 ? '#dfe5ea' : '#6d5539', 0.85); if (snow) blob(a - 5.1, f - 25.3, 1.8, 0.9, '#f7f9fb'); s = was;
    }
    tree(OAK, 604, 232, L.leaf, when === 'spring' && ['#fff3f6', '#f7cdd9', '#f0a9bf']);
    { // a red pillar box under the big tree, on the side you can see from the shed. It goes with the tree, just in front of it
      const a = 841, f = 605, w = 7.4, h = 47, top = f - h, round = (dark, mid, light) => { const g = x.createLinearGradient(a - w - 1, 0, a + w + 1, 0); g.addColorStop(0, mid); g.addColorStop(0.28, light); g.addColorStop(0.6, mid); g.addColorStop(1, dark); return g; };
      const drum = (from, to, v, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(a - v, from); x.lineTo(a - v, to); x.quadraticCurveTo(a, to + v * 0.42, a + v, to); x.lineTo(a + v, from); x.quadraticCurveTo(a, from + v * 0.42, a - v, from); x.fill(); }, red = round('#7d0d11', '#bd1d21', '#d9403d');
      blob(a + 8, f + 0.6, 16, 3, '#10160e', 0.34); drum(f - 6, f - 0.6, w + 0.7, round('#0d0d0f', '#1d1d20', '#3b3b40')); drum(top + 7, f - 5.4, w, red); // its black foot, and the body
      x.strokeStyle = '#8c1014'; x.lineWidth = 0.7; x.beginPath(); x.roundRect(a - 5.2, top + 16.6, 9.4, 22.4, 0.8); x.stroke(); x.fillStyle = '#f3eedf'; x.fillRect(a - 3.4, top + 19, 5.8, 6.6); x.fillStyle = '#5d5550'; for (let i = 0; i < 4; i++) x.fillRect(a - 2.6, top + 20.3 + i * 1.3, i ? 4.2 : 2.6, 0.5); // the door, with the times of collection on it
      x.fillStyle = '#e8b9a0'; x.globalAlpha = 0.75; x.fillRect(a - 2.4, top + 28.8, 1.3, 3.2); x.fillRect(a + 0.1, top + 28.8, 1.3, 3.2); x.globalAlpha = 1; blob(a + 2.7, top + 35.4, 0.6, 0.7, '#5a090c'); // the royal letters, and the keyhole
      x.fillStyle = '#d9403d'; x.fillRect(a - 5.6, top + 10.6, 10.2, 0.9); x.fillStyle = '#120708'; x.fillRect(a - 5, top + 11.5, 9, 2.1); // the slot
      drum(top + 4, top + 6.6, w + 1.5, red); x.fillStyle = red; x.beginPath(); x.moveTo(a - w - 1.5, top + 4.4); x.bezierCurveTo(a - w, top - 0.8, a + w, top - 0.8, a + w + 1.5, top + 4.4); x.quadraticCurveTo(a, top + 7.4, a - w - 1.5, top + 4.4); x.fill(); x.strokeStyle = '#8c1014'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(a - w - 1.3, top + 7); x.quadraticCurveTo(a, top + 10.2, a + w + 1.3, top + 7); x.stroke(); // and its cap
      if (snow) { x.fillStyle = '#f7f9fb'; x.beginPath(); x.moveTo(a - w - 1.6, top + 4); x.bezierCurveTo(a - w, top - 3.4, a + w, top - 3.4, a + w + 1.6, top + 4); x.quadraticCurveTo(a, top + 5.6, a - w - 1.6, top + 4); x.fill(); }
    }
    if (special === 'fete') fete();
    if (special === 'easter') { const was = s; s = 107; ground(); for (const e of [[741, 566, 3.6, 0.3, '#e58fb0', '#fff6ee', '#8a5fb0'], [828, 604, 4.6, -0.35, '#63b0d8', '#fff6ee', '#e4c53a'], [886, 607, 5, 0.5, '#f0cd4a', '#d2536a', '#5a9e5e'], [471, 489, 2.9, 0.4, '#8f78c8', '#f6e27a'], [483, 556, 3.6, -0.5, '#f08a4a', '#fff6ee', '#c23a4a'], [676, 598, 4.4, 0.7, '#76bf7a', '#fff6ee', '#e58fb0'], [342, 638, 5.4, 0.35, '#d2536a', '#f6e27a', '#fff6ee'], [1010, 604, 4.6, -0.3, '#5a86c8', '#f6e27a', '#fff6ee']]) nest(...e); s = was; } // eggs, for anybody who goes looking. There's one on the phone box as well, and one on the wall
    ground(); if (L.fallen) for (let i = 0; i < L.fallen; i++) { const near = rnd() < 0.6, y = near ? 596 + r(-26, 34) : r(500, H), k = (y - 430) / 300; blob(near ? OAK + r(-1, 1) * 170 * Math.sqrt(rnd()) : r(0, W), y, 3.4 * k + 0.5, 1.7 * k + 0.4, pick(L.leaf), 0.9, r(0, 3)); }
    if (when === 'summer' || when === 'spring') for (let i = 0; i < 620; i++) { const y = r(500, 690), k = (y - 430) / 300, q = r(0, W); if (q > 430 && q < 800) continue; const c = pick(when === 'spring' ? ['#ffd83a', '#ffe97a', '#fff6cf'] : ['#fffdf3', '#fffdf3', '#f3c8da', '#ffe27a']); if (!wet(q, y) && !POST.some(([a, b]) => Math.hypot(q - a, (y - b) * 1.6) < 13)) blob(q, y, 2.2 * k + 0.4, 1.8 * k + 0.4, c, 0.95); } // none of them out on the pond, or on the way to the post-box
    on(WALL, 0, 640, W, H); // the wall's dry stone
    { const pts = [[0, H], ...Array.from({ length: 41 }, (_, i) => [i * W / 40, wall(i * W / 40)]), [W, H]]; poly(pts.map(([a, b]) => [a, b - (b < H ? 3 : 0)]), '#3b3a35'); for (let row = 0; row < 5; row++) for (let a = -r(0, 30); a < W;) { const w = r(20, 52) * (row ? 1 : 0.62), y = wall(a) + row * 16, q = shade(pick(['#a49c88', '#938c7c', '#b3a88e', '#8a8577']), r(-0.16, 0.14)); x.fillStyle = q; x.beginPath(); x.roundRect(a, y - (row ? 0 : r(5, 10)), w - 2.5, row ? 13.6 : 20, 5); x.fill(); x.globalAlpha = 0.28; x.fillStyle = '#fff6dc'; x.fillRect(a + 3, y + (row ? 1 : -5), w - 9, 2.4); x.globalAlpha = 1; if (snow && !row && (thick || Math.sin(a * 0.021) > -0.15)) { x.fillStyle = '#f7f9fb'; x.beginPath(); x.ellipse(a + w / 2, y - 7, w / 2 + 2, 6.5, 0, 3.14, 6.29); x.fill(); } a += w; }
      if (!snow) for (let i = 0; i < 260; i++) { const a = r(0, W); blob(a, wall(a) + r(-8, 66), r(2, 8), r(1.4, 4), pick(['#6d7d3c', '#8b9450', '#5c6a35']), 0.32); } }
    if (special === 'easter') egg(612, wall(612) - 17, 9, -0.2, '#6fb6dc', '#fff6ee', '#e4c53a', '#fff6ee');
    if (!cold) on(880, 0, 600, W, H); if (!cold) for (const [from, to] of bare && when === 'autumn' ? [[0, 120], [1080, W]] : when === 'autumn' ? [[0, 190], [1010, W]] : [[0, 250], [900, W]]) for (let a = from; a < to; a += 2.6) { // flowers growing up in front of it
      const tall = r(36, 100) * (0.55 + 0.45 * Math.sin((a - from) / (to - from) * 3.14)), foot = H + 6, lean = r(-9, 9), tips = { spring: ['#ffd31f', '#ffe35a', '#f5b21a', '#e8506b', '#f9f3e4'], summer: ['#b45fc0', '#e88bb4', '#f3e7f2', '#6b70c9', '#d8437a'], autumn: bare ? ['#7d5a34', '#94703c', '#6d5038'] : ['#b5532a', '#d98a2b', '#8c4660', '#c9a04a'] }[when];
      x.strokeStyle = shade(when === 'autumn' ? '#7d7a3a' : '#4d7d30', r(-0.25, 0.2)); x.lineWidth = 2; x.beginPath(); x.moveTo(a, foot); x.quadraticCurveTo(a, foot - tall * 0.5, a + lean, foot - tall); x.stroke(); blob(a + r(-5, 5), foot - tall * r(0.2, 0.6), 3, 10, pick(when === 'autumn' ? ['#8c8a3f', '#a58a3c'] : ['#4a7a2c', '#6f9f3c']), 0.9, r(-0.5, 0.5));
      if (rnd() < 0.55) { const q = pick(tips); if (when === 'summer') for (let k = 0; k < 7; k++) blob(a + lean * (1 - k * 0.06) + r(-2, 2), foot - tall + k * 5.4, 2.4 + k * 0.5, 3, q, 0.95); else { for (let k = 0; k < 6; k++) { const t = k * 1.047; blob(a + lean + Math.cos(t) * 4, foot - tall + Math.sin(t) * 3.6, 3.4, 2.4, q, 0.95, t); } blob(a + lean, foot - tall, 2.6, 2.4, shade(q, -0.25)); } }
    }

    // ---- the light ----
    for (const one of all.slice(1)) { x = one.x;
    if (dusk) { // everything sinks into blue, then the lamps come on
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = down(280, H, '#4a4d72a8', '#2a3658c0', '#172140d8'); x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
      for (const [a, b, w, h, k, cols] of one.lamps) {
        const g = x.createRadialGradient(a, b, 1, a, b, w * 1.5 + 12); g.addColorStop(0, `rgba(255,186,92,${0.34 * k})`); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(a - 90, b - 90, 180, 180);
        x.globalAlpha = 0.35 + 0.65 * k; x.fillStyle = down(b - h / 2, b + h / 2, '#ffe3a0', '#ffb550'); x.fillRect(a - w / 2, b - h / 2, w, h); x.globalAlpha = 1; x.fillStyle = '#5a4630'; for (let i = 1; i < cols; i++) x.fillRect(a - w / 2 + w * i / cols - 0.7, b - h / 2, 1.4, h); x.fillRect(a - w / 2, b - 0.6, w, 1.2);
      }
    } else { // a warm wash from the left, stronger in autumn
      x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, 200, W, H); g.addColorStop(0, when === 'autumn' ? '#ffd9902e' : cold ? '#fff1dd1c' : '#fff4c824'); g.addColorStop(1, cold ? '#5d7fa81f' : '#2a4a5a1f'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
    }
    one.late?.(); for (const [a, b, c, size = 1.7] of one.lights) { const far = size * (dusk ? size < 1.5 ? 3.2 : 6 : 2.6), g = x.createRadialGradient(a, b, 0, a, b, far); g.addColorStop(0, c + (dusk ? 'a0' : '80')); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(a - far, b - far, far * 2, far * 2); blob(a, b, size, size, dusk ? shade(c, size < 1.5 ? 0.12 : 0.45) : c); }
    }
    return all.map(({ foot, l, t, x, moon: up }) => { const { width, height } = x.canvas, c = document.createElement('canvas'), y = c.getContext('2d'); c.width = width; c.height = height; y.filter = dusk ? blur(0.3) : `${blur(0.3)} saturate(.80) contrast(1.04)`; y.drawImage(x.canvas, 0, 0); if (up) { const [a, b, big] = MOON; y.filter = 'none'; y.imageSmoothingQuality = 'high'; y.drawImage(tonight(), (a - big - l) * fine, (b - big - t) * fine, big * 2 * fine, big * 2 * fine); } /* it's too small to blur with the rest */ return { foot, l, t, w: width / fine, h: height / fine, c }; });
  }
  return { paint, layers, by, MOON, phase, WALL, OAK, front, month, season, lawn, snowy, thick, warmth, wintry, falling, wall, get stacks() { return stacks; }, get pole() { return pole; }, get dial() { return dial; }, W, H };
})();
