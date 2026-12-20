// Draws the table and what's on it with WebGL 2: the felt trays and dice, or a board with its pieces or discs.
const Table3D = (() => {
  // `key` is the main light, `amb` the light from all round, and `lamp` how it falls off
  // towards the edges: how dark they get, how bright the middle is, and how fast it fades.
  const LIGHTS = {
    day: { key: [3.10, 2.88, 2.54], amb: [0.36, 0.34, 0.36], lamp: [0.36, 1.08, 0.0065], eve: 0, from: [-0.52, 1, -0.42] },
    lamplit: { key: [3.15, 2.36, 1.50], amb: [0.185, 0.140, 0.125], lamp: [0.15, 1.10, 0.0090], eve: 1, from: [-0.52, 1, -0.42] },
    sunset: { key: [3.10, 1.92, 1.02], amb: [0.200, 0.205, 0.290], lamp: [0.42, 1.02, 0.0060], eve: 0.8, from: [-0.86, 1, -0.40] },
  };
  let evening = 0, sun = [0, 1, 0]; // `sun` points at the main light
  const lightOf = style => { // `evening` runs from 0, full day, to 1
    const a = LIGHTS.day, b = LIGHTS[style.table === 'grass' ? 'sunset' : 'lamplit'], mix = (x, y) => x + (y - x) * evening;
    return Object.fromEntries(Object.keys(a).map(k => [k, Array.isArray(a[k]) ? a[k].map((x, i) => mix(x, b[k][i])) : mix(a[k], b[k])]));
  };

  let gl, canvas, region = { x: 0, y: 0, w: 1, h: 1 }, size = { w: 1, h: 1, dpr: 1 };
  let dieProg, sceneProg, grassProg, depthProg, dieMesh, pieceMesh, discMesh, kits, stageMesh, lettersTex, grassTile, toys, rack, noiseTex, shadowTex, shadowFbo, view, viewProj, eye, lightVP;
  let colour = { base: [0.6, 0.02, 0.03], pip: [0.95, 0.93, 0.88], clear: 0.5 };
  let look = { ...FIRST_LOOK }, wear = true;
  let base = null, cam = null, extra = []; // camera: usual framing, current framing, points to fit in as well
  const SHADOW = 3072, REACH = 11; // shadow picture: pixels, and how far from the middle it covers
  const dice = [0, 1, 2, 3, 4].map(() => ({ p: [0, -9, 0], q: [0, 0, 0, 1], show: false, glow: 0 }));
  // The games with a board: the number the shaders know each by, and the parts of Table style that its top and frame go by.
  const GAMES = { draughts: [1, 'board', 'frame'], reversi: [2, 'mat', 'edge'], chess: [3, 'chequers', 'surround'], four: [0, 'board', 'frame'], peg: [0, 'board', 'frame'], dominoes: [0, 'board', 'frame'] }; // those three have no board here: the grid, the pegboard and the dominoes are drawn the same way as the pieces, and 0 lights the table like the dice trays do
  let stage = 'fivedive', pieces = [], hints = []; // which game is on the table; pieces, as { p, q, side, seed, glow }, or chess pieces, which have a `kind` too, or discs, which have no `side` but `over` if they're on top of a pile; squares to point out, as [x, z]
  const SCUFFS = { // on each board: across, down, half its length and width, and its turn
    draughts: [[2.35, 1.75, 0.95, 0.30, 0.5], [-1.45, 2.65, 0.75, 0.24, -0.35], [-2.75, -0.75, 0.62, 0.20, 1.1], [0.55, -0.35, 1.05, 0.26, 0.15], [1.75, -2.80, 0.70, 0.22, -0.8]],
    reversi: [[-2.45, 1.95, 0.90, 0.28, 0.6], [1.55, 2.75, 0.80, 0.22, -0.30], [2.85, -0.65, 0.62, 0.20, 1.0], [-0.65, -2.45, 0.95, 0.24, -0.75]],
    chess: [[-1.85, -2.35, 0.90, 0.26, 0.4], [2.65, 0.85, 0.80, 0.24, -0.5], [-2.95, 1.35, 0.62, 0.20, 1.2], [0.95, 2.95, 0.85, 0.22, 0.2]],
  };
  const FEET = [-1, 1].map(s => ({ x: s * (FOUR.hx + FOUR.post / 2), z: 0, hx: 0.01, hz: FOUR.foot - 0.25 })); // what the grid stands on
  const NOWHERE = [0, 1].map(() => ({ x: 0, z: -90, hx: 0.1, hz: 0.1 })); // for a game with nothing on the table that shades it all round
  const MOST = 64, HINTS = 32;                    // the most pieces and pointed-out squares the shaders can take
  let dirty = true, looping = false;
  const anims = new Set();

  // ---- matrices (column-major) ----
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const V = { sub: (a, b) => a.map((x, i) => x - b[i]), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm: a => { const l = Math.hypot(...a); return a.map(x => x / l); }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
  function lookAt(e, t, up) {
    const z = V.norm(V.sub(e, t)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
  }
  function perspective(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
  function ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); }
  function modelOf(d) {
    const [x, y, z, w] = d.q;
    return new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, d.p[0], d.p[1], d.p[2], 1]);
  }
  const transform = (m, p) => { const o = [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]); return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; };

  const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  // ---- shaders ----
  // Knocks on the trays, mostly on the edges and corners: [tray, side, how far along it (-1 to 1), distance across the rim, size, seed].
  // The rim runs across from 0 at the felt, up over an inner edge (0.62) and an outer edge (0.99), and down the outside.
  // Wood shows each one as a dent or a dig, stone as a chip and metal as a scratch.
  const KNOCKS = [
    [TRAY, 'S', -0.71, 0.97, 0.085, 0.13], [TRAY, 'S', -0.18, 1.26, 0.110, 0.62], [TRAY, 'S', 0.07, 0.63, 0.062, 0.37], [TRAY, 'S', 0.52, 1.00, 0.120, 0.81],
    [TRAY, 'S', 0.60, 0.95, 0.045, 0.24], [TRAY, 'SE', 0.1, 1.00, 0.105, 0.45], [TRAY, 'E', 0.36, 0.80, 0.090, 0.93], [TRAY, 'E', -0.44, 0.64, 0.070, 0.08],
    [TRAY, 'NE', -0.3, 0.98, 0.090, 0.71], [TRAY, 'N', 0.33, 0.62, 0.095, 0.55], [TRAY, 'N', -0.41, 0.99, 0.075, 0.19], [TRAY, 'N', -0.47, 0.82, 0.050, 0.86],
    [TRAY, 'W', -0.12, 1.00, 0.100, 0.67], [TRAY, 'W', 0.55, 0.78, 0.060, 0.31], [TRAY, 'SW', -0.4, 1.01, 0.080, 0.05],
    [KEEP, 'S', -0.52, 1.00, 0.100, 0.58], [KEEP, 'S', 0.29, 1.32, 0.085, 0.27], [KEEP, 'S', 0.74, 0.97, 0.060, 0.90], [KEEP, 'SE', 0.3, 1.00, 0.085, 0.16],
    [KEEP, 'N', -0.63, 0.80, 0.070, 0.76], [KEEP, 'N', 0.48, 0.63, 0.065, 0.42], [KEEP, 'W', 0.2, 0.98, 0.090, 0.84], [KEEP, 'NE', 0.0, 0.99, 0.070, 0.34],
  ];
  const MARKS = KNOCKS.length;
  // The same for the edge of a board, where 0.985 is the middle of the outer edge.
  const BOARD_KNOCKS = [
    ['S', -0.82, 0.985, 0.075, 0.13], ['S', -0.31, 1.10, 0.085, 0.62], ['S', 0.22, 0.98, 0.100, 0.81], ['S', 0.30, 0.95, 0.045, 0.24], ['S', 0.71, 0.97, 0.060, 0.37],
    ['SE', 0.1, 0.985, 0.095, 0.45], ['SW', -0.2, 0.99, 0.080, 0.05], ['NE', -0.2, 0.98, 0.085, 0.71], ['NW', 0.1, 0.98, 0.075, 0.90],
    ['E', 0.42, 0.98, 0.085, 0.93], ['E', -0.37, 0.80, 0.060, 0.08], ['E', -0.71, 0.985, 0.060, 0.55], ['W', -0.15, 0.98, 0.090, 0.67], ['W', 0.58, 0.97, 0.065, 0.31],
    ['N', 0.36, 0.97, 0.080, 0.19], ['N', -0.52, 0.98, 0.070, 0.86], ['S', 0.02, 0.72, 0.050, 0.58], ['W', 0.12, 0.70, 0.045, 0.27],
  ];
  const EDGE = 0.07, EDGE_CORNER = 0.16, EDGE_FROM = 0.985 - (RIM - EDGE) - EDGE * Math.PI / 4; // rounding of the board's edge and corners

  const COMMON = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2D uNoise;
