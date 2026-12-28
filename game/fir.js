// The Christmas tree in December: a fir in a pot wrapped in sacking, as solid as the plant that's there the rest of the year.
// Every needle's a triangle, and there are about four hundred thousand of them, so the twigs are only made once each in a few
// sizes and then put wherever they grow. The lights really light up the needles, the baubles and the wall round them. They're in
// four sets, and shed.js makes each set brighten and dim in its own time, which is how they twinkle.
//
// Places are in metres: y is up from the floor, z is out from the wall, and it grows from the middle of its pot at 0, 0.
const Fir = (() => {
  const SIZE = 12, BOX = { x: 0.48, top: 1.48, back: 0.34, front: 0.48 }, MOST = 96, SETS = 4;
  const NEEDLE = 1, BARK = 2, SACK = 3, STAR = 4, BAUBLE = 5, BULB = 6, TILE = 7, WIRE = 8, RIBBON = 9, HALO = 10; // what each part's made of
  const TINT = [[1, .50, .10], [1, .10, .05], [1, .66, .28], [.12, .85, .25], [1, .50, .10], [.12, .36, 1]], LOW = 0.275, TOP = 1.27, wide = y => 0.030 + 0.298 * Math.pow(Math.max(0, (TOP - y) / (TOP - LOW)), 0.88);
  let seed = 4711; const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, apart = (p, q) => Math.hypot(...add(p, q, -1));

  // The twigs, in four lengths and two of each: needles all the way round, but thinnest underneath. A corner's how far along it is, and how far off its middle.
  const STEPS = [7, 13, 19, 25], twigs = () => STEPS.flatMap(n => [0, 1].map(() => {
    const out = [], put = (off, nrm, kind, tip, t) => out.push(...off, ...nrm, kind, tip, t, 0);
    for (let i = 0; i <= n; i++) for (let k = 0; k < 3; k++) { const a = i * 2.4 + k * 2.0944 + rand(-0.4, 0.4), q = i / n, side = [0, Math.cos(a), Math.sin(a) * 0.75 + 0.22], d = unit(add([rand(0.55, 0.95), 0, 0], side)), l = rand(0.0105, 0.0160) * (1 - 0.28 * q), s = unit(cross(d, side)).map(v => v * 0.00125); put(s, side, NEEDLE, 0, q); put(s.map(v => -v), side, NEEDLE, 0, q); put(d.map(v => v * l), side, NEEDLE, 1, q); }
    for (let k = 0; k < 3; k++) { const [p, q] = [k, k + 1].map(i => [0, Math.cos(i * 2.0944), Math.sin(i * 2.0944)]); for (const [c, t] of [[p, 0], [q, 0], [p, 1], [q, 0], [q, 1], [p, 1]]) put(c.map(v => v * 0.0011), c, BARK, 0, t); }
    return new Float32Array(out);
  }));

  let bulbs = [];
  function grow() {
    seed = 4711; const out = [], put = (p, n, w, a) => out.push(...p, ...n, ...w, ...a), sprigs = STEPS.flatMap(() => [[], []]), ends = [], perches = [];
    // A sheet of squares over two numbers from 0 to 1, a pipe along a line, and a ball.
    const sheet = (nu, nv, at, what, turn = 1) => { const p = [], e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, a = add(at(Math.min(1, u + e), v), at(Math.max(0, u - e), v), -1), b = add(at(u, Math.min(1, v + e)), at(u, Math.max(0, v - e)), -1); p.push([at(u, v), unit(cross(a, b)).map(k => k * turn), ...what(u, v)]); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; for (const k of [a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1]) put(...p[k]); } };
    const tube = (path, r, kind, own = 0, sides = 6, steps = 10, ao = 1) => sheet(sides, steps, (u, v) => { const q = path(v), t = unit(add(path(Math.min(1, v + 0.01)), path(Math.max(0, v - 0.01)), -1)), s = unit(cross(t, [0.31, 0.12, 0.95])), n = cross(s, t), a = u * Math.PI * 2; return add(add(q, s, Math.cos(a) * r(v)), n, Math.sin(a) * r(v)); }, (u, v) => [[kind, u, v, own], [1, ao]], -1);
    const ball = (c, r, kind, own, k = 1, nu = 18, nv = 12) => { const p = (i, j) => { const a = i / nu * 6.2832, b = j / nv * 3.14159; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) { const n = p(a, b); put([c[0] + n[0] * r, c[1] + n[1] * r * k, c[2] + n[2] * r], unit([n[0], n[1] / k, n[2]]), [kind, a / nu, b / nv, own], [1, 1]); } };
    const trunk = y => [0.012 * Math.sin(y * 5), y, 0.008 * Math.sin(y * 4 + 1)]; tube(v => trunk(0.15 + 1.13 * v), v => 0.021 - 0.017 * v, BARK, 0, 10, 16, 0.5);

    // The pot, in sacking tied with a ribbon.
    const fold = a => 1 + 0.018 * Math.sin(a * 9) + 0.014 * Math.sin(a * 15 + 1), line = [[0.070, 0.002], [0.078, 0.012], [0.088, 0.075], [0.090, 0.135], [0.086, 0.152], [0.095, 0.172], [0.106, 0.196], [0.099, 0.196], [0.088, 0.176], [0.020, 0.172]];
    sheet(72, 27, (u, v) => { const k = v * (line.length - 1), i = Math.min(line.length - 2, Math.floor(k)), f = k - i, [r, y] = line[i].map((q, j) => q + (line[i + 1][j] - q) * f), a = u * 6.28319, up = Math.max(0, y - 0.155) / 0.04; return [Math.cos(a) * r * fold(a), y + up * 0.007 * Math.sin(a * 11), Math.sin(a) * r * fold(a)]; }, (u, v) => [[SACK, u, v, 0], [1, 1]]);
    tube(v => { const a = v * 6.28319; return [Math.cos(a) * 0.0895 * fold(a), 0.152, Math.sin(a) * 0.0895 * fold(a)]; }, () => 0.0036, RIBBON, 0, 6, 60);
    for (const s of [-1, 1]) { tube(v => [0.012 + s * 0.052 * Math.sin(v * 3.14159), 0.153 + 0.022 * Math.sin(v * 6.28319), 0.094 + 0.010 * Math.sin(v * 3.14159)], () => 0.0034, RIBBON, 0, 6, 22); tube(v => [0.012 + s * 0.026 * v, 0.153 - 0.050 * v, 0.095 - 0.004 * v], () => 0.0030, RIBBON, 0, 6, 8); }

    // The boughs. A real fir grows them in tiers, a year at a time, with thinner ones between, and no two the same length.
    const sprig = (p, d, l, tip, ao, own) => { const n = l / 0.0033, k = STEPS.reduce((best, s, i) => Math.abs(s - n) < Math.abs(STEPS[best] - n) ? i : best, 0); sprigs[k * 2 + (rand() < 0.5 ? 1 : 0)].push([...p, l, ...d, tip, ao, own]); };
    const lop = Array.from({ length: 7 }, () => rand(-0.12, 0.12)), bough = (y, a, long, thin) => {
      const D = [Math.cos(a), 0, Math.sin(a)], room = D[2] < 0 ? Math.min(long, 0.30 / Math.max(0.3, -D[2])) : long, k = (y - LOW) / (TOP - LOW), rise = -0.17 + 0.58 * k + rand(-0.10, 0.10), side = rand(-0.12, 0.12), from = trunk(y), at = t => [from[0] + D[0] * room * t - D[2] * side * room * t * t, from[1] + room * (rise * t - 0.18 * Math.sin(t * 2.2) * (1 - k) + 0.20 * t * t), from[2] + D[2] * room * t + D[0] * side * room * t * t]; // there's less room towards the wall
      tube(at, v => (0.0050 - 0.0036 * v) * Math.min(1, 0.45 + room * 2), BARK, 1, 5, 7, 0.55); const own = rand(0, 100), deep = p => Math.max(0.10, Math.min(1, Math.pow(Math.hypot(p[0], p[2]) / (wide(p[1]) * 0.98 + 0.012), 1.5) + 0.05));
      for (let t = thin ? 0.32 : 0.18; t < 0.97; t += Math.max(0.044, 0.0148 / room)) { const p = at(t), d = unit(add(at(Math.min(1, t + 0.03)), at(t - 0.03), -1)), S = unit(cross(d, [0, 1, 0])); for (const s of [-1, 1]) { const q = rand(0.60, 0.95), l = (Math.min(0.092, room * 0.52) * (1.08 - 0.70 * t) + 0.009) * rand(0.72, 1.12), dir = unit(add(add(d, S, s * q), [0, 1, 0], rand(-0.10, 0.20))); sprig(p, dir, l, t, deep(add(p, dir, l * 0.6)), own + s); } }
      const d = unit(add(at(1), at(0.93), -1)); sprig(at(0.93), d, Math.min(0.05, room * 0.24) + 0.010, 1, 1, own); ends.push({ at: at(1), a, room }); for (let t = 0.60; t < 1; t += 0.08) perches.push(add(at(t), [0, 1, 0], 0.005));
    };
    const TIERS = 12; for (let k = 0; k < TIERS; k++) {
      const u = k / (TIERS - 1), y = LOW + 0.055 + (TOP - LOW - 0.115) * Math.pow(u, 0.94), R = wide(y - 0.045), n = Math.round(10 + R / 0.034), turn = rand(0, 6.28);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + turn + rand(-0.2, 0.2); bough(y + rand(-0.010, 0.010), a, R * rand(0.84, 1.13) * (1 + lop[k % 7] + 0.10 * Math.sin(a + 1.2) + 0.05 * Math.sin(2 * a + k)), false); }
      if (k) for (let i = 0; i < n + 2; i++) bough(y - rand(0.016, 0.062), rand(0, 6.283), R * rand(0.58, 0.95), true);
    }
    for (let i = 0; i < 5; i++) sprig([0, TOP - 0.05 + i * 0.012, 0], unit([Math.cos(i * 2.4) * 0.35, 1, Math.sin(i * 2.4) * 0.35]), 0.034, 1, 1, i);
    for (let i = 0; i < 190; i++) { const a = rand(0, 6.283), r = 0.08 + 0.26 * Math.sqrt(rand()), t = rand(0, 6.283), p = [Math.cos(a) * r, 0.0022, Math.sin(a) * r], d = [Math.cos(t), 0, Math.sin(t)], w = [-d[2] * 0.001, 0, d[0] * 0.001], tone = rand(0, 0.4); for (const [q, e] of [[add(p, w), 0], [add(p, w, -1), 0], [add(p, d, 0.012), 1]]) put(q, [0, 1, 0], [NEEDLE, e, 0, 3], [tone, 0.9]); } // dropped ones

    // The lights go round and round it from the top, and lie along the boughs on their way.
    const round_ = t => { const y = 1.180 - 0.880 * Math.pow(t, 0.86), a = t * 40 + 0.6, r = wide(y) * 0.95; return [Math.cos(a) * r, y, Math.max(-0.28, Math.sin(a) * r)]; }, wire = []; let gone_ = 0, was = round_(0);
    for (let t = 0; t < 1; t += 0.0008) {
      const p = round_(t); gone_ += apart(p, was); was = p; if (wire.length && gone_ < 0.0365) continue; gone_ = 0; const last = wire.at(-1), turned = q => { let d = Math.atan2(q[2], q[0]) - Math.atan2(last[2], last[0]); while (d < -3.1416) d += 6.2832; while (d > 3.1416) d -= 6.2832; return d; };
      let best = null, near = 0.062; for (const q of perches) { const d = apart(p, q); if (d < near && (!last || apart(q, last) > 0.016 && turned(q) > 0.02)) { near = d; best = q; } } wire.push(best || add(p.map((v, i) => i === 1 ? v : v * 0.93), [0, 1, 0], -0.004));
    }
    const along = v => { const f = v * (wire.length - 1), i = Math.min(wire.length - 2, Math.floor(f)), u = f - i, g = k => wire[Math.max(0, Math.min(wire.length - 1, i + k))]; return [0, 1, 2].map(k => { const [a, b, c, d] = [-1, 0, 1, 2].map(n => g(n)[k]); return Bits.between(a, b, c, d, u) - (k === 1 ? 0.012 * u * (1 - u) : 0); }); }; // it hangs down a little between them
    tube(along, () => 0.0011, WIRE, 0, 4, wire.length * 4); bulbs = []; const every = Math.max(2, wire.length / (MOST - 1)); for (let i = 0; i * every < wire.length; i++) { const p = add(along(i * every / (wire.length - 1)), [rand(-0.003, 0.003), 0.004, rand(-0.003, 0.003)]); ball(p, 0.0052, BULB, i, 1.7, 8, 7); bulbs.push([...p, i % 6 + 8 * ((i * 7 + Math.floor(i / 6) * 3) % SETS)]); }

    // What's hung on it. Each goes on the end of a bough, as far as it can be from everything that's there already, and none are round the back.
    const seen = e => [e.at[0] + 0.12 * e.at[2], e.at[1] * 0.9], can = ends.filter(e => e.at[2] > 0.02 && e.at[1] < 1.13 && e.at[1] > 0.34 && e.room > 0.07 && e.room > wide(e.at[1]) * 0.86), hung = [can[Math.floor(rand(0, can.length - 1))]];
    while (hung.length < 24) { let best = null, far = 0.085; for (const e of can) { const [x, y] = seen(e), d = Math.min(...hung.map(h => { const [a, b] = seen(h); return Math.hypot(a - x, b - y); })) * (0.85 + 0.15 * e.at[2] / 0.3); if (d > far) { far = d; best = e; } } if (!best) break; hung.push(best); }
    const flat = []; for (const [lo, hi] of [[0.95, 1.13], [0.75, 0.92], [0.62, 0.78], [0.46, 0.60], [0.34, 0.46]]) { const e = hung.filter(e => e.at[1] >= lo && e.at[1] <= hi && !flat.includes(e)).sort((p, q) => (q.at[2] - p.at[2]) + 0.75 * ((flat.length % 2 ? 1 : -1) * (q.at[0] - p.at[0])))[0]; if (e) flat.push(e); } // dominoes and playing cards go where they can be seen
    const given = []; hung.forEach(e => {
      const f = flat.indexOf(e), p = add(e.at, [Math.cos(e.a), 0, Math.sin(e.a)], f < 0 ? 0.000 : 0.010); tube(v => add(p, [0, 1, 0], -0.020 * v), () => 0.0007, WIRE, 1, 3, 1);
      if (f >= 0) {
        const card = f % 2 === 1, w = card ? 0.019 : 0.0165, h = card ? 0.028 : 0.032, d = card ? 0.0007 : 0.0045, c = add(p, [0, 1, 0], -0.020 - h), n = unit([Math.cos(e.a) * 0.4, 0.05, Math.sin(e.a) * 0.4 + 0.8]), R = unit(cross([0, 1, 0], n)), U = cross(n, R), kind = card ? 3 : f / 2 % 3;
        for (const [q, a, b, x, y, z] of [[n, R, U, w, h, d], [n.map(v => -v), R.map(v => -v), U, w, h, d], [R, n.map(v => -v), U, d, h, w], [R.map(v => -v), n, U, d, h, w], [U, R, n.map(v => -v), w, d, h], [U.map(v => -v), R, n, w, d, h]]) { const P = (u, v) => add(add(add(c, q, z), a, u * x), b, v * y); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]) put(P(u, v), q, [TILE, u, v, q === n ? kind : 9], [1, 1]); } return;
      }
      const r = rand(0.0175, 0.0225), c = add(p, [0, 1, 0], -0.024 - r), nearest = k => Math.min(9, ...given.filter(g => g.k === k).map(g => apart(g.c, c))) * (k ? 1 : 1.35), k = [0, 1, 2].sort((a, b) => nearest(b) - nearest(a))[0]; given.push({ c, k }); // red, silver or blue, whichever's furthest off, with a few more of the red
      ball(c, r, BAUBLE, k, 1, 22, 16); tube(v => add(c, [0, 1, 0], r * 0.93 + 0.007 * v), () => 0.0050, WIRE, 2, 8, 1);
    });
    { // a wooden star, with a ridge down each point. It's pushed down over the top shoot, which goes up behind it between its two lowest points
      const c = [0.002, TOP + 0.036, 0.004]; tube(v => [0.0015, TOP - 0.045 + 0.078 * v, -0.004], v => 0.0060 - 0.0020 * v, BARK, 0, 8, 4, 0.8); const P = Array.from({ length: 10 }, (_, i) => { const a = 1.5708 + i * 0.62832, r = i % 2 ? 0.026 : 0.064; return add(c, [Math.cos(a) * r, Math.sin(a) * r, 0]); }); for (const s of [1, -1]) P.forEach((p, i) => { const q = P[(i + 1) % 10], m = add(c, [0, 0, 1], 0.015 * s), n = unit(cross(add(p, m, -1), add(q, m, -1))).map(v => v * s); put(m, n, [STAR, 0, 0, 0], [1, 1]); put(p, n, [STAR, 1, 0, 0], [1, 1]); put(q, n, [STAR, 1, 1, 0], [1, 1]); });
    }
    const solid = out.length / SIZE; bulbs.forEach((b, i) => { for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]) put(b.slice(0, 3), [0, 0, 1], [HALO, u, v, i], [1, 1]); }); // the glow round each light
    for (const list of sprigs) for (const s of list) { const m = [0, 1, 2].map(i => s[i] + s[4 + i] * s[3] * 0.5); s.push(...bulbs.map((b, i) => [apart(b, m), i]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(b => b[1])); } // and which four lights are nearest to each twig
    return { solid, all: out.length / SIZE, data: new Float32Array(out), sprigs: sprigs.map(l => new Float32Array(l.flat())) };
  }

  // Puts it all in the graphics card's memory, and gives back how to draw it: `solid` for everything but the glow, and `glow` for that.
  function build(gl) {
    const { solid, all, data, sprigs } = grow(), buffer = d => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); }, lay = (sizes, first, each) => { const stride = sizes.reduce((a, b) => a + b) * 4; sizes.reduce((off, k, i) => { gl.enableVertexAttribArray(first + i); gl.vertexAttribPointer(first + i, k, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(first + i, each); return off + k * 4; }, 0); };
    const main = gl.createVertexArray(); gl.bindVertexArray(main); buffer(data); lay([3, 3, 4, 2], 0, 0);
    const sets = twigs().map((t, i) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(t); lay([3, 3, 4], 0, 0); buffer(sprigs[i]); lay([4, 4, 2, 4], 4, 1); return { vao, corners: t.length / 10, many: sprigs[i].length / 14 }; }); gl.bindVertexArray(null);
    const ready = (u, eye, on, more) => { if (u.uBulb) gl.uniform4fv(u.uBulb, bulbs.flat()); if (u.uBulbs) gl.uniform1i(u.uBulbs, bulbs.length); if (u.uTint) gl.uniform3fv(u.uTint, TINT.flat()); if (u.uEye_) gl.uniform3f(u.uEye_, ...eye); if (u.uOn) gl.uniform4f(u.uOn, ...on); if (u.uMore) gl.uniform4f(u.uMore, ...more); };
    return { ready, solid(u) { gl.uniform1i(u.uTwig, 0); gl.bindVertexArray(main); gl.drawArrays(gl.TRIANGLES, 0, solid); gl.uniform1i(u.uTwig, 1); for (const s of sets) { gl.bindVertexArray(s.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, s.corners, s.many); } gl.bindVertexArray(null); }, glow(u) { gl.uniform1i(u.uTwig, 0); gl.bindVertexArray(main); gl.drawArrays(gl.TRIANGLES, solid, all - solid); gl.bindVertexArray(null); }, count: solid / 3 + sets.reduce((n, s) => n + s.corners * s.many / 3, 0) };
  }

  // uOn is how bright each set of lights is. uMore's for drawing only what a set adds by getting brighter: nothing, for the tree itself.
  const LIGHTS = `
uniform vec4 uBulb[${MOST}]; uniform vec3 uTint[6]; uniform vec4 uOn, uMore;
float much(vec4 b, vec4 of) { float k = floor(b.w / 8.0); return dot(of, vec4(k == 0.0, k == 1.0, k == 2.0, k == 3.0)); }
vec3 tint(vec4 b) { return uTint[int(mod(b.w, 8.0) + 0.5)]; }
void one(vec4 b, vec3 at, vec3 n, float wrap, inout vec3 now_, inout vec3 more) { vec3 d = b.xyz - at; float q = dot(d, d); vec3 c = tint(b) * max(0.0, (dot(n, d) / sqrt(q + 1e-6) + wrap) / (1.0 + wrap)) / (q * 900.0 + 0.16) * smoothstep(0.09, 0.02, q); now_ += c * much(b, uOn); more += c * much(b, uMore); }
`;
  const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aN; layout(location=2) in vec4 aWhat; layout(location=3) in vec2 aAge; layout(location=4) in vec4 aFrom; layout(location=5) in vec4 aWay; layout(location=6) in vec2 aOwn; layout(location=7) in vec4 aNear;
