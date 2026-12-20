// Pegs thrown beside the board in Peg Solitaire. Like the draughts in toss.js, the whole throw is worked out before it's
// shown, and pegs already lying there are knocked about if one hits them. A peg is treated as five balls on a stick:
// its head, waist, collar and the two ends of its pin, which is what it rests and rolls on.
const PegToss = (() => {
  const DT = 1 / 240, G = 46, YARD = 2.75, DEEP = 3.15; // YARD and DEEP: how far out from the board, and up and down the table, they may lie
  const MID = 0.265, BALLS = [[0.170, 0.225], [-0.105, 0.10], [-0.229, 0.186], [-0.365, 0.122], [-0.505, 0.115]]; // where its weight is, above the collar; and each ball's place from there, and size
  const II_SIDE = 1 / 0.071, II_AXIS = 1 / 0.0175, CLOSE = 1.25; // 1 / moment of inertia; pegs further apart than CLOSE can't touch
  const rand = (a, b) => a + Math.random() * (b - a), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

  const spinOf = (b, t) => { const k = (II_AXIS - II_SIDE) * dot(t, b.up); return [t[0] * II_SIDE + b.up[0] * k, t[1] * II_SIDE + b.up[1] * k, t[2] * II_SIDE + b.up[2] * k]; };
  const velAt = (b, r) => { const c = cross(b.w, r); return [b.v[0] + c[0], b.v[1] + c[1], b.v[2] + c[2]]; };
  function push(b, r, n, j) { if (b.asleep) return; const s = spinOf(b, cross(r, n)); for (let k = 0; k < 3; k++) { b.v[k] += n[k] * j; b.w[k] += s[k] * j; } }
  const massAlong = (b, r, n) => { if (b.asleep) return 0; const c = cross(r, n); return 1 + dot(c, spinOf(b, c)); };
  const prepare = b => { b.up = Q.rot(b.q, [0, 1, 0]); b.c = BALLS.map(([y, r]) => [b.p[0] + b.up[0] * y, b.p[1] + b.up[1] * y, b.p[2] + b.up[2] * y, r]); };
  const whole = ({ p, q }) => { const u = Q.rot(q, [0, 1, 0]); return p.map((v, k) => v + u[k] * MID); }, collar = b => b.p.map((v, k) => v - b.up[k] * MID); // between a peg's place and its centre of weight

  // How far a spot on the table is from the edge of the board (less than nothing if it's under it), and which way is out.
  const lines = {};
  function edge(name, x, z) {
    const { holes, hx, hz } = Pegboard.plan(name); if (Math.abs(x) > hx + 0.5 || Math.abs(z - PEG.z) > hz + 0.5) return { d: 1, n: [1, 0, 0] };
    const all = lines[name] ??= PegRules.BOARDS[name].beside.map(([i, j]) => [...holes[i], holes[j][0] - holes[i][0], holes[j][1] - holes[i][1]]); let best = 1e9, n = [1, 0, 0];
    for (const [a, b, u, v] of all) { const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), dx = x - a - u * t, dz = z - b - v * t, d = Math.hypot(dx, dz); if (d < best) { best = d; n = [dx / (d || 1), 0, dz / (d || 1)]; } }
    return { d: best - PEG.border, n };
  }
  // How far across the board reaches on one side, on a line along the table.
  const reach = (name, side, z) => { let x = Pegboard.plan(name).hx; while (x > 0.2 && edge(name, side * x, z).d > 0) x -= 0.1; return x; };

  function ground(name, b, i, out) { // the table, and the board's sides and top
    for (const c of b.c) {
      const r = c[3]; if (c[1] > PEG.top + r) continue;
      if (c[1] < TABLE_Y + r) out.push({ a: i, b: -1, n: [0, 1, 0], pen: TABLE_Y + r - c[1], p: [c[0], TABLE_Y, c[2]], kind: 'table' });
      const { d, n } = edge(name, c[0], c[2]), up = c[1] - PEG.top; if (d > r) continue;
      if (d <= 0 && up > d) out.push({ a: i, b: -1, n: [0, 1, 0], pen: r - up, p: [c[0], PEG.top, c[2]], kind: 'top' });
      else if (up <= 0) out.push({ a: i, b: -1, n, pen: r - d, p: [c[0] - n[0] * d, c[1], c[2] - n[2] * d], kind: 'wood' });
      else { const l = Math.hypot(d, up); if (l < r) { const m = [n[0] * d / l, up / l, n[2] * d / l]; out.push({ a: i, b: -1, n: m, pen: r - l, p: [c[0] - m[0] * l, PEG.top, c[2] - m[2] * l], kind: 'wood' }); } }
    }
  }
  function touch(a, b, i, j, out) {
    for (const c of a.c) for (const e of b.c) { const d = [c[0] - e[0], c[1] - e[1], c[2] - e[2]], l = Math.hypot(...d), r = c[3] + e[3]; if (l < r && l > 1e-6) { const n = d.map(v => v / l); out.push({ a: i, b: j, n, pen: r - l, p: [e[0] + n[0] * e[3], e[1] + n[1] * e[3], e[2] + n[2] * e[3]], kind: 'piece' }); } }
  }

  // flying: { p, q } of the peg being thrown, or null to let the others settle; resting: those lying on that side.
  // side: 1 throws to the right, -1 to the left; loose: somewhere a peg has just been taken from, so those next to it may drop.
  function attempt(name, flying, resting, side, soft, loose) {
    const bodies = [];
    if (flying) { // lifted out and carried to the side by an unseen hand, then let go near the edge of the board
      const home = whole(flying), z = PEG.z + (home[2] - PEG.z) * 0.5 + rand(-1.7, 1.7), far = reach(name, side, z), let_ = [side * Math.max(far - rand(-0.15, 0.5), side * home[0] + 0.1), rand(1.5, 2.0), z];
      const go = [side * rand(2.4, 4.6), rand(-0.5, 2.0), rand(-1.8, 1.8)], T = 0.34 + Math.hypot(let_[0] - home[0], let_[2] - home[2]) * 0.05;
      bodies.push({ p: home, q: flying.q, home, q0: flying.q, let_, go, T, hand: Math.round(T / DT), v: [0, 0, 0], w: [rand(-9, 9), rand(-4, 4), rand(-9, 9)], asleep: true, held: true, quiet: 0 });
    }
    for (const r of resting) bodies.push({ p: whole(r), q: r.q, v: [0, 0, 0], w: [0, 0, 0], asleep: true, held: false, quiet: 0 });
    bodies.forEach(prepare);
    const wake = b => { if (!b.asleep || b.held) return; b.asleep = false; for (const o of bodies) if (o.asleep && !o.held && o.c.some(c => b.c.some(e => Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]) < c[3] + e[3] + 0.02))) wake(o); };
    if (loose) for (const b of bodies) if (Math.hypot(...sub(b.p, loose)) < 1 && low(b) > 0.02) wake(b); // only those that were lying on something
    const frames = [], hits = []; let calm = 0;
    for (let step = 0; step < 240 * 5; step++) {
      for (const b of bodies) {
        if (b.held) {
          if (step <= b.hand) { // up first, to clear the hole and the pegs round it, then across
            const u = step / b.hand, g = t => t * t * t - t * t, over = Math.max(0, (u - 0.28) / 0.72), spin = Math.hypot(...b.w) || 1;
            b.p = b.home.map((x, i) => i === 1 ? x + (b.let_[1] - x) * (1 - (1 - u) ** 3) + b.go[1] * g(u) * b.T : x + (b.let_[i] - x) * smooth(over) + b.go[i] * g(over) * b.T * 0.72);
            b.q = Q.norm(Q.mul(Q.axis(...b.w.map(x => x / spin), spin * b.T * u * u * u / 3), b.q0)); prepare(b); continue;
          }
          b.held = b.asleep = false; b.v = [...b.go];
        }
        if (!b.asleep) { b.v[1] -= G * DT; prepare(b); }
      }
      const cs = []; bodies.forEach((b, i) => { if (!b.asleep) ground(name, b, i, cs); });
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j]; if (a.held || b.held || a.asleep && b.asleep || Math.hypot(...sub(a.p, b.p)) > CLOSE) continue;
        const was = cs.length; touch(a, b, i, j, cs); if (cs.length > was && (a.asleep || b.asleep)) { const s = a.asleep ? b : a; if (Math.hypot(...s.v) > 0.4) wake(a.asleep ? a : b); }
      }
      for (const c of cs) {
        if (c.kind === 'top') return null; // came down on the board
        const a = bodies[c.a], b = c.b >= 0 ? bodies[c.b] : null; c.ra = sub(c.p, a.p); c.rb = b && sub(c.p, b.p);
        const va = velAt(a, c.ra), vn = dot(b ? sub(va, velAt(b, c.rb)) : va, c.n); c.mn = 1 / (massAlong(a, c.ra, c.n) + (b ? massAlong(b, c.rb, c.n) : 0));
        c.target = Math.max(vn < -1.5 ? -vn * (soft && c.kind === 'table' ? 0.10 : 0.32) : 0, Math.min(3, Math.max(0, c.pen - 0.003) * 35));
        c.mu = c.kind === 'table' ? (soft ? 0.6 : 0.36) : 0.22; c.jn = 0; c.jt = [0, 0, 0];
        if (vn < -1.3 && a.quiet <= 0) { hits.push({ t: step * DT, power: Math.min(1, -vn / 17), kind: c.kind, x: c.p[0] }); a.quiet = 10; if (b) b.quiet = 10; }
      }
      for (let it = 0; it < 8; it++) for (const c of cs) {
        const a = bodies[c.a], b = c.b >= 0 ? bodies[c.b] : null, speed = () => { const va = velAt(a, c.ra); return b ? sub(va, velAt(b, c.rb)) : va; };
        let v = speed(); const jn = Math.max(0, c.jn + (c.target - dot(v, c.n)) * c.mn), dj = jn - c.jn; c.jn = jn; push(a, c.ra, c.n, dj); if (b) push(b, c.rb, c.n, -dj);
        v = speed(); const k = dot(v, c.n), t = [v[0] - c.n[0] * k, v[1] - c.n[1] * k, v[2] - c.n[2] * k], tl = Math.hypot(...t); if (tl < 1e-5) continue;
        const dir = t.map(x => x / tl), m = 1 / (massAlong(a, c.ra, dir) + (b ? massAlong(b, c.rb, dir) : 0)), want = c.jt.map((x, i) => x - dir[i] * tl * m), wl = Math.hypot(...want), lim = c.mu * c.jn, f = wl > lim ? lim / wl : 1;
        const nt = want.map(x => x * f), d = sub(nt, c.jt), dl = Math.hypot(...d); c.jt = nt; if (dl > 1e-9) { const u = d.map(x => x / dl); push(a, c.ra, u, dl); if (b) push(b, c.rb, u, -dl); }
      }
      const touching = new Set(cs.flatMap(c => [c.a, c.b])); let moving = false;
      bodies.forEach((b, i) => {
        b.quiet--; if (b.held) { moving = true; return; } if (b.asleep) return;
        if (touching.has(i)) for (let k = 0; k < 3; k++) { b.v[k] *= soft ? 0.982 : 0.993; b.w[k] *= soft ? 0.96 : 0.984; } // rolling takes some effort
        for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * DT;
        const dq = Q.mul([b.w[0] * DT / 2, b.w[1] * DT / 2, b.w[2] * DT / 2, 0], b.q); b.q = Q.norm(b.q.map((x, k) => x + dq[k]));
        if (Math.hypot(...b.v) > 0.20 || Math.hypot(...b.w) > 0.5) moving = true;
      });
      if (step % 2 === 0) { bodies.forEach(prepare); frames.push(bodies.map(b => ({ p: collar(b), q: b.q }))); }
      calm = moving ? 0 : calm + 1; if (calm > 20) break;
    }
    if (calm <= 20) return null;
    const { hx } = Pegboard.plan(name); let piled = false;
    for (const b of bodies) { // all off the board, and in view
      prepare(b); if (b.c.some(c => side * c[0] < 0.5 || Math.abs(c[0]) + c[3] > hx + YARD || Math.abs(c[2] - PEG.z) + c[3] > DEEP)) return null;
      if (low(b) > 0.03) piled = true;
    }
    return { frames, hits, piled, duration: frames.length / 120 };
  }
  const low = b => Math.max(b.c[0][1] - b.c[0][3], Math.min(...b.c.slice(2).map(c => c[1] - c[3]))) - TABLE_Y; // how far off the table its head or its other end is

  // Keeps trying until a throw ends well, hoping for one where nothing's left lying on anything else. Very rarely none does, and
  // then it's laid down instead.
  function toss(name, flying, resting, side, soft) {
    const t0 = performance.now(); let spare = null;
    for (let i = 0; i < 80; i++) { const t = performance.now() - t0; if (t > 200 || spare && t > 90) break; const sim = attempt(name, flying, resting, side, soft); if (sim && !sim.piled) return sim; spare ??= sim; }
    return spare;
  }
  // What the others do when one is taken away from among them, or null if they stay put.
  const settle = (name, resting, side, soft, from) => { if (!resting.length) return null; const sim = attempt(name, null, resting, side, soft, whole(from)); return sim && sim.frames.length > 12 ? sim : null; };
  // Somewhere beside the board with room for one more.
  function gap(name, resting, side) {
    let best = null, most = -1; const { hx } = Pegboard.plan(name);
    for (let i = 0; i < 120; i++) { const p = [side * (hx + rand(0.75, YARD - 0.75)), TABLE_Y + 0.183, PEG.z + rand(-2.4, 2.4)], d = Math.min(9, ...resting.map(r => Math.hypot(r.p[0] - p[0], r.p[2] - p[2]))); if (d > most) { most = d; best = p; } }
    return { p: best, q: Q.mul(Q.axis(0, 1, 0, rand(0, 6.28)), Q.mul(Q.axis(0, 0, 1, -(Math.PI / 2 - 0.098)), Q.axis(0, 1, 0, rand(0, 6.28)))) };
  }
  return { toss, settle, gap, YARD, DEEP };
})();
