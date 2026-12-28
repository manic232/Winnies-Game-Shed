// What moves in the village outside the shed window: smoke from the chimneys in the colder half of the year, leaves blowing
// about in autumn, a flag when there's one flying, now and then a bird or two while it's light, once in a long while a cat, and about once a month something else altogether. weather.js draws it on the glass, with the rain
// and the snow in front. Places are in village.js's picture, and the wind's always from the right.
const Life = (() => {
  const any = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], part = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, MINUTE = 60000;
  let wake = () => {}, indoors = () => false, dark = 0, slide = null; // slide: how far something's moved, from where it stands, when you're looking out of the window
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), NIGHT = [15, 20, 36], tone = (h, k = 0.80) => `rgb(${rgb(h).map((v, i) => Math.round(v + (NIGHT[i] - v) * k * dark)).join()})`; // a colour, as it looks at this time of day
  const cold = () => ['autumn', 'winter'].includes(Village.season()), flying = () => Daylight.special() === 'george';

  // ---- smoke ---- Puffs that grow, thin out and lean over with the wind. Where each one is only depends on the time, so there's nothing to keep.
  const puffs = {}; function puff(c) { // a soft round dot of a colour
    if (puffs[c]) return puffs[c]; const n = document.createElement('canvas'), x = n.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); n.width = n.height = 64; for (const [at, a] of [[0, 0.95], [0.45, 0.60], [0.75, 0.20], [1, 0]]) g.addColorStop(at, `rgba(${c}, ${a})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return puffs[c] = n;
  }
  function smoke(x, t) {
    const LAST = 11, MANY = 22;
    Village.stacks.forEach(([cx, top, size, foot], c) => { x.save(); x.translate(...slide(foot));
      const thick = 0.75 + 0.35 * Math.sin(t * 0.11 + c * 2.1); // some fires burn better than others, and none of them evenly
      for (let i = 0; i < MANY; i++) {
        const go = t / LAST + i / MANY + c * 0.37, n = Math.floor(go), u = go - n, k = i + n * MANY + c * 1000, lean = 30 + 14 * Math.sin(t * 0.13 + c), a = cx - lean * Math.pow(u, 1.5) * (0.85 + 0.3 * part(k, 1)) + Math.sin(u * 7 + t * 0.5 + c) * 3.5 * u + (part(k, 2) - 0.5) * 7 * u, b = top + 5 - 90 * Math.pow(u, 0.80) * (0.9 + 0.2 * part(k, 3)), r = (2.4 + 15 * Math.pow(u, 0.85)) * size * (0.8 + 0.4 * part(k, 4));
        const solid = 0.74 * thick * Math.min(1, 0.35 + u * 14) * Math.pow(1 - u, 1.15); if (solid < 0.01) continue;
        for (const [c_, a_] of [['150, 154, 160', 1 - dark], ['66, 72, 88', dark]]) if (a_ > 0.02) { x.globalAlpha = solid * a_; x.drawImage(puff(c_), a - r, b - r, r * 2, r * 2); }
      } x.restore();
    }); x.globalAlpha = 1;
  }

  // ---- the flag ---- Flying from the church tower, in a breeze that comes and goes.
  function flag(x, t) {
    const [px, py, k, foot] = Village.pole, L = 52 * k, T = 31 * k, N = 22, blow = 0.72 + 0.28 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1), pts = [];
    for (let i = 0, a = 0; i <= N; i++) { const u = i / N, w = u * 6.6 - t * 5.2, lift = (Math.sin(w) * 3.0 + Math.sin(w * 0.47 + 1.3) * 1.8) * k * Math.pow(u, 0.8) + (1 - blow) * 20 * k * u * u; pts.push([px - a, py + lift, Math.cos(w)]); a += L / N * (0.90 + 0.10 * blow - 0.08 * Math.abs(Math.cos(w)) * u); }
    const strip = (i, p, q, c) => { const [a, b] = pts[i], [d, e] = pts[i + 1]; x.fillStyle = c; x.beginPath(); x.moveTo(a + 0.25, b + T * p); x.lineTo(d - 0.25, e + T * p); x.lineTo(d - 0.25, e + T * q); x.lineTo(a + 0.25, b + T * q); x.fill(); };
    x.save(); x.translate(...slide(foot)); for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, s = pts[i][2]; strip(i, 0, 1, tone('#f4f2ec')); strip(i, 0.41, 0.59, tone('#c81a28')); if (Math.abs(u - 0.5) < 0.06) strip(i, 0, 1, tone('#c81a28')); strip(i, 0, 1, s > 0 ? `rgba(20, 26, 44, ${0.20 * s * Math.min(1, u * 3)})` : `rgba(255, 255, 255, ${-0.10 * s})`); } x.restore();
  }

  // ---- leaves ---- Off the trees, across the green, and along the ground for a bit when there's a gust.
  const OAK = Village.OAK, TREES = [[OAK, 465, 84], [OAK, 465, 84], [OAK, 465, 84], [612, 402, 34], [330, 420, 28], [1075, 390, 50]], LEAF = ['#9a3d14', '#cf6f1c', '#ecab36', '#b9541a', '#d98f2a']; let leaves = [];
  const land = l => 430 + 150 * l.s; // how far down the picture the ground is, for one that size
  function fresh(l = {}) { const tree = pick(TREES), near = tree[2] > 60, s = near ? any(0.85, 1.45) : any(0.45, 0.8); return Object.assign(l, { x: tree[0] + any(-1, 1) * tree[2], y: tree[1] + any(-0.6, 0.8) * tree[2], s, c: pick(LEAF), turn: any(0, 6.3), spin: any(-4, 4), flip: any(0, 6.3), sway: any(0, 6.3), wait: any(0, 5), down: 0, left: any(2, 9) }); }
  function blowing(x, t, dt) {
    while (leaves.length < Village.falling()) { const l = fresh(); if (dt) { l.x -= any(0, 700); l.y = any(l.y, land(l)); } leaves.push(l); }
    const gust = 0.30 + 0.70 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.31 + 1.7 * Math.sin(t * 0.13)), 2);
    for (const l of leaves) {
      if ((l.wait -= dt) > 0) continue; const g = land(l), wind = gust * (0.8 + 0.4 * Math.sin(l.sway + t * 0.9));
      if (l.y < g) { l.x -= (18 + 105 * wind) * l.s * dt; l.y += (20 - 13 * wind + 11 * Math.sin(t * 2.3 + l.sway)) * l.s * dt; l.turn += l.spin * dt; l.flip += (2 + 5 * wind) * dt; }
      else { l.left -= dt; const hop = Math.max(0, gust - 0.55); l.x -= 170 * hop * l.s * dt; l.turn -= hop * 9 * dt; l.flip += hop * 12 * dt; if (hop > 0.2 && Math.random() < dt * 0.8) l.y = g - any(3, 14) * l.s; else l.y = g; }
      if (l.x < -20 || l.left < 0) { fresh(l); continue; }
      const long = 4.0 * l.s; x.globalAlpha = Math.min(1, l.left * 1.5); x.fillStyle = tone(l.c); x.save(); x.translate(...slide(g)); x.translate(l.x, l.y); x.rotate(l.turn); x.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(l.flip))); x.beginPath(); x.moveTo(-long, 0); x.quadraticCurveTo(0, -long * 0.85, long, 0); x.quadraticCurveTo(0, long * 0.85, -long, 0); x.fill(); x.restore();
    } x.globalAlpha = 1;
  }

  // ---- birds ---- One or two at a time, crossing the sky with quick, steady beats of the wings and now and then a glide. They wander a bit on the way, and sometimes change their minds and turn round.
  // Each is a little solid bird, so it looks right from any side: x is along it, y is up and z is out along a wing. It's ten long, from its tail to its beak.
  let birds = [], nextBird = null; const LOW = 214, HIGH = 262, BODY = [[-3.0, 0.45], [-1.2, 1.0], [0.6, 1.15], [2.2, 0.95], [3.4, 0.75], [3.9, 0.55]]; // LOW to HIGH: how far down the picture they fly, which is over the hills, where you can see them both from the shed and up at the window; BODY: how far along it, and how thick it is there
  function flock(anyway) {
    clearTimeout(nextBird); nextBird = setTimeout(flock, any(0.7, 3.2) * MINUTE); if (birds.length || indoors() && anyway !== true) return; // not after dark, or in the rain
    const way = Math.random() < 0.5 ? 1 : -1, y = any(LOW, HIGH), size = any(1.1, 1.75), many = Math.random() < 0.55 ? 1 : 2, a = (way > 0 ? 0 : Math.PI) + any(-0.12, 0.12), pace = any(46, 58);
    birds = Array.from({ length: many }, (_, i) => ({ x: way > 0 ? -30 - i * any(26, 44) : 1230 + i * any(26, 44), y: y + i * any(-14, 14), size: size * (i ? any(0.92, 1.04) : 1), a, to: a, turn: 0, pace, beat: any(0, 6), quick: any(17.5, 20), glide: 0, ease: 0, change: any(4, 11), age: 0 })); wake();
  }
  function bird(x, b) {
    const c = Math.cos(b.a), s = Math.sin(b.a), lean = b.turn * 0.75, [cl, sl] = [Math.cos(lean), Math.sin(lean)], at = (X, Y, Z) => { const u = Y * cl - Z * sl, v = Y * sl + Z * cl; return [X * c - v * s, 0.22 * (X * s + v * c) - u]; }; // where a place on it comes in the picture: it leans into a turn, and we're looking up at it a little
    const e = b.ease, mix = (p, q) => p + (q - p) * e, up = mix(0.10 + 0.95 * Math.sin(b.beat), 0.17), tip = mix(0.08 + 1.05 * Math.sin(b.beat - 0.7), 0.05), fold = Math.max(0, Math.cos(b.beat)) * (1 - e), ink = tone('#2b2f37'), far = tone('#454a54'); // the ends of the wings follow on behind, and they're drawn in a little on the way up
    const wing = (side, col) => { const y1 = 2.5 * Math.sin(up), z1 = 2.5 * Math.cos(up), l = 4.3 - 0.6 * fold, y2 = y1 + l * Math.sin(tip), z2 = z1 + l * Math.cos(tip), pt = (X, Y, Z) => at(X, Y + 0.25, side * (Z + 0.45)); x.fillStyle = col; x.beginPath(); x.moveTo(...pt(2.4, 0, 0)); x.quadraticCurveTo(...pt(2.5 - 0.4 * fold, y1, z1), ...pt(mix(-2.5 - 0.9 * fold, -1.3), y2, z2)); x.quadraticCurveTo(...pt(-1.7, y1, z1), ...pt(-2.0, 0, 0)); x.fill(); };
    const near = c > 0 ? -1 : 1; x.save(); x.translate(b.x, b.y); x.scale(b.size, b.size); x.globalAlpha = 0.92; wing(-near, far);
    x.strokeStyle = x.fillStyle = ink; for (let i = 1; i < BODY.length; i++) { const [p, r] = BODY[i - 1], [q, k] = BODY[i]; x.lineWidth = r + k; x.beginPath(); x.moveTo(...at(p, 0, 0)); x.lineTo(...at(q, i > 3 ? 0.25 : 0, 0)); x.stroke(); }
    x.beginPath(); x.moveTo(...at(3.9, 0.65, 0)); x.lineTo(...at(5.0, 0.15, 0)); x.lineTo(...at(3.9, -0.2, 0)); x.fill(); x.lineWidth = 0.5; x.beginPath(); x.moveTo(...at(-2.4, 0.1, 0.4)); x.lineTo(...at(-5.0, 0, 1.1)); x.lineTo(...at(-5.0, 0, -1.1)); x.lineTo(...at(-2.4, 0.1, -0.4)); x.closePath(); x.fill(); x.stroke(); // its beak, and its tail
    wing(near, ink); x.restore();
  }
  function flying_(x, t, dt) {
    const lead = birds[0]; lead.change -= dt; lead.age += dt; if (lead.change < 0) { lead.change = any(3.5, 10); const n = Math.round(lead.a / Math.PI), back = lead.age < 45 && lead.x > 120 && lead.x < 1080 && Math.random() < 0.3, down = lead.y < (LOW + HIGH) / 2; lead.to = (n + (back ? n % 2 === 0 === down ? 1 : -1 : 0)) * Math.PI + any(-0.30, 0.30); } // after a while it's time to be off. They turn towards the middle of the sky
    if (Math.abs(lead.to - lead.a) < 0.7 && (lead.y < LOW && Math.sin(lead.to) < 0 || lead.y > HIGH && Math.sin(lead.to) > 0)) lead.to = 2 * Math.PI * Math.round(lead.to / Math.PI) - lead.to;
    x.save(); x.translate(...slide(430)); x.lineCap = x.lineJoin = 'round';
    birds.forEach((b, i) => {
      if (i) b.to = lead.a; const off = b.to - b.a; b.turn += (Math.max(-0.8, Math.min(0.8, off * 1.1)) - b.turn) * Math.min(1, dt * 2.5); b.a += b.turn * dt; if (dark > 0.4) b.pace += 20 * dt; // it's getting dark, so they hurry home
      b.x += Math.cos(b.a) * b.pace * b.size * dt; b.y += Math.sin(b.a) * b.pace * 0.25 * b.size * dt; // it goes where it's pointing, and nowhere else: not from side to side, or up and down with every beat
      if (b.glide > 0) b.glide -= dt; else if (Math.random() < dt * 0.13) b.glide = any(0.8, 2.0); b.ease += ((b.glide > 0 ? 1 : 0) - b.ease) * Math.min(1, dt * 5); b.beat += dt * b.quick * (1 - 0.97 * b.ease); bird(x, b);
    }); x.restore(); x.globalAlpha = 1; birds = birds.filter(b => b.x > -90 && b.x < 1290);
  }

  // ---- the cat ---- It strolls across the green, or along the top of the garden wall, and sits down now and then to look at something.
  const COATS = [['#c2722c', '#8f4a18', '#f1e4d2'], ['#746b60', '#433d37', '#d9d3c8'], ['#2a282c', '#1a191c', '#2a282c'], ['#e9e3d8', '#c9b9a0', '#ffffff']], GREEN = [[-30, 622], [240, 606], [460, 602], [640, 586], [745, 588], [OAK, 620], [985, 624], [1230, 636]]; // coat, stripes, and chest
  let cat = null, due = null;
  function send(wall = Math.random() < 0.25) { // off it goes: along the garden wall, or more often across the green
    clearTimeout(due); due = setTimeout(send, any(9, 28) * MINUTE); if (cat) return; const way = Math.random() < 0.5 ? 1 : -1, from = wall ? 262 : -30, to = wall ? Village.season() === 'winter' ? 730 : 880 : 1230; // the robin's at the other end in the winter
    cat = { wall, way, from, to, x: way > 0 ? from : to, step: 0, sit: 0, up: 0, sat: 0, next: any(90, 260), coat: Daylight.special() === 'halloween' ? COATS[2] : pick(COATS), look: 0 }; wake();
  }
  const onGreen = a => { let i = 0; while (i < GREEN.length - 2 && a > GREEN[i + 1][0]) i++; const [p, q] = [GREEN[i], GREEN[i + 1]], u = Math.max(0, Math.min(1, (a - p[0]) / (q[0] - p[0]))); return p[1] + (q[1] - p[1]) * u * u * (3 - 2 * u); };
  function stroll(x, t, dt, wet) {
    const c = cat, foot = c.wall ? Village.wall(c.x) - 7 : onGreen(c.x), s = c.wall ? 1.75 : 1.45 * (foot - 430) / 180, hurry = wet && !c.wall ? 2.6 : wet ? 1.8 : 1; // it hates getting wet
    if (c.sit > 0 && !wet) { c.sit -= dt; c.sat = Math.min(1, c.sat + dt * 2.2); if (Math.random() < dt * 0.7) c.look = Math.random() < 0.4 ? 1 : 0; } else { c.sat = Math.max(0, c.sat - dt * 2.5); if (!c.sat) { const by = 17 * s * hurry * dt; c.x += by * c.way; c.step += by / s * 0.62; if ((c.next -= by) < 0 && !wet) { c.sit = any(3, 9); c.next = any(140, 420); } } }
    const in_ = Math.min(c.x - c.from, c.to - c.x), up = c.wall ? Math.max(0, 1 - in_ / 16) : 0; if (c.way > 0 ? c.x >= c.to : c.x <= c.from) { cat = null; return; }
    x.save(); x.translate(...slide(c.wall ? Village.WALL : foot)); if (c.wall && up > 0) { x.beginPath(); x.rect(c.x - 60, foot - 90, 120, 90); x.clip(); } // it jumps up from the other side, and down again
    x.translate(c.x, foot + up * 34); x.scale(s * c.way, s); const [coat, dim, chest] = c.coat.map(v => tone(v)), e = c.sat * c.sat * (3 - 2 * c.sat), tail = Math.sin(t * (c.sat ? 1.1 : 2.1)); x.lineCap = x.lineJoin = 'round';
    x.globalAlpha = 0.22; x.fillStyle = '#0b0f08'; x.beginPath(); x.ellipse(-1, 0.2, 8 - 2 * e, 1.1, 0, 0, 7); x.fill(); x.globalAlpha = 1;
    x.strokeStyle = coat; x.lineWidth = 1.5; x.beginPath(); // the tail: up when it's walking, round it when it's sitting
    x.moveTo(-6 + 1.5 * e, -6.5 + 5 * e); x.bezierCurveTo(-9 + e, -7 + 6 * e, -10 - e, -10 + 9 * e, -9.5 - 2 * e + tail * (0.8 + e), -14 + 13.2 * e); x.stroke();
    if (e < 1) { x.lineWidth = 1.7; [[-5, 0, dim], [4.4, 2.6, dim], [-4.2, 3.14, coat], [5, 5.7, coat]].forEach(([a, p, col]) => { const w = Math.sin(c.step + p), lift = Math.max(0, Math.cos(c.step + p)) * 0.9; x.globalAlpha = 1 - e; x.strokeStyle = col; x.beginPath(); x.moveTo(a, -4.5); x.quadraticCurveTo(a + w * 0.6, -2.4, a + w * 1.9, -0.6 - lift); x.stroke(); }); x.globalAlpha = 1; }
    x.save(); x.translate(-1.1 * e, -6.2 + 0.7 * e); x.rotate(-0.03 - 0.92 * e); x.fillStyle = coat; x.beginPath(); x.ellipse(0, 0, 7 - 1.7 * e, 2.7 + 0.5 * e, 0, 0, 7); x.fill(); // the body, which tips up when it sits
    x.strokeStyle = dim; x.lineWidth = 0.7; x.globalAlpha = 0.65; for (let i = -2; i < 3; i++) { const a = i * (2 - 0.5 * e), top = -2.3 * Math.sqrt(1 - a * a / 49); x.beginPath(); x.moveTo(a, top); x.quadraticCurveTo(a + 0.5, top * 0.4, a + 0.1, 0.4); x.stroke(); } x.globalAlpha = 1; x.restore();
    if (e > 0) { x.globalAlpha = e; x.fillStyle = coat; x.beginPath(); x.ellipse(-3.4, -2.6, 3.6, 2.7, 0, 0, 7); x.fill(); x.strokeStyle = coat; x.lineWidth = 1.7; x.beginPath(); x.moveTo(1.2, -6); x.lineTo(1.9, -0.6); x.stroke(); x.fillStyle = chest; x.beginPath(); x.ellipse(1.6, -7, 1.1, 2.4, 0, 0, 7); x.fill(); x.globalAlpha = 1; } // haunches, front legs and chest
    const hx = 8.2 - 6.2 * e, hy = -9.4 - 3.4 * e + Math.sin(c.step * 2) * 0.25 * (1 - e), away = c.look && e > 0.9 ? -1 : 1; x.fillStyle = coat; x.beginPath(); x.ellipse((hx + 6 - 5 * e) / 2, (hy - 7) / 2, 2.6, 2, 0.6, 0, 7); x.fill();
    x.translate(hx, hy); x.scale(away, 1); x.beginPath(); x.arc(0, 0, 2.6, 0, 7); x.fill(); x.beginPath(); for (const a of [-1.3, 1.3]) { x.moveTo(a - 1.1, -1.7); x.lineTo(a - 0.1 + a * 0.2, -4.6); x.lineTo(a + 1.1, -1.6); } x.fill(); x.fillStyle = chest; x.beginPath(); x.ellipse(1.7, 0.9, 1.3, 1, 0, 0, 7); x.fill(); x.fillStyle = dark > 0.5 ? '#c9d36a' : '#1c1a12'; x.beginPath(); x.arc(1.3, -0.5, 0.42, 0, 7); x.fill();
    x.restore();
  }

  // ---- something in the sky ---- About once a month, for anybody who happens to be looking. It slows down over the village, hangs there for a while, and then it's gone.
  // When the next one's due is kept from one time to the next, and it isn't put off until this one's been and gone.
  const UFO = 'shed.ufo', DAY = 24 * 60 * MINUTE; let ufo = null;
  const later = (from, to) => { try { localStorage.setItem(UFO, String(Math.round(Date.now() + any(from, to) * DAY))); } catch { /* it can't be saved, so there won't be one */ } };
  function lookOut() { setTimeout(lookOut, any(2, 9) * MINUTE); let at = 0; try { at = +localStorage.getItem(UFO); } catch { return; } if (!at || at > Date.now() + 60 * DAY) return later(4, 40); if (Date.now() > at) visit(true); }
  function visit(real) { if (ufo) return; const way = Math.random() < 0.5 ? 1 : -1; ufo = { real: real === true, way, age: 0, from: way > 0 ? -70 : 1270, at: any(330, 640), then: any(330, 640), y: any(219, 229), size: any(1.05, 1.25), stay: any(5, 8) }; wake(); }
  function saucer(x, t, dt) {
    const u = ufo, ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, IN = 6.5, OVER = IN + u.stay, ON = OVER + 3.2, OFF = ON + 2.2, was = u.x; u.age += dt; const a = u.age, gone = Math.max(0, a - OFF);
    if (gone > 1.6) { if (u.real) later(20, 42); ufo = null; return; }
    u.x = u.from + (u.at - u.from) * (1 - Math.pow(1 - Math.min(1, a / IN), 2.4)) + (u.then - u.at) * ease((a - OVER) / 3.2) + u.way * 900 * gone * gone * gone; const y = u.y + Math.sin(a * 1.7) * 2 + Math.sin(a * 0.6 + 1) * 3 - 150 * gone * gone, vx = was === undefined || !dt ? 0 : (u.x - was) / dt, lean = Math.max(-0.30, Math.min(0.30, vx * 0.0011)) + Math.sin(a * 1.1) * 0.035;
    x.save(); x.translate(...slide(430)); x.translate(u.x, y); x.rotate(lean); x.scale(u.size, u.size); x.lineCap = x.lineJoin = 'round'; const lamp = (p, q, r, c, k) => { if (k < 0.02) return; x.globalCompositeOperation = 'lighter'; x.globalAlpha = k; x.drawImage(puff(c), p - r, q - r, r * 2, r * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
    if (dark > 0.05) { lamp(0, 5, 52, '60, 110, 255', 0.20 * dark * (0.8 + 0.2 * Math.sin(t * 6))); x.save(); x.scale(1, 0.62); lamp(0, 28, 26, '150, 190, 255', 0.42 * dark); x.restore(); } // a glow round it, and one underneath
    const steel = (c, y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), tone(v, 0.62))); return g; };
    x.fillStyle = steel(['#4b4d50', '#303236'], 6, 11.5); x.beginPath(); x.moveTo(-15, 5); x.lineTo(-13.4, 8.4); x.lineTo(-11.4, 11); x.quadraticCurveTo(0, 12.2, 11.4, 11); x.lineTo(13.4, 8.4); x.lineTo(15, 5); x.fill(); x.strokeStyle = tone('#85888c', 0.62); x.lineWidth = 0.35; for (const [w, h] of [[14, 7.2], [13, 8.9], [11.9, 10.4]]) { x.beginPath(); x.moveTo(-w, h - 0.7); x.quadraticCurveTo(0, h + 0.7, w, h - 0.7); x.stroke(); } // the steps underneath
    x.fillStyle = steel(['#85888c', '#6b6e72', '#54575b', '#3c3e42'], -8, 7.5); x.beginPath(); x.moveTo(-41, 0.3); x.quadraticCurveTo(-24, -4.4, -13, -6.2); x.lineTo(13, -6.2); x.quadraticCurveTo(24, -4.4, 41, 0.3); x.quadraticCurveTo(24, 5.6, 14, 6.6); x.quadraticCurveTo(0, 7.8, -14, 6.6); x.quadraticCurveTo(-24, 5.6, -41, 0.3); x.fill(); // the hull
    x.fillStyle = steel(['#94979b', '#6e7175', '#56595d'], -12.6, -5); x.beginPath(); x.moveTo(-14, -5.6); x.bezierCurveTo(-13, -11, -8, -12.8, 0, -12.8); x.bezierCurveTo(8, -12.8, 13, -11, 14, -5.6); x.quadraticCurveTo(0, -4.2, -14, -5.6); x.fill(); x.strokeStyle = 'rgba(255, 255, 255, 0.20)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(-11, -9.6); x.quadraticCurveTo(-6, -12.2, 2, -12.2); x.stroke(); // and the dome
    x.strokeStyle = tone('#1d1f23', 0.5); x.lineWidth = 1.5; x.beginPath(); x.moveTo(-39.5, 0.3); x.quadraticCurveTo(0, 2.6, 39.5, 0.3); x.stroke();
    for (let i = 0; i < 19; i++) { const v = (i / 18 - 0.5) * 2.86, p = Math.sin(v) * 39.6, q = 0.3 + 1.15 * Math.cos(v), flash = Math.pow(Math.max(0, Math.sin(t * 5.2 - i * 0.70)), 2), on = 0.30 + 0.70 * flash; x.fillStyle = `rgb(${dark > 0.4 ? [90 + 165 * flash, 150 + 100 * flash, 255] : [52, 120, 255]})`; x.beginPath(); x.ellipse(p, q, 0.95 * (0.35 + 0.65 * Math.cos(v)), 0.62, 0, 0, 7); x.fill(); lamp(p, q, 2.6 + 3.6 * dark * on, '70, 140, 255', 0.35 + 0.65 * dark * on); } // the lights round its edge, which chase each other after dark
    for (const p of [-10.5, -5.4, 0, 5.4, 10.5]) { x.fillStyle = '#5a9bff'; x.beginPath(); x.arc(p, -6.4 + 0.012 * (110 - p * p) * 0.6, 0.6, 0, 7); x.fill(); lamp(p, -6, 2.2 + 2 * dark, '90, 160, 255', 0.4 + 0.5 * dark); } if (dark > 0.2 && Math.sin(t * 7.5) > 0.55) { lamp(0, 12, 9, '255, 70, 60', dark); lamp(0, 12, 3, '255, 210, 200', dark); } // a red one flashing underneath
    x.restore(); x.globalAlpha = 1;
  }

  // ---- all of it ---- `o` is where the picture is behind the glass: a place in it comes at o.x + x * o.k, and o.slide is for when that also depends on how near things are.
  function draw(x, o, evening, t, dt, wet, still) { // still: for people who'd rather things didn't move
    dark = evening; slide = o.slide || (() => [0, 0]); x.save(); x.translate(o.x, o.y); x.scale(o.k, o.k); if (cold()) smoke(x, still ? 40 : t); if (flying()) flag(x, still ? 40 : t);
    if (!still) { if (Village.falling()) blowing(x, t, dt); else leaves = []; if (ufo) saucer(x, t, dt); if (birds.length) flying_(x, t, dt); if (cat) stroll(x, t, dt, wet); } x.restore();
  }
  const moving = () => cold() || flying() || !!cat || !!birds.length || !!ufo;
  function init(fn, not) { wake = fn; indoors = not; due = setTimeout(send, any(3, 14) * MINUTE); nextBird = setTimeout(flock, any(0.2, 1.2) * MINUTE); setTimeout(lookOut, any(1, 6) * MINUTE); }
  return { init, draw, send, flock, visit, get moving() { return moving(); } };
})();