uniform mat4 uView_; uniform vec4 uFoot; uniform vec2 uLong; uniform vec3 uEye_; uniform int uTwig; out vec3 vW, vN, vAt, vNow, vMore; out vec4 vWhat; out vec2 vAge;
${LIGHTS}
void main() {
  vAt = aAt; vWhat = aWhat; vAge = aAge; vec3 n = aN; vNow = vMore = vec3(0.0);
  if (uTwig == 1) { vec3 d = aWay.xyz, s = normalize(cross(d, vec3(0.0, 1.0, 0.0))), u = cross(s, d); float t = aWhat.z; vAt = aFrom.xyz + d * (aFrom.w * t + aAt.x) + s * aAt.y + u * aAt.z; vAt.y -= 0.10 * aFrom.w * t; n = normalize(0.8 * (s * aN.y + u * aN.z) + d * 0.1 + vec3(0.0, 0.65, 0.0)); vWhat = vec4(aWhat.xy, t, aWhat.x > 1.5 ? 1.0 : aOwn.y); vAge = vec2(aWay.w * 0.6 + t * 0.4, aOwn.x); }
  vN = vec3(n.x / uLong.x, -n.y, n.z / uLong.y); vW = uFoot.xyz + vec3(vAt.x * uLong.x, -vAt.y, vAt.z * uLong.y) * uFoot.w;
  if (uTwig == 1) {
    for (int i = 0; i < 4; i++) one(uBulb[int(aNear[i] + 0.5)], vAt, n, 0.5, vNow, vMore);
  }
  if (aWhat.x > 9.5) { vec3 f = normalize(uEye_ - vW), r = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, r); vW += (f * 0.012 + (r * aWhat.y + u * aWhat.z) * 0.052) * uFoot.w; } // the glow always faces you
  gl_Position = uView_ * vec4(vW, 1.0);
}`;
  // The screen's only got 256 shades of each colour, and a faint glow in the dark goes through very few of them, so you'd see the step from each to the next as a stripe. This mixes the two on either side, dot by dot, and it always comes out the same, so nothing shimmers.
  const EVEN = `
