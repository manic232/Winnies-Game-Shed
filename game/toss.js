// Draughts pieces thrown beside the board. Like a dice throw, the whole thing is worked out
// before it is shown. Pieces already lying there are knocked about if one hits them.

// The board and pieces, in the same units as the dice. The playing surface is at height 0.
const SQUARE = 1.06, BOARD = { x: 0, z: 0.3, hx: SQUARE * 4, hz: SQUARE * 4, r: 0 };
const PIECE = { r: 0.405, h: 0.15 };       // radius, and half the thickness
const DISC = { r: 0.415, h: 0.08 };         // the same, for the thinner discs of Reversi
const YARD = 2.75;                         // how much table is in view on each side of the board

const Toss = (() => {
  const DT = 1 / 240, G = 46, ROUND = 0.045, N = 18; // rounding of the edges, and points round each edge
  const A = PIECE.r - ROUND, B = PIECE.h - ROUND, OUT = BOARD.hx + RIM;
  const II_SIDE = 1 / (PIECE.r ** 2 / 4 + (2 * PIECE.h) ** 2 / 12), II_AXIS = 1 / (PIECE.r ** 2 / 2); // 1 / moment of inertia
  const POINTS = [];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; for (const y of [-B, B]) POINTS.push([Math.cos(a) * A, y, Math.sin(a) * A]); }

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const rand = (a, b) => a + Math.random() * (b - a);

  const spinOf = (b, t) => { const k = (II_AXIS - II_SIDE) * dot(t, b.up); return [t[0] * II_SIDE + b.up[0] * k, t[1] * II_SIDE + b.up[1] * k, t[2] * II_SIDE + b.up[2] * k]; };
  const velAt = (b, r) => { const c = cross(b.w, r); return [b.v[0] + c[0], b.v[1] + c[1], b.v[2] + c[2]]; };
  function push(b, r, n, j) {
    if (b.asleep) return;
    const s = spinOf(b, cross(r, n));
    for (let k = 0; k < 3; k++) { b.v[k] += n[k] * j; b.w[k] += s[k] * j; }
  }
  const massAlong = (b, r, n) => { if (b.asleep) return 0; const c = cross(r, n); return 1 + dot(c, spinOf(b, c)); };

  // The rounded edges of `a` against the solid shape of `b`.
  function touch(a, b, ia, ib, out) {
    const inv = [-b.q[0], -b.q[1], -b.q[2], b.q[3]];
    for (const c of a.c) {
      const d = sub(c, b.p); if (dot(d, d) > 0.32) continue;
      const p = Q.rot(inv, d), l = Math.hypot(p[0], p[2]), qr = l - A, qy = Math.abs(p[1]) - B;
      let gap, n; const ux = l > 1e-6 ? p[0] / l : 1, uz = l > 1e-6 ? p[2] / l : 0, sy = Math.sign(p[1]) || 1;
      if (qr > 0 && qy > 0) { gap = Math.hypot(qr, qy); n = [ux * qr / gap, sy * qy / gap, uz * qr / gap]; }
      else if (qy > qr) { gap = qy; n = [0, sy, 0]; } else { gap = qr; n = [ux, 0, uz]; }
      const pen = 2 * ROUND - gap; if (pen <= 0) continue;
      n = Q.rot(b.q, n); out.push({ a: ia, b: ib, n, pen, p: [c[0] - n[0] * ROUND, c[1] - n[1] * ROUND, c[2] - n[2] * ROUND], kind: 'piece' });
    }
  }
  function ground(b, i, out) { // the table, and the board's top and sides
    for (const c of b.c) {
      const dx = Math.abs(c[0] - BOARD.x) - OUT, dz = Math.abs(c[2] - BOARD.z) - OUT;
      if (c[1] < TABLE_Y + ROUND && (dx > 0 || dz > 0)) out.push({ a: i, b: -1, n: [0, 1, 0], pen: TABLE_Y + ROUND - c[1], p: [c[0], TABLE_Y, c[2]], kind: 'table' });
      if (c[1] > ROUND || dx > ROUND || dz > ROUND) continue;
      const top = ROUND - c[1], side = ROUND - Math.max(dx, dz); // how deep it is in the board, from above and from the side
      if (top < side) out.push({ a: i, b: -1, n: [0, 1, 0], pen: top, p: [c[0], 0, c[2]], kind: 'board' });
      else { const n = dx > dz ? [Math.sign(c[0] - BOARD.x), 0, 0] : [0, 0, Math.sign(c[2] - BOARD.z)]; out.push({ a: i, b: -1, n, pen: side, p: [c[0] - n[0] * ROUND, c[1], c[2] - n[2] * ROUND], kind: 'board' }); }
    }
  }
  const prepare = b => { b.up = Q.rot(b.q, [0, 1, 0]); b.c = POINTS.map(k => { const r = Q.rot(b.q, k); return [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]]; }); };

  // flying: pieces on the board, as { p, q, wait } (seconds); resting: pieces beside it, as { p, q }.
  // side: 1 throws to the right, -1 to the left; lean: -1 to 1, towards the back or the front.
  function attempt(flying, resting, side, lean, soft) {
    const bodies = flying.map(f => { // carried towards the side by an unseen hand, then let go near the edge of the board
      const home = [...f.p], x = side * Math.max(side * home[0] + 0.25, OUT - rand(0.1, 1.0)), lob = Math.max(0, OUT - side * x);
      const let_ = [x, rand(0.95, 1.5), BOARD.z + (home[2] - BOARD.z) * 0.45 + lean * 0.9 + rand(-1.8, 1.8)], go = [side * rand(2.6 + lob, 4.8 + lob * 1.6), rand(0, 3), rand(-2.2, 2.2)];
      const T = 0.26 + Math.hypot(let_[0] - home[0], let_[2] - home[2]) * 0.045;
      return { p: home, q: f.q, home, q0: f.q, let_, go, T, v: [0, 0, 0], w: [rand(-10, 10), rand(-5, 5), rand(-10, 10)], wait: Math.round(f.wait / DT), hand: Math.round(T / DT), asleep: true, held: true, quiet: 0 };
    });
    for (const r of resting) bodies.push({ p: [...r.p], q: r.q, v: [0, 0, 0], w: [0, 0, 0], asleep: true, held: false, quiet: 0 });
    bodies.forEach(prepare);
    const frames = [], hits = [], flyers = flying.length; let calm = 0;
    const wake = b => { if (!b.asleep || b.held) return; b.asleep = false; for (const o of bodies) if (o.asleep && !o.held && Math.hypot(...sub(o.p, b.p)) < 2 * PIECE.r + 0.03) wake(o); };
    for (let step = 0; step < 240 * 5; step++) {
      for (const b of bodies) {
        if (b.held) {
          const k = step - b.wait; if (k < 0) continue;
          if (k <= b.hand) {
            const u = k / b.hand, e = u * u * (3 - 2 * u), g = (u * u * u - u * u) * b.T, spin = Math.hypot(...b.w) || 1;
            b.p = b.home.map((x, i) => x + (b.let_[i] - x) * (i === 1 ? 1 - (1 - u) ** 3 : e) + (i === 1 ? b.go[1] * g : b.go[i] * g));
            b.q = Q.norm(Q.mul(Q.axis(...b.w.map(x => x / spin), spin * b.T * u * u * u / 3), b.q0)); prepare(b); continue;
          }
          b.held = b.asleep = false; b.v = [...b.go];
        }
        if (!b.asleep) { b.v[1] -= G * DT; prepare(b); }
      }
      const cs = [];
      bodies.forEach((b, i) => { if (!b.asleep) ground(b, i, cs); });
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j]; if (a.held || b.held || (a.asleep && b.asleep)) continue;
        const d = sub(a.p, b.p); if (dot(d, d) > 0.78) continue;
        const was = cs.length; touch(a, b, i, j, cs); touch(b, a, j, i, cs);
        if (cs.length > was && (a.asleep || b.asleep)) { const s = a.asleep ? b : a, z = a.asleep ? a : b; if (Math.hypot(...s.v) > 0.5) { wake(z); } }
      }
      for (const c of cs) {
        if (c.kind === 'board' && c.n[1] > 0.5 && c.a < flyers) return null; // came down on the board
        const a = bodies[c.a], b = c.b >= 0 ? bodies[c.b] : null;
        c.ra = sub(c.p, a.p); c.rb = b && sub(c.p, b.p);
        const va = velAt(a, c.ra), v = b ? sub(va, velAt(b, c.rb)) : va, vn = dot(v, c.n);
        c.mn = 1 / (massAlong(a, c.ra, c.n) + (b ? massAlong(b, c.rb, c.n) : 0));
        c.target = Math.max(vn < -1.5 ? -vn * (soft && c.kind === 'table' ? 0.12 : 0.34) : 0, Math.min(4, Math.max(0, c.pen - 0.003) * 40));
        c.mu = c.kind === 'table' ? (soft ? 0.6 : 0.34) : 0.22; c.jn = 0; c.jt = [0, 0, 0];
        if (vn < -1.3 && a.quiet <= 0) { hits.push({ t: step * DT, power: Math.min(1, -vn / 15), kind: c.kind === 'board' ? 'wood' : c.kind, x: c.p[0] }); a.quiet = 10; if (b) b.quiet = 10; }
      }
      for (let it = 0; it < 10; it++) for (const c of cs) {
        const a = bodies[c.a], b = c.b >= 0 ? bodies[c.b] : null;
        let va = velAt(a, c.ra), v = b ? sub(va, velAt(b, c.rb)) : va;
        const jn = Math.max(0, c.jn + (c.target - dot(v, c.n)) * c.mn), dj = jn - c.jn; c.jn = jn;
        push(a, c.ra, c.n, dj); if (b) push(b, c.rb, c.n, -dj);
        va = velAt(a, c.ra); v = b ? sub(va, velAt(b, c.rb)) : va;
        const k = dot(v, c.n), t = [v[0] - c.n[0] * k, v[1] - c.n[1] * k, v[2] - c.n[2] * k], tl = Math.hypot(...t);
        if (tl < 1e-5) continue;
        const dir = t.map(x => x / tl), m = 1 / (massAlong(a, c.ra, dir) + (b ? massAlong(b, c.rb, dir) : 0));
        const want = c.jt.map((x, i) => x - dir[i] * tl * m), wl = Math.hypot(...want), lim = c.mu * c.jn, f = wl > lim ? lim / wl : 1;
        const nt = want.map(x => x * f), d = sub(nt, c.jt), dl = Math.hypot(...d); c.jt = nt;
        if (dl > 1e-9) { const u = d.map(x => x / dl); push(a, c.ra, u, dl); if (b) push(b, c.rb, u, -dl); }
      }
      const touching = new Set(cs.flatMap(c => [c.a, c.b])); let moving = false;
      bodies.forEach((b, i) => {
        b.quiet--;
        if (b.held) { moving = true; return; }
        if (b.asleep) return;
        if (touching.has(i)) for (let k = 0; k < 3; k++) { b.v[k] *= soft ? 0.985 : 0.9975; b.w[k] *= soft ? 0.96 : 0.988; }
        for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * DT;
        const dq = Q.mul([b.w[0] * DT / 2, b.w[1] * DT / 2, b.w[2] * DT / 2, 0], b.q);
        b.q = Q.norm(b.q.map((x, k) => x + dq[k]));
        if (Math.hypot(...b.v) > 0.22 || Math.hypot(...b.w) > 0.5) moving = true;
      });
      if (step % 2 === 0) frames.push(bodies.map(b => ({ p: [...b.p], q: b.q })));
      calm = moving ? 0 : calm + 1;
      if (calm > 20) break;
    }
    if (calm <= 20) return null;
    for (const b of bodies) { // all off the board, in view, and not balanced on an edge
      prepare(b);
      if (Math.abs(b.p[0]) < OUT + PIECE.r * 0.95 || Math.abs(b.p[0]) > OUT + YARD - PIECE.r || Math.abs(b.p[2] - BOARD.z) > OUT - 0.1 || Math.abs(b.up[1]) < 0.7) return null;
    }
    return { frames, hits, duration: frames.length / 120, hands: bodies.slice(0, flyers).map(b => [b.wait, b.hand]) };
  }
  // Left alone, most pieces turn over once and land the other way up. So each one's landing is decided by a fair
  // coin, and those that need it get an extra half turn in the hand. A piece is the same shape either way up,
  // so the rest of the throw is unchanged.
  function even(sim) {
    sim.hands.forEach(([wait, hand], i) => {
      if (Math.random() < 0.5) return;
      const way = Math.random() < 0.5 ? Math.PI : -Math.PI;
      sim.frames.forEach((f, k) => { const u = Math.max(0, Math.min(1, (k * 2 - wait) / hand)); if (u) f[i].q = Q.mul(f[i].q, Q.axis(1, 0, 0, way * u * u * (3 - 2 * u))); });
    });
    return sim;
  }
  // Keeps trying until a throw ends well. Very rarely none does, and then the pieces are laid down instead.
  function toss(flying, resting, side, lean, soft) {
    const t0 = performance.now();
    for (let i = 0; i < 60 && performance.now() - t0 < 220; i++) { const sim = attempt(flying, resting, side, lean, soft); if (sim) return even(sim); }
    return null;
  }
  // Somewhere beside the board with room for one more.
  function gap(resting, side) {
    let best = null, most = -1;
    for (let i = 0; i < 80; i++) {
      const p = [side * rand(OUT + 0.7, OUT + YARD - 0.6), TABLE_Y + PIECE.h, BOARD.z + rand(-3.6, 3.6)], d = Math.min(9, ...resting.map(r => Math.hypot(r.p[0] - p[0], r.p[2] - p[2])));
      if (d > most) { most = d; best = p; }
    }
    return best;
  }
  return { toss, gap };
})();
