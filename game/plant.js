// The house plant in the corner of the shed: a Swiss cheese plant in a clay pot. It's a solid thing, made of about thirty
// thousand triangles, so it's lit by the window or the lamp from the right side, its leaves shade each other, and it looks
// different from everywhere you see it. shed.js draws it: this only makes its shape and says what each part looks like.
//
// Places are in metres: y is up from the floor, z is out from the wall, and it grows from the middle of its pot at 0, 0.
const Plant = (() => {
  const BOX = { x: 0.50, top: 1.52, back: 0.35, front: 0.46 }; // what it all fits in
  const LEAF = 1, STALK = 2, CANE = 3, POT = 4, SOIL = 5, SIZE = 12; // what each part's made of; and how many numbers there are to a corner: its place, which way it faces, what it is, two places on it, a number of its own, how light it is and how old
  let seed = 0; const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed & 0xffff) / 0xffff * (b - a); };
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

  function mesh() {
    const out = []; seed = 90125; for (let i = 0; i < 9; i++) rand();
    // A sheet of squares over two numbers from 0 to 1. `at` gives a place, and `what` the rest of what a corner needs. Which way it faces comes from the places round it.
    const sheet = (nu, nv, at, what, turn = 1) => {
      const p = [], e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, q = at(u, v), a = add(at(Math.min(1, u + e), v), at(Math.max(0, u - e), v), -1), b = add(at(u, Math.min(1, v + e)), at(u, Math.max(0, v - e)), -1); p.push([...q, ...unit(cross(a, b)).map(k => k * turn), ...what(u, v)]); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; for (const k of [a, b, c, b, d, c]) out.push(...p[k]); }
    };
    const tube = (path, r, made, own = 0, tone = 1) => { // round a line, which is thinner at the far end
      sheet(8, 14, (u, v) => { const q = path(v), t = unit(add(path(Math.min(1, v + 0.01)), path(Math.max(0, v - 0.01)), -1)), s = unit(cross(t, [0.31, 0.02, 0.95])), n = cross(s, t), a = u * Math.PI * 2; return add(add(q, s, Math.cos(a) * r(v)), n, Math.sin(a) * r(v)); }, (u, v) => [made, u, v, own, tone, 0], -1);
    };
    const lathe = (line, made) => sheet(56, line.length - 1, (u, v) => { const i = Math.min(line.length - 2, Math.floor(v * (line.length - 1))), f = v * (line.length - 1) - i, [r, y] = line[i].map((k, j) => k + (line[i + 1][j] - k) * f), a = u * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, (u, v) => [made, u, v, 0, 1, 0]);
    // The pot and its saucer. Each line goes up the outside and down the inside.
    lathe([[0, 0.004], [0.128, 0.004], [0.142, 0.010], [0.147, 0.024], [0.141, 0.026], [0.134, 0.013], [0.100, 0.012]], POT);
    lathe([[0.092, 0.012], [0.097, 0.020], [0.121, 0.222], [0.122, 0.226], [0.135, 0.229], [0.138, 0.234], [0.142, 0.286], [0.139, 0.292], [0.132, 0.292], [0.129, 0.286], [0.126, 0.255]], POT);
    lathe([[0.1275, 0.262], [0.09, 0.268], [0.04, 0.274], [0, 0.276]], SOIL);
    tube(v => [0.012 - 0.010 * v, 0.24 + 0.92 * v, -0.022], () => 0.0060, CANE);
    const trunk = v => [0.010 * Math.sin(v * 5.0), 0.25 + 0.86 * v, 0.012 * Math.sin(v * 3.7 + 1.0)]; tube(trunk, v => 0.0155 - 0.0070 * v, STALK, 3, 0.72);
    for (const y of [0.42, 0.66, 0.90]) tube(v => { const a = v * Math.PI * 2, m = trunk((y - 0.25) / 0.86); return [m[0] + 0.004 + Math.cos(a) * 0.021, y + 0.004 * Math.sin(a), (m[2] - 0.022) / 2 + Math.sin(a) * 0.026]; }, () => 0.0022, CANE, 1); // what it's tied on with

    const N = 27; for (let i = 0; i < N; i++) {
      const k = i / (N - 1), a = i * 2.39996 + rand(-0.35, 0.35), out_ = [Math.cos(a), 0, Math.sin(a)], room = out_[2] < 0 ? 1 - 0.52 * -out_[2] : 1; // there's less room towards the wall
      const L = rand(0.23, 0.30) * (0.80 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.18 + k * 0.80))) * (0.72 + 0.28 * room), far = (0.205 - 0.125 * k + rand(-0.045, 0.030)) * room, high = 0.50 + 0.80 * Math.pow(k, 0.92) + rand(-0.03, 0.03), from = trunk(Math.max(0.02, Math.min(1, (high - 0.25 - rand(0.20, 0.30)) / 0.86)));
      const tip = [out_[0] * far, high, out_[2] * far], mid = [from[0] * 0.4 + tip[0] * 0.42, high - 0.03, from[2] * 0.4 + tip[2] * 0.42], path = v => [0, 1, 2].map(j => from[j] * (1 - v) ** 2 + 2 * mid[j] * v * (1 - v) + tip[j] * v * v), old = i === 1 ? 1 : 0, own = rand(0, 100), tone = rand(0.62, 1.02) * (0.80 + 0.34 * k);
      tube(path, v => 0.0052 - 0.0018 * v, STALK, own, 0.9);
      // The leaf: its rib sets off outwards and hangs over more and more, and each half slopes away from it, wavy towards the edge.
      const lift = rand(-0.42, 0.12) + 0.42 * k, hang = rand(0.95, 1.50), side = [-out_[2], 0, out_[0]], roll = rand(-0.50, 0.50), swing = rand(-0.30, 0.30), wide = rand(0.42, 0.50), lop = rand(-0.08, 0.08), beat = rand(9, 15), wave = rand(0.010, 0.026), M = 24, rib = [tip], way = [];
      for (let j = 0; j <= M; j++) { const f = j / M, e = lift - hang * f, s = swing * f; way.push(unit([0, 1, 2].map(q => out_[q] * Math.cos(e) * Math.cos(s) + side[q] * Math.sin(s) + (q === 1 ? Math.sin(e) : 0)))); if (j < M) rib.push(add(rib[j], way[j], L / M)); }
      const on = (list, t) => { const j = Math.min(M - 1, Math.floor(t * M)), f = t * M - j; return list[j].map((v, q) => v + (list[j + 1][q] - v) * f); };
      const place = (u, t) => {
        const x = u * 2 - 1, b = Math.abs(x), half = wide * (1 + Math.sign(x) * lop) * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(0.9995, Math.max(0.0005, t)), 0.62)), 0.72), w = x * half, along = 0.13 * b * (1 - t) - 0.27 * Math.pow(b, 1.4) * Math.exp(-t * 6.5); // the lobes at the top reach back past the stalk
        const T = on(way, t), S0 = unit(cross(T, [0, 1, 0]).map((v, q) => v + side[q] * 1e-3)), N0 = cross(S0, T), c = Math.cos(roll), s = Math.sin(roll), S = S0.map((v, q) => v * c + N0[q] * s), up = N0.map((v, q) => v * c - S0[q] * s);
        const h = 0.20 * Math.abs(w) - 0.95 * w * w + wave * b * b * Math.sin(t * beat + own + Math.sign(x)) + 0.006 * b * Math.cos(t * 7 * Math.PI * 2); return add(add(add(on(rib, t), T, along * L), S, w * L), up, h * L);
      };
      sheet(18, 30, place, (u, v) => [LEAF, u * 2 - 1, v, own, tone, old], -1);
    }
    const from = -BOX.back + 0.015; for (let i = 2; i < out.length; i += SIZE) if (out[i] < from + 0.05) out[i] = from + 0.05 * Math.exp((out[i] - from - 0.05) / 0.05); // a leaf that would go into the wall is pressed flat against it
    return new Float32Array(out);
  }

  // Whether there's any leaf here: it's slit from the edge nearly to the middle between its veins, with a few holes beside the rib.
  const CUTS = `
const float VEINS = 7.0;
float own(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
bool gone(vec3 at, float old) { // across (from -1 to 1), along, and the leaf's own number
  float k = at.y * VEINS, i = floor(k), f = k - i, s = sign(at.x) * 3.0 + at.z, b = abs(at.x); if (k < 0.55 || i > VEINS - 1.5) return false;
  float deep = 0.24 + 0.34 * own(i, s), wide = 0.060 + 0.27 * smoothstep(deep, 1.0, b) * (0.55 + 0.6 * own(i + 9.0, s)); if (own(i + 4.0, s) > 0.10 && b > deep && abs(f - 0.5) < wide * smoothstep(deep, deep + 0.05, b)) return true;
  vec2 h = vec2((b - 0.155) / 0.055, (f - 0.5) / 0.20); return own(i + 7.0, s) > 0.45 && dot(h, h) < 1.0;
}
`;
  function build(gl) { // puts it in the graphics card's memory, and gives back how to draw it
    const vao = gl.createVertexArray(), data = mesh(), n = data.length / SIZE; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); [3, 3, 4, 2].reduce((off, k, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, SIZE * 4, off * 4); return off + k; }, 0); gl.bindVertexArray(null);
    return { ready() {}, solid() { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, n); gl.bindVertexArray(null); } };
  }
  const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aAt; layout(location=1) in vec3 aN; layout(location=2) in vec4 aWhat; layout(location=3) in vec2 aAge; uniform mat4 uView_; uniform vec4 uFoot; uniform vec2 uLong; // where it stands, and how long a metre is; how much wider and deeper it is than usual