uniform sampler2DShadow uShadow;
uniform mat4 uLightVP;
uniform vec3 uEye, uLight;
uniform vec4 uDice[5];
uniform vec3 uKey, uAmb, uLamp;
uniform float uEve;
#define KEY uKey
float shadow(vec3 p, float ndl) {
  vec4 s = uLightVP * vec4(p, 1.0);
  vec3 c = s.xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0) return 1.0;
  c.z -= 0.0005 + 0.0011 * (1.0 - ndl);
  float sum = 0.0;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++)
    sum += texture(uShadow, vec3(c.xy + vec2(float(i), float(j)) * 1.35 / ${SHADOW}.0, c.z));
  return sum / 25.0;
}
// The room as the dice see it: dim and warm, with a window up to the left and a lamp.
vec3 room(vec3 d) {
  vec3 c = mix(vec3(0.09, 0.055, 0.035), vec3(0.20, 0.19, 0.20), smoothstep(-0.1, 0.9, d.y)) * (1.0 - 0.5 * uEve);
  if (d.y > 0.02) {
    vec2 w = d.xz / d.y - vec2(-1.15, -0.5);
    float pane = smoothstep(0.52, 0.44, abs(w.x)) * smoothstep(0.64, 0.56, abs(w.y));
    pane *= smoothstep(0.015, 0.05, abs(w.x)) * smoothstep(0.015, 0.05, abs(w.y));
    c += pane * mix(vec3(3.3, 3.5, 3.9), vec3(0.26, 0.36, 0.80), uEve); // dusk outside
    vec2 l = d.xz / d.y - vec2(1.5, 0.9);
    c += smoothstep(0.5, 0.15, length(l)) * mix(vec3(2.0, 1.45, 0.85), vec3(4.6, 2.9, 1.3), uEve);
  }
  return c;
}
float box(vec2 p, vec4 t) { vec2 q = abs(p - t.xy) - t.zw; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float lamp(vec2 p) { p.y -= 0.3; return mix(uLamp.x, uLamp.y, exp(-dot(p, p) * uLamp.z)); } // brighter in the middle
vec3 finish(vec3 c) {
  c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
`;
  const DIE_VS = `#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uVP, uModel;
out vec3 vObj, vPos;
void main() { vObj = aPos; vPos = (uModel * vec4(aPos, 1.0)).xyz; gl_Position = uVP * vec4(vPos, 1.0); }`;
  const DIE_FS = COMMON + `
uniform mat4 uModel;
uniform vec3 uBase, uPip, uFelt;
uniform float uClear, uGlow, uDrop, uWear, uSeed;
in vec3 vObj, vPos;
out vec4 o;
float spot(vec2 uv, vec2 c, inout vec2 at) { float d = length(uv - c); if (d < length(at)) at = uv - c; return d; }
void main() {
  const float H = 0.5 - ${DIE_RADIUS};
  vec3 n = normalize(vObj - clamp(vObj, -H, H));
  // Which number is on this face, and where its dots are.
  vec3 a = abs(vObj); vec2 uv; int v;
  if (a.y > a.x && a.y > a.z) { uv = vObj.xz; v = vObj.y > 0.0 ? 1 : 6; }
  else if (a.x > a.z) { uv = vObj.zy; v = vObj.x > 0.0 ? 3 : 4; }
  else { uv = vObj.xy; v = vObj.z > 0.0 ? 2 : 5; }
  const float S = 0.235;
  vec2 at = vec2(9.0);
  if (v == 1 || v == 3 || v == 5) spot(uv, vec2(0.0), at);
  if (v >= 2) { spot(uv, vec2(-S, S), at); spot(uv, vec2(S, -S), at); }
  if (v >= 4) { spot(uv, vec2(S, S), at); spot(uv, vec2(-S, -S), at); }
  if (v == 6) { spot(uv, vec2(-S, 0.0), at); spot(uv, vec2(S, 0.0), at); }
  float rad = 0.088, d = length(at), aa = min(fwidth(d), 0.02) + 0.002; // capped: d jumps where two faces meet
  float pip = smoothstep(rad + aa, rad - aa, d);
  // Dots are shallow drilled hollows.
  vec2 tilt = d < 8.0 ? -at / rad * 0.75 * pip : vec2(0.0);
  if (v == 1 || v == 6) n = normalize(n + vec3(tilt.x, 0.0, tilt.y));
  else if (v == 3 || v == 4) n = normalize(n + vec3(0.0, tilt.y, tilt.x));
  else n = normalize(n + vec3(tilt, 0.0));
  // Years of use: tiny nicks along the edges, fine scratches and a little grime in the dots.
  vec2 wuv = uv * 0.5 + vec2(float(v) * 0.37, uSeed * 0.29);
  vec3 q = max(a - H, 0.0) / ${DIE_RADIUS};
  float onEdge = smoothstep(0.02, 0.22, q.x * q.y + q.y * q.z + q.z * q.x), g1 = texture(uNoise, wuv * 0.55).b, g2 = texture(uNoise, wuv * 0.31 + 0.4).g;
  float nick = uWear * onEdge * smoothstep(0.69, 0.75, g1 * 0.6 + g2 * 0.5);
  vec2 sv = mat2(0.83, 0.56, -0.56, 0.83) * wuv;
  float scratch = uWear * smoothstep(0.70, 0.78, texture(uNoise, sv * vec2(0.035, 1.3)).b) * smoothstep(0.46, 0.60, texture(uNoise, sv * 0.35 + 0.2).r) * (1.0 - pip);
  n = normalize(n + (vec3(g1, g2, g1 * g2 * 2.0) - 0.5) * nick * 0.9);
  vec3 N = normalize(mat3(uModel) * n), E = normalize(uEye - vPos), L = uLight;
  float ndl = max(dot(N, L), 0.0), ndv = max(dot(N, E), 0.0), sh = shadow(vPos + N * 0.02, ndl);
  float low = mix(0.45, 1.0, smoothstep(0.0, 0.75, vPos.y + uDrop));
  vec3 base = mix(uBase, uPip * (1.0 - uWear * 0.22 * smoothstep(0.35, 0.75, g2 + length(at) / rad * 0.25)), pip);
  base = mix(base, base * 0.72 + 0.075, max(nick * 0.6, scratch * 0.24));
  float matt = 1.0 - max(nick * 0.7, scratch * 0.5);
  vec3 amb = mix((uFelt * 0.8 + 0.02) * (1.0 - 0.4 * uEve), uAmb * 1.17, N.y * 0.5 + 0.5) * low;
  vec3 c = base * (KEY * ndl * sh * 0.48 + amb * 1.25);
  // Resin lets some light through, so shaded sides and edges keep their colour.
  c += uBase * uClear * (1.0 - pip) * (0.22 + 0.75 * pow(1.0 - ndv, 2.0)) * (0.5 + 0.5 * sh) * low * (1.0 - 0.3 * uEve);
  float fr = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-E, N), Hf = normalize(L + E);
  c += room(R) * fr * mix(1.0, 0.5, pip) * low * matt;
  c += KEY * sh * pow(max(dot(N, Hf), 0.0), 420.0) * 1.6 * (1.0 - pip * 0.6) * matt;
  c += KEY * sh * pow(max(dot(N, Hf), 0.0), 40.0) * 0.035;
  c += uGlow * (0.06 + 0.5 * pow(1.0 - ndv, 2.0)) * vec3(1.0, 0.85, 0.5);
  o = vec4(finish(c), 1.0);
}`;
  const SCENE_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec3 aMat;
uniform mat4 uVP, uModel;
out vec3 vPos, vNor, vMat, vObj;
void main() { vObj = aPos; vPos = (uModel * vec4(aPos, 1.0)).xyz; vNor = mat3(uModel) * aNor; vMat = aMat; gl_Position = uVP * vec4(vPos, 1.0); }`;
  const SCENE_FS = COMMON + `
uniform vec4 uTray[2];
uniform vec3 uFelt;
uniform int uTable, uRim;
uniform float uWear;
uniform vec4 uMark[${MARKS}], uMarkAs[${MARKS}]; // place and distance across the rim; direction of the rim, size and seed
uniform int uStage, uPieces, uSelf, uHints, uMade;    // 0 the dice, 1 draughts, 2 Reversi; pieces, and which of them this is; what it's made of
uniform vec4 uPiece[${MOST}];
uniform vec2 uHint[${HINTS}];
uniform ivec2 uSquares;                              // what the light and dark squares are made of
uniform vec3 uInk[2], uTint;
uniform float uClear, uGlow, uSeed, uGilt;
uniform int uScuffs; uniform vec4 uScuff[5]; uniform float uScuffTurn[5]; // where the board's been scuffed: the middle and size of each, and which way it runs
uniform int uBack; uniform vec3 uBackTint; uniform float uBackClear; // the other side of a disc
uniform sampler2D uLetters; uniform float uLettered; // a to h and 1 to 8, round a chess board
in vec3 vPos, vNor, vMat, vObj;
out vec4 o;
vec3 base, N;
float gloss = 1.0, shine = 0.0, metal = 0.0, haze = 1.0, alpha = 1.0;
vec4 tx(vec2 p) { return texture(uNoise, p); }
void wood(vec2 p, vec3 dark, vec3 light) {
  float bend = tx(p * vec2(0.018, 0.07)).r;
  float ring = 0.5 + 0.5 * sin((p.y * 1.3 + bend * 9.0) * 5.0);
  float streak = tx(p * vec2(0.035, 0.75)).g;
  float pore = tx(p * vec2(0.05, 1.6)).b;
  float g = clamp(ring * 0.42 + streak * 0.75 - 0.12, 0.0, 1.0);
  gloss = 0.6 + 0.4 * g;
  base = mix(dark, light, g) * mix(0.72, 1.06, smoothstep(0.22, 0.6, pore));
}
// Veins run where warped noise crosses its middle value.
float vein(vec2 p, float w) {
  vec2 d = mat2(0.80, 0.60, -0.60, 0.80) * p * vec2(1.0, 0.42); // mostly one direction, like real seams
  vec2 q = (tx(d * 0.019).rg - 0.5) * 0.50 + (tx(d * 0.06 + 0.31).rg - 0.5) * 0.13 + (tx(d * 0.17).gr - 0.5) * 0.03;
  float n = tx(d * vec2(0.034, 0.026) + q).r, m = tx(p * 0.06 + 0.6).r;
  w *= 0.35 + 1.3 * m;
  return smoothstep(w, 0.0, abs(n - 0.5)) * smoothstep(0.28, 0.62, m);
}
void marble(vec2 p, bool white, bool flatTop) {
  float big = vein(p, 0.040), fine = vein(p.yx * 1.7 + 11.0, 0.020), halo = vein(p, 0.20), cloud = tx(p * 0.045 + 0.2).r;
  if (white) {
    base = mix(vec3(0.50, 0.492, 0.478), vec3(0.31, 0.32, 0.345), clamp(cloud * 0.55 + halo * 0.55, 0.0, 1.0));
    base = mix(base, vec3(0.095, 0.10, 0.125), clamp(big * 0.72 + fine * 0.38, 0.0, 1.0));
  } else {
    base = mix(vec3(0.010, 0.011, 0.014), vec3(0.030, 0.031, 0.038), cloud + halo * 0.4);
    base = mix(base, vec3(0.42, 0.37, 0.29), clamp(big * 0.70 + fine * 0.35, 0.0, 1.0));
  }
  shine = flatTop ? 0.45 : 1.25; haze = 0.25;
}
void brushed(vec2 p, vec3 c) {
  float b = tx(p * vec2(0.016, 2.1)).b * 0.6 + tx(p * vec2(0.03, 4.7)).a * 0.4;
  base = c * (0.72 + 0.56 * b); metal = 1.0; gloss = 0.75 + 0.5 * b;
}
void bumps(vec2 p, float scale, float depth) {
  const float e = 0.006;
  float h = tx(p * scale).g + tx(p * scale).b * 0.4;
  float hx = tx((p + vec2(e, 0.0) / scale) * scale).g + tx((p + vec2(e, 0.0) / scale) * scale).b * 0.4;
  float hz = tx((p + vec2(0.0, e) / scale) * scale).g + tx((p + vec2(0.0, e) / scale) * scale).b * 0.4;
  N = normalize(N + vec3(h - hx, 0.0, h - hz) * depth);
}
bool isWood(int id) { return id < 5 || id == 13; }
void material(int id, vec2 p, bool flatTop) {
  if (isWood(id)) {
    shine = flatTop ? 0.35 : 1.0;
    float row = 0.0, seam = 1.0, w = 2.6;
    if (flatTop) {               // boards running left to right
      row = floor(p.y / w); float f = fract(p.y / w); seam = min(f, 1.0 - f) * w;
      p = vec2(p.x + row * 17.3, p.y + row * 5.7);
    }
    if (id == 0) wood(p, vec3(0.105, 0.040, 0.016), vec3(0.36, 0.165, 0.066));
    else if (id == 1) wood(p, vec3(0.026, 0.011, 0.006), vec3(0.125, 0.056, 0.027));
    else if (id == 2) wood(p, vec3(0.40, 0.195, 0.068), vec3(0.66, 0.40, 0.17));
    else if (id == 3) wood(p, vec3(0.050, 0.016, 0.007), vec3(0.21, 0.075, 0.028));
    else if (id == 13) wood(p, vec3(0.46, 0.295, 0.140), vec3(0.68, 0.49, 0.275));
    else wood(p, vec3(0.006, 0.005, 0.005), vec3(0.036, 0.029, 0.026));
    if (flatTop) {
      base *= 0.86 + 0.28 * fract(sin(row * 91.7) * 437.5);
      base *= smoothstep(0.0, 0.035, seam) * 0.75 + 0.25;
    }
  }
  else if (id == 5) marble(p, true, flatTop);
  else if (id == 6) marble(p, false, flatTop);
  else if (id == 7) brushed(p, vec3(0.315, 0.325, 0.345));
  else if (id == 9) {            // slate: layered, slightly uneven
    vec2 d = mat2(0.94, 0.34, -0.34, 0.94) * p;
    float l = tx(d * vec2(0.022, 0.06)).r, m = tx(d * vec2(0.05, 0.16) + 0.4).g, split = smoothstep(0.035, 0.0, abs(tx(d * vec2(0.014, 0.05) + 0.7).r - 0.52));
    base = mix(vec3(0.034, 0.040, 0.049), vec3(0.080, 0.090, 0.104), clamp(l * 0.75 + m * 0.35, 0.0, 1.0)) * (0.90 + 0.2 * tx(p * 0.35).a) * (1.0 - 0.35 * split);
    bumps(d, 0.16, 0.22); shine = 0.45; gloss = 0.7;
  }
  else if (id == 10) {           // granite: coloured crystals
    vec2 d = mat2(0.80, 0.60, -0.60, 0.80) * p;
    vec4 g = tx(d * 0.33), h = tx(d.yx * 0.27 + 0.5), k = tx(d * 0.71 + 0.2);
    base = mix(vec3(0.20, 0.175, 0.165), vec3(0.33, 0.235, 0.20), smoothstep(0.40, 0.64, h.b));
    base = mix(base, vec3(0.024, 0.024, 0.028), smoothstep(0.50, 0.66, g.b * 0.6 + k.b * 0.4) * 0.92);
    base = mix(base, vec3(0.52, 0.50, 0.47), smoothstep(0.55, 0.75, h.a * 0.5 + k.a * 0.5) * 0.8);
    shine = flatTop ? 0.45 : 1.0;
  }
  else { base = mix(vec3(0.020, 0.015, 0.008), vec3(0.016, 0.034, 0.008), tx(p * 0.11).g) * (0.6 + 0.8 * tx(p * 0.4).b); } // earth under the blades
}
// A ring left by a wet cup, broken where it lifted.
float cupRing(vec2 p, vec2 c, float r, float seed) {
  vec2 d = p - c; float l = length(d), n = tx(d * 0.10 + seed).r;
  float wet = smoothstep(0.05 + 0.07 * n, 0.0, abs(l - r - (n - 0.5) * 0.10)) * (0.18 + 0.82 * smoothstep(0.40, 0.56, tx(d / max(l, 0.01) * 0.09 + seed * 1.7).r));
  return wet + 0.11 * smoothstep(r + 0.02, r - 0.12, l) * smoothstep(0.35, 0.65, tx(p * 0.09 + seed).g);
}
void tableMarks(int id, vec2 p) {
  float m = clamp(cupRing(p, vec2(-5.75, 3.35), 1.16, 0.13) + 0.55 * cupRing(p, vec2(-5.30, 3.95), 1.16, 0.57) + 0.8 * cupRing(p, vec2(6.0, -5.6), 1.16, 0.81), 0.0, 1.0);
  if (id == 1 || id == 4 || id == 6 || id == 9) base += m * vec3(0.050, 0.043, 0.035) * (id == 4 || id == 6 ? 0.65 : 1.0); // a pale bloom on dark tops
  else base = mix(base, base * vec3(0.46, 0.33, 0.22), m * 0.72);
  gloss *= 1.0 - 0.55 * m;
  vec2 d = mat2(0.91, 0.42, -0.42, 0.91) * p, e = mat2(0.57, -0.82, 0.82, 0.57) * p;
  float s = smoothstep(0.73, 0.80, tx(d * vec2(0.010, 0.66)).b) * smoothstep(0.54, 0.66, tx(d * 0.045 + 0.3).r)
          + smoothstep(0.74, 0.80, tx(e * vec2(0.013, 0.71) + 0.5).b) * smoothstep(0.55, 0.66, tx(e * 0.05 + 0.8).r);
  base = mix(base, base * 1.35 + 0.012, s * 0.6);
}
// Coffee: darkest where it dried at the edge, with a few drips.
void stain(vec2 p, vec2 at, float size, float strength) {
  vec2 q = p / size, d = (p - at) / size;
  float ragged = (tx(q * 0.10).r - 0.5) * 0.75 + (tx(q * 0.16).g - 0.5) * 0.24, l = length(d * vec2(0.9, 1.15)) + ragged;
  float a = smoothstep(0.74, 0.66, l) * (0.42 + 0.58 * smoothstep(0.36, 0.70, l));
  a = max(a, 0.8 * smoothstep(0.105, 0.075, length(d - vec2(-0.97, 0.33)) + ragged * 0.12));
  a = max(a, 0.7 * smoothstep(0.070, 0.045, length(d - vec2(-1.18, 0.05)) + ragged * 0.10));
  a = max(a, 0.6 * smoothstep(0.085, 0.060, length(d - vec2(0.45, 0.93)) + ragged * 0.10));
  base = mix(base, base * vec3(0.52, 0.40, 0.32) + vec3(0.010, 0.0055, 0.002), a * strength);
}
// A small tear, with the board showing through.
void tear(vec2 p, vec2 at, mat2 turn, float size) {
  vec2 t = turn * (p - at) / size;
  float n = tx(p * 0.5).b, x = t.x / 0.46, half_ = 0.075 * sqrt(max(0.0, 1.0 - x * x)) * (0.55 + 0.9 * tx(p * 0.25).g);
  float off = t.y + 0.05 * sin(t.x * 5.0) + (n - 0.5) * 0.035, gap = abs(off) - half_, inside = step(abs(x), 1.0);
  float fray = smoothstep(0.075, 0.0, gap) * smoothstep(1.12, 0.85, abs(x)) * (0.35 + 0.9 * n);
  base = mix(base, base * 1.7 + 0.022, fray * 0.7);
  base = mix(base, vec3(0.115, 0.070, 0.038) * (0.35 + 0.65 * smoothstep(-half_, half_, off)), inside * smoothstep(0.010, -0.010, gap));
}
void feltMarks(vec2 p) {
  if (p.y > 2.4) {               // the keep tray: five worn places, the ones on the left used most
    float s = clamp(floor(p.x / 1.3 + 0.5), -2.0, 2.0);
    vec2 q = abs(p - vec2(s * 1.3, ${KEEP.z.toFixed(2)}));
    float sat = smoothstep(0.58, 0.40, max(q.x, q.y) + (tx(p * 0.16).g - 0.5) * 0.16);
    base = mix(base, base * 1.34 + 0.008, sat * (0.45 + 0.55 * smoothstep(0.35, 0.65, tx(p * 0.2 + 0.4).g)) * (0.80 - 0.13 * (s + 2.0)));
    stain(p, vec2(2.78, 2.98), 0.66, 0.85);
    tear(p, vec2(1.86, 3.66), mat2(0.97, 0.24, -0.24, 0.97), 0.72);
    return;
  }
  stain(p, vec2(3.30, -2.35), 1.0, 0.85);
  // Where the dice land most, the nap is worn a little pale.
  vec2 w = (p - vec2(0.2, -1.0)) / vec2(3.1, 1.5);
  base = mix(base, base * 1.22 + 0.006, exp(-dot(w, w) * 1.6) * smoothstep(0.38, 0.62, tx(p * 0.13 + 0.2).g) * 0.6);
  tear(p, vec2(-3.45, 0.75), mat2(0.86, -0.51, 0.51, 0.86), 1.0);
}
// ---- wear on the trays ----
vec4 tn(vec2 p) { return textureLod(uNoise, p, 0.0); }
mat2 turned(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float dentAt(vec2 q, float seed) { // a shallow hollow, from 0 at its edge to 1 in the middle
  q = turned(seed * 17.0) * q; q.x += q.y * q.y * 0.45; // a bent oval, as a knock from a corner leaves
  float r = length(q * vec2(0.62, 1.25 + 0.5 * fract(seed * 13.0))) + (tn(q * 0.030 + seed).g - 0.5) * 0.75;
  return (1.0 - smoothstep(0.05, 1.0, r)) * (0.75 + 0.25 * smoothstep(-0.5, 0.5, q.y));
}
float chipAt(vec2 q, float seed) { // below 0 where the stone has broken away
  return length(q * vec2(0.82, 1.15)) - 0.66 + (tn(q * 0.026 + seed).g - 0.5) * 1.5 + (tn(q * 0.036 + seed * 3.1).b - 0.5) * 0.30;
}
void rimMarks(int id) {
  bool wooden = isWood(id), metallic = id == 7, board = uStage > 0;
  vec3 N0 = N; float a = vMat.z, px = length(fwidth(vPos)) * 0.6, side = vMat.x > 2.1 ? 0.37 : 0.0;
  bool level_ = board ? a < 0.90 : abs(a - 0.80) < 0.09;
  if (wooden) {                  // the polish has rubbed thin along the edges, in places
    float edge = smoothstep(0.11, 0.02, abs(a - 0.985)) + (board ? 0.0 : 0.6 * smoothstep(0.09, 0.02, abs(a - 0.62)));
    float rub = edge * smoothstep(0.47, 0.66, tx(vec2(vMat.y * 0.021 + side, 0.31)).r * 0.7 + tx(vec2(vMat.y * 0.05, a * 0.12 + side)).g * 0.3);
    base = mix(base, base * 1.5 + vec3(0.016, 0.009, 0.004), rub * 0.42); gloss *= 1.0 - 0.45 * rub;
  }
  if (metallic) {                // a haze of hairlines from being wiped and slid about
    vec2 p = vec2(vMat.y, a), d = turned(0.5) * p, e = turned(-0.9) * p;
    float hair = smoothstep(0.72, 0.80, tx(d * vec2(0.020, 0.85) + side).b) * smoothstep(0.50, 0.64, tx(p * 0.06 + side).r)
               + smoothstep(0.73, 0.81, tx(e * vec2(0.024, 0.80) + side).b) * smoothstep(0.52, 0.64, tx(p * 0.07 + 0.5).r);
    base = mix(base, base * 1.35 + 0.015, hair * 0.5);
  }
  for (int i = 0; i < ${MARKS}; i++) {
    vec4 m = uMark[i], k = uMarkAs[i]; vec3 d = vPos - m.xyz; float size = k.z, seed = k.w, reach = size * (metallic ? 5.0 : 2.0);
    if (dot(d, d) > reach * reach || !board && (i < ${KNOCKS.findIndex(k => k[0] === KEEP)}) == (side > 0.0)) continue;
    vec3 T = vec3(k.x, 0.0, k.y), A = cross(T, N0); // along the rim, and across it
    vec2 q = vec2(dot(d, T), a - m.w);
    if (metallic) {              // only ever scratches: thin, nearly straight, fading at both ends
      vec2 t = turned((seed - 0.5) * 2.4 + (seed > 0.5 ? 0.35 : -0.35)) * q; float len = size * 4.2, x = t.x / len;
      if (abs(x) > 1.0) continue;
      float y = t.y + x * x * size * (seed - 0.4) * 0.9, w = 0.0055 * (1.0 - x * x) * (0.5 + tn(vec2(x * 0.10 + seed, seed)).g);
      float y2 = y - size * 0.22 - x * 0.02, w2 = w * 0.6 * step(0.45, fract(seed * 7.3)) * smoothstep(0.75, 0.35, abs(x - 0.2));
      float c = smoothstep(w + px, w - px, abs(y)) * min(1.0, 2.0 * w / px), c2 = smoothstep(w2 + px, w2 - px, abs(y2)) * min(1.0, 2.0 * w2 / px);
      vec3 Y = T * sin((seed - 0.5) * 2.4) + A * cos((seed - 0.5) * 2.4);
      N = normalize(N + Y * (c * clamp(y / (w + px), -1.0, 1.0) * 0.55 + c2 * 0.15));
      base = mix(base, base * 1.55 + 0.035, c * 0.75 + c2 * 0.45);
    } else if (wooden) {
      if (fract(seed * 5.7) < 0.58) { // a dent: the wood is pressed in, not broken
        vec2 u = q / (size * 1.35); float h = dentAt(u, seed), e = 0.12;
        vec2 g = vec2(dentAt(u + vec2(e, 0.0), seed) - h, dentAt(u + vec2(0.0, e), seed) - h) / e;
        N = normalize(N + (T * g.x + A * g.y) * (level_ ? 0.10 : 0.16));
        base *= 1.0 - 0.13 * h; gloss *= 1.0 - 0.55 * h;
      } else {                   // a dig: the finish is broken and the bare wood shows, with dirt in the bottom
        float turn = (seed - 0.5) * 1.1; vec2 t = turned(turn) * q; float x = t.x / (size * 1.45);
        if (abs(x) > 1.0) continue;
        float n = tn(vec2(x * 0.05 + seed, seed * 2.0)).g, y = t.y + (tn(vec2(x * 0.07 + seed, 0.4)).b - 0.5) * size * 0.16;
        float w = size * 0.20 * pow(1.0 - x * x, 0.7) * (0.45 + n), c = smoothstep(w + px * 0.7, w - px * 0.7, abs(y)), deep = clamp(1.0 - abs(y) / max(w, 0.001), 0.0, 1.0);
        float grain = tn(vec2(q.x * 0.10 + seed, q.y * 1.7)).b;
        vec3 bare = mix(base * 1.6 + vec3(0.050, 0.028, 0.012), vec3(0.34, 0.19, 0.095), 0.22) * (0.65 + 0.7 * grain);
        float lip = smoothstep(w + size * 0.16, w, abs(y)) * (1.0 - c) * smoothstep(1.0, 0.7, abs(x));
        base = mix(base, base * 1.35 + 0.010, lip * 0.3);
        base = mix(base, mix(bare, base * 0.35, smoothstep(0.35, 1.0, deep) * 0.75), c); gloss *= 1.0 - 0.85 * c;
        N = normalize(N + (A * cos(turn) + T * sin(turn)) * c * clamp(-y / max(w, 0.001), -1.0, 1.0) * 0.75);
      }
    } else {                     // a chip: a rough, unpolished break, deepest near the edge of the rim
      if (a > 1.12 || level_) size *= 0.42; // flat faces only lose a fleck
      vec2 u = q / size; float r = chipAt(u, seed), aa = px / size, c = smoothstep(aa, -aa, r); if (c <= 0.0) continue;
      float e = 0.12; vec2 g = vec2(chipAt(u + vec2(e, 0.0), seed) - r, chipAt(u + vec2(0.0, e), seed) - r) / e;
      // It breaks along two or three planes, each scooped a little, with faint ripples like broken glass.
      vec2 w = u + (tn(u * 0.03 + seed * 2.0).gb - 0.5) * 0.7, way = vec2(cos(seed * 11.0), sin(seed * 11.0));
      float face = floor(dot(w, way) * 1.7 + 0.5), f = tn(q * 0.8 + seed).a, ripple = sin(length(w - way * 0.9) * 17.0) * 0.10;
      vec2 lean = fract(sin(vec2(face * 12.9 + seed * 78.2, face * 39.3 + seed * 11.1)) * 437.5) - 0.5;
      vec3 tilt = T * (-g.x * 0.40 + lean.x * 0.72 + way.x * ripple) + A * (-g.y * 0.40 + lean.y * 0.72 + way.y * ripple);
      vec3 fresh = id == 5 ? mix(vec3(0.66, 0.655, 0.64), base, 0.20) : id == 6 ? base * 0.55 + vec3(0.050, 0.050, 0.054) : id == 9 ? vec3(0.115, 0.128, 0.146) : base * 1.1 + 0.05;
      base = mix(base, fresh * (0.88 + 0.24 * f), c);
      N = normalize(N + tilt * c); shine = mix(shine, 0.10, c); gloss = mix(gloss, 0.6, c);
    }
  }
}
// ---- the draughts board ----
float scratches(vec2 p) {
  vec2 d = mat2(0.91, 0.42, -0.42, 0.91) * p, e = mat2(0.57, -0.82, 0.82, 0.57) * p;
  return smoothstep(0.72, 0.80, tx(d * vec2(0.018, 1.05)).b) * smoothstep(0.52, 0.66, tx(d * 0.07 + 0.3).r) + smoothstep(0.73, 0.80, tx(e * vec2(0.021, 1.12) + 0.5).b) * smoothstep(0.53, 0.66, tx(e * 0.08 + 0.8).r);
}
// A patch rubbed by something dragged over it: short fine lines, all one way.
float scuffAt(vec2 p, vec2 at, float turn, vec2 size) {
  vec2 q = turned(turn) * (p - at), r = q / size; float patch_ = smoothstep(1.0, 0.25, length(r) + (tx(q * 0.11 + turn).g - 0.5) * 0.9);
  q.y += q.x * q.x * 0.10; // a hand sweeps in a curve
  return patch_ * (0.25 + 0.75 * smoothstep(0.50, 0.68, tx(q * vec2(0.030, 1.35) + turn).b));
}
// The top of either board. (One function for both, since the graphics card takes a while to prepare each copy of the wood and stone.)
// Draughts has dark and light squares, each its own piece; Reversi's is all one piece, with a line round each square and four dots.
void squares(vec2 p) {
  bool grid = uStage == 2; vec2 b = p - uTray[0].xy, g = b / ${SQUARE} + 4.0, c = clamp(floor(g), 0.0, 7.0), f = g - c;
  bool dark = !grid && mod(c.x + c.y, 2.0) > 0.5; int id = dark ? uSquares.y : uSquares.x;
  float s = fract(sin(dot(c, vec2(12.98, 78.23))) * 437.58), s2 = fract(s * 91.7), e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  bool metallic = id == 7, felt = id == 22, printed = id >= 20 && !felt;
  if (felt) {
    vec4 a = tx(p * 0.33), k = tx(p.yx * 0.11 + 0.37); base = uInk[0] * (0.62 + 0.65 * (a.b * 0.6 + a.a * 0.4)) * (0.85 + 0.3 * k.r);
    N = normalize(N + vec3(a.a - 0.5, 0.0, a.b - 0.5) * 0.5);
  } else if (printed) {
    vec2 w = fwidth(g), k = smoothstep(vec2(0.0), w, f) * smoothstep(vec2(0.0), w, 1.0 - f); // crisp, but not jagged
    base = grid ? uInk[0] : mix(0.5 * (uInk[0] + uInk[1]), dark ? uInk[1] : uInk[0], 0.5 + 0.5 * min(k.x, k.y));
    base *= 0.90 + 0.12 * tx(p * 0.9).a + 0.10 * tx(p * 0.21).g; shine = 0.5; gloss = 0.75;
    bumps(p, 0.05, 0.25);
  } else {
    vec2 q = grid ? p + vec2(41.0, 31.0) : p + vec2(s * 37.0, s2 * 23.0);
    material(id, metallic && dark ? q.yx : isWood(id) ? vec2(q.x, q.y * 1.15) : q, false); shine = isWood(id) ? 0.55 : grid ? 0.35 : 0.8;
    if (!grid) { base *= isWood(id) ? 0.86 + 0.28 * s2 : 0.95 + 0.10 * s2; base *= mix(0.50, 1.0, smoothstep(0.0, 0.016, e)); }
  }
  if (id == 21) { float l = abs(b.y); base *= 0.55 + 0.45 * smoothstep(0.004, 0.022, l); N = normalize(N + vec3(0.0, 0.0, sign(b.y) * 0.35 * smoothstep(0.07, 0.0, l))); } // where it folds
  if (uWear > 0.5) {
    float sc = felt ? 0.0 : scratches(p), rub = exp(-dot(f - 0.5, f - 0.5) * (grid ? 7.0 : 9.0)) * smoothstep(0.36, 0.64, tx(p * 0.23 + s).g) * (0.35 + 0.65 * s2), m = 0.0;
    for (int i = 0; i < uScuffs; i++) m += scuffAt(b, uScuff[i].xy, uScuffTurn[i], uScuff[i].zw);
    m = min(1.0, m);
    if (grid) base = mix(base, base * 1.26 + 0.008, rub * (felt ? 0.75 : 0.5)); // rubbed pale where the discs lie
    if (metallic) base = mix(base, base * 1.35 + 0.02, max(sc * 0.5, m * 0.55));
    else if (grid) { base = mix(base, base * 1.30 + 0.014, sc * 0.55); base = mix(base, base * 1.30 + 0.022, m * (felt ? 0.45 : 0.55)); gloss *= 1.0 - 0.5 * max(rub, m); }
    else {
      if (!dark) rub = 0.0;      // pieces sit and slide on the dark squares, so those are rubbed most, and unevenly
      base = mix(base, base * 1.30 + 0.014, rub * 0.55); gloss *= 1.0 - 0.5 * rub;
      base = mix(base, base * 1.30 + 0.016, sc * (printed ? 0.75 : 0.5));
      base = mix(base, dark ? base * 1.45 + 0.060 : base * 0.66 + 0.012, m * 0.62); gloss *= 1.0 - 0.6 * m;
      if (printed) { float w = smoothstep(0.64, 0.74, tx(p * 0.5 + 0.2).b * 0.6 + tx(p * 0.17).g * 0.5) * smoothstep(0.10, 0.0, min(e, abs(b.y))); base = mix(base, base * 0.7 + 0.10, w * 0.34); } // print worn off along the edges
    }
  }
  if (grid) { // the lines: drawn on felt and paint, let into anything else
    vec2 l = abs(b - ${SQUARE} * floor(b / ${SQUARE} + 0.5)); float w = length(fwidth(p)) * 0.6, away = min(l.x, l.y), dots = length(abs(abs(b) - ${(SQUARE * 2).toFixed(3)})) - 0.088;
    float line = max(smoothstep(0.017 + w, 0.017 - w, away), smoothstep(w, -w, dots));
    if (uWear > 0.5) line *= 1.0 - 0.45 * smoothstep(0.56, 0.72, tx(p * 0.43 + 0.1).b * 0.6 + tx(p * 0.15).g * 0.5);
    if (id < 20) base *= 1.0 - 0.35 * smoothstep(0.034, 0.019, min(away, dots + 0.017)) * (1.0 - line); // the edge of the cut
    base = mix(base, uInk[1] * (felt ? 0.8 + 0.7 * tx(p * 0.7).a : 1.0), line * (felt ? 0.88 : 0.95)); metal *= 1.0 - line;
    if (felt) base += (uInk[0] * 0.42 + 0.012) * pow(1.0 - max(dot(N, normalize(uEye - vPos)), 0.0), 3.0) * (1.0 - line);
  }
}
// ---- the pieces ----
float scuff = 0.0;
int made; vec3 tinted; float clear_; // what this side of it is
float crownShape(vec2 p) { // below 0 inside it
  p /= 0.185; float x = abs(p.x) / (1.0 + 0.16 * p.y), top = x < 0.45 ? mix(0.66, 0.02, x / 0.45) : mix(0.02, 0.46, (x - 0.45) / 0.45);
  float body = max(max(x - 0.90, p.y - top), -0.42 - p.y), band = max(x - 0.90, abs(p.y + 0.62) - 0.11);
  float beads = min(length(p - vec2(0.0, 0.80)), length(vec2(abs(p.x) - 0.99, p.y - 0.60))) - 0.125;
  return min(min(body, band), beads) * 0.185;
}
void counter() {
  bool man = vMat.x > 21.5, disc = vMat.x > 20.5 && !man, bone = vMat.x > 23.5, back = disc && vObj.y < 0.0 || vMat.x > 24.5; made = back ? uBack : uMade; tinted = back ? uBackTint : uTint; clear_ = back ? uBackClear : uClear; if (vMat.x > 25.5) { made = 7; clear_ = 0.0; } // a domino: 24 is the slab, 25 its spots and 26 its steel pin
  float l = length(vObj.xz), y = abs(vObj.y) + (disc ? ${(PIECE.h - DISC.h).toFixed(3)} : 0.0), face = man ? 0.0 : smoothstep(${(PIECE.h - 0.05).toFixed(3)}, ${(PIECE.h - 0.035).toFixed(3)}, y), deep = disc || man ? 0.0 : face * smoothstep(0.0, -0.030, y - ${PIECE.h.toFixed(3)}) * smoothstep(0.30, 0.27, l);
  vec2 at = vObj.xz + vec2(uSeed * 3.17, uSeed * 1.91 + (vObj.y > 0.0 ? 0.0 : 5.3)); bool rack = vMat.x > 22.5; if (man) at = (bone ? vec2(vObj.z, vObj.x + vObj.y * 0.7) : vMat.x > 22.5 ? vec2(vObj.x, vObj.y * 0.9 + vObj.z * 0.7) : vec2(vObj.y, vObj.x * 0.8 + vObj.z * 0.6)) + uSeed * vec2(3.17, 1.91); bool wooden = isWood(made), metallic = made == 7;
  if (made >= 20) { base = tinted * (0.96 + 0.08 * tx(at * 0.3).g); shine = 1.15; }
  else {                         // metal is turned on a lathe, so it's brushed round and round
    vec2 p = at + vec2(0.0, man ? 0.0 : (1.0 - face) * vObj.y); if (rack) p *= 0.55; material(made, metallic && rack ? p : metallic && man ? vec2(atan(vObj.z, vObj.x) * 0.5 + uSeed, vObj.y * 1.4) : metallic ? vec2(l * 1.7, atan(vObj.z, vObj.x) * 0.10 + uSeed) : wooden ? p * vec2(1.6, 2.1) : p * 1.5 + uSeed * 5.0, false); if (wooden) base *= 0.88 + 0.24 * fract(uSeed * 7.31); }
  if (disc) { base *= 0.45 + 0.55 * smoothstep(0.001, 0.007, abs(vObj.y)); shine *= 1.0 - 0.72 * face; } // the join between the two halves; and the flat faces are matt, or black ones would look white under the lamp
  if (metallic && disc && uStage == 0) { base *= 1.45; metal = 0.55; } // stood up in a grid, steel would only mirror the dark half of the room
  bool crowned = vObj.y < 0.0 && !disc; if (!crowned) base *= 1.0 - 0.30 * deep; else deep *= 0.35;
  if (uWear > 0.5) {
    vec2 w = at * 0.5; float n1 = texture(uNoise, w * 0.9 + vObj.y * 0.4).b, n2 = texture(uNoise, w * 0.5 + 0.4).g, edge = man ? max(vMat.y, 0.0) : smoothstep(0.335, 0.375, l) * smoothstep(0.065, 0.115, y) * (disc ? 0.6 : 1.0);
    float nick = edge * smoothstep(0.66, 0.73, n1 * 0.6 + n2 * 0.5), ridge = disc ? 0.0 : face * smoothstep(0.275, 0.30, l) * smoothstep(0.40, 0.62, n2);
    float sc = (man ? 0.5 : face * (1.0 - deep)) * scratches(at * 1.7);
    if (metallic) base = mix(base, base * 1.4 + 0.03, sc * 0.6);
    else {
      vec3 worn = wooden ? base * 1.45 + vec3(0.030, 0.019, 0.010) : base * 0.80 + 0.07;
      base = mix(base, worn, clamp(nick * 0.75 + sc * 0.35 + (wooden ? ridge * 0.30 : 0.0), 0.0, 1.0));
      scuff = max(nick, sc * 0.5); gloss *= 1.0 - 0.6 * scuff;
      N = normalize(N + (vec3(n1, n2, n1 * n2 * 2.0) - 0.5) * nick * 0.8);
    }
    base *= 1.0 - 0.45 * (man ? 1.0 - vMat.z : deep) * smoothstep(0.35, 0.65, n2); // dirt in the grooves
  }
  if (man) { if (metallic) { base *= rack ? 1.15 : 1.55; metal = 0.62; } base *= 0.40 + 0.60 * vMat.z; shine *= 0.45 + 0.55 * vMat.z; if (vMat.y < -0.5) { base = vec3(0.012, 0.070, 0.036); shine = metal = clear_ = 0.0; tinted = base; } } // baize under its foot
  if (crowned && face > 0.0) {   // every piece has a crown let into its underside, for when it's turned over to make a king
    vec2 q = vObj.xz; float aa = max(fwidth(l), 0.0015), d = min(crownShape(q), abs(l - 0.243) - 0.0085), ink = smoothstep(aa, -aa, d) * face;
    if (uWear > 0.5) ink *= 1.0 - 0.40 * smoothstep(0.66, 0.80, tx(at * 0.62 + 0.3).b * 0.6 + tx(at * 0.31).g * 0.5);
    float lip = smoothstep(0.011, 0.0, abs(d)) * (1.0 - ink);
    base *= 1.0 - 0.45 * lip;    // the edge of the cut
    if (uGilt > 0.5) { base = mix(base, vec3(0.80, 0.49, 0.13) * (0.80 + 0.4 * tx(q * 0.9).a), ink); metal = mix(metal, 1.0, ink); }
    else { base = mix(base, vec3(0.030, 0.015, 0.010), ink * 0.96); metal *= 1.0 - ink; shine *= 1.0 - 0.85 * ink; }
  }
}
// A blurred version of the room, for brushed metal.
vec3 glowRoom(vec3 d) {
  vec2 w = d.xz / max(d.y, 0.18), a = w - vec2(-0.95, -0.75), b = w - vec2(1.2, 0.3);
  return vec3(0.20, 0.185, 0.18) * (1.0 - 0.5 * uEve) + mix(vec3(1.05, 1.05, 1.08), vec3(0.16, 0.20, 0.36), uEve) * exp(-dot(a, a) * 0.75) + mix(vec3(0.62, 0.48, 0.32), vec3(1.45, 0.98, 0.52), uEve) * exp(-dot(b, b) * 0.9);
}
void main() {
  vec3 E = normalize(uEye - vPos), L = uLight;
  N = normalize(vNor);
  float ao = 1.0, hint = 0.0;
  if (vMat.x < 0.5) {            // table top
    material(uTable, vPos.xz, true);
    if (uWear > 0.5 && uTable != 11) tableMarks(uTable, vPos.xz);
    if (uStage > 0) ao = mix(0.55, 1.0, smoothstep(0.40, 1.05, box(vPos.xz, uTray[0])));
    else for (int i = 0; i < 2; i++) ao *= mix(0.42, 1.0, smoothstep(0.35, 1.5, box(vPos.xz, uTray[i])));
  } else if (vMat.x < 1.5 && uStage > 0) {
    squares(vPos.xz);
    for (int i = 0; i < uHints; i++) { float d = length(vPos.xz - uHint[i]); hint += smoothstep(0.045, 0.015, abs(d - 0.30)) + 0.16 * smoothstep(0.30, 0.0, d); }
  } else if (vMat.x < 1.5) {     // felt
    vec4 a = texture(uNoise, vPos.xz * 0.33), b = texture(uNoise, vPos.zx * 0.11 + 0.37);
    float fuzz = a.b * 0.6 + a.a * 0.4;
    base = uFelt * (0.62 + 0.65 * fuzz) * (0.85 + 0.3 * b.r);
    N = normalize(N + vec3(a.a - 0.5, 0.0, a.b - 0.5) * 0.5);
    if (uWear > 0.5) feltMarks(vPos.xz);
    base += (uFelt * 0.42 + 0.012) * pow(1.0 - max(dot(N, E), 0.0), 3.0);
    float e = box(vPos.xz, uTray[0]), k = box(vPos.xz, uTray[1]);
    ao = mix(0.45, 1.0, smoothstep(0.0, 0.8, -(vPos.z > 2.4 ? k : e)));
  } else if (vMat.x > 15.0) {
    counter(); if (vMat.x > 22.5 && vMat.x < 23.5 && vPos.z > 0.1) for (int i = 0; i < uHints; i++) { float d = length(vPos.xy - uHint[i]); hint += 0.8 * smoothstep(0.060, 0.025, abs(d - ${(FOUR.hole + 0.035).toFixed(3)})); } // where the disc would land
    if (vMat.x > 21.5 && vMat.x < 23.5) ao *= 0.70 + 0.30 * smoothstep(-0.25, 0.45, vPos.y);
  } else if (vMat.x > 2.5) {     // things on the table
    int id = int(vMat.x + 0.5); ao = mix(0.5, 1.0, smoothstep(-0.3, 0.5, vPos.y));
    if (id == 3) {               // chrome mirrors the room and the table
      vec3 R = reflect(-E, N), c = room(R);
      if (R.y < -0.02) {
        vec3 at = vPos + R * ((${TABLE_Y.toFixed(1)} - vPos.y) / R.y);
        material(uTable, at.xz, true); N = normalize(vNor);
        c = base * (KEY * 0.45 + uAmb) * lamp(at.xz);
      }
      c = c * vec3(0.80, 0.82, 0.85) * (0.75 + 0.25 * ao) + KEY * pow(max(dot(N, normalize(L + E)), 0.0), 300.0) * shadow(vPos + N * 0.03, 1.0);
      o = vec4(finish(c * mix(1.0, lamp(vPos.xz), 0.5)), 1.0); return;
    }
    if (id == 4) { base = vec3(0.011); shine = 1.6; }
    else if (id == 5) base = vec3(0.30);
    else if (id == 6) {          // tortoiseshell
      base = mix(vec3(0.17, 0.060, 0.014), vec3(0.012, 0.006, 0.004), smoothstep(0.42, 0.56, tx(vPos.xz * 0.14 + vPos.y * 0.2).g)); shine = 2.0;
    } else if (id == 7) { base = vec3(0.04, 0.05, 0.05); shine = 2.2; alpha = 0.20 + 0.55 * smoothstep(0.5, 2.5, room(reflect(-E, N)).b); }
    else if (id == 8) { base = vec3(0.74, 0.73, 0.70); if (dot(N, E) < 0.0) N = -N; }
    else base = vec3(0.72, 0.40, 0.02) * (0.6 + 0.6 * tx(vPos.xz * 1.3).b);
  } else {                       // tray rim
    material(uRim, isWood(uRim) ? vec2(vMat.y, vMat.z * 1.4 + 3.0) : vMat.yz, false);
    if (uStage > 0) {            // a thin line let into the frame, pale in dark wood and dark in pale
      float d = box(vPos.xz, uTray[0]), aa = fwidth(d) * 0.7, line = smoothstep(aa, -aa, abs(d - 0.105) - 0.020) * step(0.5, N.y);
      shine = min(shine, 0.6);
      if (line > 0.0) { bool pale = uRim == 0 || uRim == 2 || uRim == 5 || uRim == 7 || uRim == 10 || uRim == 13; base = mix(base, pale ? vec3(0.045, 0.028, 0.018) : vec3(0.50, 0.36, 0.19), line); metal *= 1.0 - line; }
      base *= mix(0.45, 1.0, smoothstep(0.0, 0.014, d));
    }
    if (uLettered > 0.5 && N.y > 0.5) {
      float k = texture(uLetters, (vPos.xz - uTray[0].xy) / ${((BOARD.hx + RIM) * 2).toFixed(3)} + 0.5).r; bool pale = uRim == 0 || uRim == 2 || uRim == 5 || uRim == 7 || uRim == 10 || uRim == 13;
      if (uWear > 0.5) k *= 1.0 - 0.30 * smoothstep(0.58, 0.78, tx(vPos.xz * 0.6 + 0.3).b);
      base = mix(base, pale ? vec3(0.022, 0.014, 0.010) : vec3(0.50, 0.36, 0.19), k * 0.95); metal *= 1.0 - k;
    }
    if (uWear > 0.5) rimMarks(uRim);
    ao = uStage > 0 ? mix(0.5, 1.0, smoothstep(-0.32, -0.04, vPos.y)) : mix(0.45, 1.0, smoothstep(-0.3, 0.45, vPos.y));
  }
  for (int i = 0; i < 5; i++) {  // soft contact shade under each die
    vec3 d = uDice[i].xyz - vPos; float r2 = dot(d, d);
    ao *= 1.0 - uDice[i].w * clamp(dot(N, d) * 0.42 / (r2 * sqrt(r2) + 0.06), 0.0, 0.75);
  }
  for (int i = 0; i < uPieces; i++) if (i != uSelf) { // and round each piece
    vec3 d = uPiece[i].xyz - vPos; if (d.y < 0.05) continue;
    float gap = max(length(d.xz) - uPiece[i].w, 0.0);
    ao *= 1.0 - 0.50 * exp(-gap * 6.5 - max(d.y - ${PIECE.h.toFixed(2)}, 0.0) * 3.0) * max(N.y, 0.0);
  }
  float ndl = max(dot(N, L), 0.0), ndv = max(dot(N, E), 0.0), sh = shadow(vPos + normalize(vNor) * 0.02, ndl);
  vec3 H = normalize(L + E), R = reflect(-E, N);
  vec3 c = base * (1.0 - metal) * (KEY * ndl * sh * 0.62 + uAmb * ao);
  if (shine > 0.0) {
    float fr = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
    c += KEY * sh * (pow(max(dot(N, H), 0.0), 60.0) * 0.16 + pow(max(dot(N, H), 0.0), 12.0) * 0.015 * haze) * gloss * shine;
    c += room(R) * fr * gloss * shine * ao * 0.8;
  }
  if (metal > 0.0) c += base * gloss * (glowRoom(R) * ao * (0.55 + 0.45 * sh) + KEY * sh * (pow(max(dot(N, H), 0.0), 26.0) * 0.45 + ndl * 0.06));
  if (vMat.x > 15.0) {
    if (made >= 20) {            // coloured resin, like the dice
      c += tinted * clear_ * (0.16 + 0.6 * pow(1.0 - ndv, 2.0)) * (0.5 + 0.5 * sh) * ao * (1.0 - 0.3 * uEve);
      c += KEY * sh * pow(max(dot(N, H), 0.0), 320.0) * (vMat.x > 21.5 ? 0.75 : vMat.x > 20.5 ? 0.22 : 1.1) * (1.0 - scuff);
    }
    c += uGlow * (0.05 + 0.5 * pow(1.0 - ndv, 2.0)) * vec3(1.0, 0.85, 0.5);
  }
  c += hint * vec3(0.55, 0.36, 0.09);
  o = vec4(finish(c * lamp(vPos.xz)), alpha);
}`;
  // Real blades of grass. One square of them is repeated, turned, across the ground.
  const GRASS_TILE = 6, BLADES = 5400;
  const GRASS_VS = COMMON + `
layout(location=0) in vec2 aBlade;  // across -1..1, up 0..1
layout(location=1) in vec4 aRoot;   // position in the tile, heading, height
layout(location=2) in vec4 aLook;   // lean, width, shade, dryness
uniform mat4 uVP;
uniform vec4 uTile, uTray[2], uPiece[${MOST}];
uniform int uPieces;
out vec3 vCol, vPos, vNor;
out float vUp, vSh;
void main() {
  vec2 root = vec2(aRoot.x * uTile.z - aRoot.y * uTile.w, aRoot.x * uTile.w + aRoot.y * uTile.z) + uTile.xy, push = vec2(0.0);
  float t = aBlade.y, h = aRoot.w * (0.72 + 0.6 * texture(uNoise, root * 0.035).r);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  for (int i = 0; i < 2; i++) {     // none under the trays, and bent aside next to them
    vec2 n = root - clamp(root, uTray[i].xy - uTray[i].zw, uTray[i].xy + uTray[i].zw); float d = length(n) - ${RIM};
    if (d < 0.03) return;
    push += n / (d + ${RIM}) * smoothstep(0.45, 0.0, d) * 0.28;
  }
  for (int i = 0; i < 5; i++) if (uDice[i].w > 0.0 && uDice[i].y < 1.2) { // flattened by a die
    vec2 n = root - uDice[i].xz; float k = smoothstep(0.95, 0.5, length(n));
    h *= 1.0 - 0.72 * k; push += normalize(n + 0.001) * k * 0.3;
  }
  for (int i = 0; i < uPieces; i++) if (uPiece[i].y < 0.5) {
    vec2 n = root - uPiece[i].xz; float k = smoothstep(0.66, 0.38, length(n));
    h *= 1.0 - 0.86 * k; push += normalize(n + 0.001) * k * 0.25;
  }
  float a = aRoot.z + atan(uTile.w, uTile.z), lean = aLook.x * h;
  vec2 dir = vec2(cos(a), sin(a)), side = vec2(-dir.y, dir.x);
  vec2 bend = dir * lean + push;
  vPos = vec3(root.x, ${TABLE_Y.toFixed(1)}, root.y) + vec3(bend.x * t * t, h * t * (1.0 - 0.22 * aLook.x * t), bend.y * t * t);
  vPos.xz += side * aBlade.x * aLook.y * (1.0 - t * t);
  vec3 along = normalize(vec3(bend.x * 2.0 * t, h, bend.y * 2.0 * t) + vec3(0.0, 0.001, 0.0));
  vNor = normalize(cross(vec3(side.x, 0.0, side.y), along));
  if (vNor.y < 0.0) vNor = -vNor;
  vNor = normalize(vNor + vec3(side.x, 0.0, side.y) * aBlade.x * 0.45);
  float patch_ = texture(uNoise, root * 0.021 + 0.3).r, s = aLook.z;
  vec3 young = mix(vec3(0.050, 0.125, 0.014), vec3(0.120, 0.190, 0.030), s), old = mix(vec3(0.030, 0.085, 0.018), vec3(0.075, 0.120, 0.030), s);
  vCol = mix(old, young, smoothstep(0.35, 0.65, patch_));
  vCol = mix(vCol, vec3(0.270, 0.205, 0.085) * (0.7 + 0.5 * s), aLook.w);
  vUp = t; vSh = shadow(vPos + vec3(0.0, 0.05, 0.0), 0.8);
  gl_Position = uVP * vec4(vPos, 1.0);
}`;
  const GRASS_FS = COMMON + `
in vec3 vCol, vPos, vNor;
in float vUp, vSh;
out vec4 o;
void main() {
  vec3 N = normalize(vNor), E = normalize(uEye - vPos), H = normalize(uLight + E);
  float deep = mix(0.10, 1.0, pow(vUp, 0.8)), ndl = dot(N, uLight);
  vec3 c = vCol * (KEY * vSh * (max(ndl, 0.0) * 0.62 + 0.10) + uAmb * vec3(1.0, 1.1, 1.0)) * deep;
  c += vCol * vec3(1.1, 1.25, 0.4) * KEY * vSh * max(dot(-E, uLight) + 0.95, 0.0) * 0.16 * vUp; // light through the blade
  c += KEY * vSh * pow(max(dot(N, H), 0.0), 22.0) * 0.030 * vUp;
  o = vec4(finish(c * lamp(vPos.xz)), 1.0);
}`;
  const DEPTH_VS = `#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uVP, uModel;
void main() { gl_Position = uVP * uModel * vec4(aPos, 1.0); }`;
  const DEPTH_FS = `#version 300 es
precision mediump float;
void main() {}`;

  // All the programs are started before any is waited for, so the driver can work on them together.
  function programs(list) {
    const started = list.map(([vs, fs]) => {
      const p = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s;
      });
      gl.linkProgram(p);
      return { p, shaders };
    });
    return started.map(({ p, shaders }) => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(shaders.map(s => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
      return { p, u };
    });
  }

  // ---- shapes ----
  function mesh(data, stride, index) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    for (let i = 0; i < stride / 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, stride * 4, i * 12); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: index.length };
  }
  function roundedCube() {
    const H = 0.5 - DIE_RADIUS, pos = [], idx = [], line = [];
    for (let i = 0; i <= 8; i++) line.push(-H - DIE_RADIUS * Math.tan((1 - i / 8) * Math.PI / 4)); // rounded band
    for (let i = 0; i <= 8; i++) line.push(H + DIE_RADIUS * Math.tan(i / 8 * Math.PI / 4));
    const n = line.length;
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const start = pos.length / 3;
      for (const a of line) for (const b of line) {
        const p = [0, 0, 0]; p[ax] = s * 0.5; p[(ax + 1) % 3] = a; p[(ax + 2) % 3] = b;
        const c = p.map(x => Math.max(-H, Math.min(H, x))), d = V.norm(V.sub(p, c));
        pos.push(...c.map((x, k) => x + d[k] * DIE_RADIUS));
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) {
        const q = start + i * n + j;
        idx.push(...(s > 0 ? [q, q + n, q + 1, q + 1, q + n, q + n + 1] : [q, q + 1, q + n, q + 1, q + n + 1, q + n]));
      }
    }
    return mesh(pos, 3, idx);
  }
  // Where each knock sits on the trays, for the shader.
  // A corner's outline, `d` out from the corner itself: round, or nearly square when `c` limits the rounding.
  const corner = (sx, sz, n, d, c = Infinity) => { const k = Math.min(c, d); return [(d - k) * sx + k * n[0], (d - k) * sz + k * n[1]]; };
  const knocks = {};
  knocks.fivedive = (() => {
    const at = [], as = [], r90 = 0.13 * Math.PI / 2;
    const over = a => { // the rim's outline at a distance across it: [outwards from the felt, height]
      if (a < 0.51) return [0, a - 0.05];
      if (a < 0.51 + r90) { const t = Math.PI - (a - 0.51) / 0.13; return [0.13 + 0.13 * Math.cos(t), 0.47 + 0.13 * Math.sin(t)]; }
      const flat = RIM - 0.29; a -= 0.51 + r90; if (a < flat) return [0.13 + a, 0.6];
      a -= flat; if (a < r90) { const t = Math.PI / 2 - a / 0.13; return [RIM - 0.16 + 0.13 * Math.cos(t), 0.47 + 0.13 * Math.sin(t)]; }
      return [RIM - 0.03 + 0.03 * (a - r90) / (0.47 - TABLE_Y), 0.47 - (a - r90)];
    };
    for (const [t, side, along, a, size, seed] of KNOCKS) {
      const sx = side.includes('E') ? 1 : side.includes('W') ? -1 : 0, sz = side.includes('S') ? 1 : side.includes('N') ? -1 : 0;
      const turn = (along + 1) * Math.PI / 4, n = sx && sz ? [sx * Math.cos(turn), sz * Math.sin(turn)] : [sx, sz], [out, y] = over(a);
      const x = t.x + (sx ? sx * (t.hx - t.r) : along * (t.hx - t.r)) + n[0] * (t.r + out), z = t.z + (sz ? sz * (t.hz - t.r) : along * (t.hz - t.r)) + n[1] * (t.r + out);
      at.push(x, y, z, a); as.push(n[1], -n[0], size, seed);
    }
    return { at: new Float32Array(at), as: new Float32Array(as) };
  })();
  const boardKnocks = list => {
    const at = new Float32Array(MARKS * 4).fill(99), as = new Float32Array(MARKS * 4), r90 = EDGE * Math.PI / 2;
    const over = a => { // as above, for the board's edge
      a -= EDGE_FROM; if (a < RIM - EDGE) return [a, 0];
      a -= RIM - EDGE; if (a < r90) { const t = a / EDGE; return [RIM - EDGE + EDGE * Math.sin(t), EDGE * Math.cos(t) - EDGE]; }
      return [RIM, -EDGE - (a - r90)];
    };
    list.forEach(([side, along, a, size, seed], i) => {
      const sx = side.includes('E') ? 1 : side.includes('W') ? -1 : 0, sz = side.includes('S') ? 1 : side.includes('N') ? -1 : 0, [out, y] = over(a);
      const turn = (along + 1) * Math.PI / 4, n = sx && sz ? [sx * Math.cos(turn), sz * Math.sin(turn)] : [sx, sz], o = sx && sz ? corner(sx, sz, n, out, EDGE_CORNER) : [n[0] * out, n[1] * out];
      at.set([BOARD.x + (sx ? sx * BOARD.hx : along * BOARD.hx) + o[0], y, BOARD.z + (sz ? sz * BOARD.hz : along * BOARD.hz) + o[1], a], i * 4); as.set([n[1], -n[0], size, seed], i * 4);
    });
    return { at, as };
  };
  knocks.draughts = boardKnocks(BOARD_KNOCKS);
  knocks.reversi = boardKnocks(BOARD_KNOCKS.map(([side, along, a, size, seed]) => [side.replace(/[EW]/, c => c === 'E' ? 'W' : 'E'), along * -0.83 + 0.05, a, size * (0.75 + 0.5 * seed), (seed * 1.7 + 0.21) % 1])); // that one's had different knocks

  knocks.chess = boardKnocks(BOARD_KNOCKS.map(([side, along, a, size, seed]) => [side.replace(/[NS]/, c => c === 'N' ? 'S' : 'N'), along * -0.9 - 0.03, a, size * (0.7 + 0.5 * seed), (seed * 2.3 + 0.47) % 1]));

  function scenery(trays, far = 60) {
    const v = [], idx = [], board = trays[0] === BOARD;
    const quad = (x0, z0, x1, z1, y, m) => {
      const s = v.length / 9;
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]) v.push(x, y, z, 0, 1, 0, m, 0, 0);
      idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    };
    quad(-far, -far, far, far, TABLE_Y, 0);
    // Rim cross-section: [distance outwards from the felt, height].
    let prof = [[0, -0.05], [0, 0.46]];
    for (let i = 0; i <= 6; i++) { const a = Math.PI - i / 6 * Math.PI / 2; prof.push([0.13 + 0.13 * Math.cos(a), 0.47 + 0.13 * Math.sin(a)]); }
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 - i / 6 * Math.PI / 2; prof.push([RIM - 0.16 + 0.13 * Math.cos(a), 0.47 + 0.13 * Math.sin(a)]); }
    prof.push([RIM, TABLE_Y]);
    if (board) { // a flat frame, level with the squares, with its outer edge rounded over
      prof = [[0, 0], [0.2, 0]];
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push([RIM - EDGE + EDGE * Math.sin(a), EDGE * Math.cos(a) - EDGE]); }
      prof.push([RIM, TABLE_Y]);
    }
    const across = [board ? EDGE_FROM : 0];
    for (let i = 1; i < prof.length; i++) across.push(across[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const nor = prof.map((p, i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    });
    for (const t of trays) {
      const spare = board ? 0 : 0.08;
      quad(t.x - t.hx - spare, t.z - t.hz - spare, t.x + t.hx + spare, t.z + t.hz + spare, 0, 1);
      const path = [];
      [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, k]) => {
        for (let i = 0; i <= 12; i++) {
          const a = (k + i / 12) * Math.PI / 2, n = [Math.cos(a), Math.sin(a)];
          const pt = { x: t.x + sx * (t.hx - t.r) + n[0] * t.r, z: t.z + sz * (t.hz - t.r) + n[1] * t.r, n, sx, sz };
          // Grain runs along each side and meets in a mitre halfway round the corner.
          const sideways = Math.abs(n[0]) > Math.abs(n[1]);
          if (i === 6) path.push({ ...pt, side: k % 2 === 1 }, { ...pt, side: k % 2 === 0 });
          else path.push({ ...pt, side: !sideways });
        }
      });
      path.push(path[0]);
      const s = v.length / 9, m = prof.length;
      path.forEach((p, i) => {
        if (board) prof.forEach((q, j) => {
          const [ox, oz] = corner(p.sx, p.sz, p.n, q[0], EDGE_CORNER), x = p.x + ox, z = p.z + oz;
          v.push(x, q[1], z, p.n[0] * nor[j][0], nor[j][1], p.n[1] * nor[j][0], 2, (p.side ? x : z + 31) + 20 * (p.n[p.side ? 1 : 0] > 0), across[j]);
        });
        else prof.forEach((q, j) => v.push(p.x + p.n[0] * q[0], q[1], p.z + p.n[1] * q[0], p.n[0] * nor[j][0], nor[j][1], p.n[1] * nor[j][0], t === KEEP ? 2.25 : 2, (p.side ? p.x : p.z + 31) + 20 * (p.n[p.side ? 1 : 0] > 0), across[j]));
      });
      for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < m - 1; j++) {
        const a = s + i * m + j; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
      }
    }
    return mesh(v, 9, idx);
  }
  // A draughts piece, turned from a profile: a raised rim, rings cut into the top, and a flat underside for its crown.
  function counterShape() {
    const { r, h } = PIECE, round = 0.045, half = [], sides = 80, v = [], idx = [];
    const bump = (x, at, w) => Math.abs(x - at) < w ? 0.5 + 0.5 * Math.cos((x - at) / w * Math.PI) : 0, step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const top = x => h - 0.030 * (1 - step(0.262, 0.290, x)) + 0.017 * (bump(x, 0.140, 0.034) + bump(x, 0.212, 0.034)) + 0.010 * (1 - step(0.055, 0.080, x));
    for (let i = 0; i <= 72; i++) { const x = (r - round) * i / 72; half.push([x, top(x)]); }
    for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; half.push([r - round + round * Math.sin(a), h - round + round * Math.cos(a)]); }
    const under = half.map(([x, y]) => [x, -(x <= 0.30 ? h - 0.022 * (1 - step(0.262, 0.290, x)) : y)]), prof = [...half, ...under.reverse()];
    const nor = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); prof.forEach((p, i) => v.push(p[0] * c, p[1], p[0] * s, nor[i][0] * c, nor[i][1], nor[i][0] * s, 20, 0, 0)); }
    const m = prof.length;
    for (let j = 0; j < sides; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
    return mesh(v, 9, idx);
  }
  // A Reversi disc: two halves, dark above and light below, smooth and very slightly hollow so it's easy to pick up.
  function discShape() {
    const { r, h } = DISC, round = 0.040, half = [], sides = 72, v = [], idx = [], dish = x => { const t = Math.min(1, x / (r - round)); return h - 0.007 * (1 - t * t * (3 - 2 * t)); };
    for (let i = 0; i <= 10; i++) { const x = (r - round) * i / 10; half.push([x, dish(x)]); }
    for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; half.push([r - round + round * Math.sin(a), h - round + round * Math.cos(a)]); }
    const prof = [...half, ...half.map(([x, y]) => [x, -y]).reverse()];
    const nor = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); prof.forEach((p, i) => v.push(p[0] * c, p[1], p[0] * s, nor[i][0] * c, nor[i][1], nor[i][0] * s, 21, 0, 0)); }
    const m = prof.length;
    for (let j = 0; j < sides; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
    return mesh(v, 9, idx);
  }
  // One set of chess pieces, made the first time it's wanted.
  const kitOf = set => kits[set] ??= Object.fromEntries([1, 2, 3, 4, 5, 6].map(k => { const m = Chessmen.shape(set, k); return [k, mesh(m.v, 9, m.idx)]; }));
  // The letters and numbers round a chess board, for someone sitting on light's side (1) or dark's (-1), or none (0).
  let lettered = 0;
  function drawLetters() {
    const c = document.createElement('canvas'), N = c.width = c.height = 2048, x = c.getContext('2d'), k = N / (BOARD.hx + RIM) / 2, out = BOARD.hx + 0.285;
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff'; x.font = `600 ${0.215 * k}px Bahnschrift, "Trebuchet MS", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    for (const turn of [0, Math.PI]) for (let i = 0; i < 8; i++) { // each player can read the ones nearest them
      const put = (t, a, b) => { x.save(); x.translate(N / 2, N / 2); x.rotate(turn); x.translate(a * k, b * k); const m = x.measureText(t); x.fillText(t, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); x.restore(); }, light = lettered > 0 === !turn;
      put('abcdefgh'[light ? i : 7 - i], (i - 3.5) * SQUARE, out); put(String(light ? i + 1 : 8 - i), -out, (3.5 - i) * SQUARE);
    }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lettersTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.activeTexture(gl.TEXTURE0);
  }
  function setLetters(near) { if (near === lettered) return; lettered = near; if (near) drawLetters(); redraw(); }
  // Tiling noise in four grain sizes, one per channel.
  function makeNoise() {
    const S = 512, out = new Uint8Array(S * S * 4);
    const layer = (cells, seed) => {
      const g = new Float32Array(cells * cells);
      let r = seed; for (let i = 0; i < g.length; i++) { r = (r * 1664525 + 1013904223) >>> 0; g[i] = r / 4294967296; }
      return (x, y) => {
        const u = x * cells / S, w = y * cells / S, i = Math.floor(u), j = Math.floor(w);
        let a = u - i, b = w - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const i1 = (i + 1) % cells, j1 = (j + 1) % cells;
        return (g[j * cells + i] * (1 - a) + g[j * cells + i1] * a) * (1 - b) + (g[j1 * cells + i] * (1 - a) + g[j1 * cells + i1] * a) * b;
      };
    };
    const sets = [[[4, .55], [8, .28], [16, .17]], [[16, .5], [32, .3], [64, .2]], [[64, .5], [128, .5]], [[256, .6], [512, .4]]]
      .map((o, c) => o.map(([n, w], k) => [layer(n, 7 + c * 31 + k * 101), w]));
    for (let y = 0, p = 0; y < S; y++) for (let x = 0; x < S; x++) for (const s of sets) {
      let t = 0; for (const [f, w] of s) t += f(x, y) * w;
      out[p++] = t * 255;
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }

  // One tile of blades: a shared strip, and each blade's own place and shape.
  function makeGrass() {
    const vao = gl.createVertexArray(), own = new Float32Array(BLADES * 8), R = Math.random;
    for (let i = 0; i < BLADES; i++) {
      const tall = R() < 0.12;
      own.set([(R() - 0.5) * GRASS_TILE, (R() - 0.5) * GRASS_TILE, R() * Math.PI * 2, (tall ? 0.62 : 0.34) + R() * 0.30,
        0.35 + R() * 1.05, 0.020 + R() * 0.018, R(), R() < 0.06 ? 0.55 + R() * 0.45 : R() * 0.12], i * 8);
    }
    gl.bindVertexArray(vao);
    const attr = (data, list) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (const [at, size, stride, off, each] of list) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(at, each); }
    };
    attr(new Float32Array([-1, 0, 1, 0, -1, 0.4, 1, 0.4, -1, 0.75, 1, 0.75, 0, 1]), [[0, 2, 8, 0, 0]]);
    attr(own, [[1, 4, 32, 0, 1], [2, 4, 32, 16, 1]]);
    gl.bindVertexArray(null);
    return vao;
  }
  // The tiles that can be seen: [x, z, cos, sin] for each.
  function grassTiles(vp) {
    const out = [], T = GRASS_TILE;
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const b = [9, 9, -9, -9]; let front = false;
      for (const [a, c] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const x = (i + a / 2) * T, z = (j + c / 2) * T, w = vp[3] * x + vp[7] * TABLE_Y + vp[11] * z + vp[15];
        if (w <= 0) continue;
        front = true;
        const p = transform(vp, [x, TABLE_Y, z]);
        b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]);
      }
      if (!front || b[0] > 1.05 || b[1] > 1.05 || b[2] < -1.05 || b[3] < -1.1) continue;
      const turn = Math.abs(i * 7 + j * 13) % 4;
      out.push([i * T, j * T, [1, 0, -1, 0][turn], [0, 1, 0, -1][turn]]);
    }
    return out;
  }

  // ---- things beyond the trays, seen when the camera pulls back for an escaped die ----
  const spot = (x, z, turn, y = TABLE_Y) => modelOf({ p: [x, y, z], q: Q.axis(0, 1, 0, turn) });
  const CRADLE_AT = [-3.1, -8.9, 0.22], GLASSES_AT = [3.2, -8.0, -0.30];
  const TOY_POINTS = [[-5.2, TABLE_Y, -8.6], [-3.1, 2.5, -9.6], [5.5, TABLE_Y, -8.4]], TOY_FRONT = [[-4.6, TABLE_Y, -6.2], [2.4, TABLE_Y, -6.3]]; // shadows included
  let toysBack = 0; // moved this much further away, so they stay out of the usual view
  let toysAside = 8; const TOY_SIDE = -2.5; // a grid that stands up would hide them, so they go on each side of it, this far away
  const toyAt = (x, z) => stage === 'four' ? [Math.sign(x) * toysAside, TOY_SIDE] : [x, z - toysBack];
  const DAISIES = [[-7.6, -5.4], [-6.9, -7.1], [-4.2, -7.4], [-2.6, -6.9], [-0.6, -8.1], [7.7, -5.2], [8.3, -2.4], [-8.2, 1.6], [7.5, 5.4], [-5.6, 5.6], [5.2, 5.7], [0.4, -9.6], [-9.6, -3.2], [10.2, 1.4]];
  const BY_TRAYS = [[-4.75, 3.1], [-4.35, 4.75], [4.65, 4.0], [-3.3, -5.0], [1.9, -5.15]]; // more for the dice game, whose trays nearly fill the view
  function makeToys() {
    const made = s => mesh(s.v, 9, s.idx), g = Props.glasses();
    return { frame: made(Props.cradleFrame()), ball: made(Props.cradleBall()), glasses: made(g.frame), lens: made(g.lens), daisies: made(Props.daisies(DAISIES, TABLE_Y)), byTrays: made(Props.daisies(BY_TRAYS, TABLE_Y)) };
  }
  const glassesAt = y => spot(...toyAt(GLASSES_AT[0], GLASSES_AT[1]), GLASSES_AT[2], y);
  let swing = 0; // how far the end ball is out: right is positive, left negative
  function toyList(table) { // [mesh, where] for everything solid
    if (table === 'grass') return [[toys.glasses, glassesAt(0.12)], [toys.daisies, IDENTITY], ...(stage === 'fivedive' ? [[toys.byTrays, IDENTITY]] : [])];
    const at = spot(...toyAt(CRADLE_AT[0], CRADLE_AT[1]), CRADLE_AT[2]), w = Props.CRADLE, list = [[toys.frame, at], [toys.glasses, glassesAt()]];
    for (let i = 0; i < 5; i++) {
      const a = i === 4 ? Math.max(0, swing) : i === 0 ? Math.min(0, swing) : 0;
      list.push([toys.ball, mul(at, modelOf({ p: [(i - 2) * w.ball * 2, w.pivot, 0], q: Q.axis(0, 0, 1, a) }))]);
    }
    return list;
  }
  // One end ball knocks the other out, each swing a little smaller.
  let swinging = null, clack = () => {};
  function startCradle() {
    if (swinging || look.table === 'grass' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let side = 1;
    swinging = { ms: 45000, done() { swinging = null; swing = 0; }, fn(t) {
      const s = t * 45, size = 0.62 * Math.exp(-s / 13) * (1 - t), x = Math.cos(s * 3.9);
      swing = x * size;
      if (Math.sign(x) !== side) { side = Math.sign(x); clack(size / 0.62); }
    } };
    anims.add(swinging); redraw();
  }
  function stopCradle() { if (swinging) { anims.delete(swinging); swinging.done(); redraw(); } }

  function build() {
    gl.getExtension('KHR_parallel_shader_compile');
    [dieProg, sceneProg, grassProg, depthProg] = programs([[DIE_VS, DIE_FS], [SCENE_VS, SCENE_FS], [GRASS_VS, GRASS_FS], [DEPTH_VS, DEPTH_FS]]);
    dieMesh = roundedCube(); stageMesh = { fivedive: scenery([TRAY, KEEP]), draughts: scenery([BOARD]) }; stageMesh.reversi = stageMesh.chess = stageMesh.draughts; stageMesh.four = stageMesh.peg = stageMesh.dominoes = scenery([], 220); kits = {}; rack = boneKit = null; lettersTex = gl.createTexture(); if (lettered) drawLetters(); pieceMesh = counterShape(); discMesh = discShape(); noiseTex = makeNoise(); grassTile = makeGrass(); toys = makeToys();
    shadowTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    shadowFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    setLight();
  }

  const setLight = () => { const [x, y, z] = lightOf(look).from; sun = V.norm(stage === 'four' ? [x * 0.9, y, -z * 1.5] : stage === 'dominoes' ? [x * 0.8, y, -z * 2.0] : [x, y, z]); lightVP = mul(ortho(REACH + toysBack + (stage === 'four' && out ? toysAside - 5 : 0), 1, 60), lookAt(sun.map(x => x * 25), [0, 0, 0], [0, 0, -1])); };

  function init(c) {
    canvas = c;
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    build();
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { build(); redraw(); });
    return true;
  }

  // Finds how far back the camera must be for the given points to fit in the region.
  const FOV = 0.5, PITCH = { fivedive: 1.08, draughts: 1.08, reversi: 1.08, chess: 0.94, peg: 0.96, four: 0.50, dominoes: 0.92 }, SEATED = { fivedive: 0.72, draughts: 0.68, reversi: 0.68, chess: 0.64, peg: 0.66, four: 0.37, dominoes: 0.58 }; // chess is seen from a little lower, to show the shapes of the pieces, and a grid that stands up from lower still
  let seated = false; function setView(v) { seated = v === 'low'; } // how you'd see it sitting at the table. Call frame() afterwards
  const aimAt = () => stage === 'four' ? [0, 3, 0] : [0, 0, 0.55], eyeAt = d => { const a = (seated ? SEATED : PITCH)[stage], at = aimAt(); return [at[0], at[1] + Math.sin(a) * d, at[2] + Math.cos(a) * d]; };
  const projection = () => perspective(FOV, region.w / region.h, 1, 200);
  function fit(points) {
    const proj = projection();
    const at = d => {
      const m = mul(proj, lookAt(eyeAt(d), aimAt(), [0, 1, 0])), ps = points.map(c => transform(m, c));
      return { x: Math.max(...ps.map(p => Math.abs(p[0]))), top: Math.max(...ps.map(p => p[1])), bot: Math.min(...ps.map(p => p[1])) };
    };
    let lo = 6, hi = 120;
    for (let i = 0; i < 30; i++) { const d = (lo + hi) / 2, b = at(d); if (b.x < 0.97 && b.top - b.bot < 1.96) hi = d; else lo = d; }
    const b = at(hi);
    return { d: hi, mid: (b.top + b.bot) / 2 };
  }
  function trayCorners() {
    const out = [];
    if (stage === 'four') { // the grid, a disc held over it, and the discs beside it
      for (const s of [-1, 1]) out.push([s * (FOUR.hx + FOUR.post), FOUR.top + 1.25, 0], [s * (FOUR.hx + FOUR.post), TABLE_Y, FOUR.foot + 0.35], [s * 6.5, TABLE_Y, 1.3]);
      return out;
    }
    if (stage === 'peg') { // the board, and the pegs that have come off it lying on each side
      const { hx, hz } = Pegboard.plan(pegs.name);
      for (const s of [-1, 1]) out.push([s * hx, PEG.tall + 0.35, PEG.z - hz], [s * hx, TABLE_Y, PEG.z + hz + 0.1], [s * (hx + PegToss.YARD), TABLE_Y, PEG.z - PegToss.DEEP], [s * (hx + PegToss.YARD), TABLE_Y, PEG.z + PegToss.DEEP - 0.4]);
      return out;
    }
    if (stage === 'dominoes') { // everyone's dominoes standing round the edge
      for (const s of [-1, 1]) out.push([s * bones.wide, TABLE_Y + BONE.l, -4.7], [s * bones.wide, TABLE_Y, 4.95]);
      return out;
    }
    if (stage !== 'fivedive') { // the board, and the table on each side of it for captured pieces or spare discs
      const x = BOARD.hx + RIM, z = BOARD.hz + RIM;
      for (const s of [-1, 1]) out.push([s * x, stage === 'chess' ? 1.35 : 0.6, BOARD.z - z], [s * x, TABLE_Y, BOARD.z + z + 0.15], [s * (x + YARD - 0.25), TABLE_Y, BOARD.z - z * 0.8], [s * (x + YARD - 0.25), TABLE_Y, BOARD.z + z * 0.8]);
      return out;
    }
    for (const x of [-1, 1]) for (const [z, y] of [[TRAY.z - TRAY.hz - RIM, 0.6], [KEEP.z + KEEP.hz + RIM + 0.25, TABLE_Y], [TRAY.z + TRAY.hz + RIM, 0.6]]) out.push([x * (TRAY.hx + RIM), y, z]);
    return out;
  }
  const around = p => [-0.8, 0.8].flatMap(x => [-0.8, 0.8].map(z => [p[0] + x, p[1] + (z < 0 ? 0.5 : -0.5), p[2] + z]));
  function wanted() {
    if (!extra.length && !peeking) return base;
    const need = [...trayCorners(), ...extra.flatMap(around)], all = fit([...need, ...(stage === 'four' ? [-1, 1].flatMap(s => [[s * (toysAside + 2), TABLE_Y, TOY_SIDE + 1], [s * toysAside, 2.6, TOY_SIDE]]) : TOY_POINTS.map(([x, y, z]) => [x, y, z - toysBack]))]);
    return peeking || region.h / (2 * Math.tan(FOV / 2) * all.d) > 32 ? all : fit(need); // in a small window, big enough dice matter more than the toys
  }
  function aim(c) {
    cam = c; eye = eyeAt(c.d); view = lookAt(eye, aimAt(), [0, 1, 0]);
    // Place the region's picture into the full-window picture, centred top to bottom.
    const { w, h } = size, r = region, sx = r.w / w, sy = r.h / h, cx = (r.x + r.w / 2) / w * 2 - 1, cy = 1 - (r.y + r.h / 2) / h * 2 - c.mid * sy;
    viewProj = mul(new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, 1, 0, cx, cy, 0, 1]), mul(projection(), view));
    dirty = true;
  }
  // Frames both trays inside the part of the window that is not covered by the score sheet.
  function frame(w, h, r) {
    region = r; size = { w, h, dpr: devicePixelRatio || 1 };
    canvas.width = Math.round(w * size.dpr); canvas.height = Math.round(h * size.dpr);
    base = fit(trayCorners());
    aim(base);
    toysAside = 8; if (stage === 'four') while (toysAside < 30 && Math.abs(transform(viewProj, [toysAside - 2.4, TABLE_Y, TOY_SIDE])[0]) < 1.02) toysAside += 0.5;
    const near = () => stage !== 'four' && TOY_FRONT.some(([x, y, z]) => transform(viewProj, [x, y, z - toysBack])[1] < 1.01); for (toysBack = 0; toysBack < 10 && near();) toysBack += 0.5; inSight = near();
    setLight(); aim(wanted()); redraw();
  }
  // Pulls the camera back just far enough to show dice lying at these points too.
  let pan = 0, out = false, peeking = false, inSight = false; // inSight: whether what's at the back of the table would show in the usual view
  function include(points, moved) { extra = points; return move(moved); }
  function peek(moved) { peeking = !peeking; return move(moved); } // pulls back with no die out there
  function move(moved) {
    const was = out; out = peeking || extra.length > 0;
    if (out !== was && stage === 'four') setLight();
    if (out && !was) startCradle();
    if (!cam) return Promise.resolve();
    const from = cam, to = wanted(), id = ++pan;
    if (Math.abs(from.d - to.d) < 0.01 && Math.abs(from.mid - to.mid) < 0.001) { if (!out) stopCradle(); return Promise.resolve(); }
    return animate(650, t => {
      if (id !== pan) return;
      const e = t * t * (3 - 2 * t); aim({ d: from.d + (to.d - from.d) * e, mid: from.mid + (to.mid - from.mid) * e }); moved();
    }).then(() => { if (id === pan && !out) stopCradle(); });
  }

  function toScreen(p) { const s = transform(viewProj, p); return [(s[0] + 1) / 2 * size.w, (1 - s[1]) / 2 * size.h]; }

  // The other way round: the point at height `y` that's drawn at this place on the screen, as [x, z].
  function fromScreen(sx, sy, y) {
    const m = viewProj, X = sx / size.w * 2 - 1, Y = 1 - sy / size.h * 2, row = (r, v) => [m[r] - v * m[3], m[8 + r] - v * m[11], -(m[4 + r] * y + m[12 + r] - v * (m[7] * y + m[15]))];
    const [a, b, e] = row(0, X), [c, d, f] = row(1, Y), det = a * d - b * c; return [(e * d - b * f) / det, (a * f - e * c) / det];
  }

  // The same, for a point on an upright sheet of glass at depth `z`, as [x, y].
  function fromScreenUp(sx, sy, z) {
    const m = viewProj, X = sx / size.w * 2 - 1, Y = 1 - sy / size.h * 2, row = (r, v) => [m[r] - v * m[3], m[4 + r] - v * m[7], -(m[8 + r] * z + m[12 + r] - v * (m[11] * z + m[15]))];
    const [a, b, e] = row(0, X), [c, d, f] = row(1, Y), det = a * d - b * c; return [(e * d - b * f) / det, (a * f - e * c) / det];
  }

  function draw() {
    const shown = stage === 'fivedive' ? dice.filter(d => d.show) : [], usual = (stage === 'four' || inSight) && cam.d < base.d + 0.02, list = toyList(look.table).filter(([mesh]) => !usual || mesh === toys.daisies); // beside a grid that stands up, the others' shadows would reach into the usual view, and from low down there's no pushing them far enough back
    drawShadows(shown, list);
    drawView(viewProj, eye, look, [0, 0, canvas.width, canvas.height], shown, list);
  }
  // The standing grid: made the first time it's wanted. `slide` is how far the bar at the bottom has been pulled out.
  let slide = 0; const part = (name, side, seed, x = 0) => ({ p: [x, 0, 0], q: [0, 0, 0, 1], rack: rack[name], side, seed, over: true });
  function rackParts() { rack ??= Object.fromEntries(Object.entries(Rack).map(([k, make]) => { const m = make(); return [k, mesh(m.v, 9, m.idx)]; })); return [part('grid', 'grid', 3), part('stand', 'stand', 5), part('bar', 'stand', 5, slide)]; }
  // The pegboard that's out, the hole with a ring painted round it, and the holes that are pointed out. Each board is made the first time it's wanted.
  let pegs = { name: 'classic', ring: -1, marks: [] }, pegKit = null; const RING = [0.60, 0.50, 0.34], DARK_RING = [0.030, 0.022, 0.018], MARK = [1.0, 0.55, 0.10];
  function pegParts() {
    const solid = m => mesh(m.v, 9, m.idx), { name, ring, marks } = pegs, { holes } = Pegboard.plan(name); pegKit ??= { peg: solid(Pegboard.peg()), ring: solid(Pegboard.ring()), boards: {} };
    const round = (i, ink, glow) => ({ p: [holes[i][0], 0, holes[i][1]], q: [0, 0, 0, 1], rack: pegKit.ring, ink, glow, seed: 1, over: true });
    return [{ p: [0, 0, 0], q: [0, 0, 0, 1], rack: pegKit.boards[name] ??= solid(Pegboard.board(name)), side: 'pegboard', seed: 4, over: true }, ...(ring >= 0 && !marks.includes(ring) ? [round(ring, pale(look.pegboard) ? DARK_RING : RING, 0)] : []), ...marks.map(i => round(i, MARK, 1))];
  }
  const pale = k => parseInt(LOOKS.pegboard[k].hex.slice(1), 16) && [1, 3, 5].reduce((a, i) => a + parseInt(LOOKS.pegboard[k].hex.slice(i, i + 2), 16), 0) > 330;
  // Dominoes. `wide` is how far the camera has to see to each side, and `slots` the places to point out, as { x, z, turn, glow }. Each domino's shape is made the first time it's wanted.
  let bones = { wide: 7.4, slots: [] }, boneKit = null;
  const solidOf = m => mesh(m.v, 9, m.idx), tileOf = t => (boneKit ??= { tiles: [] }).tiles[t] ??= solidOf(Bones.tile(DominoRules.TILES[t]));
  function slotParts() { boneKit ??= { tiles: [] }; boneKit.slot ??= solidOf(Bones.slot()); return bones.slots.map(s => ({ p: [s.x, TABLE_Y + (look.table === 'grass' ? 0.16 : 0.012), s.z], q: Q.axis(0, 1, 0, s.turn), rack: boneKit.slot, ink: MARK, glow: s.glow ?? 1, seed: 1, over: true })); }
  function setBones(to) { bones = { ...bones, ...to }; redraw(); }
  const boneSpots = d => { const up = Q.rot(d.q, [0, 1, 0])[1], way = Q.rot(d.q, [0, 0, 1]); return Math.abs(up) > 0.7 ? [-1, 1].map(s => [d.p[0] + way[0] * s * BONE.l / 4, d.p[1], d.p[2] + way[2] * s * BONE.l / 4, 0.28]) : [[d.p[0], d.p[1] - BONE.l / 2 + 0.16, d.p[2], 0.22]]; }; // what it shades: a round patch for each half, or one if it's standing up
  function setPegs(to) { pegs = { ...pegs, ...to }; redraw(); }
  function setSlide(x) { slide = x; redraw(); }
  const men = () => stage === 'fivedive' ? [] : stage === 'four' ? [...rackParts(), ...pieces] : stage === 'peg' ? [...pegParts(), ...pieces] : stage === 'dominoes' ? [...slotParts(), ...pieces] : pieces, shapeOf = d => d.rack ? d.rack : d.tile >= 0 ? tileOf(d.tile) : stage === 'peg' ? pegKit.peg : stage === 'four' ? rack.chip : d.kind ? kitOf(look.set)[d.kind] : d.side ? pieceMesh : discMesh, footOf = d => stage === 'peg' ? 0.19 : stage === 'four' ? FOUR.r : d.kind ? Chessmen.SIZE[look.set][d.kind][0] : PIECE.r;
  function drawShadows(shown, list) {
    gl.enable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
    gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    gl.useProgram(depthProg.p);
    gl.uniformMatrix4fv(depthProg.u.uVP, false, lightVP);
    gl.disable(gl.CULL_FACE);
    for (const [m, at] of [[stageMesh[stage], IDENTITY], ...list, ...shown.map(d => [dieMesh, modelOf(d)]), ...men().map(d => [shapeOf(d), modelOf(d)])]) {
      gl.uniformMatrix4fv(depthProg.u.uModel, false, at);
      gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function drawView(vp, from, style, port, shown, list) {
    const lawn = style.table === 'grass', game = GAMES[stage];
    gl.viewport(...port);
    gl.clearColor(0.05, 0.03, 0.02, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noiseTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    const light = lightOf(style), spots = new Float32Array(20), trays = (stage === 'fivedive' ? [TRAY, KEEP] : stage === 'four' ? FEET : stage === 'dominoes' ? NOWHERE : stage === 'peg' ? Pegboard.plan(pegs.name).trays : [BOARD, BOARD]).flatMap(t => [t.x, t.z, t.hx, t.hz]), all = men(), near = all.filter(d => !d.over).slice(0, MOST), low = stage === 'four' || stage === 'dominoes' ? near : stage === 'peg' ? [...Pegboard.plan(pegs.name).loose.map(([x, z]) => ({ p: [x, TABLE_Y, z] })), ...near.filter(d => d.off)].slice(0, MOST) : near.filter(d => Math.abs(d.p[0]) > BOARD.hx + RIM); // `near`: those that shade what's under them
    const places = list => { const a = new Float32Array(MOST * 4); if (stage === 'dominoes') { const b = list.flatMap(boneSpots).slice(0, MOST); a.set(b.flat()); places.n = b.length; return a; } places.n = list.length; list.forEach((d, i) => a.set([d.p[0], d.p[1] + (d.kind ? 0.15 : 0), d.p[2], footOf(d)], i * 4)); return a; };
    shown.forEach((d, i) => spots.set([...d.p, 1], i * 4));
    for (const { p, u } of lawn ? [sceneProg, dieProg, grassProg] : [sceneProg, dieProg]) {
      gl.useProgram(p);
      gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uLightVP, false, lightVP);
      gl.uniform3fv(u.uEye, from); gl.uniform3fv(u.uLight, sun);
      gl.uniform3fv(u.uKey, light.key); gl.uniform3fv(u.uAmb, light.amb); gl.uniform3fv(u.uLamp, light.lamp); gl.uniform1f(u.uEve, light.eve);
      gl.uniform1i(u.uNoise, 0); gl.uniform1i(u.uShadow, 1);
      if (u.uFelt) gl.uniform3fv(u.uFelt, LOOKS.felt[style.felt].rgb);
      if (u.uDice) gl.uniform4fv(u.uDice, spots);
      if (u.uTray) gl.uniform4fv(u.uTray, trays);
      if (u.uWear) gl.uniform1f(u.uWear, wear ? 1 : 0);
      if (u.uMark) { const k = knocks[stage] || knocks.draughts; gl.uniform4fv(u.uMark, k.at); gl.uniform4fv(u.uMarkAs, k.as); }
      if (u.uPiece) { const here = p === grassProg.p ? low : near; gl.uniform4fv(u.uPiece, places(here)); gl.uniform1i(u.uPieces, places.n); } // only those off the board press on the grass
    }
    gl.useProgram(sceneProg.p);
    gl.uniform1i(sceneProg.u.uTable, LOOKS.table[style.table].id); gl.uniform1i(sceneProg.u.uRim, LOOKS.tray[game ? style[game[2]] : style.tray].id);
    gl.uniform1i(sceneProg.u.uLetters, 2); gl.uniform1f(sceneProg.u.uLettered, stage === 'chess' && lettered ? 1 : 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lettersTex); gl.activeTexture(gl.TEXTURE0);
    const scuffs = SCUFFS[stage] || []; gl.uniform1i(sceneProg.u.uScuffs, scuffs.length); if (scuffs.length) { gl.uniform4fv(sceneProg.u.uScuff, scuffs.flatMap(k => k.slice(0, 4))); gl.uniform1fv(sceneProg.u.uScuffTurn, scuffs.map(k => k[4])); }
    const s = sceneProg.u, board = game ? LOOKS[game[1]][style[game[1]]] : LOOKS.board[style.board];
    gl.uniform1i(s.uStage, game ? game[0] : 0); gl.uniform1i(s.uSelf, -1);
    gl.uniform2i(s.uSquares, ...board.ids); gl.uniform3fv(s.uInk, (board.ink || [[0, 0, 0], [0, 0, 0]]).flat());
    gl.uniform1i(s.uHints, hints.length); if (hints.length) gl.uniform2fv(s.uHint, hints.slice(0, HINTS).flat());
    gl.disable(gl.CULL_FACE);
    const put = ([m, at]) => { gl.uniformMatrix4fv(sceneProg.u.uModel, false, at); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
    put([stageMesh[stage], IDENTITY]); list.forEach(put);
    if (all.length) {
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      all.forEach(d => {
        const k = d.ink ? { id: 20, rgb: d.ink } : d.side ? LOOKS[d.side][style[d.side]] : LOOKS.darkside[style.darkside], under = d.tile >= 0 ? LOOKS.spots[style.spots] : d.side || d.ink ? k : LOOKS.lightside[style.lightside]; // only Reversi's discs are different underneath, and dominoes have spots
        gl.uniform1i(s.uBack, under.id); gl.uniform3fv(s.uBackTint, under.rgb || [0, 0, 0]); gl.uniform1f(s.uBackClear, under.clear || 0);
        gl.uniform1i(s.uSelf, stage === 'dominoes' ? -1 : near.indexOf(d)); gl.uniform1i(s.uMade, k.id); gl.uniform3fv(s.uTint, k.rgb || [0, 0, 0]); gl.uniform1f(s.uClear, k.clear || 0); gl.uniform1f(s.uGlow, d.glow || 0); gl.uniform1f(s.uSeed, d.seed); gl.uniform1f(s.uGilt, d.side === 'dark' || style[d.side] === 'red' ? 1 : 0);
        put([shapeOf(d), modelOf(d)]);
      });
      gl.uniform1i(s.uSelf, -1); gl.disable(gl.CULL_FACE);
    }
    if (lawn) {
      gl.useProgram(grassProg.p); gl.bindVertexArray(grassTile);
      for (const t of grassTiles(vp)) { gl.uniform4fv(grassProg.u.uTile, t); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, BLADES); }
    }
    gl.enable(gl.CULL_FACE);
    gl.useProgram(dieProg.p);
    gl.bindVertexArray(dieMesh.vao);
    shown.forEach((d, i) => {
      const c = d.tint || colour;
      gl.uniform3fv(dieProg.u.uBase, c.base); gl.uniform3fv(dieProg.u.uPip, c.pip); gl.uniform1f(dieProg.u.uClear, c.clear);
      gl.uniformMatrix4fv(dieProg.u.uModel, false, modelOf(d)); gl.uniform1f(dieProg.u.uGlow, d.glow); gl.uniform1f(dieProg.u.uSeed, dice.indexOf(d) + 1);
      gl.uniform1f(dieProg.u.uDrop, Physics.escaped(d.p) && d.p[2] < 5 && Math.hypot(d.p[0], d.p[2]) > 4.5 ? -TABLE_Y : 0);
      gl.drawElements(gl.TRIANGLES, dieMesh.n, gl.UNSIGNED_INT, 0);
    });
    if (list.length) { // the glass goes last, over everything behind it
      gl.useProgram(sceneProg.p); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      put([toys.lens, glassesAt(lawn ? 0.12 : TABLE_Y)]);
      gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }
  // A picture can't be bigger than the window it's copied from.
  function sizePicture(c, w, h) { const k = Math.min(1, canvas.width / w, canvas.height / h); c.width = Math.floor(w * k); c.height = Math.floor(h * k); }
  // Draws a separate little picture and copies it into `c`. Call draw() afterwards.
  function picture(c, vp, from, style, shown) {
    drawView(vp, from, style, [0, 0, c.width, c.height], shown, []);
    c.getContext('2d').drawImage(canvas, 0, canvas.height - c.height, c.width, c.height, 0, 0, c.width, c.height);
  }
  // Draws with another game, or other pieces, on the table for a moment.
  function staged(name, list, fn) { const was = [stage, pieces, hints]; [stage, pieces, hints] = [name, list, []]; setLight(); fn(); [stage, pieces, hints] = was; setLight(); }
  const counterAt = (c, r, side, seed, y = PIECE.h, dx = 0, dz = 0) => ({ p: [BOARD.x + (c - 3.5) * SQUARE + dx, y, BOARD.z + (r - 3.5) * SQUARE + dz], q: Q.axis(0, 1, 0, seed * 2.3), side, seed });
  const discAt = (c, r, up, seed, dx = 0, dz = 0) => ({ p: [BOARD.x + (c - 3.5) * SQUARE + dx, DISC.h, BOARD.z + (r - 3.5) * SQUARE + dz], q: Q.mul(Q.axis(0, 1, 0, seed * 2.3), Q.axis(1, 0, 0, up > 0 ? 0 : Math.PI)), seed });
  const manAt = (c, r, side, kind, dx = 0, dz = 0, turn = 0) => ({ p: [BOARD.x + (c - 3.5) * SQUARE + dx, 0, BOARD.z + (r - 3.5) * SQUARE + dz], q: Q.axis(0, 1, 0, turn + (side === 'darkmen' ? Math.PI : 0)), side, kind, seed: (c * 5 + r * 3) % 17 + 1 });
  const STANDING = Q.axis(1, 0, 0, Math.PI / 2), chipAt = (c, r, side) => ({ p: [FOUR.x(c), FOUR.y(r), 0], q: Q.mul(Q.axis(0, 0, 1, (c * 5 + r * 3) * 1.3), STANDING), side, seed: (c * 5 + r * 3) % 17 + 1, over: true });
  const pegAt = (p, i, lift = 0) => ({ p: [p[0], PEG.top + lift, p[1]], q: Q.axis(0, 1, 0, i * 2.3), side: 'pegs', kind: 1, seed: i % 23 + 1 }), pegsAt = list => list.map(i => pegAt(Pegboard.plan('classic').holes[i], i));
  const boneAt = (t, x, z, dx, dz, seed = t + 1, dy = 0) => ({ p: [x, TABLE_Y + BONE.h / 2 + dy, z], q: Q.axis(0, 1, 0, Math.atan2(dx, dz)), side: 'bones', tile: t, seed }), boneUp = (t, x, z, turn) => ({ p: [x, TABLE_Y + BONE.l / 2, z], q: Q.mul(Q.axis(0, 1, 0, turn), Q.axis(1, 0, 0, Math.PI / 2)), side: 'bones', tile: t, seed: t + 1 });
  // A line of dominoes as it would be laid, for a picture. `list` is the same as in domino-rules.js.
  const boneLine = (list, x, z) => Bones.line(list).map((b, i) => boneAt(list[i].t, x + b.x * BONE.w, z + b.z * BONE.w, b.dx + Math.sin(i * 7) * 0.02, b.dz + Math.cos(i * 5) * 0.02));
  // Small pictures of one corner, one per style, for the Table style window.
  function previews(styles, w, h) {
    if (stage !== 'fivedive' && !previews.inside) {
      let out; const had = pegs, hadBones = bones; bones = { ...bones, slots: [] }; pegs = { name: 'classic', ring: -1, marks: [] }; previews.inside = true; staged(stage, stage === 'dominoes' ? [boneAt(26, -0.42, -0.35, 1, 0.06), boneAt(18, 0.60, 0.30, 0.02, 1), boneAt(13, 1.55, 0.10, 1, -0.05)] : stage === 'peg' ? pegsAt([7, 8, 13, 14, 15, 20, 21, 22, 27, 30]) : stage === 'four' ? ['1211', '21', '1'].flatMap((row, r) => [...row].map((v, c) => chipAt(c, r, v === '1' ? 'ones' : 'twos'))) : stage === 'chess' ? [manAt(1, 0, 'darkmen', 2, 0.02), manAt(0, 1, 'lightmen', 1)] : stage === 'reversi' ? [discAt(1, 0, 1, 3, 0.03), discAt(0, 1, -1, 5, 0, 0.04)] : [counterAt(1, 0, 'dark', 3, PIECE.h, 0.03), counterAt(0, 1, 'light', 5, PIECE.h, 0, 0.04)], () => { out = previews(styles, w, h); }); previews.inside = false; pegs = had; bones = hadBones;
      if (viewProj) draw(); return out;
    }
    const dice_ = stage === 'fivedive', men_ = stage === 'chess', four_ = stage === 'four', peg_ = stage === 'peg', bone_ = stage === 'dominoes', eye2 = bone_ ? [0.1, 3.9, 3.0] : peg_ ? [-4.6, 3.6, 4.7] : four_ ? [-4.4, 3.9, 6.0] : dice_ ? [-3.5, 5.0, 0.7] : men_ ? [-2.6, 3.6, 1.4] : [-2.9, 4.3, 0.2], vp = mul(perspective(bone_ ? 0.40 : peg_ ? 0.44 : four_ ? 0.46 : dice_ ? 0.52 : men_ ? 0.46 : 0.40, w / h, 1, 60), lookAt(eye2, bone_ ? [0.55, -0.2, 0.08] : peg_ ? [-1.95, 0.1, 0.75] : four_ ? [-2.95, 1.55, 0] : dice_ ? [-4.85, 0.1, -3.35] : men_ ? [-3.62, 0.22, -3.0] : [-3.62, 0, -3.20], [0, 1, 0])), usual = look;
    drawShadows([], []);
    const out = styles.map(st => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      if (st.set !== look.set) { look = st; drawShadows([], []); }
      picture(c, vp, eye2, st, []);
      return c;
    });
    look = usual;
    if (viewProj) draw();
    return out;
  }
  // Five sixes in the tray, for the front of the game's box.
  function portrait(c, tints) {
    sizePicture(c, 720, 560);
    const from = [0.5, 5.6, 5.2], vp = mul(perspective(0.66, c.width / c.height, 1, 60), lookAt(from, [0.05, 0.1, -1.85], [0, 1, 0]));
    const at = [[-2.3, -0.9, 0.5], [-0.95, -2.0, -0.35], [0.1, -0.2, 0.2], [1.35, -1.6, 0.75], [2.4, -0.1, -0.5]];
    const set = tints.map((t, i) => ({ p: [at[i][0], 0.5, at[i][1]], tint: tint(...t), glow: 0, q: Q.mul(Q.axis(0, 1, 0, at[i][2]), Q.axis(1, 0, 0, Math.PI)) }));
    staged('fivedive', [], () => { drawShadows(set, []); picture(c, vp, from, look, set); });
    if (viewProj) draw();
  }
  // A few pieces partway through a game of draughts, for the front of that box.
  function boardPortrait(c) {
    sizePicture(c, 720, 560);
    const from = [0.6, 4.6, 6.1], vp = mul(perspective(0.60, c.width / c.height, 1, 60), lookAt(from, [0.1, 0, 0.0], [0, 1, 0]));
    const set = [[2, 5, 'light'], [4, 5, 'light'], [6, 5, 'light'], [3, 4, 'dark'], [1, 4, 'light'], [5, 4, 'dark'], [2, 3, 'dark'], [6, 3, 'light'], [4, 3, 'dark'], [3, 2, 'dark'], [7, 2, 'dark'], [1, 2, 'dark']]
      .map(([x, z, side], i) => counterAt(x, z, side, i + 1, PIECE.h, Math.sin(i * 5.1) * 0.06, Math.cos(i * 3.7) * 0.06));
    set.push({ ...counterAt(5, 4, 'dark', 20, PIECE.h * 3, Math.sin(25.5) * 0.06 + 0.03, Math.cos(18.5) * 0.06), q: Q.mul(Q.axis(0, 1, 0, 0.2), Q.axis(1, 0, 0, Math.PI)) });
    staged('draughts', set, () => { drawShadows([], []); picture(c, vp, from, look, []); });
    if (viewProj) draw();
  }
  // A game of Reversi, with a disc on its way over, for the front of that box.
  function discPortrait(c) {
    sizePicture(c, 720, 560);
    const from = [-0.9, 4.5, 5.9], vp = mul(perspective(0.60, c.width / c.height, 1, 60), lookAt(from, [0.0, 0.1, 0.1], [0, 1, 0]));
    const rows = ['        ', '  o x   ', '  xoxo  ', ' xxxoxo ', '  oxxo  ', ' oooxxx ', '  o x   ', '        '], set = [];
    rows.forEach((row, r) => [...row].forEach((v, i) => { const n = r * 8 + i; if (v !== ' ') set.push(discAt(i, r, v === 'x' ? 1 : -1, n, Math.sin(n * 5.1) * 0.05, Math.cos(n * 3.7) * 0.05)); }));
    const over = set.find(d => d.seed === 43); over.p = [over.p[0], 0.80, over.p[2]]; over.q = Q.mul(Q.axis(0.42, 0, 0.907, 0.95), Q.axis(1, 0, 0, Math.PI));
    staged('reversi', set, () => { drawShadows([], []); picture(c, vp, from, look, []); });
    if (viewProj) draw();
  }
  // A game of chess, close up, for the front of that box.
  function chessPortrait(c) {
    sizePicture(c, 720, 560);
    const from = [1.5, 3.1, 6.0], vp = mul(perspective(0.56, c.width / c.height, 1, 60), lookAt(from, [0.25, 0.42, 0.2], [0, 1, 0]));
    const set = ['r.bq.rk.', 'ppp..ppp', '..n..n..', '..bpp...', '..B.P...', '..NP.N..', 'PPP..PPP', 'R.BQK..R'].flatMap((row, r) => [...row].map((v, i) => v !== '.' && manAt(i, r, v < 'a' ? 'lightmen' : 'darkmen', ' pnbrqk'.indexOf(v.toLowerCase()), Math.sin(r * 41 + i * 5.1) * 0.04, Math.cos(i * 3.7 + r) * 0.04, v.toLowerCase() === 'n' ? (v < 'a' ? -0.9 : 0.7) : v.toLowerCase() === 'b' ? 1.5 : 0)).filter(Boolean));
    staged('chess', set, () => { drawShadows([], []); picture(c, vp, from, look, []); });
    if (viewProj) draw();
  }
  // A game of 4 In Line about to be won, for the front of that box.
  function fourPortrait(c) {
    sizePicture(c, 720, 560);
    const from = [2.7, 5.1, 9.6], vp = mul(perspective(0.62, c.width / c.height, 1, 60), lookAt(from, [0.05, 2.95, 0], [0, 1, 0]));
    const set = ['.212121', '..1221.', '..2112.', '...12..', '...2...'].flatMap((row, r) => [...row].map((v, i) => v !== '.' && chipAt(i, r, v === '1' ? 'ones' : 'twos')).filter(Boolean));
    set.push({ ...chipAt(2, 5, 'ones'), p: [FOUR.x(2), FOUR.top + 0.62, 0] });
    staged('four', set, () => { drawShadows([], []); picture(c, vp, from, look, []); });
    if (viewProj) draw();
  }
  // A game of Peg Solitaire with a peg on its way over another, for the front of that box.
  function pegPortrait(c) {
    sizePicture(c, 720, 560);
    const from = [1.9, 4.4, 7.0], vp = mul(perspective(0.60, c.width / c.height, 1, 60), lookAt(from, [0.05, 0.1, 0.55], [0, 1, 0])), had = pegs, plan = Pegboard.plan('classic'), set = pegsAt([...Array(33).keys()].filter(i => ![16, 9, 23, 4, 12, 25, 28, 19].includes(i)));
    const up = pegAt([(plan.holes[28][0] + plan.holes[16][0]) / 2, (plan.holes[28][1] + plan.holes[16][1]) / 2 - 0.05], 7, 0.78); up.q = Q.axis(0.9, 0, 0.3, -0.16); set.push(up, pegAt(plan.holes[23], 23));
    pegs = { name: 'classic', ring: -1, marks: [] }; staged('peg', set, () => { drawShadows([], []); picture(c, vp, from, look, []); }); pegs = had;
    if (viewProj) draw();
  }
  // A game of Dominoes, for the front of that box.
  function dominoPortrait(c) {
    sizePicture(c, 720, 560);
    const from = [0.9, 4.3, 5.4], vp = mul(perspective(0.60, c.width / c.height, 1, 60), lookAt(from, [0.05, 0.0, 0.25], [0, 1, 0])), had = bones, m = (t, arm, f) => ({ t, arm, f });
    const set = [...boneLine([m(27, -1), m(26, 0, true), m(24, 1, true), m(22, 0), m(17, 1, true), m(23, 0), m(13, 1), m(25, 0), m(7, 1), m(15, 0), m(9, 1), m(5, 0)], 0.1, -0.55), ...[[19, -1.15], [11, -0.46], [8, 0.23], [0, 0.92]].map(([t, x]) => boneUp(t, x, 2.15 + x * 0.02, 0.06 + x * 0.02)), boneAt(20, 2.15, 1.75, 0.5, 1), boneAt(3, -2.35, 1.35, 1, -0.45)];
    bones = { ...bones, slots: [] }; staged('dominoes', set, () => { drawShadows([], []); picture(c, vp, from, look, []); }); bones = had;
    if (viewProj) draw();
  }
  // Pictures of single chess pieces, to choose from.
  function manPictures(kinds, side, w, h, turns = [1.1]) {
    const from = [-0.9 + BOARD.x, 2.9, BOARD.z + 4.1], vp = mul(perspective(0.36, w / h, 1, 60), lookAt(from, [BOARD.x, 0.60, BOARD.z], [0, 1, 0]));
    const out = kinds.map((k, i) => { const c = document.createElement('canvas'); c.width = w; c.height = h; staged('chess', [{ ...manAt(3.5, 3.5, side, k), q: Q.axis(0, 1, 0, turns[i % turns.length]) }], () => { drawShadows([], []); picture(c, vp, from, look, []); }); return c; });
    if (viewProj) draw(); return out;
  }
  // Five dice spinning on their corners, for the About window, until `going()` says stop.
  function showcase(c, tints, going) {
    sizePicture(c, 1016, 380);
    const from = [0, 3.3, 8.6], vp = mul(perspective(0.40, c.width / c.height, 1, 60), lookAt(from, [0, 0.72, -1], [0, 1, 0]));
    const tip = Q.mul(Q.axis(0, 0, 1, Math.atan(Math.SQRT1_2)), Q.axis(1, 0, 0, Math.PI / 4)); // stands a cube on its corner
    const set = tints.map((t, i) => ({ p: [(i - 2) * 1.72, 0.86, -1 + (i % 2) * 0.35], tint: tint(...t), glow: 0, turn: CUBE_TURNS[(i * 7 + 3) % 24] }));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = now => {
      if (!going()) return;
      set.forEach((d, i) => {
        const a = still ? 0 : now / 1000;
        d.q = Q.mul(Q.axis(0, 1, 0, a * 0.8 * (i % 2 ? -1 : 1) + i * 1.3), Q.mul(tip, d.turn)); d.p[1] = 0.92 + Math.sin(a * 1.6 + i) * 0.06;
      });
      staged('fivedive', [], () => { drawShadows(set, []); picture(c, vp, from, look, set); }); draw();
      if (!still) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---- drawing only when something changes ----
  let heldAt = 0; // when everything was stopped, if it is
  function hold(on) {
    if (on === !!heldAt) return; const now = performance.now();
    if (on) heldAt = now; else { for (const a of anims) if (a.t0 !== undefined) a.t0 += now - heldAt; heldAt = 0; redraw(); }
  }
  function tick(now) {
    if (!heldAt) for (const a of [...anims]) {
      if (a.t0 === undefined) a.t0 = now;
      const t = Math.min(1, (now - a.t0) / a.ms);
      a.fn(t);
      if (t >= 1) { anims.delete(a); a.done(); }
      dirty = true;
    }
    if (dirty && viewProj) { dirty = false; draw(); }
    if (anims.size && !heldAt) requestAnimationFrame(tick); else looping = false;
  }
  function redraw() { dirty = true; if (!looping) { looping = true; requestAnimationFrame(tick); } }
  function animate(ms, fn) { return new Promise(done => { anims.add({ ms, fn, done }); redraw(); }); }

  function tint(hex, pipHex, clear) {
    const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
    return { base: lin(hex), pip: lin(pipHex), clear };
  }
  function setColour(...c) { colour = tint(...c); redraw(); }
  function setLook(l) { look = { ...l }; if (look.table === 'grass') stopCradle(); else if (out) startCradle(); setLight(); redraw(); }
  function setEvening(amount) { evening = amount; setLight(); redraw(); }
  function setWear(on) { wear = on; redraw(); }
  const onClack = fn => { clack = fn; };
  function setStage(name) { stage = name; extra = []; setLight(); redraw(); } // call frame() afterwards
  function setPieces(list) { pieces = list; redraw(); }
  function setHints(list) { hints = list; redraw(); }

  return { dice, init, frame, include, peek, get peeking() { return peeking; }, setLook, setView, setWear, setEvening, onClack, setStage, setPieces, setHints, setLetters, setSlide, hold, previews, portrait, boardPortrait, discPortrait, chessPortrait, fourPortrait, pegPortrait, dominoPortrait, setPegs, setBones, manPictures, showcase, toScreen, fromScreen, fromScreenUp, redraw, animate, setColour };
})();