vec3 even(vec3 c, float s) { vec2 p = gl_FragCoord.xy + s * 37.0; return floor(c * 255.0 + vec3(h21(p), h21(p + 91.0), h21(p + 173.0)) * 0.998) / 255.0; }
`;
  const FS = 'uniform float uFoot_; uniform int uBulbs;\n' + Plant.SHADED + LIGHTS + EVEN + `
in vec3 vW, vN, vAt, vNow, vMore; in vec4 vWhat; in vec2 vAge;
float few(vec3 w) { vec3 p = (uSeen_ * vec4(w, 1.0)).xyz * 0.5 + 0.5; float s = 0.0; for (int i = 0; i < 4; i++) s += texture(uDeep_, vec3(p.xy + vec2(i % 2, i / 2) * 0.004 - 0.002, p.z - 0.0022)); return s * 0.25; } // like past(), but quicker, as there are so many needles
void main() {
  float m = vWhat.x, glow = mix(0.40, 1.15, uNight); bool adding = dot(uMore, vec4(1.0)) > 0.0; vec3 rd = normalize(vW - uCam), n = normalize(vN), L = normalize(mix(SUN, lampWay(vW), uEve)), base = vec3(0.1), own = vec3(0.0), more = vec3(0.0); float shine = 0.1, tight = 24.0, ao = 1.0, thin = 0.0, mirror = 0.0;
  if (m > 9.5) { vec4 b = uBulb[int(vWhat.w + 0.5)]; float r = length(vWhat.yz), a = max(0.0, 1.0 - r); o = vec4(even(tint(b) * (pow(a, 8.0) * 1.3 + a * a * 0.27) * mix(0.26, 1.45, uNight) * much(b, adding ? uMore : uOn), vWhat.w), 0.0); return; }
  if (m < 1.5) { if (dot(n, rd) > 0.0) n = normalize(n - 1.7 * dot(n, rd) * rd); float k = fract(vWhat.w * 7.13), t = vAge.x; base = mix(vec3(0.010, 0.047, 0.016), vec3(0.040, 0.122, 0.030), 0.25 + 0.55 * t + 0.2 * k); base = mix(base, vec3(0.085, 0.165, 0.040), smoothstep(0.78, 1.0, t) * 0.55); base *= 0.75 + 0.5 * vWhat.y; if (vAt.y < 0.004) base = vec3(0.10, 0.10, 0.035); if (uWear > 0.5 && fract(vWhat.w * 3.7 + vWhat.z * 5.3) < 0.03) base = vec3(0.150, 0.095, 0.030); ao = vAge.y; thin = 0.35; shine = 0.35; }
  else if (m < 2.5) { base = mix(vec3(0.085, 0.052, 0.030), vec3(0.150, 0.100, 0.055), noise(vec2(vWhat.y * 14.0, vAt.y * 90.0))); ao = vAge.y; }
  else if (m < 3.5) { vec2 q = vec2(vWhat.y * 190.0, vAt.y * 330.0); float weave = 0.5 + 0.25 * sin(q.x * 3.14159) * sign(sin(q.y * 3.14159)) + 0.5 * (noise(q * 0.6) - 0.5); base = mix(vec3(0.250, 0.170, 0.085), vec3(0.500, 0.390, 0.220), clamp(weave, 0.0, 1.0)) * (0.8 + 0.4 * noise(vAt.xy * 40.0)); base = mix(base, base * vec3(0.62, 0.56, 0.48), uWear * smoothstep(0.45, 0.8, noise(vAt.xy * 22.0 + 4.0))); ao = (0.45 + 0.55 * smoothstep(0.0, 0.06, vAt.y)) * mix(1.0, 0.45, smoothstep(0.14, 0.20, vAt.y)); if (length(vAt.xz) < 0.084 && vAt.y > 0.16) base = vec3(0.05, 0.034, 0.02); }
  else if (m < 4.5) { base = mix(vec3(0.62, 0.40, 0.16), vec3(0.78, 0.56, 0.26), noise(vec2(vAt.x * 60.0, vAt.y * 420.0))); shine = 0.4; }
  else if (m < 5.5) { base = vWhat.w < 0.5 ? vec3(0.50, 0.018, 0.020) : vWhat.w < 1.5 ? vec3(0.52, 0.55, 0.58) : vec3(0.020, 0.110, 0.360); mirror = 1.0; shine = 1.0; tight = 260.0; ao = 0.85; }
  else if (m < 6.5) { int i = int(vWhat.w + 0.5); vec3 c = tint(uBulb[i]); base = c * 0.5; own = (c * 2.1 + 0.14) * mix(0.75, 1.15, uNight) * (0.55 + 0.45 * abs(dot(n, rd))) * 1.3; more = own * much(uBulb[i], uMore); own *= much(uBulb[i], uOn); shine = 1.0; tight = 90.0; }
  else if (m < 7.5) { vec2 p = vWhat.yz; base = vec3(0.78, 0.73, 0.60); shine = 0.8; tight = 60.0; float ink = 0.0;
    if (vWhat.w < 2.5) { p *= vec2(16.5, 32.0); ink = step(abs(p.y), 0.9) * step(abs(p.x), 12.5); vec2 h = vec2(p.x, abs(p.y) - 16.0); float s = p.y > 0.0 ? 1.0 : -1.0; int k = int(vWhat.w) + (s > 0.0 ? 1 : 3); float d = 99.0; if (k == 1 || k == 3 || k == 5) d = min(d, length(h)); if (k > 1) d = min(d, min(length(h - vec2(-7.5, 7.5 * s)), length(h - vec2(7.5, -7.5 * s)))); if (k > 3) d = min(d, min(length(h - vec2(-7.5, -7.5 * s)), length(h - vec2(7.5, 7.5 * s)))); ink = max(ink, smoothstep(3.4, 2.9, d)); base = mix(base, vec3(0.02), ink); }
    else if (vWhat.w < 3.5) { base = vec3(0.86, 0.84, 0.78); vec2 h = p * vec2(1.9, 2.8) * 0.72; h.y += 0.12; h.x = abs(h.x); float a = h.x + 0.0, q = h.y - 0.62 * sqrt(a); if (a * a * 0.95 + q * q < 0.62) base = vec3(0.55, 0.02, 0.02); } }
  else if (m < 8.5) base = vWhat.w < 0.5 ? vec3(0.010, 0.030, 0.014) : vWhat.w < 1.5 ? vec3(0.55, 0.52, 0.44) : vec3(0.50, 0.48, 0.42);
  else { base = vec3(0.42, 0.022, 0.018); shine = 0.5; }
  if (m > 1.5 && dot(n, rd) > 0.0) n = -n;
  vec3 un = vec3(n.x, -n.y, n.z), on_ = vNow, on2 = vMore; bool twig = m < 1.5 || m < 2.5 && vWhat.w > 0.5; if (!twig) for (int i = 0; i < uBulbs; i++) one(uBulb[i], vAt, un, 0.0, on_, on2);
  float l = lit(vW), turned = dot(n, L), ndl = max(turned, 0.0), sh = eased(few(vW + n * 0.004 * uFoot_)); vec3 H = normalize(L - rd), R = reflect(rd, n); if (m < 1.5) ndl = 0.35 * ndl + 0.65 * max(0.0, (turned + 0.4) / 1.4);
  vec3 c = base * (keyLight() * ndl * sh * l * 0.80 + ambient() * ao * (0.55 + 0.45 * l)) + base * keyLight() * thin * max(-turned, 0.0) * sh * l * 0.5, by = (base + (m < 1.5 ? vec3(0.012, 0.020, 0.010) : vec3(0.0))) * glow * mix(0.35, 1.0, ao) * 2.6;
  c += by * on_; more += by * on2;
  if (mirror > 0.5) { // what's shining in a bauble: the window or the lamp, the room, the tree behind it, and the lights nearby
    vec3 room = mix(vec3(0.030, 0.050, 0.028), mix(vec3(0.42, 0.36, 0.29), vec3(0.34, 0.20, 0.09), uEve), smoothstep(-0.25, 0.7, R.z)) * uMoonlit, spark = vec3(0.0); room += uMoonlit * mix(vec3(1.7, 1.8, 1.9), vec3(2.4, 1.6, 0.8), uEve) * smoothstep(uEve > 0.5 ? 0.982 : 0.93, uEve > 0.5 ? 0.992 : 0.95, dot(R, L)); vec3 ur = vec3(R.x, -R.y, R.z);
    for (int i = 0; i < uBulbs; i++) { vec3 d = uBulb[i].xyz - vAt; float q = dot(d, d); vec3 s = tint(uBulb[i]) * smoothstep(0.985, 0.999, dot(ur, d) / sqrt(q)) * step(q, 0.05) * 2.2 * glow; room += s * much(uBulb[i], uOn); spark += s * much(uBulb[i], uMore); }
    vec3 back = mix(base * 1.5, vec3(1.0), 0.6 * (0.10 + 0.90 * pow(1.0 - max(dot(n, -rd), 0.0), 4.0))) * 0.75; c = c * 0.55 + room * back; more = more * 0.55 + spark * back;
  }
  c += own + keyLight() * l * sh * pow(max(dot(n, H), 0.0), tight) * shine * (mirror > 0.5 ? 1.2 : 0.09);
  vec3 p = (vW - uCam) * uWay; vec2 v = ((uMid + uLens * p.xy / p.z) / uSize - 0.5) * 2.0; float corner_ = 1.0 - 0.30 * smoothstep(0.45, 1.35, length(v * vec2(0.85, 0.9)));
  o = adding ? vec4(max(vec3(0.0), finish((c + more) * corner_) - finish(c * corner_)), 1.0) : vec4(finish(c * corner_), 1.0);
}`;
  // Its shadow on the wall and the floor, and what the lights throw on them.
  const FLOORED = 'uniform int uBulbs;\n' + Plant.SHADED + LIGHTS + EVEN + `