out vec3 vW, vN, vAt; out vec4 vWhat; out vec2 vAge;
void main() { vAt = aAt; vWhat = aWhat; vAge = aAge; vN = vec3(aN.x / uLong.x, -aN.y, aN.z / uLong.y); vW = uFoot.xyz + vec3(aAt.x * uLong.x, -aAt.y, aAt.z * uLong.y) * uFoot.w; gl_Position = uView_ * vec4(vW, 1.0); }`;
  // For seeing which parts the light gets to: how far off each is from it.
  const DEEP = `#version 300 es
precision highp float; in vec4 vWhat; in vec2 vAge; ${CUTS}
void main() { if (vWhat.x < 1.5 && gone(vWhat.yzw, vAge.y)) discard; }`;
  // How much light gets past it. Needs COMMON, from shed.js, in front.
  const SHADED = `
uniform highp sampler2DShadow uDeep_; uniform mat4 uSeen_;
float past(vec3 w, float soft, float skip) { // soft: how blurred it is
  vec3 p = (uSeen_ * vec4(w, 1.0)).xyz * 0.5 + 0.5; if (any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0)))) return 1.0; float sum = 0.0, a = h21(gl_FragCoord.xy) * 6.28;
  for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + 0.5) / 16.0) * soft, t = float(i) * 2.39996 + a; sum += texture(uDeep_, vec3(p.xy + r * vec2(cos(t), sin(t)), p.z - skip)); } return sum / 16.0;
}
`;
  const FS = SHADED + CUTS + `
