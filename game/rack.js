// The standing grid for 4 In Line and its discs: their sizes, and their shapes for table3d.js to draw. Units are the same as the dice.
//
// It's made like a real one: two thin walls with a round hole for each place, ribs between them that make seven slots, a post
// and a foot at each end, and a bar along the bottom that slides aside to let the discs out.
const FOUR = (() => {
  const across = 1.0, up = 0.90, gap = 0.95, rail = 0.13, low = TABLE_Y + gap + rail; // between columns and between rows; under the grid; and where the lowest discs stand
  return { across, up, low, r: 0.448, h: 0.075, hole: 0.378, hx: across * 3.5 + 0.10, top: low + up * 6 + 0.07, under: TABLE_Y + gap, post: 0.34, foot: 1.45,
    x: c => (c - 3) * across, y: r => low + (r + 0.5) * up };
})();

const Rack = (() => {
  const SLOT = 0.11, WALL = 0.13;     // half the gap the discs drop through, and how thick each wall is
  const shape = () => ({ v: [], idx: [] });
  // Corners: [x, y, z, nx, ny, nz, how much of an edge it is, how open to the light it is], anticlockwise from the side you see.
  // One flat face, its corners going anticlockwise from the side you see. The other boards use this too.
  function face(m, kind, ...pts) { const s = m.v.length / 9; for (const p of pts) m.v.push(p[0], p[1], p[2], p[3], p[4], p[5], kind, p[6] ?? 0, p[7] ?? 1); for (let i = 1; i < pts.length - 1; i++) m.idx.push(s, s + i, s + i + 1); }

  // A box with rounded edges.
  function block(m, kind, [x0, y0, z0], [x1, y1, z1], round = 0.05, open = 1) {
    const lo = [x0, y0, z0], hi = [x1, y1, z1], steps = 4;
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3, line = k => { const a = []; for (let i = 0; i <= steps; i++) a.push(lo[k] + round - round * Math.tan((1 - i / steps) * Math.PI / 4)); for (let i = 0; i <= steps; i++) a.push(hi[k] - round + round * Math.tan(i / steps * Math.PI / 4)); return a; };
      const U = line(u), W = line(w), start = m.v.length / 9;
      for (const a of U) for (const b of W) {
        const p = [0, 0, 0]; p[ax] = s > 0 ? hi[ax] : lo[ax]; p[u] = a; p[w] = b;
        const c = p.map((v, k) => Math.max(lo[k] + round, Math.min(hi[k] - round, v))), d = p.map((v, k) => v - c[k]), l = Math.hypot(...d), n = d.map(v => v / l);
        m.v.push(...c.map((v, k) => v + n[k] * round), ...n, kind, Math.max(...n.map(Math.abs)) < 0.97 ? 1 : 0, open);
      }
      const k = W.length; for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < k - 1; j++) { const q = start + i * k + j; m.idx.push(...(s > 0 ? [q, q + k, q + 1, q + 1, q + k, q + k + 1] : [q, q + 1, q + k, q + 1, q + k + 1, q + k])); }
    }
  }

  // One wall, from z0 at the back to z1 at the front, with every hole's edge rounded over on the side that faces out.
  function wall(m, z0, z1) {
    const { hole, across, up, hx, top, under } = FOUR, N = 48, ROUND = 0.035, out = z1 > 0, n = out ? 1 : -1, outer = out ? z1 : z0, inner = out ? z0 : z1;
    const side = (pts, flip) => face(m, 23, ...(flip ? pts.reverse() : pts)), edge = [];
    for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; edge.push([hole + ROUND * (1 - Math.sin(a)), outer - n * ROUND * (1 - Math.cos(a)), -Math.sin(a), Math.cos(a) * n, i ? 1 : 0.4]); } // [how far out, z, normal outwards, normal in z, wear]
    edge.push([hole, inner, -1, 0, 0]);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
      const x = FOUR.x(c), y = FOUR.y(r), l = c ? -across / 2 : -hx - x, e = c < 6 ? across / 2 : hx - x, b = r ? -up / 2 : under - y, t = r < 5 ? up / 2 : top - y;
      const rim = a => { const C = Math.cos(a), S = Math.sin(a), far = (v, hi, lo) => Math.abs(v) < 1e-6 ? Infinity : (v > 0 ? hi : lo) / v, k = Math.min(far(C, e, l), far(S, t, b)); return [C * k, S * k]; }; // where a line out from the middle leaves this place's part of the wall
      const turns = [...Array.from({ length: N }, (_, i) => i / N * 2 * Math.PI), ...[[e, t], [l, t], [l, b], [e, b]].map(([p, q]) => (Math.atan2(q, p) + 2 * Math.PI) % (2 * Math.PI))].sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > 1e-5);
      turns.forEach((a0, i) => {
        const a1 = turns[(i + 1) % turns.length], c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), [p0, q0] = rim(a0), [p1, q1] = rim(a1), R = hole + ROUND;
        for (const [z, k, rr] of [[outer, n, R], [inner, -n, hole]]) { const dim = rr === R ? 1 : 0.45; side([[x + c0 * rr, y + s0 * rr, z, 0, 0, k, 0, dim], [x + p0, y + q0, z, 0, 0, k, 0, dim], [x + p1, y + q1, z, 0, 0, k, 0, dim], [x + c1 * rr, y + s1 * rr, z, 0, 0, k, 0, dim]], k < 0); }
        for (let j = 0; j < edge.length - 1; j++) {
          const A = edge[j], B = edge[j + 1], at = (E, C, S) => [x + C * E[0], y + S * E[0], E[1], C * E[2], S * E[2], E[3], E[4], E === edge.at(-1) ? 0.55 : 1]; side([at(A, c0, s0), at(A, c1, s1), at(B, c1, s1), at(B, c0, s0)], n < 0);
        }
      });
    }
    // Round the outside of the wall.
    side([[-hx, top, z1, 0, 1, 0, 1], [hx, top, z1, 0, 1, 0, 1], [hx, top, z0, 0, 1, 0, 1], [-hx, top, z0, 0, 1, 0, 1]]);
    side([[-hx, under, z0, 0, -1, 0], [hx, under, z0, 0, -1, 0], [hx, under, z1, 0, -1, 0], [-hx, under, z1, 0, -1, 0]]);
  }

  function grid() {
    const m = shape(), { across, under, top, low } = FOUR;
    wall(m, SLOT, SLOT + WALL); wall(m, -SLOT - WALL, -SLOT);
    for (let c = 0; c < 6; c++) { const x = FOUR.x(c) + across / 2; block(m, 23, [x - 0.04, under + 0.01, -SLOT - 0.01], [x + 0.04, top - 0.035, SLOT + 0.01], 0.015, 0.7); } // the ribs
    return m;
  }
  // A post and a foot at each end. The posts are a little thicker than the grid, which slides into them.
  function stand() {
    const m = shape(), { hx, post, foot, top } = FOUR, deep = SLOT + WALL + 0.05;
    for (const s of [-1, 1]) {
      const a = s * hx, b = s * (hx + post), x0 = Math.min(a, b), x1 = Math.max(a, b);
      block(m, 24, [x0, TABLE_Y + 0.10, -deep], [x1, top + 0.10, deep], 0.07);
      block(m, 24, [x0 - 0.03, TABLE_Y, -foot], [x1 + 0.03, TABLE_Y + 0.27, foot], 0.09);
      block(m, 24, [x0 + 0.01, TABLE_Y + 0.15, -deep - 0.26], [x1 - 0.01, TABLE_Y + 0.62, deep + 0.26], 0.08); // where the post meets the foot
    }
    return m;
  }
  // The bar under the discs, with a tab at one end to pull it by.
  function bar() {
    const m = shape(), { hx, post, under, low } = FOUR, e = hx + post;
    block(m, 24, [-hx, under + 0.02, -SLOT + 0.01], [hx, low, SLOT - 0.01], 0.02, 0.7);
    block(m, 24, [e - 0.05, under + 0.015, -0.07], [e + 0.13, low - 0.01, 0.07], 0.03);
    return m;
  }
  // A disc, the same on both sides: a raised rim and a ring to grip it by.
  function chip() {
    const { r, h } = FOUR, round = 0.035, half = [], sides = 72, m = shape(), step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const top = x => h - 0.026 * (1 - step(0.318, 0.340, x)) + 0.018 * Math.max(0, 0.5 + 0.5 * Math.cos(Math.max(-1, Math.min(1, (x - 0.205) / 0.036)) * Math.PI));
    for (let i = 0; i <= 60; i++) { const x = (r - round) * i / 60; half.push([x, top(x)]); }
    for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; half.push([r - round + round * Math.sin(a), h - round + round * Math.cos(a)]); }
    const prof = [...half, ...half.map(([x, y]) => [x, -y]).reverse()];
    const nor = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); prof.forEach((p, i) => m.v.push(p[0] * c, p[1], p[0] * s, nor[i][0] * c, nor[i][1], nor[i][0] * s, 21, 0, 0)); }
    const k = prof.length;
    for (let j = 0; j < sides; j++) for (let i = 0; i < k - 1; i++) { const a = j * k + i; m.idx.push(a, a + k, a + 1, a + 1, a + k, a + k + 1); }
    return m;
  }
  return { face, grid, stand, bar, chip, block };
})();
