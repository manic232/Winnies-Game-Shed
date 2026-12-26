// Rigid-body dice throw. The whole throw is worked out before it is shown, so the
// numbers (chosen fairly beforehand by Rules.rollDie) can be put on the faces that
// the physics leaves on top. Nothing is nudged on screen to reach a result.
// Once in a while a die bounces over the rim and comes to rest on the table.

// ---- small quaternion helpers, [x, y, z, w] ----
const Q = {
  mul: (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  norm: q => { const l = Math.hypot(q[0], q[1], q[2], q[3]); return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  axis: (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; },
  rot: (q, v) => {
    const [x, y, z, w] = q;
    const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
  },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
  slerp: (a, b, t) => {
    let d = Q.dot(a, b), s = 1;
    if (d < 0) { d = -d; s = -1; }
    let u = 1 - t, v = t;
    if (d < 0.9995) { const th = Math.acos(d), sn = Math.sin(th); u = Math.sin(u * th) / sn; v = Math.sin(v * th) / sn; }
    return Q.norm([a[0] * u + b[0] * v * s, a[1] * u + b[1] * v * s, a[2] * u + b[2] * v * s, a[3] * u + b[3] * v * s]);
  },
  random: () => Q.norm([0, 0, 0, 0].map(() => Math.random() + Math.random() + Math.random() - 1.5 || 0.1)),
};

// Which way each number faces on an unrotated die. Opposite faces add up to 7.
const FACE = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] };

// The 24 ways a cube can be turned onto itself.
const CUBE_TURNS = (() => {
  const list = [], H = Math.PI / 2;
  const tops = [[0, 0, 0, 1], Q.axis(1, 0, 0, H), Q.axis(1, 0, 0, -H), Q.axis(1, 0, 0, 2 * H), Q.axis(0, 0, 1, H), Q.axis(0, 0, 1, -H)];
  for (const t of tops) for (let i = 0; i < 4; i++) list.push(Q.norm(Q.mul(Q.axis(0, 1, 0, i * H), t)));
  return list;
})();

const DIE_RADIUS = 0.13; // corner rounding, for a die with sides of 1

// The two trays, in units of one die. +z is towards the player. The felt is at height 0.
const TRAY = { x: 0, z: -0.95, hx: 4.7, hz: 2.75, r: 0.5 };
const KEEP = { x: 0, z: 3.42, hx: 3.4, hz: 0.74, r: 0.3 };
const RIM = 0.46, RIM_TOP = 0.6, TABLE_Y = -0.3;

