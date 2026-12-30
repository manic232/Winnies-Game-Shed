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
  let gl, canvas, room, lid, wall, things, paint, pictures, scrap = null, labels_ = null, close_, chalk = null, flags = null, logo_ = null, pack, mat, papers, dial, litter, littered, view, painted, sill, cut, trimmings = null, evening = 0, night = 0, burn = 0, gloom = 0, hand_ = null, wear = true, wet = 0, waiting = false;
  let near = null, moving = null, spot = null, stale = true, zoom = 1, aside = 0, frame_ = { W: 1, H: 1 }, pace = 1, cost = 0, glide = null, settling = 0; // near: what we've moved in to, as { name, region, tilt, wide }, or { name: 'out', view } for the games in table3d.js; moving: how far we've got, from 0 to 1; spot: where everything is; zoom, aside and frame_: how big the shed is in the window, how far across it the picture starts, and how much of it that shows (see fit()); pace: the picture's sharpness on the way, less than 1 so that the graphics can keep up; cost: how many milliseconds a million dots take to paint; glide: the view's changing, once we're there; settling: the window's just changed size
  const shown = { darts: null, chalk: null, game: null, barrels: 'steel', frame: 'pine', out: 'klondike', table: 'green', tablewood: 'mahogany', back: 'red' }; // out: which game is on the table
  let dealt_ = null, laid = null; // what's on the dartboard and the table, and what they're made of
  const left_ = Furnishings.left, untidy = new Map(), any = (a, b) => a + Math.random() * (b - a); // untidy: how each game's box was put back
  const UNIT = 100, POST = '0.42', MOST = 8, BOXES = 40, CELL = 0.2, FULLEST = 16, PRICK = 0.0070; // 1 unit is 100 page pixels; the most shelves or plaques, and game boxes; the size of the squares that the holes from darts are sorted into, and how many there can be in one; and how far it is from the middle of a hole to its edge, which is as thick as the dart's point (see closeup.js)

  // While anything's on the move the picture's a little less sharp, so that there's a new one every time the screen wants one. Nobody can see the difference until it stops.
  const quick = () => moving !== null || !!glide || !!settling || sliding; let sliding = false;
  function measure() { // how long it takes, found out once while nothing much is going on
    if (cost || near || !gl || moving !== null || document.hidden) return; for (let i = 0; i < 3; i++) { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); cost = Math.min(cost || Infinity, (performance.now() - t) / (canvas.width * canvas.height / 1e6)); } boardUp(); /* the graphics card may be dozing for the first of them */ Closeup.warm(); clockIn(); setTimeout(ready, 300); // and the other things that'll be wanted are got ready, so there's no wait for them later
  }
  function face(t, size) { // paints the dartboard, or only adds the marks that are new since the last time
    const all = Holes.board, had = t.of; if (had && t.wear === wear && had.length <= all.length && had.at(-1) === all[had.length - 1]) { if (had.length === all.length) return; Furnishings.pit(t.art, all.slice(had.length)); } else { t.art = Furnishings.art(wear, size); Furnishings.pit(t.art, all); }
    load(t, t.art); t.wear = wear; t.of = [...all];
  }
  function boardUp() { face(close_ ??= gl.createTexture(), 2048); } // the dartboard, sharp enough to stand right in front of
  // How often the screen wants a new picture, in milliseconds. A very fast screen gets one every other time: half as many that are never late look much smoother than all of them with some missing.
  let beat = 16.7; const fast = () => beat < 6.5, budget = () => Math.min(6, (fast() ? 2 : 1) * beat * 0.55);
  // Looking out of the window's all about the view, so that's as sharp while it moves as when it's still, with fewer pictures if need be: one for every `each` that the screen could show. Only a slow computer has to have it rougher.
  const whole_ = () => (cost || 4) * frame_.W * frame_.H * (UNIT * sharp(frame_)) ** 2 / 1e6, each = () => Math.max(1, Math.round(Math.min(33, Math.max(11, whole_())) / beat)), viewPace = () => Quality.full ? 1 : Math.max(paceFor(), Math.min(1, Math.sqrt(33 / whole_())));
  function clockIn() { const gaps = []; let last = 0; const look = now => { if (last) gaps.push(now - last); last = now; if (gaps.length < 24) return requestAnimationFrame(look); const mid = gaps.sort((a, b) => a - b)[8]; if (mid > 2) beat = Math.min(16.7, mid); }; requestAnimationFrame(look); }
  const sharp = ({ W, H }) => Math.min(devicePixelRatio * zoom, Math.sqrt(9e6 / (W * H * UNIT * UNIT))) * Quality.k; // how many dots to a page pixel, for a picture that shows this much
  const least = () => Math.min(1, 0.35 / Quality.k); // as rough as it's ever drawn on the way
  const rough = () => quick() && !Quality.full && !looking; // whether to save a little work on each picture
  const paceFor = () => { if (Quality.full) return 1; const dots = frame_.W * frame_.H * (UNIT * sharp(frame_)) ** 2 / 1e6; return Math.max(least(), Math.min(1, Math.sqrt(budget() / ((cost || 4) * dots)))); };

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
uniform float uPx, uEve, uWear, uWet, uSnow, uWarm; // uWet: 1 when it's dull, which is when it's raining outside and all through the winter; uSnow: 1 when it's snowing; uWarm: how golden the daylight is this month: 1 in summer, and less than 0 when it's cool
uniform float uNight, uBurn, uDull; uniform vec3 uMoonlit; // uEve is how much of the light is the lamp's. These are how dark it is outside, how brightly the lamp's burning, what's left of the light when it's been switched off at night, and how grey the light is in here: uWet, but for the moonlight, which is the same all year
uniform sampler2D uRough; // a picture of noise(), for the marks of wear: much quicker to get ready than working it out
out vec4 o;
const vec3 SUN = normalize(vec3(0.62, -0.50, 0.70)); // towards the light by day, which comes in by the window
vec3 lampWay(vec3 w) { vec3 d = uShade - w; return normalize(d + vec3(0.0, 0.0, 0.25 * abs(d.x) + 0.55 * abs(d.y))); } // and after dark, from here to the lamp: its shade throws the light a little forwards, into the room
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
// By day it comes from the sky and the sun: more golden in some months than others, and grey when it's raining.
vec3 keyLight() { return mix(mix(mix(vec3(3.05, 2.84, 2.50), vec3(3.20, 2.84, 2.26), uWarm), vec3(2.34, 2.46, 2.60), max(uDull, 0.0)), vec3(3.15, 2.22, 1.28), uEve) * uMoonlit; }
vec3 ambient() { return mix(mix(mix(vec3(0.300, 0.305, 0.330), vec3(0.318, 0.305, 0.300), uWarm), vec3(0.268, 0.286, 0.318), max(uDull, 0.0)), vec3(0.150, 0.108, 0.082), uEve) * uMoonlit; }
float eased(float sh) { return mix(sh, 1.0, 0.55 * max(uDull, 0.0) * (1.0 - uEve)); } // shadows are fainter under a grey sky
// How brightly the light falls here: the sun through the window by day, and a lamp after dark.
float lit(vec3 w) {
  float t = max(uPane - w.x, 0.0) / SUN.x, k = 0.04 + 0.022 * t; vec2 q = abs(vec2(w.z + SUN.z * t, w.y + SUN.y * t) - uSunny.xy) - uSunny.zw;
  float sun = 0.54 + 0.04 * abs(uDull) - 0.20 * max(uDull, 0.0) + 0.78 * (1.0 - 0.95 * abs(uDull)) * smoothstep(k, -k, q.x) * smoothstep(k, -k, q.y);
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
uniform vec4 uTop; uniform vec3 uSeat[2]; uniform vec4 uSeatWay[2]; uniform vec3 uHigh; // the card table's top: its middle and half its size, from above; the stools' seats: where they are, and how big; and how high up all three are
uniform vec4 uHeat;   // the electric fire: where it is, and how bright
uniform vec4 uCandle; // the candle in the pumpkin: where it is, and how bright
uniform vec4 uBy;     // how big one of the pumpkin's units is, which way the table under it's turned, and which way it's looking
uniform float uDeep;  // and how far the shelves do
uniform vec3 uWeb;    // the corner the cobweb's in, and which way it spreads
uniform vec2 uWebBig; // how wide and how tall it is, beside its usual size
uniform float uFloor;
uniform ivec3 uCount;
uniform sampler2D uPaint, uLitter; // the words on the sign, and what's on the floor
uniform vec3 uDarts;  // the dartboard: its middle and how big it is
uniform highp sampler2D uHoles; uniform ivec4 uHoled; // where darts have missed it (see holesIn): the first square there are any in, across and down, and how many squares there are
uniform vec4 uPaper[${Pinups.MOST}], uHung[${Pinups.MOST}]; uniform int uPapers; uniform sampler2D uPins; // what's pinned up: the middle and half the size, then which way up it is (as a cosine and a sine), which picture, and whether it's on the side wall
uniform vec4 uCord; // the flex of the tree's lights: where it leaves the tree, where it gets to the socket, and how thick it is
uniform vec4 uRug; uniform vec2 uRugSize; uniform sampler2D uMat; // the rug: its middle, which way it lies, and half its size
vec3 base, N, L; float shine = 0.0;
float rect(vec2 p, vec4 b, float r) { vec2 q = abs(p - b.xy) - b.zw + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// The shadow of a box reaching from 'near' to 'far' out from the wall, from 0 to 1. It's the shape the front
// sweeps out on its way back to the wall, and it gets softer the further the edge is from what casts it.
float sweep(vec2 q, vec2 b, vec2 d, float long_, float from);
float shadow(vec2 p, vec4 b, float near, float far) {
  vec2 d = -L.xy / L.z; return sweep(p - b.xy - d * near, b.zw, d, far - near, near);
}
// The same for any oblong that's drawn along by 'd' for so 'long'. 'from' is how far it was from what it's falling on to start with.
float sweep(vec2 q, vec2 b, vec2 d, float long_, float from) {
  q *= vec2(d.x < 0.0 ? -1.0 : 1.0, d.y < 0.0 ? -1.0 : 1.0); d = max(abs(d), vec2(1e-3));
  vec2 e = d * long_, m = abs(q - e * 0.5) - b - e * 0.5, w = normalize(d);
  float h = from + clamp(max((q.x - b.x) / d.x, (q.y - b.y) / d.y), 0.0, long_), k = 0.025 + 0.16 * h;
  return smoothstep(k, -k, max(max(m.x, m.y), abs(q.x * w.y - q.y * w.x) - b.x * w.y - b.y * w.x));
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
  p /= uWebBig; float r = length(p), a = atan(p.y, p.x) / 1.5708 * 6.0, k = floor(a), t = a - k, w = 1.1 / (uPx * ${UNIT}.0 * (uWebBig.x + uWebBig.y)); if (r > 1.9 || p.x < 0.0 || p.y < 0.0) return 0.0;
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
// A hole made by the point of a dart: d is how far this is from the middle of it, in the dartboard's own size, and aa is how big a dot on the screen is. No two are quite the same shape.
float prick(vec2 d, float seed, float aa) { float a = atan(d.y, d.x), r = ${PRICK} * (1.0 + 0.09 * sin(a * 2.0 + seed) + 0.05 * sin(a * 5.0 + seed * 2.0)); return smoothstep(r + aa, r - aa - 0.002, length(d)); }
const vec3 PIT = vec3(0.008, 0.006, 0.005);
// The holes near here, from other visits and from this one. Only the ones in the same square need looking at, so it takes no longer however many there are.
vec2 pricked(vec2 at, bool shelf, float aa) {
  ivec2 c = ivec2(floor(at / ${CELL})) - uHoled.xy; vec2 got = vec2(0.0); if (c.x < 0 || c.y < 0 || c.x >= uHoled.z || c.y >= uHoled.w) return got;
  for (int i = 0; i < ${FULLEST}; i++) { vec4 h = texelFetch(uHoles, ivec2(c.x, c.y * ${FULLEST} + i), 0); if (h.w == 0.0) break; if ((h.z == 1.0) != shelf) continue; float v = prick((at - h.xy) / uDarts.z, h.w, aa); if (h.z > 1.5) got.y = max(got.y, v); else got.x = max(got.x, v); }
  return got;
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
  vec2 flat_ = kind == 6 ? w.zy : w.xy, across_ = dFdx(flat_), down_ = dFdy(flat_), mat_ = vec2(dot(w.xz - uRug.xy, uRug.zw), dot(w.xz - uRug.xy, vec2(-uRug.w, uRug.z))) / uRugSize, matX = dFdx(mat_), matY = dFdy(mat_);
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
  vec3 lamp_ = lampWay(w); L = normalize(mix(SUN, lamp_, uEve)); // the side wall has its back to the window, and by day it gets what comes back off the room
  if (kind == 6) { L = normalize(mix(normalize(vec3(-0.80, -0.50, 0.35)), lamp_, uEve)); strength = mix(0.62, 0.92, uEve); } else if (kind == 7) strength = mix(1.0, 0.72, uEve);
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
    for (int i = 0; i < uCount.x; i++) { vec4 k = uBox[i]; if (abs(k.y + k.w - w.y) < 0.3) { float back = 0.10 + uOut[i].w, half_ = (uOut[i].x - back) * 0.5, d = length(max(vec2(abs(w.x - k.x) - k.z, abs(w.z - back - half_) - half_), 0.0)); ao *= 1.0 - 0.62 * exp(-d * 9.0); sh *= 1.0 - sweep(vec2(w.x - k.x, w.z - back - half_), vec2(k.z, half_), L.xz / L.y, 2.0 * k.w, 0.0); } }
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
    float worm = step(0.70, h21(cell)); if (kind == 7) base *= 1.0 - 0.80 * uWear * worm * smoothstep(0.66, 0.74, rough(p * 0.8 + 40.0)) * smoothstep(0.13, 0.09, length(hole)); else base = mix(base, PIT, uWear * worm * step(0.70, rough(p * 0.8 + 40.0)) * prick(hole / 7.0 / uDarts.z, cell.x * 3.7 + cell.y, px / uDarts.z)); /* on the walls they look just like the holes that darts leave */
    if (kind == 7) {               // floorboards, trodden and dusty
      base *= 0.15 + 0.85 * smoothstep(0.004, 0.022, min(f, TALL - f)); base = mix(base, vec3(0.17, 0.145, 0.115), 0.40 * smoothstep(0.35, 0.65, old) * uWear);
      if (max(abs(mat_.x), abs(mat_.y)) < 1.08) {
        vec4 r = textureGrad(uMat, mat_ * 0.5 + 0.5, matX * 0.5, matY * 0.5); r *= step(max(abs(mat_.x), abs(mat_.y)), 1.0); vec2 e = (abs(mat_) - vec2(0.94, 1.0)) * uRugSize; ao *= 1.0 - 0.60 * (1.0 - r.a) * exp(-max(length(max(e, 0.0)), 0.0) * 14.0);
        base = mix(base, pow(r.rgb / max(r.a, 0.01), vec3(2.2)) * 0.95, r.a); relief = mix(relief, dot(r.rgb, vec3(0.4)), r.a); N.xy += (vec2(rough(w.xz * 1.1 + 3.0), rough(w.xz * 1.1 + 31.0)) - 0.5) * mix(0.25, 0.80, uWear) * r.a; // it never lies quite flat
      }
      if (uCord.z > -90.0) { // the flex of the tree's lights
        float r = 0.0078 * uCord.w; vec3 at = w - rd * (r / rd.y); // it's a round cord, not a painted line: this is where we look through the height of its middle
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
        vec2 d = (w.xy - uDarts.xy) / uDarts.z, g = floor(d * 11.0), h = fract(d * 11.0) - 0.2 - 0.6 * vec2(h21(g + 1.0), h21(g + 6.0));
        if (h21(g * 1.7) < 0.50 * exp(-(length(d) - 0.95) * 4.5)) base = mix(base, PIT, prick(h / 11.0, g.x * 3.7 + g.y, px / uDarts.z));
      }
      N.y += -0.75 * smoothstep(0.050, 0.012, f) + 0.60 * smoothstep(TALL - 0.045, TALL, f);
      base *= 0.10 + 0.90 * smoothstep(0.004, 0.026, f); ao *= 0.66 + 0.34 * smoothstep(0.0, 0.13, f); // each board shades the top of the one below
      float post = (p.x + 1.3) / 3.35, y = f < 0.56 ? f - 0.24 : f - 0.88; pin = vec2((fract(post) - 0.5) * 3.35 + (h21(vec2(floor(post), row)) - 0.5) * 0.07, y); turn = post;
      base = mix(base, base * vec3(0.52, 0.34, 0.24), exp(-abs(pin.x) * 30.0 - max(y, 0.0) * 5.0) * step(0.0, y) * 0.65 * uWear); // rust
      ao *= 1.0 - 0.45 * exp(-max(kind == 6 ? w.z - POST : uCorner - POST - w.x, 0.0) * 2.2); ao *= 1.0 - 0.40 * exp(-max(uFloor - w.y, 0.0) * 2.0);
      dust = kind == 0 ? web((w.xy - uWeb.xy) * vec2(uWeb.z, 1.0)) * 0.16 : uWeb.z < 0.0 ? web(vec2(w.z - POST, w.y - uWeb.y)) * 0.16 : 0.0; // the spider's, so it stays whatever the wear
    }
  }
  vec2 missed = kind == 0 || kind == 2 && front ? pricked(w.xy, kind == 2, px / uDarts.z) : vec2(0.0); base = mix(base, PIT, missed.x); // darts that missed on another visit, so whatever's been pinned up since covers them
  if (kind == 0 || kind == 6) { // posters and notes
    vec2 k = vec2(${Pinups.COLS}.0, ${Pinups.ROWS}.0), at_ = vec2(0.0), gx = at_, gy = at_, lift = at_, d = at_, slant = at_; float on = 0.0, knob = 0.0;
    for (int i = 0; i < uPapers; i++) {
      vec4 b = uPaper[i], h = uHung[i]; if ((h.w > 0.5) != (kind == 6)) continue; mat2 t = mat2(h.x, -h.y, h.y, h.x); vec2 e = t * (flat_ - b.xy) / b.zw; bool thick = h.z > ${Pinups.SWITCH - 0.5}; if (max(abs(e.x), abs(e.y)) > (thick ? 1.7 : 1.0)) continue;
      if (thick) { vec3 V = w - uCam; slant = -(t * V.zy) / max(V.x, 0.2); knob = h.z > ${Pinups.SWITCH + 0.5} ? -1.0 : 1.0; } else if (on > 0.5 && knob != 0.0) knob = 0.0;
      on = 1.0; d = e; at_ = (vec2(mod(h.z, k.x), floor(h.z / k.x)) + e * 0.5 + 0.5) / k; gx = t * across_ / b.zw * 0.5 / k; gy = t * down_ / b.zw * 0.5 / k; lift = t * ((kind == 6 ? vec2(L.z, L.y) / -L.x : L.xy / L.z) * 0.028) / b.zw * 0.5 / k;
    }
    if (on > 0.5) {
      vec4 c = textureGrad(uPins, at_, gx, gy); float below = textureLod(uPins, at_ + lift, 3.0).a;
      // The light switch stands out from the wall, and it's on the side one, so from where you are you see round the edge of it. Everything's in halves of its own size: slant is how far along you're looking for each one it stands out.
      if (knob != 0.0) {
        if (max(abs(d.x), abs(d.y)) > 0.98) { c = vec4(0.0); below = 0.0; }
        const float DEEP = 0.20; float aa = max(length(gx * k) * 2.0, 0.004), near_ = 9.0; vec2 tile = at_ - (d * 0.5 + 0.5) / k, hit = d, q_ = d;
        for (int i = 0; i <= 12; i++) { vec2 at2 = d + slant * DEEP * float(12 - i) / 12.0, r = abs(at2) - 0.590; float far = length(max(r, 0.0)) + min(max(r.x, r.y), 0.0) - 0.150; if (i == 0) q_ = at2; if (near_ > 0.0) hit = at2; near_ = min(near_, far); }
        float body = smoothstep(aa, -aa, near_), face = smoothstep(aa, -aa, length(max(abs(q_) - 0.590, 0.0)) + min(max(abs(q_.x), abs(q_.y)) - 0.590, 0.0) - 0.150); vec2 way = normalize(max(abs(hit) - 0.590, 0.0) * sign(hit) + 0.0001);
        vec3 rim = vec3(0.70, 0.655, 0.55) * (0.66 - 0.36 * way.y - 0.10 * abs(way.x)), skin = textureGrad(uPins, tile + (clamp(q_, -0.72, 0.72) * 0.5 + 0.5) / k, gx, gy).rgb;
        for (int i = 0; i <= 14; i++) { float up = 0.15 * float(14 - i) / 14.0; vec2 at2 = d + slant * (DEEP + up); if (abs(at2.x) > 0.151 || abs(at2.y) > 0.281) continue; float top = 0.075 * (1.0 - knob * at2.y / 0.281); if (up > top + 0.001) continue; // the rocker, which tips about its middle
          skin = top - up < 0.012 ? textureGrad(uPins, tile + (at2 * 0.5 + 0.5) / k, gx, gy).rgb : vec3(0.70, 0.65, 0.55) * (abs(at2.y) > 0.24 && top - up > 0.03 ? 0.62 : 0.80); break; }
        c = mix(c, vec4(mix(rim, skin, face), 1.0), body);
      }
      float a = c.a; base *= 1.0 - 0.55 * below * (1.0 - a); base = mix(base, pow(c.rgb / max(a, 0.01), vec3(2.2)) * 0.96, a);
      relief = mix(relief, 0.12 * rough(flat_ * 40.0) * uWear, a); N = mix(N, vec3(0.20 * d.x * abs(d.x), 0.24 * smoothstep(0.1, 1.0, d.y), 1.0) * vec3(vec2(0.4 + 0.6 * uWear), 1.0), a); ao = mix(ao, max(ao, 0.92), a); shine = mix(shine, 0.12, a); if (a > 0.5) pin = vec2(9.0);
    }
  }
  base = mix(base, PIT, missed.y); // this visit's go through paper as well as wood
  // Shadows on the wall.
  if (kind == 0 || kind == 4) {
    sh *= 1.0 - shadow(p, uSign, 0.0, 0.13); ao *= 1.0 - 0.34 * exp(-max(sign_, 0.0) * 9.0);
    for (int i = 0; i < uCount.x; i++) { sh *= 1.0 - shadow(p, uBox[i], 0.10 + uOut[i].w, uOut[i].x); ao *= 1.0 - 0.42 * exp(-max(rect(p, uBox[i], 0.03), 0.0) * 5.0); }
    for (int i = 0; i < ${MOST}; i++) {
      if (i < uCount.z) { sh *= 1.0 - shadow(p, uPlaque[i], 0.0, 0.07); ao *= 1.0 - 0.30 * exp(-max(rect(p, uPlaque[i], 0.03), 0.0) * 14.0); }
      if (i < uCount.y) { sh *= 1.0 - shadow(p, uShelf[i], 0.0, uDeep); ao *= 1.0 - 0.45 * exp(-max(rect(p, uShelf[i], 0.02), 0.0) * 3.5) * step(uShelf[i].y, p.y); }
    }
  }
  // The shadows of the card table and the stools. What's near their feet is done along with them, in furnishings.js.
  if (kind == 0 || kind == 6 || kind == 7 || kind == 8) {
    float up = max(w.y - uHigh.x, 0.0) / -L.y, k = 0.05 + 0.07 * up; vec2 q = abs(w.xz + L.xz * up - uTop.xy) - uTop.zw; sh *= 1.0 - mix(0.60, 0.88, uEve) * step(0.001, up) * smoothstep(k, -k, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
    for (int i = 0; i < 2; i++) { up = max(w.y - (i == 0 ? uHigh.y : uHigh.z), 0.0) / -L.y; k = 0.05 + 0.07 * up; sh *= 1.0 - mix(0.60, 0.80, uEve) * step(0.001, up) * smoothstep(k, -k, length((mat2(uSeatWay[i].x, uSeatWay[i].y, -uSeatWay[i].y, uSeatWay[i].x) * (w.xz + L.xz * up - uSeat[i].xy)) / uSeatWay[i].zw) - uSeat[i].z); }
  }
  sh = eased(sh); N = normalize(N); if (edge > 0.0) bevel(p, b, edge);
  head(pin, size, turn, slot);
  vec3 face = normalize(N.x * tx + N.y * ty + N.z * n - (dFdx(relief) * sx + dFdy(relief) * sy) * deep * uPx);
  float l = lit(w), ndl = max(dot(face, L), 0.0); vec3 H = normalize(L - rd);
  vec3 c = base * (keyLight() * ndl * sh * l * 0.78 * strength + ambient() * ao * (0.55 + 0.45 * l));
  c += keyLight() * sh * l * strength * pow(max(dot(face, H), 0.0), 24.0) * 0.035 * shine;
  if (uHeat.w > 0.0) { vec3 to = uHeat.xyz - w; float far = length(to); c += base * vec3(1.0, 0.27, 0.050) * uHeat.w * 2.6 * max(dot(face, to / far), 0.0) * smoothstep(-0.35, 0.75, -to.z / far) / (0.35 + far * far * 0.55); } // the glow of the bars
  if (uCandle.w > 0.0) { // its light on the wall and the floor, which dies away before it gets to the shelves, and the shadow of the table it's on
    vec3 to = (uCandle.xyz - w) / uBy.x; float far = length(to), ends = max(1.0 - far * far / 1.56, 0.0);
    if (ends > 0.0) { float f = min(0.29 / max(-to.y, 0.001), 1.0); vec2 q = -to.xz * f; q = vec2(q.x * cos(uBy.y) - q.y * sin(uBy.y), q.x * sin(uBy.y) + q.y * cos(uBy.y)); float open_ = mix(1.0, smoothstep(-0.13, 0.12, max(abs(q.x), abs(q.y)) - 0.43), smoothstep(0.24, 0.40, -to.y));
      c += base * vec3(1.0, 0.36, 0.065) * uCandle.w * mix(0.55, 1.0, uNight) * ends * ends * (0.10 + 0.90 * open_) * (0.35 + 0.65 * max(dot(face, to / far), 0.0)) * (0.75 + 0.25 * dot(-to / far, vec3(sin(uBy.z), 0.0, cos(uBy.z)))) * 2.3 / (0.30 + far * far); }
  }
  c += dust * (0.35 + l) * uMoonlit * mix(vec3(1.0), vec3(1.0, 0.75, 0.5), uEve);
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
    if (gl.isContextLost()) return false; // the graphics card's dropped everything: it's all built again once it's back
    if (g.ready || ext && !gl.getProgramParameter(g.p, ext.COMPLETION_STATUS_KHR)) return g.ready;
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error(g.parts.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(g.p));
    for (let i = gl.getProgramParameter(g.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(g.p, i).name.replace('[0]', ''); g.u[n] = gl.getUniformLocation(g.p, n); }
    return g.ready = true;
  }
  let usual = []; // the order that the boxes happened to be put back in, this time
  function init(c) {
    canvas = c; room = c.parentElement;
    const slots = [...room.querySelectorAll('.gameSlot')]; for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    usual = slots; room.querySelector('.later').before(...slots); // the games go back on the shelf in any old order, and none of them quite straight
    for (const s of slots) { const k = { shift: any(-0.055, 0.055), turn: any(0.008, 0.062) * (Math.random() < 0.5 ? -1 : 1), in: any(0, 0.10) }; untidy.set(s, k); s.style.setProperty('--shift', k.shift * UNIT + 'px'); s.style.setProperty('--askew', k.turn + 'rad'); } lid = room.querySelector('.lid'); room.style.setProperty('--eve', evening); room.style.setProperty('--gloom', gloom);
    gl = Graphics.on(c, { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
    if (!gl) return;
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); whole = false; room.classList.remove('painted'); });
    c.addEventListener('webglcontextrestored', () => { build(); redraw(); });
    // The light changes a little at a time: over twenty seconds before the rain or the snow comes on, and about forty as it clears up. Each time, the old picture fades away over the new one. Up at the window it moves as you look round, so there it's done in smaller steps, with nothing to fade.
    let clouds = null; const mood = () => room.style.setProperty('--wet', dull()); addEventListener('daychange', mood); mood(); const change = v => {
      if (gl && room.offsetWidth && canvas.width && look?.wide && !waiting && !near && moving === null && !glide) melting.add(wet);
      wet = v; mood(); redraw(); };
    const cloud = (to, dull) => { /* dull: what to do once it's got there */ Weather.cancel(clouds); if (wet * to < 0) wet = 0; /* from a snowy sky to a rainy one, or back */ const parts = near?.name === 'window' ? 8 : 1, by = 1 / 6 / parts, left = to - wet; if (!left) return dull?.(); change(Math.abs(left) <= by * 1.06 ? to : wet + Math.sign(left) * by); if (wet !== to || dull) clouds = Weather.after(() => cloud(to, dull), wet === to && to ? 6000 : (to ? 2900 : 6500) / parts); /* the last of it takes six seconds to fade in */ }; Weather.init(room.querySelector('#weather'), cloud);
    for (const s of slots) BoxWear.dress(s.querySelector('.gameCard'), s.dataset.box); reach(); outside();
    room.classList.add('turned'); build(); tick(); seer = new ResizeObserver(() => { fit(); stale = true; if (canvas.width && room.offsetWidth && moving === null) { if (!settling) pace = paceFor(); clearTimeout(settling); settling = setTimeout(() => { settling = 0; stale = true; redraw(); }, 160); } if (room.offsetWidth && moving === null) { survey(); turnPage(sight()); } redraw(); }); seer.observe(room.parentElement);
  }
  // The pictures that are fading away, and the light each of them was drawn in. They're all blended with the new one in one go, and only then rounded to colours that the screen can show, a little differently for each dot.
  // When they were left lying on top of each other for the browser to blend, it rounded after each one, and at night whole patches of the sky jumped up and down a shade.
  const melting = (() => {
    const MOST = 4, LASTS = 6000, pics = []; let c, g, u, fresh, to, from, stale_, last = 0, going = false; // pics: the newest first. fresh: the new picture
    const drop = i => { for (const o of pics.splice(i)) g.deleteTexture(o.t); };
    const texture = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, c.width, c.height); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); return t; };
    const copy = t => { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, canvas); };
    function ready() {
      if (c) return !!g && !g.isContextLost(); c = document.createElement('canvas'); c.className = 'was'; c.hidden = true; g = Graphics.on(c, { alpha: false, antialias: false, depth: false }); if (!g) return false; const p = g.createProgram();
      for (const [kind, text] of [[g.VERTEX_SHADER, 'void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }'], [g.FRAGMENT_SHADER, `precision highp float; precision highp int; uniform sampler2D uNew, uOld[${MOST}]; uniform float uLeft[${MOST}]; uniform int uHigh; out vec4 o;
        float any_(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        void main() { ivec2 at = ivec2(gl_FragCoord.xy); at.y = uHigh - 1 - at.y; vec3 c = texelFetch(uNew, at, 0).rgb;
          ${Array.from({ length: MOST }, (_, i) => `if (uLeft[${i}] > 0.0) c = mix(c, texelFetch(uOld[${i}], at, 0).rgb, uLeft[${i}]);`).join(' ')}
          o = vec4(c + (any_(gl_FragCoord.xy + 17.0) - 0.5) * 0.98 / 255.0, 1.0); }`]]) { const s = g.createShader(kind); g.shaderSource(s, '#version 300 es\n' + text); g.compileShader(s); g.attachShader(p, s); }
      g.linkProgram(p); g.useProgram(p); const at = n => g.getUniformLocation(p, n); g.uniform1i(at('uNew'), 0); g.uniform1iv(at('uOld'), Array.from({ length: MOST }, (_, i) => i + 1)); u = { left: at('uLeft'), high: at('uHigh') }; [from, to] = [g.createFramebuffer(), g.createFramebuffer()]; return true;
    }
    function clear() { if (!c || c.hidden) return; c.hidden = true; drop(0); g.deleteTexture(fresh); fresh = null; }
    function step(now) {
      if (pics.length && (g.isContextLost() || c.width !== canvas.width || c.height !== canvas.height)) clear(); if (!pics.length) { going = false; return; } requestAnimationFrame(step);
      if (!stale_ && now - last < (Graphics.by === 'processor' ? 150 : 30)) return; last = now; const done = pics.findIndex(o => performance.now() - o.since >= LASTS); if (done >= 0) drop(done); if (!pics.length) return clear();
      if (stale_) { copy(fresh); stale_ = false; c.style.cssText = canvas.style.cssText; } pics.forEach((o, i) => { g.activeTexture(g.TEXTURE1 + i); g.bindTexture(g.TEXTURE_2D, o.t); }); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, fresh);
      g.uniform1fv(u.left, Array.from({ length: MOST }, (_, i) => { if (!pics[i]) return 0; const t = Math.max(0, performance.now() - pics[i].since) / LASTS; return 1 - t * t * (3 - 2 * t); })); g.uniform1i(u.high, c.height); g.viewport(0, 0, c.width, c.height); g.drawArrays(g.TRIANGLES, 0, 3);
      c.style.visibility = '';
    }
    return {
      add(wet) { // the picture as it is now, before the light changes
        if (!ready()) return; if (c.hidden || c.width !== canvas.width || c.height !== canvas.height) { clear(); c.width = canvas.width; c.height = canvas.height; fresh = texture(); c.style.cssText = canvas.style.cssText; c.style.visibility = 'hidden'; /* until there's something on it */ canvas.after(c); c.hidden = false; }
        const t = texture(); copy(t); pics.unshift({ t, wet, since: performance.now() }); drop(MOST); stale_ = true; if (!going) { going = true; requestAnimationFrame(step); }
      },
      again(o, x, y, w, h) { // that part of it's been drawn again
        if (!pics.includes(o)) return; copy(fresh); for (const [where, f, t] of [[g.READ_FRAMEBUFFER, from, fresh], [g.DRAW_FRAMEBUFFER, to, o.t]]) { g.bindFramebuffer(where, f); g.framebufferTexture2D(where, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); }
        g.blitFramebuffer(x, y, x + w, y + h, x, y, x + w, y + h, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, null);
      },
      changed() { stale_ = true; }, clear, get pics() { return [...pics]; },
    };
  })();
  // Draws one part of the picture again, in the ones that are fading away too, each in its own light. Otherwise whatever's moved would still be seen where it was.
  function touchUp(bounds) {
    const now = wet, k = canvas.width / (sight().W * UNIT), x = Math.floor(bounds[0] * UNIT * k), y = Math.floor(bounds[1] * UNIT * k), w = Math.ceil(bounds[2] * UNIT * k) - x, h = Math.ceil(bounds[3] * UNIT * k) - y;
    try { if (w > 0 && h > 0) for (const old of melting.pics) { wet = old.wet; draw(bounds); melting.again(old, x, y, w, h); } } finally { wet = now; }
    draw(bounds);
  }
  const still = () => melting.clear(); // no more fading from one light to the next
  function build() {
    wall = program(WALL); cut = program(CUT, STANDING); trimmings = dropped = plant = fir = crisp = labels_ = logo_ = null; greeting = null; toy = room.querySelector('#toys'); if (!flame) Steam.init(toy); if (!flame) { flame = document.createElement('canvas'); flame.id = 'flame'; flame.hidden = true; flame.setAttribute('aria-hidden', 'true'); canvas.after(flame); front = flame.cloneNode(); front.id = 'front'; front.style.cssText = 'position: absolute; pointer-events: none'; room.querySelector('.lid').after(front); } outKey = lightKey = ''; paint = gl.createTexture(); pictures = scrap = close_ = chalk = flags = pack = mat = papers = dial = laid = view = sill = litter = littered = null; grain();
    things = Object.fromEntries(['darts', 'window', 'table', 'shelf', 'heater', 'bin', 'crate', 'cartons', 'clock', 'lamp'].map(k => [k, program(COMMON + Furnishings[k])]));
    things.village = program(PLAIN, SHEET); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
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
    look.cards = all('button.gameCard'); look.out = look.cards.map(c => { const k = untidy.get(c.closest('.gameSlot')), out = 0.10 + most * (1.04 - k.in) * Games.boxOf(c.closest('.gameSlot').dataset.box)[1]; c.parentElement.style.setProperty('--front', (out + pulled(c) * PULL) * UNIT + 'px'); return [out, Math.sin(k.turn), Math.cos(k.turn)]; });
    room.style.setProperty('--lip', deep * UNIT + 1 + 'px'); look.lid = [l[0] - l[2], l[1] - l[3]];
    Spider.place([0, 1].map(i => Math.round((look.web[i] - look.lid[i]) * UNIT)));
  }
  const plaqued = () => all('nav button').filter(b => b.offsetWidth);
  // Turns something flat on the page to where it belongs in the room: `from` is where its top left corner goes, and x, y and z which way and how far each of its own pixels goes.
  function turned(el, at, from, x, y, z, v) {
    const u = UNIT, r = from.map((k, i) => k * u - v.c[i] * u), F = v.f * u, mx = v.m[0] * u + aside - at[0] * u, my = (v.m[1] - at[1]) * u, col = k => { const d = dot(v.ahead, k); return [mx * d + F * dot(v.right, k), my * d + F * dot(v.down, k), 0, d]; }, o = col(r); o[2] = 1000;
    el.style.transform = `matrix3d(${[...col(x), ...col(y), ...col(z), ...o].map(k => (k / F).toFixed(9)).join()})`;
  }
  // The outline round some places in the picture.
  function outlineOf(pts) {
    pts = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = list => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; };
    return [...half(pts), ...half(pts.reverse())];
  }
  // Which order to draw the things on the floor and the wall in, once any of them have been moved, so that the nearer ones are in front. spot.plan has the part of the floor each of them's over.
  const TURNS = ['darts', 'table', 'heater', 'crate', 'bin', 'tree', 'cartons', 'lamp'], apart = (a, b) => a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2];
  const joined = (a, b) => a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b; // the part of the picture that has both of these in it
  // Whether one of them could ever hide part of the other: only if they're in the same direction from us. Anything that comes up beside us counts as being in every direction.
  const inLine = (a, b, x, z) => { const [[l, r], [m, n]] = [a, b].map(p => p[3] > z - 0.05 ? [-9, 9] : [Math.min(...[p[2], p[3]].map(q => (p[0] - x) / (z - q))), Math.max(...[p[2], p[3]].map(q => (p[1] - x) / (z - q)))]); return l < n && m < r; };
  const behind = (a, b, x) => a[3] <= b[2] + 0.01 || !(b[3] <= a[2] + 0.01) && (a[0] >= b[1] ? x < a[0] : b[0] >= a[1] && x > a[1]);
  function inTurn([x, , z]) {
    const left = TURNS.filter(k => spot.plan[k]), out = [], first = (a, b) => apart(spot.plan[a], spot.plan[b]) ? behind(spot.plan[a], spot.plan[b], x) : TURNS.indexOf(a) < TURNS.indexOf(b);
    const next = test => left.findIndex(a => left.every(b => a === b || !test(b, a))), far = k => { const p = spot.plan[k]; return Math.hypot((p[0] + p[1]) / 2 - x, (p[2] + p[3]) / 2 - z); };
    while (left.length) { // they can go round in a circle, each behind the next, and then only the ones that are really in each other's way matter
      let i = next(first); if (i < 0) i = next((b, a) => inLine(spot.plan[b], spot.plan[a], x, z) && first(b, a)); if (i < 0) i = left.reduce((most, k, j) => far(k) > far(left[most]) ? j : most, 0); out.push(...left.splice(i, 1));
    } return out;
  }
  function turnPage(v) {
    turned(lid, look.lid, [...look.lid, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], v); if (!look.wide) return;
    const { darts: [dx, dy, big], z, s } = spot, corner = look.corner, size = el => { const p = flat(el); return [p[0] - p[2], p[1] - p[3]]; }, on = (x, y, z_) => [corner - (spot.back - x) * s, look.floor - (y + spot.high) * s, z + z_ * s];
    const b = all('#playDarts')[0], t = all('#playKlondike')[0];
    { const o = all('#lookOut')[0], [at, y] = spot.win, g = spot.size, [gw, gh] = glass(); turned(o, size(o), [corner, y - gh * g, at - gw * g], [0, 0, 2 * gw * g * UNIT / o.offsetWidth], [0, 2 * gh * g * UNIT / o.offsetHeight, 0], [-1, 0, 0], v); }
    { const o = all('#lampSwitch')[0], p = spot.hung.find(p => p.tile === Pinups.SWITCH); o.hidden = !p; if (p) turned(o, size(o), [corner, p.y - p.hh, p.x - p.hw], [0, 0, 2 * p.hw * UNIT / o.offsetWidth], [0, 2 * p.hh * UNIT / o.offsetHeight, 0], [-1, 0, 0], v); }
    { const o = all('#oddment')[0]; o.hidden = !spot.pile || !!spot.gone?.has('cartons'); if (!o.hidden) { const [[a_, h_, d_, way], [hw, on_, l]] = Furnishings.slip(left_.pile, [...long('cartons')].reverse()), { x: X, z: Z, k } = spot.pile, w = hw + 0.03, H = 0.095, h = h_ - 0.045, a = a_ + Math.sin(way) * (on_ + 0.04), d = d_ + Math.cos(way) * (on_ + 0.04); turned(o, size(o), [X - d * k, look.floor - (h + H) * k, Z + (a - w) * k], [0, 0, 2 * w * k * UNIT / o.offsetWidth], [0, 2 * H * k * UNIT / o.offsetHeight, 0], [-1, 0, 0], v); } } // the page in the boxes: see diary.js
    const r = 1.9 * big * UNIT / b.offsetWidth; turned(b, size(b), [dx - 0.95 * big, dy - 0.95 * big, 0.20 * big], [r, 0, 0], [0, r, 0], [0, 0, 1], v);
    for (const [id, p] of [['#playPack', left_.sill], ['#playPad', left_.pad], ['#playHanoi', left_.tower], ['#playCube', broadside(cubeAt(), v)]]) { const d = all(id)[0], off = spot.gone?.has(PUT[id]); d.style.display = off ? 'none' : ''; if (off) continue; if (id === '#playHanoi' && (d.hidden = shown.out === 'hanoi') || id === '#playCube' && (d.hidden = !ledge() || shown.out === 'cube')) continue; const { hw, hh, hd, across: a, up, out } = p, w = spot.size * 2 * hw * UNIT / d.offsetWidth, h = spot.size * 2 * hh * UNIT / d.offsetHeight, room_ = ([x, y, z_], k) => [-z_ * k, -y * k, x * k]; turned(d, size(d), onSill(p, -hw, 2 * hh, 2 * hd), room_(a, w), room_(up, -h), room_(out, 1), v); }
    const { hx, hz, half, rim } = CARDTABLE, X = hx * spot.broad * long('table')[0] + half, Z = hz * spot.broad * long('table')[1] + half; turned(t, size(t), on(-X, rim, -Z), [2 * X * s * UNIT / t.offsetWidth, 0, 0], [0, 0, 2 * Z * s * UNIT / t.offsetHeight], [0, -1, 0], v);
    // The game that's on it can be clicked as well, wherever it stands up above the table: that's the outline of its corners.
    const g = all('#playOut')[0], pts = !shown.out || shown.out === 'klondike' || near ? [] : Table3D.edges.flatMap(([x, y, z_]) => [[x, y, z_], [x, TABLE_Y, z_]]).map(p => seen(...fromGame(p), v)).filter(p => p[2] > 0.1); g.hidden = pts.length < 3; if (g.hidden) return;
    const hull = outlineOf(pts);
    const L = Math.min(...hull.map(p => p[0])), T = Math.min(...hull.map(p => p[1])), R = Math.max(...hull.map(p => p[0])), B = Math.max(...hull.map(p => p[1])); Object.assign(g.style, { left: L * UNIT + aside + 'px', top: T * UNIT + 'px', width: (R - L) * UNIT + 'px', height: (B - T) * UNIT + 'px', clipPath: `polygon(${hull.map(p => `${((p[0] - L) * UNIT).toFixed(1)}px ${((p[1] - T) * UNIT).toFixed(1)}px`)})` });
  }
  // A place on the pack of cards or the pad that's leaning on the windowsill: across from its middle, up from its foot and out from its back.
  function onSill(thing, x, y, z) { const { at, across, up, out } = thing, { win, size } = spot, p = at.map((v, i) => v + across[i] * x + up[i] * y + out[i] * z); return [look.corner - p[2] * size, win[1] + (lower() - p[1]) * size, win[0] + p[0] * size]; }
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
  const along = s => { const { c, f, sin, cos, m, corner } = look, k = (s - m[0]) / f, u = corner - c[0]; return c[2] - u * (cos - k * sin) / (sin + k * cos); }; // how far along the side wall an upright line in the picture is

  // ---- what's where ---- Read off the page, and only done again when it changes.
  let changer = null; // see rearrange()
  // While you're customising the shed you can see how each of the things that take turns by the wall would look: 'plant', 'christmas' or 'halloween'. Otherwise it goes by the date.
  let dressed = ''; const standing = () => dressed || Daylight.special(), festive = () => look.wide && Daylight.special() === 'christmas';
  const ONE = [1, 1], long = id => spot.long?.[id] || ONE, gap = () => [0.87 * long('window')[0], 0.47 * long('window')[1]], glass = () => gap().map(v => v - 0.06), lower = () => 0.47 * (long('window')[1] - 1); // long: how much wider and deeper (or taller) each thing is than its size makes it. gap: half the hole that the window's in; glass: half of what you can see through; lower: how much further down its sill is
  const PILE = 0.7533; // how big the cardboard boxes are
  const BROAD = 1.096, GROWN = 1.1545; // how broad the table is beside the measurements in CARDTABLE, which are what the games on it go by, and how big the tree, plant or pumpkin is
  function survey() {
    changer?.(left_); arrange(); const { W, H, corner, wide } = look;
    const cards = all('button.gameCard').slice(0, BOXES), boxes = cards.map(c => { const slot = c.closest('.gameSlot'), b = flat(slot), all_ = 0.88 * b[2], half = all_ * Games.boxOf(slot.dataset.box)[0]; return [b[0] + untidy.get(slot).shift, b[1] - b[3] + 2 * all_ - half, half, half]; }), cells = all('.gameSlot, .later:not(.alone)').map(flat), plaques = plaqued().map(flat), shelf = flat(all('.shelf')[0]), sign = flat(all('.sign')[0]), end = cells.at(-1), b = cells[0][2] * 2; // b: the room for a box, which they more or less fill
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
    const hides = at => [[-1.14, 0.04, 2.27], [1.14, 0.04, 2.27]].map(([x, y, z]) => [x, y + 1.46, z]).some(p => { const [x, y] = at_(...p, at); return full.some(([r, b]) => x < r + 0.12 && y < b + 0.05); });
    // The middle of the table's in line with the middle of the window, so the window's right beside us when we sit down. It's a bit higher than that 1.46 now, so its corner may just reach the last label.
    let z = 0; if (wide) { win = [far - 0.24 - 1.04 * size, look.m[1] - (look.m[1] - 0.22) / (seen(corner, look.m[1] + 1, far)[1] - look.m[1]) + 0.63 * size]; z = win[0]; for (let i = 0; i < 24 && hides(z); i++) z += 0.1 * s; } // but never in front of a box, a label or a button
    const wide_ = 0.68 * s, off = 0.62 + left_.heater[0], metre = 1.77 * s;
    // The fire goes between the rug and the table.
    let fire = 0; if (wide) { const edge = Math.min(...[-1.14, 1.14].flatMap(x => [0.12, 2.42].map(y => at_(x, 1.3, y, z)[0])), at_(left_.stool2[1] - 0.42, 0.80, 1.27 - left_.stool2[0] + 0.42, z)[0]); fire = corner - 0.75 * wide_; while (fire > left + 2 && seen(fire + 0.56 * wide_, look.floor, off * wide_)[0] > edge - 0.10 - 0.25 * left_.heater[2]) fire -= 0.05; }
    // The lamp hangs over the middle of the card table, and we only see the bottom of its flex. The clock's above the window, which is lowered (or made smaller) to leave it room.
    const [lx, , lz] = [corner - Furnishings.BACK * s, 0, z], up_ = (x, z_, Y) => look.c[1] + (Y - look.m[1]) * seen(x, 0, z_)[2] / look.f, lamp = { size: 0.33 * s }, hang = z_ => { lamp.out = z_; lamp.x = wide ? seen(lx, 0, z_)[0] : 0; lamp.at = [lx, wide ? look.floor - 4.3415 * s : 0]; lamp.half = wide ? lamp.size * look.f / seen(lx, 0, z_)[2] : 0; }; hang(lz);
    const clock = { r: 0.165 * metre }; if (wide) {
      clock.z = win[0]; clock.y = up_(corner, clock.z + clock.r, 0) + 1.35 * clock.r; const foot = clock.y + 1.30 * clock.r;
      size = Math.min(size, (look.floor - 1.52 * s - foot) / 1.37); win = [win[0], Math.max(win[1], foot + 0.66 * size)]; // always over the middle of it, like the table
      for (let i = 0; i < 40 && seen(corner, 0, clock.z - clock.r)[0] < lamp.x + 1.12 * lamp.half; i++) hang(lamp.out - 0.025 * s); // if the lamp would be in front of the clock, it's hung a bit further along the table
    }
    // The rug's at the bottom left, far enough along to make way for the tree (it's a plant when it isn't December), and the walls have whatever there's room for.
    const { RUG } = Pinups, rug = { w: RUG.w * metre / 2, h: RUG.h * metre / 2, turn: RUG.turn }; const xmas = wide && standing() === 'christmas', tree = wide && [left + 0.37 * metre, 0.5645 * metre]; rug.x = left + rug.w + (0.60 + RUG.x * 0.3) * metre; rug.x = Math.min(rug.x, fire - 0.66 * wide_ - 0.06 * metre - rug.w); rug.z = rug.h + (0.10 + RUG.z) * metre;
    // The basket's somewhere along the main wall, between the tree and the fire.
    const from_ = left + 0.92 * metre, hot = fire - 0.95 * wide_ - 0.12 * metre, to_ = hot - 0.45 * metre, bin = wide && to_ > from_ - 0.12 * metre && { x: from_ + Math.max(0, to_ - from_) * left_.bin[0], z: (0.17 + left_.bin[1]) / 0.30, h: 0.30 * metre }; // nothing that burns goes near the fire
    // The box of whatever's being played leans on the wall between it and the fire, as near the table as it can be, so you can see it from there, but far enough along that the table's edge isn't in front of it. Room's kept for it when there isn't one, so that nothing has to move.
    let crate = null; if (bin) {
      const half = 0.44 * b, need = half * 1.12, apart = 0.40 * bin.h + 0.07 * metre + need, [along_, turn, lean] = left_.crate, last = hot - need, seen_ = corner - (Furnishings.BACK + CARDTABLE.hx * (2 * BROAD - 1) + CARDTABLE.half + 1.08) * s - half, x = Math.min(last - 0.12 * metre * along_, seen_ - 0.06 * metre * along_);
      if (x - apart > from_) { bin.x = from_ + (x - apart - from_) * left_.bin[0]; crate = { x, half, turn, lean }; }
    }
    if (bin) { const missed = left_.bin[2 + 1]; bin.ball = crate ? -Math.abs(missed) : bin.x + missed * bin.h > hot ? -Math.abs(missed) : missed; }
    // The boxes that the games came in are piled up on the right of the window, and most of the pile's out of the picture. It keeps clear of your stool.
    let pile = null; if (wide) { const k = PILE * metre / 2, back_ = Furnishings.BACK + CARDTABLE.hx * (BROAD - 1), [a, b] = left_.stool, near_ = corner - (back_ - a) * s + 0.40 * s > corner - 0.95 * k; pile = { x: corner, z: Math.max(win[0] + 0.7762 * size, near_ ? z + (b + 1.01 * (BROAD - 1) + 0.40) * s + 0.02 * metre : 0), k }; }
    let hung = []; if (wide) {
      const [dx, dy] = darts, top_ = x => look.c[1] - look.m[1] * seen(x, 0, 0)[2] / look.f + 0.08, boxTop = Math.min(...boxes.map(b => b[1] - b[3])) - 0.22, l = left + 0.10, sl = sign[0] - sign[2] - 0.16, sr = sign[0] + sign[2] + 0.18, post = corner - Number(POST) - 0.10, web = look.web[1], under = win[1] + 0.71 * size + 0.10, table = look.floor - (CARDTABLE.TOP + 0.08) * s;
      const bare = [{ l, r: sl, t: top_(l), b: boxTop }, { l, r: sl, t: top_(l), b: boxTop }, { l, r: rows[0][0] - rows[0][2] - 0.14, t: dy, b: dy }, { l: sr, r: post, t: web + 1.45, b: boxTop }].map(z => ({ side: 0, ...z }));
      const sideOn = [{ l: Number(POST) + 0.14, r: Math.min(win[0] + 0.9 * size, far - 0.15), t: under, b: table + 0.02 * metre, most: 4 }].map(z => ({ side: 1, ...z }));
      hung = Pinups.hang([...bare, ...sideOn, ...sideOn], [...plaques.map(p => ({ side: 0, l: p[0] - p[2] - 0.12, r: p[0] + p[2] + 0.16, t: p[1] - p[3] - 0.10, b: p[1] + p[3] + 0.16 })), { side: 0, l: dx - 1.02 * big, r: dx + 1.02 * big, t: dy - 1.02 * big, b: dy + 1.02 * big }, { side: 0, l: dx - 2.7 * big, r: dx - 1.08 * big, t: dy - 1.05 * big, b: dy + 1.05 * big }], metre, { side: 0, l: dx + 0.022 * metre, r: dx + 0.323 * metre, t: dy + 0.84 * big, b: dy + 0.84 * big + 0.50 * metre }, !near, [{ tile: Pinups.NEWS, side: 1, x: pile.z - 0.165 * metre, y: win[1] + 0.665 * size + 0.215 * metre, tilt: 0.085 }, { tile: Pinups.SWITCH, side: 1, x: Math.min(win[0] + 1.03 * size + 0.085 * metre, far - 0.05634 * metre), y: win[1] + 0.05 * size, tilt: 0 }]); // the calendar's always on its hook under the dartboard, a little to the right so that the plant and the tree don't cover up the days, the light switch is on the right of it, and the piece out of the paper's over the boxes
    }
    spot = { long: {}, lamp, clock, rug, bin, crate, pile, tree, grown: GROWN * metre, broad: BROAD, high: Furnishings.TOP, back: Furnishings.BACK + CARDTABLE.hx * (BROAD - 1), xmas, hung, boxes, cells, plaques, shelf, sign, end, rows, size, win, darts, s, metre, wide_, off, fire, z, sides: cards.flatMap(c => getComputedStyle(c).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(v => (v / 255) ** 2.2)) }; spot.first = darts; changer?.(left_, spot); stale = false; tidy();
  }

  // ---- moving in ----
  // The view from close up: in front of the dartboard, or over the card table as you'd see it from the stool. `region` is the part of the window it has to fit in, in pixels.
  let kept = null; // the last view of the cards. Everything that's laid out asks for it, dozens of times for each picture, and it takes a while to work out
  function nearView(to) {
    if (to.name !== 'klondike') return viewFor(to); const { region: r, tilt, wide } = to, key = [r.x, r.y, r.w, r.h, r.across, r.down, tilt, wide, zoom, look.corner, look.floor, Cards.laid(shown.game).half].join();
    if (kept?.key !== key || kept.spot !== spot) kept = { key, spot, view: viewFor(to) }; return { ...kept.view };
  }
  function viewFor({ name, region, tilt = 0, wide = 0, view, lean }) {
    if (name === 'klondike' && wide) { // zoomed out, it's seen from the same place as the games in table3d.js, so the table doesn't change size from one to the next
      const far = viewFor({ name: 'out', view: Table3D.outlookOf('dots', { x: region.x, y: region.y, w: region.w, h: region.h }, { w: region.across, h: region.down }, tilt) }); if (wide === 1) return far;
      const by = viewFor({ name, region, tilt }), mix = (a, b) => a + (b - a) * wide; return facing({ c: by.c.map((k, i) => mix(k, far.c[i])), yaw: 0, pitch: mix(by.pitch, far.pitch), f: mix(by.f, far.f), m: by.m.map((k, i) => mix(k, far.m[i])), W: far.W, H: far.H });
    }
    if (name === 'window') { // right up to it, with the frame round the edges. `lean` is which way you're looking, from -1 to 1 across and down: you move your head the other way a little to see round the frame, so it slides against what's outside
      const { win, size } = spot, { W, H } = frame_, d = 2.5, [u, v] = lean, [gw, gh] = glass(), f = Math.min(0.84 * W / (2 * gw), 0.78 * H / (2 * gh)) * (d + 0.15), by = f / (d + 0.15);
      return facing({ c: [look.corner - d * size, win[1] - 0.05 * v * size, win[0] - 0.10 * u * size], yaw: Math.PI / 2, pitch: 0, f, m: [W / 2 - u * (0.10 * by + 0.018 * W), H * 0.485 - v * (0.05 * by + 0.012 * H)], W, H });
    }
    const dot_ = UNIT * zoom; if (name === 'out') { // where the game that's out on the table is seen from, as table3d.js has it
      return facing({ c: fromGame(view.eye), yaw: 0, pitch: view.pitch, f: view.f / dot_, m: view.m.map(v => v / dot_), W: view.w / dot_, H: view.h / dot_ });
    }
    const r = { x: region.x / dot_, y: region.y / dot_, w: region.w / dot_, h: region.h / dot_ }, W = region.across / dot_, H = region.down / dot_, v = { f: W * 1.18, yaw: 0, pitch: 0, m: [0, 0], W, H };
    if (name === 'darts') { // 10.04 is the proper 2.37 m from the face of the board, as the outside of the double ring, 0.72 from the middle, is really 170 mm
      const [x, y, big] = spot.darts, l = -2.62 * big, w = 3.66 * big, d = Math.max(v.f / Math.min(r.w / w, r.h / (2.10 * big)), 10.04 * big), k = v.f / d; v.c = [x - 0.4 * big, y, 0.2 * big + d];
      v.m = [Math.max(W / 2, r.x - k * l) - k * 0.4 * big, Math.max(r.y + 1.05 * big * k, Math.min(H / 2, r.y + r.h - 1.05 * big * k))]; return facing(v); // the board's in the middle of the window, unless that would leave the slate out of the picture
    }
    v.pitch = 1.10 + (tilt < 0 ? 1.10 - Table3D.ABOVE : -0.30) * tilt; facing(v); const mid = onTable([0, 0.04, 0]), half = Math.max(0.90, Cards.laid(shown.game).half + 0.02), pts = [[-half, -0.66], [half, -0.66], [-half, 0.775], [half, 0.775]].map(([x, z]) => onTable([x, 0.04, z]));
    const from = d => { v.c = mid.map((k, i) => k - v.ahead[i] * d); const p = pts.map(q => seen(...q, v)), [l, t] = [0, 1].map(i => Math.min(...p.map(q => q[i]))), [a, b] = [0, 1].map(i => Math.max(...p.map(q => q[i]))); return [a - l, b - t, (l + a) / 2, (t + b) / 2]; };
    let lo = spot.s * 1.2, hi = spot.s * 60; for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2, b = from(d); if (b[0] <= r.w && b[1] <= r.h) hi = d; else lo = d; }
    const b = from(hi); v.m = [r.x + r.w / 2 - b[2], r.y + r.h / 2 - b[3]]; return v;
  }
  // The parts of the picture that the top of the card table doesn't cover, as left, top, right and bottom. It's most of what there is to see from close up, so there's no need to draw the wall and the floor behind it.
  function round(cam) {
    const { hx, hz, cloth } = CARDTABLE, [a, b] = long('table').map(v => v * spot.broad * 0.94), [p, q, r, s] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => seen(...onTable([x * hx * a, cloth, z * hz * b]), cam)), { W, H } = cam, whole = [[0, 0, W, H]]; if ([p, q, r, s].some(e => e[2] < 0.1)) return whole;
    const l = Math.max(0, p[0], s[0]), t = Math.max(0, p[1], q[1]), e = Math.min(W, q[0], r[0]), f = Math.min(H, r[1], s[1]); if (e - l < 1 || f - t < 1) return whole; return [[0, 0, W, t], [0, t, l, f], [e, t, W, f], [0, f, W, H]].filter(([a, b, c, d]) => c > a && d > b);
  }
  function sight() { // the view just now
    const home = { c: look.c, yaw: look.yaw, pitch: 0, f: look.f, m: [look.m[0] - aside / UNIT, look.m[1]], ...frame_, ...near?.start }; if (!near) return facing(home); // start: where we set off from, if it wasn't there
    const to = nearView(near); if (moving === null) return to; const t = moving, e = t * t * (3 - 2 * t), mix = (a, b) => a + (b - a) * e; home.W = to.W; home.H = to.H;
    return facing({ c: home.c.map((k, i) => mix(k, to.c[i])), yaw: mix(home.yaw, to.yaw), pitch: mix(0, to.pitch), f: mix(home.f, to.f), m: home.m.map((k, i) => mix(k, to.m[i])), W: to.W, H: to.H });
  }
  const seat = k => { const [x, z, turn] = left_[k]; return [x, z + Math.sign(z) * 1.01 * (spot.broad * long('table')[1] - 1), turn]; }; // where a stool is from the middle of the table, which is further if that's broader
  // Your own stool comes out when you point at the table, stays there while you're sitting at it, and goes back in as you get up. If you got there another way, it comes out as you sit down.
  let ready_ = 0; const mine = () => { const [x, z, turn] = seat('stool'), t = moving ?? 1; return [x, z + 0.16 * (near?.name === 'klondike' || near?.name === 'out' ? Math.max(t * t * (3 - 2 * t), ready_) : pulled(all('#playKlondike')[0])), turn]; }; // ready_: how far out it was already when you clicked
  const onTable = ([x, y, z]) => [look.corner - (spot.back - x) * spot.s, look.floor - (y + spot.high) * spot.s, spot.z + z * spot.s], onBoard = ([x, y, z]) => [spot.darts[0] + x * spot.darts[2], spot.darts[1] - y * spot.darts[2], z * spot.darts[2]];
  // The game that's out, unless it's Klondike, is drawn by table3d.js as if it were on this table. It's done again when anything on it, the light or the view changes.
  let flame = null, front = null, onto = null, aside_ = null, toy = null, outKey = '', lightKey = ''; const SUN = [0.62, -0.50, 0.70], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, mixed = (a, b) => a.map((v, i) => v + (b[i] - v) * evening);
  function lightWay(w) { // and which way that comes from, as in COMMON
    const d = [...spot.lamp.at, spot.lamp.out].map((v, i) => v - w[i]); d[2] += 0.25 * Math.abs(d[0]) + 0.55 * Math.abs(d[1]); return unit(mixed(unit(SUN), unit(d)));
  }
  function litAt([x, y, z]) { // lit(), in COMMON
    const { size, win } = spot, sun = unit(SUN), t = Math.max(look.corner + 0.16 * size - x, 0) / sun[0], k = 0.04 + 0.022 * t, step = q => { const u = Math.max(0, Math.min(1, (k - q) / (2 * k))); return u * u * (3 - 2 * u); }, w = dull(), dx = (x - lightX()) / 1.25, dy = y - look.H * 0.24;
    const day = 0.54 - 0.16 * w + 0.78 * (1 - 0.95 * w) * step(Math.abs(z + sun[2] * t - win[0]) - gap()[0] * size) * step(Math.abs(y + sun[1] * t - win[1]) - gap()[1] * size), [sx, sy] = spot.lamp.at, dark = 0.16 + 1.02 * Math.exp(-(dx * dx + dy * dy) * 0.040 * Math.max(0.35, Math.min(1, 230 / (look.W * look.W)))) + 0.34 * Math.exp(-((x - sx) ** 2 + (z - spot.lamp.out) ** 2) * 0.10) * (y > sy ? 1 : 0); return day + (dark - day) * evening;
  }
  const fromGame = ([x, y, z]) => onTable([x / CARDTABLE.K, CARDTABLE.cloth + (y - TABLE_Y) / CARDTABLE.K, (z - CARDTABLE.z) / CARDTABLE.K]); // where a place in table3d.js is in the room
  const warm = () => Village.warmth() * (1 - gloom); // as uWarm. The moon's the same colour all year
  function grey() { return Village.wintry() ? 1 : Math.max(wet, 0); } // as uWet. The winter's dull whatever the weather
  function dull() { const w = grey(); return w + (Math.max(wet, 0) - w) * gloom; } // as uDull: by moonlight only the rain makes it any duller
  // What's left with the lamp switched off at night: a little moonlight, from the window. It's the same wherever you are, as a room doesn't get any lighter because you've sat down.
  const left_over = () => [0.034, 0.048, 0.082].map(v => 1 + (v - 1) * gloom);
  // The lamp comes on by itself as it gets dark, and hand_ is what the switch by the window has been set to since, until the lamp would have been like that anyway. By day it only adds a little to the daylight.
  const glowing = () => hand_ ?? night > 0.5;
  function relight() {
    if (hand_ === true && night > 0.97 || hand_ === false && night < 0.03) hand_ = null; evening = hand_ === null ? night : hand_ ? 0.34 + 0.66 * night : 0; burn = hand_ === null ? night : +hand_; gloom = hand_ === false ? night : 0;
    room?.style.setProperty('--eve', evening); room?.style.setProperty('--gloom', gloom); room?.style.setProperty('--wet', dull()); const b = room?.querySelector('#lampSwitch'); if (b) b.setAttribute('aria-pressed', glowing()); Spider.setEvening(evening, gloom); redraw();
  }
  function flick() { if (near || moving !== null) return; hand_ = !glowing(); Sound.flick(glowing()); still(); relight(); }
  function lightTable() { // the light that falls on the card table, for everything that's on it
    const rain = dull(), sky = (a, b, c) => a.map((v, i) => { const s = v + (b[i] - v) * warm(); return s + (c[i] - s) * rain; }), key = [evening, dull(), warm(), spot.z, spot.s, spot.high, spot.broad, ...long('table'), ...gap(), spot.size, look.corner, look.W, ...spot.win, ...left_over()].join(); if (lightKey === key) return; lightKey = key; const here = litAt(onTable([0, CARDTABLE.cloth, 0])), way = lightWay(onTable([0, CARDTABLE.cloth, 0])), dim = 1 - 0.29 * evening; // it's nearly overhead, so the top of the table would be too bright without this
    // The lamp's less orange on the games than on the walls, or it would turn blues grey and bleach the pale squares: your eyes make the same allowance.
    Table3D.setWorld({ lit: { key: mixed(sky([3.05, 2.84, 2.50], [3.20, 2.84, 2.26], [1.90, 2.00, 2.11]), [2.24, 1.86, 1.43]).map(v => v * here * dim * 0.78 / 0.62), amb: mixed(sky([0.300, 0.305, 0.330], [0.318, 0.305, 0.300], [0.348, 0.372, 0.413]), [0.142, 0.114, 0.098]).map(v => v * (0.55 + 0.45 * here) * (1 + 0.45 * evening)), lamp: [1, 1, 0], eve: evening, dark: left_over() }, way: [way[0], -way[1], way[2]] });
  }
  // What's on the table goes in a picture of its own, in front of the shelves and everything on them. While you're playing a game, table3d.js shows it itself, and beside the cards there's only the cradle.
  function setOut(cam, scale, only) { const had = CARDTABLE.K; if (only) CARDTABLE.K = CARDTABLE.BASE; try { paintOut(cam, scale, only); } finally { CARDTABLE.K = had; } } // with no game there, it's the usual size
  function paintOut(cam, scale, only) {
    const { K, cloth, z: mid } = CARDTABLE, [x, z] = left_.cradle, tall = Table3D.tall, ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => seen(...onTable(only === 'cards' ? [x + (i & 1 ? 0.80 : -0.80), i & 2 ? 0.61 : cloth, z + (i & 4 ? 0.45 : -0.45)] : [(i & 1 ? 1 : -1) * CARDTABLE.hx * spot.broad * long('table')[0], i & 2 ? tall : cloth, (i & 4 ? 1 : -1) * CARDTABLE.hz * spot.broad * long('table')[1]]), cam)); if (only !== 'cards') for (const p of Table3D.boxAround()) ends.push(seen(...fromGame(p), cam)); if (ends.some(e => e[2] < 0.05)) return;
    const [l, t] = [0, 1].map(k => Math.max(0, Math.min(...ends.map(e => e[k])))), r = Math.min(cam.W, Math.max(...ends.map(e => e[0]))), b = Math.min(cam.H, Math.max(...ends.map(e => e[1]))); if (r - l < 0.1 || b - t < 0.1) return;
    const w = Math.round((r - l) * UNIT * scale), h = Math.round((b - t) * UNIT * scale), key = [w, h, K, lightKey, wear, Table3D.changes, only, l, t, ...cam.c, cam.yaw, cam.pitch].join(); toy.hidden = false; if (outKey === key) return;
    const m = Closeup.matrix(cam), k = spot.s / K, o = onTable([0, cloth - TABLE_Y / K, -mid / K]), room_ = [m.slice(0, 4).map(v => v * k), m.slice(4, 8).map(v => -v * k), m.slice(8, 12).map(v => v * k), [0, 1, 2, 3].map(i => m[i] * o[0] + m[4 + i] * o[1] + m[8 + i] * o[2] + m[12 + i])];
    const cx = (l + r) / cam.W - 1, cy = 1 - (t + b) / cam.H, sx = cam.W / (r - l), sy = cam.H / (b - t), vp = new Float32Array(room_.flatMap(c => [(c[0] - cx * c[3]) * sx, (c[1] - cy * c[3]) * sy, c[2], c[3]])), from = [(cam.c[0] - o[0]) / k, -(cam.c[1] - o[1]) / k, (cam.c[2] - o[2]) / k];
    const got = Table3D.setOut(vp, from, w, h, [2 / sx / w, 2 / sy / h, 2 * l / cam.W - 1, 1 - 2 * b / cam.H], only); if (!got) { toy.hidden = true; return; } outKey = key;
    if (toy.width !== w || toy.height !== h) { toy.width = w; toy.height = h; } else toy.getContext('2d').clearRect(0, 0, w, h); Object.assign(toy.style, { left: l * UNIT + aside + 'px', top: t * UNIT + 'px', width: (r - l) * UNIT + 'px', height: (b - t) * UNIT + 'px' }); toy.getContext('2d').drawImage(got[0], 0, got[0].height - h, w, h, 0, 0, w, h);
  }
  const beside = () => (near?.name === 'klondike' || near?.name === 'window') && moving === null;
  function swung() { // the Newton's cradle has moved, beside the cards or on the table across the shed. Nothing else has, so only that picture's done again
    if (!spot || !gl || !look?.wide || moving !== null || near && !beside()) return; const cam = sight(), cards = near?.name === 'klondike' || shown.out === 'klondike'; setOut(cam, sharp(cam) * (glide ? pace : 1), cards ? 'cards' : shown.out ? '' : 'nothing');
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
  o = vec4(finish((base * (keyLight() * l * 0.52 + ambient() * (0.55 + 0.45 * l)) + base * give * 3.0 * uNight) * edge) * c.a + give * mix(0.42, 0.95, uNight), c.a);
}`;
  function stand(set, t, half, from, across, down_, shadow) { // shadow: where that falls, and how dark it is
    gl.bindTexture(gl.TEXTURE_2D, t); set('uHalf', half); for (const [at, dim] of [...shadow ? [[shadow.at, shadow.dim]] : [], [from, 0]]) { set('uFrom_', ...at); set('uAcross', ...across); set('uDown', ...down_); set('uDim', dim); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  // The plant that's there for the rest of the year. It's made of triangles (see plant.js), and drawn on a picture of its own, twice the size so that its edges are smooth.
  // That's only done again when the view or the light changes. Its shadow map is how the leaves shade each other, the wall and the floor.
  const PICTURE = `#version 300 es
