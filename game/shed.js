// Draws the inside of the shed behind the list of games: two plank walls and the corner between them, the painted
// sign, the shelves the games stand on, and the things from furnishings.js. We're looking at the corner from a slight
// angle. The page lays everything out flat on the main wall; this works out where that wall goes when it's turned,
// turns the page to match, and paints the room around it. It's a still picture, only drawn again when something
// changes. In a narrow window the wall faces us squarely instead, so that the games stay big enough to read.
//
// Darts and Klondike are played in here too, on the dartboard and the card table. The view moves in to them, and what
// moves while you play (the darts, the chalk and the cards) is drawn over this picture by closeup.js.
//
// Places in the room are in units: x along the main wall, y downwards, and z out from it. The side wall is at
// x = uCorner, and what's on it is measured by z and y.
//
// The graphics driver has to build these shaders afresh each time the game starts, and it copies out every
// function wherever it's called. So the big ones (timber, map) are called from one place each, which keeps it quick.
const Shed = (() => {
  let gl, canvas, room, lid, wall, things, paint, pictures, scrap = null, close_, chalk = null, pack, mat, papers, dial, litter, littered, view, painted, sill, cut, trimmings = null, evening = 0, wear = true, wet = 0, waiting = false;
  let near = null, moving = null, spot = null, stale = true, zoom = 1, aside = 0, frame_ = { W: 1, H: 1 }, pace = 1, cost = 0, glide = null, settling = 0; // near: what we've moved in to, as { name, region, tilt, wide }, or { name: 'out', view } for the games in table3d.js; moving: how far we've got, from 0 to 1; spot: where everything is; zoom, aside and frame_: how big the shed is in the window, how far across it the picture starts, and how much of it that shows (see fit()); pace: the picture's sharpness on the way, less than 1 so that the graphics can keep up; cost: how many milliseconds a million dots take to paint; glide: the view's changing, once we're there; settling: the window's just changed size
  const shown = { darts: null, chalk: null, game: null, barrels: 'steel', frame: 'pine', out: 'klondike', table: 'green', tablewood: 'mahogany', back: 'red' }; // out: which game is on the table
  let dealt_ = null, laid = null; // what's on the dartboard and the table, and what they're made of
  const left_ = Furnishings.left, untidy = new Map(), any = (a, b) => a + Math.random() * (b - a); // untidy: how each game's box was put back
  const UNIT = 100, POST = '0.42', MOST = 8, BOXES = 40; // 1 unit is 100 page pixels; the most shelves or plaques, and game boxes

  // While anything's on the move the picture's a little less sharp, so that there's a new one every time the screen wants one. Nobody can see the difference until it stops.
  const quick = () => moving !== null || !!glide || !!settling || sliding; let sliding = false;
  function measure() { // how long it takes, found out once while nothing much is going on
    if (cost || near || !gl || moving !== null || document.hidden) return; const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); cost = (performance.now() - t) / (canvas.width * canvas.height / 1e6); boardUp(); Closeup.warm(); clockIn(); // and the other things that'll be wanted are got ready, so there's no wait for them later
  }
  function boardUp() { if (!close_ || close_.wear !== wear) { load(close_ ??= gl.createTexture(), Furnishings.art(wear, 2048)); close_.wear = wear; } } // the dartboard, sharp enough to stand right in front of
  // How often the screen wants a new picture, in milliseconds. A very fast screen gets one every other time: half as many that are never late look much smoother than all of them with some missing.
  let beat = 16.7; const fast = () => beat < 6.5, budget = () => Math.min(6, (fast() ? 2 : 1) * beat * 0.55);
  function clockIn() { const gaps = []; let last = 0; const look = now => { if (last) gaps.push(now - last); last = now; if (gaps.length < 24) return requestAnimationFrame(look); const mid = gaps.sort((a, b) => a - b)[8]; if (mid > 2) beat = Math.min(16.7, mid); }; requestAnimationFrame(look); }
  const paceFor = () => { const dots = Math.min(9, frame_.W * frame_.H * (UNIT * zoom * devicePixelRatio) ** 2 / 1e6); return Math.max(0.35, Math.min(1, Math.sqrt(budget() / ((cost || 4) * dots)))); };

  const COMMON = `#version 300 es
precision highp float;
uniform vec2 uSize;   // the whole picture, in units; y runs downwards
uniform vec3 uCam;    // where we're looking from
uniform float uLens;  // how long the lens is
uniform mat3 uWay;    // which way is across, down and ahead
uniform vec2 uMid;    // the middle of the view, in the picture
uniform float uCorner, uPane; // where the side wall is, and the glass the sun comes in by
uniform vec4 uSunny;  // the window: its middle (z and y) and half its size
uniform vec2 uLamp;   // the middle of the light it gives the room
uniform vec3 uShade;  // and where it hangs, over the card table
uniform float uPx, uEve, uWear, uWet; // uWet: 1 when it's raining outside, and -1 when it's snowing
uniform sampler2D uRough; // a picture of noise(), for the marks of wear: much quicker to get ready than working it out
out vec4 o;
const vec3 SUN = normalize(vec3(0.62, -0.50, 0.70)), LAMP = normalize(vec3(-0.40, -0.72, 0.86)); // towards the light
vec3 ray(vec2 p) { return normalize(uWay * vec3(p - uMid, uLens)); }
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
  vec3 e = w - uShade; float pool = 0.34 * exp(-dot(e.xz, e.xz) * 0.10) * step(0.0, e.y);
  return mix(sun, 0.16 + 1.02 * exp(-dot(d, d) * 0.040 * clamp(230.0 / (uSize.x * uSize.x), 0.35, 1.0)) + pool, uEve);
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
uniform vec4 uOut[${BOXES}]; // how far out it comes, the sine and cosine of how far it's turned, and how far it's being pulled off the shelf
uniform vec4 uKnock[${BOXES}]; // how much of each corner's been knocked off, clockwise from the top left
uniform vec4 uHeat;   // the electric fire: where it is, and how bright
uniform vec4 uCandle; // the candle in the pumpkin: where it is, and how bright
uniform vec4 uBy;     // how big one of the pumpkin's units is, which way the table under it's turned, and which way it's looking
uniform float uDeep;  // and how far the shelves do
uniform vec3 uWeb;    // the corner the cobweb's in, and which way it spreads
uniform float uFloor;
uniform ivec3 uCount;
uniform sampler2D uPaint, uLitter; // the words on the sign, and what's on the floor
uniform vec3 uDarts;  // the dartboard: its middle and how big it is
uniform vec4 uPaper[${Pinups.MOST}], uHung[${Pinups.MOST}]; uniform int uPapers; uniform sampler2D uPins; // what's pinned up: the middle and half the size, then which way up it is (as a cosine and a sine), which picture, and whether it's on the side wall
uniform vec4 uCord; // the flex of the tree's lights: where it leaves the tree, where it gets to the socket, and how thick it is
uniform vec4 uRug; uniform vec2 uRugSize; uniform sampler2D uMat; // the rug: its middle, which way it lies, and half its size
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
bool crate(vec4 k, vec4 u, vec4 off) { // a game's box, which turns about the middle of its front
  mat3 t = mat3(u.z, 0.0, u.y, 0.0, 1.0, 0.0, -u.y, 0.0, u.z); float was = T; vec3 n_ = n, own_ = own; if (!hit(t * (uCam - vec3(k.xy, u.x)), t * rd, vec3(-k.zw, 0.10 + u.w - u.x), vec3(k.zw, 0.0))) return false;
  if (uWear > 0.0 && own.z > -0.06) { vec2 e = k.zw - abs(own.xy); float c = own.y < 0.0 ? own.x < 0.0 ? off.x : off.y : own.x < 0.0 ? off.w : off.z; if (e.x + e.y < c * 1.08) { T = was; n = n_; own = own_; return false; } }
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
  for (int i = 0; i < uCount.x; i++) { vec4 k = uBox[i]; if (crate(k, uOut[i], uKnock[i])) { b = k; which = i; kind = 9; } }
  vec3 w = uCam + rd * T; vec2 p = w.xy; bool front = n.z > 0.5; float sign_ = rect(p, uSign, 0.05);
  if (kind == 0) for (int i = 0; i < uCount.y; i++) { vec4 k = uShelf[i]; float strap = abs(abs(p.x - k.x) - k.z * 0.80); if (strap < 0.085 && p.y > k.y && p.y < k.y + k.w + 0.62 - 7.0 * strap * strap) { b = k; which = i; kind = 4; } }
  vec3 tx = vec3(1.0, 0.0, 0.0), ty = vec3(0.0, 1.0, 0.0), sx = tx, sy = ty; // which way p runs, and which way is across and down the picture
  if (abs(n.x) > 0.5) { tx = sx = vec3(0.0, 0.0, 1.0); p = vec2(w.z, w.y); } else if (abs(n.y) > 0.5) { sy = vec3(0.0, 0.0, 1.0); ty = sy; p = vec2(w.x, w.z); }
  vec4 litter = texture(uLitter, vec2(1.0 + (w.x - uCorner) / ${Litter.WIDE}.0, w.z / ${Litter.DEEP}.0));
  vec2 flat_ = kind == 6 ? w.zy : w.xy, across_ = dFdx(flat_), down_ = dFdy(flat_), mat_ = vec2(dot(w.xz - uRug.xy, uRug.zw), dot(w.xz - uRug.xy, vec2(-uRug.w, uRug.z))) / uRugSize, matX = dFdx(mat_), matY = dFdy(mat_); float zPx = fwidth(w.z);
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
    base = uSide[which]; float d = 1.0 + own.z / (uOut[which].x - uOut[which].w - 0.10); shine = 0.5;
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
      if (max(abs(mat_.x), abs(mat_.y)) < 1.08) {
        vec4 r = textureGrad(uMat, mat_ * 0.5 + 0.5, matX * 0.5, matY * 0.5); r *= step(max(abs(mat_.x), abs(mat_.y)), 1.0); vec2 e = (abs(mat_) - vec2(0.94, 1.0)) * uRugSize; ao *= 1.0 - 0.60 * (1.0 - r.a) * exp(-max(length(max(e, 0.0)), 0.0) * 14.0);
        base = mix(base, pow(r.rgb / max(r.a, 0.01), vec3(2.2)) * 0.95, r.a); relief = mix(relief, dot(r.rgb, vec3(0.4)), r.a); N.xy += (vec2(rough(w.xz * 1.1 + 3.0), rough(w.xz * 1.1 + 31.0)) - 0.5) * mix(0.25, 0.80, uWear) * r.a; // it never lies quite flat
      }
      if (uCord.z > -90.0) { // the flex of the tree's lights
        float r = 0.012 * uCord.w; vec3 at = w - rd * (r / rd.y); // it's a round cord, not a painted line: this is where we look through the height of its middle
        float t = clamp((at.x - uCord.x) / 1.3, 0.0, 1.0), rise = uCord.y - 0.10 * uCord.w, fade_ = smoothstep(0.0, 0.5, uCord.z - at.x), z = uCord.y - rise * t * t * (3.0 - 2.0 * t) + 0.035 * sin(at.x * 2.3) * t * fade_, slope = -rise * 6.0 * t * (1.0 - t) / 1.3 + 0.0805 * cos(at.x * 2.3) * t * fade_;
        vec2 go = normalize(vec2(1.0, slope)); float gap = (at.z - z) * go.x, over = dot(rd.xz, vec2(-go.y, go.x)), d = gap * rd.y / sqrt(rd.y * rd.y + over * over), on = step(uCord.x, at.x) * step(at.x, uCord.z), e = fwidth(d);
        float level = (w.z - z) * go.x; ao *= 1.0 - 0.50 * smoothstep(3.5 * r, 0.3 * r, abs(level - 0.6 * r)) * on; float in_ = smoothstep(r + e * 0.6, r - e * 0.6, abs(d)) * on; base = mix(base, vec3(0.014) * (0.75 + 0.75 * smoothstep(r, -r, d)), in_); relief *= 1.0 - in_;
      }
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
  if (kind == 0 || kind == 6) { // posters and notes
    vec2 k = vec2(${Pinups.COLS}.0, ${Pinups.ROWS}.0), at_ = vec2(0.0), gx = at_, gy = at_, lift = at_, d = at_; float on = 0.0;
    for (int i = 0; i < uPapers; i++) {
      vec4 b = uPaper[i], h = uHung[i]; if ((h.w > 0.5) != (kind == 6)) continue; mat2 t = mat2(h.x, -h.y, h.y, h.x); vec2 e = t * (flat_ - b.xy) / b.zw; if (max(abs(e.x), abs(e.y)) > 1.0) continue;
      on = 1.0; d = e; at_ = (vec2(mod(h.z, k.x), floor(h.z / k.x)) + e * 0.5 + 0.5) / k; gx = t * across_ / b.zw * 0.5 / k; gy = t * down_ / b.zw * 0.5 / k; lift = t * ((kind == 6 ? vec2(L.z, L.y) / -L.x : L.xy / L.z) * 0.028) / b.zw * 0.5 / k;
    }
    if (on > 0.5) {
      vec4 c = textureGrad(uPins, at_, gx, gy); float a = c.a, below = textureLod(uPins, at_ + lift, 3.0).a; base *= 1.0 - 0.55 * below * (1.0 - a); base = mix(base, pow(c.rgb / max(a, 0.01), vec3(2.2)) * 0.96, a);
      relief = mix(relief, 0.12 * rough(flat_ * 40.0) * uWear, a); N = mix(N, vec3(0.20 * d.x * abs(d.x), 0.24 * smoothstep(0.1, 1.0, d.y), 1.0) * vec3(vec2(0.4 + 0.6 * uWear), 1.0), a); ao = mix(ao, max(ao, 0.92), a); shine = mix(shine, 0.12, a); if (a > 0.5) pin = vec2(9.0);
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
  if (uCandle.w > 0.0) { // its light on the wall and the floor, which dies away before it gets to the shelves, and the shadow of the table it's on
    vec3 to = (uCandle.xyz - w) / uBy.x; float far = length(to), ends = max(1.0 - far * far / 1.56, 0.0);
    if (ends > 0.0) { float f = min(0.29 / max(-to.y, 0.001), 1.0); vec2 q = -to.xz * f; q = vec2(q.x * cos(uBy.y) - q.y * sin(uBy.y), q.x * sin(uBy.y) + q.y * cos(uBy.y)); float open_ = mix(1.0, smoothstep(-0.13, 0.12, max(abs(q.x), abs(q.y)) - 0.43), smoothstep(0.24, 0.40, -to.y));
      c += base * vec3(1.0, 0.36, 0.065) * uCandle.w * mix(0.55, 1.0, uEve) * ends * ends * (0.10 + 0.90 * open_) * (0.35 + 0.65 * max(dot(face, to / far), 0.0)) * (0.75 + 0.25 * dot(-to / far, vec3(sin(uBy.z), 0.0, cos(uBy.z)))) * 2.3 / (0.30 + far * far); }
  }
  c += dust * (0.35 + l) * mix(vec3(1.0), vec3(1.0, 0.75, 0.5), uEve);
  vec2 v = (vP / uSize - 0.5) * 2.0; c *= 1.0 - 0.30 * smoothstep(0.45, 1.35, length(v * vec2(0.85, 0.9)));
  o = vec4(finish(c) + (h21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

  // ---- setting up: the shaders are built in the background, so the window isn't held up ----
  function program(fs, vs = VS) {
    const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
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
      if (gl && room.offsetWidth && canvas.width && look?.wide && !waiting && !near) { old.width = canvas.width; old.height = canvas.height; old.className = 'was'; old.style.cssText = canvas.style.cssText; old.getContext('2d').drawImage(canvas, 0, 0); canvas.after(old); setTimeout(() => old.remove(), 8000); }
      wet = v; redraw(); requestAnimationFrame(() => requestAnimationFrame(() => old.classList.add('gone'))); });
    for (const s of slots) BoxWear.dress(s.querySelector('.gameCard'), s.dataset.box); reach();
    room.classList.add('turned'); build(); tick(); seer = new ResizeObserver(() => { fit(); stale = true; if (canvas.width && room.offsetWidth && moving === null) { if (!settling) pace = paceFor(); clearTimeout(settling); settling = setTimeout(() => { settling = 0; stale = true; redraw(); }, 160); } if (room.offsetWidth && moving === null) { survey(); turnPage(sight()); } redraw(); }); seer.observe(room.parentElement);
  }
  function build() {
    wall = program(WALL); cut = program(CUT, STANDING); trimmings = plant = null; greeting = null; toy = room.querySelector('#toys'); if (!flame) { flame = document.createElement('canvas'); flame.id = 'flame'; flame.hidden = true; flame.setAttribute('aria-hidden', 'true'); canvas.after(flame); } outKey = lightKey = ''; paint = gl.createTexture(); pictures = scrap = close_ = chalk = pack = mat = papers = dial = laid = view = sill = litter = littered = null; grain();
    things = Object.fromEntries(['darts', 'window', 'table', 'shelf', 'heater', 'bin', 'clock', 'lamp'].map(k => [k, program(COMMON + Furnishings[k])]));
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
  // Everything on the page is laid out flat first, then turned. `look` is the usual view and the shape of the room: c is where
  // we're looking from, f how long the lens is, yaw and pitch how far we've turned, and m the middle of the view, all in units.
  let look;
  const flat = n => { let x = 0, y = 0; for (let e = n; e && e !== room; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [(x + n.offsetWidth / 2) / UNIT, (y + n.offsetHeight / 2) / UNIT, n.offsetWidth / 2 / UNIT, n.offsetHeight / 2 / UNIT]; };
  function facing(v) { const s = Math.sin(v.yaw), k = Math.cos(v.yaw), a = Math.sin(v.pitch), b = Math.cos(v.pitch); return Object.assign(v, { right: [k, 0, s], down: [-s * a, b, k * a], ahead: [s * b, a, -k * b] }); }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // The shed's always laid out for the same big screen, FULL, and the whole of it is made to fit the window. So nothing moves when the window changes size. A window that's a different shape shows a bit more of the walls, or of the floor.
  // In a very tall window that would leave the shed tiny, so then it's bigger and the sides run off the edges, the right more than the left, as the games come first. The same happens in a very small one, where nobody could read it.
  const FULL = { w: 2560, h: 1440, tall: 1.35, least: 0.5, games: 1400, from: 330 }; let seer = null; // games: how wide the shelves are, and from: where they start
  function fit() {
    const { clientWidth: w, clientHeight: h } = room.parentElement; if (!w || !h) return; zoom = Math.max(Math.min(w / FULL.w, h / FULL.h), h / FULL.h / FULL.tall, Math.min(FULL.least, w / FULL.games));
    frame_ = { W: w / zoom / UNIT, H: h / zoom / UNIT }; const lost = FULL.w - w / zoom; aside = lost > 0 ? Math.min(lost / 2, FULL.from) : lost / 2; room.style.transform = `translateX(${-aside * zoom}px) scale(${zoom})`;
  }
  function arrange() {
    const wide = true;
    const note = all('.later')[0], last = all('.gameSlot').at(-1); note.classList.remove('alone'); note.classList.toggle('alone', note.offsetTop >= last.offsetTop + last.offsetHeight); // it comes down if it would need a shelf to itself
    const W = room.offsetWidth / UNIT, H = room.offsetHeight / UNIT, l = flat(lid), b = flat(all('.gameSlot')[0]), most = Math.min(1.2, 0.68 * b[2]), deep = 0.28 + most; // the shelf is a bit deeper than the boxes
    const turn = wide ? 0.384 : 0, sin = Math.sin(turn), cos = Math.cos(turn), f = wide ? W * 1.18 : Math.max(W * 3, 40), eye = wide ? Math.min(H * 0.42, b[1] + b[3] - 0.5) : H * 0.42;
    look = { wide, sin, cos, f, yaw: turn, pitch: 0, m: [W / 2, eye], W, H, deep, corner: 1e4, floor: 1e4 };
    if (wide) { // the games start a little way in from the left, and the corner is about two thirds of the way across
      const bend = s => Math.tan(turn + Math.atan((s - 0.5) * W / f)), from = l[0] - l[2], corner = l[0] + l[2] + 0.84, end = 0.155 + 0.51 * Math.min(1, 1.95 * H / W), d = (corner - from) / (bend(end) - bend(0.155)); // less in a very wide window, or the lower shelf wouldn't fit
      look.c = [corner - d * bend(end), eye, d]; look.corner = corner;
    } else look.c = [W / 2, eye, f];
    facing(look); const away = (look.corner - look.c[0]) * sin + look.c[2] * cos; // how far off the corner is
    if (wide) look.floor = Math.max(eye + (0.845 * H - eye) * away / f, Math.max(...all('.ticket').map(flat).map(p => p[1] + p[3])) + 0.75);
    look.web = wide ? [look.corner - Number(POST), eye - eye * away / f, -1] : [0, 0, 1];
    look.cards = all('button.gameCard'); look.out = look.cards.map(c => { const k = untidy.get(c.closest('.gameSlot')), out = 0.10 + most * (1.04 - k.in); c.parentElement.style.setProperty('--front', (out + pulled(c) * PULL) * UNIT + 'px'); return [out, Math.sin(k.turn), Math.cos(k.turn)]; });
    room.style.setProperty('--lip', deep * UNIT + 1 + 'px'); look.lid = [l[0] - l[2], l[1] - l[3]];
    const web = room.querySelector('#spider'); web.style.left = ((wide ? look.web[0] * UNIT - 480 : 0) - look.lid[0] * UNIT) + 'px'; web.style.top = (look.web[1] - look.lid[1]) * UNIT + 'px';
  }
  const plaqued = () => all('nav button').filter(b => b.offsetWidth);
  // Turns something flat on the page to where it belongs in the room: `from` is where its top left corner goes, and x, y and z which way and how far each of its own pixels goes.
  function turned(el, at, from, x, y, z, v) {
    const u = UNIT, r = from.map((k, i) => k * u - v.c[i] * u), F = v.f * u, mx = v.m[0] * u + aside - at[0] * u, my = (v.m[1] - at[1]) * u, col = k => { const d = dot(v.ahead, k); return [mx * d + F * dot(v.right, k), my * d + F * dot(v.down, k), 0, d]; }, o = col(r); o[2] = 1000;
    el.style.transform = `matrix3d(${[...col(x), ...col(y), ...col(z), ...o].map(k => (k / F).toFixed(9)).join()})`;
  }
  function turnPage(v) {
    turned(lid, look.lid, [...look.lid, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], v); if (!look.wide) return;
    const { darts: [dx, dy, big], z, s } = spot, corner = look.corner, size = el => { const p = flat(el); return [p[0] - p[2], p[1] - p[3]]; }, on = (x, y, z_) => [corner - (Furnishings.BACK - x) * s, look.floor - (y + Furnishings.TOP) * s, z + z_ * s];
    const b = all('#playDarts')[0], t = all('#playKlondike')[0];
    const r = 1.9 * big * UNIT / b.offsetWidth; turned(b, size(b), [dx - 0.95 * big, dy - 0.95 * big, 0.20 * big], [r, 0, 0], [0, r, 0], [0, 0, 1], v);
    for (const [id, p] of [['#playPack', left_.sill], ['#playPad', left_.pad], ['#playHanoi', left_.tower]]) { const d = all(id)[0]; if (p === left_.tower && (d.hidden = shown.out === 'hanoi')) continue; const { hw, hh, hd, across: a, up, out } = p, w = spot.size * 2 * hw * UNIT / d.offsetWidth, h = spot.size * 2 * hh * UNIT / d.offsetHeight, room_ = ([x, y, z_], k) => [-z_ * k, -y * k, x * k]; turned(d, size(d), onSill(p, -hw, 2 * hh, 2 * hd), room_(a, w), room_(up, -h), room_(out, 1), v); }
    const { hx, hz, half, rim } = CARDTABLE, X = hx + half, Z = hz + half; turned(t, size(t), on(-X, rim, -Z), [2 * X * s * UNIT / t.offsetWidth, 0, 0], [0, 0, 2 * Z * s * UNIT / t.offsetHeight], [0, -1, 0], v);
    // The game that's on it can be clicked as well, wherever it stands up above the table: that's the outline of its corners.
    const g = all('#playOut')[0], pts = !shown.out || shown.out === 'klondike' || near ? [] : Table3D.corners.flatMap(([x, y, z_]) => [[x, y, z_], [x, TABLE_Y, z_]]).map(p => seen(...fromGame(p), v)).filter(p => p[2] > 0.1).sort((a, b) => a[0] - b[0] || a[1] - b[1]); g.hidden = pts.length < 3; if (g.hidden) return;
    const rim_ = list => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, hull = [...rim_(pts), ...rim_(pts.reverse())];
    const L = Math.min(...hull.map(p => p[0])), T = Math.min(...hull.map(p => p[1])), R = Math.max(...hull.map(p => p[0])), B = Math.max(...hull.map(p => p[1])); Object.assign(g.style, { left: L * UNIT + aside + 'px', top: T * UNIT + 'px', width: (R - L) * UNIT + 'px', height: (B - T) * UNIT + 'px', clipPath: `polygon(${hull.map(p => `${((p[0] - L) * UNIT).toFixed(1)}px ${((p[1] - T) * UNIT).toFixed(1)}px`)})` });
  }
  // A place on the pack of cards or the pad that's leaning on the windowsill: across from its middle, up from its foot and out from its back.
  function onSill(thing, x, y, z) { const { at, across, up, out } = thing, { win, size } = spot, p = at.map((v, i) => v + across[i] * x + up[i] * y + out[i] * z); return [look.corner - p[2] * size, win[1] - p[1] * size, win[0] + p[0] * size]; }
  // Where a place in the room is in the picture, and how far off it is.
  function seen(x, y, z, v = look) { const p = [x - v.c[0], y - v.c[1], z - v.c[2]], d = dot(v.ahead, p); return [v.m[0] + v.f * dot(v.right, p) / d, v.m[1] + v.f * dot(v.down, p) / d, d]; }
  // The place on the floor that's at some spot in the picture, for litter.js.
  function onFloor(u, v) {
    const { c, f, sin, cos, m, W, H, corner, floor } = look, X = u * W, edge = X < seen(corner, floor, 0)[0] ? ground(X, true) : ground(X, false), Y = Math.min(edge, H - 0.2) + v * Math.max(H - edge, 0.2), k = (X - m[0]) / f, d = (floor - c[1]) * f / (Y - m[1]);
    return [c[0] + d * (sin + k * cos) - corner + Litter.WIDE, c[2] + d * (k * sin - cos)];
  }
  function ground(X, main) { // how far down the picture the floor starts there
    const { corner, floor } = look, a = seen(corner, floor, 0), b = main ? seen(corner - 4, floor, 0) : seen(corner, floor, 2); return a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0]);
  }
  // And the other way about: what's at some place in the picture, that far out from the main wall.
  function unseen(X, Y, z = 0) { const { c, f, m, right, down, ahead } = look, r = [0, 1, 2].map(i => right[i] * (X - m[0]) + down[i] * (Y - m[1]) + ahead[i] * f), t = (z - c[2]) / r[2]; return [c[0] + r[0] * t, c[1] + r[1] * t]; }
  const along = s => { const { c, f, sin, cos, m, corner } = look, k = (s - m[0]) / f, u = corner - c[0]; return c[2] - u * (cos - k * sin) / (sin + k * cos); }; // how far along the side wall an upright line in the picture is

  // ---- what's where ---- Read off the page, and only done again when it changes.
  function survey() {
    arrange(); const { W, H, corner, wide } = look;
    const cards = all('button.gameCard').slice(0, BOXES), boxes = cards.map(c => { const slot = c.closest('.gameSlot'), b = flat(slot), half = 0.88 * b[2]; return [b[0] + untidy.get(slot).shift, b[1] - b[3] + half, half, half]; }), cells = all('.gameSlot, .later:not(.alone)').map(flat), plaques = plaqued().map(flat), shelf = flat(all('.shelf')[0]), sign = flat(all('.sign')[0]), end = cells.at(-1), b = cells[0][2] * 2; // b: the room for a box, which they more or less fill
    // One shelf under each row of games.
    const rows = [...new Set(cells.map(c => Math.round((c[1] + c[3]) * 20)))].map(y => [shelf[0], y / 20 + 0.13, shelf[2] + 0.30, 0.13]).slice(0, MOST);
    // The window, on the side wall: as big as fits in what we can see of it.
    const far = wide ? along(W) : 0; let size = wide ? Math.min(W * 0.195, (far - 1.30) / 2.08, H * 0.36) : 0, win = null;
    const left = look.c[0] + look.c[2] * Math.tan(look.yaw - Math.atan(W / 2 / look.f)); // the wall runs off the picture here
    const gap = cells[0][0] - cells[0][2] - 0.22 - left, big = Math.min(0.60 * b, gap * 0.56), across = 0.95 * big, darts = [left + Math.max(gap * 0.5, across * 0.94), Math.max(across + 0.3, (sign[1] + boxes[0][1]) / 2), big]; // on the empty wall beside the boxes
    // The electric fire stands on the floor just past the last button, and is on in the colder half of the year.
    const s = Math.min(W * 0.110, (look.floor - look.c[1]) * 0.37) * 0.88;
    const at_ = (x, y, z, at) => seen(corner - z * s, look.floor - y * s, at + x * s);
    const full = wide ? [...all('.gameSlot').map(flat).map(c => [c[0], c[1] + 0.35, c[2], c[3] + 0.35, look.deep]), ...plaques.map(c => [...c, 0.07])].map(c => [seen(c[0] + c[2], c[1], c[4])[0], seen(c[0] + c[2], c[1] + c[3], c[4])[1]]) : []; // the bottom right corner of each
    const hides = at => [[-1.14, 1.36, 2.27], [1.14, 1.36, 2.27]].some(p => { const [x, y] = at_(...p, at); return full.some(([r, b]) => x < r + 0.12 && y < b + 0.05); });
    // The middle of the table's in line with the middle of the window, so the window's right beside us when we sit down.
    let z = 0; if (wide) { win = [far - 0.24 - 1.04 * size, look.m[1] - (look.m[1] - 0.22) / (seen(corner, look.m[1] + 1, far)[1] - look.m[1]) + 0.63 * size]; z = win[0]; for (let i = 0; i < 24 && hides(z); i++) z += 0.1 * s; } // but never in front of a box, a label or a button
    const wide_ = 0.68 * s, off = 0.62 + left_.heater[0], metre = 1.77 * s;
    // The fire goes between the rug and the table.
    let fire = 0; if (wide) { const edge = Math.min(...[-1.14, 1.14].flatMap(x => [0.12, 2.42].map(y => at_(x, 1.3, y, z)[0])), at_(left_.stool2[1] - 0.42, 0.80, 1.27 - left_.stool2[0] + 0.42, z)[0]); fire = corner - 0.75 * wide_; while (fire > left + 2 && seen(fire + 0.56 * wide_, look.floor, off * wide_)[0] > edge - 0.10 - 0.25 * left_.heater[2]) fire -= 0.05; }
    // The lamp hangs over the middle of the card table, and we only see the bottom of its flex. The clock's above the window, which is lowered (or made smaller) to leave it room.
    const [lx, , lz] = [corner - Furnishings.BACK * s, 0, z], up_ = (x, z_, Y) => look.c[1] + (Y - look.m[1]) * seen(x, 0, z_)[2] / look.f, lamp = { size: 0.33 * s }, hang = z_ => { lamp.out = z_; lamp.x = wide ? seen(lx, 0, z_)[0] : 0; lamp.at = [lx, wide ? up_(lx, z_, H * Math.min(0.080, 0.72 / H)) : 0]; lamp.half = wide ? lamp.size * look.f / seen(lx, 0, z_)[2] : 0; }; hang(lz);
    const clock = { r: 0.165 * metre }; if (wide) {
      clock.z = win[0]; clock.y = up_(corner, clock.z + clock.r, 0) + 1.35 * clock.r; const foot = clock.y + 1.30 * clock.r;
      size = Math.min(size, (look.floor - 1.52 * s - foot) / 1.37); win = [win[0], Math.max(win[1], foot + 0.66 * size)]; // always over the middle of it, like the table
      for (let i = 0; i < 40 && seen(corner, 0, clock.z - clock.r)[0] < lamp.x + 1.12 * lamp.half; i++) hang(lamp.out - 0.025 * s); // if the lamp would be in front of the clock, it's hung a bit further along the table
    }
    // The rug's at the bottom left, far enough along to make way for the tree (it's a plant when it isn't December), and the walls have whatever there's room for.
    const { RUG } = Pinups, rug = { w: RUG.w * metre / 2, h: RUG.h * metre / 2, turn: RUG.turn }; const xmas = wide && Daylight.special() === 'christmas', tree = wide && [left + 0.37 * metre, 0.36 * metre]; rug.x = left + rug.w + (0.60 + RUG.x * 0.3) * metre; rug.x = Math.min(rug.x, fire - 0.66 * wide_ - 0.06 * metre - rug.w); rug.z = rug.h + (0.10 + RUG.z) * metre;
    // The basket's somewhere along the main wall, between the tree and the fire.
    const from_ = left + 0.92 * metre, hot = fire - 0.95 * wide_ - 0.12 * metre, to_ = hot - 0.45 * metre, bin = wide && to_ > from_ - 0.12 * metre && { x: from_ + Math.max(0, to_ - from_) * left_.bin[0], z: (0.17 + left_.bin[1]) / 0.30, h: 0.30 * metre }; // nothing that burns goes near the fire
    if (bin) { const missed = left_.bin[2 + 1]; bin.ball = bin.x + missed * bin.h > hot ? -Math.abs(missed) : missed; }
    let hung = []; if (wide) {
      const [dx, dy] = darts, top_ = x => look.c[1] - look.m[1] * seen(x, 0, 0)[2] / look.f + 0.08, boxTop = Math.min(...boxes.map(b => b[1] - b[3])) - 0.22, l = left + 0.10, sl = sign[0] - sign[2] - 0.16, sr = sign[0] + sign[2] + 0.18, post = corner - Number(POST) - 0.10, web = look.web[1], under = win[1] + 0.71 * size + 0.10, table = look.floor - 1.40 * s;
      const bare = [{ l, r: sl, t: top_(l), b: boxTop }, { l, r: sl, t: top_(l), b: boxTop }, { l, r: rows[0][0] - rows[0][2] - 0.14, t: dy, b: dy }, { l: sr, r: post, t: web + 1.45, b: boxTop }].map(z => ({ side: 0, ...z }));
      const sideOn = [{ l: Number(POST) + 0.14, r: Math.min(win[0] + 0.9 * size, far - 0.15), t: under, b: table + 0.02 * metre, most: 4 }].map(z => ({ side: 1, ...z }));
      hung = Pinups.hang([...bare, ...sideOn, ...sideOn], [...plaques.map(p => ({ side: 0, l: p[0] - p[2] - 0.12, r: p[0] + p[2] + 0.16, t: p[1] - p[3] - 0.10, b: p[1] + p[3] + 0.16 })), { side: 0, l: dx - 1.02 * big, r: dx + 1.02 * big, t: dy - 1.02 * big, b: dy + 1.02 * big }, { side: 0, l: dx - 2.7 * big, r: dx - 1.08 * big, t: dy - 1.05 * big, b: dy + 1.05 * big }], metre, { side: 1, l: Number(POST) + 0.05, r: win[0] - 1.09 * size, t: win[1] - 0.52 * size, b: win[1] + 0.62 * size }, !near); // the calendar's always on its hook to the left of the window
    }
    spot = { lamp, clock, rug, bin, tree, xmas, hung, boxes, cells, plaques, shelf, sign, end, rows, size, win, darts, s, metre, wide_, off, fire, z, sides: cards.flatMap(c => getComputedStyle(c).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(v => (v / 255) ** 2.2)) }; stale = false;
  }

  // ---- moving in ----
  // The view from close up: in front of the dartboard, or over the card table as you'd see it from the stool. `region` is the part of the window it has to fit in, in pixels.
  function nearView({ name, region, tilt = 0, wide = 0, view }) {
    const dot_ = UNIT * zoom; if (name === 'out') { // where the game that's out on the table is seen from, as table3d.js has it
      return facing({ c: fromGame(view.eye), yaw: 0, pitch: view.pitch, f: view.f / dot_, m: view.m.map(v => v / dot_), W: view.w / dot_, H: view.h / dot_ });
    }
    const r = { x: region.x / dot_, y: region.y / dot_, w: region.w / dot_, h: region.h / dot_ }, W = region.across / dot_, H = region.down / dot_, v = { f: W * 1.18, yaw: 0, pitch: 0, m: [0, 0], W, H };
    if (name === 'darts') { // 10.04 is the proper 2.37 m from the face of the board, as the outside of the double ring, 0.72 from the middle, is really 170 mm
      const [x, y, big] = spot.darts, l = -2.62 * big, w = 3.66 * big, d = Math.max(v.f / Math.min(r.w / w, r.h / (2.10 * big)), 10.04 * big), k = v.f / d; v.c = [x - 0.4 * big, y, 0.2 * big + d];
      v.m = [Math.max(W / 2, r.x - k * l) - k * 0.4 * big, Math.max(r.y + 1.05 * big * k, Math.min(H / 2, r.y + r.h - 1.05 * big * k))]; return facing(v); // the board's in the middle of the window, unless that would leave the slate out of the picture
    }
    v.pitch = 1.10 - 0.30 * tilt; facing(v); const mid = onTable([0, 0.04, 0]), pts = [[-0.90, -0.66], [0.90, -0.66], [-0.90, 0.775], [0.90, 0.775]].map(([x, z]) => onTable([x * (1 + 0.42 * wide), 0.04, z + (z < 0 ? -0.36 : 0.44) * wide]));
    const from = d => { v.c = mid.map((k, i) => k - v.ahead[i] * d); const p = pts.map(q => seen(...q, v)), [l, t] = [0, 1].map(i => Math.min(...p.map(q => q[i]))), [a, b] = [0, 1].map(i => Math.max(...p.map(q => q[i]))); return [a - l, b - t, (l + a) / 2, (t + b) / 2]; };
    let lo = spot.s * 1.2, hi = spot.s * 60; for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2, b = from(d); if (b[0] <= r.w && b[1] <= r.h) hi = d; else lo = d; }
    const b = from(hi); v.m = [r.x + r.w / 2 - b[2], r.y + r.h / 2 - b[3]]; return v;
  }
  function sight() { // the view just now
    const home = { c: look.c, yaw: look.yaw, pitch: 0, f: look.f, m: [look.m[0] - aside / UNIT, look.m[1]], ...frame_ }; if (!near) return facing(home);
    const to = nearView(near); if (moving === null) return to; const t = moving, e = t * t * (3 - 2 * t), mix = (a, b) => a + (b - a) * e; home.W = to.W; home.H = to.H;
    return facing({ c: home.c.map((k, i) => mix(k, to.c[i])), yaw: mix(home.yaw, to.yaw), pitch: mix(0, to.pitch), f: mix(home.f, to.f), m: home.m.map((k, i) => mix(k, to.m[i])), W: to.W, H: to.H });
  }
  const onTable = ([x, y, z]) => [look.corner - (Furnishings.BACK - x) * spot.s, look.floor - (y + Furnishings.TOP) * spot.s, spot.z + z * spot.s], onBoard = ([x, y, z]) => [spot.darts[0] + x * spot.darts[2], spot.darts[1] - y * spot.darts[2], z * spot.darts[2]];
  // The game that's out, unless it's Klondike, is drawn by table3d.js as if it were on this table. It's done again when anything on it, the light or the view changes.
  let flame = null, toy = null, outKey = '', lightKey = ''; const SUN = [0.62, -0.50, 0.70], LAMP = [-0.40, -0.72, 0.86], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, mixed = (a, b) => a.map((v, i) => v + (b[i] - v) * evening);
  function litAt([x, y, z]) { // lit(), in COMMON
    const { size, win } = spot, sun = unit(SUN), t = Math.max(look.corner + 0.16 * size - x, 0) / sun[0], k = 0.04 + 0.022 * t, step = q => { const u = Math.max(0, Math.min(1, (k - q) / (2 * k))); return u * u * (3 - 2 * u); }, w = Math.abs(wet), dx = (x - lightX()) / 1.25, dy = y - look.H * 0.24;
    const day = 0.54 + 0.04 * w + 0.78 * (1 - 0.95 * w) * step(Math.abs(z + sun[2] * t - win[0]) - 0.87 * size) * step(Math.abs(y + sun[1] * t - win[1]) - 0.47 * size), [sx, sy] = spot.lamp.at, dark = 0.16 + 1.02 * Math.exp(-(dx * dx + dy * dy) * 0.040 * Math.max(0.35, Math.min(1, 230 / (look.W * look.W)))) + 0.34 * Math.exp(-((x - sx) ** 2 + (z - spot.lamp.out) ** 2) * 0.10) * (y > sy ? 1 : 0); return day + (dark - day) * evening;
  }
  const fromGame = ([x, y, z]) => onTable([x / CARDTABLE.K, CARDTABLE.cloth + (y - TABLE_Y) / CARDTABLE.K, (z - CARDTABLE.z) / CARDTABLE.K]); // where a place in table3d.js is in the room
  function lightTable() { // the light that falls on the card table, for everything that's on it
    const key = [evening, wet, spot.z, spot.s, look.corner, look.W, ...spot.win].join(); if (lightKey === key) return; lightKey = key; const here = litAt(onTable([0, CARDTABLE.cloth, 0])), way = mixed(unit(SUN), unit(LAMP));
    // The lamp's less orange on the games than on the walls, or it would turn blues grey and bleach the pale squares: your eyes make the same allowance.
    Table3D.setWorld({ lit: { key: mixed([3.05, 2.84, 2.50], [2.24, 1.86, 1.43]).map(v => v * here * 0.78 / 0.62), amb: mixed([0.300, 0.305, 0.330], [0.142, 0.114, 0.098]).map(v => v * (0.55 + 0.45 * here)), lamp: [1, 1, 0], eve: evening }, way: [way[0], -way[1], way[2]] });
  }
  // What's on the table goes in a picture of its own, in front of the shelves and everything on them. While you're playing a game, table3d.js shows it itself, and beside the cards there's only the cradle.
  function setOut(cam, scale, only) {
    const { K, cloth, z: mid } = CARDTABLE, [x, z] = left_.cradle, tall = Table3D.tall, ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => seen(...onTable(only === 'cards' ? [x + (i & 1 ? 0.60 : -0.60), i & 2 ? 0.34 : cloth, z + (i & 4 ? 0.34 : -0.34)] : [i & 1 ? 1.1 : -1.1, i & 2 ? tall : cloth, i & 4 ? 0.96 : -0.96]), cam)); if (only !== 'cards') for (const p of Table3D.boxAround()) ends.push(seen(...fromGame(p), cam)); if (ends.some(e => e[2] < 0.05)) return;
    const [l, t] = [0, 1].map(k => Math.max(0, Math.min(...ends.map(e => e[k])))), r = Math.min(cam.W, Math.max(...ends.map(e => e[0]))), b = Math.min(cam.H, Math.max(...ends.map(e => e[1]))); if (r - l < 0.1 || b - t < 0.1) return;
    const w = Math.round((r - l) * UNIT * scale), h = Math.round((b - t) * UNIT * scale), key = [w, h, lightKey, wear, Table3D.changes, only, l, t, ...cam.c, cam.yaw, cam.pitch].join(); toy.hidden = false; if (outKey === key) return;
    const m = Closeup.matrix(cam), k = spot.s / K, o = onTable([0, cloth - TABLE_Y / K, -mid / K]), room_ = [m.slice(0, 4).map(v => v * k), m.slice(4, 8).map(v => -v * k), m.slice(8, 12).map(v => v * k), [0, 1, 2, 3].map(i => m[i] * o[0] + m[4 + i] * o[1] + m[8 + i] * o[2] + m[12 + i])];
    const cx = (l + r) / cam.W - 1, cy = 1 - (t + b) / cam.H, sx = cam.W / (r - l), sy = cam.H / (b - t), vp = new Float32Array(room_.flatMap(c => [(c[0] - cx * c[3]) * sx, (c[1] - cy * c[3]) * sy, c[2], c[3]])), from = [(cam.c[0] - o[0]) / k, -(cam.c[1] - o[1]) / k, (cam.c[2] - o[2]) / k];
    const got = Table3D.setOut(vp, from, w, h, [2 / sx / w, 2 / sy / h, 2 * l / cam.W - 1, 1 - 2 * b / cam.H], only); if (!got) { toy.hidden = true; return; } outKey = key;
    if (toy.width !== w || toy.height !== h) { toy.width = w; toy.height = h; } else toy.getContext('2d').clearRect(0, 0, w, h); Object.assign(toy.style, { left: l * UNIT + aside + 'px', top: t * UNIT + 'px', width: (r - l) * UNIT + 'px', height: (b - t) * UNIT + 'px' }); toy.getContext('2d').drawImage(got[0], 0, got[0].height - h, w, h, 0, 0, w, h);
  }
  const beside = () => near?.name === 'klondike' && moving === null;
  function swung() { // the Newton's cradle has moved, beside the cards or on the table across the shed. Nothing else has, so only that picture's done again
    if (!spot || !gl || !look?.wide || moving !== null || near && !beside()) return; const cam = sight(), cards = near || shown.out === 'klondike'; setOut(cam, Math.min(devicePixelRatio * zoom, Math.sqrt(9e6 / (cam.W * cam.H * UNIT * UNIT))) * (glide ? pace : 1), cards ? 'cards' : shown.out ? '' : 'nothing');
  }
  // Something flat that's stood or hung in the room, from festive.js: its left half is a picture of it, and its right half is the light it gives off. uDim is for its shadow, which is the same shape, blurred.
  const STANDING = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform vec3 uFrom_, uAcross, uDown, uCam; uniform mat3 uWay; uniform vec2 uMid, uSize; uniform float uLens; out vec2 vQ; out vec3 vW;
void main() { vQ = a; vW = uFrom_ + uAcross * a.x + uDown * a.y; vec3 p = (vW - uCam) * uWay; vec2 q = uMid * p.z + uLens * p.xy; gl_Position = vec4(q.x / uSize.x * 2.0 - p.z, p.z - q.y / uSize.y * 2.0, 0.0, p.z); }`;
  const CUT = COMMON + `
in vec2 vQ; in vec3 vW; uniform sampler2D uCut; uniform float uDim, uHalf;
void main() {
  vec2 q = vec2(vQ.x * uHalf, vQ.y); if (uDim > 0.0) { q.x = min(q.x, uHalf - 0.02); o = vec4(0.0, 0.0, 0.0, textureLod(uCut, q, 4.5).a * uDim); return; }
  vec4 c = texture(uCut, q); vec3 base = pow(c.rgb / max(c.a, 0.01), vec3(2.2)), give = uHalf < 0.9 ? texture(uCut, q + vec2(uHalf, 0.0)).rgb : vec3(0.0); float l = lit(vW);
  vec3 p = (vW - uCam) * uWay; vec2 v = ((uMid + uLens * p.xy / p.z) / uSize - 0.5) * 2.0; float edge = 1.0 - 0.30 * smoothstep(0.45, 1.35, length(v * vec2(0.85, 0.9)));
  o = vec4(finish((base * (keyLight() * l * 0.52 + ambient() * (0.55 + 0.45 * l)) + base * give * 3.0 * uEve) * edge) * c.a + give * mix(0.42, 0.95, uEve), c.a);
}`;
  function stand(set, t, half, from, across, down_, shadow) { // shadow: where that falls, and how dark it is
    gl.bindTexture(gl.TEXTURE_2D, t); set('uHalf', half); for (const [at, dim] of [...shadow ? [[shadow.at, shadow.dim]] : [], [from, 0]]) { set('uFrom_', ...at); set('uAcross', ...across); set('uDown', ...down_); set('uDim', dim); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  // The plant that's there for the rest of the year.
  let plant = null;
  function pot(common) {
    if (!check(cut)) return false; const { tree: [x, z], metre } = spot, set = common(cut), { w, h } = Festive.PLANT, W = w * metre, H = h * metre;
    if (plant?.wear !== wear) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(plant ??= gl.createTexture(), Festive.plant(wear)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); plant.wear = wear; const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    const across = [look.cos * W, 0, look.sin * W], from = [x + 0.02 * metre - across[0] / 2, look.floor - 0.985 * H, z - across[2] / 2]; stand(set, plant, 1, from, across, [0, H, 0], { at: [from[0] - 0.13 * metre, from[1] + 0.01 * metre, 0.02], dim: 0.42 }); return true;
  }
  // The tree and the tinsel, in December.
  function trim(common, side) { // true once they're there. The window's tinsel goes on after the window
    if (!check(cut)) return false; const { sign, win, size, tree, metre } = spot, key = [wear, sign[2], size].join(); if (!trimmings || trimmings.wear !== wear || trimmings.key !== key && !quick()) { // the tree takes a while to draw, so it's only done again if the wear changes, and the tinsel waits until the window's stopped changing size
      const old = trimmings, same = old?.wear === wear; trimmings = { key, wear, sign: Festive.tinsel(2 * sign[2], 4, 0.13, Festive.RED, 0.34), win: Festive.tinsel(2.04 * size, 3, 0.15 * size, Festive.SILVER, 0.22 * size), tree: same ? old.tree : { canvas: Festive.tree(wear) } };
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); for (const n of ['sign', 'win', 'tree']) { if (!trimmings[n].canvas) continue; load(trimmings[n].t = old?.[n].t ?? gl.createTexture(), trimmings[n].canvas); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); trimmings[n].canvas = null; } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    const set = common(cut); if (side) { const { t, w, h, edge } = trimmings.win, x = look.corner - 0.10 * size, y = win[1] - 0.645 * size - edge, z = win[0] - 1.02 * size - edge; stand(set, t, 1, [x, y, z], [0, 0, w], [0, h, 0], { at: [x + 0.04, y + 0.05, z - 0.03], dim: 0.40 }); return true; }
    { const { t, w, h, edge } = trimmings.sign, x = sign[0] - sign[2] - edge, y = sign[1] - sign[3] - edge - 0.03; stand(set, t, 1, [x, y, 0.20], [w, 0, 0], [0, h, 0], { at: [x - 0.05, y + 0.07, 0.14], dim: 0.42 }); }
    const { w, h } = Festive.TREE, W = w * metre, H = h * metre, [x, z] = tree, across = [look.cos * W, 0, look.sin * W], from = [x - across[0] / 2, look.floor - 0.985 * H, z - across[2] / 2]; stand(set, trimmings.tree.t, 0.5, from, across, [0, H, 0], { at: [from[0] - 0.16 * metre, from[1] - 0.02 * metre, 0.02], dim: 0.42 }); return true;
  }
  // The card on the windowsill on 14 February, turned to face the room. It's at the end that the pack of cards isn't.
  const card = () => look.wide && Daylight.special() === 'valentine', CARD = (() => { const w = Festive.CARD.w / 2, h = Festive.CARD.h / 2, a = -0.32, x = -Math.sign(left_.sill.at[0]) * 0.52; return { at: [x, -0.464, -0.040], hw: w, hh: h, hd: 0, across: [Math.cos(a), 0, Math.sin(a)], up: [0, 1, 0], out: [0, 0, 1] }; })(); let greeting = null;
  function putCard(common) {
    if (!check(cut)) return false; if (!greeting) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); greeting = ['front', 'shade'].map(k => { const t = gl.createTexture(); load(t, Festive.card(k)); return t; }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
    const set = common(cut), { hw, hh } = CARD, to = (p, q) => p.map((v, i) => v - q[i]), foot = onSill(CARD, -hw, 0, 0), top_ = onSill(CARD, -hw, 2 * hh, 0), end = onSill(CARD, hw, 0, 0), size = spot.size, tall = to(foot, top_);
    stand(set, greeting[1], 1, [foot[0] + 0.030 * size, foot[1] - 0.003 * size, foot[2] - 0.05 * size], [0.085 * size, 0, 2.3 * hw * size], [-0.12 * size, 0, 0], null);
    stand(set, greeting[0], 1, top_, to(end, foot), tall, null); return true;
  }
  const lightX = () => look.wide ? spot.shelf[0] + (spot.lamp.at[0] - spot.shelf[0]) * 0.25 : spot.shelf[0]; // most of what the lamp throws round the room lands on the shelves
  const hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

  // Sets what every one of the programs needs to know about the view and the light. closeup.js uses it as well, for its own.
  function lights(g, u, v, scale) {
    const set = (n, ...k) => { if (u[n]) g[`uniform${k.length}f`](u[n], ...k); }, { W, H } = look, { shelf, size, win } = spot;
    set('uSize', v.W, v.H); set('uPx', scale); set('uEve', evening); set('uWear', wear ? 1 : 0); set('uWet', wet); set('uCam', ...v.c); set('uLens', v.f); if (u.uWay) g.uniformMatrix3fv(u.uWay, false, [...v.right, ...v.down, ...v.ahead]); set('uMid', ...v.m); set('uCorner', look.corner); set('uLamp', lightX(), H * 0.24); set('uShade', ...(look.wide ? [...spot.lamp.at, spot.lamp.out] : [-99, 0, -99]));
    if (look.wide) { set('uPane', look.corner + 0.16 * size); set('uSunny', ...win, 0.87 * size, 0.47 * size); } else { set('uPane', W + 2); set('uSunny', 5.6, H * 0.08, 3.1, 2.4); }
    return set;
  }
  const made = (set, k) => { const [pale, dark, kind] = Furnishings.MADE[k] || Furnishings.MADE.pine; set('uPale', ...pale); set('uDark', ...dark); set('uKind', kind); };

  // Moves the clock's hands on. Only that bit of the picture is painted again.
  function tick() { setTimeout(tick, 60000 - +Daylight.now() % 60000 + 30); if (look?.wide && spot && !waiting && moving === null && !stale) draw(true); }
  function draw(clock = false) { // true once everything is there
    waiting = false; const patch = Array.isArray(clock) && clock; clock = clock === true || !!patch; // or only the part of it that's changed
    if (!gl || gl.isContextLost() || !room.offsetWidth) return;
    if (moving === null || !spot || stale) survey(); if (!check(wall)) return redraw(); const cam = sight(), bounds = patch || clock && clockAt(cam); if (clock && !bounds) return;
    Object.assign(canvas.style, { left: aside + 'px', height: cam.H * UNIT + 'px', width: cam.W * UNIT + 'px' }); turnPage(cam);
    const w = cam.W * UNIT, h = cam.H * UNIT, scale = Math.min(devicePixelRatio * zoom, Math.sqrt(9e6 / (w * h))) * (quick() ? pace : 1), { W, H } = cam, { corner } = look, { boxes, plaques, rows, sign, end, size, win, darts, s, wide_, off, fire, bin, z } = spot;
    const cw = Math.round(w * scale), ch = Math.round(h * scale); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; } gl.viewport(0, 0, cw, ch); gl[clock ? 'enable' : 'disable'](gl.SCISSOR_TEST); if (clock) gl.scissor(Math.floor(bounds[0] * UNIT * scale), Math.floor(ch - bounds[3] * UNIT * scale), Math.ceil((bounds[2] - bounds[0]) * UNIT * scale), Math.ceil((bounds[3] - bounds[1]) * UNIT * scale));
    const common = g => { gl.useProgram(g.p); if (g.u.uRough) gl.uniform1i(g.u.uRough, 2); return lights(gl, g.u, cam, scale); };
    const list = (name, v) => { if (v.length) gl.uniform4fv(wall.u[name], v.flat()); }, set = common(wall);
    if (!quick() && !near && !clock || !paint.done) { const n = all('.sign')[0], was = [lid, room].map(e => e.style.transform); lid.style.transform = room.style.transform = 'none'; const words = letters(n, n.getBoundingClientRect(), scale * 1.5); [lid.style.transform, room.style.transform] = was; load(paint, words); paint.done = true; } else gl.bindTexture(gl.TEXTURE_2D, paint); // read off while it's flat
    gl.uniform4fv(wall.u.uSign, sign); list('uBox', taken ? boxes.map((b, i) => look.cards[i] === taken ? [b[0], -90, b[2], b[3]] : b) : boxes); list('uShelf', rows); list('uPlaque', plaques); gl.uniform3i(wall.u.uCount, boxes.length, rows.length, plaques.length);
    gl.uniform3fv(wall.u.uSide, spot.sides); set('uDeep', look.deep); gl.uniform4fv(wall.u.uOut, look.out.slice(0, BOXES).flatMap(([out, sin, cos], i) => { const p = pulled(look.cards[i]) * PULL; return [out + p, sin, cos, p]; })); gl.uniform4fv(wall.u.uKnock, look.cards.slice(0, BOXES).flatMap((c, i) => BoxWear.cuts(c.closest('.gameSlot').dataset.box).map(v => v * 2 * boxes[i][2]))); set('uWeb', ...look.web); set('uFloor', look.floor);
    const now = Village.season(), cold = now === 'autumn' || now === 'winter' ? 1 : 0;
    const pumpkin = spot.tree && Daylight.special() === 'halloween' && { x: spot.tree[0], y: look.floor - 1.375 * 0.5 * spot.metre, z: spot.tree[1] * 0.80, one: 0.5 * spot.metre }; set('uCandle', ...(pumpkin ? [pumpkin.x, pumpkin.y, pumpkin.z, 1] : [0, 0, 0, 0])); if (pumpkin) set('uBy', pumpkin.one, GRIN - 0.34, GRIN, 0);
    set('uHeat', fire, look.floor - 0.55 * wide_, (off + 0.10) * wide_, look.wide ? cold : 0);
    const date = Daylight.now().toDateString(); if (mat && mat.wear === wear && mat.date !== date) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(papers, Pinups.papers(wear)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); mat.date = date; gl.bindTexture(gl.TEXTURE_2D, paint); } // a new day on the calendar
    if (!mat || mat.wear !== wear) { const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [t, c] of [[mat ??= gl.createTexture(), Pinups.rug(wear)], [papers ??= gl.createTexture(), Pinups.papers(wear)]]) { load(t, c); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 12); } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); load(dial ??= gl.createTexture(), Pinups.dial(wear)); mat.wear = wear; mat.date = date; gl.bindTexture(gl.TEXTURE_2D, paint); }
    for (const [n, unit_, t] of [['uMat', 4, mat], ['uPins', 5, papers]]) { gl.uniform1i(wall.u[n], unit_); gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, t); } gl.activeTexture(gl.TEXTURE0);
    const { hung, rug, lamp } = spot; gl.uniform1i(wall.u.uPapers, look.wide ? hung.length : 0); list('uPaper', hung.map(p => [p.x, p.y, p.hw, p.hh])); list('uHung', hung.map(p => [p.c, p.s, p.tile, p.side])); set('uRug', look.wide ? rug.x : -99, rug.z, Math.cos(rug.turn), Math.sin(rug.turn)); set('uRugSize', rug.w, rug.h); { const { tree, xmas, fire, wide_, metre } = spot; set('uCord', ...(xmas ? [tree[0], tree[1], fire - 1.28 * wide_, wide_] : [0, 0, -99, 1])); }
    set('uDarts', ...(look.wide ? darts : [-99, -99, 1])); gl.uniform1i(wall.u.uLitter, 1); gl.activeTexture(gl.TEXTURE1);
    const where_ = look.wide ? [look.W, look.H, corner, look.floor].map(v => v.toFixed(2)).join() : 'none'; if (littered !== where_) { // it's laid out to suit how much floor we can see
      const c = look.wide ? Litter.paint(onFloor) : document.createElement('canvas'), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); littered = where_;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(litter ??= gl.createTexture(), c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    gl.bindTexture(gl.TEXTURE_2D, litter); gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    const walls = () => { gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); [[-1, -3], [3, -1], [-3, 1], [1, 3]].slice(0, quick() ? 2 : 4).forEach(([x, y], i) => { const e = 0.00125 / scale; gl.blendColor(0, 0, 0, 1 / (i + 1)); set('uNudge', x * e, y * e); gl.uniform4f(wall.u.uArea, 0, 0, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); }; walls(); // four looks, a quarter of a dot apart, for smooth edges
    room.classList.add('painted');
    // ---- the things hanging up and standing about ----
    const atBoard = near?.name === 'darts', atTable = near?.name === 'klondike', cards = shown.out === 'klondike' || atTable, empty = atTable || !cards, over = near?.name === 'out';
    if (!scrap) load(scrap = gl.createTexture(), Furnishings.crumple());
    if (!pictures || pictures.wear !== wear) { load(pictures ??= gl.createTexture(), Furnishings.art(wear)); pictures.wear = wear; }
    if (atBoard) boardUp();
    if (look.wide) { // the cards are only in this picture when we're not sitting at the table
      const back = LOOKS.klonback[shown.back].hex, game = shown.game || (dealt_ ??= Furnishings.dealt()), key = empty ? 'bare' : JSON.stringify([game, back, wear]);
      if (laid !== key) { laid = key; const c = Furnishings.patience(empty ? null : game, back, wear), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(pack ??= gl.createTexture(), c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 16); }
    }
    if (look.wide && (!view || painted !== now + Daylight.special())) { load(view ??= gl.createTexture(), Village.paint(now)); painted = now + Daylight.special(); } // what's outside
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let all_ = true;
    // x and y are on the wall it's on. `area` is how far it and its shadow reach: left, top, right, bottom and out, in the thing's own size.
    const place = (name, side, x, y, size, area, more) => {
      const g = things[name]; if (!check(g)) { all_ = false; return; }
      const ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = x + area[i & 1 ? 2 : 0] * size, v = y + area[i & 2 ? 3 : 1] * size, o = (i & 4 ? area[4] : area[5] || 0) * size; return side ? seen(corner - o, v, a, cam) : seen(a, v, o, cam); }), behind = ends.filter(e => e[2] < 0.05).length; if (behind === 8) return;
      const [l, r] = behind ? [0, W] : [Math.min, Math.max].map(f => f(...ends.map(e => e[0]))), t = behind ? 0 : Math.max(0, Math.min(...ends.map(e => e[1]))), e = behind ? H : Math.min(H, Math.max(...ends.map(e => e[1]))); if (e <= t || r <= 0 || l >= W) return;
      const set = common(g), n = Math.ceil((e - t) / 1.2); gl.bindTexture(gl.TEXTURE_2D, name === 'window' ? view : name === 'table' ? pack : name === 'clock' ? dial : name === 'darts' && atBoard ? close_ : name === 'bin' ? scrap : pictures); set('uAt', x, y, size); set('uFrom', area[4]); set('uStand', { shelf: 0.85, table: 5, heater: 5, bin: 1.75, pumpkin: 5 }[name] || 0); gl.uniform1i(g.u.uSideOn, side ? 1 : 0); more?.(set, g.u);
      for (let k = 0; k < n; k++) { gl.uniform4f(g.u.uArea, Math.max(0, l), t + (e - t) * k / n, Math.min(W, r), t + (e - t) * (k + 1) / n); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } // a piece at a time, to go easy on slower graphics
    };
    const basket = () => place('bin', false, bin.x, look.floor, bin.h, [-1.55, -1.15, 1.55, 0.06, 1.75], set => set('uBin', bin.z, left_.bin[2], bin.ball, left_.bin[4]));
    if (!clock) flame.hidden = true; if (pumpkin) { // everything the candle lights is drawn twice, and the one where it's burning low comes and goes on top of the other: that's the flicker, and nothing has to be drawn again for it
      things.pumpkin ??= program(COMMON + Furnishings.pumpkin()); const { x, y, z, one } = pumpkin, lit_ = bright => place('pumpkin', false, x, look.floor, one, PUMPKIN, set => { set('uGrin', z / one, GRIN, bright); made(set, shown.tablewood); });
      if (!clock && moving === null && !near && check(things.pumpkin) && (!bin || check(things.bin))) {
        const ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => seen(x + (i & 1 ? 1.26 : -1.26) * one, i & 2 ? look.floor : y - 1.26 * one, i & 4 ? z + 1.26 * one : 0, cam)), [l, t] = [0, 1].map(k => Math.max(0, Math.floor(Math.min(...ends.map(e => e[k])) * UNIT * scale))), r = Math.min(cw, Math.ceil(Math.max(...ends.map(e => e[0])) * UNIT * scale)), b = Math.min(ch, Math.ceil(Math.max(...ends.map(e => e[1])) * UNIT * scale));
        if (r > l && b > t) {
          const part = bright => { gl.enable(gl.SCISSOR_TEST); gl.scissor(l, ch - b, r - l, b - t); common(wall)('uCandle', x, y, z, bright); gl.bindTexture(gl.TEXTURE_2D, paint); walls(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.SCISSOR_TEST); };
          part(0.45); lit_(0.45); if (bin) basket(); const c = flame.getContext('2d'); flame.width = r - l; flame.height = b - t; c.drawImage(canvas, l, t, r - l, b - t, 0, 0, r - l, b - t);
          c.globalCompositeOperation = 'destination-out'; c.filter = `blur(${10 * scale}px)`; for (const [i, el] of look.cards.slice(0, boxes.length).entries()) { const [a, v, e, f] = around(el, i).map(q => q * UNIT * scale); c.fillRect(a - l, v - t, e - a, f - v); } // the boxes come out when they're pointed at, so they're left alone. The light's almost gone by there
          Object.assign(flame.style, { left: l / scale + aside + 'px', top: t / scale + 'px', width: (r - l) / scale + 'px', height: (b - t) / scale + 'px' }); flame.hidden = false; part(1);
        }
      }
      lit_(1);
    } else if (spot.tree && !(spot.xmas ? trim(common, false) : pot(common))) all_ = false;
    if (!all('.later')[0].matches('.alone')) place('shelf', false, end[0], end[1] + end[3], Math.min(1.15, end[2] / 1.36), [-1.8, -0.95, 1.5, 0.05, 0.85], set => { set('uCube', ...left_.cube); set('uLedge', 0); });
    if (!look.wide) Weather.place(null);
    // The big things are sized against the game boxes, as if those were about 38 cm wide, and run off the edge of the picture if need be.
    if (look.wide) {
      if (!sill || sill.of !== shown.back) { const c = document.createElement('canvas'); c.width = 512; c.height = 358; Furnishings.onSill(c, LOOKS.klonback[shown.back].hex); load(sill ??= gl.createTexture(), c); sill.of = shown.back; }
      let outlook; place('window', true, ...win, size, [-1.09, -0.67, 1.09, 0.69, 0.22], (set, u) => {
        const { at, across, up, out, hw, hh, hd } = lifted('sill'); set('uDeck', ...at); set('uDeckSize', hw, hh, hd); gl.uniformMatrix3fv(u.uDeckWay, false, [...across, ...up, ...out]); const pad = lifted('pad'); set('uPad', ...pad.at); set('uPadSize', pad.hw, pad.hh, pad.hd); const tower = lifted('tower'), [discs, others, posts] = shown.tower || ['#d8b27a', '#6b2f1c', '#5c4030']; set('uTower', ...(shown.out === 'hanoi' ? [0, 40, 0] : tower.at)); gl.uniformMatrix3fv(u.uTowerWay, false, [...tower.across, ...tower.up, ...tower.out]); set('uTowerA', ...hex(discs)); set('uTowerB', ...hex(others)); set('uTowerC', ...hex(posts)); set('uPencil', ...pad.pencil); gl.uniformMatrix3fv(u.uPadWay, false, [...pad.across, ...pad.up, ...pad.out]); set('uBack', ...hex(LOOKS.klonback[shown.back].hex)); gl.uniform1i(u.uLid, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, sill); gl.activeTexture(gl.TEXTURE0);
        const g = [[-0.81, -0.41], [0.81, -0.41], [-0.81, 0.41], [0.81, 0.41]].map(([a, v]) => seen(corner + 0.15 * size, win[1] + v * size, win[0] + a * size, look)), x = g.map(p => p[0]), y = g.map(p => p[1]), l = Math.min(...x), r = Math.max(...x), t = Math.min(...y), e = Math.max(...y);
        const k = Math.min(740 / (e - t), 1180 / (r - l)), start = Math.min(105, 1190 - k * (r - l));
        // The village is a long way off. So it isn't slanted like the glass is, and it doesn't look any bigger when we come up to the window: we just see more of it. It fills the window as we come in, and from then on it stays in the same direction: `far` is which way the middle of its horizon is, and `there` where that comes in the picture now.
        const mid = [(l + r) / 2, e - (752 - 430) / k], far = [0, 1, 2].map(i => look.ahead[i] + look.right[i] * (mid[0] - look.m[0]) / look.f + look.down[i] * (mid[1] - look.m[1]) / look.f), deep = Math.max(0.05, dot(cam.ahead, far)), there = [cam.m[0] + cam.f * dot(cam.right, far) / deep, cam.m[1] + cam.f * dot(cam.down, far) / deep];
        const K = k * look.f / cam.f, X = there[0] - (start + k * (r - l) / 2) / K, Y = there[1] - 430 / K; outlook = { x: X * UNIT + aside, y: Y * UNIT, k: UNIT / K }; set('uView', X, Y, K / 1200, K / 760);
        set('uLawn', (look.floor - win[1]) / size + 0.10, ...(Village.season() === 'winter' ? [0.86, 0.90, 0.95] : Village.season() === 'autumn' ? [0.46, 0.44, 0.20] : [0.36, 0.47, 0.16]));
      });
      const ledge = all('.later')[0].matches('.alone') && !card(), LK = 0.27, back_ = 0.115, on = (x, z, hw, hh, turn) => { const c = Math.cos(turn), s = Math.sin(turn); return { at: [left_.ledge + (x + 0.215) * LK - s * hw, -0.464, z * LK - back_ - c * hw], hw, hh, hd: hw, across: [c, 0, -s], up: [0, 1, 0], out: [s, 0, c] }; }; // with the shelf full, the cube and the draughts pieces live on the sill
      if (ledge) place('shelf', true, win[0] + (left_.ledge + 0.215 * LK) * size, win[1] + 0.464 * size, LK * size, [-1.8, -0.95, 1.5, 0.05, 0.90, -0.60], set => { set('uCorner', corner + back_ * size); set('uStand', 0.95); set('uCube', ...left_.cube); set('uLedge', 1); });
      const page = p => { const q = seen(...p, cam); return [q[0] * UNIT + aside, q[1] * UNIT, q[2]]; }, mug = near && moving === null ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => page(onTable([left_.mug[0] + 0.14 * a, b < 0 ? 0.30 : 0, left_.mug[1]]))) : null; // the same goes for when we're at the table, or on the way there
      const panes_ = [[0.802, 0.402, -0.149], [0.868, 0.468, 0.058]].map(([a, v, out_]) => [[-a, -v], [a, -v], [a, v], [-a, v]].map(([a, v]) => page([corner - out_ * size, win[1] + v * size, win[0] + a * size])));
      if (!outlook || panes_.flat().some(p => p[2] < 0.3)) Weather.place(null); else Weather.place(panes_, [...(mug ? [mug] : []), ...[lifted('sill'), lifted('pad'), ...(shown.out === 'hanoi' ? [] : towerParts()), ...(card() ? [CARD] : []), ...(ledge ? [on(left_.cube[0], left_.cube[1], 0.0675, 0.0675, -left_.cube[2]), on(-0.17, 0.40, 0.034, 0.043, 0)] : [])].flatMap(p => [0, 2 * p.hd].map(z => [[-1, 0], [1, 0], [1, 2], [-1, 2]].map(([x, y]) => page(onSill(p, x * p.hw, y * p.hh, z)))))], outlook, [aside, 0, aside + cam.W * UNIT, cam.H * UNIT]); // none of it falls on what's leaning there
      if (card() && !putCard(common)) all_ = false;
      if (spot.xmas && !trim(common, true)) all_ = false;
      place('clock', true, spot.clock.z, spot.clock.y, spot.clock.r, CLOCK, set => { const t = Daylight.now(), m = t.getMinutes() * Math.PI / 30; set('uTime', (t.getHours() % 12) * Math.PI / 6 + m / 12, m); });
      place('heater', false, fire, look.floor, wide_, [spot.xmas ? -1.32 : -1.12, -1.05, 0.80, 0.10, 1.20], set => { set('uFire', off, left_.heater[1], cold); set('uTree', spot.xmas ? 1 : 0); });
      if (bin) basket();
      place('table', true, z, look.floor, s, [-1.76, -1.75, 1.84, 0.05, 2.45], set => {
        const pack = shown.game || dealt_; set('uMug', ...left_.mug); set('uPack', ...left_.pack); set('uStool', ...(atTable || over ? [0, 40, 0] : left_.stool)); set('uStool2', ...left_.stool2); // the stool's under you
        set('uCards', empty || !pack ? 0 : pack.stock.length * Cards.THICK / 2); made(set, shown.tablewood); if (!LOOKS.felt[shown.table]) { const [pale, dark, kind] = Furnishings.MADE[shown.table]; set('uTopPale', ...pale); set('uTopDark', ...dark); set('uTopKind', kind); } const dye = LOOKS.felt[shown.table]?.rgb; set('uCloth', dye ? 1 : 0); if (dye) set('uBaize', ...dye.map((v, i) => v * [1, 0.767, 0.682][i])); set('uBack', ...hex(LOOKS.klonback[shown.back].hex));
      });
      if (!patch) lightTable(); if (patch) ; else if (!near || over && moving !== null || atTable) setOut(cam, scale, cards ? 'cards' : shown.out ? '' : 'nothing'); else toy.hidden = true;
      const far = !atBoard && shown.darts?.some(d => Math.hypot(...d.p.slice(0, 2)) > 0.95); place('darts', false, ...darts, far ? [-2.66, -1.5, 1.8, 2.0, 0.85] : [-2.66, -1.05, 1.05, 1.5, 0.85], (set, u) => {
        const d = atBoard ? [] : shown.darts || left_.darts.map((p, i) => ({ p, tilt: left_.tilt[i], colour: LOOKS.klonback.red.hex })), three = fn => [0, 1, 2].flatMap(i => d[i] ? fn(d[i]) : [0, 99, 0.10]); // the rest are nowhere to be seen
        gl.uniform3fv(u.uDart, three(d => [d.p[0], d.p[1], (d.p[2] ?? 0.20) - 0.10])); gl.uniform3fv(u.uTilt, [0, 1, 2].flatMap(i => d[i] ? d[i].tilt : [0, 0, 1])); gl.uniform3fv(u.uFlight, three(d => hex(d.colour))); made(set, shown.frame); const [pale, , kind] = Furnishings.MADE[shown.barrels]; set('uBarrel', ...pale, kind === 4 ? 1 : 0.15);
        const words = !atBoard && shown.chalk; set('uChalky', words ? 1 : 0); gl.uniform1i(u.uChalk, 3); gl.activeTexture(gl.TEXTURE3); if (words && (!chalk || chalk.of !== words || words.changed !== chalk.changed)) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(chalk ??= gl.createTexture(), words); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); chalk.of = words; chalk.changed = words.changed; } else gl.bindTexture(gl.TEXTURE_2D, chalk); gl.activeTexture(gl.TEXTURE0);
      });
    }
    if (look.wide && (!near || atBoard || moving !== null && moving < 0.5)) { const [bx, by, bd] = seen(...lamp.at, lamp.out, cam), k = lamp.size * cam.f / bd; if (bd > 0.5 && by > -3 * k) place('lamp', false, ...lamp.at, lamp.size, [-3.4, -4.5, 3.4, 2.6, lamp.out / lamp.size + 1.1, lamp.out / lamp.size - 1.1], set => { set('uHang', lamp.out / lamp.size, 0, 0); set('uBulb', bx, by - 0.05 * k, k); }); }
    if (clock) { gl.disable(gl.SCISSOR_TEST); return all_; }
    if (near) { near.ready = all_; Closeup.draw(cam, scale); }
    if (all_ && !near) setTimeout(() => { if (!near) Closeup.init(); if (!cost) setTimeout(measure, 700); }, 400); // gets the rest ready while nothing much is going on
    return all_ || later();
  }
  const GRIN = 0.24, PUMPKIN = [-2.30, -1.95, 0.85, 0.06, 1.15]; // and the pumpkin and its table
  const CLOCK = [-1.25, -1.25, 1.45, 1.45, 0.25]; // how far the clock and its shadow reach
  function clockAt(cam) { const { z, y, r } = spot.clock, p = [0, 1, 2, 3, 4, 5, 6, 7].map(i => seen(look.corner - (i & 4 ? CLOCK[4] * r : 0), y + CLOCK[i & 2 ? 3 : 1] * r, z + CLOCK[i & 1 ? 2 : 0] * r, cam)); if (p.some(q => q[2] < 0.05)) return null; const b = [Math.max(0, Math.min(...p.map(q => q[0]))), Math.max(0, Math.min(...p.map(q => q[1]))), Math.min(cam.W, Math.max(...p.map(q => q[0]))), Math.min(cam.H, Math.max(...p.map(q => q[1])))]; return b[2] > b[0] && b[3] > b[1] ? b : null; }
  function later() { // looks again when there's more ready to draw
    if (waiting) return; waiting = true; const left = () => Object.values(things).filter(g => !check(g)).length, had = left();
    const look = () => { if (room.offsetWidth && left() === had) requestAnimationFrame(look); else draw(); }; requestAnimationFrame(look);
  }
  function redraw() { if (!waiting && gl) { waiting = true; requestAnimationFrame(draw); } }

  // ---- picking something up ---- Whatever the mouse is over comes forward a little, as if you were about to take it off the shelf or the windowsill.
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), PULL = 0.34, pulls = new Map(); // PULL: how far a box comes out. pulls: how far each of them has, from 0 to 1, and how far it's going
  let held = null, reaching = false, typed = false;
  const pulled = el => { const t = pulls.get(el)?.at || 0; return t * t * (3 - 2 * t); };
  const ON_SILL = { sill: '#playPack', pad: '#playPad', tower: '#playHanoi' };
  const towerParts = () => { const t = lifted('tower'), bit = (x, y, hw, hh, hd) => ({ ...t, at: t.at.map((v, i) => v + t.across[i] * x + t.up[i] * y + t.out[i] * (t.hd - hd)), hw, hh, hd }); return [bit(0, 0, 0.200, 0.0063, 0.069), bit(-0.1296, 0.0125, 0.045, 0.043, 0.03), ...[-1, 0, 1].map(i => bit(i * 0.1296, 0, 0.0043, 0.0600, 0.004))]; }; // what the rain and snow mustn't show in front of
  function lifted(what) { const p = left_[what], k = pulled(room.querySelector(ON_SILL[what])); return k ? { ...p, at: [p.at[0], p.at[1] + 0.050 * k, p.at[2] + 0.055 * k] } : p; }
  function hold(el) { // or nothing
    if (held?.el === el) return; const r = el?.getBoundingClientRect(); if (held) pulls.get(held.el).to = 0; held = el && { el, r }; if (el) pulls.set(el, { at: pulls.get(el)?.at || 0, to: 1 });
    if (!reaching && pulls.size) { reaching = true; let last = performance.now(); requestAnimationFrame(function step(now) {
      const on = Math.max(0, now - last) / 190, moved = []; last = now; for (const [el, p] of pulls) { const was = p.at; p.at = calm.matches ? p.to : p.to > was ? Math.min(p.to, was + on) : Math.max(p.to, was - on); if (p.at !== was) moved.push(el); if (!p.at && !p.to) pulls.delete(el); }
      if (!near && moving === null && look && spot && gl) for (const el of moved) { const i = look.cards.indexOf(el); if (i >= 0) el.parentElement.style.setProperty('--front', (look.out[i][0] + pulled(el) * PULL) * UNIT + 'px'); if (!waiting && !stale) draw(around(el, i)); }
      if ([...pulls.values()].some(p => p.at !== p.to)) requestAnimationFrame(step); else reaching = false;
    }); }
  }
  function around(el, i) { // the part of the picture it's in
    const { win, size, boxes } = spot, cam = sight(), { W, H } = cam; let p;
    if (i >= 0) { const [x, y, hw, hh] = boxes[i], out = look.out[i][0] + PULL; p = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [0, out + 0.06].map(z => seen(x + a * (hw + 0.14), y + b * (hh + 0.10), z, cam)))); }
    else { const t = left_[Object.keys(ON_SILL).find(k => ON_SILL[k] === '#' + el.id)]; p = [-1, 1].flatMap(a => [-0.05, 2 * t.hh + 0.14].flatMap(y => [-0.02, 0.24].map(z => { const q = [t.at[0] + a * (t.hw + 0.09), t.at[1] + y, t.at[2] + z]; return seen(look.corner - q[2] * size, win[1] - q[1] * size, win[0] + q[0] * size, cam); }))); }
    const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.max(0, Math.min(...x)), Math.max(0, Math.min(...y)), Math.min(W, Math.max(...x)), Math.min(H, Math.max(...y))];
  }
  function reach() {
    const thing = t => t.closest?.('button.gameCard, #playPack, #playPad, #playHanoi') || null;
    room.addEventListener('pointermove', e => { typed = false; if (e.pointerType === 'touch' || near) return; const on = thing(e.target); if (!on && held && e.clientX >= held.r.left && e.clientX <= held.r.right && e.clientY >= held.r.top && e.clientY <= held.r.bottom) return; hold(on); }); // it's moved out from under the mouse, perhaps, but it's still the one you mean
    room.addEventListener('pointerleave', () => hold(null)); addEventListener('keydown', () => { typed = true; }, true); addEventListener('pointerdown', () => { typed = false; }, true);
    room.addEventListener('focusin', e => { if (typed && !near) hold(thing(e.target)); }); room.addEventListener('focusout', () => { if (typed) hold(null); });
  }

  // ---- going to a game in the room, and back ----
  // Moves the room itself: into the page, where the game's buttons can go over it, or back into the window with the list of games.
  function settle(host) { if (room.parentElement !== host) { host.prepend(room); fit(); seer?.disconnect(); seer?.observe(host); stale = true; } }
  function travel(from, to, ms) {
    pace = paceFor(); const due = (fast() ? 2 * beat : beat) * 1.45; let last = 0, slow = 0, turn_ = 0; return Table3D.animate(ms, t => { if (fast() && t < 1 && turn_++ & 1) return; const now = performance.now(), gap = now - last; if (last && gap > due) { if (++slow > 2 && pace > 0.35) { pace = Math.max(0.35, pace * 0.75); slow = 0; } } else slow = 0; last = now; moving = from + (to - from) * t; waiting = false; draw(); });
  }
  // In to the dartboard or the table. `to` is the part of the window it goes in or, for the games in table3d.js, how those are being seen; `host` is where the room ends up.
  async function go(name, to, low, wide, host) {
    const was = room.parentElement, walk = !calm.matches && look?.wide && gl && was.offsetWidth; near = { name, region: to, view: to, tilt: low ? 1 : 0, wide: wide ? 1 : 0 }; inert(true); hold(null);
    for (const o of room.querySelectorAll('.was')) o.remove(); // the sky's still changing, but that picture of it is from where we were
    if (walk) { stale = false; moving = 0; draw(); await travel(0, 1, 1000); }
    moving = null; settle(host); stale = true; draw();
  }
  async function leave(host) { // and back to where you can see the shelves. The window should be open already
    settle(host); const walk = !calm.matches && gl; if (!near) return inert(false);
    if (walk) { survey(); moving = 1; pace = paceFor(); for (let i = 0; i < 4; i++) { waiting = false; draw(); await new Promise(requestAnimationFrame); } await travel(1, 0, 900); } moving = null; near = null; Closeup.clear(); inert(false); draw(); // the first few pictures are to wake the graphics card up, as it'll have dozed off during the game
  }
  let taken = null; function inert(on) { room.classList.toggle('near', on); for (const c of room.children) if (c.tagName !== 'CANVAS') c.inert = on; }

  return {
    init, redraw, draw, go, leave, lights, COMMON, onTable, onBoard, get near() { return near?.name; }, get moving() { return moving !== null; },
    swung,
    follow(view, on) { // the game on the table's being seen from somewhere else. on: it's still moving
      if (near?.name !== 'out' || moving !== null) return; const still = !on && !sliding && JSON.stringify(view) === JSON.stringify(near.view); near.view = view; if (still) return; if (on && !sliding) pace = paceFor(); sliding = on; waiting = false; draw();
    },
    take(card) { if (taken) taken.style.visibility = ''; taken = card; if (card) card.style.visibility = 'hidden'; redraw(); }, // while a game's being taken out of its box, the box isn't on the shelf
    shelf(card) { // where the front of a game's box is, for table3d.js, and half its width. Nothing if we wouldn't see it come
      const i = look?.wide && gl && spot ? look.cards.indexOf(card) : -1; if (i < 0 || i >= BOXES) return null; const [x, y, hw] = spot.boxes[i], { K, cloth, z } = CARDTABLE, s = spot.s; return { p: [(x - look.corner + Furnishings.BACK * s) / s * K, TABLE_Y + ((look.floor - y) / s - Furnishings.TOP - cloth) * K, z + (look.out[i][0] - spot.z) / s * K], half: hw / s * K };
    },
    sill(what) { // where something on the windowsill is, for table3d.js: a place in it, which ways it goes, and how long its own units are there. Nothing if we wouldn't see it come
      if (!look?.wide || !gl || !spot) return null; const thing = left_[what], { K, cloth, z } = CARDTABLE, s = spot.s, at = (...p) => { const r = onSill(thing, ...p); return [(r[0] - look.corner + Furnishings.BACK * s) / s * K, TABLE_Y + ((look.floor - r[1]) / s - Furnishings.TOP - cloth) * K, z + (r[2] - spot.z) / s * K]; }, o = at(0, 0, 0), way = p => at(...p).map((v, i) => v - o[i]), ways = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(way), unit_ = Math.hypot(...ways[0]);
      return { at, ways: ways.map(w => w.map(v => v / Math.hypot(...w))), unit: unit_, thing };
    },
    screen(p) { const v = sight(), [x, y, d] = seen(...fromGame(p), v); return [x, y, v.f / d * spot.s / CARDTABLE.K].map(k => k * UNIT * zoom); }, // where a place in table3d.js is in the window, and how big one of its units is there
    frame(name, region, low, wide, moved) { // the game needs a different part of the window, or to be seen from somewhere else, which it moves to
      if (near?.name !== name || moving !== null) return; const to = [low ? 1 : 0, wide ? 1 : 0], from = glide ? glide.now() : [near.tilt, near.wide]; near.region = region; if (glide?.to.join() === to.join()) return;
      if (calm.matches || from.join() === to.join()) { glide = null; [near.tilt, near.wide] = to; return redraw(); }
      const mine = glide = { to, now: () => [near.tilt, near.wide] }; pace = paceFor();
      Table3D.animate(650, t => { if (glide !== mine) return; const e = t * t * (3 - 2 * t); [near.tilt, near.wide] = to.map((v, i) => from[i] + (v - from[i]) * e); if (t >= 1) glide = null; waiting = false; draw(); moved?.(); });
    },
    sight() { if (stale || !spot || !look) survey(); return sight(); },
    show(to) { Object.assign(shown, to); if (near || room?.offsetWidth) redraw(); },
    get worn() { return wear; }, get shown() { return shown; }, get left() { return left_; }, get zoom() { return zoom; }, get corner() { return look.corner; }, get evening() { return evening; }, get dealt() { return dealt_ ??= Furnishings.dealt(); },
    setEvening(v) { evening = v; room?.style.setProperty('--eve', v); Spider.setEvening(v); Weather.setEvening(v); redraw(); },
    setWear(on) { wear = on; room?.classList.toggle('worn', on); redraw(); },
  };
})();
