// The simple solid shapes that the newer games are built from, for table3d.js to draw: boxes, turned shapes, tubes and balls.
// A shape is { v, idx }. Each corner is [x, y, z, nx, ny, nz, kind, how much of an edge it is, how open to the light it is].
// Kinds: 22 is turned on a lathe, 24 is a solid piece, 25 is the same in its second colour, 25.2 is that without a shine, and 27 is flat, like a lining.
const Solid = (() => {
  const shape = () => ({ v: [], idx: [] }), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function face(m, kind, ...pts) { const s = m.v.length / 9; for (const p of pts) m.v.push(p[0], p[1], p[2], p[3], p[4], p[5], kind, p[6] ?? 0, p[7] ?? 1); for (let i = 1; i < pts.length - 1; i++) m.idx.push(s, s + i, s + i + 1); } // anticlockwise from the side you see
  const block = Rack.block;
  const flat = (m, y, x0, z0, x1, z1, kind = 27) => face(m, kind, ...[[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]) => [x, y, z, 0, 1, 0]));

  // Turned on a lathe, about the y axis. `profile` is [radius, height, edge?] from the top down.
  function lathe(m, kind, profile, sides = 36, [cx, cy, cz] = [0, 0, 0]) {
    const s = m.v.length / 9, k = profile.length, nor = profile.map((p, i) => { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(k - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, c = Math.cos(a), n = Math.sin(a); profile.forEach((p, i) => m.v.push(cx + p[0] * c, cy + p[1], cz + p[0] * n, nor[i][0] * c, nor[i][1], nor[i][0] * n, kind, p[2] || 0, p[3] ?? 1)); }
    for (let j = 0; j < sides; j++) for (let i = 0; i < k - 1; i++) { const a = s + j * k + i; m.idx.push(a, a + k, a + 1, a + 1, a + k, a + k + 1); }
  }
  const ball = (m, kind, at, r, sides = 14, tall = 1) => lathe(m, kind, Array.from({ length: 10 }, (_, i) => { const a = i / 9 * Math.PI; return [Math.sin(a) * r, Math.cos(a) * r * tall]; }), sides, at);

  // A straight rod between two points, with rounded ends.
  function rod(m, kind, a, b, r, sides = 10, open = 1) {
    const d = [0, 1, 2].map(i => b[i] - a[i]), l = Math.hypot(...d), w = d.map(x => x / l), u0 = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cross(u0, w); const ul = Math.hypot(...u); u = u.map(x => x / ul); const v = cross(w, u), s = m.v.length / 9, rings = [[0, 0], [0, 0.6], [0.3, 0.92], [0.8, 1]].map(([k, q]) => [k * r, q, q < 0.9 ? -0.8 : 0]); rings.push(...rings.slice().reverse().map(([k, q, n]) => [l - k, q, -n]));
    for (const [at, q, n] of rings) for (let j = 0; j <= sides; j++) { const t = j / sides * Math.PI * 2, c = Math.cos(t), e = Math.sin(t), o = [0, 1, 2].map(i => u[i] * c + v[i] * e), k = Math.sqrt(1 - n * n); m.v.push(...[0, 1, 2].map(i => a[i] + w[i] * at + o[i] * r * q), ...[0, 1, 2].map(i => o[i] * k + w[i] * n), kind, 0, open); }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const p = s + i * (sides + 1) + j, q = p + sides + 1; m.idx.push(p, p + 1, q, q, p + 1, q + 1); }
  }

  // An upright slab with round corners. `low` and `high` are how much its bottom and top edges are rounded off, and `open` how light it is at the bottom and top.
  function slab(m, kind, hx, hz, y0, y1, corner, low, high, open = [1, 1]) {
    const ring = [], steps = 5; for (const [x, z, from] of [[hx - corner, hz - corner, 0], [corner - hx, hz - corner, 1], [corner - hx, corner - hz, 2], [hx - corner, corner - hz, 3]]) for (let i = 0; i <= steps; i++) { const a = (from + i / steps) * Math.PI / 2; ring.push([x, z, Math.cos(a), Math.sin(a)]); }
    const prof = []; for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; prof.push([high * (1 - Math.sin(a)), y1 - high + high * Math.cos(a), Math.sin(a), Math.cos(a)]); } for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; prof.push([low * (1 - Math.cos(a)), y0 + low - low * Math.sin(a), Math.cos(a), -Math.sin(a)]); } // how far in from the side, how high, and which way it faces
    const s = m.v.length / 9, n = ring.length, k = prof.length; for (const [x, z, c, e] of [...ring, ring[0]]) for (const [inset, y, out, up] of prof) m.v.push(x + c * (corner - inset), y, z + e * (corner - inset), c * out, up, e * out, kind, Math.abs(out * up) > 0.2 ? 1 : 0, open[0] + (open[1] - open[0]) * (y - y0) / (y1 - y0));
    for (let j = 0; j < n; j++) for (let i = 0; i < k - 1; i++) { const a = s + j * k + i; m.idx.push(a, a + k, a + 1, a + 1, a + k, a + k + 1); }
    for (const up of [1, -1]) { const y = up > 0 ? y1 : y0, inset = up > 0 ? high : low, c = m.v.length / 9; m.v.push(0, y, 0, 0, up, 0, kind, 0, up > 0 ? open[1] : open[0]); for (const [x, z, a, b] of ring) m.v.push(x + a * (corner - inset), y, z + b * (corner - inset), 0, up, 0, kind, 0, up > 0 ? open[1] : open[0]); for (let i = 0; i < n; i++) { const p = c + 1 + i, q = c + 1 + (i + 1) % n; up > 0 ? m.idx.push(c, q, p) : m.idx.push(c, p, q); } }
  }

  // A board: a flat top with a frame round it, standing on the table. `z` is where its middle is.
  function frame(m, { x = 0, z, hx, hz }, inner = 0.34, top = 0.10, round = 0.07) { // hx and hz are to the outside of the frame
    const a = hx - inner, b = hz - inner; block(m, 24, [x - hx, TABLE_Y, z - hz], [x + hx, top, z - b], round); block(m, 24, [x - hx, TABLE_Y, z + b], [x + hx, top, z + hz], round); for (const s of [-1, 1]) block(m, 24, [x + (s > 0 ? a : -hx), TABLE_Y, z - b - 0.04], [x + (s > 0 ? hx : -a), top, z + b + 0.04], round);
  }
  return { shape, face, block, flat, lathe, ball, rod, slab, frame, smooth };
})();
