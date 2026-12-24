// The posts and discs for Tower of Hanoi, for table3d.js to draw. Units are the same as the dice in Five Dice.
const HanoiSet = (() => {
  const N = HanoiRules.DISCS, TOP = 0.12, APART = 4.35, HIGH = 3.62, THICK = 0.36, HOLE = 0.185, size = { x: 0, z: 1.75, hx: 6.72, hz: 2.32 }, made = {}, once = (k, fn) => made[k] ??= fn(), HERE = { p: [0, 0, 0], q: [0, 0, 0, 1], over: true };
  const postX = p => (p - 1) * APART, radius = n => 0.78 + (n - 1) * 0.168, LIFT = TOP + HIGH + 0.30; // n: 8 is the biggest. LIFT: how high one's held, clear of the posts
  const arc = (x, y, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [Math.max(0, x + Math.cos(t) * r), y + Math.sin(t) * r, 0.6]; });
  // The base is made lengthways and turned round, so the grain runs along it.
  const base = () => once('base', () => { const m = Solid.shape(); Solid.block(m, 24, [-size.hz, TABLE_Y, -size.hx], [size.hz, TOP, size.hx], 0.10); return m; });
  const post = p => once('post' + p, () => { const m = Solid.shape(); Solid.lathe(m, 24, [...arc(0, TOP + HIGH - 0.14, 0.14, 90, 0, 8), [0.14, TOP + HIGH - 0.2], [0.14, TOP + 0.06], [0.15, TOP + 0.03], [0.175, TOP]], 32, [postX(p), 0, size.z]); return m; });
  // Turned from one piece, with a hole through the middle. Its bottom's at 0. The way round this goes is up the inside of the hole, out, and down the outside.
  const disc = n => once('disc' + n, () => { const m = Solid.shape(), r = radius(n), e = 0.10; Solid.lathe(m, 22, [[HOLE, 0.02, 0, 0.3], [HOLE, THICK - 0.05, 0, 0.5], ...arc(HOLE + 0.045, THICK - 0.05, 0.045, 180, 90, 4), [HOLE + 0.10, THICK - 0.005], [r - e - 0.05, THICK - 0.005], ...arc(r - e, THICK - e - 0.005, e, 90, 0, 6), [r, THICK * 0.5], ...arc(r - 0.07, 0.075, 0.07, 0, -90, 5), [r - 0.13, 0.005, 0, 0.5], [HOLE + 0.02, 0.005, 0, 0.3]], 72); return m; });
  const seat = (p, i) => [postX(p), TOP + i * THICK, size.z], discAt = (n, p) => ({ p: [...p], q: Q.axis(0, 1, 0, n * 1.7), shape: disc(n), side: n % 2 ? 'hanoiothers' : 'hanoidiscs', seed: n, over: true, glow: 0 });
  const board = (lit = []) => [{ ...HERE, p: [0, 0, size.z], q: Q.axis(0, 1, 0, Math.PI / 2), shape: base(), side: 'hanoibase', seed: 3, glow: 0 }, ...[0, 1, 2].map(p => ({ ...HERE, shape: post(p), side: 'hanoibase', seed: p * 3 + 5, glow: lit.includes(p) ? 1 : 0 }))];
  const sample = () => ({ list: [...board(), ...[[8, 0, 0], [7, 0, 1], [6, 0, 2], [5, 0, 3], [2, 1, 0], [1, 1, 1]].map(([n, p, i]) => discAt(n, seat(p, i)))], eye: [-4.4, 4.4, 9.6], at: [-2.6, 0.7, 1.7], fov: 0.55 });
  const corners = () => [[-size.hx, TABLE_Y, size.z + size.hz], [size.hx, TABLE_Y, size.z + size.hz], [-size.hx, TOP, size.z - size.hz], [size.hx, TOP, size.z - size.hz], [postX(0) - radius(N), LIFT + THICK, size.z], [postX(2) + radius(N), LIFT + THICK, size.z]];
  return { size, pitch: [0.72, 0.42], corners, sample, board, disc, discAt, seat, postX, radius, TOP, THICK, HIGH, LIFT, APART };
})();
