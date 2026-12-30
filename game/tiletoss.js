// Mahjong tiles tossed beside the board. Like the draughts in toss.js, the whole throw is worked out before it's shown, and
// tiles already lying there are knocked about if one hits them. They may land on each other, and lean.
const TileToss = (() => {
  const DT = 1 / 240, G = 46, ROUND = 0.05, { size, W, L, H } = MahjongSet, HALF = [W / 2 - 0.012, H / 2, L / 2 - 0.012], CORE = HALF.map(v => v - ROUND), EDGE = size.hx + 0.02, TOP = 0.10; // TOP: how high the frame of the board is
  const OUT = 7.9, DEEP = 5.2, FAR = 2 * Math.hypot(...HALF); // OUT and DEEP: how far from the board, and up and down the table, they may lie. That's clear of the mug and the cradle
  const I = [0, 1, 2].map(i => { const [a, b] = HALF.filter((_, k) => k !== i); return 3 / (a * a + b * b); }); // 1 / moment of inertia
  const POINTS = []; for (const y of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (i % 3 === 0 || j % 4 === 0) POINTS.push([CORE[0] * (i / 1.5 - 1), CORE[1] * y, CORE[2] * (j / 2 - 1)]); // round the edges of its face and its back
  const rand = (a, b) => a + Math.random() * (b - a), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], back = q => [-q[0], -q[1], -q[2], q[3]];

  const spinOf = (b, t) => { const p = Q.rot(back(b.q), t); return Q.rot(b.q, [p[0] * I[0], p[1] * I[1], p[2] * I[2]]); }, velAt = (b, r) => { const c = cross(b.w, r); return [b.v[0] + c[0], b.v[1] + c[1], b.v[2] + c[2]]; };
  function push(b, r, n, j) { if (b.asleep) return; const s = spinOf(b, cross(r, n)); for (let k = 0; k < 3; k++) { b.v[k] += n[k] * j; b.w[k] += s[k] * j; } }
  const massAlong = (b, r, n) => { if (b.asleep) return 0; const c = cross(r, n); return 1 + dot(c, spinOf(b, c)); };
  const prepare = b => { b.c = POINTS.map(k => { const r = Q.rot(b.q, k); return [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]]; }); };
  function touch(a, b, out) { // the edges of `a` against the solid shape of `b`
    const inv = back(b.q); for (const c of a.c) {
      const p = Q.rot(inv, sub(c, b.p)), q = p.map((v, k) => Math.abs(v) - CORE[k]), most = Math.max(...q); if (most > 2 * ROUND) continue; let gap, n;
      if (most > 0) { const m = q.map(v => Math.max(0, v)); gap = Math.hypot(...m); n = m.map((v, k) => Math.sign(p[k]) * v / gap); } else { gap = most; n = q.map((v, k) => k === q.indexOf(most) ? Math.sign(p[k]) || 1 : 0); }
      const pen = 2 * ROUND - gap; if (pen <= 0) continue; n = Q.rot(b.q, n); out.push({ a, b, n, pen, p: [c[0] - n[0] * ROUND, c[1] - n[1] * ROUND, c[2] - n[2] * ROUND], kind: 'piece' });
    }
  }
  function ground(b, out) { // the table, and the board's top and sides
    for (const c of b.c) {
      const dx = Math.abs(c[0]) - size.hx, dz = Math.abs(c[2] - size.z) - size.hz; if (c[1] < TABLE_Y + ROUND && (dx > 0 || dz > 0)) out.push({ a: b, b: null, n: [0, 1, 0], pen: TABLE_Y + ROUND - c[1], p: [c[0], TABLE_Y, c[2]], kind: 'table' });
      if (c[1] > TOP + ROUND || dx > ROUND || dz > ROUND) continue; const top = TOP + ROUND - c[1], side = ROUND - Math.max(dx, dz);
      if (top < side) out.push({ a: b, b: null, n: [0, 1, 0], pen: top, p: [c[0], TOP, c[2]], kind: 'board' }); else { const n = dx > dz ? [Math.sign(c[0]), 0, 0] : [0, 0, Math.sign(c[2] - size.z)]; out.push({ a: b, b: null, n, pen: side, p: [c[0] - n[0] * ROUND, c[1], c[2] - n[2] * ROUND], kind: 'board' }); }
    }
  }
  // The emptiest of a few places beside the board. They start near it, and spread out as there get to be more of them.
  function clear(resting, side, tries = 14) {
    let best = null, most = -1; const far = Math.min(OUT - 0.8, 3.0 + resting.length * 0.095); for (let i = 0; i < tries; i++) { const p = [side * (EDGE + rand(0.75, far)), TABLE_Y + H / 2, size.z + rand(0.8 - DEEP, DEEP - 0.8)], d = Math.min(9, ...resting.map(r => Math.hypot(r.p[0] - p[0], r.p[2] - p[2]))); if (d > most) { most = d; best = p; } } return best;
  }

  // flying: { p, q } of the tile being tossed, or null to let the others settle; resting: those lying on that side, as { p, q }. side: 1 is to the right, -1 to the left; loose: where one's just been taken from, so that those lying on it drop.
  function attempt(flying, resting, side, soft, loose) {
    const bodies = resting.map(r => ({ p: [...r.p], q: r.q, v: [0, 0, 0], w: [0, 0, 0], asleep: true, held: false, quiet: 0, calm: 0 })); let one = null;
    if (flying) { // carried to the side by an unseen hand, above any that are still stacked up, then let go near the edge of the board
      const home = [...flying.p], to = clear(resting, side), let_ = [side * (EDGE - rand(0.1, 0.9)), Math.max(2.0, home[1] + 0.5) + rand(0, 0.4), home[2] + (to[2] - home[2]) * 0.6], fall = Math.sqrt(2 * (let_[1] + 0.6) / G), T = 0.24 + Math.hypot(let_[0] - home[0], let_[2] - home[2]) * 0.030, go = [(to[0] - let_[0]) / fall * rand(0.62, 0.85), rand(-1, 1.2), (to[2] - let_[2]) / fall * rand(0.6, 0.9)];
      one = { p: home, q: flying.q, home, q0: flying.q, let_, go, T, hand: Math.round(T / DT), v: [0, 0, 0], w: [rand(-9, 9), rand(-5, 5), rand(-9, 9)], asleep: true, held: true, quiet: 0, calm: 0 }; bodies.unshift(one);
    }
    bodies.forEach(prepare); const poses = bodies.map(b => ({ p: b.p, q: b.q })), moved = new Set(one ? [0] : []), frames = [], hits = [];
    const wake = b => { if (!b.asleep || b.held) return; b.asleep = false; b.calm = 0; moved.add(bodies.indexOf(b)); for (const o of bodies) if (o.asleep && !o.held && o.p[1] > b.p[1] + 0.10 && Math.hypot(o.p[0] - b.p[0], o.p[2] - b.p[2]) < 1.05) wake(o); }; // and any that are lying on it
    if (loose) for (const b of bodies) if (b.p[1] > loose[1] + 0.06 && Math.hypot(b.p[0] - loose[0], b.p[2] - loose[2]) < 1.15) wake(b);
    let step = 0; for (; step < 240 * 4; step++) {
      if (one?.held) {
        const u = step / one.hand; if (u <= 1) { const e = u * u * (3 - 2 * u), g = (u * u * u - u * u) * one.T, spin = Math.hypot(...one.w) || 1; one.p = one.home.map((x, i) => x + (one.let_[i] - x) * (i === 1 ? 1 - (1 - u) ** 4 : e) + one.go[i] * g); one.q = Q.norm(Q.mul(Q.axis(...one.w.map(x => x / spin), spin * one.T * u * u * u / 3), one.q0)); prepare(one); }
        else { one.held = one.asleep = false; one.v = [...one.go]; }
      }
      const awake = bodies.filter(b => !b.asleep), cs = []; if (!awake.length && !one?.held) break; if (awake.length > 11) return null; // too much of a heap to work out in time
      for (const b of awake) { b.v[1] -= G * DT; prepare(b); }
      for (const b of awake) ground(b, cs);
      for (const a of awake) for (const b of bodies) {
        if (a === b || b.held || !b.asleep && bodies.indexOf(b) < bodies.indexOf(a)) continue; const d = sub(a.p, b.p); if (Math.abs(d[0]) > FAR || Math.abs(d[2]) > FAR || dot(d, d) > FAR * FAR) continue;
        const was = cs.length; touch(a, b, cs); touch(b, a, cs); if (cs.length > was && b.asleep && Math.hypot(...a.v) > 2.4) wake(b);
      }
      for (const c of cs) {
        if (c.kind === 'board' && c.n[1] > 0.5) return null; // came down on the board
        const { a, b } = c; c.ra = sub(c.p, a.p); c.rb = b && sub(c.p, b.p); const va = velAt(a, c.ra), v = b ? sub(va, velAt(b, c.rb)) : va, vn = dot(v, c.n); c.mn = 1 / (massAlong(a, c.ra, c.n) + (b ? massAlong(b, c.rb, c.n) : 0) || 1);
        c.target = Math.max(vn < -1.5 ? -vn * (soft && c.kind === 'table' ? 0.10 : 0.26) : 0, Math.min(3, Math.max(0, c.pen - 0.004) * 30)); c.mu = c.kind === 'table' ? (soft ? 0.6 : 0.34) : 0.26; c.jn = 0; c.jt = [0, 0, 0];
        if (vn < -1.3 && a.quiet <= 0) { hits.push({ t: step * DT, power: Math.min(1, -vn / 15), kind: c.kind === 'board' ? 'wood' : c.kind, x: c.p[0] }); a.quiet = 10; if (b) b.quiet = 10; }
      }
      for (let it = 0; it < 8; it++) for (const c of cs) {
        const { a, b } = c; let va = velAt(a, c.ra), v = b ? sub(va, velAt(b, c.rb)) : va; const jn = Math.max(0, c.jn + (c.target - dot(v, c.n)) * c.mn), dj = jn - c.jn; c.jn = jn; push(a, c.ra, c.n, dj); if (b) push(b, c.rb, c.n, -dj);
        va = velAt(a, c.ra); v = b ? sub(va, velAt(b, c.rb)) : va; const k = dot(v, c.n), t = [v[0] - c.n[0] * k, v[1] - c.n[1] * k, v[2] - c.n[2] * k], tl = Math.hypot(...t); if (tl < 1e-5) continue;
        const dir = t.map(x => x / tl), m = 1 / (massAlong(a, c.ra, dir) + (b ? massAlong(b, c.rb, dir) : 0) || 1), want = c.jt.map((x, i) => x - dir[i] * tl * m), wl = Math.hypot(...want), lim = c.mu * c.jn, f = wl > lim ? lim / wl : 1, nt = want.map(x => x * f), d = sub(nt, c.jt), dl = Math.hypot(...d); c.jt = nt;
        if (dl > 1e-9) { const u = d.map(x => x / dl); push(a, c.ra, u, dl); if (b) push(b, c.rb, u, -dl); }
      }
      const touching = new Set(cs.flatMap(c => [c.a, c.b])); for (const b of awake) {
        b.quiet--; if (touching.has(b)) for (let k = 0; k < 3; k++) { b.v[k] *= soft ? 0.985 : 0.995; b.w[k] *= soft ? 0.965 : 0.985; } for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * DT;
        const dq = Q.mul([b.w[0] * DT / 2, b.w[1] * DT / 2, b.w[2] * DT / 2, 0], b.q); b.q = Q.norm(b.q.map((x, k) => x + dq[k])); b.calm = touching.has(b) && Math.hypot(...b.v) < 0.30 && Math.hypot(...b.w) < 0.7 ? b.calm + 1 : 0; if (b.calm > 24) { b.asleep = true; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
      }
      if (step % 2 === 0) frames.push([...moved].reduce((f, i) => { f[i] = { p: [...bodies[i].p], q: bodies[i].q }; return f; }, {}));
    }
    if (step >= 240 * 4) return null; const ends = bodies.map((b, i) => moved.has(i) ? { p: b.p, q: b.q } : poses[i]);
    for (const i of moved) { const { p, q } = ends[i], x = Math.abs(p[0]) - EDGE, up = Math.abs(Q.rot(q, [0, 1, 0])[1]); if (Math.sign(p[0]) !== side || x < 0.30 || x > OUT || Math.abs(p[2] - size.z) > DEEP || up < 0.55) return null; } // all beside the board, and none left standing on its edge
    frames.forEach(f => { for (const i of moved) f[i] ??= poses[i]; }); frames.push(ends); return { frames, ends, hits, moved: [...moved], duration: frames.length / 120 };
  }
  function toss(flying, resting, side, soft) { const t0 = performance.now(); for (let i = 0; i < 30 && performance.now() - t0 < 90; i++) { const sim = attempt(flying, resting, side, soft); if (sim) return sim; } return null; } // very rarely none ends well, and then it's laid down instead
  function settle(resting, side, soft, loose) { const sim = attempt(null, resting, side, soft, loose); return sim?.moved.length ? sim : null; }
  const gap = (resting, side) => { const p = clear(resting, side, 90), under = resting.filter(r => Math.hypot(r.p[0] - p[0], r.p[2] - p[2]) < 1.1); if (under.length) p[1] = Math.max(...under.map(r => r.p[1])) + H; return p; };
  return { toss, settle, gap };
})();
