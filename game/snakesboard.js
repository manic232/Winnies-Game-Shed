// The board for Snakes and Ladders: where everything goes, the picture that's printed on it, and the shapes for table3d.js to draw.
// Units are the same as the dice in Five Dice, and a square is 1 across. The board's top is at height 0. The snakes and ladders are printed
// on it, so counters can stand anywhere, and there's a new board for every game.
const SnakesBoard = (() => {
  const size = { x: 0, z: 0.35, hx: 5.36, hz: 5.36 }, tray = { x: 7.35, z: 3.55, hx: 1.50, hz: 1.75 }, RIM_ = 0.36, DIE = 0.68, WALL = 0.20, R = SnakesRules, MAN = { r: 0.20, tall: 0.66 };
  const place = ([x, y]) => [x - 5, size.z + 5 - y], square = n => place(R.at(n)); // from squares to where it is on the table
  const waiting = i => [-6.05 - (i % 2) * 0.62, TABLE_Y, size.z + 4.75 - Math.floor(i / 2) * 0.72 - (i % 2) * 0.2]; // beside the board, until someone's first throw
  const made = {}, once = (k, fn) => made[k] ??= fn();

  const body = () => once('body', () => { const m = Solid.shape(); Solid.frame(m, size, RIM_); return m; });
  const trayBody = () => once('tray', () => { const m = Solid.shape(); Solid.frame(m, tray, WALL, 0.16, 0.06); return m; });
  const trayField = () => once('trayField', () => { const m = Solid.shape(); Solid.flat(m, TABLE_Y + 0.05, tray.x - tray.hx + 0.1, tray.z - tray.hz + 0.1, tray.x + tray.hx - 0.1, tray.z + tray.hz - 0.1); return m; });
  // The squares, in a few lots of each colour so the grain isn't the same all over.
  const squares = (dark, lot) => once(`s${dark}${lot}`, () => { const m = Solid.shape(); for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if ((r + c) % 2 === (dark ? 0 : 1) && (r * 7 + c * 3 + (r * c) % 5) % 3 === lot) { const [x, z] = place([c, r]); Solid.flat(m, 0, x, z - 1, x + 1, z); } return m; });

  // ---- what's printed on it ---- Drawn a square at a time, with the numbers last so that they can always be read. The ink for those is dark on pale squares and pale on dark ones.
  const DARK = '#2a1c12', PALE = '#efe2c2', rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), blend = (hex, to, k) => { const a = rgb(hex), b = rgb(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; }, bright = hex => rgb(hex).reduce((a, v, i) => a + v * [0.3, 0.59, 0.11][i], 0);
  const flatten = pts => pts.map(([a, b]) => [a, 10 - b]), along = P => { const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = len.at(-1); return { L, at(s) { s = Math.max(0, Math.min(L, s)); let i = 1; while (i < P.length - 1 && len[i] < s) i++; const t = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return [0, 1].map(k => P[i - 1][k] + (P[i][k] - P[i - 1][k]) * t); } }; };
  const HEAD = 0.44, FAT = 0.165; // how long a snake's head is, and half how wide the snake is
  function drawSnake(x, spine, hex, mark) {
    const { L, at } = along(flatten(spine)), pale = bright(hex) > 120, ink = pale ? blend(hex, '#120a04', 0.80) : blend(hex, '#000000', 0.72), side = s => { const a = at(s - 0.04), b = at(s + 0.04), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const wide = s => s < HEAD ? 0.10 + 0.105 * Math.sin(Math.PI * Math.min(1, (s + 0.06) / 0.52)) ** 0.75 : (FAT * (0.62 + 0.38 * Solid.smooth((s - HEAD) / 0.6))) * Math.pow(Math.max(0, Math.min(1, (L - s) / (L * 0.42 + 0.35))), 0.72) + 0.006;
    const band = (from, to, start, end) => { const n = Math.ceil((end - start) * 26) + 2; x.beginPath(); for (const [f, back] of [[from, 0], [to, 1]]) for (let i = 0; i <= n; i++) { const s = start + (end - start) * (back ? n - i : i) / n, [a, b] = at(s), o = side(s), w = f(s); x.lineTo(a + o[0] * w, b + o[1] * w); } x.closePath(); };
    x.lineCap = x.lineJoin = 'round';
    { const [a, b] = at(0), c = at(0.12), l = Math.hypot(a - c[0], b - c[1]), u = [(a - c[0]) / l, (b - c[1]) / l], v = [-u[1], u[0]], to = (p, q) => [a + u[0] * p + v[0] * q, b + u[1] * p + v[1] * q]; for (const [colour, w] of [['#4a0d0a', 0.050], ['#d2281e', 0.026]]) { x.strokeStyle = colour; x.lineWidth = w; x.beginPath(); x.moveTo(...to(-0.05, 0)); x.quadraticCurveTo(...to(0.09, 0.02), ...to(0.15, 0)); for (const q of [-1, 1]) { x.moveTo(...to(0.15, 0)); x.quadraticCurveTo(...to(0.20, q * 0.01), ...to(0.245, q * 0.065)); } x.stroke(); } } // its tongue
    band(s => wide(s), s => -wide(s), 0, L); x.strokeStyle = ink; x.lineWidth = 0.058; x.stroke(); x.fillStyle = hex; x.fill(); x.save(); x.clip();
    x.fillStyle = blend(hex, '#000000', 0.26); band(s => wide(s), s => wide(s) * 0.52, 0, L); x.fill(); band(s => -wide(s), s => -wide(s) * 0.74, 0, L); x.fill(); // rounder, by being darker at the sides
    for (let s = HEAD + 0.30, i = 0; s < L - 0.16; s += 0.40, i++) { // a row of diamonds down its back, and spots between them
      const k = Math.min(1, wide(s) / FAT), d = 0.165 * (0.5 + 0.5 * k), q = [at(s - d), at(s), at(s + d)], o = side(s), w = wide(s) * 0.72, shape = g => { x.beginPath(); x.moveTo(q[1][0] + (q[0][0] - q[1][0]) * g, q[1][1] + (q[0][1] - q[1][1]) * g); x.quadraticCurveTo(q[1][0] + o[0] * w * g * 0.5 + (q[0][0] - q[1][0]) * g * 0.3, q[1][1] + o[1] * w * g * 0.5 + (q[0][1] - q[1][1]) * g * 0.3, q[1][0] + o[0] * w * g, q[1][1] + o[1] * w * g); x.lineTo(q[1][0] + (q[2][0] - q[1][0]) * g, q[1][1] + (q[2][1] - q[1][1]) * g); x.lineTo(q[1][0] - o[0] * w * g, q[1][1] - o[1] * w * g); x.closePath(); };
      shape(1); x.fillStyle = mark; x.fill(); x.strokeStyle = ink; x.lineWidth = 0.014; x.stroke(); shape(0.45); x.fillStyle = blend(hex, '#ffffff', 0.22); x.fill(); const m = s + 0.20; if (m < L - 0.35) { const [a, b] = at(m), e = side(m); x.fillStyle = mark; for (const f of [-1, 1]) { x.beginPath(); x.arc(a + e[0] * f * wide(m) * 0.68, b + e[1] * f * wide(m) * 0.68, 0.026 * k, 0, 7); x.fill(); } }
    }
    x.fillStyle = 'rgba(255,255,255,0.30)'; band(s => -wide(s) * 0.40, s => -wide(s) * 0.56, HEAD * 0.75, L * 0.92); x.fill(); x.restore(); // the light along one side of it
    for (const f of [-1, 1]) { const [a, b] = at(0.215), o = side(0.215), e = [a + o[0] * f * 0.088, b + o[1] * f * 0.088]; for (const [c, r] of [[ink, 0.060], ['#fbf6e6', 0.047], ['#0c0805', 0.025]]) { x.fillStyle = c; x.beginPath(); x.arc(...e, r, 0, 7); x.fill(); } const [n, m] = at(0.055), v = side(0.055); x.fillStyle = ink; x.beginPath(); x.arc(n + v[0] * f * 0.040, m + v[1] * f * 0.040, 0.012, 0, 7); x.fill(); } // eyes and nostrils
  }
  // It goes a little past the middle of the squares at its ends, so that it's clear which ones they are.
  const PAST = 0.16;
  function drawLadder(x, spine, hex) {
    const [a, b] = flatten(spine), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ink = blend(hex, '#0a0603', bright(hex) > 70 ? 0.78 : 0.55), n = Math.round((l + 0.04) / 0.34), gap = (l - 0.02) / n, w = 0.175; x.save(); x.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); x.lineCap = 'butt';
    const bar = (x1, y1, x2, y2, t) => { for (const [c, k, d] of [[ink, t + 0.030, 0.015], [hex, t, 0], ['rgba(255,255,255,0.30)', t * 0.24, 0]]) { const u = [(x2 - x1), (y2 - y1)], z = Math.hypot(...u), e = [u[0] / z * d, u[1] / z * d], o = k === t * 0.24 ? [-u[1] / z * t * 0.24, -Math.abs(u[0]) / z * t * 0.24] : [0, 0]; x.strokeStyle = c; x.lineWidth = k; x.beginPath(); x.moveTo(x1 - e[0] + o[0], y1 - e[1] + o[1]); x.lineTo(x2 + e[0] + o[0], y2 + e[1] + o[1]); x.stroke(); } };
    for (let i = 0; i <= n; i++) { const p = -l / 2 + 0.01 + i * gap; bar(p, -w, p, w, 0.058); } for (const s of [-1, 1]) { bar(-l / 2 - PAST, s * w, l / 2 + PAST, s * w, 0.078); x.fillStyle = ink; for (let i = 0; i <= n; i++) { x.beginPath(); x.arc(-l / 2 + 0.01 + i * gap, s * w, 0.013, 0, 7); x.fill(); } } x.restore(); // and the pegs that hold it together
  }
  // Each snake has its own markings, so that you can tell them apart: dark ones on a pale snake, and the other way round.
  const MARKS = [['#5a1f12', '#1f3d2b', '#8a4a10', '#232a55'], ['#f0dfae', '#f2a93b', '#e9e4da', '#d9853b']];
  const printed = {}, printOf = layout => { const id = JSON.stringify(layout.map(l => [l.from, l.to, l.bend])); if (printed.id === id) return printed.fn; const made_ = {}; printed.id = id; return printed.fn = style => made_[`${style.snakeboard === 'red'},${style.serpents},${style.ladders}`] ??= picture(layout, id, style.snakeboard === 'red', ...['serpents', 'ladders'].map(part => style[part] === 'mixed' ? '' : LOOKS[part][style[part]].hex)); };
  // When they're mixed, each is a colour of its own, picked at random for every new board but always the same for that one. None's used twice until they all have been.
  const SKINS = ['red', 'green', 'blue', 'yellow', 'black', 'ivory'].map(k => LOOKS.ladders[k].hex).concat('#7a3fa0', '#d9702a', '#1d8f94', '#c9558e');
  const RUNGS = ['pine', 'red', 'blue', 'green', 'yellow', 'white', 'walnut'].map(k => LOOKS.ladders[k].hex); // and the ladders are painted, or left as wood
  const skins = (n, id, from = SKINS) => { let r = 7; for (const c of id) r = (r * 31 + c.charCodeAt(0)) % 2147483629 + 1; const left = [], out = []; while (out.length < n) { if (!left.length) left.push(...from); r = r * 48271 % 2147483647; out.push(left.splice(r % left.length, 1)[0]); } return out; };
  const picture = (layout, id, red, skin, wood) => ({ key: ['snakes', red, skin, wood, id].join(), w: 2560, h: 2560, box: [-5, size.z - 5, 10, 10], top: -1, draw: x => {
    x.scale(256, 256); const lines = layout.map(l => R.spine(l)), planks = wood ? null : skins(layout.length, id + 'ladders', RUNGS); let nth = 0; layout.forEach((l, i) => { if (l.kind === 'ladder') drawLadder(x, lines[i], wood || planks[nth++]); }); const own = skin ? null : skins(layout.length, id); layout.forEach((l, i) => { const c = skin || own[i]; if (l.kind === 'snake') drawSnake(x, lines[i], c, MARKS[bright(c) > 120 ? 0 : 1][i % 4]); });
    x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; for (let n = 1; n <= 100; n++) {
      const [a, b] = R.at(n), c = a - 0.5, r = b - 0.5, dark = (r + c) % 2 && !red, words_ = [[String(n), c + 0.065, 9 - r + 0.225, '600 0.205px', 'left'], ...(n === 1 || n === 100 ? [[n === 1 ? 'START' : 'FINISH', c + 0.5, 9 - r + 0.94, '600 0.155px', 'center']] : [])];
      for (const [t, u, v, font, side_] of words_) { x.font = font + ' Bahnschrift, "Trebuchet MS", sans-serif'; x.textAlign = side_; const mid = [u + (side_ === 'left' ? 0.07 * t.length : 0), 10 - v + 0.07]; if (lines.some(s => R.toSpine(mid, s) < 0.36)) { x.strokeStyle = dark ? 'rgba(244,234,208,0.92)' : 'rgba(34,20,12,0.85)'; x.lineWidth = 0.075; x.strokeText(t, u, v); } x.fillStyle = dark ? DARK : PALE; x.fillText(t, u, v); } // with an edge round it where there's something underneath
    }
  } });

  // A counter, like a pawn: a round foot, a tapering body and a ball on top.
  const man = () => once('man', () => {
    const m = Solid.shape(), p = [], arc = (x, y, r, a, b, n) => { for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * Math.PI / 180; p.push([Math.max(0, x + Math.cos(t) * r), y + Math.sin(t) * r]); } };
    arc(0, 0.545, 0.115, 90, -52, 14); p.push([0.082, 0.440, 0]); arc(0.095, 0.425, 0.014, 60, -60, 5); p.push([0.078, 0.400], [0.082, 0.350], [0.095, 0.270], [0.118, 0.190], [0.146, 0.125], [0.158, 0.105]); arc(0.172, 0.078, 0.024, 70, -20, 5); p.push([MAN.r - 0.003, 0.050, 0.6]); arc(MAN.r - 0.018, 0.018, 0.018, 0, -90, 5); p.push([0, 0]); Solid.lathe(m, 22, p, 40); return m;
  });

  // ---- what's on the board ----
  const pair = n => style => { const m = LOOKS.snakeboard[style.snakeboard]; return { id: m.ids[n], rgb: m.ink?.[n] }; }, lining = style => { const m = LOOKS.snaketray[style.snaketray]; return { id: m.ids[0], rgb: m.ink?.[0] }; }, HERE = { p: [0, 0, 0], q: [0, 0, 0, 1], over: true };
  // `high` is how far up it still is when it's being put down on the table, from 1 to 0.
  const board = (layout = [], high = 0) => { const here = { ...HERE, p: [0, high * 6, high * -3] }, print = printOf(layout); return [{ ...here, shape: body(), side: 'snakeframe', seed: 3 }, ...[0, 1].flatMap(d => [0, 1, 2].map(lot => ({ ...here, shape: squares(d, lot), of: pair(d), seed: d * 5 + lot * 3 + 1, print }))), { ...HERE, shape: trayBody(), side: 'snakeframe', seed: 5 }, { ...HERE, shape: trayField(), of: lining, seed: 4 }]; };
  const pieceFor = x => { const { L, at } = along(R.spine(x)); return { x, length: L, at: s => place(at(s)) }; }; // how to find your way along one of them
  const counterAt = (p, key, seed, big = 1) => ({ p: [...p], q: Q.axis(0, 1, 0, seed), shape: man(), of: () => LOOKS.serpents[key], seed: seed % 17 + 1, size: big, foot: MAN.r * big, glow: 0 });

  // Where counters stand in a square: in the middle, and then wherever there's most room next to the others.
  function standing(r) {
    const known = {}; return n => known[n] ??= (() => {
      const mid = R.at(n), spots = [], STEP = 0.04; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) spots.push({ p: [mid[0] + i * STEP, mid[1] + j * STEP], out: Math.max(0, Math.abs(i * STEP) + r - 0.5) + Math.max(0, Math.abs(j * STEP) + r - 0.5), off: Math.hypot(i, j) * STEP });
      const got = []; while (got.length < 6) { let best = null, most = -99; for (const s of spots) { const near = Math.min(0.02, ...got.map(o => Math.hypot(o.p[0] - s.p[0], o.p[1] - s.p[1]) - r * 2)), v = near * 40 - s.out * 1.5 - s.off * (got.length ? 0.05 : 0.5); if (v > most) { most = v; best = s; } } got.push(best); }
      return got.map(({ p }) => { const [x, z] = place(p); return [x, 0, z]; });
    })();
  }

  // ---- pictures ----
  const SHOW = [{ kind: 'snake', from: 47, to: 13, bend: 0.30, start: 0.2 }, { kind: 'ladder', from: 8, to: 33 }, { kind: 'snake', from: 38, to: 4, bend: -0.28, start: 0 }, { kind: 'ladder', from: 15, to: 45 }, { kind: 'snake', from: 62, to: 21, bend: 0.26, start: 0.3 }, { kind: 'ladder', from: 50, to: 70 }, { kind: 'snake', from: 97, to: 56, bend: 0.3, start: 0 }, { kind: 'ladder', from: 64, to: 84 }];
  const turnUp = (v, spin) => Q.mul(Q.axis(0, 1, 0, spin), CUBE_TURNS.find(q => Q.rot(q, FACE[v])[1] > 0.9)), scene = () => board(SHOW), on = (n, dx, dz) => { const [x, z] = square(n); return [x + dx, 0, z + dz]; };
  const sample = () => ({ list: [...scene(), counterAt(on(17, -0.1, 0.1), 'red', 3, 1), counterAt(on(26, 0.2, 0.1), 'blue', 5, 1)], eye: [-3.4, 4.6, 8.6], at: [-2.65, 0, 3.05], fov: 0.46, views: { serpents: { eye: [-2.6, 3.0, 6.2], at: [-2.1, 0, 3.15], fov: 0.40 }, ladders: { eye: [-1.2, 3.2, 5.0], at: [-0.7, 0, 2.2], fov: 0.42 }, snaketray: { eye: [5.6, 4.9, 9.4], at: [7.1, 0, 3.75], fov: 0.46 } } });
  const front = () => ({ list: [...scene(), counterAt(on(17, -0.12, 0.14), 'red', 3), counterAt(on(25, 0.22, 0.1), 'blue', 5), counterAt(on(31, -0.1, 0.2), 'yellow', 9)], eye: [-1.9, 5.3, 8.6], at: [-1.35, 0.0, 2.1], fov: 0.60, dice: [{ p: [on(10, -0.6, 0.0)[0], DIE / 2, on(10, 0, -0.05)[2]], q: turnUp(5, 0.5), size: DIE, tints: ['#f1e8d2', '#17171b', 0.12] }] });
  const corners = () => [[-size.hx, 0.4, size.z - size.hz], [size.hx, 0.4, size.z - size.hz], [-6.95, TABLE_Y, size.z + 4.9], [tray.x + tray.hx, TABLE_Y, tray.z + tray.hz], [-size.hx, TABLE_Y, size.z + size.hz + 0.12]];

  return { size, tray, pitch: [1.08, 0.72], corners, sample, front, board, pieceFor, counterAt, standing, square, waiting, turnUp, DIE, MAN, inner: { hx: tray.hx - WALL, hz: tray.hz - WALL, floor: TABLE_Y + 0.05 }, under: (x, z) => { const c = Math.floor(x + 5), r = Math.floor(size.z + 5 - z); return c < 0 || r < 0 || c > 9 || r > 9 ? -1 : R.numberAt(c, r); } };
})();
