// Shapes for the Newton's cradle that's always on the table.
// Each returns { v, idx } in table3d.js's scenery layout:
// position, normal, then the material number and two spare values.
const Props = (() => {
  const CHROME = 3, BLACK = 4, LINE = 5;
  const V = {
    add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  };
  const shape = () => ({ v: [], idx: [] });
  const point = (s, p, n, m) => s.v.push(...p, ...n, m, 0, 0);
  function grid(s, start, rows, cols) {
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
      const a = start + i * cols + j; s.idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
  }

  function tube(s, pts, r, m, closed = false) {
    const start = s.v.length / 9, n = pts.length, sides = 12;
    let side = null;
    for (let i = 0; i < n + (closed ? 1 : 0); i++) {
      const at = k => closed ? pts[(k + n) % n] : pts[Math.max(0, Math.min(n - 1, k))];
      const t = V.norm(V.add(at(i + 1), at(i - 1), -1));
      side ??= V.norm(V.cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      side = V.norm(V.add(side, t, -V.dot(side, t))); // carried along, so the tube never twists
      const up = V.cross(t, side);
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * Math.PI * 2, d = V.add(side.map(x => x * Math.cos(a)), up, Math.sin(a));
        point(s, V.add(at(i), d, r), d, m);
      }
    }
    grid(s, start, n + (closed ? 1 : 0), sides + 1);
  }
  function ball(s, c, r, m, squash = 1, n = 28) {
    const start = s.v.length / 9;
    for (let i = 0; i <= n / 2; i++) for (let j = 0; j <= n; j++) {
      const a = i / (n / 2) * Math.PI, b = j / n * Math.PI * 2, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      point(s, [c[0] + d[0] * r, c[1] + d[1] * r * squash, c[2] + d[2] * r], V.norm([d[0], d[1] / squash, d[2]]), m);
    }
    grid(s, start, n / 2 + 1, n + 1);
  }
  function slab(s, c, half, r, m) { // a box with rounded edges
    const core = half.map(h => h - r), band = [];
    for (let i = 0; i <= 6; i++) band.push(Math.tan((i / 6 - 1) * Math.PI / 4));
    const line = h => [...band.map(b => -h + b * r), ...band.map(b => h - b * r).reverse()];
    for (let ax = 0; ax < 3; ax++) for (const e of [-1, 1]) {
      const b = (ax + 1) % 3, d = (ax + 2) % 3, A = line(core[b]), D = line(core[d]), start = s.v.length / 9;
      for (const x of A) for (const y of D) {
        const p = [0, 0, 0]; p[ax] = e * half[ax]; p[b] = x; p[d] = y;
        const k = p.map((q, i) => Math.max(-core[i], Math.min(core[i], q))), n = V.norm(V.add(p, k, -1));
        point(s, V.add(V.add(c, k), n, r), n, m);
      }
      grid(s, start, A.length, D.length);
    }
  }

  // ---- Newton's cradle ---- Michael's own one, measured in millimetres: `size` makes them table3d.js's units, at the same scale as the mug and the games.
  const CRADLE = { size: CARDTABLE.K / 365, base: [178, 12, 115], high: 160, wide: 155, rail: 46, wire: 2.3, ball: 10, gap: 10 }; // high and wide: the frame, over the base; rail: how far each side of it is from the middle; ball: half a ball; gap: how far off the base they hang
  CRADLE.pivot = CRADLE.base[1] + CRADLE.high - CRADLE.wire; CRADLE.drop = CRADLE.pivot - CRADLE.base[1] - CRADLE.gap - CRADLE.ball;
  function cradleFrame() {
    const s = shape(), W = CRADLE.wide / 2 - CRADLE.wire, r = 15, [bw, bh, bd] = CRADLE.base, foot = bh - 2;
    slab(s, [0, bh / 2, 0], [bw / 2, bh / 2, bd / 2], 3.5, BLACK);
    for (const z of [-CRADLE.rail, CRADLE.rail]) {
      const p = [[-W, foot, z]];
      for (const [cx, from] of [[-W + r, Math.PI], [W - r, Math.PI / 2]]) for (let i = 0; i <= 10; i++) {
        const a = from - i / 10 * Math.PI / 2; p.push([cx + Math.cos(a) * r, CRADLE.pivot - r + Math.sin(a) * r, z]);
      }
      p.push([W, foot, z]);
      tube(s, p, CRADLE.wire, CHROME);
    }
    return s;
  }
  // The ball, with a little steel tube on top of it. The line comes down from one side of the frame, goes through the tube, and up to the other.
  function cradleBall() { // origin at the pivot
    const s = shape(), top = -CRADLE.drop + CRADLE.ball + 0.75, half = 2.5, r = 1.35;
    ball(s, [0, -CRADLE.drop, 0], CRADLE.ball, CHROME, 1, 40);
    for (let i = 7; i < s.v.length; i += 9) s.v[i] = 1; // so table3d.js knows it's round, not a rod
    tube(s, [[0, top, -half], [0, top, half]], r, CHROME);
    for (const z of [-1, 1]) { // its open ends
      const start = s.v.length / 9; for (const [q, m] of [[r, CHROME], [r * 0.66, CHROME], [r * 0.66, BLACK], [0, BLACK]]) for (let j = 0; j <= 12; j++) { const a = j / 12 * Math.PI * 2 * z; point(s, [Math.cos(a) * q, top + Math.sin(a) * q, z * half], [0, 0, z], m); } grid(s, start, 4, 13);
      tube(s, [[0, 0, z * CRADLE.rail], [0, top, z * half]], 0.28, LINE);
    }
    return s;
  }

  const small = make => () => { const s = make(); for (let i = 0; i < s.v.length; i += 9) for (const k of [0, 1, 2]) s.v[i + k] *= CRADLE.size; return s; };
  return { CRADLE, cradleFrame: small(cradleFrame), cradleBall: small(cradleBall) };
})();
