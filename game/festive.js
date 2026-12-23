// Things that only turn up on certain days: the tree and the tinsel in December, fireworks behind the hills on 5 November,
// and a visitor on 31 October. Daylight.special() says which it is. The tree and the tinsel are painted flat here, and
// shed.js stands them in the room. The fireworks are drawn by weather.js, as they're seen through the same glass.
const Festive = (() => {
  const any = (a, b) => a + Math.random() * (b - a), calm = matchMedia('(prefers-reduced-motion: reduce)'), start = 1 + Math.floor(any(0, 1e6));
  let seed = 1; const rand = (a = 0, b = 1) => { seed = Math.imul(seed, 48271) % 2147483647; return a + (b - a) * Math.abs(seed) / 2147483647; }, pick = a => a[Math.floor(rand(0, a.length))];
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
  const disc = (x, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const BULBS = ['#ffb347', '#ff4d38', '#ffd58a', '#4fc46a', '#ffb347', '#5a9dff'];

  // ---- the tree ---- A small fir in a sacking-wrapped pot. A pixel is a millimetre. The picture's in two halves: the tree, and only what its lights give off.
  const TREE = { w: 0.70, h: 1.40 };
  function tree(worn) {
    const W = 700, H = 1400, x = sheet(W * 2, H), C = 350, TOP = 120, LOW = 1130, FOOT = 1375; seed = start; for (let i = 0; i < 9; i++) rand();
    const wide = y => 30 + 268 * Math.pow((y - TOP) / (LOW - TOP), 0.86), green = (l, d = 0) => { const a = [13, 30, 19], b = [66, 102, 56], t = Math.max(0, Math.min(1, l)); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t + d)).join()})`; };
    x.fillStyle = '#3a2a1c'; x.beginPath(); x.moveTo(C - 5, TOP); x.lineTo(C + 5, TOP); x.lineTo(C + 24, 1230); x.lineTo(C - 24, 1230); x.fill();
    // The pot, in a bit of old sacking tied with string.
    const pot = x.createLinearGradient(C - 100, 0, C + 100, 0); [['#5b4a30', 0], ['#a08659', 0.35], ['#b79c6c', 0.62], ['#7a6442', 1]].forEach(([c, t]) => pot.addColorStop(t, c)); const body = () => { x.beginPath(); x.moveTo(C - 104, 1192); for (let i = 0; i <= 12; i++) x.lineTo(C - 104 + 208 * i / 12, 1186 + (i % 2 ? 11 : 0)); x.bezierCurveTo(C + 92, 1280, C + 92, 1330, C + 76, FOOT - 4); x.quadraticCurveTo(C, FOOT + 14, C - 76, FOOT - 4); x.bezierCurveTo(C - 92, 1330, C - 92, 1280, C - 104, 1192); };
    x.save(); x.shadowColor = '#000a'; x.shadowBlur = 24; body(); x.fillStyle = pot; x.fill(); x.restore(); x.save(); body(); x.clip(); for (let y = 1180; y < 1390; y += 4.2) for (let a = C - 108; a < C + 108; a += 5.4) { x.fillStyle = rand() < 0.5 ? `rgba(44, 32, 16, ${rand(0.05, 0.30)})` : `rgba(240, 220, 170, ${rand(0.03, 0.16)})`; x.fillRect(a + (y / 4.2 & 1 ? 2.7 : 0), y, 3.8, 2.8); }
    for (let i = 0; i < 11; i++) { const a = C - 92 + i * 18.4 + rand(-5, 5); x.strokeStyle = i % 2 ? '#3a2a1450' : '#e8d3a030'; x.lineWidth = rand(4, 9); x.beginPath(); x.moveTo(a, 1180); x.quadraticCurveTo(a + rand(-9, 9), 1290, C + (a - C) * 0.8, 1390); x.stroke(); } x.restore();
    for (const d of [0, 6]) { x.strokeStyle = d ? '#d9c79c' : '#8d2a22'; x.lineWidth = 4; x.beginPath(); x.moveTo(C - 95, 1226 + d); x.quadraticCurveTo(C, 1244 + d, C + 95, 1226 + d); x.stroke(); } x.strokeStyle = '#8d2a22'; x.lineWidth = 5; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(C + 20, 1240); x.bezierCurveTo(C + 20 + s * 46, 1200, C + 20 + s * 58, 1258, C + 20, 1241); x.lineTo(C + 20 + s * 22, 1284); x.stroke(); }
    const shade = x.createLinearGradient(0, 1130, 0, 1240); shade.addColorStop(0, '#0009'); shade.addColorStop(1, '#0000'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = shade; x.fillRect(C - 120, 1130, 240, 110); x.globalCompositeOperation = 'source-over';
    // Branches, a ring at a time from the bottom up, and the ones at the back of each ring first.
    x.lineCap = 'round'; for (let k = 0; k < 30; k++) {
      const y = LOW - 60 - (LOW - TOP - 90) * Math.pow(k / 29, 0.94), R = wide(y + 60), n = Math.round(9 + R / 24), ring = Array.from({ length: n }, (_, i) => i / n * 6.283 + rand(-0.25, 0.25)).sort((a, b) => Math.sin(a) - Math.sin(b));
      for (const a of ring) {
        const far = Math.sin(a), long = R * rand(0.80, 1.08), dx = Math.cos(a) * long, dy = long * (0.17 + 0.20 * far) + rand(0, 14), at = t => [C + dx * t, y + dy * t + long * 0.12 * Math.sin(t * 3.14) - long * 0.05 * t * t], lit = 0.26 + 0.20 * far + 0.13 * Math.cos(a);
        x.strokeStyle = '#33261a'; x.lineWidth = 3; x.beginPath(); x.moveTo(...at(0)); for (let t = 0.2; t <= 1; t += 0.2) x.lineTo(...at(t)); x.stroke();
        for (let t = 0.10; t <= 1.001; t += 11 / long) for (const side of t > 0.96 ? [0] : [-1, 1]) {
          const [bx, by] = at(t), out = Math.atan2(dy, dx) + side * rand(0.55, 0.95), l = side ? Math.min(62, long * 0.42) * (1.05 - 0.62 * t) * rand(0.7, 1.1) : 24, ex = bx + Math.cos(out) * l, ey = by + Math.sin(out) * l * 0.7 + 3;
          for (let q = 0; q <= 1; q += 5 / l) for (const s of [-1, 1]) { const b = out + s * rand(0.4, 0.9), m = rand(7, 12), px = bx + (ex - bx) * q, py = by + (ey - by) * q; x.strokeStyle = green(lit - 0.24 + 0.34 * t + 0.16 * q + rand(-0.10, 0.14), worn && rand() < 0.05 ? 22 : 0); x.lineWidth = rand(1.1, 1.9); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * m, py + Math.sin(b) * m * 0.8 + 1); x.stroke(); }
        }
      }
    }
    for (let i = 0; i < 26; i++) { const a = rand(-2.2, -0.94), y = TOP + rand(0, 60); x.strokeStyle = green(rand(0.3, 0.6)); x.lineWidth = 1.6; x.beginPath(); x.moveTo(C, y); x.lineTo(C + Math.cos(a) * 26, y + Math.sin(a) * 24); x.stroke(); }
    for (let i = 0; i < (worn ? 130 : 50); i++) { const a = rand(60, 660), b = rand(1352, 1396), t = rand(0, 3.14); x.strokeStyle = pick(['#40592f', '#5a6a34', '#6d6236']); x.lineWidth = 1.8; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * 9, b + Math.sin(t) * 4); x.stroke(); } // dropped needles

    // A string of lights wound round it, and a few things hung on it.
    const wind = t => { const y = 206 + (LOW - 130) * Math.pow(t, 0.86), a = t * 40; return [C + Math.cos(a) * wide(y) * 0.90, y + Math.sin(a) * wide(y) * 0.13 + 24, Math.sin(a)]; }, on = [];
    x.strokeStyle = '#0c1a10'; x.lineWidth = 2.4; for (let t = 0; t < 0.93; t += 0.0016) { const [a, b, f] = wind(t), [c, d] = wind(t + 0.0016); if (f < -0.05) continue; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    for (let t = 0.004, i = 0; t < 0.93; t += 0.0125 - 0.0050 * t, i++) { const [a, b, f] = wind(t); if (f > -0.02) on.push([a + rand(-4, 4), b + rand(0, 7), BULBS[i % BULBS.length], !worn || rand() > 0.05]); }
    const hung = [], spots = []; for (let i = 0; i < 900 && spots.length < 17; i++) { const y = rand(250, LOW - 14), a = C + rand(-0.86, 0.86) * wide(y); if (spots.every(([p, q]) => Math.hypot(p - a, q - y) > 118)) spots.push([a, y]); }
    spots.forEach(([a, b], i) => {
      x.strokeStyle = '#d8d2c0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a, b - 34); x.lineTo(a, b - 16); x.stroke(); x.save(); x.shadowColor = '#000b'; x.shadowBlur = 12; x.shadowOffsetX = -5; x.shadowOffsetY = 6;
      if (i === 3 || i === 9) { x.translate(a, b + 14); x.rotate(rand(-0.25, 0.25)); x.fillStyle = '#f1e8d2'; x.beginPath(); x.roundRect(-17, -33, 34, 66, 6); x.fill(); x.shadowColor = '#0000'; x.fillStyle = '#26221e'; x.fillRect(-13, -1, 26, 2); for (const [p, q] of i === 3 ? [[-7, -24], [7, -10], [0, -17], [-7, 10], [7, 10], [-7, 24], [7, 24]] : [[0, -17], [-7, 9], [7, 25]]) disc(x, p, q, 3.3, '#26221e'); } // a domino
      else if (i === 6) { x.translate(a, b + 14); x.rotate(rand(-0.2, 0.2)); x.fillStyle = '#fbf7ec'; x.beginPath(); x.roundRect(-20, -29, 40, 58, 5); x.fill(); x.shadowColor = '#0000'; x.fillStyle = '#b3201d'; x.beginPath(); x.moveTo(0, 14); x.bezierCurveTo(-24, -4, -12, -20, 0, -7); x.bezierCurveTo(12, -20, 24, -4, 0, 14); x.fill(); } // and a card
      else { const r = rand(17, 22), [dark, mid, pale] = pick([['#4d0b0d', '#a81b1e', '#ea6a5c'], ['#4d0b0d', '#a81b1e', '#ea6a5c'], ['#4a4f57', '#a9b0b8', '#f4f7fa'], ['#0c2a4a', '#205a92', '#86b8e2']]), g = x.createRadialGradient(a + r * 0.35, b - r * 0.4, r * 0.1, a, b, r * 1.05); g.addColorStop(0, pale); g.addColorStop(0.4, mid); g.addColorStop(1, dark); x.fillStyle = '#b9b4a6'; x.fillRect(a - 5, b - r - 7, 10, 9); disc(x, a, b, r, g); x.shadowColor = '#0000'; x.globalAlpha = 0.75; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(a + r * 0.38, b - r * 0.42, r * 0.20, r * 0.13, 0.7, 0, 7); x.fill(); hung.push([a, b, r]); }
      x.restore();
    });
    { // a wooden star, cut out with a fretsaw
      const s = Array.from({ length: 10 }, (_, i) => { const a = -1.5708 + i * 0.6283, r = i % 2 ? 26 : 62; return [C + Math.cos(a) * r, 92 + Math.sin(a) * r]; }); s.forEach((p, i) => { const q = s[(i + 1) % 10]; x.fillStyle = i % 2 ? '#c99a54' : '#e3bd7b'; x.beginPath(); x.moveTo(C, 92); x.lineTo(...p); x.lineTo(...q); x.fill(); }); x.strokeStyle = '#8a622c70'; x.lineWidth = 1.4; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(C - 18 + rand(-6, 6), 60 + i * 8); x.lineTo(C + 18 + rand(-6, 6), 58 + i * 8); x.stroke(); } }
    const glow = (a, b, r, c, k) => { const g = x.createRadialGradient(a + W, b, 0, a + W, b, r); g.addColorStop(0, c + Math.round(k * 255).toString(16).padStart(2, '0')); g.addColorStop(0.35, c + Math.round(k * 90).toString(16).padStart(2, '0')); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(Math.max(W, a + W - r), b - r, r * 2, r * 2); };
    x.fillStyle = '#000'; x.fillRect(W, 0, W, H); x.globalCompositeOperation = 'lighter'; for (const [a, b, c, lit] of on) { x.save(); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#16241a'; x.fillRect(a - 3, b - 12, 6, 8); x.fillStyle = c; x.beginPath(); x.ellipse(a, b, 5.2, 8.5, 0, 0, 7); x.fill(); x.restore(); if (lit) { glow(a, b, 52, c, 0.42); glow(a, b, 13, '#fff1d0', 0.9); } }
    for (const [a, b, r] of hung) glow(a - r * 0.4, b + r * 0.35, r * 0.4, '#ffc878', 0.35); return x.canvas;
  }

  // ---- tinsel ---- Hung in loops, `loops` of them, along something w units wide, and tapering off at the ends. `sag` is how far it droops.
  function tinsel(w, loops, sag, colours, tail = 0) {
    const K = 170, M = 0.12, x = sheet(Math.ceil((w + 2 * M) * K), Math.ceil((sag + tail + 2 * M) * K)); x.scale(K, K); x.translate(M, M); seed = 31; const pts = [];
    for (let i = 0; i <= 400; i++) { const u = i / 400 * loops, t = u % 1 || (i === 400 ? 1 : 0); pts.push([i / 400 * w, sag * 4 * t * (1 - t) * 0.92]); } for (let i = 1; i <= 60 && tail; i++) { pts.unshift([0.02 * Math.sin(i * 0.1), tail * i / 60]); pts.push([w - 0.02 * Math.sin(i * 0.1), tail * i / 60]); }
    x.lineCap = 'round'; x.strokeStyle = colours[0]; x.lineWidth = 0.03; x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.stroke();
    pts.forEach(([a, b], i) => { for (let k = 0; k < 13; k++) { const q = rand(0, 6.283), l = rand(0.035, 0.088), c = rand() < 0.10 ? '#ffffff' : pick(colours); x.strokeStyle = c; x.lineWidth = rand(0.004, 0.010); x.beginPath(); x.moveTo(a + rand(-0.006, 0.006), b); x.quadraticCurveTo(a + Math.cos(q) * l * 0.6, b + Math.sin(q) * l * 0.6, a + Math.cos(q + 0.3) * l, b + Math.sin(q + 0.3) * l); x.stroke(); } });
    return { canvas: x.canvas, w: w + 2 * M, h: sag + tail + 2 * M, edge: M };
  }
  const RED = ['#7d1013', '#b51c20', '#d8343a', '#f07a72'], SILVER = ['#4f565e', '#7d858d', '#a8b0b7', '#ccd3d8'];

  // ---- fireworks ---- Somebody else's, a mile or two off behind the hills. Everything's measured on the village's own picture.
  const COLOURS = [[255, 96, 72], [120, 220, 130], [120, 170, 255], [255, 214, 120], [226, 130, 255], [255, 240, 214]];
  let rockets = [], sparks = [], flashes = [], next = 1.5, air = null;
  // Draws them on the glass. `out` is where the village is there, as { x, y, k }: its top left corner, and the size of one of its pixels. dt is the time since the last go.
  function fireworks(x, w, h, out, front, dt) {
    if ((next -= dt) < 0) { const n = Math.random() < 0.22 ? 3 : 1; for (let i = 0; i < n; i++) rockets.push({ x: any(150, 920), y: 345, to: any(70, 215), lean: any(-14, 14), wait: i * any(0.2, 0.6), c: COLOURS[Math.floor(any(0, 6))], kind: Math.random() }); next = any(0.6, 2.8); }
    for (const r of rockets) { if ((r.wait -= dt) > 0) continue; r.y -= (55 + (r.y - r.to) * 1.5) * dt; r.x += r.lean * dt; if (r.y <= r.to + 4) { r.done = true; burst(r); } }
    rockets = rockets.filter(r => !r.done); const slow = Math.exp(-dt * 1.7);
    for (const s of sparks) { s.vx *= slow; s.vy = s.vy * slow + 16 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.age += dt; s.trail.unshift([s.x, s.y]); if (s.trail.length > s.tail) s.trail.pop(); } sparks = sparks.filter(s => s.age < s.life); for (const f of flashes) f.age += dt; flashes = flashes.filter(f => f.age < 0.7);
    const a = air ??= sheet(1, 1), dpr = devicePixelRatio, W = Math.round(w * dpr), H = Math.round(h * dpr); if (a.canvas.width !== W || a.canvas.height !== H) { a.canvas.width = W; a.canvas.height = H; }
    a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, W, H); a.setTransform(out.k * dpr, 0, 0, out.k * dpr, out.x * dpr, out.y * dpr); a.globalCompositeOperation = 'lighter'; a.lineCap = 'round';
    for (const f of flashes) { const k = (1 - f.age / 0.7) ** 2, g = a.createRadialGradient(f.x, f.y, 0, f.x, f.y, 190); g.addColorStop(0, `rgba(${f.c}, ${0.42 * k})`); g.addColorStop(1, `rgba(${f.c}, 0)`); a.fillStyle = g; a.fillRect(f.x - 190, f.y - 190, 380, 380); }
    for (const r of rockets) if (r.wait <= 0) { a.strokeStyle = 'rgba(255, 206, 140, 0.55)'; a.lineWidth = 2.4; a.beginPath(); a.moveTo(r.x, r.y); a.lineTo(r.x - r.lean * 0.1, r.y + 15); a.stroke(); }
    for (const s of sparks) { const k = Math.min(1, (s.life - s.age) / (s.life * 0.55)) * (s.flick && Math.random() < 0.4 ? 0.3 : 1), end = s.trail.at(-1); a.strokeStyle = `rgba(${s.c}, ${0.60 * k})`; a.lineWidth = 2.4; a.beginPath(); a.moveTo(s.x, s.y); a.lineTo(...end); a.stroke(); a.fillStyle = `rgba(${s.age < 0.35 ? '255, 250, 235' : s.c}, ${0.95 * k})`; a.beginPath(); a.arc(s.x, s.y, 2.1, 0, 7); a.fill(); }
    a.globalCompositeOperation = 'destination-out'; a.drawImage(front, 0, 0); x.drawImage(a.canvas, 0, 0, w, h); // the hills, the church and the trees are in front
  }
  function burst(r) {
    const gold = r.kind < 0.25, ring = r.kind > 0.88, two = r.kind > 0.6 && !ring, n = ring ? 40 : 84, v = any(125, 200), other = COLOURS[Math.floor(any(0, 6))]; flashes.push({ x: r.x, y: r.y, c: gold ? COLOURS[3] : r.c, age: 0 });
    for (let i = 0; i < n; i++) { const a = ring ? i / n * 6.283 : any(0, 6.283), z = any(-1, 1), q = ring ? 1 : Math.sqrt(1 - z * z) * any(0.88, 1), inner = two && i % 3 === 0; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * q * v * (inner ? 0.5 : 1), vy: Math.sin(a) * q * v * (ring ? 0.45 : inner ? 0.5 : 1), age: 0, life: gold ? any(2.4, 3.4) : any(1.5, 2.4), c: gold ? COLOURS[3] : inner ? other : r.c, flick: gold || Math.random() < 0.2, tail: gold ? 18 : 10, trail: [[r.x, r.y]] }); }
  }

  // ---- the ghost ---- It drifts about the shed, looking for a game, and now and then it fades away and turns up somewhere else.
  let ghost = null, room = null, floating = false;
  function haunt(host) { // called whenever the day might have changed
    room = host; const on = Daylight.special() === 'halloween'; if (!on) { ghost?.remove(); ghost = null; return; }
    if (!ghost) { ghost = document.createElement('canvas'); ghost.id = 'ghost'; ghost.setAttribute('aria-hidden', 'true'); ghost.width = 420; ghost.height = 600; from = null; room.append(ghost); } if (!floating) { floating = true; requestAnimationFrame(drift); }
  }
  let last = 0, clock = any(0, 90), from = null;
  function drift(now) {
    if (!ghost) { floating = false; return; } requestAnimationFrame(drift); if (document.hidden || !ghost.offsetWidth && ghost.style.display !== 'none') { last = now; return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now; if (calm.matches && from) return; if (!calm.matches) clock += dt;
    const see = room.parentElement, w = see.clientWidth, h = see.clientHeight, size = Math.min(h * 0.40, w * 0.42), SPAN = 34, t = clock % SPAN, trip = Math.floor(clock / SPAN), n = k => { const v = Math.sin(trip * 91.7 + k * 47.3) * 43758.5; return v - Math.floor(v); };
    if (from !== trip) from = trip; const left = n(1) < 0.5, u = t / SPAN, go = left ? u : 1 - u, a = w * (0.04 + 0.12 * n(2) + 0.74 * go) + Math.sin(t * 0.5) * w * 0.03, b = h * (0.10 + 0.30 * n(3) + 0.10 * Math.sin(t * 0.37 + n(4) * 6)) + Math.sin(t * 1.3) * h * 0.012;
    const near = 0.9 + 0.22 * Math.sin(t * 0.21 + n(5) * 6), ease = calm.matches ? 1 : Math.min(1, t / 4, Math.max(0, (SPAN - 6 - t) / 4)); ghost.style.opacity = (0.90 * ease * (0.88 + 0.12 * Math.sin(t * 2.1))).toFixed(3);
    ghost.style.height = size + 'px'; ghost.style.transform = `translate(${a.toFixed(1)}px, ${(b + see.scrollTop).toFixed(1)}px) scale(${near.toFixed(3)}) rotate(${((left ? 1 : -1) * 0.07 + Math.sin(t * 0.8) * 0.05).toFixed(3)}rad)`; if (ease > 0) wisp(ghost.getContext('2d'), clock, left ? 1 : -1);
  }
  function wisp(x, t, way) {
    const C = 210; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 420, 600); x.filter = 'blur(3px)';
    const sway = (y, p) => Math.sin(y * 0.012 - t * 1.7 + p) * Math.max(0, y - 170) * 0.085 - way * Math.pow(Math.max(0, y - 150) / 420, 1.6) * 90, cloth = (l, r, end, a, p) => { // one strip of it, from the shoulders to a ragged end
      const g = x.createLinearGradient(0, 90, 0, end); g.addColorStop(0, `rgba(226, 236, 242, ${a})`); g.addColorStop(0.45, `rgba(204, 219, 230, ${a * 0.75})`); g.addColorStop(1, 'rgba(186, 205, 220, 0)'); x.fillStyle = g; x.beginPath();
      const side = (y, k) => { const q = Math.max(0, Math.min(1, (y - 96) / 120)), full = q * q * (3 - 2 * q), top = 40 * (k < 0 ? -1 : 1) * Math.min(1, Math.abs(k) / 60); return C + top + (k - top) * full + sway(y, p); }; x.moveTo(side(96, l), 96); for (let y = 96; y <= end; y += 14) x.lineTo(side(y, l * (1 + (y - 96) * 0.0004)), y); const m = (l + r) / 2; for (let y = end; y >= 96; y -= 14) x.lineTo(side(y, r + (m - r) * Math.pow((y - 96) / (end - 96), 5)), y); x.fill();
    };
    for (const [l, r, end, a, p] of [[-104, -30, 470, 0.50, 0.4], [-78, 10, 560, 0.58, 1.1], [-34, 44, 590, 0.60, 0], [-6, 84, 540, 0.58, -0.8], [34, 108, 460, 0.50, 0.7]]) cloth(l, r, end + Math.sin(t * 0.9 + p * 5) * 18, a, p);
    const nod = Math.sin(t * 0.7) * 5, hx = C + nod, hy = 104 + Math.sin(t * 1.1) * 3, g = x.createRadialGradient(hx + 14, hy - 22, 6, hx, hy + 6, 78); g.addColorStop(0, 'rgba(248, 252, 254, 0.95)'); g.addColorStop(0.6, 'rgba(214, 227, 236, 0.80)'); g.addColorStop(1, 'rgba(190, 208, 222, 0.12)'); x.fillStyle = g; x.beginPath(); x.ellipse(hx, hy, 52, 66, 0, 0, 7); x.fill(); // the head
    for (const s of [-1, 1]) { const lift = Math.sin(t * 0.9 + s) * 14, ax = C + s * 82, tip = [C + s * 138 + way * 12, 250 + lift]; const q = x.createLinearGradient(ax, 190, ...tip); q.addColorStop(0, 'rgba(214, 227, 236, 0.45)'); q.addColorStop(1, 'rgba(200, 216, 228, 0.05)'); x.fillStyle = q; x.beginPath(); x.moveTo(C + s * 46, 170); x.quadraticCurveTo(ax + s * 12, 176, tip[0], tip[1]); x.quadraticCurveTo(tip[0] - s * 6, tip[1] + 34, tip[0] - s * 18, tip[1] + 58 + lift); x.quadraticCurveTo(ax - s * 6, 280, C + s * 40, 262); x.fill(); } // sleeves, with nothing in them
    x.lineWidth = 5; for (const [k, p] of [[-58, 0.4], [-22, 1.0], [18, 0], [56, -0.6]]) { x.strokeStyle = 'rgba(80, 100, 122, 0.30)'; x.beginPath(); for (let y = 190; y < 500; y += 14) x.lineTo(C + k * (0.7 + (y - 190) * 0.0012) + sway(y, p), y); x.stroke(); }
    x.filter = 'blur(2px)'; x.fillStyle = 'rgba(16, 22, 30, 0.82)'; const blink = Math.abs(Math.sin(t * 0.31)) < 0.03 ? 0.15 : 1; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(hx + s * 19 + way * 5, hy - 2, 9.5, 14.5 * blink, s * 0.14, 0, 7); x.fill(); } x.beginPath(); x.ellipse(hx + way * 5, hy + 34, 8, 13 + 3 * Math.sin(t * 0.6), 0, 0, 7); x.fill(); x.filter = 'none';
  }

  // ---- a card for 14 February ---- Its front, and the shadow it stands in. In the window's units.
  const CARD = { w: 0.27, h: 0.37 };
  function card(which) {
    const W = 432, H = 592, x = sheet(W, H); if (which === 'shade') { x.filter = 'blur(26px)'; x.fillStyle = '#000a'; x.fillRect(50, 90, W - 100, H - 180); return x.canvas; }
    x.fillStyle = '#fbf3ea'; x.fillRect(0, 0, W, H);
    const heart = (a, b, s, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(a, b + s * 0.95); x.bezierCurveTo(a - s * 1.5, b - s * 0.05, a - s * 0.85, b - s * 1.1, a, b - s * 0.38); x.bezierCurveTo(a + s * 0.85, b - s * 1.1, a + s * 1.5, b - s * 0.05, a, b + s * 0.95); x.fill(); };
    x.strokeStyle = '#d8596a'; x.lineWidth = 6; x.strokeRect(20, 20, W - 40, H - 40); x.save(); x.shadowColor = '#5a0a1266'; x.shadowBlur = 16; x.shadowOffsetY = 7; heart(216, 214, 152, '#c81f33'); x.restore(); heart(176, 158, 26, '#ffffff38');
    x.textAlign = 'center'; x.font = '150px "Segoe UI Symbol", serif'; x.fillStyle = '#fff3e4'; x.fillText('♚♛', 216, 250); for (const [a, b, s] of [[62, 70, 14], [370, 70, 14], [62, 392, 12], [370, 392, 12]]) heart(a, b, s, '#e2808d');
    x.fillStyle = '#8f1a2a'; x.font = '600 52px "Segoe Script", "Segoe Print", cursive'; x.fillText('To my favourite', 216, 462, 372); x.fillText('opponent', 216, 526, 372); const g = x.createLinearGradient(0, 0, 60, 0); g.addColorStop(0, '#5a2a1a50'); g.addColorStop(1, '#5a2a1a00'); x.fillStyle = g; x.fillRect(0, 0, 60, H); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#c9bfb4'; x.fillRect(0, 0, W, H); return x.canvas; // it's in the brightest place in the room
  }

  return { tree, TREE, card, CARD, tinsel, RED, SILVER, fireworks, haunt };
})();
