// The shapes of the chess pieces, in two sets. They're worked out when a set is first needed. Each piece stands on y = 0
// and faces away from you. Most of it is turned from an outline, as on a lathe, and the rest is carved: knights' heads,
// the cut in a bishop's hat and the cross on a king.
const Chessmen = (() => {
  const HALF = Math.PI / 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // An outline is a list of [x, y, soft]: corners are rounded off by `soft`, and a big one makes a flowing curve.
  function outline(pts, closed) {
    const out = [], n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; if (!p[2] || !closed && (!i || i === n - 1)) { out.push([p[0], p[1]]); return; }
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), t = Math.min(p[2], la / 2, lb / 2), A = [0, 1].map(k => p[k] + (a[k] - p[k]) * t / la), B = [0, 1].map(k => p[k] + (b[k] - p[k]) * t / lb);
      for (let k = 0; k <= 5; k++) { const u = k / 5, v = 1 - u, q = [0, 1].map(d => v * v * A[d] + 2 * u * v * p[d] + u * u * B[d]), l = out.at(-1); if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 1e-4) out.push(q); }
    });
    return out;
  }
  const ball = (r, y, from = -62) => Array.from({ length: 15 }, (_, i) => { const a = (from + (90 - from) * i / 14) * Math.PI / 180; return [i === 14 ? 0 : Math.cos(a) * r, y + Math.sin(a) * r]; });

  // Turned shapes. `cut`: { n, half, y } takes n gaps out of everything above y, each `half` wide either side, as on a rook.
  function turned(into, pts, cut) {
    const prof = outline(pts), m = prof.length, SIDES = 60, at = [];
    if (cut) for (let k = 0; k < cut.n; k++) { const c = (k + 0.5) / cut.n * Math.PI * 2, w = Math.PI / cut.n; for (const [a, b, gap, steps] of [[c - w, c - cut.half, 0, 8], [c - cut.half, c + cut.half, 1, 4], [c + cut.half, c + w, 0, 8]]) for (let i = 0; i <= steps; i++) at.push([a + (b - a) * i / steps, gap]); }
    else for (let j = 0; j <= SIDES; j++) at.push([j / SIDES * Math.PI * 2, 0]);
    // How sharp the edge is at each point, and how open it is to the light.
    const info = prof.map((p, i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(m - 1, i + 1)], d1 = [p[0] - a[0], p[1] - a[1]], d2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2), turn = l1 && l2 ? Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]) / (l1 + l2) * 2 : 0;
      const t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1, N = [t[1] / l, -t[0] / l]; let hi = HALF, lo = -HALF;
      for (const q of prof) { const x = q[0] - p[0], y = q[1] - p[1], r = Math.hypot(x, y), out = x * N[0] + y * N[1]; if (r < 0.004 || out < r * 0.03) continue; const g = Math.atan2(N[0] * y - N[1] * x, out), far = clamp((r - 0.15) / 0.35); if (g > 0) hi = Math.min(hi, g + (HALF - g) * far); else lo = Math.max(lo, g - (HALF + g) * far); }
      return [step(12, 45, turn), (Math.sin(hi) - Math.sin(lo)) / 2];
    });
    const P = (i, j) => { const [a, gap] = at[j], r = prof[i][0], y = gap ? Math.min(cut.y, prof[i][1]) : prof[i][1]; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, J = at.length - 1, face = [];
    for (let j = 0; j < J; j++) for (let i = 0; i < m - 1; i++) { // bands that come to a point in the middle still need a direction
      const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1), u = [b[0] - c[0], b[1] - c[1], b[2] - c[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...k); face.push(l < 1e-9 ? null : k.map(x => x / l));
    }
    const F = (i, j) => i < 0 || i > m - 2 ? null : face[((j + J) % J) * (m - 1) + i];
    for (let j = 0; j < J; j++) for (let i = 0; i < m - 1; i++) {
      const f = F(i, j); if (!f) continue; const s = into.v.length / 9, under = !prof[i][1] && !prof[i + 1][1];
      for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { // smooth across gentle bends, crisp at sharp ones
        const n = [0, 0, 0]; for (const a of [i + di - 1, i + di]) for (const b of [j + dj - 1, j + dj]) { const g = F(a, b); if (g && g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > 0.78) for (let k = 0; k < 3; k++) n[k] += g[k]; }
        const l = Math.hypot(...n) || 1; into.v.push(...P(i + di, j + dj), n[0] / l, n[1] / l, n[2] / l, 22, under ? -1 : info[i + di][0], info[i + di][1]);
      }
      into.idx.push(s, s + 1, s + 2, s + 1, s + 3, s + 2);
    }
  }

  // Carved shapes: `f` is below 0 inside, and grows at about the rate you move away. The surface is found on a grid.
  function carved(into, f, lo, hi, cell) {
    const n = lo.map((a, k) => Math.ceil((hi[k] - a) / cell) + 1), [X, Y, Z] = n, val = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), at = (i, j, k) => (k * Y + j) * X + i;
    for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) val[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
    const C = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1, c >> 1 & 1, c >> 2]), E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      const v = C.map(([a, b, c]) => val[at(i + a, j + b, k + c)]); let mask = 0; v.forEach((x, c) => { if (x < 0) mask |= 1 << c; }); if (!mask || mask === 255) continue;
      const p = [0, 0, 0]; let count = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); for (let d = 0; d < 3; d++) p[d] += C[a][d] + (C[b][d] - C[a][d]) * t; count++; }
      const q = [i, j, k].map((c, d) => lo[d] + (c + p[d] / count) * cell), e = cell * 0.6, g = [0, 1, 2].map(d => { const a = [...q], b = [...q]; a[d] += e; b[d] -= e; return f(...a) - f(...b); }), l = Math.hypot(...g) || 1, N = g.map(x => x / l);
      const off = r => clamp(f(q[0] + N[0] * r, q[1] + N[1] * r, q[2] + N[2] * r) / r), T = Math.abs(N[1]) < 0.9 ? [N[2], 0, -N[0]] : [1, 0, 0], U = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]];
      let bend = 0; for (const D of [T, U]) for (const s of [-0.03, 0.03]) bend += f(q[0] + D[0] * s, q[1] + D[1] * s, q[2] + D[2] * s);
      id[at(i, j, k)] = into.v.length / 9; into.v.push(...q, ...N, 22, clamp(bend / 0.05 - 0.15), 0.25 + 0.75 * (off(0.035) * 0.5 + off(0.10) * 0.5));
    }
    const quad = (a, b, c, d, way) => { if (Math.min(a, b, c, d) < 0) return; into.idx.push(...(way ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); };
    for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
      const a = val[at(i, j, k)] < 0;
      if (a !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
      if (a !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
      if (a !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a);
    }
  }
  function flat(pts) { // how far a point is from a closed outline, below 0 inside, looked up from a table
    const o = outline(pts, true), xs = o.map(p => p[0]), ys = o.map(p => p[1]), pad = 0.16, c = 0.008, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, W = Math.ceil((Math.max(...xs) + pad - x0) / c) + 2, H = Math.ceil((Math.max(...ys) + pad - y0) / c) + 2, t = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = x0 + i * c, y = y0 + j * c; let best = 9, inside = false;
      for (let k = 0, l = o.length - 1; k < o.length; l = k++) {
        const a = o[l], b = o[k], dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); best = Math.min(best, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u));
        if (a[1] > y !== b[1] > y && x < a[0] + dx * (y - a[1]) / dy) inside = !inside;
      }
      t[j * W + i] = inside ? -best : best;
    }
    return (x, y) => { const u = clamp((x - x0) / c, 0, W - 1.001), v = clamp((y - y0) / c, 0, H - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * W + i; return (t[k] * (1 - a) + t[k + 1] * a) * (1 - b) + (t[k + W] * (1 - a) + t[k + W + 1] * a) * b; };
  }
  // A flat shape with rounded faces: `thick` is half how thick it is, and `round` how far in from the edge the rounding goes.
  const cushion = (d, w, thick, round) => { const s = Math.min(1, -d / round); return ((w / thick) ** 2 + (1 - s) ** 2 - 1) * Math.min(thick, round) * 0.5; };
  const mirrored = pts => [...pts, ...pts.slice().reverse().filter(p => p[0]).map(([x, y, s]) => [-x, y, s])];
  const dip = (u, v, a, b, r) => Math.exp(-((u - a) ** 2 + (v - b) ** 2) / (r * r));

  // ---- the traditional set, after Staunton ----
  const foot = (r, k = 1) => [[0, 0], [r, 0, 0.018], [r + 0.006, 0.080 * k, 0.034], [r - 0.034, 0.112 * k, 0.012], [r - 0.036, 0.140 * k, 0.018], [r - 0.080, 0.172 * k, 0.014]];
  const ring = (y, r, inner, h = 0.034) => [[inner, y, 0.008], [r, y + 0.012, 0.014], [r, y + h, 0.014], [inner, y + h + 0.014, 0.008]];
  const traditional = {
    1(m) { turned(m, [...foot(0.298), [0.150, 0.250, 9], [0.104, 0.360, 9], [0.092, 0.475, 9], ...ring(0.492, 0.180, 0.100), ...ball(0.146, 0.680, -50)]); },
    4(m) { turned(m, [...foot(0.332, 1.1), [0.218, 0.290, 9], [0.186, 0.440, 9], [0.188, 0.590, 9], [0.205, 0.625, 0.01], [0.262, 0.645, 0.014], [0.262, 0.680, 0.012], [0.240, 0.696, 0.01], [0.256, 0.905, 0.014], [0.182, 0.905, 0.014], [0.176, 0.800, 0.02], [0, 0.790]], { n: 6, half: 0.19, y: 0.815 }); },
    2(m) {
      turned(m, [...foot(0.332, 1.1), [0.262, 0.215, 0.016], [0, 0.225]]);
      const d = flat([[0.205, 0.17], [0.215, 0.27, 9], [0.245, 0.37, 9], [0.225, 0.47, 9], [0.135, 0.55, 9], [0.070, 0.610, 9], [0.090, 0.655, 9], [0.165, 0.650, 9], [0.235, 0.622, 0.03], [0.300, 0.640, 9], [0.338, 0.690, 9], [0.330, 0.755, 9], [0.262, 0.838, 9], [0.192, 0.925, 9], [0.150, 1.005, 9], [0.128, 1.050, 0.02], [0.108, 1.150, 0.012], [0.030, 1.070, 0.02], [-0.045, 1.050, 9], [-0.150, 0.985, 9], [-0.228, 0.870, 9], [-0.272, 0.720, 9], [-0.278, 0.560, 9], [-0.258, 0.410, 9], [-0.236, 0.290, 9], [-0.235, 0.17]]);
      carved(m, (x, y, z) => {
        const u = -z, e = d(u, y), mane = step(0.105, 0.065, -e) * step(0.045, -0.03, u) * step(0.30, 0.42, y) * step(1.07, 1.02, y), wave = Math.sin((y * 0.9 + u * 1.1 + Math.abs(x) * 1.6) * 92);
        let t = 0.185 + (0.128 - 0.185) * step(0.22, 0.62, y); t += (0.098 - t) * step(0.80, 1.04, y); t += (0.078 - t) * step(0.13, 0.31, u) * step(0.56, 0.64, y);
        t += 0.020 * dip(u, y, 0.075, 0.755, 0.072) + mane * (0.008 + 0.0042 * wave) - 0.016 * dip(u, y, 0.168, 0.880, 0.030) - 0.020 * dip(u, y, 0.300, 0.728, 0.015) - 0.015 * step(0.20, 0.25, u) * Math.exp(-(((y - 0.672 - (0.33 - u) * 0.10) / 0.008) ** 2)) - 0.010 * Math.exp(-(((Math.hypot(u - 0.05, y - 0.76) - 0.115) / 0.016) ** 2)) * step(0.14, 0.02, u) * step(0.94, 0.84, y);
        let f = cushion(e - mane * 0.0022 * wave, x, t, 0.125); if (y > 1.02) f = Math.max(f, 0.014 + (y - 1.05) * 0.16 - Math.abs(x));
        return Math.min(f, Math.hypot(u - 0.170, y - 0.878, Math.abs(x) - 0.074) - 0.0215);
      }, [-0.235, 0.18, -0.39], [0.235, 1.18, 0.33], 0.0098);
    },
    3(m) {
      turned(m, [...foot(0.322, 1.1), [0.165, 0.290, 9], [0.112, 0.430, 9], [0.096, 0.600, 9], ...ring(0.622, 0.196, 0.104), ...ring(0.672, 0.150, 0.100, 0.026), [0.096, 0.730], [0, 0.735]]);
      turned(m, ball(0.043, 1.128, -70)); const d = flat(mirrored([[0, 0.700], [0.098, 0.700, 0.01], [0.150, 0.765, 9], [0.170, 0.850, 9], [0.135, 0.955, 9], [0.072, 1.045, 9], [0.030, 1.095, 0.02], [0, 1.098]]));
      carved(m, (x, y, z) => Math.max(d(Math.hypot(x, z), y), Math.min(0.0155 - Math.abs((y - 0.955) + (z + 0.115)) * 0.707, 0.035 - z)), [-0.20, 0.69, -0.20], [0.20, 1.12, 0.20], 0.0096);
    },
    5(m) {
      turned(m, [...foot(0.360, 1.2), [0.200, 0.330, 9], [0.134, 0.520, 9], [0.112, 0.800, 9], ...ring(0.830, 0.212, 0.118), ...ring(0.880, 0.165, 0.112, 0.028), [0.116, 0.950, 9], [0.140, 1.040, 9], [0.196, 1.205, 0.01]]);
      const pts = outline([[0.1955, 1.200], [0.222, 1.262, 0.012], [0.200, 1.268, 0.010], [0.150, 1.222, 0.03], [0.110, 1.250, 9], [0.040, 1.285, 0.02], [0, 1.286]]); scalloped(m, pts, 9); turned(m, ball(0.052, 1.326, -55));
    },
    6(m) {
      turned(m, [...foot(0.372, 1.2), [0.212, 0.340, 9], [0.145, 0.560, 9], [0.122, 0.880, 9], ...ring(0.910, 0.224, 0.128), ...ring(0.960, 0.180, 0.122, 0.030), [0.126, 1.035, 9], [0.150, 1.120, 9], [0.212, 1.300, 0.014], [0.200, 1.332, 0.014], [0.120, 1.372, 9], [0.052, 1.392, 0.02], [0.048, 1.412, 0.01], [0, 1.414]]);
      const d = flat([[0.030, 1.395], [0.017, 1.470, 0.02], [0.082, 1.456, 0.008], [0.082, 1.536, 0.008], [0.017, 1.520, 0.02], [0.036, 1.598, 0.008], [-0.036, 1.598, 0.008], [-0.017, 1.520, 0.02], [-0.082, 1.536, 0.008], [-0.082, 1.456, 0.008], [-0.017, 1.470, 0.02], [-0.030, 1.395]]);
      carved(m, (x, y, z) => cushion(d(x, y), z, 0.026, 0.016), [-0.10, 1.385, -0.045], [0.10, 1.615, 0.045], 0.0065);
    },
  };
  function scalloped(into, pts, n) { // a queen's crown: the rim rises and falls
    const rise = (r, y, a) => [r, y + Math.max(0, y - 1.235) * (r > 0.17 ? 1 : 0) * (1.1 * Math.abs(Math.cos(a * n / 2)) - 0.35) * 1.6], SIDES = 108, m = pts.length, s = into.v.length / 9, P = (i, j) => { const a = j / SIDES * Math.PI * 2, [r, y] = rise(...pts[i], a); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let j = 0; j <= SIDES; j++) for (let i = 0; i < m; i++) {
      const a = P(Math.max(0, i - 1), j), b = P(Math.min(m - 1, i + 1), j), c = P(i || 0, j - 1), d = P(i, j + 1), u = b.map((x, k) => x - a[k]), v = d.map((x, k) => x - c[k]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N);
      into.v.push(...P(i, j), ...(l > 1e-8 ? N.map(x => x / l) : [0, 1, 0]), 22, pts[i][0] > 0.195 && pts[i][1] > 1.25 ? 0.8 : 0, 0.45 + 0.55 * step(0.06, 0.19, pts[i][0]));
      if (j < SIDES && i < m - 1) { const q = s + j * m + i; into.idx.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
    }
  }

  // ---- the modern set: plain cones, with one simple shape on top of each ----
  const cone = (r, neck, y) => [[0, 0], [r, 0, 0.014], [r, 0.040, 0.014], [r * 0.80, 0.120, 9], [neck + (r - neck) * 0.28, y * 0.42, 9], [neck, y * 0.82, 9], [neck, y, 0.012]];
  const modern = {
    1(m) { turned(m, [...cone(0.285, 0.082, 0.460), ...ball(0.152, 0.590, -57)]); },
    4(m) { turned(m, [[0, 0], [0.315, 0, 0.014], [0.315, 0.040, 0.014], [0.252, 0.130, 9], [0.196, 0.320, 9], [0.196, 0.480, 9], [0.246, 0.640, 9], [0.256, 0.800, 0.014], [0.170, 0.800, 0.014], [0.164, 0.690, 0.02], [0, 0.684]], { n: 4, half: 0.24, y: 0.700 }); },
    2(m) {
      turned(m, [[0, 0], [0.315, 0, 0.014], [0.315, 0.040, 0.014], [0.262, 0.105, 9], [0.232, 0.190, 0.02], [0, 0.200]]);
      const d = flat([[0.180, 0.14], [0.168, 0.300, 9], [0.130, 0.440, 9], [0.085, 0.560, 0.05], [0.245, 0.500, 0.03], [0.325, 0.600, 0.05], [0.215, 0.800, 9], [0.120, 0.960, 9], [0.060, 1.060, 0.015], [-0.060, 0.960, 9], [-0.185, 0.800, 9], [-0.215, 0.560, 9], [-0.180, 0.360, 9], [-0.185, 0.14]]);
      carved(m, (x, y, z) => Math.max(cushion(d(-z, y), x, 0.155 - 0.065 * step(0.15, 1.0, y), 0.034), 0.026 - Math.hypot(-z - 0.105, y - 0.775)), [-0.20, 0.15, -0.36], [0.20, 1.08, 0.25], 0.0098);
    },
    3(m) {
      turned(m, [...cone(0.305, 0.074, 0.600), [0, 0.602]]); const d = flat(mirrored([[0, 0.575], [0.072, 0.575, 0.01], [0.160, 0.690, 9], [0.158, 0.800, 9], [0.085, 0.960, 9], [0.020, 1.085, 0.02], [0, 1.090]]));
      carved(m, (x, y, z) => Math.max(d(Math.hypot(x, z), y), Math.min(0.0165 - Math.abs((y - 0.880) + (z + 0.110)) * 0.707, 0.055 - z)), [-0.19, 0.56, -0.19], [0.19, 1.11, 0.19], 0.0096);
    },
    5(m) { turned(m, [...cone(0.345, 0.086, 0.820), [0.150, 0.980, 9], [0.232, 1.150, 0.010], [0.212, 1.158, 0.008], [0.140, 1.095, 9], [0.060, 1.076, 0.02], [0, 1.076]]); turned(m, ball(0.092, 1.165, -80)); },
    6(m) {
      turned(m, [...cone(0.358, 0.092, 0.900), [0.145, 1.040, 9], [0.212, 1.225, 0.012], [0.205, 1.245, 0.012], [0, 1.250]]);
      const d = flat([[0.024, 1.23], [0.024, 1.318, 0.004], [0.078, 1.318, 0.006], [0.078, 1.366, 0.006], [0.024, 1.366, 0.004], [0.024, 1.440, 0.006], [-0.024, 1.440, 0.006], [-0.024, 1.366, 0.004], [-0.078, 1.366, 0.006], [-0.078, 1.318, 0.006], [-0.024, 1.318, 0.004], [-0.024, 1.23]]);
      carved(m, (x, y, z) => cushion(d(x, y), z, 0.026, 0.011), [-0.09, 1.22, -0.04], [0.09, 1.455, 0.04], 0.0062);
    },
  };
  const SETS = { traditional, modern };
  // How wide the foot of each is, and how tall it stands.
  const SIZE = { traditional: { 1: [0.304, 0.83], 2: [0.338, 1.15], 3: [0.328, 1.17], 4: [0.338, 0.91], 5: [0.366, 1.38], 6: [0.378, 1.60] }, modern: { 1: [0.285, 0.74], 2: [0.315, 1.06], 3: [0.305, 1.09], 4: [0.315, 0.80], 5: [0.345, 1.26], 6: [0.358, 1.44] } };
  const shape = (set, kind) => { const m = { v: [], idx: [] }; SETS[set][kind](m); return m; };
  return { shape, SIZE };
})();
