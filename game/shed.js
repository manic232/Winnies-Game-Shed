// Draws the inside of the shed behind the list of games: two plank walls and the corner between them, the painted
// sign, the shelves the games stand on, and the things from furnishings.js. We're looking at the corner from a slight
// angle. The page lays everything out flat on the main wall; this works out where that wall goes when it's turned,
// turns the page to match, and paints the room around it. It's a still picture, only drawn again when something
// changes. In a narrow window the wall faces us squarely instead, so that the games stay big enough to read.
//
// Places in the room are in units: x along the main wall, y downwards, and z out from it. The side wall is at
// x = uCorner, and what's on it is measured by z and y.
//
// The graphics driver has to build these shaders afresh each time the game starts, and it copies out every
// function wherever it's called. So the big ones (timber, map) are called from one place each, which keeps it quick.
const Shed = (() => {
  let gl, canvas, room, lid, wall, things, paint, pictures, pack, litter, littered, view, painted, pinned, evening = 0, wear = true, wet = 0, waiting = false;
  const left_ = Furnishings.left, untidy = new Map(), any = (a, b) => a + Math.random() * (b - a); // untidy: how each game's box was put back
  const UNIT = 100, POST = '0.42', MOST = 8, BOXES = 40; // 1 unit is 100 page pixels; the most shelves or plaques, and game boxes

  const COMMON = `#version 300 es
precision highp float;
uniform vec2 uSize;   // the whole picture, in units; y runs downwards
uniform vec3 uCam, uLens; // where we're looking from; how long the lens is, and the sine and cosine of how far we've turned
uniform vec2 uMid;    // the middle of the view, in the picture
uniform float uCorner, uPane; // where the side wall is, and the glass the sun comes in by
uniform vec4 uSunny;  // the window: its middle (z and y) and half its size
uniform vec2 uLamp;
uniform float uPx, uEve, uWear, uWet; // uWet: 1 when it's raining outside, and -1 when it's snowing
uniform sampler2D uRough; // a picture of noise(), for the marks of wear: much quicker to get ready than working it out
out vec4 o;
const vec3 SUN = normalize(vec3(0.62, -0.50, 0.70)), LAMP = normalize(vec3(-0.40, -0.72, 0.86)); // towards the light
vec3 ray(vec2 p) { vec2 d = p - uMid; return normalize(vec3(uLens.y * uLens.x + uLens.z * d.x, d.y, uLens.y * d.x - uLens.z * uLens.x)); }
float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.53; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
float rough(vec2 p) { return textureLod(uRough, p / 64.0, 0.0).r; }
float roughs(vec2 p) { return 0.53 * rough(p) + 0.265 * rough(mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3) + 0.195 * rough(mat2(1.12, 3.84, -3.84, 1.12) * p + 21.0); } // and of fbm()
vec3 keyLight() { return mix(vec3(3.05, 2.84, 2.50), vec3(3.15, 2.22, 1.28), uEve); }
vec3 ambient() { return mix(vec3(0.300, 0.305, 0.330), vec3(0.150, 0.108, 0.082), uEve); }
// How brightly the light falls here: the sun through the window by day, and a lamp after dark.
float lit(vec3 w) {
  float t = max(uPane - w.x, 0.0) / SUN.x, k = 0.04 + 0.022 * t; vec2 q = abs(vec2(w.z + SUN.z * t, w.y + SUN.y * t) - uSunny.xy) - uSunny.zw;
  float sun = 0.54 + 0.04 * abs(uWet) + 0.78 * (1.0 - 0.95 * abs(uWet)) * smoothstep(k, -k, q.x) * smoothstep(k, -k, q.y);
  vec2 d = (w.xy - uLamp) / vec2(1.25, 1.0);
  return mix(sun, 0.16 + 1.02 * exp(-dot(d, d) * 0.040 * clamp(230.0 / (uSize.x * uSize.x), 0.35, 1.0)), uEve);
}
vec3 finish(vec3 c) { c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
// Wood, as if sawn from a trunk: the rings are cut at a slant, and bend round the knots. p.x runs along the grain.
vec4 timber(vec2 p, float s, vec3 pale, vec3 dark) {
  p.x += s * 31.7;
  float wob = fbm(vec2(p.x * 0.28, p.y * 0.9 + s * 9.0)), knot = 0.0, kr = 0.0;
  vec2 c = vec2(p.y - (h11(s + 1.0) - 0.5) * 1.5 + (wob - 0.5) * 0.40, 0.10 + 0.5 * h11(s + 4.3) + (noise(vec2(p.x * 0.17, s * 5.0)) - 0.5) * 0.8);
  float r = length(c);
  for (int k = 0; k < 2; k++) {
    float cell = floor(p.x / 3.3) + float(k), q = cell * 1.37 + s * 7.1; if (h11(q) > 0.48) continue;
    vec2 at = vec2(cell * 3.3 + (h11(q + 2.0) - 0.5) * 1.3, (h11(q + 5.0) - 0.5) * 0.66); float R = 0.035 + 0.060 * h11(q + 9.0);
    vec2 d = (p - at) * vec2(0.66, 1.0); float l = length(d) + (noise(p * 14.0) - 0.5) * R * 0.35;
    r += R * 2.0 * exp(-l * l / (R * R * 9.0));
    float in_ = smoothstep(R * 1.12, R * 0.88, l); if (in_ > knot) { knot = in_; kr = l / R; }
  }
  float f = fract(r * 9.0 + wob * 0.6), g = smoothstep(0.0, 0.80, f) * (1.0 - smoothstep(0.86, 1.0, f));
  float fine = noise(vec2(p.x * 2.2, p.y * 52.0)) * 0.6 + noise(vec2(p.x * 5.0, p.y * 105.0)) * 0.4;
  vec3 col = mix(pale, dark, clamp(g * 0.62 + (fine - 0.5) * 0.62 + 0.10, 0.0, 1.0)) * (0.74 + 0.52 * fbm(vec2(p.x * 0.5, p.y * 1.6 + s * 3.0)));
  col = mix(col, dark * (0.34 + 0.16 * sin(kr * 11.0)), knot * 0.86);
  float split = smoothstep(0.80, 0.90, noise(vec2(p.x * 0.42, p.y * 17.0 + s * 4.0))) * smoothstep(0.45, 0.65, noise(vec2(p.x * 0.6 + 3.0, s * 8.0)));
  return vec4(col * (1.0 - 0.55 * split), fine * 0.55 - g * 0.20 - split * 0.9);
}
`;
  const VS = `#version 300 es
layout(location=0) in vec2 a;
uniform vec4 uArea; uniform vec2 uSize, uNudge;
out vec2 vP;
void main() { vP = mix(uArea.xy, uArea.zw, a); gl_Position = vec4(vP.x / uSize.x * 2.0 - 1.0, 1.0 - vP.y / uSize.y * 2.0, 0.0, 1.0); vP += uNudge; }`;

  const WALL = COMMON + `
in vec2 vP;
uniform vec4 uSign, uBox[${BOXES}], uShelf[${MOST}], uPlaque[${MOST}]; // each the middle and half the size
uniform vec3 uSide[${BOXES}]; // what colour each box is
uniform vec3 uOut[${BOXES}]; // how far out it comes, and the sine and cosine of how far it's turned
uniform vec4 uHeat;   // the electric fire: where it is, and how bright
uniform float uDeep;  // and how far the shelves do
uniform vec3 uWeb;    // the corner the cobweb's in, and which way it spreads
uniform float uFloor;
uniform ivec3 uCount;
uniform sampler2D uPaint, uLitter; // the words on the sign, and what's on the floor
uniform vec3 uDarts;  // the dartboard: its middle and how big it is
vec3 base, N, L; float shine = 0.0;
float rect(vec2 p, vec4 b, float r) { vec2 q = abs(p - b.xy) - b.zw + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// The shadow of a box reaching from 'near' to 'far' out from the wall, from 0 to 1. It's the shape the front
// sweeps out on its way back to the wall, and it gets softer the further the edge is from what casts it.
float shadow(vec2 p, vec4 b, float near, float far) {
  vec2 d = -L.xy / L.z, c = b.xy + d * near, q = p - c; if (d.x < 0.0) { d.x = -d.x; q.x = -q.x; }
  vec2 e = d * (far - near), m = abs(q - e * 0.5) - b.zw - e * 0.5, w = normalize(d);
  float h = near + clamp(max((q.x - b.z) / d.x, (q.y - b.w) / d.y), 0.0, far - near), k = 0.025 + 0.16 * h;
  return smoothstep(k, -k, max(max(m.x, m.y), abs(q.x * w.y - q.y * w.x) - b.z * w.y - b.w * w.x));
}
void bevel(vec2 p, vec4 b, float w) { // a rounded edge
  vec2 q = p - b.xy, e = smoothstep(vec2(w), vec2(0.0), b.zw - abs(q)); N = normalize(N + vec3(sign(q) * e * e * 0.95, 0.0));
}
// A screw or nail head, sunk a little.
void head(vec2 d, float r, float turn, bool slot) {
  float l = length(d), aa = 0.7 / (uPx * ${UNIT}.0), c = smoothstep(r + aa, r - aa, l); base *= 1.0 - 0.55 * smoothstep(r * 1.9, r, l);
  if (c > 0.0) {
    vec3 m = mix(vec3(0.085, 0.080, 0.078), vec3(0.13, 0.055, 0.022), smoothstep(0.35, 0.7, noise(d * 30.0 + turn * 9.0)) * 0.8);
    if (slot) { vec2 t = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * d; m *= 1.0 - 0.8 * smoothstep(r * 0.20, r * 0.10, abs(t.y)); }
    base = mix(base, m, c); N = normalize(mix(N, vec3(d / r * 0.55, 1.0), c)); shine = mix(shine, 0.8, c);
  }
}
// Threads strung across the corner.
float web(vec2 p) {
  float r = length(p), a = atan(p.y, p.x) / 1.5708 * 6.0, k = floor(a), t = a - k, w = 0.55 / (uPx * ${UNIT}.0); if (r > 1.9 || p.x < 0.0 || p.y < 0.0) return 0.0;
  float reach = 1.25 + 0.5 * h11(k + 2.0), spoke = min(t, 1.0 - t) * 0.262 * r, s = smoothstep(w * 2.0, w * 0.4, spoke) * step(r, reach + 0.1);
  float sag = r / (1.0 - 0.17 * (1.0 - pow(2.0 * t - 1.0, 2.0))), n = floor(sag * 6.5 + 0.5); float at = (n + (h11(n * 3.1) - 0.5) * 0.45) / 6.5;
  s = max(s, smoothstep(w * 1.8, w * 0.3, abs(sag - at)) * step(1.5, n) * step(sag, reach * 0.92) * step(0.16, h11(n * 7.0 + k * 3.0)));
  return s * (0.45 + 0.55 * noise(p * 5.0));
}
const float POST = ${POST};
vec3 rd, n, own; float T = 1e9;
bool hit(vec3 at, vec3 way, vec3 a, vec3 b) { // whether a block from a to b is the nearest thing so far
  vec3 u = (a - at) / way, v = (b - at) / way, m = min(u, v), M = max(u, v); float s = max(m.x, max(m.y, m.z)); if (s >= min(M.x, min(M.y, M.z)) || s < 0.0 || s >= T) return false;
  T = s; own = at + way * s; n = -sign(way) * (s == m.x ? vec3(1.0, 0.0, 0.0) : s == m.y ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0)); return true;
}
bool slab(vec3 a, vec3 b) { return hit(uCam, rd, a, b); }
bool crate(vec4 k, vec3 u) { // a game's box, which turns about the middle of its front
  mat3 t = mat3(u.z, 0.0, u.y, 0.0, 1.0, 0.0, -u.y, 0.0, u.z); if (!hit(t * (uCam - vec3(k.xy, u.x)), t * rd, vec3(-k.zw, 0.10 - u.x), vec3(k.zw, 0.0))) return false;
  n = n * t; return true;
}
void main() {
  rd = ray(vP); float px = 1.0 / (uPx * ${UNIT}.0), sh = 1.0, ao = 1.0, dust = 0.0; N = vec3(0.0, 0.0, 1.0);
  // ---- what's here: 0 the wall, 1 a shelf's top, 2 its front edge, 3 a plaque, 4 a bracket, 5 the sign, 6 the side wall, 7 the floor, 8 the corner post, 9 a game's box ----
  int kind = 0, which = 0; vec4 b = uSign; n = vec3(0.0, 0.0, 1.0); if (rd.z < 0.0) T = -uCam.z / rd.z;
  if (rd.x > 0.0) { float t = (uCorner - uCam.x) / rd.x; if (t < T) { T = t; kind = 6; n = vec3(-1.0, 0.0, 0.0); } }
  if (rd.y > 0.0) { float t = (uFloor - uCam.y) / rd.y; if (t < T) { T = t; kind = 7; n = vec3(0.0, -1.0, 0.0); } }
  if (slab(vec3(uCorner - POST, -99.0, 0.0), vec3(uCorner + 1.0, uFloor, POST))) kind = 8;
  if (slab(vec3(uSign.xy - uSign.zw, 0.0), vec3(uSign.xy + uSign.zw, 0.13))) kind = 5;
  for (int i = 0; i < uCount.y; i++) { vec4 k = uShelf[i]; if (slab(vec3(k.xy - k.zw, 0.0), vec3(k.xy + k.zw, uDeep))) { b = k; which = i; kind = n.y < -0.5 ? 1 : 2; } }
  for (int i = 0; i < uCount.z; i++) { vec4 k = uPlaque[i]; if (slab(vec3(k.xy - k.zw, 0.0), vec3(k.xy + k.zw, 0.07))) { b = k; which = i; kind = 3; } }
  for (int i = 0; i < uCount.x; i++) { vec4 k = uBox[i]; if (crate(k, uOut[i])) { b = k; which = i; kind = 9; } }
  vec3 w = uCam + rd * T; vec2 p = w.xy; bool front = n.z > 0.5; float sign_ = rect(p, uSign, 0.05);
  if (kind == 0) for (int i = 0; i < uCount.y; i++) { vec4 k = uShelf[i]; float strap = abs(abs(p.x - k.x) - k.z * 0.80); if (strap < 0.085 && p.y > k.y && p.y < k.y + k.w + 0.62 - 7.0 * strap * strap) { b = k; which = i; kind = 4; } }
  vec3 tx = vec3(1.0, 0.0, 0.0), ty = vec3(0.0, 1.0, 0.0), sx = tx, sy = ty; // which way p runs, and which way is across and down the picture
  if (abs(n.x) > 0.5) { tx = sx = vec3(0.0, 0.0, 1.0); p = vec2(w.z, w.y); } else if (abs(n.y) > 0.5) { sy = vec3(0.0, 0.0, 1.0); ty = sy; p = vec2(w.x, w.z); }
  vec4 litter = texture(uLitter, vec2(1.0 + (w.x - uCorner) / ${Litter.WIDE}.0, w.z / ${Litter.DEEP}.0));
  if (kind == 6) p.x += 37.0; else if (kind == 7) { tx = vec3(0.0, 0.0, 1.0); ty = vec3(1.0, 0.0, 0.0); p = vec2(w.z + 5.0, w.x); }
  vec2 q = p - b.xy; bool boards = kind == 0 || kind == 6 || kind == 7;

  // ---- the piece of wood it's cut from ----
  const float TALL = 1.12; float row = floor(p.y / TALL), f = p.y - row * TALL, join_ = (p.x + h11(row * 3.7 + 1.0) * 7.0) / 7.8; // the walls are boards, nailed to the posts behind
  float seam = min(fract(join_), 1.0 - fract(join_)) * 7.8, s = h11(row * 5.3 + floor(join_) * 11.9) * 40.0, half_ = step(0.0, q.y);
  vec2 at = vec2(p.x, f - TALL * 0.5), cloud = p * vec2(0.35, 0.8) + s; vec3 pale = vec3(0.300, 0.192, 0.106), dark = vec3(0.135, 0.072, 0.035); float deep = 0.8;
  if (kind == 5) { at = front ? vec2(q.x, mod(q.y + 9.0, 1.1) * 1.05) : p.yx; s = 11.0 + half_ * 3.0; pale = vec3(0.37, 0.265, 0.165); dark = vec3(0.17, 0.105, 0.058); cloud = vec2(q.x * 1.5, q.y * 7.0) + 3.0; deep = 0.55; }
  else if (kind == 3) { at = front ? q * vec2(1.0, 1.5) : p.yx; s = 31.0 + float(which) * 2.7; pale = vec3(0.135, 0.074, 0.037); dark = vec3(0.048, 0.024, 0.012); deep = 0.5; }
  else if (kind == 1 || kind == 2) { at = kind == 1 ? vec2(p.x, p.y * 1.2) : front ? vec2(p.x, q.y * 1.3) : vec2(p.x * 0.4, q.y * 2.6); s = 51.0 + float(which) * 3.1 + (kind == 1 ? 0.0 : 0.7); pale = vec3(0.42, 0.275, 0.145); dark = vec3(0.20, 0.110, 0.050); deep = 0.5; }
  else if (kind == 8) { at = vec2(w.y, front ? w.x - uCorner + 0.2 : w.z + 0.9); s = front ? 71.0 : 76.0; pale = vec3(0.250, 0.152, 0.080); dark = vec3(0.105, 0.055, 0.027); cloud = at * vec2(0.35, 0.8) + s; }
  else if (kind == 7) { pale = vec3(0.215, 0.138, 0.078); dark = vec3(0.098, 0.054, 0.028); deep = 0.3; }
  else if (kind == 4 || kind == 9) { cloud = p * 7.0; deep = 0.0; }
  vec4 t = timber(at, s, pale, dark); float patch_ = fbm(cloud); base = t.rgb;

  // ---- how it's finished ----
  vec2 ink_ = (w.xy - uSign.xy + uSign.zw) / (2.0 * uSign.zw); vec4 ink = textureLod(uPaint, ink_, 0.3), round_ = textureLod(uPaint, ink_, log2(uPx * 14.0));
  vec2 pin = vec2(9.0); float size = 0.028, turn = 0.0, edge = 0.0, relief = t.a, strength = 1.0; bool slot = false;
  L = normalize(mix(SUN, LAMP, uEve)); // the side wall has its back to the window, and gets what comes back off the room
  if (kind == 6) { L = normalize(mix(vec3(-0.80, -0.50, 0.35), vec3(-0.60, -0.65, 0.50), uEve)); strength = mix(0.62, 0.92, uEve); }
  if (kind == 5) {
    float line = smoothstep(0.012 + px, 0.012 - px, abs(rect(p, uSign, 0.12) + 0.125)), words = max(ink.r, ink.g), gap = abs(q.y); // a painted border
    if (!front) { line = words = 0.0; gap = 1.0; }
    float age = patch_ * 0.62 + noise(vec2(q.x * 6.0, q.y * 34.0)) * 0.38;
    age += (front ? exp(sign_ * 11.0) * 0.26 + exp(-gap * 26.0) * 0.10 - 0.22 * smoothstep(0.02, 0.30, max(round_.r, round_.g)) : 0.05); // the lettering was touched up later, so it's sounder there
    float gone = smoothstep(0.745, 0.785, age - (1.0 - uWear) * 0.35), thin = smoothstep(0.50, 0.78, age) * mix(0.10, 0.26, uWear);
    vec3 coat = vec3(0.020, 0.060, 0.047) * (0.85 + 0.3 * t.a) * (0.80 + 0.4 * noise(q * 1.3 + 2.0));
    coat = mix(coat, vec3(0.62, 0.53, 0.36) * (0.88 + 0.2 * t.a), front ? max(ink.r, line * 0.8) : 0.0);
    coat = mix(coat, vec3(0.66, 0.37, 0.055) * (0.88 + 0.2 * t.a), front ? ink.g : 0.0);
    base = mix(coat, mix(coat, t.rgb, 0.55), thin * (1.0 - 0.75 * words)); base = mix(base, t.rgb, gone * (1.0 - 0.70 * words));
    relief += (1.0 - gone) * 0.5; shine = 0.35 * (1.0 - gone);
    if (front) {
      base *= 0.40 + 0.60 * smoothstep(0.004, 0.018, gap); N.y += (half_ * 2.0 - 1.0) * -0.4 * smoothstep(0.045, 0.0, gap); edge = 0.045;
      pin = (abs(q) - uSign.zw + 0.24) * sign(q); size = 0.052; turn = 1.3 + sign(q.x) * 0.8 + sign(q.y) * 2.1; slot = true;
    }
  } else if (kind == 3) {
    shine = 0.4; if (front) { edge = 0.045; pin = vec2((abs(q.x) - b.z + 0.085) * sign(q.x), q.y); size = 0.022; }
  } else if (kind == 1) {          // the boxes stand on it
    shine = 0.15; ao = 0.55 + 0.45 * smoothstep(0.0, 0.30, w.z);
    for (int i = 0; i < uCount.x; i++) { vec4 k = uBox[i]; if (abs(k.y + k.w - w.y) < 0.3) { float d = length(max(vec2(abs(w.x - k.x + 0.05) - k.z, w.z - uOut[i].x), 0.0)); ao *= 1.0 - 0.62 * exp(-d * 9.0); sh *= 1.0 - 0.75 * smoothstep(0.30, 0.0, d + 0.3 * step(k.x + k.z, w.x)); } }
  } else if (kind == 2) {
    shine = 0.15; if (front) edge = 0.035; else base *= 0.8;
    base *= 1.0 - 0.45 * uWear * smoothstep(0.66, 0.78, noise(vec2(p.x * 3.1, 4.0)) * 0.7 + noise(p * 17.0) * 0.4) * smoothstep(0.10, 0.0, q.y + b.w); // knocks along the front
  } else if (kind == 8) {
    vec2 e = vec2(front ? uCorner - POST - w.x : w.z - POST, 0.0); N.x += (front ? -1.0 : 1.0) * 0.9 * pow(smoothstep(0.05, 0.0, abs(e.x)), 2.0); // its edge has been planed off
    base = mix(base, vec3(dot(base, vec3(0.36, 0.50, 0.14))) * vec3(1.02, 0.97, 0.90), 0.25); ao *= 0.70 + 0.30 * smoothstep(0.0, 0.30, front ? w.x - uCorner + POST : w.z); shine = 0.1;
    if (!front) ao *= 0.8;
    base *= 1.0 - 0.45 * uWear * smoothstep(0.42, 0.72, patch_) - 0.35 * uWear * smoothstep(0.80, 0.90, rough(at * vec2(1.1, 17.0) + 4.0)) - 0.30 * uWear * smoothstep(1.6, 0.0, uFloor - w.y);
    float y = w.y - uWeb.y; if (uWeb.z < 0.0) dust = web(vec2(0.13 * y, y)) * 0.16;
  } else if (kind == 9) {          // card, with the lid pulled down over the bottom half
    base = uSide[which]; float d = 1.0 + own.z / (uOut[which].x - 0.10); shine = 0.5;
    base = mix(base, base * 0.72, step(d, 0.42)); base *= 1.0 - 0.6 * smoothstep(0.035, 0.0, abs(d - 0.42)); base = mix(base, base + 0.10, smoothstep(0.96, 1.0, d) * 0.7);
    base = mix(base, vec3(0.50, 0.40, 0.26), uWear * smoothstep(0.62, 0.80, noise(p * vec2(9.0, 6.0))) * smoothstep(0.93, 1.0, d) * 0.7);
    ao = 0.62 + 0.38 * d; if (n.x < -0.5) ao *= 0.75 + 0.25 * smoothstep(0.0, 0.5, b.y + b.w - w.y);
  } else if (kind == 4) {          // an iron strap holding the shelf up
    float x = abs(q.x) - b.z * 0.80, y = q.y - b.w;
    base = mix(vec3(0.022, 0.022, 0.024), vec3(0.085, 0.034, 0.014), smoothstep(0.50, 0.72, patch_) * 0.6 * uWear);
    N.x += sign(q.x) * sign(x) * smoothstep(0.055, 0.085, abs(x)) * 0.9; shine = 0.7;
    pin = vec2(x, y < 0.37 ? y - 0.24 : y - 0.50); size = 0.034; turn = y < 0.37 ? 0.6 : 2.0; slot = true;
  } else {
    float grey = smoothstep(0.35, 0.70, patch_); // dry, bare timber goes grey in places
    base = mix(base, vec3(dot(base, vec3(0.36, 0.50, 0.14))) * vec3(1.02, 0.97, 0.90), 0.20 + 0.38 * grey) * (0.82 + 0.36 * h11(s + 2.0));
    base *= 0.25 + 0.75 * smoothstep(0.004, 0.016, seam);
    // Years of weather: grime in patches, splits along the grain, woodworm, and damp creeping up from the floor.
    float old = roughs(p * vec2(0.55, 0.80) + 17.0), fine = rough(p * vec2(1.3, 23.0) + s); vec2 cell = floor(p * 7.0), hole = fract(p * 7.0) - 0.25 - 0.5 * vec2(h21(cell + 3.0), h21(cell + 8.0));
    base *= mix(vec3(1.0), vec3(0.43, 0.40, 0.37), uWear * smoothstep(0.44, 0.74, old + (fine - 0.5) * 0.16));
    base = mix(base, vec3(dot(base, vec3(0.36, 0.50, 0.14))) * vec3(1.18, 1.14, 1.06), uWear * 0.45 * smoothstep(0.52, 0.28, old)); // and bleached in others
    float crack = smoothstep(0.80, 0.87, rough(vec2(p.x * 0.75 + s, p.y * 15.0)) ) * smoothstep(0.50, 0.62, rough(vec2(p.x * 0.5, row * 7.0 + 2.0))); base *= 1.0 - 0.85 * uWear * crack; relief -= uWear * crack;
    base *= 1.0 - 0.80 * uWear * step(0.70, h21(cell)) * smoothstep(0.66, 0.74, rough(p * 0.8 + 40.0)) * smoothstep(0.13, 0.09, length(hole));
    if (kind == 7) {               // floorboards, trodden and dusty
      base *= 0.15 + 0.85 * smoothstep(0.004, 0.022, min(f, TALL - f)); base = mix(base, vec3(0.17, 0.145, 0.115), 0.40 * smoothstep(0.35, 0.65, old) * uWear);
      vec3 bits = pow(litter.rgb / max(litter.a, 0.01), vec3(2.2)); base = mix(base, mix(vec3(dot(bits, vec3(0.36, 0.50, 0.14))), bits, 0.72) * 0.80, litter.a * uWear);
      ao *= 1.0 - 0.50 * exp(-w.z * 1.3) - 0.35 * exp(-(uCorner - w.x) * 1.3);
    } else {
      base *= 1.0 - 0.22 * smoothstep(0.52, 0.80, noise(vec2(p.x * 2.6, row * 3.0))) * smoothstep(0.50, 0.0, f) * uWear; // old damp, run down from the gaps
      base *= 1.0 - 0.30 * uWear * smoothstep(0.46, 0.84, rough(vec2(p.x * 2.7, p.y * 0.22 + 5.0)) + 0.60 * (rough(vec2(p.x * 13.0, p.y * 0.9)) - 0.5)) * smoothstep(0.35, 0.60, old);
      float up = uFloor - w.y, damp = smoothstep(2.3, 0.1, up + (old - 0.5) * 3.2) * uWear; base = mix(base, base * vec3(0.40, 0.44, 0.34), damp);
      base = mix(base, vec3(0.040, 0.052, 0.022), damp * 0.55 * smoothstep(0.55, 0.75, rough(p * vec2(5.0, 7.0)) * 0.6 + rough(p * 19.0) * 0.4));
      f -= uWear * 0.055 * smoothstep(0.62, 0.80, rough(vec2(p.x * 3.3, row * 9.0))) * rough(p * vec2(17.0, 9.0)); // a chewed edge here and there
      if (kind == 0 && uWear > 0.0) { // darts that missed
        vec2 d = (w.xy - uDarts.xy) / uDarts.z, g = floor(d * 11.0), h = fract(d * 11.0) - 0.2 - 0.6 * vec2(h21(g + 1.0), h21(g + 6.0)); float l = length(h);
        if (h21(g * 1.7) < 0.50 * exp(-(length(d) - 0.95) * 4.5)) base = mix(base * (1.0 + 0.5 * smoothstep(0.22, 0.13, l)), vec3(0.012), smoothstep(0.12, 0.08, l));
      }
      N.y += -0.75 * smoothstep(0.050, 0.012, f) + 0.60 * smoothstep(TALL - 0.045, TALL, f);
      base *= 0.10 + 0.90 * smoothstep(0.004, 0.026, f); ao *= 0.66 + 0.34 * smoothstep(0.0, 0.13, f); // each board shades the top of the one below
      float post = (p.x + 1.3) / 3.35, y = f < 0.56 ? f - 0.24 : f - 0.88; pin = vec2((fract(post) - 0.5) * 3.35 + (h21(vec2(floor(post), row)) - 0.5) * 0.07, y); turn = post;
      base = mix(base, base * vec3(0.52, 0.34, 0.24), exp(-abs(pin.x) * 30.0 - max(y, 0.0) * 5.0) * step(0.0, y) * 0.65 * uWear); // rust
      ao *= 1.0 - 0.45 * exp(-max(kind == 6 ? w.z - POST : uCorner - POST - w.x, 0.0) * 2.2); ao *= 1.0 - 0.40 * exp(-max(uFloor - w.y, 0.0) * 2.0);
      dust = kind == 0 ? web((w.xy - uWeb.xy) * vec2(uWeb.z, 1.0)) * 0.16 : uWeb.z < 0.0 ? web(vec2(w.z - POST, w.y - uWeb.y)) * 0.16 : 0.0; // the spider's, so it stays whatever the wear
    }
  }
  // Shadows on the wall.
  if (kind == 0 || kind == 4) {
    sh *= 1.0 - shadow(p, uSign, 0.0, 0.13); ao *= 1.0 - 0.34 * exp(-max(sign_, 0.0) * 9.0);
    for (int i = 0; i < uCount.x; i++) { sh *= 1.0 - shadow(p, uBox[i], 0.10, uOut[i].x); ao *= 1.0 - 0.42 * exp(-max(rect(p, uBox[i], 0.03), 0.0) * 5.0); }
    for (int i = 0; i < ${MOST}; i++) {
      if (i < uCount.z) { sh *= 1.0 - shadow(p, uPlaque[i], 0.0, 0.07); ao *= 1.0 - 0.30 * exp(-max(rect(p, uPlaque[i], 0.03), 0.0) * 14.0); }
      if (i < uCount.y) { sh *= 1.0 - shadow(p, uShelf[i], 0.0, uDeep); ao *= 1.0 - 0.45 * exp(-max(rect(p, uShelf[i], 0.02), 0.0) * 3.5) * step(uShelf[i].y, p.y); }
    }
  }
  N = normalize(N); if (edge > 0.0) bevel(p, b, edge);
  head(pin, size, turn, slot);
  vec3 face = normalize(N.x * tx + N.y * ty + N.z * n - (dFdx(relief) * sx + dFdy(relief) * sy) * deep * uPx);
  float l = lit(w), ndl = max(dot(face, L), 0.0); vec3 H = normalize(L - rd);
  vec3 c = base * (keyLight() * ndl * sh * l * 0.78 * strength + ambient() * ao * (0.55 + 0.45 * l));
  c += keyLight() * sh * l * strength * pow(max(dot(face, H), 0.0), 24.0) * 0.035 * shine;
  if (uHeat.w > 0.0) { vec3 to = uHeat.xyz - w; float far = length(to); c += base * vec3(1.0, 0.27, 0.050) * uHeat.w * 2.6 * max(dot(face, to / far), 0.0) * smoothstep(-0.35, 0.75, -to.z / far) / (0.35 + far * far * 0.55); } // the glow of the bars
  c += dust * (0.35 + l) * mix(vec3(1.0), vec3(1.0, 0.75, 0.5), uEve);
  vec2 v = (vP / uSize - 0.5) * 2.0; c *= 1.0 - 0.30 * smoothstep(0.45, 1.35, length(v * vec2(0.85, 0.9)));
  o = vec4(finish(c) + (h21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

  // ---- setting up: the shaders are built in the background, so the window isn't held up ----
  function program(fs) {
    const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p);
    return { p, parts, ready: false, u: {} };
  }
  function check(g) { // true once it can be used
    const ext = gl.getExtension('KHR_parallel_shader_compile');
    if (g.ready || ext && !gl.getProgramParameter(g.p, ext.COMPLETION_STATUS_KHR)) return g.ready;
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error(g.parts.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(g.p));
    for (let i = gl.getProgramParameter(g.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(g.p, i).name.replace('[0]', ''); g.u[n] = gl.getUniformLocation(g.p, n); }
    return g.ready = true;
  }
  function init(c) {
    canvas = c; room = c.parentElement;
    const slots = [...room.querySelectorAll('.gameSlot')]; for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    room.querySelector('.later').before(...slots); // the games go back on the shelf in any old order, and none of them quite straight
    for (const s of slots) { const k = { shift: any(-0.055, 0.055), turn: any(0.008, 0.062) * (Math.random() < 0.5 ? -1 : 1), in: any(0, 0.10) }; untidy.set(s, k); s.style.setProperty('--shift', k.shift * UNIT + 'px'); s.style.setProperty('--askew', k.turn + 'rad'); } lid = room.querySelector('.lid'); room.style.setProperty('--eve', evening);
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
    if (!gl) return;
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); room.classList.remove('painted'); });
    c.addEventListener('webglcontextrestored', () => { build(); redraw(); });
    Weather.init(room.querySelector('#weather'), v => { const old = document.createElement('canvas'); // the old picture fades away over the new one
      if (gl && room.offsetWidth && canvas.width && look?.wide && !waiting) { old.width = canvas.width; old.height = canvas.height; old.className = 'was'; old.getContext('2d').drawImage(canvas, 0, 0); canvas.after(old); setTimeout(() => old.remove(), 8000); }
      wet = v; redraw(); requestAnimationFrame(() => requestAnimationFrame(() => old.classList.add('gone'))); });
    build(); new ResizeObserver(() => { if (room.offsetWidth) arrange(); redraw(); }).observe(room);
  }
  function build() {
    wall = program(WALL); paint = gl.createTexture(); pictures = pack = view = litter = littered = null; grain();
    things = Object.fromEntries(['darts', 'window', 'table', 'shelf', 'heater'].map(k => [k, program(COMMON + Furnishings[k])]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  function grain() { // 64 by 64 random values, with smooth steps between them, that repeats
    const N = 64, K = 8, v = Float32Array.from({ length: N * N }, (_, i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }), out = new Uint8Array(N * K * N * K), s = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N * K; y++) for (let x = 0; x < N * K; x++) { const i = Math.floor(x / K), j = Math.floor(y / K), a = s((x % K + 0.5) / K), b = s((y % K + 0.5) / K), at = (i, j) => v[j % N * N + i % N]; out[y * N * K + x] = 255 * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N * K, N * K, 0, gl.RED, gl.UNSIGNED_BYTE, out);
    for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, w); gl.activeTexture(gl.TEXTURE0);
  }

  // ---- painting ----
  const all = s => [...room.querySelectorAll(s)];
  function letters(sign, at, scale) { // the words on the sign, written where the page has them
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.ceil(at.width * scale); c.height = Math.ceil(at.height * scale);
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'alphabetic';
    const walk = document.createTreeWalker(sign, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (walk.nextNode()) {
      const n = walk.currentNode, text = n.textContent.trim(); if (!text) continue;
      const start = n.textContent.indexOf(text); range.setStart(n, start); range.setEnd(n, start + text.length);
      const r = range.getBoundingClientRect(), s = getComputedStyle(n.parentElement), size = parseFloat(s.fontSize);
      x.font = `${s.fontWeight} ${size}px ${s.fontFamily}`; if ('fontStretch' in x) x.fontStretch = parseFloat(s.fontStretch) < 90 ? 'condensed' : 'normal';
      const m = x.measureText(text), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent;
      x.save(); x.scale(scale, scale); x.translate(r.left - at.left, r.top - at.top + (r.height - tall) / 2 + up); x.scale(r.width / m.width, 1);
      x.fillStyle = n.parentElement.dataset.paint === 'yellow' ? '#0f0' : '#f00'; x.fillText(text, 0, 0); x.restore();
    }
    return c;
  }
  const smooth = () => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.generateMipmap(gl.TEXTURE_2D); };
  const load = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); smooth(); };
  // ---- where we're standing ----
  // Everything on the page is laid out flat first, then turned. `look` says how: c is where we're looking from, f how
  // long the lens is, sin and cos how far we've turned, and m the middle of the view, all in units.
  let look;
  const flat = n => { let x = 0, y = 0; for (let e = n; e && e !== room; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [(x + n.offsetWidth / 2) / UNIT, (y + n.offsetHeight / 2) / UNIT, n.offsetWidth / 2 / UNIT, n.offsetHeight / 2 / UNIT]; };
  function arrange() {
    const see = room.parentElement, wide = see.clientWidth >= 1080 && see.clientWidth > see.clientHeight * 1.2; room.classList.toggle('turned', wide);
    const note = all('.later')[0], last = all('.gameSlot').at(-1); note.classList.remove('alone'); note.classList.toggle('alone', note.offsetTop >= last.offsetTop + last.offsetHeight); // it comes down if it would need a shelf to itself
    const W = room.offsetWidth / UNIT, H = room.offsetHeight / UNIT, l = flat(lid), b = flat(all('.gameSlot')[0]), most = Math.min(1.2, 0.68 * b[2]), deep = 0.28 + most; // the shelf is a bit deeper than the boxes
    const turn = wide ? 0.384 : 0, sin = Math.sin(turn), cos = Math.cos(turn), f = wide ? W * 1.18 : Math.max(W * 3, 40), eye = wide ? Math.min(H * 0.42, b[1] + b[3] - 0.5) : H * 0.42;
    look = { wide, sin, cos, f, m: [W / 2, eye], W, H, deep, corner: 1e4, floor: 1e4 };
    if (wide) { // the games start a little way in from the left, and the corner is about two thirds of the way across
      const bend = s => Math.tan(turn + Math.atan((s - 0.5) * W / f)), from = l[0] - l[2], corner = l[0] + l[2] + 0.84, end = 0.155 + 0.51 * Math.min(1, 1.95 * H / W), d = (corner - from) / (bend(end) - bend(0.155)); // less in a very wide window, or the lower shelf wouldn't fit
      look.c = [corner - d * bend(end), eye, d]; look.corner = corner;
    } else look.c = [W / 2, eye, f];
    const away = (look.corner - look.c[0]) * sin + look.c[2] * cos; // how far off the corner is
    if (wide) look.floor = Math.max(eye + (H - 0.085 * H - eye) * away / f, Math.max(...all('nav button').map(flat).map(p => p[1] + p[3])) + 0.5);
    look.web = wide ? [look.corner - Number(POST), eye - eye * away / f, -1] : [0, 0, 1];
    // The same view, for the page: where each corner of the flat layout ends up.
    const u = UNIT, [cx, cy, d] = look.c.map(v => v * u), F = f * u, ox = (l[0] - l[2]) * u, oy = (l[1] - l[3]) * u, mx = look.m[0] * u - ox, my = look.m[1] * u - oy, d0 = sin * (ox - cx) + cos * d, r0 = cos * (ox - cx) - sin * d;
    lid.style.transform = `matrix3d(${[mx * sin / F + cos, my * sin / F, 0, sin / F, 0, 1, 0, 0, -mx * cos / F + sin, -my * cos / F, 0, -cos / F, mx * d0 / F + r0, my * d0 / F + oy - cy, 1000 / F, d0 / F].map(v => v.toFixed(9)).join()})`;
    look.out = all('button.gameCard').map(c => { const k = untidy.get(c.closest('.gameSlot')), out = 0.10 + most * (1.04 - k.in); c.parentElement.style.setProperty('--front', out * u + 'px'); return [out, Math.sin(k.turn), Math.cos(k.turn)]; });
    room.style.setProperty('--lip', deep * u + 1 + 'px');
    const web = room.querySelector('#spider'); web.style.left = (wide ? look.web[0] * u - 480 : 0) - ox + 'px'; web.style.top = look.web[1] * u - oy + 'px';
  }
  // Where a place in the room is in the picture.
  function seen(x, y, z) { const { c, f, sin, cos, m } = look, u = x - c[0], w = z - c[2], d = sin * u - cos * w; return [m[0] + f * (cos * u + sin * w) / d, m[1] + f * (y - c[1]) / d]; }
  // The place on the floor that's at some spot in the picture, for litter.js.
  function onFloor(u, v) {
    const { c, f, sin, cos, m, W, H, corner, floor } = look, X = u * W, edge = X < seen(corner, floor, 0)[0] ? ground(X, true) : ground(X, false), Y = Math.min(edge, H - 0.2) + v * Math.max(H - edge, 0.2), k = (X - m[0]) / f, d = (floor - c[1]) * f / (Y - m[1]);
    return [c[0] + d * (sin + k * cos) - corner + Litter.WIDE, c[2] + d * (k * sin - cos)];
  }
  function ground(X, main) { // how far down the picture the floor starts there
    const { corner, floor } = look, a = seen(corner, floor, 0), b = main ? seen(corner - 4, floor, 0) : seen(corner, floor, 2); return a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0]);
  }
  const along = s => { const { c, f, sin, cos, m, corner } = look, k = (s - m[0]) / f, u = corner - c[0]; return c[2] - u * (cos - k * sin) / (sin + k * cos); }; // how far along the side wall an upright line in the picture is

  function draw() { // true once everything is there
    waiting = false;
    if (!gl || gl.isContextLost() || !room.offsetWidth) return;
    arrange(); if (!check(wall)) return redraw();
    const w = room.offsetWidth, h = room.offsetHeight, scale = Math.min(devicePixelRatio, Math.sqrt(9e6 / (w * h))), { W, H, corner, deep } = look;
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); gl.viewport(0, 0, canvas.width, canvas.height);
    const cards = all('button.gameCard').slice(0, BOXES), boxes = cards.map(c => { const b = flat(c); b[0] += untidy.get(c.closest('.gameSlot')).shift; return b; }), cells = all('.gameSlot, .later:not(.alone)').map(flat), plaques = all('nav button').map(flat), shelf = flat(all('.shelf')[0]), sign = all('.sign')[0], end = cells.at(-1), b = cells[0][2] * 2; // b: the room for a box, which they more or less fill
    // One shelf under each row of games.
    const rows = [...new Set(cells.map(c => Math.round((c[1] + c[3]) * 20)))].map(y => [shelf[0], y / 20 + 0.13, shelf[2] + 0.30, 0.13]).slice(0, MOST);
    // The window, on the side wall: as big as fits in what we can see of it.
    const far = look.wide ? along(W) : 0, size = look.wide ? Math.min(W * 0.195, (far - 1.30) / 2.08, H * 0.36) : 0, win = look.wide && [far - 0.24 - 1.04 * size, look.m[1] - (look.m[1] - 0.22) / (seen(corner, look.m[1] + 1, far)[1] - look.m[1]) + 0.63 * size];
    const common = (g, side) => {
      gl.useProgram(g.p); if (g.u.uRough) gl.uniform1i(g.u.uRough, 2); const set = (n, ...v) => { if (g.u[n]) gl[`uniform${v.length}f`](g.u[n], ...v); };
      set('uSize', W, H); set('uPx', scale); set('uEve', evening); set('uWear', wear ? 1 : 0); set('uWet', wet); set('uCam', ...look.c); set('uLens', look.f, look.sin, look.cos); set('uMid', ...look.m); set('uCorner', corner); set('uLamp', shelf[0], H * 0.24);
      if (look.wide) { set('uPane', corner + 0.16 * size); set('uSunny', ...win, 0.87 * size, 0.47 * size); } else { set('uPane', W + 2); set('uSunny', 5.6, H * 0.08, 3.1, 2.4); }
      return set;
    };
    const list = (name, v) => { if (v.length) gl.uniform4fv(wall.u[name], v.flat()); };
    const turn = lid.style.transform; lid.style.transform = 'none'; const words = letters(sign, sign.getBoundingClientRect(), scale * 1.5); lid.style.transform = turn; // read off while it's flat
    const set = common(wall); load(paint, words);
    gl.uniform4fv(wall.u.uSign, flat(sign)); list('uBox', boxes); list('uShelf', rows); list('uPlaque', plaques); gl.uniform3i(wall.u.uCount, boxes.length, rows.length, plaques.length);
    gl.uniform3fv(wall.u.uSide, cards.flatMap(c => getComputedStyle(c).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(v => (v / 255) ** 2.2)));
    set('uDeep', deep); gl.uniform3fv(wall.u.uOut, look.out.slice(0, BOXES).flat()); set('uWeb', ...look.web); set('uFloor', look.floor);
    const post = flat(sign), left = look.c[0] + look.c[2] * Math.tan(Math.atan(look.sin / look.cos) - Math.atan(W / 2 / look.f)); // the wall runs off the picture here
    const gap = cells[0][0] - cells[0][2] - 0.22 - left, big = Math.min(0.60 * b, gap * 0.56), across = 0.95 * big, darts = [left + Math.max(gap * 0.5, across * 0.94), Math.max(across + 0.3, (post[1] + boxes[0][1]) / 2), big]; // on the empty wall beside the boxes
    // The electric fire stands on the floor just past the last button, and is on in the colder half of the year.
    const now = Village.season(), cold = now === 'autumn' || now === 'winter' ? 1 : 0, s = Math.min(W * 0.110, (look.floor - look.c[1]) * 0.37), wide_ = 0.68 * s, off = 0.62 + left_.heater[0], past = Math.max(...plaques.map(p => seen(p[0] + p[2], p[1], 0.07)[0])) + 0.12;
    let fire = 0; if (look.wide) { fire = look.c[0]; while (fire < corner - wide_ && seen(fire - 0.56 * wide_, look.floor, off * wide_)[0] < past) fire += 0.05; }
    set('uHeat', fire, look.floor - 0.55 * wide_, (off + 0.10) * wide_, look.wide ? cold : 0);
    set('uDarts', ...(look.wide ? darts : [-99, -99, 1])); gl.uniform1i(wall.u.uLitter, 1); gl.activeTexture(gl.TEXTURE1);
    const spot = look.wide ? [W, H, corner, look.floor].map(v => v.toFixed(2)).join() : 'none'; if (littered !== spot) { // it's laid out to suit how much floor we can see
      const c = look.wide ? Litter.paint(onFloor) : document.createElement('canvas'), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); littered = spot;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(litter ??= gl.createTexture(), c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    gl.bindTexture(gl.TEXTURE_2D, litter); gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    [[-1, -3], [3, -1], [-3, 1], [1, 3]].forEach(([x, y], i) => { const e = 0.00125 / scale; gl.blendColor(0, 0, 0, 1 / (i + 1)); set('uNudge', x * e, y * e); gl.uniform4f(wall.u.uArea, 0, 0, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); // four looks, a quarter of a dot apart, for smooth edges
    room.classList.add('painted');
    // ---- the things hanging up and standing about ----
    if (!pictures || pinned !== wear) load(pictures ??= gl.createTexture(), Furnishings.art(pinned = wear));
    if (look.wide && !pack) { const c = Furnishings.patience(), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(pack = gl.createTexture(), c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 16); }
    if (look.wide && (!view || painted !== now)) load(view ??= gl.createTexture(), Village.paint(painted = now)); // what's outside
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let all_ = true;
    // x and y are on the wall it's on. `area` is how far it and its shadow reach: left, top, right, bottom and out, in the thing's own size.
    const place = (name, side, x, y, size, area, more) => {
      const g = things[name]; if (!check(g)) { all_ = false; return; }
      const set = common(g); gl.bindTexture(gl.TEXTURE_2D, name === 'window' ? view : name === 'table' ? pack : pictures); set('uAt', x, y, size); set('uFrom', area[4]); set('uStand', { shelf: 0.85, table: 5, heater: 5 }[name] || 0); gl.uniform1i(g.u.uSideOn, side ? 1 : 0); more?.(set);
      const ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = x + area[i & 1 ? 2 : 0] * size, v = y + area[i & 2 ? 3 : 1] * size, o = i & 4 ? area[4] * size : 0; return side ? seen(corner - o, v, a) : seen(a, v, o); });
      const [l, r] = [Math.min, Math.max].map(f => f(...ends.map(e => e[0]))), t = Math.max(0, Math.min(...ends.map(e => e[1]))), e = Math.min(H, Math.max(...ends.map(e => e[1]))), n = Math.ceil((e - t) / 1.2);
      for (let k = 0; k < n; k++) { gl.uniform4f(g.u.uArea, Math.max(0, l), t + (e - t) * k / n, Math.min(W, r), t + (e - t) * (k + 1) / n); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } // a piece at a time, to go easy on slower graphics
    };
    if (!all('.later')[0].matches('.alone')) place('shelf', false, end[0], end[1] + end[3], Math.min(1.15, end[2] / 1.36), [-1.8, -0.95, 1.5, 0.05, 0.85], set => set('uCube', ...left_.cube));
    if (!look.wide) Weather.place(null);
    // The big things are sized against the game boxes, as if those were about 38 cm wide, and run off the edge of the picture if need be.
    if (look.wide) {
      place('window', true, ...win, size, [-1.09, -0.67, 1.09, 0.69, 0.22], set => {
        const g = [[-0.81, -0.41], [0.81, -0.41], [-0.81, 0.41], [0.81, 0.41]].map(([a, v]) => seen(corner + 0.15 * size, win[1] + v * size, win[0] + a * size)), x = g.map(p => p[0]), y = g.map(p => p[1]), l = Math.min(...x), r = Math.max(...x), t = Math.min(...y), e = Math.max(...y);
        const k = Math.min(740 / (e - t), 1180 / (r - l)), start = Math.min(105, 1190 - k * (r - l)); set('uView', l - start / k, e - 752 / k, k / 1200, k / 760); // the village is a long way off, so it isn't slanted like the glass is
      });
      Weather.place([[0.802, 0.402, -0.149], [0.868, 0.468, 0.058]].map(([a, v, out_]) => [[-a, -v], [a, -v], [a, v], [-a, v]].map(([a, v]) => seen(corner - out_ * size, win[1] + v * size, win[0] + a * size).map(n => n * UNIT))));
      // The table goes under the window, as near as it can be without anything on it running off the picture.
      const spot = (x, y, z, at) => seen(corner - z * s, look.floor - y * s, at + x * s);
      // It starts in the middle of the window, and is moved along until it isn't behind a box, a label or a button.
      const full = [...all('.gameSlot').map(flat).map(c => [c[0], c[1] + 0.35, c[2], c[3] + 0.35, deep]), ...plaques.map(c => [...c, 0.07])].map(c => [seen(c[0] + c[2], c[1], c[4])[0], seen(c[0] + c[2], c[1] + c[3], c[4])[1]]); // the bottom right corner of each
      const hides = at => [[-1, 1.36, 2.12], [1, 1.36, 2.12]].some(p => { const [x, y] = spot(...p, at); return full.some(([r, b]) => x < r + 0.12 && y < b + 0.05); });
      let z = Math.min(win[0], far - 1.2 * s); for (let i = 0; i < 24 && hides(z); i++) z += 0.1 * s;
      place('heater', false, fire, look.floor, wide_, [-0.95, -1.05, 1.75, 0.10, 1.20], set => set('uFire', off, left_.heater[1], cold));
      place('table', true, z, look.floor, s, [-1.1, -1.70, 1.62, 0.05, 2.25], set => { set('uMug', ...left_.mug); set('uPack', ...left_.pack); set('uCase', ...left_.box); set('uStool', ...left_.stool); });
      place('darts', false, ...darts, [-1.5, -1.05, 1.05, 1.5, 0.85], () => { const { u } = things.darts; gl.uniform3fv(u.uDart, left_.darts.flatMap(d => [...d, 0.10])); gl.uniform3fv(u.uTilt, left_.tilt.flat()); });
    }
    return all_ || later();
  }
  function later() { // looks again when there's more ready to draw
    if (waiting) return; waiting = true; const left = () => Object.values(things).filter(g => !check(g)).length, had = left();
    const look = () => { if (room.offsetWidth && left() === had) requestAnimationFrame(look); else draw(); }; requestAnimationFrame(look);
  }
  function redraw() { if (!waiting && gl) { waiting = true; requestAnimationFrame(draw); } }

  return {
    init, redraw, draw,
    setEvening(v) { evening = v; room?.style.setProperty('--eve', v); Spider.setEvening(v); Weather.setEvening(v); redraw(); },
    setWear(on) { wear = on; room?.classList.toggle('worn', on); redraw(); },
  };
})();
