// The dominoes: their shape, for table3d.js to draw, and where they go on the table. Units are the same as the dice.
//
// Each one is a rounded slab with its spots drilled into it, a line cut across the middle and a steel pin, as on a real set.
// It lies along z with its first number at the far end and faces up; its middle is the middle of the slab.
const BONE = { w: 0.64, l: 1.28, h: 0.22 };

const Bones = (() => {
  const BODY = 24, SPOT = 25, STEEL = 26, FLAT = 22, { w, l, h } = BONE, TOP = h / 2, BORDER = 0.07, CELL = (w - 2 * BORDER) / 3, LINE = 0.018, HOLE = 0.056;
  const shape = () => ({ v: [], idx: [] }), less = 0.006; // a hair smaller than the space it takes, so two that touch have a join between them
  // Corners: [x, y, z, nx, ny, nz, how much of an edge it is, how open to the light it is], in either order.
  function face(m, kind, ...pts) {
    const s = m.v.length / 9, [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const out = (u[1] * v[2] - u[2] * v[1]) * (a[3] + c[3]) + (u[2] * v[0] - u[0] * v[2]) * (a[4] + c[4]) + (u[0] * v[1] - u[1] * v[0]) * (a[5] + c[5]) >= 0;
    for (const p of pts) m.v.push(p[0], p[1], p[2], p[3], p[4], p[5], kind, p[6] ?? 0, p[7] ?? 1);
    for (let i = 1; i < pts.length - 1; i++) out ? m.idx.push(s, s + i, s + i + 1) : m.idx.push(s, s + i + 1, s + i);
  }
  const SPOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 1, 2, 6, 7, 8]]; // which of nine places, three rows of three along each half

  // Points round the edge, each with the way it faces: straight sides with every line of the grid on them, and round corners.
  function outline(hx, hz, r, xs, zs, steps = 4) {
    const out = [], corner = (x, z, from) => { for (let i = 0; i <= steps; i++) { const a = (from + i / steps) * Math.PI / 2; out.push([x + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } };
    corner(hx - r, hz - r, 0); for (const x of [...xs].reverse()) if (Math.abs(x) < hx - r) out.push([x, hz, 0, 1]);
    corner(-hx + r, hz - r, 1); for (const z of [...zs].reverse()) if (Math.abs(z) < hz - r) out.push([-hx, z, -1, 0]);
    corner(-hx + r, -hz + r, 2); for (const x of xs) if (Math.abs(x) < hx - r) out.push([x, -hz, 0, -1]);
    corner(hx - r, -hz + r, 3); for (const z of zs) if (Math.abs(z) < hz - r) out.push([hx, z, 1, 0]);
    return out;
  }
  function tile([a, b]) {
    const m = shape(), hx = w / 2 - less, hz = l / 2 - less, R = 0.035, ix = w / 2 - BORDER, iz = l / 2 - BORDER;
    const xs = [0, 1, 2, 3].map(i => -ix + i * CELL), far = [0, 1, 2, 3].map(i => iz - (3 - i) * CELL), zs = [...far.map(z => -z).reverse(), -LINE, 0, LINE, ...far], edge = outline(hx, hz, 0.075, xs, zs);
    const flat = (x0, z0, x1, z1) => { if (x1 - x0 > 1e-5 && z1 - z0 > 1e-5) face(m, BODY, [x0, TOP, z0, 0, 1, 0], [x0, TOP, z1, 0, 1, 0], [x1, TOP, z1, 0, 1, 0], [x1, TOP, z0, 0, 1, 0]); };
    const clamp = (v, k) => Math.max(-k, Math.min(k, v)), arc = [0, 1, 2, 3].map(i => { const t = i / 3 * Math.PI / 2; return [R * (1 - Math.sin(t)), TOP - R + R * Math.cos(t), Math.sin(t), Math.cos(t), i === 1 || i === 2 ? 1 : 0.3]; });
    const rings = [...arc, ...[...arc].reverse().map(([i, y, o, u, e]) => [i, -y, o, -u, e])], at = (p, [i, y, o, u, e]) => [p[0] - p[2] * i, y, p[1] - p[3] * i, p[2] * o, u, p[3] * o, e, 1];
    edge.forEach((p, i) => {
      const q = edge[(i + 1) % edge.length], P = at(p, rings[0]), S = at(q, rings[0]), c = [clamp(p[0], ix), TOP, clamp(p[1], iz), 0, 1, 0], d = [clamp(q[0], ix), TOP, clamp(q[1], iz), 0, 1, 0];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6) return;
      face(m, BODY, P, S, d, c);
      for (let k = 0; k < rings.length - 1; k++) face(m, BODY, at(p, rings[k]), at(q, rings[k]), at(q, rings[k + 1]), at(p, rings[k + 1]));
      face(m, BODY, at(p, rings.at(-1)), at(q, rings.at(-1)), [0, -TOP, 0, 0, -1, 0]);
    });
    for (const [side, n] of [[-1, a], [1, b]]) {
      const lo = Math.min(side * LINE, side * far[0]), hi = Math.max(side * LINE, side * far[0]); for (let c = 0; c < 3; c++) flat(xs[c], lo, xs[c + 1], hi);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const x = xs[c] + CELL / 2, z = side * (far[r] + CELL / 2); if (!SPOTS[n].includes(n === 6 ? c * 3 + r : r * 3 + c)) { flat(x - CELL / 2, z - CELL / 2, x + CELL / 2, z + CELL / 2); continue; }
        const SIDES = 24, bowl = [[1, 0, 0.62, 0.85], [0.86, 0.46, 0.50, 0.70], [0.62, 0.76, 0.34, 0.74], [0.30, 0.95, 0.16, 0.82]].map(([k, deep, lean, open]) => [HOLE * k, TOP - 0.030 * deep, -lean, Math.sqrt(1 - lean * lean), open]);
        for (let i = 0; i < SIDES; i++) {
          const [p, q] = [i, i + 1].map(k => { const t = k / SIDES * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), f = CELL / 2 / Math.max(Math.abs(c), Math.abs(s)); return { c, s, x: x + c * f, z: z + s * f }; });
          face(m, BODY, [x + p.c * HOLE, TOP, z + p.s * HOLE, 0, 1, 0], [p.x, TOP, p.z, 0, 1, 0], [q.x, TOP, q.z, 0, 1, 0], [x + q.c * HOLE, TOP, z + q.s * HOLE, 0, 1, 0]);
          face(m, BODY, ...[[p, HOLE * 1.03], [p, 0], [q, 0], [q, HOLE * 1.03]].map(([k, r]) => r ? [x + k.c * r, TOP - 0.0012, z + k.s * r, 0, 1, 0] : [x + (k.x - x) * 1.06, TOP - 0.0012, z + (k.z - z) * 1.06, 0, 1, 0])); // a lining, so nothing shows through the joins
          const on = (k, b) => [x + k.c * b[0], b[1], z + k.s * b[0], k.c * b[2], b[3], k.s * b[2], 0, b[4]];
          for (let k = 0; k < 3; k++) face(m, SPOT, on(p, bowl[k]), on(q, bowl[k]), on(q, bowl[k + 1]), on(p, bowl[k + 1]));
          face(m, SPOT, on(p, bowl[3]), on(q, bowl[3]), [x, TOP - 0.030, z, 0, 1, 0, 0, 0.84]);
        }
      }
    }
    for (const s of [-1, 1]) { face(m, SPOT, [-ix, TOP, s * LINE, 0, 0.98, -s * 0.2, 0, 0.6], [ix, TOP, s * LINE, 0, 0.98, -s * 0.2, 0, 0.6], [ix, TOP - 0.016, 0, 0, 0.98, -s * 0.2, 0, 0.4], [-ix, TOP - 0.016, 0, 0, 0.98, -s * 0.2, 0, 0.4]); face(m, BODY, [s * ix, TOP, -LINE, -s, 0, 0], [s * ix, TOP, LINE, -s, 0, 0], [s * ix, TOP - 0.016, 0, -s, 0, 0]); }
    const dome = [[0.046, -0.004, 0.8], [0.038, 0.008, 0.6], [0.022, 0.014, 0.3]].map(([r, y, n]) => [r, TOP + y, n, Math.sqrt(1 - n * n)]);
    for (let i = 0; i < 16; i++) {
      const [p, q] = [i, i + 1].map(k => [Math.cos(k / 8 * Math.PI), Math.sin(k / 8 * Math.PI)]), on = (k, d) => [k[0] * d[0], d[1], k[1] * d[0], k[0] * d[2], d[3], k[1] * d[2]];
      for (let k = 0; k < 2; k++) face(m, STEEL, on(p, dome[k]), on(q, dome[k]), on(q, dome[k + 1]), on(p, dome[k + 1])); face(m, STEEL, on(p, dome[2]), on(q, dome[2]), [0, TOP + 0.016, 0, 0, 1, 0]);
    }
    return m;
  }
  // A line round a place where one can go, to lie on the table. Its middle is the middle of the space.
  function slot() {
    const m = shape(), a = outline(w / 2 - 0.02, l / 2 - 0.02, 0.07, [], []), b = outline(w / 2 - 0.065, l / 2 - 0.065, 0.035, [], []);
    a.forEach((p, i) => { const n = (i + 1) % a.length, up = q => [q[0], 0, q[1], 0, 1, 0]; face(m, FLAT, up(p), up(a[n]), up(b[n]), up(b[i])); });
    return m;
  }

  // ---- where the line goes ----
  // Works in units of a domino's width. `list` is the line in the order it was played, as in domino-rules.js; `spin` is which of them
  // has an arm on all four sides, or -1; `inline` is for Matador, where doubles aren't turned across the line. Each arm goes straight until
  // it's near the edge, then bends round and comes back. Gives back the middle of each, and the way its first number to its second points.
  const ROOMS = [[0, 0], [0, 0, 1], [0.9, 0.4], [0.9, 0.4, 1], [2.4, 1.0, 1], [60, 60, 1]], TIGHT = [[0, 0], [0.9, 0.4], [0, 0, 1], [0.9, 0.4, 1], [2.4, 1.0, 1], [60, 60, 1]]; // how much further it may go if it has to, and whether it can take what's kept for another arm
  const WIDE = 9.3, DEEP = 5.6, APART = 0.16, NUDGE = 0.22; // how far it can reach each way; the least between two that don't touch; how much a corner steps out, to leave room for doubles in the next row
  // When it runs out of room it's laid out again with other bends, as you'd nudge a real one along.
  function line(list, spin = -1, inline = false, more = 0) { // more: how much further it can reach each way, on a bigger table
    let best = null, least = 1e9;
    for (let v = 0; v < 96 && least > 0; v++) { if (v === 32 && least < 50) break; // past 32 it looks further ahead, which is only worth it if an arm has wound itself into a corner
      const x = lay(list, spin, inline, v, WIDE + more); if (x.over < least - 0.01) { least = x.over; best = x.out; } }
    return best;
  }
  function lay(list, spin, inline, v, wide) { // `v`: which way each arm bends first, as bits, and whether the arms above and below get space kept for them
    const flip = arm => v >> [0, 4, 1, 2][arm] & 1 ? -1 : 1;
    const twin = m => !inline && DominoRules.DOUBLE[m.t], out = list.map(() => null); if (!list.length) return { out, over: 0 };
    const boxes = [], ends = []; // what's taken, and where each arm has got to
    const put = (i, x, z, dx, dz, hx, hz) => { out[i] = { x, z, dx, dz }; boxes.push({ x, z, hx, hz }); return boxes.at(-1); };
    const first = spin >= 0 ? spin : 0, across = twin(list[first]), box = across ? put(first, 0, 0, 0, 1, 0.5, 1) : put(first, 0, 0, 1, 0, 1, 0.5), reach = box.hx;
    ends[0] = { x: reach, z: 0, hx: 1, hz: 0, on: box, side: 1 }; ends[1] = { x: -reach, z: 0, hx: -1, hz: 0, on: box, side: -1 };
    if (spin >= 0) { ends[2] = { x: 0, z: 1, hx: 0, hz: 1, on: box, side: -1 }; ends[3] = { x: 0, z: -1, hx: 0, hz: -1, on: box, side: 1 }; }
    const hits = (b, on, room) => boxes.some(o => o !== on && Math.abs(o.x - b.x) < o.hx + b.hx + APART && Math.abs(o.z - b.z) < o.hz + b.hz + APART) || Math.abs(b.x) + b.hx > wide + room[0] || Math.abs(b.z) + b.hz > DEEP + room[1];
    const ways = (e, double) => {
      const straight = () => { const len = double ? 1 : 2, f = len / 2; return { x: e.x + e.hx * f, z: e.z + e.hz * f, hx: double ? (e.hx ? 0.5 : 1) : e.hx ? 1 : 0.5, hz: double ? (e.hx ? 1 : 0.5) : e.hx ? 0.5 : 1, dx: double ? e.hz : e.hx, dz: double ? e.hx : e.hz, end: { ...e, x: e.x + e.hx * len, z: e.z + e.hz * len } }; };
      const bend = (tx, tz) => { const x = e.x + e.hx * 0.5 + tx * NUDGE, z = e.z + e.hz * 0.5 + tz * NUDGE; return { x: x + tx * 0.5, z: z + tz * 0.5, hx: tx ? 1 : 0.5, hz: tx ? 0.5 : 1, dx: tx, dz: tz, end: { x: x + tx * 1.5, z: z + tz * 1.5, hx: tx, hz: tz, side: tx ? -tx : e.hx ? -e.hx : e.side, turned: true, down: tz || e.hz } }; };
      const go = e.hx ? [straight(), ...(d => [bend(0, d), bend(0, -d)])(e.down || (e.arm === 0 || e.arm === 2 ? 1 : -1) * flip(e.arm))] : e.turned ? [bend(e.side, 0), straight(), bend(-e.side, 0)] : [straight(), bend(e.side * flip(e.arm), 0), bend(-e.side * flip(e.arm), 0)];
      return go;
    };
    const ahead = e => ({ x: e.x + e.hx * 0.5, z: e.z + e.hz * 0.5, hx: 0.5, hz: 0.5 }); // the space the next one will need
    const column = o => ({ x: o.x, z: o.z + o.hz * 1.6, hx: 0.6, hz: 1.6 }); // and what the arms above and below need to get started
    function good(way, e, arm, room, deep) {
      if (hits(way, e.on, room) || hits(ahead(way.end), null, room)) return false;
      if (ends.some((o, k) => o && k !== arm && (b => Math.abs(b.x - way.x) < b.hx + way.hx && Math.abs(b.z - way.z) < b.hz + way.hz)(k > 1 && !o.turned && !room[2] ? column(o) : ahead(o)))) return false; // in another arm's way
      if (!deep) return true; boxes.push(way); const next = { ...way.end, arm, on: way }, ok = ways(next, false).some(n => good(n, next, arm, room, deep - 1)); boxes.pop(); return ok;
    }
    function add(i, arm, f) {
      const e = { ...ends[arm], arm }, list_ = ways(e, twin(list[i])); let way = null;
      for (const room of v & 8 ? TIGHT : ROOMS) if (way = list_.find(x => good(x, e, arm, room, v < 32 ? 2 : v < 64 ? 5 : 8))) break;
      way ??= list_.find(x => !hits(x, e.on, [60, 60])) || list_[0]; const b = put(i, way.x, way.z, f ? -way.dx : way.dx, f ? -way.dz : way.dz, way.hx, way.hz); ends[arm] = { ...way.end, on: b };
    }
    if (spin > 0) { // what was there before the double now all leads off to one side of it
      const arm = list[spin].arm, mine = [], other = []; for (let i = 1; i < spin; i++) (list[i].arm === arm ? mine : other).push(i);
      const to = arm ? 0 : 1; for (const i of mine.reverse()) add(i, to, !list[i].f); add(0, to, arm === 0); for (const i of other) add(i, to, list[i].f);
    }
    for (let i = Math.max(1, spin + 1); i < list.length; i++) add(i, list[i].arm, list[i].f);
    return { out, over: Math.max(0, ...boxes.map(b => Math.max(Math.abs(b.x) + b.hx - wide, Math.abs(b.z) + b.hz - DEEP))) + 50 * boxes.filter((a, i) => boxes.some((b, j) => j < i && Math.abs(a.x - b.x) < a.hx + b.hx - 0.01 && Math.abs(a.z - b.z) < a.hz + b.hz - 0.01)).length };
  }
  return { tile, slot, line };
})();
