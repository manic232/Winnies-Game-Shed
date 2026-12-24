// The board for Battle at Sea, the ships and the pegs, for table3d.js to draw. From the side the board's an upside-down T: your own fleet lies on
// the flat part in front of you, and you fire at the upright part. The other player has the same behind it. Units are the same as the dice, and the flat sea is at height 0.
const SeaBoard = (() => {
  const U = 0.66, LAB = 0.46, PAD = 0.16, FRAME = 0.34, W = LAB + U * 10 + PAD, MID = 0.35, THICK = 0.20, FOOT = 0.24, left = LAB - W / 2; // MID: where the upright part is, front to back; THICK: from there to its sea; FOOT: how far that starts above the flat one
  const size = { x: 0, z: MID, hx: W / 2 + FRAME, hz: THICK + W + FRAME }, front_ = MID + THICK, high = FOOT + W + FRAME, near = size.z + size.hz;
  const { FLEET } = SeaRules, DECK = 0.15, UP = Q.axis(1, 0, 0, Math.PI / 2); // side 1 is the flat part and -1 the upright one
  // From a place on a sheet of sea, as [across from its middle, up off it, down from its top edge], to where that is on the table.
  const real = (side, [x, y, z]) => side > 0 ? [x, y, front_ + z] : [x, FOOT + W - z, front_ + y], turned = (side, q) => side > 0 ? q : Q.mul(UP, q);
  const spot = (c, r) => [left + (c + 0.5) * U, LAB + (r + 0.5) * U], pose = (side, x, y, z, q = [0, 0, 0, 1]) => ({ p: real(side, [x, y, z]), q: turned(side, q) });
  const under = (x, z) => { const c = Math.floor((x - left) / U), r = Math.floor((z - front_ - LAB) / U); return c >= 0 && c < 10 && r >= 0 && r < 10 ? { side: 1, at: r * 10 + c, c, r } : null; };
  const square = (side, at) => { const [x, z] = spot(at % 10, Math.floor(at / 10)), h = U / 2; return [[-h, h], [h, h], [h, -h], [-h, -h]].map(([a, b]) => real(side, [x + a, 0, z + b])); }; // its corners
  const made = {}, once = (k, fn) => made[k] ??= fn(), HERE = { p: [0, 0, 0], q: [0, 0, 0, 1], over: true };

  const F = THICK + 0.10, flat = m => Solid.frame(m, size, FRAME), wall = m => { // the flat part, and the upright one with a frame of its own
    const f = F; Solid.block(m, 24, [-size.hx, TABLE_Y, MID - f], [size.hx, FOOT, MID + f], 0.05); Solid.block(m, 24, [-size.hx, high - FRAME, MID - f], [size.hx, high, MID + f], 0.07);
    for (const s of [-1, 1]) Solid.block(m, 24, [s > 0 ? W / 2 : -size.hx, FOOT - 0.06, MID - f], [s > 0 ? size.hx : -W / 2, high - FRAME + 0.04, MID + f], 0.07); return m;
  };
  const body = () => once('body', () => { const m = Solid.shape(); flat(m); return wall(m); }), leaves = () => { const m = Solid.shape(); flat(m); return [m, wall(Solid.shape())]; }; // the two parts, for when it's folded up in its box
  // What it folds on, in dull steel: a small hinge at each end of the upright part, on your side, and a jointed strip on each outside edge where the two halves of the flat part meet. In three parts, one for each of the parts that move.
  const TOP = 0.10, hinges = which => { // which: 0 what goes with your half of the flat part, 1 with the other half, 2 with the upright part
    const m = Solid.shape(), plate = (a, b) => Solid.block(m, 24, a.map((v, i) => Math.min(v, b[i])), a.map((v, i) => Math.max(v, b[i])), 0.007), dot = (p, n) => { const u = n.map(Math.abs), a = u[0] ? [0, 0, 1] : [1, 0, 0], b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]; Solid.face(m, 25.2, ...Array.from({ length: 10 }, (_, i) => { const t = i / 10 * Math.PI * 2; return [0, 1, 2].map(k => p[k] + n[k] * 0.003 + (a[k] * Math.cos(t) + b[k] * Math.sin(t)) * 0.026).concat(n); })); };
    for (const s of [-1, 1]) {
      const x = s * (W / 2 + FRAME / 2), z = MID + F, out = s * size.hx;
      if (which === 0) { plate([x - 0.11, TOP - 0.01, z + 0.03], [x + 0.11, TOP + 0.014, z + 0.27]); Solid.rod(m, 24, [x - 0.11, TOP + 0.024, z + 0.024], [x + 0.11, TOP + 0.024, z + 0.024], 0.026, 12); for (const a of [-0.06, 0.06]) dot([x + a, TOP + 0.014, z + 0.17], [0, 1, 0]); }
      if (which === 2) { plate([x - 0.11, TOP + 0.045, z - 0.01], [x + 0.11, TOP + 0.30, z + 0.014]); for (const a of [-0.06, 0.06]) dot([x + a, TOP + 0.20, z + 0.014], [0, 0, 1]); }
      if (which < 2) { const w = which ? -1 : 1; plate([out - s * 0.01, -0.20, MID + w * 0.02], [out + s * 0.035, -0.07, MID + w * 0.58]); for (const a of [0.40, 0.51]) dot([out + s * 0.035, -0.135, MID + w * a], [s, 0, 0]); if (!which) Solid.rod(m, 24, [out, -0.135, MID], [out + s * 0.05, -0.135, MID], 0.055, 16); }
    }
    return m;
  }, joints = () => once('joints', () => { const all = Solid.shape(); for (const i of [0, 1, 2]) { const m = hinges(i), n = all.v.length / 9; for (const v of m.v) all.v.push(v); for (const k of m.idx) all.idx.push(k + n); } return all; });
  const sea = () => once('sea', () => { const m = Solid.shape(); Solid.flat(m, 0, -W / 2, 0, W / 2, W); return m; });
  // The lines, the letters and numbers round the edge, and a hole in the middle of each place.
  function chart(style) {
    const ink = LOOKS.seagrid[style.seagrid].ink?.[1] || [0, 0, 0], pale = ink[0] + ink[1] + ink[2] > 0.3, css = `rgb(${ink.map(v => Math.round(255 * Math.pow(Math.min(1, v), 1 / 2.2))).join()})`;
    return { key: 'sea' + css, w: 2048, h: 2048, box: [-W / 2, 0, W, W], top: -1, draw: x => {
      const k = 2048 / W, a = left; x.scale(k, k); x.translate(W / 2, 0); x.strokeStyle = x.fillStyle = css; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.globalAlpha = 0.75; x.lineWidth = 0.018; for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(a + i * U, LAB); x.lineTo(a + i * U, LAB + U * 10); x.moveTo(a, LAB + i * U); x.lineTo(a + U * 10, LAB + i * U); x.stroke(); }
      x.globalAlpha = 1; x.font = '600 0.27px Bahnschrift, "Trebuchet MS", sans-serif'; for (let i = 0; i < 10; i++) { x.fillText(String(i + 1), a + (i + 0.5) * U, LAB * 0.56); x.fillText('ABCDEFGHIJ'[i], a - LAB * 0.46, LAB + (i + 0.52) * U); }
      for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) { const X = a + (c + 0.5) * U, Y = LAB + (r + 0.5) * U; x.fillStyle = '#080a0d'; x.beginPath(); x.arc(X, Y, 0.058, 0, 7); x.fill(); x.strokeStyle = '#ffffff40'; x.lineWidth = 0.012; x.beginPath(); x.arc(X, Y, 0.062, 0.3, 2.4); x.stroke(); }
    } };
  }
  const waters = style => { const m = LOOKS.seagrid[style.seagrid]; return { id: m.ids[0], rgb: m.ink?.[0] }; };
  const ROUND = Q.axis(0, 1, 0, Math.PI), behind = p => [-p[0], p[1], 2 * MID - p[2]];
  const board = () => [{ ...HERE, shape: body(), side: 'seaframe', seed: 3 }, ...[1, -1].flatMap(s => { const at = pose(s, 0, 0, 0); return [at, { p: behind(at.p), q: Q.mul(ROUND, at.q) }]; }).map(at => ({ ...HERE, ...at, shape: sea(), of: waters, seed: 5, print: chart })), { ...HERE, shape: joints(), ink: [0.15, 0.145, 0.135], back: DARK, seed: 7 }]; // the second sea of each is the other player's, and the hinges are last

  // ---- the ships ---- Each lies along x with its bow to the left and its middle at 0, standing on the sea. There's a hole in the deck at each place it covers.
  function hull(m, l, w, deck, { bow = 0.8, stern = 0.25, keel = 0.72 } = {}) {
    const n = 40, half = l / 2, wide = t => { const a = t * l, b = l - a; return w * Math.min(1, Math.sin(Math.min(1, a / bow) * Math.PI / 2) ** 0.85, 0.62 + 0.38 * Math.sin(Math.min(1, b / stern) * Math.PI / 2)); }, side = [], lip = 0.02;
    for (let i = 0; i <= n; i++) { const t = (1 - Math.cos(i / n * Math.PI)) / 2; side.push([-half + t * l, Math.max(0.004, wide(t)), t]); }
    for (const s of [-1, 1]) { const at = m.v.length / 9, prof = [[0, keel, 0, 0.30], [deck * 0.55, 0.94, 0.25, 0.7], [deck - lip, 1, 0.1, 1], [deck, 1 - lip / w, 0.75, 1]]; side.forEach(([x, z], i) => { const a = side[Math.max(0, i - 1)], b = side[Math.min(n, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), nx = -dz / d, nz = dx / d; for (const [y, k, up, open] of prof) { const q = Math.hypot(1, up); m.v.push(x - (1 - k) * (i ? 0 : -0.06), y, z * k * s, nx / q, up / q, nz * s / q, 24, y > deck * 0.7 ? 1 : 0, open); } }); const k = prof.length; for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const p = at + i * k + j, q = p + k; s > 0 ? m.idx.push(p, q, p + 1, p + 1, q, q + 1) : m.idx.push(p, p + 1, q, p + 1, q + 1, q); } }
    const at = m.v.length / 9; for (const [x, z] of side) for (const s of [-1, 1]) m.v.push(x, deck, z * s * (1 - lip / w), 0, 1, 0, 24, 0, 1); for (let i = 0; i < n; i++) { const p = at + i * 2; m.idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
    const e = side[n], y = deck; Solid.face(m, 24, ...[[0, -e[1] * keel], [y, -e[1]], [y, e[1]], [0, e[1] * keel]].map(([h, z]) => [e[0], h, z, 1, 0, 0, 0, 0.5 + h * 3])); // the flat end of the stern
  }
  const hole = (m, x, y) => Solid.face(m, 25.2, ...Array.from({ length: 14 }, (_, i) => { const a = -i / 14 * Math.PI * 2; return [x + Math.cos(a) * 0.055, y + 0.003, Math.sin(a) * 0.055, 0, 1, 0]; }));
  const box = (m, x, z, w, d, y0, y1, r = 0.02) => Solid.block(m, 24, [x - w / 2, y0, z - d / 2], [x + w / 2, y1, z + d / 2], r);
  function gun(m, x, y, way, r = 0.085, barrels = 2) { Solid.lathe(m, 24, [[0, 0.075], [r * 0.62, 0.075], [r * 0.86, 0.055, 1], [r, 0, 0]], 20, [x, y, 0]); for (let i = 0; i < barrels; i++) { const z = (i - (barrels - 1) / 2) * 0.05; Solid.rod(m, 24, [x + way * r * 0.5, y + 0.045, z], [x + way * (r + 0.13), y + 0.062, z], 0.013, 8); } }
  const funnel = (m, x, y, h, r = 0.05) => Solid.lathe(m, 24, [[0, h - 0.02], [r * 0.72, h - 0.02], [r * 0.8, h, 1], [r, h - 0.01, 1], [r * 1.12, 0]], 20, [x, y, 0]), mast = (m, x, y, h) => Solid.rod(m, 24, [x, y, 0], [x, y + h, 0], 0.011, 8);
  const ship = i => once('ship' + i, () => {
    const m = Solid.shape(), n = FLEET[i].size, l = n * U - 0.10, at = k => (k - (n - 1) / 2) * U, mid = k => at(k) + U / 2, D = i === 3 ? 0.20 : i === 4 ? 0.12 : DECK; // at(k): the hole in place k; mid(k): between that and the next
    if (i === 0) { // the carrier: a wide flat deck with a tower at one side
      hull(m, l, 0.165, 0.11, { bow: 0.9 }); Solid.slab(m, 24, l / 2 - 0.02, 0.215, 0.095, D, 0.06, 0.01, 0.012); for (const z of [-0.155, 0.155]) for (let k = -5; k <= 5; k++) Solid.face(m, 25.2, ...[[k * 0.28 - 0.07, z - 0.007], [k * 0.28 - 0.07, z + 0.007], [k * 0.28 + 0.07, z + 0.007], [k * 0.28 + 0.07, z - 0.007]].map(([x, y]) => [x, D + 0.002, y, 0, 1, 0]));
      box(m, mid(2), -0.15, 0.34, 0.10, D - 0.01, D + 0.13); box(m, mid(2) - 0.05, -0.15, 0.16, 0.085, D + 0.12, D + 0.20); Solid.rod(m, 24, [mid(2) - 0.06, D + 0.18, -0.15], [mid(2) - 0.06, D + 0.33, -0.15], 0.011, 8); Solid.lathe(m, 24, [[0, 0.13], [0.026, 0.13], [0.035, 0]], 14, [mid(2) + 0.09, D + 0.11, -0.15]);
    } else if (i === 1) { // big guns fore and aft
      hull(m, l, 0.195, D, { bow: 1.0, stern: 0.45 }); gun(m, mid(0), D, -1, 0.10, 3); gun(m, mid(2) + 0.02, D, 1, 0.10, 3); box(m, mid(1), 0, 0.40, 0.21, D - 0.01, D + 0.09); box(m, mid(1) - 0.09, 0, 0.17, 0.16, D + 0.08, D + 0.19); funnel(m, mid(1) + 0.10, D + 0.08, 0.15, 0.055); mast(m, mid(1) - 0.09, D + 0.18, 0.17);
    } else if (i === 2) {
      hull(m, l, 0.165, D, { bow: 0.85, stern: 0.35 }); gun(m, mid(1) + 0.10, D, 1, 0.07); box(m, mid(0) + 0.02, 0, 0.36, 0.17, D - 0.01, D + 0.08); box(m, mid(0) - 0.07, 0, 0.14, 0.13, D + 0.07, D + 0.16); funnel(m, mid(0) + 0.11, D + 0.07, 0.12, 0.042); mast(m, mid(0) - 0.07, D + 0.15, 0.14); box(m, mid(1) - 0.12, 0, 0.12, 0.13, D - 0.01, D + 0.07);
    } else if (i === 3) { // the submarine: round, and low in the water, with a tower
      const r = 0.125, k = [], half = l / 2; for (let j = 0; j <= 34; j++) { const x = -half + l * (1 - Math.cos(j / 34 * Math.PI)) / 2, a = Math.min(1, (x + half) / 0.36), b = Math.min(1, (half - x) / 0.72); k.push([x, Math.max(0.002, r * Math.min(Math.sqrt(1 - (1 - a) ** 2), Math.sin(b * Math.PI / 2)))]); }
      const s = m.v.length / 9, S = 20; k.forEach(([x, w], j) => { const p = k[Math.max(0, j - 1)], q = k[Math.min(34, j + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / d, nr = (q[0] - p[0]) / d; for (let u = 0; u <= S; u++) { const t = u / S * Math.PI * 2, c = Math.cos(t), e = Math.sin(t); m.v.push(x, 0.085 + c * w, e * w, nx, c * nr, e * nr, 24, 0, 0.5 + 0.5 * Math.max(0, c)); } }); for (let j = 0; j < 34; j++) for (let u = 0; u < S; u++) { const p = s + j * (S + 1) + u, q = p + S + 1; m.idx.push(p, p + 1, q, q, p + 1, q + 1); }
      Solid.slab(m, 24, l / 2 - 0.28, 0.06, 0.16, D + 0.012, 0.05, 0.01, 0.012); box(m, mid(0) - 0.02, 0, 0.25, 0.085, D, D + 0.17, 0.035); mast(m, mid(0) - 0.05, D + 0.15, 0.16); Solid.rod(m, 24, [mid(0) + 0.03, D + 0.15, 0], [mid(0) + 0.03, D + 0.25, 0], 0.009, 8); box(m, half - 0.10, 0, 0.12, 0.30, 0.075, 0.095, 0.008); box(m, half - 0.09, 0, 0.10, 0.02, 0.02, 0.22, 0.008);
    } else { hull(m, l, 0.135, D, { bow: 0.7, stern: 0.3 }); box(m, mid(0) - 0.07, 0, 0.16, 0.14, D - 0.01, D + 0.10); box(m, mid(0) - 0.08, 0, 0.10, 0.10, D + 0.09, D + 0.16); funnel(m, mid(0) + 0.09, D, 0.14, 0.038); mast(m, mid(0) - 0.08, D + 0.15, 0.13); gun(m, at(0) - 0.16, D, -1, 0.045, 1); }
    for (let k = 0; k < n; k++) hole(m, at(k), i === 3 ? D + 0.012 : D); return m;
  });
  const deckOf = i => i === 3 ? 0.212 : i === 4 ? 0.12 : DECK, PAINT = [0.62, 0.60, 0.52], DARK = [0.010, 0.011, 0.013];
  const poseOf = (side, i, at, way, y = 0) => { const down = way % 2, k = (FLEET[i].size - 1) / 2, [x, z] = spot(at % 10 + (down ? 0 : k), Math.floor(at / 10) + (down ? k : 0)); return pose(side, x, y, z, Q.axis(0, 1, 0, -way * Math.PI / 2)); }; // way: which way its bow points, in quarter turns from pointing left: up, right, then down
  const waiting = (i, side = 1) => side < 0 ? (({ p, q }) => ({ p: behind(p), q: Q.mul(ROUND, q) }))(waiting(i)) : ({ p: [-size.hx - 0.45 - FLEET[i].size * U / 2 - [0.10, 0.32, 0.06, 0.24, 0.15][i], TABLE_Y, near - 5.6 + i * 1.05], q: Q.axis(0, 1, 0, [0.03, -0.05, 0.04, -0.02, 0.07][i]) }); // on the table beside the board, before it's put out. The other player's are the other way round
  const away = (i, at, way) => { const { p, q } = poseOf(1, i, at, way); return { p: behind(p), q: Q.mul(ROUND, q) }; }; // where the other player's ship really is: on the flat part of their side, behind the upright one
  const shipAt = (pose, i) => ({ ...pose, shape: ship(i), side: 'ships', back: DARK, seed: i * 3 + 2, glow: 0, over: true });

  // A peg: a round head on a pin, which goes down into the hole.
  const peg = () => once('peg', () => { const m = Solid.shape(), p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 2.45; p.push([Math.sin(a) * 0.118, 0.205 + Math.cos(a) * 0.105]); } p.push([0.052, 0.105], [0.044, 0.03], [0.042, -0.06], [0, -0.06]); Solid.lathe(m, 22, p, 28); return m; });
  const pegAt = (side, at, hit, y = 0, seed = at % 17 + 1) => { const [x, z] = spot(at % 10, Math.floor(at / 10)); return { ...pose(side, x, y, z, Q.axis(0, 1, 0, at * 1.7)), shape: peg(), side: hit ? 'hitpegs' : 'misspegs', seed, glow: 0, over: true }; };
  // Each player's spare pegs, strewn on the table to the right of the board as they see it: places in the order they'll be used, for hits and misses. The far player's are the other way round.
  function strewn(random) {
    const put = [], some = (n, [x, z], [w, d]) => { const got = []; for (let i = 0, gap = 0.44; got.length < n && i < 6000; i++) { if (i % 600 === 599) gap *= 0.93; const a = random() * Math.PI * 2, r = Math.sqrt(random()) * (0.75 + 0.25 * random()), p = [x + Math.cos(a) * r * w, z + Math.sin(a) * r * d, random() * Math.PI * 2]; if (put.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > gap)) { put.push(p); got.push(p); } } return got; };
    return { hit: some(17, [6.7, 4.25], [1.75, 1.0]), miss: some(56, [6.75, 1.35], [2.15, 1.75]) };
  }
  const LEAN = 0.29, loose = (side, [x, z, turn], hit, seed) => ({ p: side > 0 ? [x, TABLE_Y + 0.062, z] : behind([x, TABLE_Y + 0.062, z]), q: Q.mul(Q.axis(0, 1, 0, turn + (side > 0 ? 0 : Math.PI)), Q.axis(0, 0, 1, LEAN - Math.PI / 2)), shape: peg(), side: hit ? 'hitpegs' : 'misspegs', seed, glow: 0, over: true }); // lying on its side, on its head and the end of its pin
  const mark = () => once('mark', () => { const m = Solid.shape(), a = U / 2 - 0.02, b = a - 0.055; for (const [x0, z0, x1, z1] of [[-a, -a, a, -b], [-a, b, a, a], [-a, -b, -b, b], [b, -b, a, b]]) Solid.flat(m, 0.006, x0, z0, x1, z1); return m; });
  const markAt = (side, at) => { const [x, z] = spot(at % 10, Math.floor(at / 10)); return { ...pose(side, x, 0, z), shape: mark(), ink: [1.0, 0.55, 0.10], glow: 1, seed: 1, over: true }; };

  // ---- pictures ----
  const SHOW = [[0, 12, 0], [1, 58, 3], [2, 41, 2], [3, 27, 1], [4, 76, 0]], fleet = () => SHOW.map(([i, at, way]) => shipAt(poseOf(1, i, at, way), i));
  const sample = () => ({ list: [...board(), shipAt(poseOf(1, 2, 21, 0), 2), shipAt(poseOf(1, 4, 5, 1), 4), pegAt(1, 22, true, DECK), pegAt(1, 12, false), pegAt(-1, 82, true), pegAt(-1, 83, true), pegAt(-1, 71, false), pegAt(-1, 95, false)], eye: [-1.2, 4.6, 9.2], at: [-1.15, 0.75, 1.3], fov: 0.46 });
  const front = () => ({ list: [...board(), ...fleet(), ...[41, 42, 13, 58, 68].map(c => pegAt(1, c, true, DECK)), ...[33, 52, 64, 5, 36, 80].map(c => pegAt(1, c, false)), ...[34, 35, 36, 71, 81].map(c => pegAt(-1, c, true)), ...[12, 27, 48, 55, 63, 88, 19, 90].map(c => pegAt(-1, c, false))], eye: [5.4, 8.2, 14.6], at: [-0.25, 1.75, 2.6], fov: 0.36 });
  let room = false; // whether there has to be room beside it for ships that are waiting
  const corners = () => [-1, 1].flatMap(s => [[s * size.hx, high + 0.55, MID], [s * size.hx, TABLE_Y, near + 0.45], ...(room ? [[s * (size.hx + 4.0), TABLE_Y, near - 1]] : [])]);
  return { size, U, pitch: [0.74, 0.50], upright: true, leaves, hinges, corners, sample, front, board, under, square, ship, shipAt, poseOf, waiting, away, strewn, loose, pegAt, markAt, deckOf, near, high, MID, FRONT: front_, set room(v) { room = v; }, get room() { return room; } };
})();