in vec3 vW, vN, vAt; in vec4 vWhat; in vec2 vAge;
void main() {
  float m = vWhat.x; if (m < 1.5 && gone(vWhat.yzw, vAge.y)) discard;
  vec3 rd = normalize(vW - uCam), n = normalize(vN), L = normalize(mix(SUN, lampWay(vW), uEve)), base; bool leaf = m < 1.5, under = false; float shine = 0.2, tight = 24.0, ao = 1.0, thin = 0.0, gloss = 0.0;
  if (leaf) {
    float t = vWhat.z, b = abs(vWhat.y), k = t * VEINS, f = fract(k), s = vWhat.w; if (dot(n, rd) > 0.0) n = -n; else under = true;
    float warm = own(s, 2.0), vein = smoothstep(0.075, 0.015, abs(f - 0.06 - 0.02 * b)) * smoothstep(1.0, 0.5, b), rib = smoothstep(0.045, 0.018, b * (0.5 + 0.6 * sin(3.14159 * min(t + 0.15, 1.0))));
    base = mix(vec3(0.010, 0.050, 0.017), vec3(0.024, 0.084, 0.016), warm) * vAge.x; base *= 0.80 + 0.35 * smoothstep(0.05, 0.45, abs(f - 0.06)) + 0.25 * (noise(vec2(b * 9.0, t * 30.0) + s) - 0.5); base = mix(base, vec3(0.068, 0.150, 0.044) * vAge.x, 0.42 * vein + 0.75 * rib);
    if (!under) base = mix(base, vec3(0.044, 0.092, 0.036), 0.45);
    base = mix(base, vec3(0.330, 0.270, 0.030) * (0.7 + 0.5 * noise(vec2(vWhat.y * 7.0, t * 9.0) + s)), vAge.y * uWear); // the oldest one's going yellow
    float dry = smoothstep(0.93, 1.06, max(b, t) + 0.30 * (noise(vec2(vWhat.y * 5.0, t * 11.0) + s * 3.0) - 0.5) + 0.20 * vAge.y); base = mix(base, vec3(0.200, 0.120, 0.045), dry * 0.75 * uWear * step(0.62, own(s, 5.0) + vAge.y)); // and some have dry edges
    // The tops have a low gloss, all but the yellow one's. They're quilted between the veins, so it's the ridges that catch the light. And along is the way the leaf points.
    vec3 ux = dFdx(vW), uy = dFdy(vW); vec2 g = vec2(dFdx(t), dFdy(t)); float a_ = dot(ux, ux), b_ = dot(ux, uy), c_ = dot(uy, uy), d_ = a_ * c_ - b_ * b_; vec3 along = d_ > 1e-14 ? ux * (g.x * c_ - g.y * b_) / d_ + uy * (g.y * a_ - g.x * b_) / d_ : vec3(0.0); along = along / max(length(along), 1e-5);
    gloss = under ? 0.0 : 1.5 * (1.0 - vAge.y) * (1.0 - 0.8 * dry * uWear) * (0.72 + 0.56 * noise(vec2(vWhat.y * 3.0, t * 5.0) + s)); n = normalize(n - along * (under ? 0.0 : 0.42 * (1.0 - vAge.y)) * sin(6.2832 * (f - 0.06)) * smoothstep(0.03, 0.15, b) * smoothstep(1.0, 0.75, b));
    n = normalize(n + (0.10 - 0.05 * min(gloss, 1.0)) * vec3(noise(vAt.xy * 90.0) - 0.5, noise(vAt.yz * 90.0) - 0.5, 0.0)); shine = 0.25; ao = 0.42 + 0.58 * smoothstep(0.03, 0.27, length(vAt.xz) + 0.22 * max(0.0, vAt.y - 1.0)); thin = 0.55;
  } else if (m < 2.5) { base = mix(vec3(0.034, 0.080, 0.022), vec3(0.066, 0.112, 0.032), noise(vec2(vWhat.y * 5.0, vWhat.z * 14.0) + vWhat.w)) * vAge.x; ao = 0.60; shine = 0.5; if (vWhat.w == 3.0) base = mix(base, vec3(0.120, 0.090, 0.045), 0.55 + 0.35 * step(0.86, fract(vWhat.z * 11.0))); }
  else if (m < 3.5) { base = vWhat.w > 0.5 ? vec3(0.20, 0.155, 0.075) : vec3(0.260, 0.190, 0.085) * (0.75 + 0.4 * noise(vec2(vWhat.y * 9.0, vAt.y * 60.0))) * (1.0 - 0.5 * smoothstep(0.02, 0.0, abs(fract(vAt.y * 6.0) - 0.5))); ao = 0.55; }
  else if (m < 4.5) { // terracotta, with lime and a bit of moss on it
    float round_ = atan(vAt.z, vAt.x), a = noise(vec2(round_ * 5.0, vAt.y * 22.0)), c = noise(vec2(round_ * 21.0, vAt.y * 90.0)); base = vec3(0.440, 0.165, 0.075) * (0.82 + 0.26 * a + 0.14 * c);
    base = mix(base, vec3(0.56, 0.43, 0.32), uWear * 0.50 * smoothstep(0.50, 0.82, a * 0.65 + c * 0.35)); base = mix(base, vec3(0.055, 0.085, 0.022), uWear * 0.60 * smoothstep(0.60, 0.80, noise(vec2(round_ * 3.0 + 9.0, vAt.y * 9.0)) * 0.7 + c * 0.3) * smoothstep(0.24, 0.05, vAt.y));
    ao = (0.45 + 0.55 * smoothstep(0.0, 0.09, vAt.y)) * (1.0 - 0.35 * smoothstep(0.045, 0.0, 0.234 - vAt.y) * step(vAt.y, 0.232)); if (length(vAt.xz) < 0.128 && vAt.y > 0.24) ao = 0.4; shine = 0.15;
  } else { base = vec3(0.042, 0.026, 0.015) * (0.6 + 0.9 * noise(vAt.xz * 160.0)); ao = 0.35; shine = 0.0; }
  float l = lit(vW), turned = dot(n, L), ndl = max(turned, 0.0), sh = eased(past(vW + n * 0.004 * uFoot_, 0.0045, 0.0022)); vec3 H = normalize(L - rd), R = reflect(rd, n);
  vec3 c = base * (keyLight() * ndl * sh * l * 0.78 + ambient() * ao * (0.55 + 0.45 * l)); c += base * vec3(1.5, 1.35, 0.5) * keyLight() * thin * max(-turned, 0.0) * past(vW - n * 0.004 * uFoot_, 0.006, 0.0022) * l * 0.6; // light coming through a leaf from behind
  float edge = pow(1.0 - max(dot(n, -rd), 0.0), 4.0); vec3 around = mix(vec3(0.10, 0.09, 0.08), mix(vec3(0.95, 1.00, 1.08), vec3(0.95, 0.62, 0.32), uEve), smoothstep(-0.1, 0.95, dot(R, L))) * uMoonlit; c += around * shine * ao * (0.035 + 0.22 * edge) * (0.35 + 0.65 * l);
  c += keyLight() * l * sh * pow(max(dot(n, H), 0.0), tight) * 0.085 * shine;
  if (gloss > 0.0) { /* a soft shine all over, with a brighter one in the middle of it: the window's, or the lamp's */ float nh = max(dot(n, H), 0.0), fres = 0.045 + 0.60 * pow(1.0 - max(dot(-rd, H), 0.0), 5.0); vec3 pale = mix(keyLight(), vec3(dot(keyLight(), vec3(0.33))) * vec3(0.94, 1.0, 1.08), 0.55 * (1.0 - uEve)); c += pale * l * mix(0.25, 1.0, sh) * gloss * (0.022 * pow(nh, 8.0) + 0.105 * pow(nh, 44.0)) * (0.8 + 4.0 * fres); c += around * gloss * ao * (0.012 + 0.16 * edge) * l; }
  vec3 p = (vW - uCam) * uWay; vec2 v = ((uMid + uLens * p.xy / p.z) / uSize - 0.5) * 2.0; o = vec4(finish(c * (1.0 - 0.30 * smoothstep(0.45, 1.35, length(v * vec2(0.85, 0.9))))), 1.0);
}`;
  // Its shadow on the wall and the floor, which is softer the further that is from it.
  const FLOORED = SHADED + `
in vec3 vW; uniform vec2 uLong; uniform vec4 uGround; // the floor, the middle of the pot along the wall and out from it, and how long a metre is
void main() {
  float metre = uGround.w, away = length((vW.xz - uGround.yz) / uLong) / metre, up = (uGround.x - vW.y) / metre, l = lit(vW); bool wall = vW.y < uGround.x - 0.001 * metre; float soft = wall ? 0.030 : mix(0.010, 0.030, smoothstep(0.10, 0.60, away)), sh = eased(past(vW, soft, 0.003));
  float near = wall ? 0.0 : 0.55 * exp(-max(away - 0.140, 0.0) * 16.0); o = vec4(0.0, 0.0, 0.0, 1.0 - (1.0 - 0.62 * l / (l + 0.28) * (1.0 - sh)) * (1.0 - near));
}`;
  return { build, BOX, VS, DEEP, SHADED, FS: 'uniform float uFoot_;\n' + FS, FLOORED };
})();