precision highp float; in vec2 vP; uniform vec4 uArea; uniform sampler2D uCut; out vec4 o; void main() { vec2 q = (vP - uArea.xy) / (uArea.zw - uArea.xy); o = texture(uCut, vec2(q.x, 1.0 - q.y)); }`;
  // In December the Christmas tree stands there instead (see fir.js), and it's drawn in just the same way.
  let plant = null, fir = null; const DEEP = 1024;
  function plot(kind) { // everything it's drawn with
    const map = gl.createTexture(), deep = gl.createFramebuffer(), what = kind.build(gl); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, DEEP, DEEP); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, deep); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const parts = { deep: program(kind.DEEP, kind.VS), leaves: program(COMMON + kind.FS, kind.VS), ground: program(COMMON + kind.FLOORED, STANDING), show: program(PICTURE) }; for (const k in parts) things['plant ' + k] = parts[k]; // so that later() waits for them
    return { kind, what, map, deep, parts, many: gl.createFramebuffer(), one: gl.createFramebuffer(), t: null, w: 0, h: 0, key: '', lit: '', glints: '' };
  }
  // Works out where it comes on the picture, and gives back how to draw it. It's false until everything's ready, and null if it's out of sight.
  function potted(common, cam, scale) {
    const kind = spot.xmas ? Fir : Plant, it = spot.xmas ? fir ??= plot(Fir) : plant ??= plot(Plant), { parts, what } = it; gl.bindTexture(gl.TEXTURE_2D, paint); if (Object.values(parts).filter(g => !check(g)).length) return false;
    const { tree: [x, z], grown: metre } = spot, { x: X, top, back, front } = kind.BOX, foot = [x, look.floor, z, metre], [lx, lz] = long('tree'), ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => seen(x + (i & 1 ? X : -X) * metre * lx, look.floor - (i & 2 ? top : -0.01) * metre, z + (i & 4 ? front : -back) * metre * lz, cam)), behind = ends.filter(e => e[2] < 0.05).length; if (behind === 8) return null;
    const cut_ = gl.isEnabled(gl.SCISSOR_TEST), dot_ = UNIT * scale, box = behind ? [0, 0, cam.W, cam.H] : [Math.max(0, Math.min(...ends.map(e => e[0]))), Math.max(0, Math.min(...ends.map(e => e[1]))), Math.min(cam.W, Math.max(...ends.map(e => e[0]))), Math.min(cam.H, Math.max(...ends.map(e => e[1])))], [l, t, r, b] = [Math.floor(box[0] * dot_), Math.floor(box[1] * dot_), Math.ceil(box[2] * dot_), Math.ceil(box[3] * dot_)]; if (r <= l || b <= t) return null;
    const mid = [x, look.floor - 0.8 * metre, z], L = lightWay(mid), R = unit([L[2], 0, -L[0]]), U = [L[1] * R[2] - L[2] * R[1], L[2] * R[0] - L[0] * R[2], L[0] * R[1] - L[1] * R[0]], most_ = Math.max(1, lx, lz), hw = 1 / (0.95 * metre * most_), hd = -1 / (2.4 * metre * most_), rows = [R.map(v => v * hw), U.map(v => v * hw), L.map(v => v * hd)], from = new Float32Array([...[0, 1, 2].flatMap(i => [rows[0][i], rows[1][i], rows[2][i], 0]), ...rows.map(q => -dot(q, mid)), 1]); // from the room to the shadow map
    const lit = [...from, wear, lx, lz].join(), dark = u => { gl.uniform1i(u.uDeep_, 6); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, it.map); gl.activeTexture(gl.TEXTURE0); gl.uniformMatrix4fv(u.uSeen_, false, from); };
    const sharp = rough() ? 1 : 2, w = Math.min(4096, (r - l) * sharp), h = Math.min(4096, (b - t) * sharp), key = [lit, l, t, w, h, ...cam.c, cam.yaw, cam.pitch, cam.f, ...cam.m, evening, gloom, dull()].join();
    const draw = (on, more) => { // a new picture of it. `on` is how bright each set of lights is, and `more` is for only what they add
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      if (it.lit !== lit) { it.lit = lit; const { p, u } = parts.deep; gl.bindFramebuffer(gl.FRAMEBUFFER, it.deep); gl.viewport(0, 0, DEEP, DEEP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p); gl.uniformMatrix4fv(u.uView_, false, from); gl.uniform4f(u.uFoot, ...foot); gl.uniform2f(u.uLong, lx, lz); what.ready(u, cam.c, on, more); what.solid(u); }
      if (it.w !== w || it.h !== h) {
        it.w = w; it.h = h; gl.deleteTexture(it.t); for (const k of it.held || []) gl.deleteRenderbuffer(k); it.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, it.t); gl.texStorage2D(gl.TEXTURE_2D, 2, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, it.one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, it.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, it.many); it.held = [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([kind, where]) => { const k = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, k); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, kind, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, where, gl.RENDERBUFFER, k); return k; });
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, it.many); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const g = parts.leaves; common(g); dark(g.u);
      const m = Closeup.matrix(cam), sx = cam.W * dot_ / (r - l), sy = cam.H * dot_ / (b - t), cx = (l + r) / (cam.W * dot_) - 1, cy = 1 - (t + b) / (cam.H * dot_), view = new Float32Array(16); for (let i = 0; i < 4; i++) { const [a, c, d, e] = m.slice(i * 4, i * 4 + 4); view.set([(a - cx * e) * sx, (c - cy * e) * sy, d, e], i * 4); }
      gl.uniformMatrix4fv(g.u.uView_, false, view); gl.uniform4f(g.u.uFoot, ...foot); gl.uniform2f(g.u.uLong, lx, lz); gl.uniform1f(g.u.uFoot_, metre); what.ready(g.u, cam.c, on, more); what.solid(g.u);
      if (what.glow) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); what.glow(g.u); gl.depthMask(true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, it.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, it.one); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, onto); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); if (cut_) gl.enable(gl.SCISSOR_TEST);
    };
    const show = (on, more, alone) => { // puts it on the big picture, with its shadow
      if (!alone) { const set = common(parts.ground), wide = 3.2 * metre * Math.max(1, lx), left = x - 1.7 * metre * Math.max(1, lx), far = 1.5 * metre * Math.max(1, lz); dark(parts.ground.u); what.ready(parts.ground.u, cam.c, on, more); set('uGround', look.floor, x, z, metre); set('uLong', lx, lz);
      for (const [at, along, down_] of [[[left, look.floor - 2 * metre, 0], [wide, 0, 0], [0, 2 * metre, 0]], [[left, look.floor, 0], [wide, 0, 0], [0, 0, far]]]) { set('uFrom_', ...at); set('uAcross', ...along); set('uDown', ...down_); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
      const show_ = common(parts.show); gl.bindTexture(gl.TEXTURE_2D, it.t); show_('uArea', l / dot_, t / dot_, r / dot_, b / dot_); show_('uNudge', 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const around = [[-1.7, 2, 0], [0.9, 2, 0], [-1.7, 0, 0], [0.9, 0, 0], [-1.7, 0, 1.5], [0.9, 0, 1.5]].map(([a, v, o]) => seen(x + a * metre * Math.max(1, lx), look.floor - v * metre, o * metre * Math.max(1, lz), cam)); // everything its lights fall on
    return { it, key, at: [l, t, r, b], size_: [w, h], draw, show, area: around.some(p => p[2] < 0.05) ? [0, 0, cam.W, cam.H].map(v => v * dot_) : [Math.max(0, Math.min(...around.map(p => p[0]))), Math.max(0, Math.min(...around.map(p => p[1]))), Math.min(cam.W, Math.max(...around.map(p => p[0]))), Math.min(cam.H, Math.max(...around.map(p => p[1])))].map(v => Math.round(v * dot_)) };
  }
  const STEADY = 0.42, RISE = 1.55, NONE = [0, 0, 0, 0]; // how bright the tree's lights are between twinkles, and how much brighter they get
  function pot(common, cam, scale, alone) {
    const p = potted(common, cam, scale); if (!p) return p === null; const { it, draw, show } = p, on = NONE.map((_, i) => STEADY + (glints[0]?.style.visibility === 'hidden' ? getComputedStyle(glints[i]).opacity * RISE : 0)), key = p.key + (it === fir ? on : ''); // on the way to the table they're not lying on top, so the twinkling's drawn in
    if (it.key !== key) { draw(on, NONE); it.key = key; } show(on, NONE, alone); return true;
  }
  // When the spider's behind the tree or the plant, the shape of that is cut out of the spider's own picture (see spider.js), so it's the real one you see in front of it, lights and all.
  let veil = null, hiding = false; // veil: a picture of the tree, and where it is on the big one
  function veiled(common, cam, scale) {
    const p = potted(common, cam, scale); if (!p) return; const { it, at: [l, t, r, b], size_: [w, h] } = p, key = [it.key, l, t, scale, aside].join(); if (veil?.key === key) return;
    const got = new ImageData(w, h), d = got.data; gl.bindFramebuffer(gl.FRAMEBUFFER, it.one); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer)); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let i = 3; i < d.length; i += 4) { const a = d[i]; if (a && a < 255) for (let j = i - 3; j < i; j++) d[j] = Math.min(255, d[j] * 255 / a); }
    const c = document.createElement('canvas'), pic = document.createElement('canvas'), x = pic.getContext('2d'); c.width = pic.width = w; c.height = pic.height = h; c.getContext('2d').putImageData(got, 0, 0); x.setTransform(1, 0, 0, -1, 0, h); x.drawImage(c, 0, 0); // it comes the other way up
    const from = aside; veil = { key, pic, on: ([a, b_]) => [((a * UNIT - from) * scale - l) * w / (r - l), (b_ * UNIT * scale - t) * h / (b - t)] };
  }
  // The tree's lights twinkle. What each of the four sets adds when it's bright is a picture of its own, laid over the shed, and they come and go by themselves (see .glint in style.css), so nothing has to be drawn again for it.
  let glints = [];
  function twinkle(common, cam, scale) { // this is drawn on the big picture first, and then the shed goes over it
    const rest = moving === null && !glide && !settling && !sliding, p = spot.xmas && spot.tree && look.wide && rest && potted(common, cam, scale), hide = v => { for (const g of glints) if (g.style.visibility !== v) g.style.visibility = v; };
    if (!p) { if (!spot.xmas || !spot.tree || !look.wide) { for (const g of glints) g.remove(); glints = []; if (fir) fir.glints = ''; } else hide('hidden'); return; }
    const turns = spot.plan ? inTurn(cam.c) : [], front = turns.slice(turns.indexOf('tree') + 1).flatMap(k => spot.outlines[k]); // what's in front of the tree
    const [l, t, r, b] = p.area, key = [p.key, l, t, r, b, scale, aside, front.flat(2).map(v => v.toFixed(2))].join(); if (r <= l || b <= t) return hide('hidden');
    if (!glints.length) { glints = NONE.map((_, i) => { const c = document.createElement('canvas'); c.className = 'glint glint' + i; c.setAttribute('aria-hidden', 'true'); return c; }); canvas.after(...glints); }
    if (p.it.glints !== key) {
      p.it.glints = key; p.it.key = ''; const on = NONE.map(() => STEADY); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      glints.forEach((c, i) => {
        const more = NONE.map((_, k) => k === i ? RISE : 0); p.draw(on, more); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); p.show(on, more);
        const over = front.map(c => outlineOf(c.map(q => seen(...q, cam)).filter(q => q[2] > 0.1)));
        c.width = r - l; c.height = b - t; const x = c.getContext('2d'); x.drawImage(canvas, l, t, r - l, b - t, 0, 0, r - l, b - t); for (const o of over) { x.beginPath(); for (const [a, v] of o) x.lineTo(a * UNIT * scale - l, v * UNIT * scale - t); x.fill(); } Object.assign(c.style, { left: l / scale + aside + 'px', top: t / scale + 'px', width: (r - l) / scale + 'px', height: (b - t) / scale + 'px' });
      }); gl.clearColor(0, 0, 0, 0);
    }
    hide('visible');
  }
  // The tinsel, in December, and the needles the tree's dropped. They're on the floor and the rug, so they have to go down before anything's stood there.
  let dropped = null;
  function trim(common, side) { // true once they're there. The window's tinsel goes on after the window
    if (!check(cut)) return false; const { sign, win, size } = spot, key = [wear, sign[2], size, ...gap()].join(); if (!trimmings || trimmings.wear !== wear || trimmings.key !== key && !quick()) { // it waits until the window's stopped changing size
      const old = trimmings; trimmings = { key, wear, sign: Festive.tinsel(2 * sign[2], 4, 0.13, Festive.RED, 0.34), win: Festive.tinsel((2 * gap()[0] + 0.30) * size, 3, 0.15 * size, Festive.SILVER, 0.22 * size) };
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); for (const n of ['sign', 'win']) { load(trimmings[n].t = old?.[n].t ?? gl.createTexture(), trimmings[n].canvas); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); trimmings[n].canvas = null; } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    const set = common(cut); if (side) { const { t, w, h, edge } = trimmings.win, x = look.corner - 0.10 * size, y = win[1] - (gap()[1] + 0.175) * size - edge, z = win[0] - (gap()[0] + 0.15) * size - edge; stand(set, t, 1, [x, y, z], [0, 0, w], [0, h, 0], { at: [x + 0.04, y + 0.05, z - 0.03], dim: 0.40 }); return true; }
    if (festive()) { const { t, w, h, edge } = trimmings.sign, x = sign[0] - sign[2] - edge, y = sign[1] - sign[3] - edge - 0.03; stand(set, t, 1, [x, y, 0.20], [w, 0, 0], [0, h, 0], { at: [x - 0.05, y + 0.07, 0.14], dim: 0.42 }); }
    if (spot.tree && spot.xmas) {
      if (dropped?.wear !== wear) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = dropped?.t ?? gl.createTexture(), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); load(t, Festive.needles(wear)); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); dropped = { t, wear }; }
      const { tree: [x, z], grown: m } = spot, { x: a, back, front } = Festive.FELL, [lx, lz] = long('tree'); stand(set, dropped.t, 1, [x - a * m * lx, look.floor, z - back * m * lz], [2 * a * m * lx, 0, 0], [0, 0, (back + front) * m * lz], null);
    }
    return true;
  }
  // The card on the windowsill on 14 February, turned to face the room. It's at the end that the pack of cards isn't.
  // The puzzle cube, which lives on the sill once the shelf's full, beside a few draughts pieces. The place it's in is worked out like the others there. LK: how big it is.
  const LK = () => 0.19 * left_.big.cube, BACK = 0.115, ledge = () => look.wide && all('.later')[0].matches('.alone') && !card() && !spot.gone?.has('cube');
  const onLedge = (x, z, hw, hh, turn) => { const c = Math.cos(turn), s = Math.sin(turn); return { at: [left_.ledge + (x + 0.215) * LK() - s * hw * long('cube')[0], -0.464, z * LK() - BACK - c * hw], hw: hw * long('cube')[0], hh, hd: hw * long('cube')[1], across: [c, 0, -s], up: [0, 1, 0], out: [s, 0, c] }; }, cubeAt = () => onLedge(left_.cube[0], left_.cube[1], 0.25 * LK(), 0.25 * LK(), -left_.cube[2]), thingOf = what => what === 'cube' ? cubeAt() : left_[what];
  function broadside(p, v) { // an upright square through the middle of something, a bit bigger than it is and turned the way that looks widest from where we are, so that it's easy to click whichever way round the thing is
    const mid = p.at.map((x, i) => x + p.out[i] * p.hd), hw = p.hw * 1.45, hh = p.hh * 1.22; let best = null; for (let i = 0; i < 12; i++) { const c = Math.cos(i * Math.PI / 12 - Math.PI / 2), s = Math.sin(i * Math.PI / 12 - Math.PI / 2), q = { at: [mid[0], mid[1] - p.hh * 0.16, mid[2]], hw, hh, hd: 0, across: [c, 0, -s], up: [0, 1, 0], out: [s, 0, c] }, [l, r] = [-1, 1].map(k => seen(...onSill(q, k * hw, hh, 0), v)[0]); if (!best || r - l > best.wide) best = { wide: r - l, q }; } return best.q;
  }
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
    set('uSize', v.W, v.H); set('uPx', scale); set('uEve', evening); set('uNight', night); set('uBurn', burn); set('uMoonlit', ...left_over()); set('uWear', wear ? 1 : 0); set('uWet', grey()); set('uDull', dull()); set('uSnow', Village.wintry() ? Math.max(-wet, 0.45) : 0); /* what's lying there is still white on a dull day */ set('uWarm', warm()); set('uCam', ...v.c); set('uLens', v.f); if (u.uWay) g.uniformMatrix3fv(u.uWay, false, [...v.right, ...v.down, ...v.ahead]); set('uMid', ...v.m); set('uCorner', look.corner); set('uLamp', lightX(), H * 0.24); set('uShade', ...(look.wide ? [...spot.lamp.at, spot.lamp.out] : [-99, 0, -99]));
    if (look.wide) { set('uPane', look.corner + 0.16 * size); set('uSunny', ...win, ...gap().map(v => v * size)); } else { set('uPane', W + 2); set('uSunny', 5.6, H * 0.08, 3.1, 2.4); }
    return set;
  }
  const made = (set, k) => { const [pale, dark, kind] = Furnishings.MADE[k] || Furnishings.MADE.pine; set('uPale', ...pale); set('uDark', ...dark); set('uKind', kind); };

  // Moves the clock's hands on. Only that bit of the picture is painted again. The church has one too.
  function tick() { setTimeout(tick, 60000 - +Daylight.now() % 60000 + 30); if (look?.wide && spot && !waiting && moving === null && !stale) { draw(true); if (steeple) draw(steeple); } }
  const MOVES = { grow: 0.70, side: 0.90, rise: 0.50, slant: 0.50 }; // how much the village goes with the window as we walk about the shed, from 0, not at all, to 1, as if it were painted on the glass: how big it gets, where it is across and down, and how much it leans
  let steeple = null; // where the church clock is in the picture, if you can see it
  const hands = () => { const t = Daylight.now(), m = t.getMinutes() * Math.PI / 30; return [(t.getHours() % 12) * Math.PI / 6 + m / 12, m]; };
  function draw(clock = false) { // true once everything is there
    melting.changed();
    waiting = false; const patch = Array.isArray(clock) && clock; clock = clock === true || !!patch; // or only the part of it that's changed
    if (!gl || gl.isContextLost() || !room.offsetWidth) return;
    if (moving === null && !glide && !sliding || !spot || stale) survey(); /* nothing's anywhere else while it's only us that's moving */ if (!check(wall)) return redraw(); const cam = sight(), bounds = patch || clock && clockAt(cam); if (clock && !bounds) return;
    Object.assign(canvas.style, { left: aside + 'px', height: cam.H * UNIT + 'px', width: cam.W * UNIT + 'px' }); turnPage(cam); if (!quick()) Spider.sharpen();
    const w = cam.W * UNIT, h = cam.H * UNIT, scale = sharp(cam) * (quick() ? pace : 1), { W, H } = cam, { corner } = look, { boxes, plaques, rows, sign, end, size, win, darts, s, wide_, off, fire, bin, z } = spot;
    const cw = Math.round(w * scale), ch = Math.round(h * scale); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; } gl.viewport(0, 0, cw, ch); gl[clock ? 'enable' : 'disable'](gl.SCISSOR_TEST); if (clock) gl.scissor(Math.floor(bounds[0] * UNIT * scale), Math.floor(ch - bounds[3] * UNIT * scale), Math.ceil((bounds[2] - bounds[0]) * UNIT * scale), Math.ceil((bounds[3] - bounds[1]) * UNIT * scale));
    const common = g => { gl.useProgram(g.p); if (g.u.uRough) gl.uniform1i(g.u.uRough, 2); return lights(gl, g.u, cam, scale); };
    if (!clock) twinkle(common, cam, scale);
    const list = (name, v) => { if (v.length) gl.uniform4fv(wall.u[name], v.flat()); }, set = common(wall);
    if (!quick() && !near && !clock || !paint.done) { const n = all('.sign')[0], was = [lid, room].map(e => e.style.transform); lid.style.transform = room.style.transform = 'none'; const words = letters(n, n.getBoundingClientRect(), scale * 1.5); [lid.style.transform, room.style.transform] = was; load(paint, words); paint.done = true; } else gl.bindTexture(gl.TEXTURE_2D, paint); // read off while it's flat
    gl.uniform4fv(wall.u.uSign, sign); list('uBox', boxes.map((b, i) => absent(i) ? [b[0], -90, b[2], b[3]] : b)); list('uShelf', rows); list('uPlaque', plaques.map(([x, y, w, h], i) => { const k = pulled(plaqued()[i]); return [x, y - 0.035 * k, w * (1 + 0.04 * k), h * (1 + 0.04 * k)]; })); gl.uniform3i(wall.u.uCount, boxes.length, rows.length, plaques.length);
    gl.uniform3fv(wall.u.uSide, spot.sides); set('uDeep', look.deep); gl.uniform4fv(wall.u.uOut, look.out.slice(0, BOXES).flatMap(([out, sin, cos], i) => { const p = pulled(look.cards[i]) * PULL; return [out + p, sin, cos, p]; })); gl.uniform4fv(wall.u.uKnock, look.cards.slice(0, BOXES).flatMap((c, i) => BoxWear.cuts(c.closest('.gameSlot').dataset.box).map(v => v * 2 * boxes[i][2]))); set('uWeb', ...look.web); set('uWebBig', ...long('web').map(v => v * left_.big.web)); set('uFloor', look.floor);
    const now = Village.season(), cold = now === 'autumn' || now === 'winter' ? 1 : 0;
    const pumpkin = spot.tree && standing() === 'halloween' && { x: spot.tree[0], y: look.floor - 1.375 * 0.5 * spot.grown, z: spot.tree[1] * 0.80, one: 0.5 * spot.grown }; set('uCandle', ...(pumpkin ? [pumpkin.x, pumpkin.y, pumpkin.z, 1] : [0, 0, 0, 0])); if (pumpkin) set('uBy', pumpkin.one, GRIN - 0.34, GRIN, 0);
    { const top_ = onTable([0, 0, 0]), { hx, hz, half } = CARDTABLE, seats = [mine(), seat('stool2')].map(([x, y]) => onTable([x, 0, y])); set('uTop', top_[0], top_[2], (hx * spot.broad * long('table')[0] + half) * s, (hz * spot.broad * long('table')[1] + half) * s); const sat = ['stool', 'stool2'].map(k => [left_.big[k], left_.big.tall[k]]); set('uHigh', top_[1], ...sat.map(([k, t]) => look.floor - 0.78 * s * k * t)); gl.uniform3fv(wall.u.uSeat, seats.flatMap((p, i) => [p[0], p[2], 0.42 * s * sat[i][0]])); gl.uniform4fv(wall.u.uSeatWay, ['stool', 'stool2'].flatMap(k => [Math.cos(left_[k][2]), Math.sin(left_[k][2]), ...long(k)])); }
    set('uHeat', fire, look.floor - 0.55 * wide_, (off + 0.10) * wide_, look.wide && !spot.gone?.has('heater') ? cold : 0);
    const date = Daylight.now().toDateString(); if (mat && mat.wear === wear && (mat.date !== date || mat.hung !== Pinups.version)) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(papers, Pinups.papers(wear)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); mat.date = date; mat.hung = Pinups.version; gl.bindTexture(gl.TEXTURE_2D, paint); } // a new day on the calendar, or a different poster
    if (!mat || mat.wear !== wear) { const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [t, c] of [[mat ??= gl.createTexture(), Pinups.rug(wear)], [papers ??= gl.createTexture(), Pinups.papers(wear)]]) { load(t, c); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 12); } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); load(dial ??= gl.createTexture(), Pinups.dial(wear)); mat.wear = wear; mat.date = date; mat.hung = Pinups.version; gl.bindTexture(gl.TEXTURE_2D, paint); }
    for (const [n, unit_, t] of [['uMat', 4, mat], ['uPins', 5, papers]]) { gl.uniform1i(wall.u[n], unit_); gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, t); } gl.activeTexture(gl.TEXTURE0);
    const { hung, rug, lamp } = spot; gl.uniform1i(wall.u.uPapers, look.wide ? hung.length : 0); list('uPaper', hung.map(p => [p.x, p.y, p.hw, p.hh])); const tilt = 0.07 * swing('#lampSwitch'), [tc, ts] = [Math.cos(tilt), Math.sin(tilt)]; list('uHung', hung.map(p => [...(p.tile === Pinups.SWITCH ? [p.c * tc - p.s * ts, p.s * tc + p.c * ts] : [p.c, p.s]), p.tile === Pinups.SWITCH && !glowing() ? p.tile + 1 : p.tile, p.side])); set('uRug', look.wide ? rug.x : -99, rug.z, Math.cos(rug.turn), Math.sin(rug.turn)); set('uRugSize', rug.w, rug.h); { const { tree, xmas, fire, wide_, metre } = spot; set('uCord', ...(xmas && tree ? [tree[0], tree[1], fire - 1.28 * wide_, wide_] : [0, 0, -99, 1])); }
    set('uDarts', ...(look.wide ? darts : [-99, -99, 1])); holesIn(); gl.uniform1i(wall.u.uLitter, 1); gl.activeTexture(gl.TEXTURE1);
    const where_ = look.wide ? [look.W, look.H, corner, look.floor].map(v => v.toFixed(2)).join() : 'none'; if (littered !== where_) { // it's laid out to suit how much floor we can see
      const c = look.wide ? Litter.paint(onFloor) : document.createElement('canvas'), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); littered = where_;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(litter ??= gl.createTexture(), c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    gl.bindTexture(gl.TEXTURE_2D, litter); gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    const bare_ = near?.name === 'klondike' && moving === null ? round(cam) : [[0, 0, W, H]], walls = () => { gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); [[-1, -3], [3, -1], [-3, 1], [1, 3]].slice(0, rough() || Quality.k < 0.7 ? 2 : 4).forEach(([x, y], i) => { const e = 0.00125 / scale; gl.blendColor(0, 0, 0, 1 / (i + 1)); set('uNudge', x * e, y * e); for (const a of bare_) { gl.uniform4f(wall.u.uArea, ...a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }); }; walls(); // four looks, a quarter of a dot apart, for smooth edges
    room.classList.add('painted');
    // ---- the things hanging up and standing about ----
    const atBoard = near?.name === 'darts', atTable = near?.name === 'klondike', atWindow = near?.name === 'window', cards = shown.out === 'klondike' || atTable, empty = atTable || !cards, over = near?.name === 'out';
    if (!scrap) load(scrap = gl.createTexture(), Furnishings.crumple());
    if (!atBoard || !pictures) face(pictures ??= gl.createTexture(), 1024);
    if (atBoard) boardUp();
    if (look.wide) { // the cards are only in this picture when we're not sitting at the table
      const back = LOOKS.klonback[shown.back].hex, game = shown.game || (dealt_ ??= Furnishings.dealt()), key = empty ? 'bare' : JSON.stringify([game, back, Cards.pattern, wear]);
      if (laid !== key) { laid = key; const c = Furnishings.patience(empty ? null : game, back, wear), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(pack ??= gl.createTexture(), c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 16); }
    }
    if (look.wide && (!view || painted !== outdoors())) { load(view ??= gl.createTexture(), Village.paint(Village.month(), Daylight.special())); painted = outdoors(); } // what's outside
    const deep_ = (atWindow || near?.start) && village(); // the same, up close
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let all_ = true;
    // x and y are on the wall it's on. `area` is how far it and its shadow reach: left, top, right, bottom and out, in the thing's own size.
    let nearer_ = 0; // see uCut
    let clip_ = null, spread_ = null; // the part of the picture to keep to, as left, top, right and bottom, if there's no need for the rest; and the part that's just been drawn on. These things are slow to draw, and every dot counts
    const place = (name, side, x, y, size, area, more) => {
      const g = things[name]; if (!check(g)) { all_ = false; return; }
      const more_ = spot.roomy?.(name) || 0, ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = x + (area[i & 1 ? 2 : 0] + (i & 1 ? more_ : -more_)) * size, v = y + (area[i & 2 ? 3 : 1] + (i & 2 ? more_ : -more_)) * size, o = (i & 4 ? area[4] : area[5] || 0) * size; return side ? seen(corner - o, v, a, cam) : seen(a, v, o, cam); }), behind = ends.filter(e => e[2] < 0.05).length; if (behind === 8) return;
      const whole = behind ? [0, 0, W, H] : [0, 1].map(i => Math.min(...ends.map(e => e[i]))).concat([0, 1].map(i => Math.max(...ends.map(e => e[i])))), [l, t, r, e] = whole.map((v, i) => i < 2 ? Math.max(0, v, clip_ ? clip_[i] : 0) : Math.min(i === 2 ? W : H, v, clip_ ? clip_[i] : Infinity)); if (e <= t || r <= l) return; spread_ = joined(spread_, [l, t, r, e]);
      const set = common(g), n = Math.ceil((e - t) / 1.2); gl.bindTexture(gl.TEXTURE_2D, name === 'window' ? deep_ ? crisp.t : view : name === 'table' ? pack : name === 'clock' ? dial : name === 'darts' && atBoard ? close_ : name === 'bin' ? scrap : pictures); set('uAt', x, y, size); set('uLong', ...long({ shelf: 'cube', pumpkin: 'tree' }[name] || name)); set('uCut', nearer_); set('uFrom', area[4]); set('uStand', { shelf: 0.85, table: 5, heater: 5, bin: area[4], pumpkin: 5, crate: 2.4, cartons: 6 }[name] || 0); gl.uniform1i(g.u.uSideOn, side ? 1 : 0); more?.(set, g.u);
      for (let k = 0; k < n; k++) { gl.uniform4f(g.u.uArea, l, t + (e - t) * k / n, r, t + (e - t) * (k + 1) / n); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } // a piece at a time, to go easy on slower graphics
    };
    const basket = () => place('bin', false, bin.x, look.floor, bin.h, [-1.55 * Math.max(...ONE, ...long('bin')), -1.15, 1.55 * Math.max(...ONE, ...long('bin')), 0.06, Math.max(1.75, bin.z + 0.70 * Math.max(...ONE, ...long('bin')))], set => set('uBin', bin.z, left_.bin[2], bin.ball, left_.bin[4]));
    const box = leaning(); if (box && lid_.of !== lidKey(box) && !near && moving === null) readLid(box); // it paints this again once it's done
    const cartons = () => { const { x, z, k } = spot.pile, off = (corner - x) / k, [kx, kz] = long('cartons'); place('cartons', true, z, look.floor, k, [-0.45 * Math.max(1, kz), -1.95, 2.45 * Math.max(1, kz), 0.06, off + 1.55 * Math.max(1, kx), off], (set, u) => { const all = Furnishings.pile(left_.pile, [kz, kx]); gl.uniform4fv(u.uPile, all.flatMap(b => b[0])); gl.uniform3fv(u.uPileBy, all.flatMap(b => b[1])); gl.uniform3fv(u.uPileOn, all.flatMap(b => b[2])); set('uAway', off); const [at, by] = Furnishings.slip(left_.pile, [kz, kx]); set('uSlip', ...at); set('uSlipBy', ...(Diary.out ? [0, 0, 0] : by), -0.45 * Math.abs(swing('#oddment'))); gl.uniform1i(u.uLabels, 3); gl.activeTexture(gl.TEXTURE3); if (labels_) gl.bindTexture(gl.TEXTURE_2D, labels_); else load(labels_ = gl.createTexture(), Furnishings.labels()); gl.activeTexture(gl.TEXTURE0); }); };
    const crate = () => { if (!box || lid_.card !== box) return; const t = crateAt(); place('crate', false, t.x, look.floor, t.half, [-2.0 + Math.min(0, coming.off[0]), -2.35 - coming.off[1], 1.55 + Math.max(0, coming.off[0]), 0.06, 2.4 + coming.off[2]], (set, u) => { set('uFoot', ...t.at); set('uBoxSide', ...spot.sides.slice(t.i * 3, t.i * 3 + 3)); set('uDeep_', t.deep); gl.uniformMatrix3fv(u.uBoxWay, false, [...t.across, ...t.up, ...t.out]); gl.uniform1i(u.uFront, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, lid_.pic); gl.activeTexture(gl.TEXTURE0); }); };
    // ---- one at a time ----
    let outlook;
    const window_ = () => {
      if (!sill || sill.of !== shown.back + Cards.pattern) { const c = document.createElement('canvas'); c.width = 512; c.height = 358; Furnishings.onSill(c, LOOKS.klonback[shown.back].hex); load(sill ??= gl.createTexture(), c); sill.of = shown.back + Cards.pattern; }
      const [gx, gy] = gap(), [px, py] = glass(), down_ = lower(); place('window', true, ...win, size, [-gx - 0.22, -gy - 0.20, gx + 0.22, gy + 0.72, 0.22], (set, u) => { set('uGap', gx, gy); set('uDrift', Village.thick() ? 1 : 0);
        const { at, across, up, out, hw, hh, hd } = lifted('sill'); const off = id => spot.gone?.has(id); set('uDeck', ...(off('pack') ? [0, 40, 0] : [at[0], at[1] - down_, at[2]])); set('uDeckSize', hw, hh, hd); gl.uniformMatrix3fv(u.uDeckWay, false, [...across, ...up, ...out]); const pad = lifted('pad'); set('uPad', ...(off('pad') ? [40, 40, 0] : [pad.at[0], pad.at[1] - down_, pad.at[2]])); set('uPadSize', pad.hw, pad.hh, pad.hd); const tower = lifted('tower'), woods = (shown.tower || ['maple', 'mahogany', 'walnut']).map(k => Furnishings.TURNED[k]); set('uTower', ...(shown.out === 'hanoi' || off('tower') ? [0, 40, 0] : [tower.at[0], tower.at[1] - down_, tower.at[2]])); gl.uniform2fv(u.uDisc, Array.from({ length: HanoiRules.DISCS }, (_, i) => { const p = standing_().findIndex(l => l.includes(HanoiRules.DISCS - i)); return p < 0 ? [0, -1] : [(p - 1) * 4.35, standing_()[p].indexOf(HanoiRules.DISCS - i)]; }).flat()); gl.uniformMatrix3fv(u.uTowerWay, false, [...tower.across, ...tower.up, ...tower.out]); gl.uniform3fv(u.uTurned, woods.flatMap(w => w[0])); gl.uniform3fv(u.uGrain, woods.flatMap(w => w[1])); { const c = [0, 1, 2, 3].map(i => shown.pencils?.[i]); gl.uniform4fv(u.uPencil, pad.pencils.flatMap(p => shown.out === 'dots' ? [0, 40, 0, 0] : p)); /* they're on the table while you play, but the pad stays, as all you've had is a sheet of it */ gl.uniform3fv(u.uPaint, c.flatMap(c => c ? hex(c).map(v => v * 0.88 + 0.03) : [0.80, 0.42, 0.006])); gl.uniform3fv(u.uLead, c.flatMap(c => c ? hex(c) : [0.03, 0.03, 0.035])); } gl.uniformMatrix3fv(u.uPadWay, false, [...pad.across, ...pad.up, ...pad.out]); set('uBack', ...hex(LOOKS.klonback[shown.back].hex)); gl.uniform1i(u.uLid, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, sill); gl.activeTexture(gl.TEXTURE0);
        const g = [[-px, -py], [px, -py], [-px, py], [px, py]].map(([a, v]) => seen(corner + 0.15 * size, win[1] + v * size, win[0] + a * size, look)), x = g.map(p => p[0]), y = g.map(p => p[1]), l = Math.min(...x), r = Math.max(...x), t = Math.min(...y), e = Math.max(...y);
        const k = Math.min(740 / (e - t), 1180 / (r - l)), start = Math.min(105, 1190 - k * (r - l));
        // The village fills the window as we come in. If it were as far off as it looks, it would stay in the same direction from then on and never get any bigger, and from the table there'd be nothing to see but grass. So it goes part of the way with the window: see MOVES. `far` is which way the middle of its horizon is, `there` is where that comes in the picture now, and `here` is where the place on the glass that we saw it through does.
        const mid = [(l + r) / 2, e - (752 - 430) / k], far = [0, 1, 2].map(i => look.ahead[i] + look.right[i] * (mid[0] - look.m[0]) / look.f + look.down[i] * (mid[1] - look.m[1]) / look.f), deep = Math.max(0.05, dot(cam.ahead, far)), there = [cam.m[0] + cam.f * dot(cam.right, far) / deep, cam.m[1] + cam.f * dot(cam.down, far) / deep];
        const hit = (corner + 0.15 * size - look.c[0]) / far[0], pane = look.c.map((n, i) => n + far[i] * hit), eye = v => { const p = pane.map((n, i) => n - v.c[i]); return [dot(v.right, p), dot(v.down, p), Math.max(0.3, dot(v.ahead, p))]; };
        const steps = v => { const p = eye(v); return [[0, 0, 1], [0, 1, 0]].map(w => { const z = dot(v.ahead, w); return [v.right, v.down].map((a, i) => v.f * (dot(a, w) - p[i] * z / p[2]) / p[2]); }); }; // what a little step along the glass comes to in the picture, and one down it
        const p = eye(cam), here = [0, 1].map(i => cam.m[i] + cam.f * p[i] / p[2]), [[a0, b0], [c0, d0]] = steps(look), det = a0 * d0 - b0 * c0, now = steps(cam), R = [[d0 / det, -b0 / det], [-c0 / det, a0 / det]].map(([p, q]) => [0, 1].map(i => p * now[0][i] + q * now[1][i])), s = Math.sqrt(Math.abs(R[0][0] * R[1][1] - R[0][1] * R[1][0])) || 1; // R: how the shape of the window's changed since we were at the shelves
        let tilt = R.flatMap((r, j) => r.map((n, i) => { const flat = i === j ? 1 : 0; return flat + (n / s - flat) * MOVES.slant; }));
        const nearer = left_.big.village, /* how far it's zoomed in from the shed, and `closer` below is from the window: see Customise your shed */ k1 = k / nearer, half = k1 * (r - l) / 2, back = nearer < 1, VX = back ? Math.max(half, Math.min(1200 - half, start + k * (r - l) / 2)) : start + k * (r - l) / 2; /* zoomed out, nearly all of its width shows, so it has to go in the middle */ let K = k1 * look.f / cam.f / (hit / p[2]) ** MOVES.grow, X = there[0] + (here[0] - there[0]) * MOVES.side - (tilt[0] * VX + tilt[2] * 430) / K, Y = there[1] + (here[1] - there[1]) * MOVES.rise - (tilt[1] * VX + tilt[3] * 430) / K; if (atWindow) { tilt = [1, 0, 0, 1]; // up close we do see it bigger, and look round it, but never past the edges of what's painted. It grows by the same amount with every step, straight towards what you'll be looking at, so there's never a lurch
          const to = arrived(), box = cam => { const q = [[-px, -py], [px, -py], [-px, py], [px, py]].map(([a, v]) => seen(corner + 0.15 * size, win[1] + v * size, win[0] + a * size, cam)); return [Math.min, Math.max].flatMap(f => [0, 1].map(i => f(...q.map(p => p[i])))); }, [L, T, R, B] = box(cam), [l1, t1, r1, b1] = box(nearView(near)), closer = left_.big.near, last = Math.min(740 / (b1 - t1), OUT / closer / (r1 - l1));
          const spare = back ? nearer ** (to - 1) : 1, past = back ? (1 - to) * 900 : 0; // zoomed out from the shed, there's sky and grass showing past what's painted, until we get there
          K = Math.min(748 * spare / (B - T), 1188 * spare / (R - L), k1 * (last / k1) ** to); const by = last === k1 ? 1 - to : (K - last) / (k1 - last), hw = K * (R - L) / 2, hh = K * (B - T) / 2, low = 752 - 22 * to, [u, v] = near.lean, in_ = (a, lo, hi) => Math.max(lo, Math.min(hi, a)), way = (v, lo, mid, hi) => v < 0 ? mid + (mid - lo) * v : mid + (hi - mid) * v;
          const goes = (a, b) => b + (a - b) * by;
          X = (L + R) / 2 - in_(goes(VX, way(u, 8 + hw, 600, 1192 - hw)), 6 + hw - past, 1194 - hw + past) / K; Y = (T + B) / 2 - in_(goes(430 + (322 - k * (e - t) / 2) / nearer, way(v, 290 + hh * (1 - closer) * 0.4, 430, low - hh)), 4 + hh - past, low - hh + past) / K;
        }
        if (near?.start) { // on the way from the window to the table, it goes from how it was then to how it'll be. `v` is the place in it that comes at the middle of the glass, and `m` is how much of it there is to a metre there
          const [a, b, c, d] = tilt, q = a * d - b * c || 1, [i, j] = [(here[0] - X) * K, (here[1] - Y) * K], v = [(d * i - c * j) / q, (a * j - b * i) / q], m = K * cam.f / p[2], was = near.leaving, by = arrived(); if (was && by) { const n = m * (was.m / m) ** by, o = v.map((k, i) => k + (was.v[i] - k) * by); K = n * p[2] / cam.f; X = here[0] - (a * o[0] + c * o[1]) / K; Y = here[1] - (b * o[0] + d * o[1]) / K; }
        }
        else if (atWindow) seenThere = { m: K * cam.f / p[2], v: [(here[0] - X) * K, (here[1] - Y) * K] };
        outlook = { x: X * UNIT + aside, y: Y * UNIT, k: UNIT / K, whole: atWindow, slide: deep_ && slid(), tilt }; set('uView', X, Y, K / 1200, K / 760);
        { const [a, b, c, d] = tilt, q = a * d - b * c || 1; set('uTilt', d / q, -b / q, -c / q, a / q); }
        { const [cx, cy, big, foot] = Village.dial, [sx, sy] = outlook.slide ? outlook.slide(foot) : [0, 0], u = cx + sx, v = cy + sy, a = X + (tilt[0] * u + tilt[2] * v) / K, b = Y + (tilt[1] * u + tilt[3] * v) / K, far = 18 / K; set('uDial', u, v, big); set('uHands', ...hands()); if (!clock) steeple = a > far && a < W - far && b > far && b < H - far ? [a - far, b - far, a + far, b + far] : null; }
        set('uMoon', ...Village.MOON); { const { side, edge, much } = Village.phase(); set('uPhase', side, much ? edge : 9); } set('uGoes', atWindow ? 0 : near?.start ? 1 - arrived() : 1); set('uPlain', back ? 1 : 0); set('uLawn', (look.floor - win[1]) / size + 0.10, ...Village.lawn());
      });
    };
    const onWall = () => { // the window, with what's on its sill, and the clock
      window_();
      if (ledge()) place('shelf', true, win[0] + (left_.ledge + 0.215 * LK()) * size, win[1] + (0.464 + lower()) * size, LK() * size, [-1.8 * Math.max(1, long('cube')[0]), -0.95, 1.5 * Math.max(1, long('cube')[0]), 0.05, 1.20 * Math.max(1, long('cube')[1]), -0.60 * Math.max(1, long('cube')[1])], (set, u) => { set('uCorner', corner + BACK * size); set('uStand', 0.95); set('uCube', ...left_.cube); set('uLedge', 1); squares(set, u, shown.out === 'cube' ? [0, 40, 0] : [0, 1, 2].map(i => i ? (lifted('cube').at[i] - cubeAt().at[i]) / LK() : 0)); });
      if (card() && !putCard(common)) all_ = false;
      if (festive() && !trim(common, true)) all_ = false;
      if (spot.clock) place('clock', true, spot.clock.z, spot.clock.y, spot.clock.r, CLOCK.map((v, i) => v * [...long('clock'), ...long('clock'), 1][i]), set => set('uTime', ...hands()));
    };
    const heater = () => place('heater', false, fire, look.floor, wide_, [Math.min(spot.xmas ? -1.32 : -1.12, -0.62 * long('heater')[0] - 0.40), -1.05, 0.80 * Math.max(1, long('heater')[0]), 0.10, Math.max(1.20, off + 0.54 * Math.max(1, long('heater')[1]))], set => { set('uFire', off, left_.heater[1], cold); set('uTree', !spot.xmas || !spot.tree ? 0 : spot.gone?.has('heater') ? 2 : 1); }); // without the heater there's still the socket, for the tree's lights
    const table = () => {
      const s1 = mine(), s2 = seat('stool2'), big_ = left_.big, [tx, tz] = long('table'), more = 1.01 * (spot.broad * tz - 1), k1 = big_.stool * Math.max(1, ...long('stool')), k2 = big_.stool2 * Math.max(1, ...long('stool2')); place('table', true, z, look.floor, s, [Math.min(-1.76 - more, s2[1] - 0.48 * k2), -0.44 - spot.high, Math.max(1.84 + more, s1[1] + 0.56 * k1), 0.05, Math.max(2.45 + 2.3 * (spot.broad * tx - 1), spot.back + 0.78 * Math.max(k1, big_.stool) - Math.min(s1[0], s2[0]))], (set, u) => { set('uTop', spot.broad, spot.high, spot.back);
        const pack = shown.game || dealt_; set('uMug', ...left_.mug); set('uMat', ...Furnishings.coaster(spot.broad * long('table')[0], spot.broad * long('table')[1], long('mug')).slice(0, 3)); set('uPack', ...Cards.laid(pack).stock, left_.pack[2]); set('uStool', ...s1); set('uStool2', ...s2); set('uBig', big_.mug, big_.stool, big_.stool2); set('uMugLong', ...long('mug')); gl.uniform2fv(u.uSeatLong, [...long('stool'), ...long('stool2')]); set('uTall', big_.tall.stool, big_.tall.stool2);
        set('uCards', empty || !pack ? 0 : pack.stock.length * Cards.THICK / 2); made(set, shown.tablewood); if (!LOOKS.felt[shown.table]) { const [pale, dark, kind] = Furnishings.MADE[shown.table]; set('uTopPale', ...pale); set('uTopDark', ...dark); set('uTopKind', kind); } const dye = LOOKS.felt[shown.table]?.rgb; set('uCloth', dye ? 1 : 0); if (dye) set('uBaize', ...dye.map((v, i) => v * [1, 0.767, 0.682][i])); set('uBack', ...hex(LOOKS.klonback[shown.back].hex));
      });
    };
    const board = () => {
      const inWall = shown.darts?.filter(d => !d.box?.name), far = !atBoard && inWall?.some(d => Math.hypot(...d.p.slice(0, 2)) > 0.95); place('darts', false, ...darts, far ? [-3.8, -2.4, 4.5, 3.2, 0.85] : [-2.66, -1.05, 1.05, 1.5, 0.85], (set, u) => {
        const d = atBoard ? [] : inWall || left_.darts.map((p, i) => ({ p, tilt: left_.tilt[i], colour: LOOKS.klonback.red.hex })), three = fn => [0, 1, 2].flatMap(i => d[i] ? fn(d[i]) : [0, 99, 0.10]); // the rest are nowhere to be seen
        set('uSwing', atBoard ? 0 : 0.014 * swing('#playDarts')); gl.uniform3fv(u.uDart, three(d => [d.p[0], d.p[1], (d.p[2] ?? 0.20) - 0.10])); gl.uniform3fv(u.uTilt, [0, 1, 2].flatMap(i => d[i] ? d[i].tilt : [0, 0, 1])); gl.uniform3fv(u.uFlight, three(d => hex(d.colour))); made(set, shown.frame); const [pale, , kind] = Furnishings.MADE[shown.barrels]; set('uBarrel', ...pale, kind ? 1 : 0.15); gl.uniform3fv(u.uFlagOf, [0, 1, 2].map(i => d[i]?.flag ?? -1)); gl.uniform1i(u.uFlags, 5); gl.activeTexture(gl.TEXTURE5); if (!flags && shown.flags) load(flags = gl.createTexture(), shown.flags); gl.bindTexture(gl.TEXTURE_2D, flags); gl.activeTexture(gl.TEXTURE0);
        const words = !atBoard && shown.chalk; set('uChalky', words ? 1 : 0); gl.uniform1i(u.uChalk, 3); gl.activeTexture(gl.TEXTURE3); if (words && (!chalk || chalk.of !== words || words.changed !== chalk.changed)) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(chalk ??= gl.createTexture(), words); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); chalk.of = words; chalk.changed = words.changed; } else gl.bindTexture(gl.TEXTURE_2D, chalk); gl.activeTexture(gl.TEXTURE0);
      });
    };
    const shade = () => {
      if (!near || atBoard || atWindow || moving !== null && moving < 0.5) { const { lamp } = spot, [bx, by, bd] = seen(...lamp.at, lamp.out, cam), k = lamp.size * cam.f / bd; if (bd > 0.5 && by > -3 * k) place('lamp', false, ...lamp.at, lamp.size, [-3.4 * Math.max(1, long('lamp')[0]), Math.min(-4.5, -lamp.at[1] / lamp.size - 2), 3.4 * Math.max(1, long('lamp')[0]), 2.6, lamp.out / lamp.size + 1.1 * Math.max(1, long('lamp')[1]), lamp.out / lamp.size - 1.1 * Math.max(1, long('lamp')[1])], set => { set('uHang', lamp.out / lamp.size, 0, 0); set('uBulb', bx, by - 0.05 * k, k); }); }
    };
    const drawers = (lit_, bright, alone) => ({ heater, crate, cartons, lamp: shade, table, bin: basket, darts: board, tree: lit_ ? () => lit_(bright) : () => { if (!pot(common, cam, scale, alone)) all_ = false; } });
    // The boxes and their labels are part of the page, on top of this picture. So anything that's been moved in front of them is drawn on its own first, and that goes on top of them.
    const ahead = lit_ => {
      front.hidden = true; if (!spot.plan || atBoard || atWindow) return; const flat_ = c => outlineOf(c.map(q => seen(...q, cam)).filter(q => q[2] > 0.1)), box = (x, y, w, h, z) => flat_([x - w, x + w].flatMap(a => [y - h, y + h].flatMap(b => [0, z].map(c => [a, b, c])))), wall_ = [Math.min(...rows.map(r => r[0] - r[2])), Math.max(...rows.map(r => r[0] + r[2])), 0, look.deep];
      const hides = [...spot.cells.map(([x, y, w, h]) => box(x, y + 0.30, w + 0.1, h + 0.48, look.deep + 0.2)), ...[sign, ...plaques].map(([x, y, w, h]) => box(x, y, w, h, 0.1))].filter(o => o.length > 2), size_ = o => [Math.min(...o.map(p => p[0])), Math.min(...o.map(p => p[1])), Math.max(...o.map(p => p[0])), Math.max(...o.map(p => p[1]))], meets = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], cards_ = hides.map(size_);
      const parts = {}, which = inTurn(cam.c).filter(k => k !== 'darts' && apart(wall_, spot.plan[k]) && behind(wall_, spot.plan[k], cam.c[0]) && spot.outlines[k].map(flat_).filter(o => o.length > 2).map(size_).map(([a, b, c, d]) => k === 'tree' ? [a - (c - a) * 0.5, b - (d - b) * 0.1, c + (c - a) * 0.5, d] : [a, b, c, d]).reduce((some, o) => { for (const c of cards_) if (meets(c, o)) { some = true; parts[k] = joined(parts[k], [Math.max(c[0], o[0] - 0.15), Math.max(c[1], o[1] - 0.15), Math.min(c[2], o[2] + 0.15), Math.min(c[3], o[3] + 0.15)]); } return some; }, false)); if (!which.length) return; const where = which.map(k => parts[k]).reduce(joined); if (where[0] >= W || where[1] >= H || where[2] <= 0 || where[3] <= 0) return; // only where they're in front of one, and we can see it
      if (aside_?.w !== cw || aside_.h !== ch) { if (aside_) { gl.deleteTexture(aside_.t); gl.deleteFramebuffer(aside_.f); } aside_ = { w: cw, h: ch, t: gl.createTexture(), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, aside_.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, cw, ch); gl.bindFramebuffer(gl.FRAMEBUFFER, aside_.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, aside_.t, 0); }
      onto = aside_.f; gl.bindFramebuffer(gl.FRAMEBUFFER, onto); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const draw_ = drawers(lit_, 1, true); nearer_ = 1e6; for (const k of which) { clip_ = parts[k]; draw_[k](); } clip_ = null; nearer_ = 0;
      const k = UNIT * scale, dots = c => [0, 1, 2, 3].map(i => Math.round(Math.max(0, Math.min(i & 1 ? ch : cw, c[i] * k)))), [l, t, r, b] = dots(where), w = r - l, h = b - t, x = front.getContext('2d'), bits = []; // it's slow to fetch, so only the places where they meet are
      for (const p of which) { const [a, c, d, e] = dots(parts[p]), w = d - a, h = e - c; if (w < 1 || h < 1) continue; const raw = new Uint8Array(w * h * 4); gl.readPixels(a, ch - e, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw); bits.push([raw, w, h, a - l, c - t]); }
      onto = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (!bits.length || w < 1 || h < 1) return; front.width = w; front.height = h;
      for (const [raw, w, h, a, c] of bits) {
        const from = new Uint32Array(raw.buffer), got = new ImageData(w, h), to = new Uint32Array(got.data.buffer); for (let y = 0; y < h; y++) to.set(from.subarray((h - 1 - y) * w, (h - y) * w), y * w); // it comes the other way up
        const d = got.data; for (let i = 0; i < to.length; i++) { const v = to[i] >>> 24; if (v && v < 255) for (let j = i * 4; j < i * 4 + 3; j++) d[j] = Math.min(255, d[j] * 255 / v); } x.putImageData(got, a, c);
      }
      x.globalCompositeOperation = 'destination-in'; x.beginPath(); for (const o of hides) o.forEach(([a, v], i) => x[i ? 'lineTo' : 'moveTo'](a * k - l, v * k - t)); x.fill();
      Object.assign(front.style, { left: l / scale + aside + 'px', top: t / scale + 'px', width: (r - l) / scale + 'px', height: (b - t) / scale + 'px' }); front.hidden = false; if (glints[0] && front.nextElementSibling !== glints[0]) front.after(...glints);
    };
    // Everything, from the furthest to the nearest. `lit_` draws the pumpkin, lit that brightly. Things under the table are drawn after it, and then whatever's nearer than they are, like its front legs, goes over them.
    const everything = (lit_, bright) => {
      onWall(); const draw_ = drawers(lit_, bright), { plan } = spot, turns = inTurn(cam.c), t = turns.indexOf('table');
      turns.forEach((k, i) => { if (k === 'table') return table(); spread_ = null; draw_[k](); if (k !== 'tree' && !spread_) return; clip_ = k === 'tree' ? null : spread_; if (i > t && !apart(plan[k], plan.under)) { const [a, b, c, d] = plan[k]; nearer_ = Math.hypot((a + b) / 2 - cam.c[0], look.floor - 0.4 * s - cam.c[1], (c + d) / 2 - cam.c[2]); table(); nearer_ = 0; } clip_ = null; });
    };
    let lit = null; const again = lit_ => { if (!clock && look.wide) ahead(lit_); };
    if (!clock) flame.hidden = true; if (pumpkin) { // everything the candle lights is drawn twice, and the one where it's burning low comes and goes on top of the other: that's the flicker, and nothing has to be drawn again for it
      things.pumpkin ??= program(COMMON + Furnishings.pumpkin()); const { x, y, z, one } = pumpkin, lit_ = bright => place('pumpkin', false, x, look.floor, one, PUMPKIN.map((v, i) => i & 1 || i > 3 ? v : v * Math.max(1, ...long('tree'))).with(4, Math.max(PUMPKIN[4], z / one + 0.57 * Math.max(1, ...long('tree')))), set => { set('uGrin', z / one, GRIN, bright); made(set, shown.tablewood); }); lit = lit_; again(lit_);
      if (!clock && moving === null && !near && check(things.pumpkin) && (!bin || check(things.bin))) {
        const ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => seen(x + (i & 1 ? 1.26 : -1.26) * one * Math.max(1, ...long('tree')), i & 2 ? look.floor : y - 1.26 * one, i & 4 ? z + 1.26 * one * Math.max(1, ...long('tree')) : 0, cam)), [l, t] = [0, 1].map(k => Math.max(0, Math.floor(Math.min(...ends.map(e => e[k])) * UNIT * scale))), r = Math.min(cw, Math.ceil(Math.max(...ends.map(e => e[0])) * UNIT * scale)), b = Math.min(ch, Math.ceil(Math.max(...ends.map(e => e[1])) * UNIT * scale));
        if (r > l && b > t) {
          const part = bright => { gl.enable(gl.SCISSOR_TEST); gl.scissor(l, ch - b, r - l, b - t); common(wall)('uCandle', x, y, z, bright); for (const [unit_, t] of [[4, mat], [5, papers]]) { gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, t); } gl.activeTexture(gl.TEXTURE0); /* the other things have had their own there since */ gl.bindTexture(gl.TEXTURE_2D, paint); walls(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.SCISSOR_TEST); };
          part(0.45); if (spot.plan) { gl.enable(gl.SCISSOR_TEST); everything(lit_, 0.45); gl.disable(gl.SCISSOR_TEST); } else { lit_(0.45); crate(); if (bin) basket(); } const c = flame.getContext('2d'); flame.width = r - l; flame.height = b - t; c.drawImage(canvas, l, t, r - l, b - t, 0, 0, r - l, b - t);
          c.globalCompositeOperation = 'destination-out'; c.filter = `blur(${10 * scale}px)`; for (const [i, el] of look.cards.slice(0, boxes.length).entries()) { const [a, v, e, f] = around(el, i).map(q => q * UNIT * scale); if (!spot.bare?.has(el.closest('.gameSlot').dataset.box)) c.fillRect(a - l, v - t, e - a, f - v); } // the boxes come out when they're pointed at, so they're left alone. The light's almost gone by there
          Object.assign(flame.style, { left: l / scale + aside + 'px', top: t / scale + 'px', width: (r - l) / scale + 'px', height: (b - t) / scale + 'px' }); flame.hidden = false; part(1);
        }
      }
      if (!spot.plan) lit_(1);
    } else if (look.wide) { again(null); if ((spot.xmas || festive()) && !trim(common, false)) all_ = false; if (spot.tree && !spot.plan && !pot(common, cam, scale)) all_ = false; }
    if (!all('.later')[0].matches('.alone')) place('shelf', false, end[0], end[1] + end[3], Math.min(1.15, end[2] / 1.36), [-1.8, -0.95, 1.5, 0.05, 0.85], (set, u) => { set('uCube', ...left_.cube); set('uLedge', 0); squares(set, u, [0, 0, 0]); });
    if (!look.wide) { Weather.place(null); Steam.place(null); }
    // The big things are sized against the game boxes, as if those were about 38 cm wide, and run off the edge of the picture if need be.
    if (look.wide) {
      if (spot.plan) everything(lit, 1); else { onWall(); heater(); crate(); if (bin) basket(); table(); }
      const page = p => { const q = seen(...p, cam); return [q[0] * UNIT + aside, q[1] * UNIT, q[2]]; }, mug = near && moving === null && !spot.gone?.has('mug') ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => page(onTable([left_.mug[0] + 0.14 * left_.big.mug * Math.max(...long('mug')) * a, b < 0 ? 0.310 * left_.big.mug : 0, left_.mug[1]]))) : null; // the same goes for when we're at the table, or on the way there
      const panes_ = [[gap()[0] - 0.068, gap()[1] - 0.068, -0.149], [gap()[0] - 0.002, gap()[1] - 0.002, 0.058]].map(([a, v, out_]) => [[-a, -v], [a, -v], [a, v], [-a, v]].map(([a, v]) => page([corner - out_ * size, win[1] + v * size, win[0] + a * size])));
      const drift = () => { const [hx, hy] = gap().map(v => v - 0.068), at = (x, y) => page([corner + 0.15 * size, win[1] + y * size, win[0] + x * size]); return [at(-hx, hy + 0.02), ...Array.from({ length: 41 }, (_, i) => { const x = hx * (i / 20 - 1); return at(x, hy - 0.052 - 0.011 * Math.sin(x * 5.3 + 1) - 0.006 * Math.sin(x * 12.7 + 2) - 0.003 * Math.sin(x * 29)); }), at(hx, hy + 0.02)]; }; // the snow that's lying along the bottom of the glass, as lying() in furnishings.js
      const crack = () => { // the crack in the glass, as in furnishings.js. It's nearer than anything out there, so nothing can go in front of it
        const [hx, hy] = gap().map(v => v - 0.068), [vx, vy] = [-0.150, -0.230], l = Math.hypot(vx, vy), side = d => Array.from({ length: 31 }, (_, i) => { const s = i / 30, o = 0.017 * (Math.sin(s * 4.6 + 0.3) - Math.sin(0.3) * (1 - s) - Math.sin(4.9) * s) + 0.0022 * Math.sin(s * 13) + 0.0007 * Math.sin(s * 37 + 1) + d; return page([corner + 0.15 * size, win[1] - (hy + vy * s - vx / l * o) * size, win[0] + (0.150 - hx + vx * s + vy / l * o) * size]); }); return [...side(0.0014), ...side(-0.0014).reverse()];
      };
      if (!outlook || panes_.flat().some(p => p[2] < 0.3)) Weather.place(null); else Weather.place(panes_, [...(mug ? [mug] : []), ...(Village.thick() ? [drift()] : []), ...(wear ? [crack()] : []), ...[...(spot.gone?.has('pack') ? [] : [lifted('sill')]), ...(spot.gone?.has('pad') ? [] : [lifted('pad')]), ...(shown.out === 'hanoi' || spot.gone?.has('tower') ? [] : towerParts()), ...(card() ? [CARD] : []), ...(ledge() ? [...(shown.out === 'cube' ? [] : [lifted('cube')]), onLedge(-0.17, 0.40, 0.126 * LK(), 0.160 * LK(), 0)] : [])].flatMap(p => [0, 2 * p.hd].map(z => [[-1, 0], [1, 0], [1, 2], [-1, 2]].map(([x, y]) => page(onSill(p, x * p.hw, y * p.hh, z))))), ...(spot.covers || []).map(c => outlineOf(c.map(page).filter(q => q[2] > 0.3))).filter(c => c.length > 2)], outlook, [aside, 0, aside + cam.W * UNIT, cam.H * UNIT]); // none of it falls on what's leaning there
      Steam.place(atBoard || atWindow || spot.gone?.has('mug') ? null : [0, 1, 2, 3, 4, 5, 6].map(i => { const k = left_.big.mug, p = onTable([left_.mug[0], 0.260 + 0.226 * (k - 1) + i * 0.13 * k, left_.mug[1]]), q = page(p); return [q[0], q[1], q[2] < 0.3 ? 0 : cam.f / q[2] * s * UNIT * k]; }), evening, [aside, 0, aside + cam.W * UNIT, cam.H * UNIT], gloom); // from the coffee up, straight above the mug
      if (!patch) lightTable(); if (patch) ; else if (!near || over && moving !== null || atTable || atWindow) { if (atWindow) toy.hidden = true; setOut(cam, scale, cards ? 'cards' : shown.out ? '' : 'nothing'); } else toy.hidden = true;
      if (!spot.plan) { board(); shade(); }
    }
    if (clock) { gl.disable(gl.SCISSOR_TEST); return all_; }
    if (near) { near.ready = all_; if (!atWindow) Closeup.draw(cam, scale); }
    if (hiding && !near && all_) veiled(common, cam, scale);
    if (moving === null && !atTable && !atWindow && !over) inBoxes(cam);
    if (all_ && !near) setTimeout(() => { if (!near) Closeup.init(); if (!cost) setTimeout(measure, 700); else ready(); }, 400); // gets the rest ready while nothing much is going on
    whole ||= all_; return all_ || later();
  }
  const GRIN = 0.24, PUMPKIN = [-2.30, -1.95, 0.85, 0.06, 1.15]; // and the pumpkin and its table
  const CLOCK = [-1.25, -1.25, 1.45, 1.45, 0.25]; // how far the clock and its shadow reach
  function clockAt(cam) { if (!spot.clock) return null; const { z, y, r } = spot.clock, [lw, lh] = long('clock'), p = [0, 1, 2, 3, 4, 5, 6, 7].map(i => seen(look.corner - (i & 4 ? CLOCK[4] * r : 0), y + CLOCK[i & 2 ? 3 : 1] * r * lh, z + CLOCK[i & 1 ? 2 : 0] * r * lw, cam)); if (p.some(q => q[2] < 0.05)) return null; const b = [Math.max(0, Math.min(...p.map(q => q[0]))), Math.max(0, Math.min(...p.map(q => q[1]))), Math.min(cam.W, Math.max(...p.map(q => q[0]))), Math.min(cam.H, Math.max(...p.map(q => q[1])))]; return b[2] > b[0] && b[3] > b[1] ? b : null; }
  function later() { // looks again when there's more ready to draw
    if (waiting) return; waiting = true; const left = () => Object.values(things).filter(g => !check(g)).length, had = left();
    const look = () => { const now = left(); if (room.offsetWidth && now && now === had) requestAnimationFrame(look); else draw(); }; requestAnimationFrame(look); // the last of them may have got there just as we counted, and then there's nothing to wait for
  }
  function redraw() { if (!waiting && gl) { waiting = true; requestAnimationFrame(draw); } }

  // ---- picking something up ---- Whatever the mouse is over comes forward a little, as if you were about to take it off the shelf or the windowsill.
  // Everything you can click moves when you point at it, and nothing else shows that you can: the buttons under the sign rise, and your stool comes out from the table. What's a secret only stirs for a moment, so slightly that it might have been the draught.
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), PULL = 0.34, pulls = new Map(); // PULL: how far a box comes out. pulls: how far each of them has, from 0 to 1, and how far it's going
  let held = null, reaching = false, typed = false; const late = new Set(); // late: what's still to be drawn in the pictures that are fading away, because the whole of the new one was being drawn just then
  const pulled = el => { const t = pulls.get(el)?.at || 0; return t * t * (3 - 2 * t); };
  const TAKEN = 'button.gameCard, #playPack, #playPad, #playHanoi, #playCube', STIRS = '#playDarts, #lampSwitch, #oddment', swing = id => { const t = pulls.get(all(id)[0])?.at || 0; return Math.sin(t * 4 * Math.PI) * (1 - t); }; // twice to and fro, and it's still again
  const PUT = { '#playPack': 'pack', '#playPad': 'pad', '#playHanoi': 'tower' }; // what they're called in Customise your shed, where they can be put away
  const ON_SILL = { sill: '#playPack', pad: '#playPad', tower: '#playHanoi', cube: '#playCube' };
  const standing_ = () => shown.posts || HanoiRules.start(HanoiRules.DISCS), towerParts = () => { const t = lifted('tower'), bit = (x, y, hw, hh, hd) => ({ ...t, at: t.at.map((v, i) => v + t.across[i] * x + t.up[i] * y + t.out[i] * (t.hd - hd)), hw, hh, hd }); return [bit(0, 0, 0.200, 0.0063, 0.069), ...standing_().flatMap((l, p) => l.length ? [bit((p - 1) * 0.1296, 0.0125, 0.045 * (0.40 + 0.075 * l[0]), 0.0054 * l.length, 0.03)] : []), ...[-1, 0, 1].map(i => bit(i * 0.1296, 0, 0.0043, 0.0600, 0.004))]; }; // what the rain and snow mustn't show in front of
  function squares(set, u, lift) { // what's on the cube, and how far it's been picked up
    const { out, logo } = shown.cube || { out: new Array(54).fill(0), logo: [-1, 0, 0, 0, 0] }; set('uLift', ...lift); gl.uniform1iv(u.uSquare, out); set('uLogoAt', logo[0]); set('uLogoWay', ...logo.slice(1));
    gl.uniform1i(u.uLogo, 3); gl.activeTexture(gl.TEXTURE3); if (logo_) gl.bindTexture(gl.TEXTURE_2D, logo_); else { const c = document.createElement('canvas'); c.width = c.height = 128; CubeSet.paintLogo(c.getContext('2d'), 128); load(logo_ = gl.createTexture(), c); } gl.activeTexture(gl.TEXTURE0);
  }
  function lifted(what) { const p = thingOf(what), k = pulled(room.querySelector(ON_SILL[what])); return k ? { ...p, at: [p.at[0], p.at[1] + 0.025 * k, p.at[2] + 0.0275 * k] } : p; }
  function hold(el) { // or nothing
    if (held?.el === el) return; const r = el?.getBoundingClientRect(); if (held) pulls.get(held.el).to = 0; held = el && { el, r }; if (el) pulls.set(el, { at: pulls.get(el)?.at || 0, to: 1 });
    if (!reaching && pulls.size) { reaching = true; let last = performance.now(); requestAnimationFrame(function step(now) {
      const gone = Math.max(0, now - last), moved = [...late]; late.clear(); last = now; for (const [el, p] of pulls) { const was = p.at, stirs = el.matches(STIRS), on = gone / (stirs ? 800 : 190); p.at = stirs ? calm.matches ? 1 : Math.min(1, was + on) : calm.matches ? p.to : p.to > was ? Math.min(p.to, was + on) : Math.max(p.to, was - on); if (p.at !== was && !moved.includes(el)) moved.push(el); if (stirs ? p.at === 1 && !p.to : !p.at && !p.to) pulls.delete(el); if (el.closest('nav')) el.style.setProperty('--lift', pulled(el)); }
      if (!near && moving === null && look && spot && gl) for (const el of moved) { const i = look.cards.indexOf(el); if (i >= 0) el.parentElement.style.setProperty('--front', (look.out[i][0] + pulled(el) * PULL) * UNIT + 'px'); if (!waiting && !stale) touchUp(around(el, i)); else if (melting.pics.length) late.add(el); }
      if (upClose() && !looking && moved.length) { waiting = false; draw(); }
      if ([...pulls].some(([el, p]) => p.at !== (el.matches(STIRS) ? 1 : p.to)) || late.size) requestAnimationFrame(step); else reaching = false;
    }); }
  }
  function around(el, i) { // the part of the picture it's in
    const { win, size, boxes } = spot, cam = sight(), { W, H } = cam; let p;
    if (el.matches(STIRS)) { const at = room.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect(), on = [r.left - at.left, r.top - at.top, r.right - at.left, r.bottom - at.top].map(v => v / zoom / UNIT); return [Math.max(0, on[0] - 0.2), Math.max(0, on[1] - 0.2), Math.min(W, on[2] + 0.2), Math.min(H, on[3] + 0.2)]; }
    if (i >= 0) { // and its shadow, which goes as far as the light throws its front corners
      const [x, y, hw, hh] = boxes[i], out = look.out[i][0] + PULL, all_ = [-1, 1].flatMap(a => [-1, 1].map(b => [x + a * (hw + 0.14), y + b * (hh + 0.10)])); p = all_.flatMap(([a, b]) => { const l = lightWay([a, b, 0]), k = out / l[2]; return [[a, b, 0], [a, b, out + 0.06], [a - l[0] * k, b - l[1] * k, 0], [a - l[0] * k - Math.sign(l[0]) * 0.25, b - l[1] * k + 0.25, 0]].map(q => seen(...q, cam)); });
    }
    else if (el.closest('nav')) { const [x, y, hw, hh] = spot.plaques[plaqued().indexOf(el)] || [0, 0, 0, 0]; p = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [0, 0.1].map(z => seen(x + a * (hw + 0.18), y + b * (hh + 0.22), z, cam)))); }
    else if (el.id === 'playKlondike') { const [x, z] = seat('stool'), k = left_.big.stool * Math.max(1, ...long('stool')); p = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-spot.high - 0.02, 0.95 * k * left_.big.tall.stool - spot.high].map(y => seen(...onTable([x + a * 0.75 * k, y, z + 0.08 + b * 0.80 * k]), cam)))); }
    else { const t = thingOf(Object.keys(ON_SILL).find(k => ON_SILL[k] === '#' + el.id)); p = [-1, 1].flatMap(a => [-0.05, 2 * t.hh + 0.14].flatMap(y => [-0.02, 0.24].map(z => { const q = [t.at[0] + a * (t.hw + 0.09), t.at[1] + y, t.at[2] + z]; return seen(look.corner - q[2] * size, win[1] - q[1] * size, win[0] + q[0] * size, cam); }))); }
    const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.max(0, Math.min(...x)), Math.max(0, Math.min(...y)), Math.min(W, Math.max(...x)), Math.min(H, Math.max(...y))];
  }
  function reach() {
    const thing = t => { const el = t.closest?.(`${TAKEN}, ${STIRS}, .lid nav button, #playKlondike, #playOut`); return el?.id === 'playOut' ? all('#playKlondike')[0] : el || null; };
    room.addEventListener('pointermove', e => { typed = false; if (e.pointerType === 'touch') return; if (near) { if (held && moving === null && !upClose()) hold(null); return; } const on = thing(e.target); if (!on && held?.el.matches(TAKEN) && e.clientX >= held.r.left && e.clientX <= held.r.right && e.clientY >= held.r.top && e.clientY <= held.r.bottom) return; hold(on); }); // it's moved out from under the mouse, perhaps, but it's still the one you mean
    room.addEventListener('pointerleave', () => hold(null)); addEventListener('keydown', () => { typed = true; }, true); addEventListener('pointerdown', () => { typed = false; }, true);
    room.addEventListener('focusin', e => { if (typed && !near) hold(thing(e.target)); }); room.addEventListener('focusout', () => { if (typed) hold(null); });
  }

  // ---- looking out of the window ---- Click the glass and you go up to it. The view follows the mouse, or the arrow keys. Esc or another click takes you back.
  // The village is painted on sheets, and the nearer one is the less it moves in the window as you look about, so things slide past each other as they would if they were really out there. They're put together afresh each time the view moves.
  const OUT = 850, DEPTH = 62; let crisp = null, aim = [0, 0], looking = false; // OUT: how much of the village's width you see at once. DEPTH: how far the garden wall slides, in the village's own units. crisp: a finer picture of it, made while nothing much is going on
  const SHEET = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform vec4 uBox; uniform vec2 uPage; uniform vec4 uSlide; out vec2 vQ;