in vec3 vW; uniform vec2 uLong; uniform vec4 uGround;
void main() {
  bool adding = dot(uMore, vec4(1.0)) > 0.0; float metre = uGround.w, away = length((vW.xz - uGround.yz) / uLong) / metre, l = lit(vW); bool wall = vW.y < uGround.x - 0.001 * metre; float near = wall ? 0.0 : 0.6 * exp(-max(away - 0.080, 0.0) * 18.0);
  vec3 at = vec3((vW.x - uGround.y) / metre / uLong.x, (uGround.x - vW.y) / metre, (vW.z - uGround.z) / metre / uLong.y), g = vec3(0.0); for (int i = 0; i < uBulbs; i++) { vec3 d = uBulb[i].xyz - at; float q = dot(d, d); g += tint(uBulb[i]) * (wall ? d.z : d.y) / sqrt(q) / (q * 60.0 + 0.5) * much(uBulb[i], adding ? uMore : uOn); }
  g *= vec3(0.55, 0.42, 0.30) * 0.070 * mix(0.10, 1.35, uNight); { vec2 far = max(vec2(1.0), uLong), e = vec2(vW.x - uGround.y, vW.z) / metre / far; g *= smoothstep(1.5, 0.45, e.x) * (wall ? smoothstep(2.0, 1.4, at.y) : smoothstep(1.5, 0.9, e.y)); } /* it dies away before the edge of what's drawn, or that shows when the lamp's off */ g = even(g, adding ? 7.0 : 0.0); if (adding) { o = vec4(g, 0.0); return; } float soft = wall ? 0.030 : mix(0.010, 0.030, smoothstep(0.10, 0.60, away)), sh = eased(past(vW, soft, 0.003));
  o = vec4(g, 1.0 - (1.0 - 0.62 * l / (l + 0.28) * (1.0 - sh)) * (1.0 - near));
}`;
  return { build, BOX, VS, DEEP: `#version 300 es
precision mediump float; void main() { }`, FS, FLOORED, SETS };
})();
