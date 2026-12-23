// The board for Snakes and Ladders: where everything goes, and the shapes of the snakes, ladders and counters for table3d.js to draw.
// Units are the same as the dice in Five Dice, and a square is 1 across. The board's top is at height 0. The snakes and ladders are
// separate pieces that lie on the board, which is why they can go somewhere new every game.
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

  // The numbers, in the corner of each square. The ink is dark on pale squares and pale on dark ones.
  const DARK = '#2a1c12', PALE = '#efe2c2';
  function numbers(style) {
    const red = style.snakeboard === 'red'; return { key: 'snakes' + red, w: 2560, h: 2560, box: [-5, size.z - 5, 10, 10], top: -1, draw: x => {
      x.scale(256, 256); x.textBaseline = 'alphabetic'; for (let n = 1; n <= 100; n++) { const [a, b] = R.at(n), c = a - 0.5, r = b - 0.5; x.fillStyle = (r + c) % 2 && !red ? DARK : PALE; x.font = '600 0.205px Bahnschrift, "Trebuchet MS", sans-serif'; x.textAlign = 'left'; x.fillText(String(n), c + 0.065, 9 - r + 0.225);
        if (n === 1 || n === 100) { x.font = '600 0.155px Bahnschrift, "Trebuchet MS", sans-serif'; x.textAlign = 'center'; x.fillText(n === 1 ? 'START' : 'FINISH', c + 0.5, 9 - r + 0.94); } }
    } };
  }

  // ---- the snakes ----
  // A tube along `pts`, which lie on the board, with a row of diamonds down its back.
  function snake(pts) {
    const m = Solid.shape(), P = pts.map(place), n = P.length, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = len[n - 1];
    const at = s => { s = Math.max(0, Math.min(L, s)); let i = 1; while (i < n - 1 && len[i] < s) i++; const t = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
    const rings = Math.ceil(L * 34), fat = 0.135, wide = s => s < 0.36 ? 0.085 + 0.075 * Math.sin(Math.PI * Math.min(1, (s + 0.10) / 0.46)) ** 0.8 : fat * (0.63 + 0.37 * Solid.smooth((s - 0.36) / 0.5)) * Math.pow(Math.max(0, Math.min(1, (L - s) / (L * 0.45 + 0.3))), 0.75) + 0.008, tall = s => wide(s) * (s < 0.36 ? 0.62 + 0.2 * s : 0.80), UP = 0.5; // the head is flatter than the rest of it
    const row = []; for (let i = 0; i <= rings; i++) { const s = i / rings * L, a = at(s - 0.03), b = at(s + 0.03), c = at(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, wave = Math.abs(((s * 2.6) % 1) - 0.5) * 2; row.push({ s, c, side: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], w: s < 0.42 ? 0.04 : 0.10 + 0.78 * wave * Math.min(1, (s - 0.42) * 3) }); }
    const nose = row[0].s + 0.10, strip = (kind, from, to, steps) => { const s0 = m.v.length / 9; for (const r of row) { const snout = r.s < nose ? Math.sqrt(Math.max(0.0, 1 - ((nose - r.s) / nose) ** 2)) * 0.98 + 0.02 : 1, w = wide(r.s) * snout, h = tall(r.s) * (0.45 + 0.55 * snout), cy = tall(r.s) * 0.92, a = from(r), b = to(r);
      for (let j = 0; j <= steps; j++) { const t = a + (b - a) * j / steps, x = Math.sin(t), y = Math.cos(t), nl = Math.hypot(x / w, y / h); m.v.push(r.c[0] + r.side[0] * x * w, cy + y * h, r.c[1] + r.side[1] * x * w, r.side[0] * x / w / nl, y / h / nl, r.side[1] * x / w / nl, kind, 0, 0.45 + 0.55 * Math.max(0, y * 0.5 + 0.5)); } }
      for (let i = 0; i < rings; i++) for (let j = 0; j < steps; j++) { const p = s0 + i * (steps + 1) + j, q = p + steps + 1; m.idx.push(p, q, p + 1, q, q + 1, p + 1); } };
    strip(24, r => -Math.PI, r => -r.w, 9); strip(25, r => -r.w, r => r.w, 6); strip(24, r => r.w, r => Math.PI, 9); m.once = true;
    // Its eyes, and its tongue, which is in a second colour.
    const e = Solid.shape(), c = at(0.15), d = at(0.22), f = [c[0] - d[0], c[1] - d[1]], fl = Math.hypot(...f), w = [f[0] / fl, f[1] / fl], o = [-w[1], w[0]], to = (a, b) => [c[0] + w[0] * a + o[0] * b, c[1] + w[1] * a + o[1] * b]; for (const s of [-1, 1]) { const [x, z] = to(0, s * 0.085); Solid.ball(e, 24, [x, 0.165, z], 0.026); }
    const nib = at(0), fork = (p, q, r, t) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = [-(q[1] - p[1]) / l * r, (q[0] - p[0]) / l * r], j = k.map(v => v * t); Solid.face(e, 25, ...[[p[0] - k[0], p[1] - k[1]], [q[0] - j[0], q[1] - j[1]], [q[0] + j[0], q[1] + j[1]], [p[0] + k[0], p[1] + k[1]]].reverse().map(([x, z]) => [x, 0.045, z, 0, 1, 0])); }, ahead = (a, b) => [nib[0] + w[0] * a + o[0] * b, nib[1] + w[1] * a + o[1] * b];
    fork(ahead(-0.03, 0), ahead(0.10, 0), 0.012, 1); for (const s of [-1, 1]) fork(ahead(0.095, 0), ahead(0.165, s * 0.045), 0.011, 0.35); e.once = true;
    return { body: m, face: e, length: L, at };
  }

  // ---- the ladders ---- Each is made lying along z, with its foot at the near end and its middle at 0. It only just goes past the middle
  // of the squares at its ends, which leaves room there for a counter to stand.
  const PAST = 0.10, RAIL = 0.234, ON = { snake: 0.210, ladder: 0.112 }; // ON: how high the top of each is
  const ladder = l => once('l' + l.toFixed(2), () => { const m = Solid.shape(), h = l / 2 + PAST, w = 0.18, n = Math.round((l + 0.04) / 0.36), gap = (l - 0.04) / n; for (const s of [-1, 1]) Solid.rod(m, 24, [s * w, 0.058, h], [s * w, 0.058, -h], 0.052, 12); for (let i = 0; i <= n; i++) Solid.rod(m, 24, [-w, 0.062, (l - 0.04) / 2 - i * gap], [w, 0.062, (l - 0.04) / 2 - i * gap], 0.034, 10); return m; });

  // A counter, like a pawn: a round foot, a tapering body and a ball on top.
  const man = () => once('man', () => {
    const m = Solid.shape(), p = [], arc = (x, y, r, a, b, n) => { for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * Math.PI / 180; p.push([Math.max(0, x + Math.cos(t) * r), y + Math.sin(t) * r]); } };
    arc(0, 0.545, 0.115, 90, -52, 14); p.push([0.082, 0.440, 0]); arc(0.095, 0.425, 0.014, 60, -60, 5); p.push([0.078, 0.400], [0.082, 0.350], [0.095, 0.270], [0.118, 0.190], [0.146, 0.125], [0.158, 0.105]); arc(0.172, 0.078, 0.024, 70, -20, 5); p.push([MAN.r - 0.003, 0.050, 0.6]); arc(MAN.r - 0.018, 0.018, 0.018, 0, -90, 5); p.push([0, 0]); Solid.lathe(m, 22, p, 40); return m;
  });

  // ---- what's on the board ----
  const pair = n => style => { const m = LOOKS.snakeboard[style.snakeboard]; return { id: m.ids[n], rgb: m.ink?.[n] }; }, lining = style => { const m = LOOKS.snaketray[style.snaketray]; return { id: m.ids[0], rgb: m.ink?.[0] }; }, HERE = { p: [0, 0, 0], q: [0, 0, 0, 1], over: true };
  const board = () => [{ ...HERE, shape: body(), side: 'snakeframe', seed: 3 }, { ...HERE, shape: trayBody(), side: 'snakeframe', seed: 5 }, { ...HERE, shape: trayField(), of: lining, seed: 4 }, ...[0, 1].flatMap(d => [0, 1, 2].map(lot => ({ ...HERE, shape: squares(d, lot), of: pair(d), seed: d * 5 + lot * 3 + 1, print: numbers })))];
  // Each snake has its own markings, so that you can tell them apart.
  const MARKS = [[0.62, 0.50, 0.28], [0.030, 0.026, 0.020], [0.60, 0.30, 0.030], [0.34, 0.040, 0.020], [0.50, 0.50, 0.46], [0.015, 0.060, 0.045], [0.42, 0.20, 0.06], [0.012, 0.030, 0.090]], PALES = { white: 1, ivory: 1, yellow: 1, pine: 1, maple: 1, marble: 1, steel: 1, oak: 1, granite: 1 }; // dark ones on a pale snake, and the other way round
  const marking = i => style => ({ id: 20, rgb: PALES[style.serpents] ? MARKS[[1, 3, 5, 7][i % 4]] : MARKS[[0, 2, 4, 6][i % 4]] });
  function pieceFor(x, i) { // everything that's drawn for one of them, and how to find your way along it
    if (x.kind === 'snake') { const s = snake(R.spine(x)), seed = i % 17 + 1; return { x, at: s.at, length: s.length, parts: [{ ...HERE, shape: s.body, side: 'serpents', under: marking(x.to), seed }, { ...HERE, shape: s.face, ink: [0.008, 0.008, 0.008], back: [0.50, 0.012, 0.020], seed }] }; }
    const a = square(x.from), b = square(x.to), l = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2];
    return { x, length: l, at: s => [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l], parts: [{ p: mid, q: Q.axis(0, 1, 0, turn), over: true, shape: ladder(l), side: 'ladders', seed: i % 17 + 1 }] };
  }
  const counterAt = (p, key, seed, big = 1) => ({ p: [...p], q: Q.axis(0, 1, 0, seed), shape: man(), of: () => LOOKS.serpents[key], seed: seed % 17 + 1, size: big, foot: MAN.r * big, glow: 0 });

  // Where counters stand in a square: clear of any snake or ladder that's in the way, and of each other. In a crowded square there
  // may not be room for everyone on the board itself, and then somebody stands on top of the snake or the ladder, never inside it.
  const lying = layout => layout.map(x => { const s = R.spine(x), a = s[0], b = s.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { top: ON[x.kind], gap: x.kind === 'snake' ? p => R.toSpine(p, s) - R.WIDE.snake : p => { const dx = p[0] - (a[0] + b[0]) / 2, dy = p[1] - (a[1] + b[1]) / 2; return Math.hypot(Math.max(0, Math.abs(dx * u[0] + dy * u[1]) - l / 2 - PAST), Math.max(0, Math.abs(dx * u[1] - dy * u[0]) - RAIL)); } }; });
  const topAt = (layout, r) => { const lines = lying(layout); return ([x, z]) => Math.max(0, ...lines.filter(l => l.gap([x + 5, size.z + 5 - z]) < r + 0.004).map(l => l.top)); }; // how high a counter has to be there, on its way past
  function standing(layout, r) {
    const lines = lying(layout), known = {};
    return n => known[n] ??= (() => {
      const mid = R.at(n), spots = [], STEP = 0.04; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const p = [mid[0] + i * STEP, mid[1] + j * STEP], under = lines.filter(l => l.gap(p) < r + 0.004); spots.push({ p, y: Math.max(0, ...under.map(l => l.top)), out: Math.max(0, Math.abs(i * STEP) + r - 0.5) + Math.max(0, Math.abs(j * STEP) + r - 0.5), off: Math.hypot(i, j) * STEP }); }
      const got = []; while (got.length < 6) { let best = null, most = -99; for (const s of spots) { const near = Math.min(0.02, ...got.map(o => Math.hypot(o.p[0] - s.p[0], o.p[1] - s.p[1]) - r * 2)), v = near * 40 - (s.y ? 0.8 : 0) - s.out * 1.5 - s.off * (got.length ? 0.05 : 0.5); if (v > most) { most = v; best = s; } } got.push(best); }
      return got.map(({ p, y }) => { const [x, z] = place(p); return [x, y, z]; });
    })();
  }

  // ---- pictures ----
  const SHOW = [{ kind: 'snake', from: 47, to: 13, bend: 0.30, start: 0.2 }, { kind: 'ladder', from: 8, to: 33 }, { kind: 'snake', from: 38, to: 4, bend: -0.28, start: 0 }, { kind: 'ladder', from: 15, to: 45 }, { kind: 'snake', from: 62, to: 21, bend: 0.26, start: 0.3 }, { kind: 'ladder', from: 50, to: 70 }, { kind: 'snake', from: 97, to: 56, bend: 0.3, start: 0 }, { kind: 'ladder', from: 64, to: 84 }]; let shown = null;
  const turnUp = (v, spin) => Q.mul(Q.axis(0, 1, 0, spin), CUBE_TURNS.find(q => Q.rot(q, FACE[v])[1] > 0.9)), scene = () => [...board(), ...(shown ??= SHOW.map(pieceFor)).flatMap(x => x.parts)], on = (n, dx, dz) => { const [x, z] = square(n); return [x + dx, 0, z + dz]; };
  const sample = () => ({ list: [...scene(), counterAt(on(17, -0.1, 0.1), 'red', 3, 1), counterAt(on(26, 0.2, 0.1), 'blue', 5, 1)], eye: [-3.4, 4.6, 8.6], at: [-2.65, 0, 3.05], fov: 0.46 });
  const front = () => ({ list: [...scene(), counterAt(on(17, -0.12, 0.14), 'red', 3), counterAt(on(25, 0.22, 0.1), 'blue', 5), counterAt(on(31, -0.1, 0.2), 'yellow', 9)], eye: [-1.9, 5.3, 8.6], at: [-1.35, 0.0, 2.1], fov: 0.60, dice: [{ p: [on(10, -0.6, 0.0)[0], DIE / 2, on(10, 0, -0.05)[2]], q: turnUp(5, 0.5), size: DIE, tints: ['#f1e8d2', '#17171b', 0.12] }] });
  const corners = () => [[-size.hx, 0.4, size.z - size.hz], [size.hx, 0.4, size.z - size.hz], [-6.95, TABLE_Y, size.z + 4.9], [tray.x + tray.hx, TABLE_Y, tray.z + tray.hz], [-size.hx, TABLE_Y, size.z + size.hz + 0.12]];

  return { size, tray, pitch: [1.08, 0.72], corners, sample, front, board, pieceFor, counterAt, standing, topAt, square, waiting, turnUp, DIE, MAN, inner: { hx: tray.hx - WALL, hz: tray.hz - WALL, floor: TABLE_Y + 0.05 }, under: (x, z) => { const c = Math.floor(x + 5), r = Math.floor(size.z + 5 - z); return c < 0 || r < 0 || c > 9 || r > 9 ? -1 : R.numberAt(c, r); } };
})();
