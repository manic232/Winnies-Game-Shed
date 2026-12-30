// Things that only turn up on certain days: the tinsel in December (the tree's in fir.js), fireworks behind the hills on 5 November,
// and a visitor on 31 October. Daylight.special() says which it is. The tinsel's painted flat here, and
// shed.js hangs it in the room. The fireworks are drawn by weather.js, as they're seen through the same glass.
const Festive = (() => {
  const any = (a, b) => a + Math.random() * (b - a), calm = matchMedia('(prefers-reduced-motion: reduce)'), start = 1 + Math.floor(any(0, 1e6));
  let seed = 1; const rand = (a = 0, b = 1) => { seed = Math.imul(seed, 48271) % 2147483647; return a + (b - a) * Math.abs(seed) / 2147483647; }, pick = a => a[Math.floor(rand(0, a.length))];
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };

  // ---- tinsel ---- Hung in loops, `loops` of them, along something w units wide, and tapering off at the ends. `sag` is how far it droops.
  function tinsel(w, loops, sag, colours, tail = 0) {
    const K = 170, M = 0.12, x = sheet(Math.ceil((w + 2 * M) * K), Math.ceil((sag + tail + 2 * M) * K)); x.scale(K, K); x.translate(M, M); seed = 31; const pts = [];
    for (let i = 0; i <= 400; i++) { const u = i / 400 * loops, t = u % 1 || (i === 400 ? 1 : 0); pts.push([i / 400 * w, sag * 4 * t * (1 - t) * 0.92]); } for (let i = 1; i <= 60 && tail; i++) { pts.unshift([0.02 * Math.sin(i * 0.1), tail * i / 60]); pts.push([w - 0.02 * Math.sin(i * 0.1), tail * i / 60]); }
    x.lineCap = 'round'; x.strokeStyle = colours[0]; x.lineWidth = 0.03; x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.stroke();
    pts.forEach(([a, b], i) => { for (let k = 0; k < 13; k++) { const q = rand(0, 6.283), l = rand(0.035, 0.088), c = rand() < 0.10 ? '#ffffff' : pick(colours); x.strokeStyle = c; x.lineWidth = rand(0.004, 0.010); x.beginPath(); x.moveTo(a + rand(-0.006, 0.006), b); x.quadraticCurveTo(a + Math.cos(q) * l * 0.6, b + Math.sin(q) * l * 0.6, a + Math.cos(q + 0.3) * l, b + Math.sin(q + 0.3) * l); x.stroke(); } });
    return { canvas: x.canvas, w: w + 2 * M, h: sag + tail + 2 * M, edge: M };
  }
  const RED = ['#7d1013', '#b51c20', '#d8343a', '#f07a72'], SILVER = ['#4f565e', '#7d858d', '#a8b0b7', '#ccd3d8'];

  // ---- needles ---- What the Christmas tree's dropped, seen from above: most of it under the ends of the boughs. It's measured in metres from the trunk.
  const FELL = { x: 0.47, back: 0.33, front: 0.47 };
  function needles(worn) {
    const K = 1500, x = sheet(Math.ceil(2 * FELL.x * K), Math.ceil((FELL.back + FELL.front) * K)); x.scale(K, K); x.translate(FELL.x, FELL.back); x.lineCap = 'round'; seed = start;
    const one = (a, b, turn, l) => {
      const bend = rand(-0.16, 0.16) * l, c = Math.cos(turn), s = Math.sin(turn), path = d => { x.beginPath(); x.moveTo(a + d, b + d); x.quadraticCurveTo(a + c * l / 2 - s * bend + d, b + s * l / 2 + c * bend + d, a + c * l + d, b + s * l + d); x.stroke(); };
      x.globalAlpha = 0.5; x.strokeStyle = '#0d0905'; x.lineWidth = 0.0034; path(0.0014); x.globalAlpha = 1; x.strokeStyle = pick(['#6f9446', '#87a24c', '#9ca850', '#b9a558', '#c4985a']); x.lineWidth = rand(0.0025, 0.0033); path(0);
    };
    const spot = () => { for (;;) { const a = rand(0, 6.283), r = 0.09 + 0.36 * Math.pow((rand() + rand()) / 2, 0.85), p = [Math.cos(a) * r, Math.sin(a) * r]; if (p[1] > 0.03 - FELL.back) return p; } };
    for (let i = 0; i < (worn ? 560 : 220); i++) one(...spot(), rand(0, 6.283), rand(0.014, 0.023));
    for (let i = 0; i < (worn ? 9 : 4); i++) { const [a, b] = spot(), t = rand(0, 6.283); for (let k = 0; k < 9; k++) one(a + Math.cos(t) * k * 0.0024, b + Math.sin(t) * k * 0.0024, t + (k % 2 ? 1 : -1) * rand(0.4, 0.9), rand(0.013, 0.018)); } // a few came off still in a tuft
    return x.canvas;
  }

  // ---- fireworks ---- Somebody else's, a mile or two off behind the hills. Everything's measured on the village's own picture.
  const COLOURS = [[255, 96, 72], [120, 220, 130], [120, 170, 255], [255, 214, 120], [226, 130, 255], [255, 240, 214]];
  let rockets = [], sparks = [], flashes = [], next = 1.5, air = null;
  // Draws them on the glass. `out` is where the village is there, as { x, y, k }: its top left corner, and the size of one of its pixels. dt is the time since the last go.
  function fireworks(x, w, h, out, front, dt, many = 1) { // many: how many more of them than usual
    if ((next -= dt) < 0) { const n = Math.random() < 0.22 ? 3 : 1; for (let i = 0; i < n; i++) rockets.push({ x: any(150, 920), y: 345, to: any(70, 215), lean: any(-14, 14), wait: i * any(0.2, 0.6), c: COLOURS[Math.floor(any(0, 6))], kind: Math.random() }); next = any(0.6, 2.8) / many; }
    for (const r of rockets) { if ((r.wait -= dt) > 0) continue; r.y -= (55 + (r.y - r.to) * 1.5) * dt; r.x += r.lean * dt; if (r.y <= r.to + 4) { r.done = true; burst(r); } }
    rockets = rockets.filter(r => !r.done); const slow = Math.exp(-dt * 1.7);
    for (const s of sparks) { s.vx *= slow; s.vy = s.vy * slow + 16 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.age += dt; s.trail.unshift([s.x, s.y]); if (s.trail.length > s.tail) s.trail.pop(); } sparks = sparks.filter(s => s.age < s.life); for (const f of flashes) f.age += dt; flashes = flashes.filter(f => f.age < 0.7);
    const a = air ??= sheet(1, 1), dpr = devicePixelRatio, W = Math.round(w * dpr), H = Math.round(h * dpr); if (a.canvas.width !== W || a.canvas.height !== H) { a.canvas.width = W; a.canvas.height = H; }
    a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, W, H); a.setTransform(...(out.tilt || [1, 0, 0, 1]).map(v => v * out.k * dpr), out.x * dpr, out.y * dpr); a.globalCompositeOperation = 'lighter'; a.lineCap = 'round';
    for (const f of flashes) { const k = (1 - f.age / 0.7) ** 2, g = a.createRadialGradient(f.x, f.y, 0, f.x, f.y, 190); g.addColorStop(0, `rgba(${f.c}, ${0.42 * k})`); g.addColorStop(1, `rgba(${f.c}, 0)`); a.fillStyle = g; a.fillRect(f.x - 190, f.y - 190, 380, 380); }
    for (const r of rockets) if (r.wait <= 0) { a.strokeStyle = 'rgba(255, 206, 140, 0.55)'; a.lineWidth = 2.4; a.beginPath(); a.moveTo(r.x, r.y); a.lineTo(r.x - r.lean * 0.1, r.y + 15); a.stroke(); }
    for (const s of sparks) { const k = Math.min(1, (s.life - s.age) / (s.life * 0.55)) * (s.flick && Math.random() < 0.4 ? 0.3 : 1), end = s.trail.at(-1); a.strokeStyle = `rgba(${s.c}, ${0.60 * k})`; a.lineWidth = 2.4; a.beginPath(); a.moveTo(s.x, s.y); a.lineTo(...end); a.stroke(); a.fillStyle = `rgba(${s.age < 0.35 ? '255, 250, 235' : s.c}, ${0.95 * k})`; a.beginPath(); a.arc(s.x, s.y, 2.1, 0, 7); a.fill(); }
    a.globalCompositeOperation = 'destination-out'; for (const s of front) { const at = foot => out.slide ? out.slide(foot) : [0, 0], [p, q] = at(s.foot ?? s.t), [u, v] = s.foot === null ? at(s.t + s.h) : [p, q]; a.save(); a.transform(1, 0, (u - p) / s.h, 1 + (v - q) / s.h, s.l + p, s.t + q); a.drawImage(s.c, 0, 0, s.w, s.h); a.restore(); } x.drawImage(a.canvas, 0, 0, w, h); // the hills, the church and the trees are in front
  }
  function burst(r) {
    const gold = r.kind < 0.25, ring = r.kind > 0.88, two = r.kind > 0.6 && !ring, n = ring ? 40 : 84, v = any(125, 200), other = COLOURS[Math.floor(any(0, 6))]; flashes.push({ x: r.x, y: r.y, c: gold ? COLOURS[3] : r.c, age: 0 });
    for (let i = 0; i < n; i++) { const a = ring ? i / n * 6.283 : any(0, 6.283), z = any(-1, 1), q = ring ? 1 : Math.sqrt(1 - z * z) * any(0.88, 1), inner = two && i % 3 === 0; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * q * v * (inner ? 0.5 : 1), vy: Math.sin(a) * q * v * (ring ? 0.45 : inner ? 0.5 : 1), age: 0, life: gold ? any(2.4, 3.4) : any(1.5, 2.4), c: gold ? COLOURS[3] : inner ? other : r.c, flick: gold || Math.random() < 0.2, tail: gold ? 18 : 10, trail: [[r.x, r.y]] }); }
  }

  // ---- the ghost ---- It drifts about the shed, looking for a game, and now and then it fades away and turns up somewhere else.
  let ghost = null, room = null, floating = false;
  function haunt(host, dark) { // called whenever the day or the light might have changed. It only comes out after dark
    room = host; const on = dark && Daylight.special() === 'halloween'; if (!on) { ghost?.remove(); ghost = null; return; }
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

  return { card, CARD, needles, FELL, tinsel, RED, SILVER, fireworks, haunt };
})();