const Physics = (() => {
  const R = DIE_RADIUS, H = 0.5 - R, DT = 1 / 240, G = 46, INV_I = 6;
  const CORNERS = [], EDGES = [];
  for (let i = 0; i < 8; i++) CORNERS.push([i & 1 ? H : -H, i & 2 ? H : -H, i & 4 ? H : -H]);
  for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) EDGES.push([i, i | b]);

  const LATTICE = []; // corners, edge middles and face middles, so a rim can't slip between corners
  for (const x of [-H, 0, H]) for (const y of [-H, 0, H]) for (const z of [-H, 0, H]) if (x || y || z) LATTICE.push([x, y, z]);

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // Signed distance and inward normal for the tray's rounded-rectangle wall.
  function wall(tray, x, z) {
    const px = x - tray.x, pz = z - tray.z, sx = Math.sign(px) || 1, sz = Math.sign(pz) || 1;
    const qx = Math.abs(px) - (tray.hx - tray.r), qz = Math.abs(pz) - (tray.hz - tray.r);
    if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz); return { d: l - tray.r, n: [-sx * qx / l, 0, -sz * qz / l] }; }
    return qx > qz ? { d: qx - tray.r, n: [-sx, 0, 0] } : { d: qz - tray.r, n: [0, 0, -sz] };
  }

  // What's round a tray, for a die that gets out of it: the trays that have rims, how wide those are and how high, how far down the table is, whether it's a good place
  // for it to stop, what it mustn't touch on the way, and how it's thrown. Another game's tray has its own, as `out`.
  const USUAL = {
    trays: [TRAY, KEEP], rim: RIM, top: RIM_TOP, table: TABLE_Y,
    good: p => wall(KEEP, p[0], p[2]).d > RIM + 0.75 && Math.abs(p[0]) < 6.9 && p[2] > -6 && p[2] < 4.5, // clear of both trays, and near enough to stay in view
    lost: p => p[1] < 1.5 && wall(KEEP, p[0], p[2]).d < 0.3, // it would hit the kept dice
    start: (s, slot) => ({ s, p: [s * (2 + slot * 1.75 + Math.random() * 0.3), 3.1 + Math.random(), TRAY.z + TRAY.hz + 2.6], v: [s * (3 + Math.random() * 9), Math.random() * 6, -4 - Math.random() * 10] }), // s: which side it leaves by; the other dice start on the far side
  };

  // A die that can leave the tray meets the real rims and the table, not endless walls.
  function roam(b, i, out, { trays, rim, top, table }) {
    for (const c of b.c) {
      const y = trays.some(t => wall(t, c[0], c[2]).d <= 0) ? 0 : table;
      if (c[1] < y + R) out.push({ a: i, b: -1, n: [0, 1, 0], pen: y + R - c[1], p: [c[0], c[1] - R, c[2]], kind: y ? 'table' : 'felt' });
    }
    if (b.p[1] > top + 1) return;
    for (const k of LATTICE) {
      const r = Q.rot(b.q, k), c = [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]];
      for (const t of trays) {
        const w = wall(t, c[0], c[2]);
        if (w.d < -R || w.d > rim + R) continue;
        const u = w.d - rim / 2, v = c[1] - (top + table) / 2, qu = Math.abs(u) - rim / 2, qv = Math.abs(v) - (top - table) / 2;
        const ou = Math.max(qu, 0), ov = Math.max(qv, 0), l = Math.hypot(ou, ov);
        let d, nu, nv;
        if (l > 1e-6) { d = l; nu = Math.sign(u) * ou / l; nv = Math.sign(v) * ov / l; }
        else if (qu > qv) { d = qu; nu = Math.sign(u) || 1; nv = 0; } else { d = qv; nu = 0; nv = 1; }
        if (d < R) { const n = [-w.n[0] * nu, nv, -w.n[2] * nu]; out.push({ a: i, b: -1, n, pen: R - d, p: [c[0] - n[0] * R, c[1] - n[1] * R, c[2] - n[2] * R], kind: 'wood' }); }
      }
    }
  }
  const escaped = p => wall(TRAY, p[0], p[2]).d > RIM;

  // Closest points between segments p1-q1 and p2-q2 (parameters s, t).
  function segments(p1, q1, p2, q2) {
    const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
    const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
    let s = den > 1e-6 ? clamp((b * f - c * e) / den, 0, 1) : 0.5;
    let t = (b * s + f) / e;
    if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    return { s, t, a: [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], b: [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t] };
  }

  function cornerVsBox(A, B, ia, ib, out) {
    const inv = [-B.q[0], -B.q[1], -B.q[2], B.q[3]];
    for (const c of A.c) {
      const p = Q.rot(inv, sub(c, B.p));
      const q = [Math.abs(p[0]) - H, Math.abs(p[1]) - H, Math.abs(p[2]) - H];
      const o = [Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)], len = Math.hypot(...o);
      let d, n;
      if (len > 1e-6) { d = len; n = [Math.sign(p[0]) * o[0] / len, Math.sign(p[1]) * o[1] / len, Math.sign(p[2]) * o[2] / len]; }
      else { const k = q[0] > q[1] ? (q[0] > q[2] ? 0 : 2) : (q[1] > q[2] ? 1 : 2); d = q[k]; n = [0, 0, 0]; n[k] = Math.sign(p[k]) || 1; }
      const pen = 2 * R - d;
      if (pen > 0) { n = Q.rot(B.q, n); out.push({ a: ia, b: ib, n, pen, p: [c[0] - n[0] * R, c[1] - n[1] * R, c[2] - n[2] * R], kind: 'dice' }); }
    }
  }

  function edgeVsEdge(A, B, ia, ib, out) {
    for (const e of EDGES) for (const f of EDGES) {
      const s = segments(A.c[e[0]], A.c[e[1]], B.c[f[0]], B.c[f[1]]);
      if (s.s < 0.01 || s.s > 0.99 || s.t < 0.01 || s.t > 0.99) continue; // corners are handled above
      const v = sub(s.a, s.b), d = Math.hypot(...v);
      if (d < 2 * R && d > 1e-5) {
        const n = [v[0] / d, v[1] / d, v[2] / d];
        out.push({ a: ia, b: ib, n, pen: 2 * R - d, p: [s.b[0] + n[0] * R, s.b[1] + n[1] * R, s.b[2] + n[2] * R], kind: 'dice' });
      }
    }
  }

  const velAt = (b, r) => { const c = cross(b.w, r); return [b.v[0] + c[0], b.v[1] + c[1], b.v[2] + c[2]]; };
  function push(b, r, n, j) {
    b.v[0] += n[0] * j; b.v[1] += n[1] * j; b.v[2] += n[2] * j;
    const t = cross(r, n);
    b.w[0] += t[0] * j * INV_I; b.w[1] += t[1] * j * INV_I; b.w[2] += t[2] * j * INV_I;
  }
  const massAlong = (r, n) => { const c = cross(r, n); return 1 + INV_I * dot(c, c); };

  // `strays` maps a die's index to the start that sends it over the rim.
  function attempt(n, strays = {}, tray = TRAY) {
    const first = Object.values(strays)[0], side = first ? -first.s : Math.random() < 0.5 ? -1 : 1, aim = -side * (1 + Math.random() * 5);
    const round = tray.out || USUAL, bodies = [], soft = tray.soft || 1; // thrown more gently where there's less room
    for (let i = 0; i < n; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      bodies.push({
        p: [tray.x + side * 1.6 * Math.min(1, tray.hx / 4.7) + (col - (Math.min(n, 3) - 1) / 2) * 1.45 + Math.random() * 0.2, 3.1 + row * 1.5 + Math.random() * 0.3, tray.z + tray.hz + 2.6 + row * 0.6 + Math.random() * 0.4],
        q: Q.random(), v: [(aim + (Math.random() - 0.5) * 3) * soft, 0.5 + Math.random() * 2, (-14 - Math.random() * 5) * soft],
        w: [0, 0, 0].map(() => (Math.random() - 0.5) * 34), c: [], inside: false, quiet: 0,
      });
      if (strays[i]) { const s = strays[i]; Object.assign(bodies[i], { p: [...s.p], q: s.q, v: [...s.v], w: [...s.w], stray: true }); }
    }
    const frames = [], hits = [];
    let calm = 0, escapeAt = 0;
    for (let step = 0; step < 240 * 5; step++) {
      for (const b of bodies) {
        b.v[1] -= G * DT;
        b.c = CORNERS.map(k => { const r = Q.rot(b.q, k); return [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]]; });
      }
      const cs = [];
      bodies.forEach((b, i) => {
        if (b.stray) {
          if (round.lost(b.p)) b.lost = true;
          if (!escapeAt && b.p[2] < tray.z + tray.hz && wall(tray, b.p[0], b.p[2]).d > round.rim) escapeAt = step * DT;
          return roam(b, i, cs, round);
        }
        if (!b.inside && wall(tray, b.p[0], b.p[2]).d < -0.9) b.inside = true;
        if (!b.inside && b.c.some(c => c[1] < R)) b.lost = true; // it came down on the edge
        for (const c of b.c) {
          if (c[1] < R) cs.push({ a: i, b: -1, n: [0, 1, 0], pen: R - c[1], p: [c[0], c[1] - R, c[2]], kind: 'felt' });
          if (b.inside) {
            const w = wall(tray, c[0], c[2]);
            if (w.d > -R) cs.push({ a: i, b: -1, n: w.n, pen: w.d + R, p: [c[0] - w.n[0] * R, c[1], c[2] - w.n[2] * R], kind: 'wood' });
          }
        }
      });
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const d = sub(bodies[i].p, bodies[j].p);
        if (dot(d, d) > 3) continue;
        cornerVsBox(bodies[i], bodies[j], i, j, cs);
        const back = [];
        cornerVsBox(bodies[j], bodies[i], j, i, back);
        cs.push(...back);
        edgeVsEdge(bodies[i], bodies[j], i, j, cs);
      }
      if (bodies.some(b => b.lost)) return null;
      const touching = new Set();
      for (const c of cs) {
        const A = bodies[c.a], B = c.b >= 0 ? bodies[c.b] : null;
        touching.add(c.a); if (B) touching.add(c.b);
        c.ra = sub(c.p, A.p); c.rb = B && sub(c.p, B.p);
        const va = velAt(A, c.ra), v = B ? sub(va, velAt(B, c.rb)) : va, vn = dot(v, c.n);
        c.mn = 1 / (massAlong(c.ra, c.n) + (B ? massAlong(c.rb, c.n) : 0));
        const flat = c.kind === 'felt' || c.kind === 'table', bounce = c.kind === 'felt' ? 0.34 : 0.45;
        c.target = Math.max(vn < -1.2 ? -vn * bounce : 0, Math.min(6, Math.max(0, c.pen - 0.004) * 45));
        c.mu = flat ? 0.5 : 0.18;
        c.jn = 0; c.jt = [0, 0, 0];
        if (vn < -1.6 && A.quiet <= 0) {
          hits.push({ t: step * DT, power: Math.min(1, -vn / 16), kind: c.kind, x: c.p[0] });
          A.quiet = 14; if (B) B.quiet = 14;
        }
      }
      for (const b of bodies) b.quiet--;
      for (let it = 0; it < 10; it++) for (const c of cs) {
        const A = bodies[c.a], B = c.b >= 0 ? bodies[c.b] : null;
        let va = velAt(A, c.ra), v = B ? sub(va, velAt(B, c.rb)) : va;
        const jn = Math.max(0, c.jn + (c.target - dot(v, c.n)) * c.mn), dj = jn - c.jn;
        c.jn = jn;
        push(A, c.ra, c.n, dj); if (B) push(B, c.rb, c.n, -dj);
        va = velAt(A, c.ra); v = B ? sub(va, velAt(B, c.rb)) : va;
        const k = dot(v, c.n), t = [v[0] - c.n[0] * k, v[1] - c.n[1] * k, v[2] - c.n[2] * k], tl = Math.hypot(...t);
        if (tl > 1e-5) {
          const dir = [t[0] / tl, t[1] / tl, t[2] / tl];
          const m = 1 / (massAlong(c.ra, dir) + (B ? massAlong(c.rb, dir) : 0));
          const want = [c.jt[0] - dir[0] * tl * m, c.jt[1] - dir[1] * tl * m, c.jt[2] - dir[2] * tl * m];
          const wl = Math.hypot(...want), lim = c.mu * c.jn, f = wl > lim ? lim / wl : 1;
          const nt = [want[0] * f, want[1] * f, want[2] * f], d = sub(nt, c.jt), dl = Math.hypot(...d);
          c.jt = nt;
          if (dl > 1e-9) { const u = [d[0] / dl, d[1] / dl, d[2] / dl]; push(A, c.ra, u, dl); if (B) push(B, c.rb, u, -dl); }
        }
      }
      let moving = false;
      bodies.forEach((b, i) => {
        if (touching.has(i)) for (let k = 0; k < 3; k++) { b.v[k] *= 0.9985; b.w[k] *= 0.995; }
        for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * DT;
        const dq = Q.mul([b.w[0] * DT / 2, b.w[1] * DT / 2, b.w[2] * DT / 2, 0], b.q);
        b.q = Q.norm([b.q[0] + dq[0], b.q[1] + dq[1], b.q[2] + dq[2], b.q[3] + dq[3]]);
        if (Math.hypot(...b.v) > 0.25 || Math.hypot(...b.w) > 0.4) moving = true;
      });
      if (step % 2 === 0) frames.push(bodies.map(b => ({ p: [...b.p], q: b.q })));
      calm = moving ? 0 : calm + 1;
      if (calm > 24) break;
    }
    // Reject the throw if a die is leaning, stacked or outside the tray.
    const ends = [];
    for (const b of bodies) {
      let up = 0, best = -1;
      for (let v = 1; v <= 6; v++) { const y = Q.rot(b.q, FACE[v])[1]; if (y > best) { best = y; up = v; } }
      const rest = b.stray ? round.table + 0.5 : 0.5;
      if (calm <= 24 || best < 0.995 || Math.abs(b.p[1] - rest) > 0.03) return null;
      if (b.stray ? wall(tray, b.p[0], b.p[2]).d < round.rim + 0.75 || !round.good(b.p) : CORNERS.some(k => { const r = Q.rot(b.q, k); return wall(tray, b.p[0] + r[0], b.p[2] + r[2]).d > 0.02 - R; })) return null; // no part of it may be in the edge
      const u = Q.rot(b.q, FACE[up]), ax = cross(u, [0, 1, 0]), l = Math.hypot(...ax);
      const flat = l > 1e-6 ? Q.mul(Q.axis(ax[0] / l, ax[1] / l, ax[2] / l, Math.asin(Math.min(1, l))), b.q) : b.q;
      ends.push({ up, p: [b.p[0], rest, b.p[2]], q: Q.norm(flat) });
    }
    // A stray should look like an accident: off the felt or the rim first, then the table.
    if (bodies.some(b => b.stray) && !(hits.find(h => h.kind !== 'dice') || {}).kind?.match(/felt|wood/)) return null;
    return { frames, hits, ends, escapeAt };
  }

  // Throws one die per entry in `values`. Returns frames at 120 per second, already
  // turned so that each die finishes with its value on top. `strayCount` dice are
  // sent over the rim if a convincing way to do it turns up quickly enough. `tray` is where they're thrown, if it isn't Five Dice's.
  function throwDice(values, strayCount = 0, tray = TRAY) {
    let sim = null;
    const n = values.length, t0 = performance.now(), strays = {};
    const spent = () => performance.now() - t0;
    while (strayCount && !sim && spent() < 260) {
      if (strayCount > 1 && spent() > 130) { strayCount = 1; delete strays[n - 2]; } // two is proving awkward
      const s = Math.random() < 0.5 ? -1 : 1;
      for (let k = 0; k < strayCount;) { // find each one a way out on its own first
        const start = { ...(tray.out || USUAL).start(s, k), q: Q.random(), w: [0, 0, 0].map(() => (Math.random() - 0.5) * 34) };
        if (attempt(1, { 0: start }, tray)) strays[n - 1 - k++] = start;
        else if (spent() > 260) break;
      }
      if (Object.keys(strays).length === strayCount) for (let i = 0; i < 8 && !sim && spent() < 260; i++) sim = attempt(n, strays, tray);
    }
    const out = sim ? Object.keys(strays).map(Number) : [];
    for (let i = 0; i < 60 && !sim; i++) sim = attempt(n, {}, tray);
    if (!sim) return null;
    const turns = values.map((v, i) => {
      const f = FACE[sim.ends[i].up];
      const ok = CUBE_TURNS.filter(t => dot(Q.rot(t, FACE[v]), f) > 0.9);
      return ok[Math.floor(Math.random() * ok.length)];
    });
    const last = sim.frames.length - 1;
    sim.frames.forEach((fr, k) => fr.forEach((d, i) => {
      const t = clamp((k - (last - 24)) / 24, 0, 1), e = sim.ends[i]; // settle the last fraction of a degree
      d.q = Q.mul(t > 0 ? Q.slerp(d.q, e.q, t) : d.q, turns[i]);
      d.p[1] += (e.p[1] - d.p[1]) * t;
    }));
    return { frames: sim.frames, hits: sim.hits, duration: last / 120, strays: out, escapeAt: sim.escapeAt };
  }

  return { throwDice, escaped, strayChance: 1 / 30 };
})();
