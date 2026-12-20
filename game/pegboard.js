// The boards and pegs for Peg Solitaire: their sizes, and their shapes for table3d.js to draw. Units are the same as the dice.
//
// A board is a thick slab cut to follow its holes, with rounded corners and edges, and a hole drilled for each peg.
const PEG = { gap: 0.95, top: 0.14, hole: 0.155, deep: 0.30, border: 0.64, head: 0.225, z: 0.42, tall: 0.66 }; // between holes; the board's top; a hole; from the last holes to the edge; a peg's head; where the board's middle is; how far a peg stands above it

const Pegboard = (() => {
  const KIND = 23, PIN = 22, ROUND = 0.075, FILLET = 0.34, STEP = 0.09, HALF = 0.28; // FILLET softens the inside corners; HALF is half the square round each hole that's drilled separately
  const shape = () => ({ v: [], idx: [] });
  // Corners: [x, y, z, nx, ny, nz, how much of an edge it is, how open to the light it is], anticlockwise from the side you see.
  function face(m, kind, ...pts) { const s = m.v.length / 9; for (const p of pts) m.v.push(p[0], p[1], p[2], p[3], p[4], p[5], kind, p[6] ?? 0, p[7] ?? 1); for (let i = 1; i < pts.length - 1; i++) m.idx.push(s, s + i, s + i + 1); }
  const toLine = (x, z, [a, b, c, d]) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - u * t, z - b - v * t); };

  // Where everything is on this board: its holes, how far it reaches, and two boxes that cover most of it.
  const plans = {};
  function plan(name) {
    if (plans[name]) return plans[name];
    const b = PegRules.BOARDS[name], holes = b.holes.map(([x, z]) => [x * PEG.gap, z * PEG.gap + PEG.z]), hx = Math.max(...holes.map(p => p[0])) + PEG.border, hz = Math.max(...holes.map(p => p[1])) - PEG.z + PEG.border;
    const rows = [...new Set(holes.map(p => p[1].toFixed(3)))].map(Number).map(z => ({ z, l: Math.min(...holes.filter(p => Math.abs(p[1] - z) < 0.01).map(p => p[0])), r: Math.max(...holes.filter(p => Math.abs(p[1] - z) < 0.01).map(p => p[0])) }));
    const boxes = rows.flatMap((_, i) => rows.slice(i).map((__, k) => { const s = rows.slice(i, i + k + 1); return [Math.max(...s.map(r => r.l)), s[0].z, Math.min(...s.map(r => r.r)), s.at(-1).z]; })).filter(r => r[2] >= r[0]);
    const inside = r => ([x, z]) => x > r[0] - 0.01 && x < r[2] + 0.01 && z > r[1] - 0.01 && z < r[3] + 0.01, best = (list, from) => list.reduce((a, r) => { const n = from.filter(inside(r)).length; return n > a.n ? { n, r } : a; }, { n: -1 }).r;
    const one = best(boxes, holes), rest = holes.filter(p => !inside(one)(p)), two = rest.length ? best(boxes, rest) : one, pad = PEG.border - RIM;
    const tray = r => ({ x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, hx: (r[2] - r[0]) / 2 + pad, hz: (r[3] - r[1]) / 2 + pad });
    return plans[name] = { holes, hx, hz, trays: [tray(one), tray(two)], loose: rest.filter(p => !inside(two)(p)), jumps: b.jumps };
  }

  // Lines across and down the board, close together, with one along every side of the squares round the holes.
  function lines(values, lo, hi) {
    const all = [lo, hi, ...values.flatMap(v => [v - HALF, v + HALF])].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-4), out = [];
    all.forEach((v, i) => { const n = i ? Math.ceil((v - all[i - 1]) / STEP) : 1; for (let k = 1; k <= n; k++) out.push(i ? all[i - 1] + (v - all[i - 1]) * k / n : v); });
    return out;
  }
  // Follows the line where `f` is `level` through the squares of a grid. `each` gets every piece of the inside, and where the line crosses it.
  function trace(X, Z, f, level, each) {
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
      const c = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], v = c.map(([a, b]) => f[a][b] - level); if (v.every(x => x < 0)) continue;
      const pts = []; let out = null, back = null;
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4, p = [X[c[k][0]], Z[c[k][1]]], q = [X[c[n][0]], Z[c[n][1]]]; if (v[k] >= 0) pts.push(p);
        if (v[k] >= 0 !== v[n] >= 0) { const t = v[k] / (v[k] - v[n]), at = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; pts.push(at); if (v[k] >= 0) out = at; else back = at; }
      }
      each(pts, out && back ? [out, back] : null, i, j);
    }
  }

  function board(name) {
    const { holes, hx, hz } = plan(name), b = PegRules.BOARDS[name], m = shape(), near = b.beside, next = holes.map(() => new Set()); near.forEach(([i, j]) => { next[i].add(j); next[j].add(i); });
    // It's drawn round these: the space between every three or four holes that touch, and the line between any two.
    const cells = [], used = new Set(), add = list => { const n = list.map(i => holes[i]); cells.push(n.map((p, i) => [...p, ...n[(i + 1) % n.length]])); list.forEach((p, i) => used.add([p, list[(i + 1) % list.length]].sort((x, y) => x - y).join())); };
    near.forEach(([i, j]) => { for (const k of next[j]) {
      if (b.slant) { if (k > i && next[i].has(k) && j < k) add([i, j, k]); continue; }
      const l = holes.findIndex(p => Math.hypot(p[0] - holes[i][0] - holes[k][0] + holes[j][0], p[1] - holes[i][1] - holes[k][1] + holes[j][1]) < 0.01); // the fourth corner of a square
      if (l >= 0 && holes[j][0] > holes[i][0] + 0.1 && holes[k][1] > holes[j][1] + 0.1 && next[i].has(l)) add([i, j, k, l]);
    } });
    const links = near.filter(p => !used.has([...p].sort((x, y) => x - y).join())).map(([i, j]) => [...holes[i], ...holes[j]]);
    const within = (x, z, c) => { let s = 0; for (const [a, d, e, g] of c) { const w = (e - a) * (z - d) - (g - d) * (x - a); if (Math.abs(w) < 1e-9) continue; if (s && Math.sign(w) !== s) return false; s = Math.sign(w); } return true; };
    const away = (x, z) => { let d = 1e9; for (const c of cells) { if (within(x, z, c)) return 0; for (const l of c) d = Math.min(d, toLine(x, z, l)); } for (const l of links) d = Math.min(d, toLine(x, z, l)); return d; };
    const wide = FILLET + 0.2, X = lines(holes.map(p => p[0]), -hx - wide, hx + wide), Z = lines(holes.map(p => p[1]), PEG.z - hz - wide, PEG.z + hz + wide);
    // Going a bit further out than the edge and then back in rounds off the inside corners.
    const D = X.map(x => Z.map(z => away(x, z))), rim = []; trace(X, Z, D.map(r => r.map(d => -d)), -PEG.border - FILLET, (_, line) => { if (line) rim.push([...line[0], ...line[1]]); });
    const depth = (x, z) => { let d = 1e9; for (const l of rim) { if (Math.min(Math.abs(l[0] - x), Math.abs(l[1] - z)) > d + 0.2) continue; d = Math.min(d, toLine(x, z, l)); } return d - FILLET; };
    const F = X.map((x, i) => Z.map((z, j) => D[i][j] < 0.2 ? 1 : D[i][j] > PEG.border + FILLET ? PEG.border - D[i][j] : depth(x, z)));
    const ends = X.map(x => holes.some(p => Math.abs(x - p[0]) < HALF)), top = PEG.top, side = new Map(); // `ends` skips looking for holes where there are none
    const outward = ([x, z]) => { const k = `${x.toFixed(4)},${z.toFixed(4)}`; if (!side.has(k)) { const h = 0.05, a = depth(x - h, z) - depth(x + h, z), c = depth(x, z - h) - depth(x, z + h), l = Math.hypot(a, c) || 1; side.set(k, [a / l, c / l]); } return side.get(k); };
    const edge = [0, 1, 2, 3, 4].map(i => { const a = i / 4 * Math.PI / 2; return [ROUND * Math.sin(a), top - ROUND + ROUND * Math.cos(a), Math.sin(a), Math.cos(a), i && i < 4 ? 1 : 0.25]; }); edge.push([ROUND, TABLE_Y + 0.04, 1, 0, 0.25], [ROUND - 0.04, TABLE_Y, 0.7, -0.7, 0]);
    trace(X, Z, F, ROUND, (pts, line, i, j) => {
      const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; if ((ends[i] || ends[i + 1]) && holes.some(p => Math.abs(x - p[0]) < HALF && Math.abs(z - p[1]) < HALF)) return;
      face(m, KIND, ...pts.map(([a, c]) => [a, top, c, 0, 1, 0]));
      if (line) { const at = (p, e) => { const n = outward(p); return [p[0] + n[0] * e[0], e[1], p[1] + n[1] * e[0], n[0] * e[2], e[3], n[1] * e[2], e[4]]; }; for (let k = 0; k < edge.length - 1; k++) face(m, KIND, at(line[0], edge[k]), at(line[0], edge[k + 1]), at(line[1], edge[k + 1]), at(line[1], edge[k])); }
    });
    // The holes: each is a square with a round hole in it, whose edge is rubbed smooth.
    const SIDES = 32, LIP = 0.035, R = PEG.hole + LIP, lip = [0, 1, 2, 3].map(i => { const a = i / 3 * Math.PI / 2; return [R - LIP * Math.sin(a), top - LIP * (1 - Math.cos(a)), -Math.sin(a), Math.cos(a), i === 1 || i === 2 ? 1 : 0.3, 1 - i * 0.1]; }); lip.push([PEG.hole, top - PEG.deep * 0.5, -1, 0, 0, 0.25], [PEG.hole, top - PEG.deep, -1, 0, 0, 0.02]);
    for (const [x, z] of holes) for (let i = 0; i < SIDES; i++) {
      const [a, e] = [i, i + 1].map(k => { const t = -k / SIDES * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), far = HALF / Math.max(Math.abs(c), Math.abs(s)); return { c, s, x: x + c * far, z: z + s * far }; }); // going anticlockwise, seen from above
      face(m, KIND, [x + a.c * R, top, z + a.s * R, 0, 1, 0], [a.x, top, a.z, 0, 1, 0], [e.x, top, e.z, 0, 1, 0], [x + e.c * R, top, z + e.s * R, 0, 1, 0]);
      const at = (k, p) => [x + k.c * p[0], p[1], z + k.s * p[0], k.c * p[2], p[3], k.s * p[2], p[4], p[5]];
      for (let k = 0; k < lip.length - 1; k++) face(m, KIND, at(a, lip[k + 1]), at(a, lip[k]), at(e, lip[k]), at(e, lip[k + 1]));
      face(m, KIND, [x, top - PEG.deep, z, 0, 1, 0, 0, 0.02], [x + a.c * PEG.hole, top - PEG.deep, z + a.s * PEG.hole, 0, 1, 0, 0, 0.02], [x + e.c * PEG.hole, top - PEG.deep, z + e.s * PEG.hole, 0, 1, 0, 0, 0.02]);
    }
    return m;
  }

  // A turned peg: a pin that goes in the hole, a collar that rests on the board, a waist and a round head. Its bottom is the collar's.
  function peg() {
    const m = shape(), prof = [], sides = 40, y0 = PEG.tall - PEG.head, put = (r, y, open = 1) => prof.push([r, y, open]);
    put(0, -0.270); for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; put(0.085 + 0.030 * Math.sin(a), -0.240 - 0.030 * Math.cos(a)); }
    put(0.122, -0.06, 0.6); put(0.122, 0.0, 0.45);
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; put(0.150 + 0.036 * Math.sin(a), 0.036 - 0.036 * Math.cos(a), i < 6 ? 0.9 : 0.7); } // the collar
    for (let i = 1; i <= 6; i++) { const t = i / 7; put(0.150 - 0.062 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) + 0.010 * t, 0.072 + t * 0.165, 0.62); } // the waist
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.135 + 0.865 * i / 20); put(PEG.head * Math.sin(a), y0 - PEG.head * Math.cos(a), i < 3 ? 0.65 + i * 0.1 : 1); } // the head
    const nor = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], c = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; }); nor[0] = [0, -1]; nor[nor.length - 1] = [0, 1];
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); prof.forEach((p, i) => m.v.push(p[0] * c, p[1], p[0] * s, nor[i][0] * c, nor[i][1], nor[i][0] * s, PIN, i > 9 && i < 15 ? 0.7 : 0.12, p[2])); }
    const k = prof.length; for (let j = 0; j < sides; j++) for (let i = 0; i < k - 1; i++) { const a = j * k + i; m.idx.push(a, a + 1, a + k, a + 1, a + k + 1, a + k); }
    return m;
  }

  // A ring painted round a hole. Its middle is the hole's.
  function ring() {
    const m = shape(), R = [0.205, 0.262], y = PEG.top + 0.003;
    for (let i = 0; i < 48; i++) { const [a, e] = [i, i + 1].map(k => { const t = -k / 48 * 2 * Math.PI; return [Math.cos(t), Math.sin(t)]; }); face(m, PIN, [a[0] * R[0], y, a[1] * R[0], 0, 1, 0], [a[0] * R[1], y, a[1] * R[1], 0, 1, 0], [e[0] * R[1], y, e[1] * R[1], 0, 1, 0], [e[0] * R[0], y, e[1] * R[0], 0, 1, 0]); }
    return m;
  }
  return { plan, board, peg, ring };
})();
