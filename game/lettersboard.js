// The board, letters, racks and bag for the letter tile game, for table3d.js to draw. Units are the same as the dice in Five Dice.
// The rules, and what's printed on each square, are in letters-rules.js. The board's top is at height 0, and a letter's face is square.
const LettersBoard = (() => {
  const R = LettersRules, N = R.N, CELL = 0.62, HALF = N * CELL / 2, EDGE = 0.30, TILE = 0.575, H = 0.15, size = { x: 0, z: -0.30, hx: HALF + EDGE, hz: HALF + EDGE }, LONG = 2.45, STEP = 0.625, BAG = [-7.35, 4.35], made = {}, once = (k, fn) => made[k] ??= fn(), HERE = { p: [0, 0, 0], q: [0, 0, 0, 1], over: true };
  const spot = at => [(at % N - 7) * CELL, H / 2, size.z + (Math.floor(at / N) - 7) * CELL], under = (x, z) => { const c = Math.floor((x + HALF) / CELL), r = Math.floor((z - size.z + HALF) / CELL); return c < 0 || r < 0 || c >= N || r >= N ? -1 : r * N + c; };

  // ---- the shapes ----
  const body = () => once('body', () => { const m = Solid.shape(); Solid.frame(m, size, EDGE); return m; }), field = () => once('field', () => { const m = Solid.shape(); Solid.flat(m, 0, -HALF, size.z - HALF, HALF, size.z + HALF); return m; });
  const tile = () => once('tile', () => { const m = Solid.shape(); Solid.slab(m, 24, TILE / 2, TILE / 2, -H / 2, H / 2, 0.045, 0.012, 0.022, [0.72, 1]); return m; });
  const mark = () => once('mark', () => { const m = Solid.shape(), a = CELL / 2 - 0.015, b = a - 0.05; for (const s of [-1, 1]) { Solid.flat(m, 0.012, -a, Math.min(s * a, s * b), a, Math.max(s * a, s * b), 24); Solid.flat(m, 0.012, Math.min(s * a, s * b), -b, Math.max(s * a, s * b), b, 24); } return m; }); // round the square a letter would go on
  // A rack is one long piece of wood: a slope for the letters to lean back on, and a lip to stop them sliding off. Yours leans back further than the others, so that you can read it from where you're sitting.
  const FOOT = [0.16, 0.10], slope = lean => ({ up: [-Math.cos(lean), Math.sin(lean)], out: [Math.sin(lean), Math.cos(lean)] }), MINE = 0.84, THEIRS = 1.32;
  const rack = lean => once('rack' + lean, () => {
    const m = Solid.shape(), { up } = slope(lean), top = [FOOT[0] + up[0] * 0.46, FOOT[1] + up[1] * 0.46], back = [top[0] - 0.10, top[1] - 0.02], pts = [[0.42, 0], [0.42, 0.17], [0.325, 0.17], [0.30, 0.10], FOOT, top, back, [back[0] - 0.10, 0]]; // [z, y], going up the front and down the back
    const n = pts.length, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, sides = pts.map((p, i) => dir(p, pts[(i + 1) % n])), ring = []; // each corner is shaved off a little, so it catches the light
    pts.forEach((p, i) => { const a = sides[(i + n - 1) % n], b = sides[i], cut = i === 0 || i === n - 1 ? 0.008 : 0.018; ring.push([p[0] - a[0] * cut, p[1] - a[1] * cut, a[1], -a[0]], [p[0] + b[0] * cut, p[1] + b[1] * cut, b[1], -b[0]]); });
    const s = m.v.length / 9; for (const x of [-LONG, LONG]) for (const [z, y, nz, ny] of [...ring, ring[0]]) { const deep = y < 0.13 && z < 0.31 && z > 0.1 ? 0.62 : 1; m.v.push(x, TABLE_Y + y, z, 0, ny, nz, 24, 0, y < 0.02 ? 0.6 : deep); }
    const k = ring.length + 1; for (let i = 0; i < k - 1; i++) { const a = s + i, b = s + i + k; m.idx.push(a, b, a + 1, a + 1, b, b + 1); }
    for (const e of [-1, 1]) { const c = m.v.length / 9; m.v.push(e * LONG, TABLE_Y + 0.02, 0.2, e, 0, 0, 24, 0, 0.8); for (const [z, y] of ring) m.v.push(e * LONG, TABLE_Y + y, z, e, 0, 0, 24, 0, 1); for (let i = 0; i < ring.length; i++) { const a = c + 1 + i, b = c + 1 + (i + 1) % ring.length; e > 0 ? m.idx.push(c, b, a) : m.idx.push(c, a, b); } } return m;
  });
  // The bag's a cloth one that's been dropped on the table: it lies on its side with its neck open, sagging, lumpy from the letters
  // and creased where the cord goes. It lies along x with its mouth to the right. skin() is a place on it: s runs from its bottom, 0,
  // to its mouth, 1, and a goes round it, with 0 at the front and a quarter turn on at the top.
  const curve = (pts, s) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < s) i++; const [a, u] = pts[i - 1], [b, v] = pts[i], t = Math.max(0, Math.min(1, (s - a) / (b - a))), e = t * t * (3 - 2 * t); return u + (v - u) * (e * 0.6 + t * 0.4); };
  const WIDE_ = [[0, 0.05], [0.04, 0.40], [0.14, 0.64], [0.32, 0.76], [0.50, 0.66], [0.66, 0.40], [0.76, 0.27], [0.86, 0.36], [1, 0.50]], TALL_ = [[0, 0.10], [0.04, 0.30], [0.14, 0.50], [0.30, 0.66], [0.46, 0.56], [0.62, 0.42], [0.76, 0.30], [0.88, 0.40], [1, 0.42]];
  function skin(s, a, thin = 0) {
    const c = Math.cos(a), n = Math.sin(a), neck = Math.exp(-(((s - 0.76) / 0.14) ** 2)), body_ = Math.sin(Math.PI * Math.min(1, s / 0.70)), up = Math.max(0, n);
    const w = curve(WIDE_, s) - thin, h = curve(TALL_, s) - thin * 1.4, folds = neck * 0.085 * Math.sin(a * 9 + Math.sin(a * 2) * 1.6 + s * 3) + 0.030 * Math.sin(a * 5 + s * 9) * Math.max(0, s - 0.80) * 5;
    const lumps = body_ * (0.050 * Math.sin(s * 17 + a * 2.3) * Math.cos(a * 3.1 - s * 6) + 0.038 * Math.sin(s * 31 - a * 4.2 + 1.7) + 0.030 * Math.cos(s * 23 + a * 6.5)), crease = body_ * 0.060 * Math.pow(Math.abs(Math.sin(s * 10.5 + c * 1.1 + 0.4)), 0.6), k = 1 + folds / Math.max(0.2, w) + (lumps - crease) * (0.4 + 0.6 * up);
    const sag = -0.17 * body_ * Math.max(0, c) * up + 0.07 * Math.sin(s * 6 + 1), round_ = Math.sign(c) * Math.pow(Math.abs(c), 0.82), x = -0.98 + s * 1.98 + 0.05 * Math.sin(a * 3 + 0.5) * Math.max(0, s - 0.82) * 5 + (s > 0.9 ? (s - 0.9) * 1.3 * -n : 0);
    return [x, thin * 0.7 + Math.max(0.004, h * (0.5 + 0.5 * (n < 0 ? -Math.pow(-n, 0.45) : Math.pow(n, 0.85))) * k), 0.16 * Math.sin(s * 2.6) + round_ * w * k + sag];
  }
  const bag = () => once('bag', () => {
    const m = Solid.shape(), ACROSS = 120, rows = []; for (let i = 0; i <= 96; i++) rows.push([i / 96, 0]); for (let i = 1; i <= 16; i++) rows.push([1 - i / 16 * 0.22, Math.min(0.03, i * 0.01)]); // up the outside, over the edge and a little way back down the inside
    const at = rows.map(([s, thin]) => Array.from({ length: ACROSS + 1 }, (_, j) => skin(s, j / ACROSS * Math.PI * 2, thin))), minus = (p, q) => p.map((v, i) => v - q[i]);
    rows.forEach(([s, thin], i) => { for (let j = 0; j <= ACROSS; j++) { const p = at[i][j], along = minus(at[Math.min(rows.length - 1, i + 1)][j], at[Math.max(0, i - 1)][j]), round_ = minus(at[i][(j + 1) % ACROSS], at[i][(j + ACROSS - 1) % ACROSS]); const n = [along[1] * round_[2] - along[2] * round_[1], along[2] * round_[0] - along[0] * round_[2], along[0] * round_[1] - along[1] * round_[0]]; const l = Math.hypot(...n) || 1, low = Math.min(1, p[1] / 0.30), dip = Math.exp(-(((s - 0.76) / 0.05) ** 2)); m.v.push(...p, ...n.map(v => v / l), 27, 0, thin ? Math.max(0.05, 0.60 - (1 - s) * 5.5) : (0.52 + 0.48 * low) * (1 - 0.30 * dip)); } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < ACROSS; j++) { const p = i * (ACROSS + 1) + j, q = p + ACROSS + 1; m.idx.push(p, q, p + 1, q, q + 1, p + 1); }
    return m;
  });
  const cord = () => once('cord', () => { // round the neck, loosely, with its ends lying on the table
    const m = Solid.shape(), P = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI * 2, p = skin(0.755 + 0.02 * Math.sin(a), a); return [p[0], Math.max(0.028, p[1] * 1.05 + 0.012), 0.16 * Math.sin(0.755 * 2.6) + (p[2] - 0.16 * Math.sin(0.755 * 2.6)) * 1.07]; }); for (let n = 0; n < 6; n++) { const was = P.map(p => [...p]); P.forEach((p, i) => { const a = was[(i + 39) % 40], b = was[(i + 1) % 40]; for (let k = 0; k < 3; k++) p[k] = Math.max(k === 1 ? 0.028 : -9, (a[k] + 2 * was[i][k] + b[k]) / 4 + (k === 1 ? 0.004 : 0)); }); } for (let i = 0; i < 40; i++) Solid.rod(m, 24, P[i], P[i + 1], 0.024, 8);
    const [x, , z] = P[2]; for (const q of [[[0, 0.10, 0], [0.05, 0.03, 0.12], [0.16, 0.026, 0.22], [0.30, 0.026, 0.25], [0.42, 0.026, 0.20], [0.52, 0.026, 0.22]], [[0, 0.10, 0], [-0.03, 0.03, 0.14], [-0.02, 0.026, 0.28], [0.06, 0.026, 0.39], [0.08, 0.026, 0.50]]]) { const l = q.map(([a, b, c]) => [x + a, b, z + c]); for (let i = 0; i < l.length - 1; i++) Solid.rod(m, 24, l[i], l[i + 1], 0.022, 8); Solid.ball(m, 24, [l.at(-1)[0], 0.045, l.at(-1)[2]], 0.045); } return m;
  });

  // ---- the print ----
  const light = hex => [1, 3, 5].reduce((a, i) => a + parseInt(hex.slice(i, i + 2), 16), 0) > 330, FACE = '"Gill Sans MT", "Segoe UI", "Trebuchet MS", sans-serif', PX = 170;
  const SAYS = { T: ['TRIPLE', 'WORD', 'SCORE'], D: ['DOUBLE', 'WORD', 'SCORE'], t: ['TRIPLE', 'LETTER', 'SCORE'], d: ['DOUBLE', 'LETTER', 'SCORE'] }, dim = hex => [1, 3, 5].reduce((a, i, k) => a + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0) < 130;
  function star(x, a, b, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * 0.42 : r; x.lineTo(a + Math.cos(t) * k, b + Math.sin(t) * k); } x.closePath(); x.fill(); }
  function squares(style) {
    const ground = LOOKS.letfield[style.letfield], c = ground.ink?.[0] || [0.4, 0.4, 0.4], plain = LOOKS.pieces?.[style.letfield], pale = plain ? light(plain.hex) : !['marble', 'maple', 'pine', 'steel', 'oak'].includes(style.letfield) ? c[1] > 0.3 : true, key = 'letters' + pale;
    return { key, w: PX * N, h: PX * N, box: [-HALF, size.z - HALF, HALF * 2, HALF * 2], top: -1, draw: x => {
      x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < R.CELLS; i++) { const k = R.BONUS[i], a = i % N * PX, b = Math.floor(i / N) * PX; if (k === '.') continue; const ink = dim(R.SET.colours[k]) ? '#fbf6ea' : '#2b2320'; x.fillStyle = R.SET.colours[k]; x.fillRect(a, b, PX, PX);
        // Little teeth that point out of the square: two on each side for a double, three for a triple.
        const n = k === 'T' || k === 't' ? 3 : 2; x.beginPath(); for (let s = 0; s < 4; s++) for (let j = 0; j < n; j++) { const u = PX * ((j + 0.5) / n * 0.72 + 0.14), t = PX * 0.085, at = (p, o) => [[a + p, b - o], [a + PX + o, b + p], [a + p, b + PX + o], [a - o, b + p]][s]; x.moveTo(...at(u - t, 0)); x.lineTo(...at(u, t)); x.lineTo(...at(u + t, 0)); } x.fill();
        x.fillStyle = ink; if (i === R.MID) star(x, a + PX / 2, b + PX / 2, PX * 0.36); else { x.font = `600 ${PX * 0.185}px ${FACE}`; SAYS[k].forEach((w, j) => x.fillText(w, a + PX / 2, b + PX * (0.29 + j * 0.215))); } }
      x.strokeStyle = pale ? '#fffdf6' : '#d9cfb8'; x.lineWidth = PX * 0.045; x.beginPath(); for (let i = 0; i <= N; i++) { x.moveTo(i * PX, 0); x.lineTo(i * PX, N * PX); x.moveTo(0, i * PX); x.lineTo(N * PX, i * PX); } x.stroke(); if (pale) { x.strokeStyle = '#8b7a5c66'; x.lineWidth = PX * 0.012; x.stroke(); }
    } };
  }
  // Every letter's on one sheet: a blank, then A to Z with their scores, then A to Z again for a blank that's standing in for one.
  const PW = 256, COLS = 8, ROWS = 7;
  const sheet = pale => x => { const ink = pale ? '#1d1713' : '#f6ecd4', stand = pale ? '#a3322b' : '#ffa08f'; x.textBaseline = 'alphabetic'; for (let i = 1; i <= 52; i++) { const n = (i - 1) % 26 + 1, a = i % COLS * PW, b = Math.floor(i / COLS) * PW, c = R.char(n).toUpperCase(), own = i <= 26, v = own ? String(R.WORTH[n]) : ''; x.fillStyle = own ? ink : stand; x.textAlign = 'center'; x.font = `600 ${PW * 0.70}px ${FACE}`; const m = x.measureText(c), wide = Math.min(1, PW * 0.62 / m.width); x.save(); x.translate(a + PW * (own ? 0.455 : 0.5), b + PW * 0.49 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); x.scale(wide, 1); x.fillText(c, 0, 0); x.restore(); if (v) { x.textAlign = 'right'; x.font = `600 ${PW * 0.215}px ${FACE}`; x.fillText(v, a + PW * 0.925, b + PW * 0.90); } } };
  const printed = [], printOf = k => printed[k] ??= style => { const pale = light(LOOKS.lettiles[style.lettiles].hex); return { key: 'letter' + pale, w: PW * COLS, h: PW * ROWS, draw: sheet(pale), box: [-TILE / 2, -TILE / 2, TILE, TILE], top: H / 2 - 0.012, at: [k % COLS / COLS, Math.floor(k / COLS) / ROWS, 1 / COLS, 1 / ROWS] }; };
  const faceOf = (id, as) => R.TILES[id] || (as ? 26 + as : 0), tileAt = (p, face, seed, q = [0, 0, 0, 1]) => ({ p: [...p], q, shape: tile(), side: 'lettiles', print: printOf(face), seed: seed % 17 + 1, glow: 0, over: true });

  // ---- where things go ---- Seats are 0 for the near side, then round to the left.
  const SEATS = [{ p: [0, 5.55], turn: 0, lean: MINE }, { p: [-5.75, size.z], turn: -Math.PI / 2, lean: THEIRS }, { p: [0, -5.98], turn: Math.PI, lean: THEIRS }, { p: [5.75, size.z], turn: Math.PI / 2, lean: THEIRS }], yaw = a => Q.axis(0, 1, 0, a);
  function onRack(seat, i, back = false) { // the place of the letter that's `i` along it. `back` turns it round, so that only its back shows
    const { p, turn, lean } = SEATS[seat], { up, out } = slope(lean), z = FOOT[0] + up[0] * TILE / 2 + out[0] * H / 2, y = FOOT[1] + up[1] * TILE / 2 + out[1] * H / 2, q = yaw(turn), [x, , w] = Q.rot(q, [(i - 3) * STEP, 0, z]); let own = Q.mul(q, Q.axis(1, 0, 0, lean)); if (back) own = Q.mul(own, Q.axis(0, 0, 1, Math.PI)); return { p: [p[0] + x, TABLE_Y + y, p[1] + w], q: own };
  }
  const racks = seats => seats.map(s => ({ p: [SEATS[s].p[0], 0, SEATS[s].p[1]], q: yaw(SEATS[s].turn), over: true, shape: rack(SEATS[s].lean), side: 'letracks', seed: s * 4 + 2, glow: 0 })), WAY = -0.16, inBag = () => { const [x, , z] = Q.rot(yaw(WAY), [0.66, 0, 0.14]); return { p: [BAG[0] + x, TABLE_Y + 0.17, BAG[1] + z], q: Q.axis(0, 1, 0, 0.5) }; }; // just inside its mouth
  const lining = style => { const m = LOOKS.letfield[style.letfield]; return { id: m.ids[0], rgb: m.ink?.[0] }; }, PALE = [0.55, 0.48, 0.34], board = (seats = []) => [{ ...HERE, shape: body(), side: 'letframe', seed: 3 }, { ...HERE, shape: field(), of: lining, seed: 5, print: squares }, ...racks(seats), { p: [BAG[0], TABLE_Y, BAG[1]], q: yaw(WAY), shape: bag(), side: 'letbag', seed: 2, foot: 0.74, glow: 0 }, { p: [BAG[0], TABLE_Y, BAG[1]], q: yaw(WAY), over: true, shape: cord(), ink: PALE, seed: 4, glow: 0 }];
  const markAt = at => { const [x, , z] = spot(at); return { p: [x, 0, z], q: [0, 0, 0, 1], shape: mark(), ink: [1.0, 0.62, 0.12], glow: 1, seed: 1, over: true }; };

  // ---- pictures ----
  const lay = (word, at, d) => [...word].map((c, i) => tileAt(spot(at + d * i), R.code(c), at + i * 3, yaw(Math.sin(at + i * 2.7) * 0.025))), stand = (word, seat = 0) => [...word].map((c, i) => { const { p, q } = onRack(seat, i); return tileAt(p, c === '_' ? 0 : R.code(c), i * 5 + 2, q); });
  const sample = () => ({ list: [...board([0]), ...lay('tile', 198, 1), ...stand('letters')], eye: [-2.4, 3.9, 8.9], at: [-1.35, 0, 4.55], fov: 0.40 });
  const front = () => ({ list: [...board([0]), ...lay('games', 110, 1), ...lay('hed', 129, 15), ...lay('woo', 156, 1), ...lay('en', 160, 1), ...lay('t', 98, 1), ...lay('a', 128, 1), ...lay('p', 96, 1), ...lay('w', 126, 1), ...stand('winnies')], eye: [-1.9, 5.7, 9.6], at: [-0.35, 0, 2.0], fov: 0.56 });
  let around = [0]; const corners = () => [[-size.hx, 0.4, size.z - size.hz], [size.hx, 0.4, size.z - size.hz], [-LONG, TABLE_Y, 6.05], [LONG, TABLE_Y, 6.05], [BAG[0] - 0.7, TABLE_Y, BAG[1] + 0.7], ...(around.includes(2) ? [[0, 0.4, -6.2]] : []), ...(around.includes(3) ? [[6.2, 0.4, size.z]] : [])];
  return { cells: { cell: PW, cols: COLS, rows: ROWS }, size, CELL, TILE, H, BAG, pitch: [1.16, 0.84], corners, sample, front, board, spot, under, tileAt, faceOf, printOf, onRack, inBag, markAt, sheet, light, STEP, SEATS, tall: 0.5, set around(l) { around = l; } };
})();
