// What moves while you play darts and Klondike: the darts, the chalk on the blackboard, and the cards. It's drawn on a sheet
// of glass over the picture of the shed, seen from the same place and in the same light, so the two go together. shed.js calls
// draw() whenever its own picture changes; redraw() is for when only these things have. Nothing here is set up until it's wanted.
//
// Places on the board are [across, up, out from the wall], from its middle, in the dartboard's own units, where its edge is 0.95 from
// the middle. Places on the table are [across, up, towards the player], in the table's own. Both are in furnishings.js.
const Closeup = (() => {
  const FACE = 0.20, CLOTH = 0.034; // how far out the front of the dartboard is, and how high the cloth is above the middle of the table's top
  let gl = null, canvas = null, kit = null, cam = null, scale = 1, waiting = false, sheet = null;
  const scene = { cards: [], spots: [], darts: [], chalk: null, stick: null, barrels: 'steel', back: 'red', mug: true };
  // cards: { p, turn, k, up (0 is face down, 1 is face up, and it's turning over in between), gap (how far above whatever's under it), glow }, in the order they lie on each other;
  // spots: empty places, { p, glow }; darts: { p (where the point is), u (which way the rest of it goes), colour, size }; chalk: a canvas the size of the blackboard, where `changed` goes up whenever it's written on; stick: the piece that's writing on it, { p, u } like a dart

  // ---- the programs ----
  const VIEW = `uniform mat4 uView_;`;
  const END = `
vec3 shade(vec3 base, vec3 n, vec3 w, float gloss, float tight, float sh, float metal) { // lit the same way as everything in furnishings.js
  sh = eased(sh);
  vec3 L = normalize(mix(SUN, lampWay(w), uEve)), rd = normalize(w - uCam), H = normalize(L - rd), R = reflect(rd, n); float l = lit(w), ndl = max(dot(n, L), 0.0);
  vec3 c = base * (1.0 - metal) * (keyLight() * ndl * sh * l * 0.78 * uStrong + ambient() * (0.55 + 0.45 * l));
  vec3 around = mix(vec3(0.20, 0.16, 0.12), mix(vec3(1.15, 1.18, 1.25), vec3(1.30, 0.86, 0.46), uEve), smoothstep(-0.25, 0.95, dot(R, normalize(vec3(-0.45, -0.65, 0.75))))) * uMoonlit; c += base * metal * around * l * (0.55 + 0.45 * sh) * 1.15;
  return c + keyLight() * l * sh * uStrong * pow(max(dot(n, H), 0.0), tight) * (0.10 * gloss + 0.28 * metal * dot(base, vec3(0.5)));
}
float dark(vec3 w, float sh) { sh = eased(sh); float l = lit(w); return 0.62 * l / (l + 0.28) * uStrong * (1.0 - sh); } // how much a shadow takes away
vec3 done(vec3 c) { vec2 v = (vec2(gl_FragCoord.x, uTall - gl_FragCoord.y) / (uPx * 100.0) / uSize - 0.5) * 2.0; return finish(c * (1.0 - 0.30 * smoothstep(0.45, 1.35, length(v * vec2(0.85, 0.9))))); }
`;
  const HEAD = `uniform float uStrong, uTall;`;
  // Anything flat: a card, its shadow, an empty place for one, or the chalk. It's a middle and two half sides.
  const FLAT = [`#version 300 es
layout(location = 0) in vec2 aAt; ${VIEW} uniform vec3 uO, uU, uV; out vec2 vAt; out vec3 vW;
void main() { vAt = aAt; vW = uO + uU * aAt.x + uV * aAt.y; gl_Position = uView_ * vec4(vW, 1.0); }`, `${HEAD}
in vec2 vAt; in vec3 vW; uniform sampler2D uSheet; uniform int uWhat; uniform vec2 uHalf, uCell; uniform vec3 uN; uniform vec4 uMore; // uWhat: 0 card, 1 shadow, 2 empty place, 3 chalk; uMore: glow, blur, how strong, edge
uniform vec4 uTable_; uniform vec3 uMug_;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float things(vec3 w) { // the shadow of the mug
  if (uMug_.z < 0.5) return 1.0; vec3 L = normalize(mix(SUN, lampWay(w), uEve)); vec2 p = vec2(uTable_.w - (uTable_.x - w.x) / uTable_.y, (w.z - uTable_.z) / uTable_.y), go = L.xz / -L.y; float d = 9.0;
  for (int i = 0; i < 7; i++) { float h = float(i) / 6.0; vec2 a = p + go * h * 0.29 * uMug_.z - uMug_.xy; d = min(d, (length(a) - 0.122 * uMug_.z) / (0.35 + h)); }
  return smoothstep(-0.015, 0.030, d);
}
void main() {
  vec2 p = vAt * uHalf;
  if (uWhat == 1) { float d = box(p, uHalf - uMore.y, ${Cards.ROUND}); float a = dark(vW, 1.0 - smoothstep(uMore.y, -uMore.y, d)) * uMore.z; o = vec4(0.0, 0.0, 0.0, a); return; }
  if (uWhat == 3) { vec4 c = texture(uSheet, vAt * 0.5 + 0.5); if (c.a < 0.004) discard; o = vec4(done(shade(pow(c.rgb / c.a, vec3(2.2)), vec3(0.0, 0.0, 1.0), vW, 0.0, 30.0, 1.0, 0.0)) * c.a, c.a); return; }
  float d = box(p, uHalf, ${Cards.ROUND}), e = fwidth(d), a = smoothstep(0.5 * e, -0.5 * e, d);
  if (uWhat == 2) { float line = smoothstep(0.0022 + e, 0.0022, abs(d + 0.006)); vec3 k = done(mix(vec3(0.62, 0.60, 0.50), vec3(1.3, 0.95, 0.35), uMore.x) * (0.35 + 0.65 * lit(vW))); float s = a * max(line * mix(0.20, 0.85, uMore.x), uMore.x * 0.13); o = vec4(k * s, s); return; }
  vec2 uv = vec2(gl_FrontFacing ? vAt.x : vAt.x, vAt.y) * 0.5 + 0.5; vec3 base = pow(texture(uSheet, (uCell + clamp(uv, 0.004, 0.996)) / vec2(${Cards.COLS}.0, ${Cards.ROWS}.0)).rgb, vec3(2.2));
  base *= 1.0 - 0.30 * uMore.w * smoothstep(-0.0012 - e, 0.0, d); base *= 1.0 + 0.16 * uMore.x; vec3 c = shade(base, uN, vW, 0.5, 30.0, things(vW), 0.0);
  c = mix(c, vec3(1.5, 1.02, 0.30) * (0.35 + 0.65 * lit(vW)), uMore.x * smoothstep(-0.0065 - e, -0.0065, d) * 0.9); o = vec4(done(c), 1.0) * a;
}`];
  // A dart, which points along z from its tip.
  const DART = [`#version 300 es
layout(location = 0) in vec3 aAt; layout(location = 1) in vec3 aN; ${VIEW} uniform mat3 uTurn; uniform vec3 uO; uniform float uBig; out vec3 vAt, vN, vW;
uniform vec4 uOnto; uniform vec3 uSlant; // for a shadow: the wall it falls on, and the way the light goes
void main() { vAt = aAt; vN = uTurn * aN; vW = uO + uTurn * aAt * uBig; if (uOnto.w > 0.5) vW += uSlant * (vW.z - uOnto.z) / -uSlant.z; gl_Position = uView_ * vec4(vW, 1.0); if (uOnto.w > 0.5) gl_Position.z = uOnto.x * gl_Position.w; }`, `${HEAD}
in vec3 vAt, vN, vW; uniform vec4 uOnto, uBarrel_; uniform vec3 uFlight_, uBoard; uniform float uSoft, uPlain, uFlag; uniform sampler2D uFlags; // uFlag: which flag's on it, or -1
void main() {
  if (uOnto.w > 0.5) { float l = length(vW.xy - uBoard.xy) / uBoard.z; if (uPlain < 1.5 && (l > 0.95) != (uOnto.y > 0.5)) discard; o = vec4(0.0, 0.0, 0.0, dark(vW, 0.0) * uSoft); return; }
  if (uPlain > 1.5) { vec3 m = normalize(vN); o = vec4(done(shade(vec3(0.80, 0.79, 0.75) * (0.90 + 0.10 * noise(vAt.xz * 90.0)), m, vW, 0.05, 8.0, 1.0, 0.0)), 1.0); return; } // a stick of chalk
  float t = vAt.z, sh = 1.0; bool flight = t > 0.419 && abs(vAt.x) + abs(vAt.y) > 0.013 || t > 0.53, mid = t > 0.10 && t < 0.32; vec3 n = normalize(vN); if (dot(n, vW - uCam) > 0.0) n = -n;
  vec3 base = flight ? uFlight_ : mid ? uBarrel_.rgb : t < 0.10 ? vec3(0.34) : vec3(0.05);
  if (mid && uPlain < 0.5) { float g = fract(t * 34.0); base *= 1.0 - 0.45 * smoothstep(0.30, 0.45, g) * smoothstep(0.98, 0.85, g); }
  if (flight && uFlag > -0.5) { vec2 at = clamp(vec2((t - 0.455) / 0.225, 1.0 - (abs(vAt.x) + abs(vAt.y)) / 0.092), 0.01, 0.99); base = pow(texture(uFlags, vec2((uFlag + at.x) / (float(textureSize(uFlags, 0).x) / 256.0), at.y)).rgb, vec3(2.2)); }
  if (flight) { base *= 0.86 + 0.14 * smoothstep(0.0, 0.03, length(vAt.xy)); float L = dot(n, normalize(mix(SUN, lampWay(vW), uEve))); if (L < 0.0) { n = normalize(n + vec3(0.0)); sh = 0.35; base *= 1.05; } }
  if (uWear > 0.5) { // creased, grubby flights with frayed edges, and barrels rubbed by fingers
    float r = length(vAt.xy), a = noise(vec2(t * 26.0 + vAt.x * 60.0, vAt.y * 60.0 - vAt.x * 31.0)), b = noise(vec2(t * 95.0, (vAt.x - vAt.y) * 150.0 + 7.0));
    if (flight) { base = mix(base, base * vec3(0.60, 0.50, 0.40), 0.75 * smoothstep(0.42, 0.75, a)); float edge = max(smoothstep(0.076, 0.092, r), smoothstep(0.640, 0.680, t)); base = mix(base, base * 0.55 + 0.20, 0.8 * edge * smoothstep(0.40, 0.62, b)); base *= 1.0 - 0.30 * smoothstep(0.004, 0.0, abs(r - 0.050 - (t - 0.55) * 0.12)); }
    else base *= 1.0 - (mid ? 0.50 : 0.30) * smoothstep(0.35, 0.70, a * 0.6 + b * 0.4);
  }
  vec3 c = shade(base, n, vW, flight ? 0.7 : 0.8, flight ? 30.0 : 45.0, 1.0, flight ? 0.0 : mid ? uBarrel_.a : t < 0.10 ? 1.0 : 0.2); if (flight) c += base * keyLight() * lit(vW) * 0.10 * (1.0 - sh);
  o = vec4(done(c), 1.0);
}`];
  function dartShape() { // { at, n }, three corners to a triangle
    const v = [], push = (p, n) => v.push(...p, ...n), N = 18, prof = [[0, 0.0006], [0.012, 0.004], [0.10, 0.0065], [0.102, 0.015], [0.118, 0.0245], [0.300, 0.0255], [0.318, 0.016], [0.322, 0.0105], [0.52, 0.0095], [0.522, 0]];
    for (let i = 0; i < prof.length - 1; i++) { const [a, r] = prof[i], [b, s] = prof[i + 1], l = Math.hypot(b - a, s - r), nz = -(s - r) / l, nr = (b - a) / l; for (let j = 0; j < N; j++) { const at = (j_, t, q) => { const w = j_ / N * Math.PI * 2; return [[Math.cos(w) * q, Math.sin(w) * q, t], [Math.cos(w) * nr, Math.sin(w) * nr, nz]]; }; for (const [x, t, q] of [[j, a, r], [j + 1, a, r], [j, b, s], [j + 1, a, r], [j + 1, b, s], [j, b, s]]) push(...at(x, t, q)); } }
    const fin = [[0.420, 0.010], [0.445, 0.040], [0.470, 0.075], [0.492, 0.090], [0.510, 0.092], [0.655, 0.092], [0.680, 0.080]];
    for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k], n = [-s, c, 0], at = (t, r) => [c * r, s * r, t]; for (let i = 0; i < fin.length - 1; i++) { const [a, r] = fin[i], [b, q] = fin[i + 1]; for (const p of [at(a, 0), at(a, r), at(b, 0), at(a, r), at(b, q), at(b, 0)]) push(p, n); } }
    return new Float32Array(v);
  }

  function stickShape() { // a stick of chalk, which points along z like a dart, with its tip worn down
    const v = [], N = 24, prof = [[0, 0], [0.002, 0.010], [0.012, 0.018], [0.030, 0.0225], [0.36, 0.0265], [0.372, 0.0235], [0.374, 0]];
    for (let i = 0; i < prof.length - 1; i++) { const [a, r] = prof[i], [b, s] = prof[i + 1], l = Math.hypot(b - a, s - r), nz = -(s - r) / l, nr = (b - a) / l; for (let j = 0; j < N; j++) for (const [o, t, q] of [[0, a, r], [1, a, r], [0, b, s], [1, a, r], [1, b, s], [0, b, s]]) { const w = (j + o) / N * Math.PI * 2; v.push(Math.cos(w) * q, Math.sin(w) * q, t, Math.cos(w) * nr, Math.sin(w) * nr, nz); } }
    return new Float32Array(v);
  }

  // ---- getting ready ----
  function make([vs, fs]) {
    const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, Shed.COMMON + fs.replace(/void main\(\)/, END + 'void main()')]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p.parts = [...(p.parts || []), s]; }
    gl.linkProgram(p); return { p, u: null };
  }
  const ready = g => { if (gl.isContextLost()) return false; if (g.u) return true; const ext = gl.getExtension('KHR_parallel_shader_compile'); if (ext && !gl.getProgramParameter(g.p, ext.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error(g.p.parts.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(g.p)); g.u = {}; for (let i = gl.getProgramParameter(g.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(g.p, i).name; g.u[n] = gl.getUniformLocation(g.p, n); } return true; };
  function init() { // called once the shed's finished, so it doesn't hold anything up
    if (kit || canvas) return; canvas = document.getElementById('close'); gl = Graphics.on(canvas, { alpha: true, antialias: true, depth: true, premultipliedAlpha: true }); if (!gl) return;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; }); canvas.addEventListener('webglcontextrestored', () => { build(); redraw(); }); build();
  }
  function build() {
    kit = { flat: make(FLAT), dart: make(DART) }; sheet = null; scene.chalkAt = scene.flagsAt = null; const buffer = (data, sizes) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const all = sizes.reduce((x, y) => x + y, 0); sizes.reduce((off, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, off * 4); return off + n; }, 0); return a; };
    kit.square = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [2]); const d = dartShape(); kit.shape = buffer(d, [3, 3]); kit.n = d.length / 6; const s = stickShape(); kit.stick = buffer(s, [3, 3]); kit.sticks = s.length / 6; gl.bindVertexArray(null);
  }
  const texture = (c, t = gl.createTexture()) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], ...(sharp ? [[sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8]] : [])]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };

  // ---- the picture ----
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function matrix(v) { // from places in the room to the picture
    const n = 0.05, f = 80, kx = 2 / v.W, ky = 2 / v.H, rows = [[0, 1, 2].map(i => v.right[i] * v.f * kx + v.ahead[i] * (v.m[0] * kx - 1)), [0, 1, 2].map(i => -(v.down[i] * v.f * ky + v.ahead[i] * (v.m[1] * ky - 1))), v.ahead.map(a => a * (f + n) / (f - n)), v.ahead], t = rows.map(r => -dot(r, v.c)); t[2] -= 2 * f * n / (f - n);
    const m = []; for (let c = 0; c < 3; c++) m.push(...rows.map(r => r[c])); return [...m, ...t];
  }
  function draw(v, sharp) {
    if (v) { cam = v; scale = sharp; } if (!cam || !['darts', 'klondike'].includes(Shed.near)) return; if (!kit) init(); if (!gl || !kit || gl.isContextLost()) return; if (!ready(kit.flat) | !ready(kit.dart)) return redraw();
    const dpr = Shed.sharp(cam), w = Math.round(cam.W * 100 * dpr), h = Math.round(cam.H * 100 * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const under = document.getElementById('shed').style; Object.assign(canvas.style, { left: under.left, width: under.width, height: under.height }); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const view = matrix(cam), use = g => { gl.useProgram(g.p); gl.uniformMatrix4fv(g.u.uView_, false, view); gl.uniform1f(g.u.uTall, h); gl.uniform1f(g.u.uStrong, Shed.near === 'darts' ? 1 : 0.92 - 0.26 * Shed.evening); Shed.lights(gl, g.u, cam, dpr); return g.u; };
    Shed.near === 'darts' ? board(use) : table(use); canvas.hidden = false;
  }
  function board(use) {
    const S = Furnishings.SLATE, u = use(kit.flat), B = Shed.onBoard, big = B([1, 0, 0])[0] - B([0, 0, 0])[0]; gl.disable(gl.DEPTH_TEST);
    if (scene.chalk) {
      if (!scene.chalkAt || scene.chalkAt.changed !== scene.chalk.changed) { scene.chalkAt = texture(scene.chalk, scene.chalkAt || undefined); scene.chalkAt.changed = scene.chalk.changed; } gl.bindVertexArray(kit.square); gl.bindTexture(gl.TEXTURE_2D, scene.chalkAt); gl.uniform1i(u.uWhat, 3); gl.uniform3f(u.uO, ...B([S.x, 0, S.z + 0.002])); gl.uniform3f(u.uU, S.hx * big, 0, 0); gl.uniform3f(u.uV, 0, S.hy * big, 0); gl.uniform3f(u.uMug_, 0, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!scene.darts.length && !scene.stick) return; const d = use(kit.dart), L = Shed.lightWay(B([0, 0, 0])), mid = B([0, 0, 0]); gl.bindVertexArray(kit.shape); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); const [pale, , kind] = Furnishings.MADE[scene.barrels]; gl.uniform4f(d.uBarrel_, ...pale, kind ? 1 : 0.15); if (scene.flags) { gl.bindTexture(gl.TEXTURE_2D, scene.flagsAt ??= texture(scene.flags)); } gl.uniform1f(d.uPlain, kind === 0 ? 1 : 0); gl.uniform3f(d.uBoard, mid[0], mid[1], big);
    const put = x => { const z = unit([x.u[0], -x.u[1], x.u[2]]), a = unit(cross(z, [0.2, -1, 0])), b = cross(a, z), c = Math.cos(x.roll || 0), s = Math.sin(x.roll || 0), p = a.map((v, i) => v * c + b[i] * s), q = b.map((v, i) => v * c - a[i] * s); gl.uniformMatrix3fv(d.uTurn, false, [...p, ...q, ...z]); gl.uniform3f(d.uO, ...B(x.p)); gl.uniform1f(d.uBig, big * (x.size || 1)); };
    // Soft shadows: each dart's drawn flat on the board a dozen times, with the light moved a little each time. Every go is at a depth of its own, so that nothing's darkened twice in one.
    const N = 12; gl.uniform1f(d.uSoft, 1 / N * 1.15); for (const x of scene.darts) { if (x.shadow === false) continue; put(x); for (const wall of x.box ? [2] : [0, 1]) { gl.clear(gl.DEPTH_BUFFER_BIT); for (let i = 0; i < N; i++) { const a = i * 2.4, r = 0.075 * Math.sqrt((i + 0.5) / N), l = unit([L[0] + Math.cos(a) * r, L[1] + Math.sin(a) * r, L[2]]); gl.uniform4f(d.uOnto, 0.9 - i * 0.1, Math.min(wall, 1), B([0, 0, wall === 2 ? x.box.p[2] + 0.004 : wall ? 0.004 : FACE + 0.001])[2], 1); gl.uniform3f(d.uSlant, -l[0], -l[1], -l[2]); gl.drawArrays(gl.TRIANGLES, 0, kit.n); } } }
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4f(d.uOnto, 0, 0, 0, 0); for (const x of scene.darts) { put(x); gl.uniform3f(d.uFlight_, ...linear(x.colour)); gl.uniform1f(d.uFlag, x.flag ?? -1); gl.drawArrays(gl.TRIANGLES, 0, kit.n); }
    if (!scene.stick) return; const w = Furnishings.SLATE.z + 0.001; gl.uniform1f(d.uPlain, 2); gl.bindVertexArray(kit.stick); put(scene.stick); // the chalk, and its shadow on the slate
    gl.clear(gl.DEPTH_BUFFER_BIT); for (let i = 0; i < N; i++) { const a = i * 2.4, r = 0.075 * Math.sqrt((i + 0.5) / N), l = unit([L[0] + Math.cos(a) * r, L[1] + Math.sin(a) * r, L[2]]); gl.uniform4f(d.uOnto, 0.9 - i * 0.1, 0, B([0, 0, w])[2], 1); gl.uniform3f(d.uSlant, -l[0], -l[1], -l[2]); gl.drawArrays(gl.TRIANGLES, 0, kit.sticks); }
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4f(d.uOnto, 0, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, kit.sticks);
  }
  const linear = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
  function table(use) {
    const u = use(kit.flat), T = Shed.onTable, o = T([0, 0, 0]), s = T([1, 0, 0])[0] - o[0], L = Shed.lightWay(o), need = Math.round(Math.max(700, Math.min(1500, cam.f / Math.abs(dot(cam.ahead, add(o, cam.c, -1))) * s * 100 * Shed.zoom * devicePixelRatio * Quality.k * 1.1)) / 100) * 100; gl.disable(gl.DEPTH_TEST);
    const key = scene.back + Cards.pattern + Shed.worn; if (sheet?.key !== key || !Shed.moving && (sheet.need < need || sheet.need > need + 400)) { const t = texture(Cards.sheet(need, LOOKS.klonback[scene.back].hex, Shed.worn), sheet?.t); sheet = { key, t, need }; } gl.bindVertexArray(kit.square); gl.bindTexture(gl.TEXTURE_2D, sheet.t);
    const { mug, big } = Shed.left; gl.uniform4f(u.uTable_, Shed.corner, s, o[2], Shed.tableBack); gl.uniform3f(u.uMug_, mug[0], mug[1], big.mug * (Shed.long('mug')[0] + Shed.long('mug')[1]) / 2); gl.uniform2f(u.uHalf, Cards.W / 2, Cards.H / 2);
    const quad = (p, U, V) => { gl.uniform3f(u.uO, ...T(p)); gl.uniform3f(u.uU, U[0] * s, -U[1] * s, U[2] * s); gl.uniform3f(u.uV, V[0] * s, -V[1] * s, V[2] * s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    gl.uniform1i(u.uWhat, 2); for (const x of scene.spots) { gl.uniform4f(u.uMore, x.glow || 0, 0, 0, 0); quad([x.p[0], CLOTH, x.p[1]], [Cards.W / 2, 0, 0], [0, 0, Cards.H / 2]); }
    for (const x of scene.cards) {
      const c = Math.cos(x.turn || 0), n = Math.sin(x.turn || 0), up = x.up ?? 1, t = Math.PI * (1 - up), y = CLOTH + x.p[1] + Math.sin(t) * Cards.W / 2, gap = Math.max(0, x.gap ?? 0.003) + Math.sin(t) * Cards.W / 2 * 0.5, across = [c, 0, n], along = [-n, 0, c], flat = Math.max(0.12, Math.abs(Math.cos(t)));
      const blur = 0.0035 + 0.30 * gap, at = [x.p[0] - L[0] / -L[1] * gap, y - Math.sin(t) * Cards.W / 2 - (x.gap ?? 0), x.p[2] - L[2] / -L[1] * gap], hw = Cards.W / 2 * flat + blur, hh = Cards.H / 2 + blur; gl.uniform1i(u.uWhat, 1); gl.uniform2f(u.uHalf, hw, hh); gl.uniform4f(u.uMore, 0, blur, (x.soft ?? 1), 0); quad(at, across.map(v => v * hw), along.map(v => v * hh)); gl.uniform2f(u.uHalf, Cards.W / 2, Cards.H / 2);
      const front = Math.cos(t) > 0, U = [across[0] * Math.cos(t), Math.sin(t), across[2] * Math.cos(t)].map(v => v * Cards.W / 2), N = [-across[0] * Math.sin(t), Math.cos(t), -across[2] * Math.sin(t)].map(v => front ? v : -v), cell = Cards.cell(front ? x.k : x.back ?? 52); gl.uniform1i(u.uWhat, 0); gl.uniform2f(u.uCell, ...cell); gl.uniform3f(u.uN, N[0], -N[1], N[2]); gl.uniform4f(u.uMore, x.glow || 0, 0, 0, 1); quad([x.p[0], y, x.p[2]], U, along.map(v => v * Cards.H / 2));
    }
  }
  // Gets the shapes and the pictures of the cards ready before they're wanted, and tries them out, as the first go with anything takes the graphics a while.
  function warm() {
    if (!kit || Shed.near || !gl || gl.isContextLost()) return; if (!ready(kit.flat) | !ready(kit.dart)) return setTimeout(warm, 200);
    const need = 1200, key = scene.back + Cards.pattern + Shed.worn; if (sheet?.key !== key) sheet = { key, need, t: texture(Cards.sheet(need, LOOKS.klonback[scene.back].hex, Shed.worn), sheet?.t) };
    gl.viewport(0, 0, 1, 1); for (const [g, vao, n] of [[kit.flat, kit.square, 4], [kit.dart, kit.shape, kit.n]]) { gl.useProgram(g.p); gl.bindVertexArray(vao); gl.drawArrays(n > 4 ? gl.TRIANGLES : gl.TRIANGLE_STRIP, 0, n); } gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  function redraw() { if (waiting || !Shed.near) return; waiting = true; requestAnimationFrame(() => { waiting = false; draw(); }); }
  function clear() { if (canvas) canvas.hidden = true; cam = null; }
  function show(to) { Object.assign(scene, to); redraw(); }

  // ---- between places and the screen ---- In pixels, from the top left of the window.
  const point = (w, v = Shed.sight()) => { const p = add(w, v.c, -1), d = dot(v.ahead, p); return [v.m[0] + v.f * dot(v.right, p) / d, v.m[1] + v.f * dot(v.down, p) / d].map(k => k * 100 * Shed.zoom); };
  const ray = (x, y, v) => add(add(v.right.map(a => a * (x / 100 / Shed.zoom - v.m[0])), v.down, y / 100 / Shed.zoom - v.m[1]), v.ahead, v.f);
  const onTable = p => point(Shed.onTable([p[0], CLOTH + p[1], p[2]])), onBoard = p => point(Shed.onBoard(p));
  function tableAt(x, y, up = 0) { const v = Shed.sight(), r = ray(x, y, v), o = Shed.onTable([0, CLOTH + up, 0]), s = Shed.onTable([1, 0, 0])[0] - Shed.onTable([0, 0, 0])[0], t = (o[1] - v.c[1]) / r[1]; return [(v.c[0] + r[0] * t - o[0]) / s, (v.c[2] + r[2] * t - o[2]) / s]; } // the place on the table, this high up, that's drawn here
  function boardAt(x, y, out = FACE) { const v = Shed.sight(), r = ray(x, y, v), o = Shed.onBoard([0, 0, out]), s = Shed.onBoard([1, 0, 0])[0] - Shed.onBoard([0, 0, 0])[0], t = (o[2] - v.c[2]) / r[2]; return [(v.c[0] + r[0] * t - o[0]) / s, -(v.c[1] + r[1] * t - o[1]) / s]; } // and the same for the board, this far out from the wall
  const eye = () => { const v = Shed.sight(), o = Shed.onBoard([0, 0, 0]), s = Shed.onBoard([1, 0, 0])[0] - o[0]; return [(v.c[0] - o[0]) / s, -(v.c[1] - o[1]) / s, (v.c[2] - o[2]) / s]; }; // where we are, from the middle of the board

  return { init, warm, draw, redraw, clear, show, scene, matrix, onTable, onBoard, tableAt, boardAt, eye, FACE, CLOTH, get cost() { return scale; } };
})();
