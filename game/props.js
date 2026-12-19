// Shapes for the things lying around the table: a Newton's cradle, a pair of glasses and,
// on grass, some daisies. Each returns { v, idx } in table3d.js's scenery layout:
// position, normal, then the material number and two spare values.
const Props = (() => {
  const CHROME = 3, BLACK = 4, CORD = 5, SHELL = 6, LENS = 7, PETAL = 8, POLLEN = 9;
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

  // ---- Newton's cradle: balls hang from `PIVOT` high, between two rails ----
  const CRADLE = { pivot: 2.85, drop: 1.85, rail: 0.95, ball: 0.36 };
  function cradleFrame() {
    const s = shape(), W = 1.85, r = 0.4;
    slab(s, [0, 0.13, 0], [2.1, 0.13, 1.2], 0.06, BLACK);
    for (const z of [-CRADLE.rail, CRADLE.rail]) {
      const p = [[-W, 0.2, z]];
      for (const [cx, from] of [[-W + r, Math.PI], [W - r, Math.PI / 2]]) for (let i = 0; i <= 10; i++) {
        const a = from - i / 10 * Math.PI / 2; p.push([cx + Math.cos(a) * r, CRADLE.pivot - r + Math.sin(a) * r, z]);
      }
      p.push([W, 0.2, z]);
      tube(s, p, 0.06, CHROME);
    }
    return s;
  }
  function cradleBall() { // origin at the pivot
    const s = shape();
    ball(s, [0, -CRADLE.drop, 0], CRADLE.ball, CHROME, 1, 40);
    for (const z of [-1, 1]) tube(s, [[0, 0, z * CRADLE.rail], [0, -CRADLE.drop + CRADLE.ball * 0.95, z * 0.04]], 0.016, CORD);
    return s;
  }

  // ---- glasses, folded, lying on their arms ----
  const outline = (side, k = 1) => Array.from({ length: 40 }, (_, i) => {
    const a = i / 40 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), sq = x => Math.sign(x) * Math.abs(x) ** 0.82;
    const x = sq(c) * 1.0 * k, z = sq(d) * 0.80 * k * (1 - 0.07 * side * Math.sign(c) * Math.abs(c));
    return [side * 1.24 + x, 0.42 - z * 0.14, z];
  });
  function glasses() {
    const s = shape(), L = shape();
    for (const e of [-1, 1]) {
      tube(s, outline(e), 0.085, SHELL, true);
      const start = L.v.length / 9, rim = outline(e, 0.97);
      point(L, [e * 1.24, 0.50, 0], [0, 1, 0], LENS);
      for (const p of rim) point(L, p, V.norm([(p[0] - e * 1.24) * 0.22, 1, p[2] * 0.22 + 0.14]), LENS);
      rim.forEach((_, i) => L.idx.push(start, start + 1 + i, start + 1 + (i + 1) % rim.length));
      // The arm folds across behind the lenses and hooks down at the end.
      const y = e > 0 ? 0.20 : 0.09, arm = [[e * 2.24, 0.44, -0.30], [e * 2.36, 0.40, -0.36], [e * 2.30, y + 0.10, -0.42]];
      for (let i = 0; i <= 8; i++) arm.push([e * (2.1 - i * 0.40), y, -0.44 + i * 0.045 * (e > 0 ? 1 : 1.6)]);
      for (let i = 1; i <= 6; i++) { const a = i / 6; arm.push([e * (-1.1 - a * 0.95), y, -0.44 + 0.36 * (e > 0 ? 1 : 1.6) + a * a * 0.62]); }
      tube(s, arm, 0.07, SHELL);
    }
    tube(s, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 2 - 1; return [a * 0.27, 0.49 + 0.07 * (1 - a * a), -0.22 - 0.06 * (1 - a * a)]; }), 0.08, SHELL);
    return { frame: s, lens: L };
  }

  // ---- daisies at these spots, [x, z] ----
  function daisies(spots, ground) {
    const s = shape();
    spots.forEach(([x, z], k) => {
      const c = [x, ground + 0.78 + (k % 3) * 0.07, z], tilt = [Math.sin(k * 2.4) * 0.25, Math.cos(k * 1.7) * 0.25], n = 15;
      for (let i = 0; i < n; i++) {
        const a = (i + (k % 5) * 0.2) / n * Math.PI * 2, out = [Math.cos(a), 0, Math.sin(a)], across = [-out[2], 0, out[0]], start = s.v.length / 9, len = 0.30 + 0.04 * Math.sin(i * 5 + k);
        const at = (r, w) => { const p = V.add(V.add(c, out, r), across, w); p[1] += (p[0] - x) * tilt[0] + (p[2] - z) * tilt[1] + r * 0.14 + (i % 2) * 0.012; return p; };
        const up = V.norm([-tilt[0] + out[0] * 0.1, 1, -tilt[1] + out[2] * 0.1]);
        for (const [r, w] of [[0.06, -0.02], [0.06, 0.02], [len * 0.65, -0.046], [len * 0.65, 0.046], [len, -0.024], [len, 0.024]]) point(s, at(r, w), up, PETAL);
        grid(s, start, 3, 2);
      }
      ball(s, [c[0], c[1] + 0.03, c[2]], 0.095, POLLEN, 0.55, 14);
    });
    return s;
  }

  return { CRADLE, cradleFrame, cradleBall, glasses, daisies };
})();