void main() { vQ = a; vec2 p = uBox.xy + a * uBox.zw; p += mix(uSlide.xy, uSlide.zw, a.y); gl_Position = vec4(p / uPage * 2.0 - 1.0, 0.0, 1.0); }`, PLAIN = `#version 300 es
precision highp float; in vec2 vQ; uniform sampler2D uPic; out vec4 o; void main() { o = texture(uPic, vQ); }`;
  const arrived = () => { const t = near?.start ? 1 - Math.min(1, moving * 2.5) : moving ?? 1; return t * t * (3 - 2 * t); }, /* how far you've got to the window. Going from there to the table, it's behind you before you're half way */ slid = () => { if (!near) return () => [0, 0]; const [u, v] = near.lean, room_ = Math.max(0, Math.min(1, (592 - OUT / 2 / left_.big.near) / 60)), far = DEPTH * arrived() * room_, a = far * u, b = far * 0.15 * (v - 1); return foot => [a, b].map(n => n * Village.by(foot)); }; // looking right down there's no slide up or down, so the wall's where it was painted. room_: zoomed out until all of it shows there's nowhere for it to slide from
  const which = () => [night < 1, night > 0]; // by day, and at dusk: there's only one of them to do, unless it's getting dark
  function sheets() { // paints the ones that are needed, but doesn't hand them to the graphics card yet, as that takes a while
    if (crisp?.of !== painted || crisp.big !== left_.big.near) {
      for (const s of (crisp?.sheets || []).flatMap(v => v || [])) gl.deleteTexture(s.pic); const { W, H } = Village, big = left_.big.near, fine = Math.max(1.5, Math.min(big > 1 ? 3.8 : 3, frame_.W * UNIT * zoom * devicePixelRatio / 1000 * Math.max(1, big))), w = Math.round(W * fine), h = Math.round(H * fine);
      if (crisp) gl.deleteTexture(crisp.t); const t = gl.createTexture(), to = crisp?.to ?? gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); smooth(); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); crisp = { of: painted, big, fine, w, h, t, to, sheets: [null, null], key: '' };
    }
    return which().flatMap((on, i) => on ? crisp.sheets[i] ??= Village.layers(undefined, !!i, undefined, crisp.fine) : []);
  }
  function hand(s) { if (s.pic) return; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); load(s.pic = gl.createTexture(), s.c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); s.c = null; }
  let readying = false; async function ready() { // gets them ready before you go to the window, so that there's no wait as you set off. One at a time, so that nothing stutters
    if (readying || near || moving !== null || !look?.wide || !gl || !painted || Rearrange.open || Graphics.by !== 'card' || crisp?.of === painted && crisp.big === left_.big.near && crisp.key && which().every((on, i) => !on || crisp.sheets[i])) return; readying = true; const all_ = sheets(), was = crisp; gl.bindTexture(gl.TEXTURE_2D, paint);
    for (const s of all_) { await new Promise(requestAnimationFrame); if (crisp !== was || near) break; hand(s); gl.bindTexture(gl.TEXTURE_2D, paint); }
    await new Promise(requestAnimationFrame); if (crisp === was && !near && moving === null) village(); readying = false; // and put together, as you'll first see it
  }
  function village() {
    if (!check(things.village)) return false; const slide = slid(), { W, H } = Village, { p, u } = things.village; sheets().forEach(hand);
    const lit = which(), [a, b] = slide(Village.WALL), key = [a, b, ...lit].join(); if (crisp.key === key) { gl.bindTexture(gl.TEXTURE_2D, paint); return true; } crisp.key = key;
    const cut_ = gl.isEnabled(gl.SCISSOR_TEST), was = gl.getParameter(gl.VIEWPORT); gl.disable(gl.SCISSOR_TEST);
    lit.forEach((on, i) => {
      if (!on) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, crisp.to); gl.viewport(0, i * crisp.h, crisp.w, crisp.h); gl.useProgram(p); gl.uniform1i(u.uPic, 0); gl.uniform2f(u.uPage, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const { foot, l, t, w, h, pic } of crisp.sheets[i]) { gl.bindTexture(gl.TEXTURE_2D, pic); gl.uniform4f(u.uBox, l, t, w, h); gl.uniform4f(u.uSlide, ...slide(foot ?? t), ...slide(foot ?? t + h)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(...was); if (cut_) gl.enable(gl.SCISSOR_TEST); gl.bindTexture(gl.TEXTURE_2D, crisp.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindTexture(gl.TEXTURE_2D, paint); return true;
  }
  const outdoors = () => [Village.month(), Daylight.special(), Daylight.moon()].join(); // what the picture of the village goes by
  const upClose = () => near?.name === 'window' && moving === null; let seenThere = null; // how the village comes in the window just now, for the way from there to the table
  async function lookOut(quick) {
    if (near || moving !== null || !look?.wide || !gl || !spot) return; hold(null); const walk = quick !== true && !calm.matches; near = { name: 'window', lean: [1, 0] }; aim = [1, 0]; inert(true); /* you start off looking right, the way you were facing as you came from the shelves */ still();
    if (walk) { stale = false; moving = 0; pace = paceFor(); draw(); await new Promise(requestAnimationFrame); await travel(0, 1, 1200); } moving = null; draw(); dispatchEvent(new Event('lookout'));
  }
  async function lookBack() {
    if (!upClose()) return; hold(null); room.style.cursor = ''; if (!calm.matches) { moving = 1; await travel(1, 0, 1000); } moving = null; near = null; inert(false); draw(); dispatchEvent(new Event('lookout'));
  }
  function lookAt(u, v) { // -1 to 1, across and down
    aim = [u, v].map(a => Math.max(-1, Math.min(1, a))); if (looking || !upClose()) return; if (calm.matches) { near.lean = aim; return redraw(); }
    looking = sliding = true; pace = viewPace(); let last = performance.now(), n = 0, slow = 0; const step = now => {
      if (upClose() && ++n % each()) return requestAnimationFrame(step); if (now - last > 45 && !Quality.full) { if (++slow > 5) { pace = Math.max(paceFor(), pace * 0.8); slow = 0; } } else slow = 0; // too much for this computer
      const there = near?.lean, by = 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 4.5); last = now; if (!upClose()) { looking = sliding = false; return; }
      near.lean = there.map((a, i) => a + (aim[i] - a) * by); if (Math.hypot(near.lean[0] - aim[0], near.lean[1] - aim[1]) < 0.002) looking = sliding = false; else requestAnimationFrame(step);
      reachOut(); still(); waiting = false; draw();
    }; requestAnimationFrame(step);
  }
  // What's on the sill can be picked from there too, just as it can from the shelves. Which of them the mouse is over is worked out from where they are, as the buttons over them are only right from the other place.
  let mouse = null; function reached() {
    if (!mouse || !upClose() || near.still || busy_()) return null; const cam = sight(), r = room.parentElement.getBoundingClientRect(), a = (mouse[0] - r.left) / zoom / UNIT, b = (mouse[1] - r.top) / zoom / UNIT; let best = null, close = Infinity;
    for (const [what, id] of Object.entries(ON_SILL)) {
      const el = all(id)[0]; if (el.hidden || el.style.display === 'none') continue; const parts = [thingOf(what), lifted(what)], hull = outlineOf(parts.flatMap(p => [0, 2 * p.hd].flatMap(z => [[-1, 0], [1, 0], [1, 2], [-1, 2]].map(([x, y]) => seen(...onSill(p, x * p.hw, y * p.hh, z), cam)))));
      let sign = 0; if (!hull.every(([x, y], i) => { const [p, q] = hull[(i + 1) % hull.length], s = Math.sign((p - x) * (b - y) - (q - y) * (a - x)); if (s && sign && s !== sign) return false; sign ||= s; return true; })) continue;
      const far = Math.hypot(...onSill(parts[0], 0, 0, 0).map((v, i) => v - cam.c[i])); if (far < close) { close = far; best = el; } // the nearest of them, if they overlap
    } return best;
  }
  function reachOut() { if (!upClose()) return; hold(reached()); room.style.cursor = held ? '' : 'var(--bye, zoom-out)'; }
  function outside() { // what the mouse and the keys do there
    all('#lampSwitch')[0].addEventListener('click', flick); all('#lookOut')[0].addEventListener('click', lookOut); all('#lookOut')[0].addEventListener('pointerenter', ready);
    addEventListener('pointermove', e => { if (near?.name !== 'window' || near.still || busy_()) return; const u = (e.clientX / innerWidth * 2 - 1) * 1.15, v = (e.clientY / innerHeight * 2 - 1) * 1.15; mouse = e.pointerType === 'touch' ? null : [e.clientX, e.clientY]; reachOut(); lookAt(u, v); });
    room.addEventListener('click', e => { if (!upClose() || busy_() || e.target.closest(TAKEN)) return; mouse = [e.clientX, e.clientY]; const el = reached(); if (el) el.click(); else lookBack(); });
    addEventListener('keydown', e => {
      if (near?.name !== 'window' || near.still || busy_()) return; const way = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.3], ArrowDown: [0, 0.3] }[e.key];
      if (way) { e.preventDefault(); lookAt(aim[0] + way[0], aim[1] + way[1]); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lookBack(); }
    }, true);
  }
  const busy_ = () => [...document.querySelectorAll('dialog[open]')].some(d => d !== room.parentElement); // something else has opened on top

  // ---- going to a game in the room, and back ----
  // Moves the room itself: into the page, where the game's buttons can go over it, or back into the window with the list of games.
  function settle(host) { if (room.parentElement !== host) { host.prepend(room); fit(); seer?.disconnect(); seer?.observe(host); stale = true; } }
  function travel(from, to, ms) {
    pace = paceFor(); const due = (fast() ? 2 * beat : beat) * 1.45; let last = 0, slow = 0, turn_ = 0, least_ = pace; return Table3D.animate(ms, t => { // it's drawn more finely as we slow down, so that it isn't suddenly sharp when we stop
       if (fast() && t < 1 && turn_++ & 1) return; const now = performance.now(), gap = now - last; if (last && gap > due && !Quality.full) { if (++slow > 2 && least_ > least()) { least_ = Math.max(least(), least_ * 0.75); slow = 0; } } else slow = 0; last = now; pace = Math.min(1, least_ * (t > 0.92 ? 1.8 : t > 0.82 ? 1.35 : 1)); moving = from + (to - from) * t; waiting = false; draw(); });
  }
  // In to the dartboard or the table. `tilt` is as in Table3D.setView, and `to` is the part of the window it goes in or, for the games in table3d.js, how those are being seen; `host` is where the room ends up, and `quick` is without the walk.
  async function go(name, to, tilt, wide, host, quick) {
    const was = room.parentElement, walk = !quick && !calm.matches && look?.wide && gl && was.offsetWidth, start = walk && near?.name === 'window' ? sight() : null; room.style.cursor = ''; near = { start, lean: near?.lean, leaving: seenThere, name, region: to, view: to, tilt, wide: +wide || 0 }; ready_ = pulled(all('#playKlondike')[0]); inert(true); hold(null);
    still(); // the sky's still changing, but that picture of it is from where we were
    if (walk) { stale = false; moving = 0; draw(); await travel(0, 1, start ? 1300 : 1000); }
    moving = null; near.start = null; settle(host); stale = true; draw();
  }
  async function leave(host) { // and back to where you can see the shelves. The window should be open already
    settle(host); const walk = !calm.matches && gl; ready_ = 0; if (!near) return inert(false);
    if (walk) { survey(); moving = 1; pace = paceFor(); for (let i = 0; i < 4; i++) { waiting = false; draw(); await new Promise(requestAnimationFrame); } await travel(1, 0, 900); } moving = null; near = null; Closeup.clear(); inert(false); draw(); // the first few pictures are to wake the graphics card up, as it'll have dozed off during the game
  }
  // ---- the box that's in use ---- When its game's on the table, it isn't on the shelf: it leans on the wall underneath.
  const lid_ = { of: '', pic: null, card: null, busy: false }; // the picture of its front
  const leaning = () => { const c = gl && spot?.crate && shown.out && room.querySelector(`.gameSlot[data-box="${shown.out}"] .gameCard`); return c && c !== taken ? c : null; };
  function tidy() { if (!room) return; const on = leaning(); for (const c of room.querySelectorAll('.gameCard')) { c.parentElement.style.visibility = c === taken || c === on ? 'hidden' : ''; const s = c.closest('.gameSlot'); s.classList.toggle('bare', !!spot?.bare?.has(s.dataset.box)); } } // the whole .box and not just the card, or the tint for the rain and the lamp would be left on the wall
  const absent = i => { const c = look.cards[i]; return c === taken || c === leaning() || !!spot.bare?.has(c.closest('.gameSlot').dataset.box); }; // its place on the shelf is empty: the game's in use, or it's been put away in Customise your shed
  function crateAt() { // where it is, in its own size
    const { x, turn, lean } = spot.crate, i = look.cards.indexOf(leaning()), half = spot.crate.half * Games.boxOf(shown.out)[0], a = lean * coming.tip, [c, s, u, v] = [Math.cos(turn), Math.sin(turn), Math.cos(a), Math.sin(a)];
    return { x, half, i, at: [coming.off[0], coming.off[1], 2 * Math.sin(lean) * c + Math.abs(s) + 0.02 + coming.off[2]], deep: Math.max(0.1, (look.out[Math.max(0, i)][0] - 0.10) / half / 2), across: [c, 0, -s], up: [-v * s, u, -v * c], out: [u * s, v, u * c] };
  }
  const THERE = { off: [0, 0, 0], tip: 1 }; let coming = THERE; // while it's being put down: how far it's still got to go, in its own size, and how much of the way it's been tipped back, from 0 to 1
  function putDown() { // Once it's empty it's lowered to the floor by the wall, where you can see it from your seat, and then tipped back against it.
    const cam = sight(), t = crateAt(), rest = seen(...onCrate(t, 0, 1, 0), cam), above = rest[1] < 0.38 * cam.H, [u, w, d] = above ? [-0.06, 0.92, 0.60 * rest[2]] : [0.15, -0.20, 0.80 * rest[2]], [a, b] = [(u * cam.W - cam.m[0]) / cam.f * d, (w * cam.H - cam.m[1]) / cam.f * d], from = cam.c.map((v, i) => v + cam.ahead[i] * d + cam.right[i] * a + cam.down[i] * b); // it comes in at the top left or, if we're looking down from above and that's where it's going, over the rug from the bottom left
    const far = [(from[0] - t.x) / t.half - t.at[0], Math.max(0.5, (look.floor - from[1]) / t.half - 1), Math.max(0, from[2] / t.half - t.at[2])], DOWN = 0.74, heard = [false, false], once = (i, on, kind) => { if (on && !heard[i]) { heard[i] = true; Sound.box(kind); } };
    if (rest[0] < -0.12 * cam.W || rest[1] < -0.05 * cam.H) { Sound.box(0); return redraw(); } // you can't see that far, so there's nothing to wait for
    // Only the part of the picture that the box is in is painted again each time, so there's no need to draw any of it less sharply.
    const reaches = () => { const t = crateAt(), p = [-2.0, 1.55].flatMap(a => [-0.12, 2.40].flatMap(b => [-0.1, 2.5].map(c => seen(t.x + (a + coming.off[0]) * t.half, look.floor - (b + coming.off[1]) * t.half, (c + coming.off[2]) * t.half, cam)))), x = p.map(q => q[0]), y = p.map(q => q[1]); return p.some(q => q[2] < 0.3) ? [0, 0, cam.W, cam.H] : [Math.max(0, Math.min(...x)), Math.max(0, Math.min(...y)), Math.min(cam.W, Math.max(...x)), Math.min(cam.H, Math.max(...y))]; };
    let was = [0, 0, cam.W, cam.H]; return Table3D.animate(1150, t => {
      const e = Math.min(1, t / DOWN), k = 1 - e * e * (3 - 2 * e), tip = Math.max(0, (t - DOWN) / (1 - DOWN)); coming = t < 1 ? { off: [far[0] * k, far[1] * k, far[2] * k], tip: tip * tip } : THERE; once(0, e >= 1, 0); once(1, t >= 0.97, 3); if (near?.name !== 'out') return; const now = reaches(), both = [0, 1].map(i => Math.min(was[i], now[i])).concat([2, 3].map(i => Math.max(was[i], now[i]))); was = now; if (t >= 1) { waiting = false; draw(); } else if (both[2] > both[0] && both[3] > both[1]) draw(both);
    });
  }
  const onCrate = (t, x, y, z) => { const p = t.at.map((v, i) => v + t.across[i] * x + t.up[i] * y + t.out[i] * z); return [t.x + p[0] * t.half, look.floor - p[1] * t.half, p[2] * t.half]; }; // a place on it: across from its middle, up from its foot and out from its back
  async function readLid(card) { // its front, words and all
    if (lid_.busy) return; lid_.busy = true; const key = lidKey(card); let c = null; try { await document.fonts?.ready; c = await Unbox.front(card); } catch (e) { console.warn('No front for the box', e); }
    lid_.busy = false; if (lid_.of === key) return; lid_.of = key; if (c) keepLid(card, c); if (moving === null) redraw();
  }
  function keepLid(card, front) { // the marks of wear are a picture of their own, which goes over it
    const c = document.createElement('canvas'), x = c.getContext('2d'), w = wear && card.querySelector('.wear'), sharp = gl.getExtension('EXT_texture_filter_anisotropic'); c.width = c.height = front.width; x.drawImage(front, 0, 0); if (w) x.drawImage(w, 0, 0, c.width, c.height);
    load(lid_.pic ??= gl.createTexture(), c); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.bindTexture(gl.TEXTURE_2D, paint); lid_.card = card; lid_.of = lidKey(card);
  }
  // Puts in all the holes from darts. The ones in the wall and the shelves go in a picture that isn't one: each square of the wall, CELL across, has FULLEST dots of it one above the other, and each of those says where there's a hole. The newest come first.
  let pits = null, pitted = ''; function holesIn() {
    const [X, Y, K] = spot.first, all_ = look.wide ? Holes.all : [], key = [look.wide, Holes.version, X, Y, K, spot.darts[2], spot.boxes[0]?.[2], ...spot.rows.flat()].join(); if (!pits) pits = gl.createTexture(); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, pits); gl.uniform1i(wall.u.uHoles, 8);
    if (pitted !== key) {
      pitted = key; const in_ = [], r = 0.02 + 1.2 * PRICK * spot.darts[2]; all_.forEach((h, i) => { const row = spot.rows[h.which]; if (h.on === 'w') in_.push([X + h.x * K, Y - h.y * K, h.fresh ? 2 : 0, 1 + i % 50 * 3.7]); else if (h.on === 's' && row) in_.push([row[0] + h.x * row[2], row[1] + h.y * row[3], 1, 1 + i % 50 * 3.7]); });
      const cells = in_.map(([x, y]) => [x - r, y - r, x + r, y + r].map(v => Math.floor(v / CELL))), [l, t, e, b] = [0, 1, 2, 3].map(i => cells.reduce((m, c) => (i < 2 ? Math.min : Math.max)(m, c[i]), i < 2 ? Infinity : -Infinity)), wide_ = in_.length ? e - l + 1 : 0, high = in_.length ? b - t + 1 : 0; pits.at = [in_.length ? l : 0, in_.length ? t : 0, wide_, high];
      const data = new Float32Array(Math.max(1, wide_ * high * FULLEST) * 4), used = new Uint8Array(wide_ * high); for (let i = in_.length - 1; i >= 0; i--) for (let y = cells[i][1]; y <= cells[i][3]; y++) for (let x = cells[i][0]; x <= cells[i][2]; x++) { const c = (y - t) * wide_ + x - l; if (used[c] < FULLEST) data.set(in_[i], (((y - t) * FULLEST + used[c]++) * wide_ + x - l) * 4); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, Math.max(1, wide_), Math.max(1, high * FULLEST), 0, gl.RGBA, gl.FLOAT, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      look.cards.forEach((card, i) => { // and the ones in the boxes and their labels
        const slot = card.closest('.gameSlot'), of = on => all_.filter(h => h.on === on && h.which === slot.dataset.box); if (!spot.boxes[i]) return; BoxWear.pierce(card, of('b'), PRICK * spot.darts[2] / spot.boxes[i][2] / 2);
        for (const h of slot.querySelectorAll('.ticket .hole')) h.remove(); const wide = 2 * PRICK * spot.darts[2] * UNIT + 'px'; slot.querySelector('.ticket')?.append(...of('l').map(h => { const e = document.createElement('i'); e.className = 'hole'; Object.assign(e.style, { left: (h.x + 1) * 50 + '%', top: (h.y + 1) * 50 + '%', width: wide, height: wide, rotate: Math.round(h.x * 7e3) % 360 + 'deg' }); return e; }));
      });
    }
    gl.uniform4iv(wall.u.uHoled, pits.at); gl.activeTexture(gl.TEXTURE0);
  }
  // Where a dart is that's in a box, a label or a shelf: { host: what it's stuck in, rect: that as [x, y, hw, hh], out: how far out from the wall its front is there, at: the place in the room }. Nothing if it isn't there to be stuck in, or if the dart caught it side on.
  function inBox(box) {
    if (!box?.at || !look?.cards || !spot?.boxes) return null; const [u, v] = box.at;
    if (box.on === 'shelf') { const q = spot.rows[box.row]; return q ? { rect: q, out: look.deep, at: [q[0] + u * q[2], q[1] + v * q[3], look.deep] } : null; }
    const i = look.cards.findIndex(c => c.closest('.gameSlot').dataset.box === box.name); if (i < 0 || !spot.boxes[i]) return null;
    if (box.on === 'label') { const host = look.cards[i].closest('.gameSlot').querySelector('.ticket'), q = flat(host), out = look.deep + 0.01; return { host, rect: q, out, at: [q[0] + u * q[2], q[1] + v * q[3], out] }; }
    const q = spot.boxes[i], [front, s, c] = look.out[i], out = front - u * q[2] * s; return { host: look.cards[i].parentElement, rect: q, out, at: [q[0] + u * q[2] * c, q[1] + v * q[3], out] };
  }
  // The boxes and their labels are in front of the picture, so a dart that's in one of them is a little picture of its own that's stuck on the box and goes about with it. closeup.js draws them when you're at the board, and this is the same dart, seen from your seat.
  let inThem = ''; function inBoxes(cam) {
    const some = near || !look?.wide ? [] : (shown.darts || []).filter(d => d.box?.name), key = some.length ? JSON.stringify([some, W_(), spot.darts, spot.boxes, look.out, evening.toFixed(2), gloom.toFixed(2), shown.barrels, zoom]) : ''; if (key === inThem) return; inThem = key; for (const c of room.querySelectorAll('.boxDart')) c.remove();
    const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], light = [1, 1 - 0.13 * evening, 1 - 0.30 * evening].map(v => v * (0.92 - 0.12 * evening) * (1 - 0.86 * gloom)), tint = (c, k = 1) => `rgb(${c.map((v, i) => Math.round(Math.max(0, Math.min(255, v * k * light[i]))))})`;
    for (const d of some) {
      const to = inBox(d.box) || (() => { const i = look.cards.findIndex(c => c.closest('.gameSlot').dataset.box === d.box.name); return i < 0 || !spot.boxes[i] ? null : { host: look.cards[i].parentElement, rect: spot.boxes[i], out: look.out[i][0], at: onBoard(d.p) }; })(); if (!to?.host) continue;
      const K = spot.darts[2], P = to.at, z = unit([d.tilt[0], -d.tilt[1], d.tilt[2]]), a0 = unit(cross(z, [0.2, -1, 0])), b0 = cross(a0, z), co = Math.cos(d.roll || 0), si = Math.sin(d.roll || 0), A = a0.map((v, i) => v * co + b0[i] * si), B = b0.map((v, i) => v * co - a0[i] * si), L = lightWay(P);
      const put = (t, r = 0, s = 0) => P.map((v, i) => v + (z[i] * t + A[i] * r + B[i] * s) * K), onto = q => { const k = (cam.c[2] - to.out) / (cam.c[2] - q[2]); return [cam.c[0] + (q[0] - cam.c[0]) * k, cam.c[1] + (q[1] - cam.c[1]) * k, k]; }, cast = q => { const k = (q[2] - to.out) / L[2]; return [q[0] - L[0] * k, q[1] - L[1] * k, 1]; }; // seen from where you sit, and its shadow, both flat on the front of the box
      const FIN = [[0.420, 0.010], [0.445, 0.040], [0.470, 0.075], [0.492, 0.090], [0.510, 0.092], [0.655, 0.092], [0.680, 0.080], [0.680, 0]], fins = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([c, s]) => ({ c, s, deep: put(0.55, 0.05 * c, 0.05 * s).reduce((m, v, i) => m + (v - cam.c[i]) ** 2, 0), n: A.map((v, i) => -v * s + B[i] * c) })).sort((p, q) => q.deep - p.deep), all_ = fins.flatMap(f => FIN.flatMap(([t, r]) => [onto(put(t, r * f.c, r * f.s)), cast(put(t, r * f.c, r * f.s))])).concat([onto(P)]);
      const pad = 0.05 * K, l = Math.min(...all_.map(p => p[0])) - pad, e = Math.max(...all_.map(p => p[0])) + pad, t = Math.min(...all_.map(p => p[1])) - pad, b = Math.max(...all_.map(p => p[1])) + pad, [x0, y0, hw, hh] = to.rect, c = document.createElement('canvas'), x = c.getContext('2d'), fine = Math.min(900, UNIT * zoom * devicePixelRatio * 3);
      c.className = 'boxDart'; c.setAttribute('aria-hidden', 'true'); c.width = Math.ceil((e - l) * fine); c.height = Math.ceil((b - t) * fine); Object.assign(c.style, { left: (l - x0 + hw) / hw * 50 + '%', top: (t - y0 + hh) / hh * 50 + '%', width: (e - l) / hw * 50 + '%', height: (b - t) / hh * 50 + '%' }); to.host.append(c);
      const pt = ([u, v]) => [(u - l) * fine, (v - t) * fine], outline_ = (pts) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...pt(p))); x.closePath(); }, rod = (from, to_, r, paint) => { const N = Math.ceil((to_ - from) / 0.006); for (let i = 0; i <= N; i++) { const t = from + (to_ - from) * i / N, p = onto(put(t)); x.fillStyle = paint(t); x.beginPath(); x.arc(...pt(p), (typeof r === 'function' ? r(t) : r) * K * p[2] * fine, 0, 7); x.fill(); } };
      x.save(); x.beginPath(); x.rect(...pt([x0 - hw, y0 - hh]), 2 * hw * fine, 2 * hh * fine); x.clip(); x.filter = `blur(${0.022 * K * fine}px)`; x.fillStyle = x.strokeStyle = `rgba(6, 4, 3, ${0.42 * (1 - 0.7 * gloom)})`; x.beginPath(); for (const f of fins) FIN.forEach(([t, r], i) => x[i ? 'lineTo' : 'moveTo'](...pt(cast(put(t, r * f.c, r * f.s))))); x.fill(); x.lineWidth = 0.045 * K * fine; x.beginPath(); x.moveTo(...pt(cast(put(0.02)))); x.lineTo(...pt(cast(put(0.32)))); x.stroke(); x.lineWidth = 0.02 * K * fine; x.beginPath(); x.moveTo(...pt(cast(put(0.32)))); x.lineTo(...pt(cast(put(0.45)))); x.stroke(); x.restore();
      const [pale, , kind] = Furnishings.MADE[shown.barrels], metal = pale.map(v => 255 * Math.pow(Math.min(1, v * (kind ? 0.9 : 1)), 1 / 2.2)), dye = [1, 3, 5].map(i => parseInt(d.colour.slice(i, i + 2), 16));
      rod(0, 0.10, t => 0.002 + t * 0.045, () => tint([150, 150, 152])); rod(0.10, 0.32, t => t < 0.118 ? 0.015 + (t - 0.10) * 0.53 : t > 0.30 ? 0.0255 - (t - 0.30) * 0.5 : 0.025, t => tint(metal, (t * 34 % 1 > 0.35 ? 0.62 : 1) * (0.55 + 1.5 * (t - 0.10)))); rod(0.32, 0.42, 0.0100, t => tint([62, 60, 60], 0.7 + 3 * (t - 0.32)));
      for (const f of fins) {
        const face = Math.abs(f.n[0] * L[0] + f.n[1] * L[1] + f.n[2] * L[2]), k = 0.62 + 0.48 * face, edge = FIN.map(([t, r]) => onto(put(t, r * f.c, r * f.s))).concat([onto(put(0.42))]); outline_(edge); x.fillStyle = tint(dye, k); x.fill();
        if ((d.flag ?? -1) >= 0 && shown.flags) { const [o, p, q] = [[0.455, 0.092], [0.680, 0.092], [0.455, 0]].map(([t, r]) => pt(onto(put(t, r * f.c, r * f.s)))); x.save(); x.clip(); x.transform((p[0] - o[0]) / 256, (p[1] - o[1]) / 256, (q[0] - o[0]) / 128, (q[1] - o[1]) / 128, o[0], o[1]); x.drawImage(shown.flags, d.flag * 256, 0, 256, 128, 0, 0, 256, 128); x.restore(); outline_(edge); x.fillStyle = `rgba(8, 6, 8, ${1 - Math.min(1, k * light[1])})`; x.fill(); }
        x.lineWidth = Math.max(0.6, 0.003 * K * fine); x.strokeStyle = `rgba(255, 255, 255, ${0.22 * light[1]})`; x.stroke();
      }
      rod(0.42, 0.522, 0.0095, () => tint([70, 68, 68], 0.9));
    }
  }
  // Waits until the picture's really there, with nothing about to change its size: it's only once the graphics card says it's finished that it can be seen. The walls are drawn first, but after the cache has been cleared the card's then too busy working out the rest to show even those, so it's all of it that's waited for.
  // It's no use once the loading screen's gone, so it stops then: see giveUp in index.html.
  let whole = false; // everything's been drawn, not just the walls
  async function drawn() {
    const go = () => document.documentElement.classList.contains('loading') && !gl.isContextLost(), frame = () => new Promise(requestAnimationFrame), there = () => !gl.isContextLost() && whole && room.classList.contains('painted') && !settling && canvas.width && +getComputedStyle(canvas).opacity === 1;
    for (let n = 0; gl && n < 3 && document.documentElement.classList.contains('loading'); n++) { // three pictures of the page in a row
      await frame(); if (!there()) { n = -1; continue; } if (n) continue; const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      while (go() && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED) await frame(); gl.deleteSync(done);
    }
  }
  const W_ = () => [look.W, look.H];
  const lidKey = card => card.id + wear + (card.querySelector('.holes')?.dataset.n || '');
  let taken = null; function inert(on) { if (on) hiding = false; room.classList.toggle('near', on); for (const c of room.children) if (c.tagName !== 'CANVAS') c.inert = on; }

  return {
    lookOut, lookBack, sharp, drawn, get fast() { return fast(); },
    init, redraw, draw, go, leave, lights, COMMON, lightWay, onTable, onBoard, get near() { return near?.name; }, get moving() { return moving !== null; },
    swung,
    follow(view, on) { // the game on the table's being seen from somewhere else. on: it's still moving
      if (near?.name !== 'out' || moving !== null) return; const still = !on && !sliding && JSON.stringify(view) === JSON.stringify(near.view); near.view = view; if (still) return; if (on && !sliding) pace = paceFor(); sliding = on; waiting = false; draw();
    },
    take(card, front) { const was = taken; taken = card; tidy(); if (card && front && gl && paint) keepLid(card, front); if (was && !card && leaning() === was && near && look?.wide && !calm.matches) return putDown(); redraw(); }, // while a game's being taken out of its box, the box isn't on the shelf
    holds({ on, name }) { if (!look?.cards || !spot) return false; const i = look.cards.findIndex(c => c.closest('.gameSlot').dataset.box === name); return on === 'shelf' || i >= 0 && (on === 'label' ? !spot.bare?.has(name) : !absent(i)); }, // whether what a dart's in is still there
    whereIn(box) { const to = inBox(box); if (!to) return null; const [X, Y, K] = spot.darts; return [(to.at[0] - X) / K, -(to.at[1] - Y) / K, to.at[2] / K]; }, // where a dart that's in something is on the board, as that may have moved since
    // What a dart aimed at this place on the board (see onBoard) comes to first, if it isn't the wall: { on: 'box', 'label' or 'shelf', name: which game's, p: where, at: how far across and down its front, from -1 to 1 }. There's no `at` if it's caught a box side on, or the top of a shelf.
    strike(aim) {
      if (!look?.wide || !gl || !spot) return null; const from = sight().c, d = onBoard(aim).map((v, k) => v - from[k]), [X, Y, K] = spot.darts; let best = null; const near_ = (t, more) => { if (t > 0 && (!best || t < best.t)) { const p = from.map((v, k) => v + d[k] * t); best = { t, p: [(p[0] - X) / K, -(p[1] - Y) / K, p[2] / K], ...more(p) }; } };
      const solid = ([x, y, hw, hh], out, more) => { let a = -Infinity, b = Infinity; [[x - hw, x + hw], [y - hh, y + hh], [0, out - 0.02]].forEach(([lo, hi], k) => { const p = (lo - from[k]) / d[k], q = (hi - from[k]) / d[k]; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }); if (a < b) near_(a, () => more); }; // the side of something, or its top
      spot.boxes.forEach(([x, y, hw, hh], i) => {
        if (absent(i)) return; const name = look.cards[i].closest('.gameSlot').dataset.box, [out, s, c] = look.out[i], t = ((out - from[2]) * c - (from[0] - x) * s) / (d[2] * c + d[0] * s), u = (from[0] + d[0] * t - x) / c / hw, v = (from[1] + d[1] * t - y) / hh; if (Math.max(Math.abs(u), Math.abs(v)) < 0.985) return near_(t, () => ({ on: 'box', name, at: [u, v] })); // they aren't quite straight on the shelf
        solid([x, y, hw, hh], out, { on: 'box', name });
      });
      const flat_ = ([x, y, hw, hh], z, more) => { const t = (z - from[2]) / d[2], at = [(from[0] + d[0] * t - x) / hw, (from[1] + d[1] * t - y) / hh]; if (Math.max(...at.map(Math.abs)) < 0.985) near_(t, () => ({ ...more, at })); };
      for (const [row, r] of spot.rows.entries()) { flat_(r, look.deep, { on: 'shelf', name: '', row }); solid(r, look.deep, { on: 'shelf', name: '' }); } for (const l of all('.ticket')) { const name = l.closest('.gameSlot').dataset.box; if (!spot.bare?.has(name)) flat_(flat(l), look.deep + 0.01, { on: 'label', name }); } return best;
    },
    startle([a, b], landed) { if (!look?.wide || !spot) return; const [x, y] = onBoard([a, b, 0]); Spider.startle([(look.web[0] - x) * 100, (y - look.web[1]) * 100], landed); }, // a dart's heading for there, or it's landed: see spider.js
    // Leaves a hole wherever each of these darts went in, as the Dartboard has them (see stuck() in darts.js). See holes.js for how they're kept.
    pierce(darts) {
      const [X, Y, K] = spot.first; Holes.add(darts.flatMap(({ p, box }) => { if (box) return box.on === 'shelf' ? [['s', ...box.at, box.row]] : [[box.on === 'box' ? 'b' : 'l', ...box.at, box.name]]; if (p[2]) return Holes.scuff([p]), []; const [x, y] = onBoard([p[0], p[1], 0]); return [['w', (x - X) / K, (Y - y) / K]]; })); redraw();
    },
    shelf(card) { // where the front of a game's box is, for table3d.js, and half its width. Nothing if we wouldn't see it come
      const i = look?.wide && gl && spot ? look.cards.indexOf(card) : -1; if (i < 0 || i >= BOXES) return null; const [x, y, hw] = spot.boxes[i], { K, cloth, z } = CARDTABLE, s = spot.s; return { p: [(x - look.corner + spot.back * s) / s * K, TABLE_Y + ((look.floor - y) / s - spot.high - cloth) * K, z + (look.out[i][0] - spot.z) / s * K], half: hw / s * K };
    },
    sill(what) { // where something on the windowsill is, for table3d.js: a place in it, which ways it goes, and how long its own units are there. Nothing if we wouldn't see it come
      if (!look?.wide || !gl || !spot || what === 'cube' && !ledge()) return null; const thing = thingOf(what), { K, cloth, z } = CARDTABLE, s = spot.s, at = (...p) => { const r = onSill(thing, ...p); return [(r[0] - look.corner + spot.back * s) / s * K, TABLE_Y + ((look.floor - r[1]) / s - spot.high - cloth) * K, z + (r[2] - spot.z) / s * K]; }, o = at(0, 0, 0), way = p => at(...p).map((v, i) => v - o[i]), ways = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(way), unit_ = Math.hypot(...ways[0]);
      return { at, ways: ways.map(w => w.map(v => v / Math.hypot(...w))), unit: unit_, thing };
    },
    screen(p) { const v = sight(), [x, y, d] = seen(...fromGame(p), v); return [x, y, v.f / d * spot.s / CARDTABLE.K].map(k => k * UNIT * zoom); }, // where a place in table3d.js is in the window, and how big one of its units is there
    frame(name, region, tilt, wide, moved) { // the game needs a different part of the window, or to be seen from somewhere else, which it moves to
      if (near?.name !== name || moving !== null) return; const to = [tilt, +wide || 0], from = glide ? glide.now() : [near.tilt, near.wide]; near.region = region; if (glide?.to.join() === to.join()) return;
      if (calm.matches || from.join() === to.join()) { glide = null; [near.tilt, near.wide] = to; return redraw(); }
      // The table is what you're looking at, so it's as sharp on the way as when it's still, unless that's too much for this computer.
      const mine = glide = { to, now: () => [near.tilt, near.wide] }; pace = Quality.full ? 1 : Math.max(paceFor(), Math.min(1, Math.sqrt(33 / whole_()))); let last = 0, slow = 0;
      let turn = 0; Table3D.animate(650, t => { if (glide !== mine || fast() && t < 1 && turn++ & 1) return; const at = performance.now(); if (last && at - last > 34 && !Quality.full && ++slow > 2) { pace = Math.max(least(), pace * 0.75); slow = 0; } last = at; const e = t * t * (3 - 2 * t); [near.tilt, near.wide] = to.map((v, i) => from[i] + (v - from[i]) * e); if (t >= 1) glide = null; waiting = false; draw(); moved?.(); });
    },
    // For the spider: how far along and down the main wall it can go, what's in its way there as we see it, and what it can walk over.
    wall() {
      const { c, web, floor, deep } = look, onto_ = pts => outlineOf(pts.map(([x, y, z]) => { const k = c[2] / Math.max(0.5, c[2] - z); return [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]; })), eight = (x, y, w, h, z) => onto_([x - w, x + w].flatMap(a => [y - h, y + h].flatMap(b => [0, z].map(d => [a, b, d])))), l = Math.max(0, aside / UNIT), r = Math.min(look.W, look.W - aside / UNIT);
      return { web, floor, board: spot.darts, left: c[0] + c[2] * Math.tan(look.yaw - Math.atan(look.W / 2 / look.f)), solid: [...spot.cells.map(([x, y, w, h]) => eight(x, y + 0.30, w, h + 0.48, deep)), ...spot.rows.map(([x, y, w, h]) => eight(x, y, w, h, deep)), ...spot.plaques.map(([x, y, w, h]) => eight(x, y, w + 0.14 * Spider.size, h + 0.14 * Spider.size, 0.07)), /* its feet keep off the buttons too */ ...Rearrange.solid(['darts', 'table', 'heater', 'crate', 'bin', 'lamp', 'stool', 'stool2', ...(standing() === 'halloween' ? ['tree'] : [])]).map(onto_)].filter(o => o.length > 2),
        high: [[spot.sign, 14]], sees: (x, y, r_) => { const p = seen(x, y, 0), k = r_ * look.f / p[2]; return p[0] > l + k && p[0] < r - k && p[1] > k && p[1] < look.H - k; } };
    },
    veil(at, r) { // the spider's there, from the corner its web's in, or it's gone home. If it's behind the tree, this is a picture of that, and where in it any other place on the wall is
      if (!at || !spot?.tree || near || standing() === 'halloween') { hiding = false; return null; } const [x, y] = [look.web[0] + at[0], look.web[1] + at[1]], m = spot.grown, { c } = look, [tx, tz] = spot.tree, k = c[2] / (c[2] - tz), by = [c[0] + (tx - c[0]) * k, 0.95 * m * k * Math.max(1, long('tree')[0]), c[1] + (look.floor - 1.75 * m - c[1]) * k], was = hiding; hiding = Math.abs(x - by[0]) <= by[1] + r && y >= by[2] - r; if (hiding && !was) redraw();
      return hiding && veil ? { pic: veil.pic, on: p => veil.on(seen(look.web[0] + p[0], look.web[1] + p[1], 0)) } : null;
    },
    // What's in front of the wall when we're at the table, or on the way to it or back: the table itself, the mug and whatever's on the floor. Each is the shape it covers on the wall, from where we are, in the spider's hundredths from the corner its web's in.
    // The game and the cradle aren't here, because their picture's in front of the whole room anyway.
    before() {
      if (!near || !spot || !look.wide) return []; const { c } = sight(), { hx, hz, half, corner, rim } = CARDTABLE, [a, b] = long('table'), X = hx * spot.broad * a + half, Z = hz * spot.broad * b + half, R = corner + half;
      const top = [...Array(24).keys()].flatMap(i => { const t = (Math.floor(i / 6) + i % 6 / 5) * Math.PI / 2, [n, m] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][Math.floor(i / 6)]; return [rim, -0.19].map(y => onTable([n * (X - R) + Math.cos(t) * R, y, m * (Z - R) + Math.sin(t) * R])); }), legs = Rearrange.solid(['table']).slice(1); // its corners are round
      return [top, ...legs, ...Rearrange.solid(['mug', 'heater', 'crate', 'bin', 'stool', 'stool2'])].map(o => outlineOf(o.map(([x, y, z]) => { const k = c[2] / (c[2] - Math.min(z, c[2] - 0.4)); return [(look.web[0] - c[0] - (x - c[0]) * k) * 100, (c[1] + (y - c[1]) * k - look.web[1]) * 100]; }))).filter(o => o.length > 2);
    },
    get cloth() { const { hx, hz, half, K } = CARDTABLE, k = spot?.broad ?? BROAD, [a, b] = spot ? long('table') : ONE; return { x: (hx * k * a - half) * K, z: (hz * k * b - half) * K, grown: [k * a / BROAD, k * b / BROAD] }; }, // half of the cloth inside the table's edging, each way, in table3d.js's units, and how much bigger the table is than usual
    clothAt(x, z) { // what's at a place on the table, which is as table3d.js has it: nothing, or the 'edge' of the cloth, or a 'thing' that's standing there
      const { hx, hz, half, K, z: mid } = CARDTABLE, broad = spot?.broad ?? BROAD, u = x / K, v = (z - mid) / K, [mx, mz] = left_.mug, [cx, cz, turn] = left_.cradle, c = Math.cos(turn), s = Math.sin(turn), a = u - cx, b = v - cz;
      return Math.abs(u) > hx * broad * (spot ? long('table')[0] : 1) - half || Math.abs(v) > hz * broad * (spot ? long('table')[1] : 1) - half ? 'edge' : Math.hypot(u - mx, v - mz) < 0.20 * left_.big.mug * (spot ? Math.max(...long('mug')) : 1) || Math.abs(a * c - b * s) < 0.28 && Math.abs(a * s + b * c) < 0.19 ? 'thing' : '';
    },
    offTable(e, around) { // whether the mouse is away from the game: on the room, or on the table where there's nothing but cloth. `around` is for a game that says for itself what's on it, or it's true if the whole table is
      if (!['out', 'klondike'].includes(near?.name) || moving !== null || glide || !spot) return false; const cam = sight(), at = room.parentElement.getBoundingClientRect(), a = ((e.clientX - at.left) / zoom / UNIT - cam.m[0]) / cam.f, b = ((e.clientY - at.top) / zoom / UNIT - cam.m[1]) / cam.f;
      const { s } = spot, { hx, hz, half, rim } = CARDTABLE, way = [0, 1, 2].map(i => cam.ahead[i] + cam.right[i] * a + cam.down[i] * b), from = [(cam.c[0] - look.corner) / s + spot.back, (look.floor - cam.c[1]) / s - spot.high, (cam.c[2] - spot.z) / s], to = [way[0], -way[1], way[2]], X = hx * spot.broad * long('table')[0] + half, Z = hz * spot.broad * long('table')[1] + half, [mx, mz] = left_.mug, [cx, cz, turn] = left_.cradle, c = Math.cos(turn), n = Math.sin(turn);
      const boxes = [[mx - 0.24, 0, mz - 0.24, mx + 0.24, 0.36, mz + 0.24]]; // the mug
      const turned = ([x, y, z]) => [x * c - z * n, y, x * n + z * c], cradle = [turned([from[0] - cx, from[1], from[2] - cz]), turned(to)], steel = [[-0.25, 0, -0.165, 0.25, 0.04, 0.165], [-0.22, 0, -0.14, 0.22, 0.48, 0.14]]; // its base and its frame, the way round it's standing. Its balls have places of their own to click
      if (around === true) boxes.push([-X, -0.16, -Z, X, rim, Z]); else if (near.name === 'klondike') { const { half } = Cards.laid(shown.game); boxes.push([-half, 0, -0.70, half, 0.1, 0.80]); } else if (around ? around(e) : Table3D.onGame(e.clientX, e.clientY)) return false;
      const meets = (q, eye, line) => { let lo = 0, hi = Infinity; for (let i = 0; i < 3; i++) { const [p, r] = [q[i], q[i + 3]].map(v => (v - eye[i]) / (line[i] || 1e-9)); lo = Math.max(lo, Math.min(p, r)); hi = Math.min(hi, Math.max(p, r)); } return lo <= hi; };
      return !boxes.some(q => meets(q, from, to)) && !steel.some(q => meets(q, ...cradle));
    },
    sight() { if (stale || !spot || !look) survey(); return sight(); },
    peep(on) { // straight to the window or back, without the walk, to see how it'll look
      if (moving !== null || near && !near.still || !look?.wide || !gl) return; if (on === !!near) return on && redraw(); near = on ? { name: 'window', lean: [1, 0], still: true } : null; inert(on); if (on) still(); redraw();
    },
    // For anything that changes where things are, or how big. It's called before we work out where everything goes, with what's been left lying about, and again afterwards with the rest too. Call again() when it would say something different.
    // Puts the boxes on the shelves in this order, by name, or if it's null in the one they'd have been in anyway.
    lineUp(names) {
      const now_ = [...room.querySelectorAll('.gameSlot')], at = s => { const i = names ? names.indexOf(s.dataset.box) : -1; return i < 0 ? 99 : i; }, next = [...usual].sort((a, b) => at(a) - at(b)); if (next.every((s, i) => s === now_[i])) return;
      const had = document.activeElement; room.querySelector('.later').before(...next); if (had !== document.activeElement && next.some(s => s.contains(had))) had.focus({ preventScroll: true }); stale = true; redraw();
    }, get order() { return [...room.querySelectorAll('.gameSlot')].map(s => s.dataset.box); },
    rearrange(fn) { changer = fn; this.again(); }, again() { stale = true; outKey = ''; redraw(); }, get inside() { return { spot, look, seen, onTable, onSill, crateAt, onCrate, leaning, seat, outlineOf, POST: Number(POST), UNIT }; },
    still, dress(as) { if (as === dressed) return; dressed = as; stale = true; redraw(); }, get standing() { return standing(); }, long: id => spot ? long(id) : ONE, relid() { lid_.of = ''; if (!near) redraw(); }, // the picture on the front of the box that's leaning on the wall has changed
    show(to) { Object.assign(shown, to); tidy(); if (near || room?.offsetWidth) redraw(); },
    get worn() { return wear; }, get shown() { return shown; }, get left() { return left_; }, get zoom() { return zoom; }, get corner() { return look.corner; }, get tableBack() { return spot.back; }, get evening() { return evening; }, get dealt() { return dealt_ ??= Furnishings.dealt(); },
    setEvening(v) { night = v; Weather.setEvening(v); relight(); }, flick,
    setWear(on) { wear = on; room?.classList.toggle('worn', on); redraw(); },
  };
})();
