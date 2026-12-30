// The solid things in the shed, for shed.js: a dartboard, the window, a card table and stool, and what's
// lying on the shelf. The view from the window is painted in village.js. Each group has map(), which says how far any point is
// from the nearest thing and what that is made of, and paint(), which colours it. Lengths are in units, with
// y upwards and z out from the wall. map() also leaves `loc`, the place within the thing itself.
const Furnishings = (() => {
  // Nobody puts things back in quite the same place, so each time the game starts everything's been left a little differently.
  const any = (a, b) => a + Math.random() * (b - a), one = list => list[Math.floor(Math.random() * list.length)], near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const pushed = side => [any(-0.40, 0.40), side * any(0.82, 1.28), any(0, 1.57)]; // a stool: near the table, but never lined up with it
  const left = (() => {
    const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], at = (n, r) => { const a = order.indexOf(n) * Math.PI / 10; return [Math.sin(a) * r, Math.cos(a) * r]; };
    const aim = one([at(20, 0.43), at(20, 0.43), at(20, 0.43), at(19, 0.43), at(18, 0.43), at(16, 0.70), at(20, 0.70), [0, 0]]), darts = []; // three darts thrown at one thing, more or less
    while (darts.length < 3) { const w = any(0.05, 0.34), a = any(0, 6.28), p = [aim[0] + Math.cos(a) * w, aim[1] + Math.sin(a) * w]; if (Math.hypot(...p) < 0.80 && darts.every(d => near(d, p) > 0.10)) darts.push(p); }
    const tilt = darts.map(() => { const v = [any(-0.30, 0.30), any(0.06, 0.26), 0.9], l = Math.hypot(...v); return v.map(k => k / l); });
    // The mug and the Newton's cradle are always at the far end of the table, the cradle near the left corner and the mug near the right one, and they stay there whatever's played. No game reaches that far. Each is [across, towards the player, how far it's turned], and the mug's handle never points at the game.
    const cradle = [any(-0.845, -0.79), any(-0.795, -0.785), any(-0.07, 0.07)], coaster = [any(-0.018, 0.018), any(-0.018, 0.018), any(-0.35, 0.35)], mug = [any(0.80, 0.92) - coaster[0], any(-0.788, -0.760) - coaster[1], any(-0.65, 0.90)];
    // A pack of cards leaning against the window, on its sill: where the bottom of its back is, half its size, which is right for the cards that come out of it, and which way across, up and out it faces.
    const lean = any(0.33, 0.39), yaw = any(-0.10, 0.10), c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(lean), b = Math.sin(lean), sill = { at: [one([any(-0.73, -0.67), any(0.58, 0.62)]), -0.464, -0.066], hw: 0.053, hh: 0.074, hd: 0.015, across: [c, 0, -s], up: [-b * s, a, -b * c], out: [a * s, b, a * c] };
    // Places on the table are [across, towards the player], and the last of each three is how far it's turned.
    // Beside it a pad of paper leans there too, in the same way, with a little heap of four pencils in front, three side by side and one across the top of them.
    const lean2 = any(0.29, 0.33), yaw2 = any(-0.12, 0.12), c2 = Math.cos(yaw2), s2 = Math.sin(yaw2), a2 = Math.cos(lean2), b2 = Math.sin(lean2), pad = { at: [sill.at[0] - Math.sign(sill.at[0]) * any(0.20, 0.23), -0.464, -0.058], hw: 0.125, hh: 0.156, hd: 0.009, across: [c2, 0, -s2], up: [-b2 * s2, a2, -b2 * c2], out: [a2 * s2, b2, a2 * c2], heap: [any(-0.03, 0.03), any(0.055, 0.070), any(-0.16, 0.16)] }; { const [x, z, t] = pad.heap; pad.pencils = [[any(-0.012, 0.012), 0.0224, any(-0.004, 0.004), one([-1, 1]) * any(0.26, 0.46)], ...[-1, 0, 1].map(i => [any(-0.014, 0.014), 0.0115, i * 0.0172, any(-0.028, 0.028)])].map(([a, y, b, r]) => [x + a * Math.cos(t) + b * Math.sin(t), y, z - a * Math.sin(t) + b * Math.cos(t), t + r]); } // the one on top comes first, and is player one's. They're the size they are on the table: see LONG in dots.js
    // And a little puzzle in the middle: three posts on a base, with discs to move between them.
    const yaw3 = any(-0.10, 0.10), c3 = Math.cos(yaw3), s3 = Math.sin(yaw3), tower = { at: [any(-0.012, 0.012) + (sill.at[0] > 0 ? -0.062 : 0.010), -0.464, any(-0.075, -0.060)], hw: 0.200, hh: 0.0605, hd: 0.069, across: [c3, 0, -s3], up: [0, 1, 0], out: [s3, 0, c3] };
    return { sill, pad, tower, darts, tilt, cradle, mug, coaster, big: { village: 0.925, near: 0.8881, mug: 1, stool: 1, stool2: 1, cube: 1, web: 1, spider: 1, tall: { stool: 1.1412, stool2: 1.1376 } }, pack: [...Cards.stock, 0], stool: pushed(1), stool2: pushed(-1), bin: [any(0, 1), any(0.03, 0.14), any(0, 6.28), one([-1, 1]) * any(0.95, 1.25), any(0.35, 0.8)], cube: [any(-0.95, -0.82), any(0.32, 0.46), any(0, 1.57)], ledge: -Math.sign(sill.at[0]) * any(0.56, 0.60), crate: [any(0, 1), any(-0.09, 0.09), any(0.20, 0.27)], pile: Array.from({ length: 6 }, () => any(-1, 1)), heater: [any(-0.04, 0.04), any(-0.10, 0.24), any(0, 1)] };
  })();
  const SHAPES = `
in vec2 vP;
uniform vec3 uAt;             // where its middle is on the wall, and its size
uniform float uFrom;          // how far out it reaches
uniform bool uSideOn;         // on the side wall
uniform float uCut; // for drawing only what's nearer than this, over the top of something that's under it
uniform float uStand;         // how far out the shelf or floor it stands on goes, or 0 if it's hanging up
uniform sampler2D uArt;
uniform vec4 uView;           // how the view outside fits the picture
uniform vec4 uLawn;           // the ground just outside: how far below the middle of the window it is, and what colour
vec3 gaze = vec3(0.0);        // from where we are to what we're looking at
vec2 scr, hole = vec2(0.0);   // where we are in the picture; the opening the window's in
vec3 loc, base, glow = vec3(0.0); float metal = 0.0, shine = 0.2, tight = 30.0;
vec2 both(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float bend(vec3 p, vec3 a, vec3 b, vec3 c) { // how far off a curve is that starts off from a towards b, and gets to c
  vec3 u = b - a, v = a - 2.0 * b + c, w = u * 2.0, d = a - p; float k = 1.0 / max(dot(v, v), 1e-6), x = k * dot(u, v), y = k * (2.0 * dot(u, u) + dot(d, v)) / 3.0, z = k * dot(d, u), g = y - x * x, q = x * (2.0 * x * x - 3.0 * y) + z, h = q * q + 4.0 * g * g * g;
  if (h >= 0.0) { h = sqrt(h); vec2 s = (vec2(h, -h) - q) / 2.0, o = sign(s) * pow(abs(s), vec2(1.0 / 3.0)); float t = clamp(o.x + o.y - x, 0.0, 1.0); return length(d + (w + v * t) * t); }
  float l = sqrt(-g), m = acos(clamp(q / (g * l * 2.0), -1.0, 1.0)) / 3.0, i = cos(m), j = sin(m) * 1.732050808; vec2 t = clamp(vec2(i + i, -j - i) * l - x, 0.0, 1.0); vec3 e = d + (w + v * t.x) * t.x, f = d + (w + v * t.y) * t.y; return sqrt(min(dot(e, e), dot(f, f)));
}
float seg(vec3 p, vec3 a, vec3 b, float r, float s) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(r, s, h); }
float block(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float plate(float d, float z, float half_, float r) { vec2 q = vec2(d + r, abs(z) - half_ + r); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; } // an outline given some thickness
vec3 art(vec2 uv, float across) { return pow(textureLod(uArt, uv, max(0.0, log2(across / (uAt.z * uPx * 100.0 * uLens / uCam.z)))).rgb, vec3(2.2)); } // across: picture pixels to a unit
void iron(float rust) { base = mix(vec3(0.105, 0.102, 0.10), vec3(0.11, 0.048, 0.020), rust); metal = 0.7 - 0.5 * rust; }
`;

  // For the things you can choose a material for. The numbers are from MADE, below.
  const STUFF = `
uniform vec3 uPale, uDark; uniform float uKind; // 0 wood, 1 steel
vec3 stuffOf(vec2 at, float s, vec3 pale, vec3 dark, float kind) {
  if (kind < 0.5) return timber(at, s, pale, dark).rgb;
  metal = 0.85; return mix(pale, dark, clamp(0.7 * noise(vec2(at.x * 3.0, at.y * 130.0)), 0.0, 1.0)) * (0.90 + 0.2 * fbm(at * 1.6 + s));
}
vec3 stuff(vec2 at, float s) { return stuffOf(at, s, uPale, uDark, uKind); }
`;
  const MADE = { // the pale and dark of each material in looks.js, and which kind it is
    oak: [[0.43, 0.262, 0.125], [0.225, 0.122, 0.052], 0], walnut: [[0.205, 0.122, 0.072], [0.088, 0.047, 0.027], 0], mahogany: [[0.30, 0.150, 0.064], [0.130, 0.056, 0.022], 0], pine: [[0.56, 0.365, 0.175], [0.345, 0.205, 0.088], 0], maple: [[0.60, 0.455, 0.275], [0.42, 0.29, 0.155], 0], ebony: [[0.055, 0.043, 0.037], [0.016, 0.012, 0.011], 0],
    steel: [[0.50, 0.51, 0.53], [0.36, 0.37, 0.39], 1], tungsten: [[0.27, 0.255, 0.235], [0.19, 0.18, 0.165], 1], copper: [[0.62, 0.29, 0.165], [0.44, 0.20, 0.11], 1], blacktitanium: [[0.055, 0.056, 0.065], [0.035, 0.036, 0.042], 1], goldtitanium: [[0.76, 0.51, 0.155], [0.55, 0.36, 0.10], 1], bluetitanium: [[0.075, 0.175, 0.57], [0.05, 0.12, 0.40], 1],
  };

  // The woods as they are in table3d.js, for things on the windowsill that are there as well.
  const TURNED = { oak: [[0.36, 0.165, 0.066], [0.105, 0.040, 0.016]], walnut: [[0.125, 0.056, 0.027], [0.026, 0.011, 0.006]], pine: [[0.66, 0.40, 0.17], [0.40, 0.195, 0.068]], mahogany: [[0.21, 0.075, 0.028], [0.050, 0.016, 0.007]], maple: [[0.68, 0.49, 0.275], [0.46, 0.295, 0.140]], ebony: [[0.036, 0.029, 0.026], [0.006, 0.005, 0.005]] };

  const LOOK = `
vec3 corner(int i) { return 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0); }
vec3 toward(vec3 p) {         // the way to the light from a place in the thing's own space
  vec3 w = vec3(uAt.x + p.x * uAt.z, uAt.y - p.y * uAt.z, p.z * uAt.z); if (uSideOn) w = vec3(uCorner - w.z, w.y, w.x); vec3 l = lampWay(w), day = SUN;
  if (uSideOn) { l = vec3(l.z, l.y, -l.x); day = normalize(uStand > 1.0 ? vec3(SUN.z, SUN.y, -SUN.x) : vec3(0.35, -0.50, 0.80)); } // what's on the side wall has its back to the window, and by day it's the room that lights it
  return normalize(mix(day, l, uEve) * vec3(1.0, -1.0, 1.0));
}
vec4 look(vec2 P) {           // colour, already multiplied by how solid it is here
  vec3 rd = ray(P), ro = uCam, light = toward(vec3(0.0)); float strength = 1.0; scr = P;
  if (uSideOn) { rd = vec3(rd.z, rd.y, -rd.x); ro = vec3(ro.z, ro.y, uCorner - ro.x); strength = mix(0.62, 0.92, uEve); }
  if (uSideOn && uStand > 1.0) strength = mix(0.92, 0.66, uEve); // out in the room, where the sun reaches. The lamp's nearly overhead
  rd.y = -rd.y; ro = vec3(ro.x - uAt.x, uAt.y - ro.y, ro.z) / uAt.z; vec3 at = ro + rd * (rd.z < 0.0 ? max((ro.z - uFrom) / -rd.z, 0.0) : 0.0);
  vec3 p = at, n = vec3(0.0, 0.0, 1.0), from = at, w = vec3(0.37); float m = 0.0, sh = 1.0, ao = 0.0, t = 0.02; int stage = 0, k = 0;
  // (w doesn't start at nought, because Windows' shader compiler then takes it for whole numbers all the way through.)
  // One loop does it all: in from the room until something's there, round it to find which way it faces,
  // back towards the light to see what's in the way, and out a little to see how hemmed in it is.
  for (int i = 0; i < 200; i++) {
    vec2 d = map(at); bool next = false;
    if (stage == 0) {
      if (d.x < 0.0012) { m = d.y; w = loc; p = at; n = vec3(0.0); stage = 1; at = p + corner(0) * 0.003; }
      else {
        at += rd * max(d.x, 0.0012); if (at.z > uFrom && rd.z > 0.0 || uSideOn && at.x * uAt.z + uAt.x < 0.0) return vec4(0.0);
        if (uStand > 0.0 && at.y < 0.0) { at -= rd * (at.y / rd.y); if (at.z > uStand || hole.x > 50.0 && at.z < -0.10) return vec4(0.0); p = at; n = vec3(0.0, 1.0, 0.0); next = true; }
        else if (at.z < 0.0 && max(abs(at.x) - hole.x, abs(at.y) - hole.y) > 0.0) { at -= rd * (at.z / rd.z); p = at; next = true; }
      }
    } else if (stage == 1) {
      n += corner(k) * d.x; k++; at = p + corner(k) * 0.003; if (k == 4) { n = normalize(n); next = true; }
    } else if (stage == 2) {
      sh = min(sh, 0.5 + 0.5 * d.x / (0.055 * t + 0.004)); t += clamp(d.x * 0.5, 0.005, 0.05); at = from + light * t;
      if (sh < 0.0 || t > 0.75) { stage = 3; k = 1; at = p + n * 0.035; }
    } else {
      float h = 0.035 * float(k); ao += max(h - d.x, 0.0) / h * 0.25; k++; at = p + n * 0.035 * float(k); if (k == 5) break;
    }
    if (next) { stage = 2; light = toward(p); from = p + n * 0.012; at = from + light * t; }
  }
  sh = clamp(sh, 0.0, 1.0); sh = eased(sh * sh * (3.0 - 2.0 * sh));
  vec3 where_ = vec3(uAt.x + p.x * uAt.z, uAt.y - p.y * uAt.z, p.z * uAt.z); if (uSideOn) where_ = vec3(uCorner - where_.z, where_.y, where_.x);
  float l = lit(where_), key = l / (l + 0.28) * strength;              // how much of the light here comes from the one lamp or window
  if (uCut > 0.0 && (m < 0.5 || length(p - ro) * uAt.z > uCut)) return vec4(0.0);
  if (m < 0.5) return vec4(0.0, 0.0, 0.0, 1.0 - (1.0 - 0.62 * key * (1.0 - sh)) * (1.0 - 0.34 * ao));
  base = vec3(0.10, 0.095, 0.09); glow = vec3(0.0); metal = 0.0; gaze = p - ro; paint(m, w, n);
  float ndl = max(dot(n, light), 0.0); vec3 E = -rd, H = normalize(light + E), R = reflect(rd, n);
  vec3 c = base * (1.0 - metal) * (keyLight() * ndl * sh * l * 0.78 * strength + ambient() * (1.0 - 0.75 * ao) * (0.55 + 0.45 * l));
  vec3 around = mix(vec3(0.20, 0.16, 0.12), mix(vec3(1.15, 1.18, 1.25), vec3(1.30, 0.86, 0.46), uEve), smoothstep(-0.25, 0.95, dot(R, normalize(vec3(-0.45, 0.65, 0.75))))) * uMoonlit;
  c += base * metal * around * l * (1.0 - 0.6 * ao) * (0.55 + 0.45 * sh) * 1.15;
  c += keyLight() * l * sh * strength * pow(max(dot(n, H), 0.0), tight) * (0.10 * shine + 0.28 * metal * dot(base, vec3(0.5)));
  vec2 v = (P / uSize - 0.5) * 2.0; c *= 1.0 - 0.30 * smoothstep(0.45, 1.35, length(v * vec2(0.85, 0.9)));
  return vec4(finish(c + glow), 1.0);
}
void main() {
  float e = 0.0025 / uPx; vec4 s = vec4(0.0);
  for (int i = 0; i < 4; i++) s += look(vP + e * vec2(i < 2 ? -1.0 : 1.0, (i & 1) == 0 ? -1.0 : 1.0) * vec2(1.0, 0.8 + 0.2 * float(i))); // four looks at each spot, for smooth edges
  o = s * 0.25;
}`;

  // The dartboard, with a blackboard on its left to keep score on. Made of: 1 board, 2 dart, 3 flight, 4 the blackboard's frame, 5 its slate.
  const SLATE = { x: '-1.86', hx: '0.68', hy: '0.92', z: '0.045' }; // where the blackboard is, and half its size, in the dartboard's own units
  const DARTS = `
uniform vec3 uDart[3], uTilt[3], uFlight[3]; // where each one went in, and which way it droops
uniform vec3 uFlagOf; uniform sampler2D uFlags; // which flag is on each one's flight, or -1
uniform vec4 uBarrel; uniform float uSwing; uniform sampler2D uChalk; uniform float uChalky; // what's written on the blackboard, if anything is
vec2 map(vec3 p) {
  vec3 b = p - vec3(0.0, 0.95, 0.10); b.xy = turn(uSwing) * b.xy; b.y += 0.95; loc = b; vec2 r = vec2(plate(length(b.xy) - 0.95, b.z, 0.10, 0.03), 1.0);
  for (int i = 0; i < 3; i++) {
    vec3 u = uTilt[i], v = b - uDart[i]; float t = dot(v, u); vec3 s = normalize(cross(u, vec3(0.2, 1.0, 0.0))), w = cross(s, u); vec2 q = vec2(dot(v, s), dot(v, w)); float l = length(q);
    float d = max(l - (t < 0.10 ? 0.006 : t < 0.32 ? 0.026 - 0.003 * step(0.5, fract(t * 34.0)) : 0.011), max(-t, t - 0.52)) * 0.7;
    if (d < r.x) { r = vec2(d, 2.0); loc = v; }
    float f = max(min(abs(q.x), abs(q.y)) - 0.0035, max(max(abs(q.x), abs(q.y)) - 0.092 * smoothstep(0.40, 0.50, t), max(0.42 - t, t - 0.68))) * 0.7;
    if (f < r.x) { r = vec2(f, 3.0 + 0.1 * float(i)); loc = v; }
  }
  vec2 q = abs(p.xy - vec2(${SLATE.x}, 0.0)); float in_ = max(q.x - ${SLATE.hx}, q.y - ${SLATE.hy}), s = max(p.z - ${SLATE.z}, in_), k = max(plate(in_ - 0.065, p.z - 0.04, 0.04, 0.012), -in_);
  if (min(s, k) < r.x) { r = s < k ? vec2(s, 5.0) : vec2(k, 4.0); loc = vec3(p.xy - vec2(${SLATE.x}, 0.0), p.z); }
  return r;
}
void paint(float m, vec3 w, vec3 n) {
  if (m < 1.5) {
    if (n.z > 0.5) { base = art(vec2(0.5 + w.x / 1.9, 0.5 - w.y / 1.9), float(textureSize(uArt, 0).x) / 1.9) * (0.72 + 0.5 * noise(w.xy * 95.0)); base = mix(base, base * 0.70 + 0.02, 0.8 * uWear * smoothstep(0.52, 0.70, noise(w.xy * 60.0))); }
    else base = mix(vec3(0.012, 0.012, 0.013), vec3(0.16, 0.125, 0.085), uWear * smoothstep(0.50, 0.75, rough(w.xy * 13.0 + w.z * 9.0))); // the rim, scuffed through to the fibre
    shine = 0.06;
  } else if (m < 2.5) { float l = length(w); bool mid = l > 0.10 && l < 0.32; base = mid ? uBarrel.rgb : l < 0.10 ? vec3(0.30) : vec3(0.05); metal = mid ? uBarrel.a : l < 0.10 ? 1.0 : 0.2; shine = 0.8; }
  else if (m < 3.5) { int i = int((m - 2.95) * 10.0); base = uFlight[i]; if (uFlagOf[i] > -0.5) { float t = dot(w, uTilt[i]); vec2 at = clamp(vec2((t - 0.455) / 0.225, 1.0 - length(w - t * uTilt[i]) / 0.092), 0.02, 0.98); base = pow(textureLod(uFlags, vec2((uFlagOf[i] + at.x) / (float(textureSize(uFlags, 0).x) / 256.0), at.y), 2.0).rgb, vec3(2.2)); } shine = 0.7; }
  else if (m < 4.5) {
    bool up = abs(w.x) - ${SLATE.hx} > abs(w.y) - ${SLATE.hy}; vec2 at = up ? w.yx : w.xy; base = stuff(at * vec2(1.6, 2.4) + w.z, 21.0 + (up ? 3.0 + sign(w.x) : sign(w.y))); shine = 0.4;
    base *= 1.0 - 0.6 * smoothstep(0.004, 0.0, abs(abs(w.x) - ${SLATE.hx} - abs(w.y) + ${SLATE.hy})); if (uKind < 0.5) base *= 1.0 - 0.35 * uWear * smoothstep(0.5, 0.75, rough(at * vec2(4.0, 17.0)));
  } else { // slate that's been wiped more often than it's been washed
    float a = roughs(w.xy * vec2(2.2, 1.1) + 3.0), b = roughs(w.xy * vec2(4.0, 14.0) + 11.0); base = vec3(0.017, 0.020, 0.021) * (0.8 + 0.4 * noise(w.xy * 60.0)) + vec3(0.050, 0.052, 0.050) * (0.10 + uWear * (0.9 * smoothstep(0.35, 0.75, a) + 0.35 * smoothstep(0.45, 0.70, b))); shine = 0.15;
    if (uChalky > 0.5 && n.z > 0.5) { vec4 c = textureLod(uChalk, vec2(0.5 + w.x / (2.0 * ${SLATE.hx}), 0.5 - w.y / (2.0 * ${SLATE.hy})), max(0.0, log2(float(textureSize(uChalk, 0).x) / (2.0 * ${SLATE.hx}) / (uAt.z * uPx * 100.0 * uLens / uCam.z)))); base = mix(base, pow(c.rgb / max(c.a, 0.01), vec3(2.2)), c.a); }
  }
}`;

  // The window: an opening in the side wall, lined and framed in the shed's own timber. One unit is the width of a game
  // box. Made of: 1 the boards round it, 1.4 the part that opens, 1.6 the lining, 2 glass, 3 sill, 4 iron, 5 a pack of cards leaning on it, 6 a pad of paper beside that, 7 to 7.3 its pencils, 8 the posts and base of the puzzle, 9 and 10 its discs.
  const WINDOW = `
uniform vec3 uDeck, uDeckSize, uBack; uniform vec3 uPad, uPadSize, uPaint[4], uLead[4]; uniform vec4 uPencil[4]; /* across from the pad, up from the sill, towards us, and how far it's turned */ uniform vec2 uDisc[8]; uniform vec3 uTower, uTurned[3], uGrain[3]; uniform mat3 uTowerWay; uniform mat3 uDeckWay, uPadWay; uniform sampler2D uLid; // where the foot of the pack is, half its size, and which way it faces
uniform vec2 uGap; // half the size of the hole in the wall. When that's changed, the timber round it stays as thick as ever
#define GAP uGap
uniform float uDrift; // 1 when there's snow lying along the bottom of the glass outside, which is in the months when it's thick
float lying(float x) { return 0.052 + 0.011 * sin(x * 5.3 + 1.0) + 0.006 * sin(x * 12.7 + 2.0) + 0.003 * sin(x * 29.0); } // how deep it is along there. shed.js has the same sum, as what's falling goes behind it
vec2 map(vec3 p) {
  hole = GAP; loc = p; vec2 q = abs(p.xy) - GAP; float in_ = max(q.x, q.y);
  vec2 r = vec2(min(block(vec3(q.x - 0.070, p.y, p.z - 0.026), vec3(0.072, GAP.y, 0.028), 0.008), block(vec3(p.x, p.y - GAP.y - 0.078, p.z - 0.032), vec3(GAP.x + 0.165, 0.078, 0.034), 0.008)), 1.0); // one each side, and one across the top
  r = both(r, vec2(max(max(-in_, in_ - 0.05), abs(p.z + 0.11) - 0.11), 1.6));
  r = both(r, vec2(plate(abs(rbox(p.xy, GAP - 0.034, 0.004)) - 0.034, p.z + 0.145, 0.024, 0.007), 1.4));
  r = both(r, vec2(block(p - vec3(0.0, 0.0, -0.155), vec3(GAP, 0.006), 0.002), 2.0));
  r = both(r, vec2(block(p - vec3(0.0, -GAP.y - 0.020, 0.005), vec3(GAP.x + 0.145, 0.026, 0.140), 0.010), 3.0));
  r = both(r, vec2(block(p - vec3(0.0, -GAP.y - 0.090, 0.018), vec3(GAP.x + 0.080, 0.050, 0.018), 0.006), 1.2));
  vec3 k = (p - uDeck) * uDeckWay - vec3(0.0, uDeckSize.yz); float deck = block(k, uDeckSize, 0.003); if (deck < r.x) { r = vec2(deck, 5.0); loc = k; }
  k = (p - uPad) * uPadWay - vec3(0.0, uPadSize.yz); deck = block(k, uPadSize, 0.002); if (deck < r.x) { r = vec2(deck, 6.0); loc = k; }
  if (block(p - vec3(uPad.x, 0.018 - GAP.y, 0.0625), vec3(0.140, 0.016, 0.062), 0.0) < r.x) for (int i = 0; i < 4; i++) { k = (p - vec3(uPad.x + uPencil[i].x, uPencil[i].y - GAP.y, uPencil[i].z)) / 0.61; k.xz = turn(uPencil[i].w) * k.xz; float tip = clamp((-0.0963 - k.x) / 0.0387, 0.0, 1.0); deck = max((k.x < 0.0954 ? max(abs(k.y), max(abs(k.y * 0.5 + k.z * 0.866), abs(k.y * 0.5 - k.z * 0.866))) : length(k.yz)) - mix(k.x > 0.0954 && k.x < 0.1148 ? 0.0094 : 0.0089, 0.0006, tip), abs(k.x) - 0.135) * 0.49; if (deck < r.x) { r = vec2(deck, 7.0 + float(i) * 0.1); loc = k; } }
  k = (p - uTower) * uTowerWay - vec3(0.0, 0.0605, 0.069); if (block(k, vec3(0.202, 0.062, 0.071), 0.0) < r.x) { // sized as it is on the table: see hanoiset.js
    k = (k + vec3(0.0, 0.0605, 0.0)) / 0.0298; vec3 o = vec3(abs(k.x) > 2.175 ? k.x - sign(k.x) * 4.35 : k.x, k.yz);
    deck = min(block(k - vec3(0.0, 0.21, 0.0), vec3(6.72, 0.21, 2.32), 0.10), max(length(o.xz) - 0.15, abs(o.y - 2.1) - 1.9)) * 0.0298; if (deck < r.x) { r = vec2(deck, 8.0); loc = k; }
    for (int i = 0; i < 8; i++) { if (uDisc[i].y < 0.0) continue; float n = float(i); o = vec3(k.x - uDisc[i].x, k.y - 0.42 - 0.36 * uDisc[i].y, k.z); deck = plate(length(o.xz) - (1.956 - 0.168 * n), o.y - 0.18, 0.176, 0.08) * 0.0298; if (deck < r.x) { r = vec2(deck, 9.0 + mod(n, 2.0)); loc = vec3(o.x, o.y + n * 3.36, o.z); } } // uDisc: which post each one's on, from the biggest to the smallest, and how many are under it. It's less than 0 if that one's been left out
  }
  return both(r, vec2(min(seg(p, vec3(-0.16, 0.045 - GAP.y, -0.105), vec3(0.16, 0.045 - GAP.y, -0.105), 0.008, 0.008), length(p - vec3(0.16, 0.045 - GAP.y, -0.105)) - 0.015), 4.0)); // the stay
}
uniform float uPlain; // zoomed out, so there's plain sky above what's painted
uniform float uGoes; // whether the grass goes with the village, as it does except when we're right up at the window
uniform vec4 uTilt; // how the village leans with the window, backwards, as one side of it and then the other
uniform vec3 uMoon; uniform vec2 uPhase; // where the moon is in the sky, and how big, in the village's own units; then which side of it's lit, and how far across the edge of its shadow comes
uniform vec3 uDial; uniform vec2 uHands; // the church clock, in the village's own units: its middle and its size, and which way its hands point
float arm(vec2 p, float a, float l, float w, float px) { vec2 d = vec2(sin(a), -cos(a)); return clamp((w - length(p - d * clamp(dot(p, d), -1.4, l))) / px + 0.5, 0.0, 1.0) * min(1.0, 2.4 * w / px); }
vec3 undo(vec3 y) { y = min(y, 0.97); vec3 a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y; return (-b + sqrt(b * b + 0.56 * a * y)) / (2.0 * a); } // finish() backwards, so the view keeps its own colours
void paint(float m, vec3 w, vec3 n) {
  if (m > 1.8 && m < 2.2) {
    vec2 d = GAP - 0.068 - abs(w.xy); if (min(d.x, d.y) < -0.03) { base = vec3(0.030, 0.019, 0.011); shine = 0.0; return; } // past the frame there's only the dark behind it
    vec2 uv = mat2(uTilt.xy, uTilt.zw) * (scr - uView.xy) * uView.zw; vec2 uv0 = uv; float under = uv.y; vec2 dial = (uv * vec2(1200.0, 760.0) - uDial.xy) / uDial.z; float moon = smoothstep(1.01, 0.95, length(uv * vec2(1200.0, 760.0) - uMoon.xy) / uMoon.z); { vec2 q = (uv * vec2(1200.0, 760.0) - uMoon.xy) / uMoon.z; moon *= smoothstep(-0.05, 0.05, q.x * uPhase.x - uPhase.y * sqrt(max(1.0 - q.y * q.y, 0.0))); } uv.x = 1.0 - abs(1.0 - mod(uv.x, 2.0)); uv.y = uPlain > 0.5 ? max(uv.y, 0.0) : abs(uv.y); uv = clamp(uv, 0.004, 0.996) * vec2(1.0, 0.5); float lod = max(0.0, log2(uView.z * float(textureSize(uArt, 0).x) / (uPx * 100.0)));
    vec3 view = mix(textureLod(uArt, uv, lod).rgb, textureLod(uArt, uv + vec2(0.0, 0.5), lod).rgb, uNight);
    if (length(dial) < 10.0) { float px = uView.z * 1200.0 / (uPx * 100.0 * uDial.z); view = mix(view, mix(vec3(0.94, 0.86, 0.58), vec3(0.46, 0.45, 0.45), uNight), max(arm(dial, uHands.x, 5.2, 0.90, px), arm(dial, uHands.y, 8.6, 0.62, px))); }
    if (under > 0.97 && gaze.y < 0.0) { // past the foot of the garden wall there's grass, right up to the shed. The wall has to stay put on it: when the grass kept to its own place, and the village came along with the window, the wall seemed to rush at us over the lawn. So it carries on from the picture, as the same ground getting nearer. Up at the window it's a real place, and seen from wherever we are
      vec3 g = w + gaze * ((-uLawn.x - w.y) / gaze.y); vec2 at = g.xz * 1.6; float far = length(gaze) / (uLens * uPx * 100.0) * (uLawn.x + abs(g.z)) * 2.0;
      if (uGoes > 0.5) { float z = 5400.0 / (under * 760.0 - 430.0) / 1.3; g = vec3((uv0.x * 1200.0 - 600.0) * z / 900.0, 0.0, 2.0 - z); at = vec2(g.x, z) * 0.62; far = uView.z * 1200.0 / (uPx * 100.0) * z * z / 2600.0; } // the same sums as in weather.js: the horizon's at 430, and the ground's 5400 below it a metre away
      vec2 bent = at + 0.05 * (vec2(noise(at * 9.0), noise(at * 9.0 + 5.0)) - 0.5); float tuft = noise(at * 6.3) * 0.45 + noise(at * 15.0 + 7.0) * 0.35 + noise(at * 1.1 + 3.0) * 0.4, blade = mix(max(max(noise(bent * vec2(125.0, 21.0)), noise(turn(1.05) * bent * vec2(118.0, 20.0) + 9.0)), noise(turn(-1.05) * bent * vec2(132.0, 22.0) + 4.0)), 0.66, clamp(far * 7.0, 0.0, 1.0)); bool cold = uLawn.y > 0.5; // blade: the grass, lying every way
      vec3 lawn = cold ? uLawn.yzw * (0.90 + 0.09 * tuft + 0.03 * blade) : uLawn.yzw * (0.62 + 0.42 * tuft) * (0.36 + 1.10 * blade); if (cold) lawn = mix(lawn, vec3(0.40, 0.42, 0.30), 0.55 * smoothstep(0.80, 0.90, noise(at * 9.0) * 0.55 + noise(at * 31.0) * 0.45)); // a few blades come through the snow
      lawn = mix(lawn, lawn * vec3(0.16, 0.19, 0.30), uNight); lawn += uEve * vec3(0.30, 0.18, 0.06) * exp(-dot(vec2(g.x * 0.55, g.z + 1.2), vec2(g.x * 0.55, g.z + 1.2)) * 0.9) * (0.4 + 0.6 * tuft); // after dark the window lights a patch of it
      view = mix(view, lawn, smoothstep(0.97, 0.985, under)); uv.y = 0.5;
    }
    // A couple of smears where somebody wiped it with a sleeve, and dust in the corners.
    vec2 a = mat2(0.90, 0.44, -0.44, 0.90) * (w.xy - vec2(-0.46, -0.16)), b = mat2(0.80, -0.60, 0.60, 0.80) * (w.xy - vec2(0.30, 0.02)); a.y += a.x * a.x * 1.6; b.y -= b.x * b.x * 1.2;
    float smear = smoothstep(0.075, 0.01, abs(a.y)) * smoothstep(0.24, 0.05, abs(a.x)) * (0.25 + 0.75 * noise(a * vec2(6.0, 120.0))) + 0.8 * smoothstep(0.060, 0.01, abs(b.y)) * smoothstep(0.19, 0.04, abs(b.x)) * (0.25 + 0.75 * noise(b * vec2(6.0, 130.0) + 4.0));
    float dust = exp(-min(d.x, d.y) * 45.0) * 0.5 + exp(-(d.x + d.y) * 17.0) * 0.9; dust *= 0.5 + noise(w.xy * 34.0) * 0.8;
    float most = max(view.r, max(view.g, view.b)), lit_ = max(smoothstep(0.10, 0.30, view.r - view.b), smoothstep(0.62, 0.85, most) * smoothstep(0.18, 0.40, most - min(view.r, min(view.g, view.b)))); view *= mix(vec3(1.0), mix(vec3(0.30, 0.31, 0.38), vec3(1.0), max(lit_, moon)), uNight); // after dark there's only the light from the windows, the moon and the stars
    float haze = uWear * (smear * mix(0.46, 0.34, uNight) + dust * 0.26); vec3 grey = mix(vec3(0.86, 0.87, 0.85), vec3(0.150, 0.125, 0.105), uNight);
    float cloudy = max(uWet, uSnow) * (1.0 - 0.75 * uNight * smoothstep(0.12, 0.35, view.r - view.b) * smoothstep(0.75, 0.85, uv.y * 2.0 + 0.25)); vec3 dull = vec3(dot(view, vec3(0.30, 0.55, 0.15))) * mix(vec3(0.74, 0.79, 0.84), vec3(0.97, 1.0, 1.04), uSnow) + mix(0.02, 0.04, uSnow); // overcast, and misty further off
    view = mix(view, mix(dull, mix(vec3(0.66, 0.70, 0.74), vec3(0.060, 0.068, 0.100), uNight), 0.62 * smoothstep(0.75, 0.20, uv.y * 2.0)), 0.72 * cloudy);
    view *= mix(vec3(1.0), vec3(1.030, 1.0, 0.925), max(uWarm, 0.0) * (1.0 - uNight) * (1.0 - abs(uWet))) * (1.0 - 0.20 * uWet * (1.0 - 0.5 * uSnow) * (1.0 - uNight)); // golden in summer and autumn, as painted in the cooler months, and dull in the rain and in winter
    if (uDrift > 0.5) { // pressed against the glass, with the light coming through the top of it. After dark it's the lamp in here that shows it up
      float in_ = lying(w.x) + 0.0035 * (noise(w.xy * vec2(95.0, 60.0)) - 0.5) - w.y - GAP.y + 0.068, px = max(fwidth(w.y), 0.0004), rim = exp(-max(in_, 0.0) * 60.0), grit = noise(w.xy * 210.0) * 0.6 + noise(w.xy * 70.0) * 0.4;
      vec3 light = mix(vec3(0.755, 0.785, 0.825), vec3(0.930, 0.945, 0.965), rim) + 0.045 * (grit - 0.5), dark = mix(vec3(0.120, 0.140, 0.190), vec3(0.200, 0.220, 0.280), rim) + 0.012 * (grit - 0.5) + uEve * mix(vec3(0.385, 0.335, 0.250), vec3(0.440, 0.385, 0.290), rim) * (0.94 + 0.12 * grit);
      view = mix(view, mix(light, dark, uNight), 0.97 * smoothstep(-px, px + 0.004, in_));
    }
    view = mix(view, grey, clamp(haze, 0.0, 0.6)); view = view * 0.965 + 0.018;
    vec2 q = (w.xy - vec2(-0.50, 0.26)) * vec2(1.0, 1.3); view += uEve * vec3(0.30, 0.19, 0.085) * exp(-dot(q, q) * 55.0) * 0.8; // the lamp, reflected
    if (uWear > 0.5) { // a fine crack across the top left corner. It catches the light along most of it, and here and there it's dark
      vec2 edge = GAP - 0.068, a_ = vec2(-edge.x + 0.150, edge.y), b_ = vec2(-edge.x, edge.y - 0.230), v = b_ - a_, c = w.xy - a_; float long_ = length(v), u = dot(c, v) / long_, off = (c.x * v.y - c.y * v.x) / long_, s = u / long_;
      if (abs(off) < 0.06 && s > -0.02 && s < 1.02) {
        off -= 0.017 * (sin(s * 4.6 + 0.3) - sin(0.3) * (1.0 - s) - sin(4.9) * s) + 0.0022 * sin(s * 13.0) + 0.0007 * sin(s * 37.0 + 1.0); float px = max(length(vec2(dFdx(off), dFdy(off))), 0.0004), half_ = mix(0.0008, 0.0015, noise(vec2(u * 26.0, 3.0)));
        float line = clamp((half_ - abs(off)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / px), under = clamp((half_ - abs(off - half_ * 1.6)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / px), dull = smoothstep(0.60, 0.72, noise(vec2(u * 34.0, 9.0)));
        view = mix(view, view * 0.60, 0.45 * under); view = mix(view, mix(mix(vec3(0.95, 0.96, 0.97), vec3(0.30, 0.31, 0.36) + uEve * vec3(0.34, 0.27, 0.17), uNight), vec3(0.10, 0.11, 0.12), 0.75 * dull), 0.92 * line);
      }
    }
    glow = undo(pow(view, vec3(2.2))); base = vec3(0.004); shine = 0.25; tight = 90.0; return;
  }
  if (m > 7.5) { // turned wood
    int i = m < 8.5 ? 2 : m < 9.5 ? 0 : 1; float n = floor(w.y / 3.0 + 0.1); vec2 at = i == 2 ? vec2(w.x, w.z + w.y) * vec2(0.04, 0.10) : (turn((8.0 - n) * 1.7) * w.xz + vec2(0.0, w.y * 0.3)) * vec2(0.05, 0.11); // each disc's turned as it is in the game
    base = timber(at, 30.0 + n, uTurned[i], uGrain[i]).rgb * 0.62; /* it's brighter by the window than on the table */ shine = 0.8; tight = 40.0; glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uNight); return;
  }
  if (m > 6.5) { int i = int((m - 7.0) * 10.0 + 0.5); // a bare point, paint, a metal band and a rubber, like the one that draws the lines. The paint comes down in points between its sides
    float x = w.x, cut = -0.0963 - 0.0045 * abs(cos(atan(w.z, w.y) * 3.0)) + 0.0010; base = x < -0.1236 ? uLead[i] : x < cut ? vec3(0.62, 0.41, 0.20) : x < 0.0954 ? uPaint[i] : x < 0.1148 ? vec3(0.42, 0.44, 0.45) * (0.55 + 0.45 * step(0.3, fract((x - 0.0954) * 230.0))) : vec3(0.72, 0.22, 0.22); shine = 0.7; glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uNight); return;
  }
  if (m > 5.5) { // a game's been left on the top sheet, and the rest show as lines along the edges
    float big = uAt.z * uPx * 100.0 * uLens / uCam.z; base = vec3(0.70, 0.67, 0.57) * (0.80 + 0.20 * step(0.4, fract(w.z * 420.0))); shine = 0.1;
    if (w.z > uPadSize.z - 0.003) { vec2 q = w.xy / uPadSize.xy; base = pow(textureLod(uLid, vec2(0.754 + 0.242 * q.x, 0.5 - 0.492 * q.y), max(0.0, log2(256.0 / (2.0 * uPadSize.x) / big))).rgb, vec3(2.2)) * 0.86; }
    glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uNight); return;
  }
  if (m > 4.5) { // the front of the box has a picture on it, and the rest is plain
    float big = uAt.z * uPx * 100.0 * uLens / uCam.z; base = uBack * (0.94 + 0.12 * noise(w.xy * 60.0)); shine = 0.12;
    if (w.z > uDeckSize.z - 0.004) { vec2 q = w.xy / uDeckSize.xy; base = pow(textureLod(uLid, vec2(0.25 + 0.246 * q.x, 0.5 - 0.5 * q.y), max(0.0, log2(256.0 / (2.0 * uDeckSize.x) / big))).rgb, vec3(2.2)); }
    if (uWear > 0.5) { vec3 e = uDeckSize - abs(w); float near = min(max(e.x, e.y), min(max(e.y, e.z), max(e.x, e.z))); base = mix(base, vec3(0.50, 0.44, 0.34), 0.7 * smoothstep(0.006, 0.001, near) * smoothstep(0.35, 0.65, noise(w.xy * 50.0 + w.z * 40.0))); } // its corners are rubbed
    base = mix(base, vec3(dot(base, vec3(0.36, 0.50, 0.14))), 0.12) * 0.72; glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uNight); return;
  }
  if (m > 3.5) { iron(0.45 * uWear); return; }
  bool up = m < 1.1 ? w.y < GAP.y : m < 1.3 || m > 2.5 ? false : abs(w.x) - GAP.x > abs(w.y) - GAP.y; float s = 12.0 + m * 5.0 + (up ? 5.0 + sign(w.x) : sign(w.y));
  vec2 at = (up ? vec2(w.y, w.x + w.z) : vec2(w.x, w.y + w.z)) * 2.4; // the same timber as the walls, gone grey the same way
  base = timber(at, s, vec3(0.330, 0.212, 0.117), vec3(0.148, 0.080, 0.039)).rgb; float grey = smoothstep(0.35, 0.70, fbm(at * vec2(0.6, 1.4) + s));
  base = mix(base, vec3(dot(base, vec3(0.36, 0.50, 0.14))) * vec3(1.02, 0.97, 0.90), 0.16 + 0.34 * grey) * (0.88 + 0.24 * h11(s + 2.0));
  if (m > 1.1 && m < 1.3) base *= 0.8;
  if (m < 1.1) { vec2 d = vec2(abs(w.x) - GAP.x - 0.070, up ? abs(w.y) - GAP.y + 0.09 : w.y - GAP.y - 0.078); if (up || abs(w.x) > GAP.x - 0.07) { float l = length(d); base = mix(base, vec3(0.05, 0.042, 0.04), smoothstep(0.013, 0.008, l)); } } // nails
  if (m > 2.5) base *= 1.0 - 0.25 * uWear * smoothstep(0.55, 0.75, noise(w.xz * vec2(7.0, 16.0))); // rings and weather on the sill
  float by = smoothstep(0.06, -0.16, w.z); glow = base * mix(vec3(1.00, 1.08, 1.22), vec3(0.020, 0.026, 0.050), uNight) * by * (0.25 + 0.75 * max(0.0, 0.35 - 0.65 * n.z + max(n.y, 0.0))); // daylight on the way in
  shine = 0.12;
}`;

  const LAID = 1.02; // how far the picture of what's on the table reaches from the middle. It has to go past the box, or the edge of its lid is smeared across the cloth
  // A card table set up under the window with the last game that was played on it (table3d.js draws those, except for the cards), a mug of coffee, and a wooden stool pushed under it. The
  // player has their back to us, so once it's turned x runs from their left to their right and z towards them, from the table's middle.
  // Made of: 1 its top, 2 edge, 2.5 legs, 3 cards, 4 stool's legs, 5 its seat, 6 mug, 7 the coaster it's on, 9 iron.
  const TABLE = `
const float MAT = 0.0097; // how thick the coaster is: 3 mm, beside a mug that's 9 cm tall
const float STOOL = 1.25; // its size. It's a bit lower than that makes it, so that there's room for your knees
uniform vec3 uMat, uMug, uPack, uStool, uStool2; // where each has been left, and how far it's turned
uniform vec3 uBig; // how big the mug and each of the stools are, beside their usual size
uniform vec2 uTall; // and how tall the stools are for their size
uniform vec3 uTopPale, uTopDark; uniform float uTopKind; // what the top's made of, if it isn't cloth. uPale, uDark and uKind are its edging and legs
uniform vec3 uBaize, uBack; uniform float uCards, uCloth; // how thick the rest of the pack is, and whether there's a cloth on the table
uniform vec2 uLong, uMugLong, uSeatLong[2]; // how much wider and deeper than that the table, the mug and each of the stools are
uniform vec3 uTop; const vec2 USUAL = vec2(${CARDTABLE.hx}, ${CARDTABLE.hz}); // how broad the table is beside its usual size, how high, and how far its middle is from the wall
vec2 map(vec3 p) {
  vec2 HALF = USUAL * uTop.x * uLong; vec3 c = vec3(uTop.z - p.z, p.y - uTop.y, p.x), t = c, a = vec3(abs(c.x), c.y, abs(c.z)); loc = c;
  vec2 r = vec2(plate(abs(rbox(c.xz, HALF, ${CARDTABLE.corner})) - ${CARDTABLE.half}, c.y, ${CARDTABLE.rim}, 0.020), 2.0);
  r = both(r, vec2(block(c, vec3(HALF.x - 0.015, ${CARDTABLE.cloth}, HALF.y - 0.015), 0.008), 1.0));
  a.xz -= HALF - 0.945; float legs = block(vec3(a.x - 0.83, c.y + (uTop.y + 0.03) * 0.5, a.z - 0.83), vec3(0.040, (uTop.y - 0.03) * 0.5, 0.040), 0.012); // right down to the floor
  legs = min(legs, min(block(vec3(a.x - 0.85, c.y + 0.115, c.z), vec3(0.018, 0.075, HALF.y - 0.145), 0.006), block(vec3(c.x, c.y + 0.115, a.z - 0.85), vec3(HALF.x - 0.145, 0.075, 0.018), 0.006))); r = both(r, vec2(legs, 2.5));
  r = both(r, vec2(min(seg(a, vec3(0.83, -0.52, 0.80), vec3(0.83, -0.17, 0.50), 0.011, 0.011), seg(a, vec3(0.80, -0.52, 0.83), vec3(0.50, -0.17, 0.83), 0.011, 0.011)), 9.0)); // the stays that lock the legs
  vec3 b, k = c - vec3(uPack.x, 0.046, uPack.y); k.xz = turn(uPack.z) * k.xz;
  r = both(r, vec2(uCards > 0.0 ? block(k + vec3(0.0, 0.012 - uCards, 0.0), vec3(${Cards.W / 2}, uCards, ${Cards.H / 2}), min(uCards, 0.003)) : 1.0, 3.0)); // the rest of the pack
  b = (c - vec3(uMug.x, 0.034, uMug.y)) / uBig.x; vec3 mat_ = (c - vec3(uMat.x, 0.034, uMat.y)) / uBig.x; mat_.xz = turn(uMat.z) * mat_.xz / uMugLong; b.y -= MAT; b.xz = turn(uMug.z) * b.xz / uMugLong; float l = length(b.xz), thin = min(1.0, min(uMugLong.x, uMugLong.y)), cup = max(plate(l - 0.122, b.y - 0.145, 0.145, 0.005), -max(l - 0.111, 0.214 - b.y)); // straight sided, with the coffee an inch from the top
  cup = min(cup, max(length(max(abs(vec2(rbox(vec2(b.x - 0.150, b.y - 0.180), vec2(0.062, 0.070), 0.036), b.z)) - vec2(0.002, 0.010), 0.0)) - 0.009, 0.116 - l)); r = both(r, vec2(cup * uBig.x * thin, 6.0));
  r = both(r, vec2(plate(rbox(mat_.xz, vec2(0.147), 0.025), mat_.y - MAT * 0.5, MAT * 0.5, 0.003) * uBig.x * thin, 7.0)); // the coaster's as wide as the mug's tall
  // The stool: a round seat, dished a little, on four legs that lean outwards, with a rail between each pair. A taller one only has longer legs, with the rails as far up them as ever.
  vec3 st = t.z > 0.0 ? uStool : uStool2; r.x = min(r.x, abs(t.z) + 0.30); // one on each side. The other one's never nearer than that
  float big = STOOL * (t.z > 0.0 ? uBig.y : uBig.z); c = (t + vec3(-st.x, uTop.y, -st.y)) / big; c.y /= 0.80; vec2 broad = t.z > 0.0 ? uSeatLong[0] : uSeatLong[1]; c.xz = turn(st.z) * c.xz / broad; big *= min(1.0, min(broad.x, broad.y)); l = length(c.xz); vec3 q = vec3(abs(c.x), c.y, abs(c.z)); float more = 0.80 * ((t.z > 0.0 ? uTall.x : uTall.y) - 1.0), rail = (0.77 + more) / 0.77;
  float seat = plate(l - 0.335, c.y - more - 0.800 + 0.016 * smoothstep(0.30, 0.05, l), 0.042, 0.020) * big * 0.80; if (seat < r.x) { r = vec2(seat, 5.0); loc = c; }
  float leg = min(seg(q, vec3(0.170, 0.77 + more, 0.170), vec3(0.262, 0.0, 0.262), 0.036, 0.027), min(seg(q, vec3(0.0, 0.27 * rail, 0.230), vec3(0.230, 0.27 * rail, 0.230), 0.019, 0.019), seg(q, vec3(0.214, 0.40 * rail, 0.0), vec3(0.214, 0.40 * rail, 0.214), 0.019, 0.019))) * big * 0.80;
  if (leg < r.x) { r = vec2(leg, 4.0); loc = c; }
  return r;
}
// What's laid on the baize, seen from straight above. It's nearly edge on to us, so it's blurred more one way than the other.
vec4 laid(vec3 w) {
  float far = length(gaze.xyz) / (uLens * uPx * 100.0); vec2 f = normalize(vec2(-gaze.z, gaze.x)), k = vec2(${0.5 / LAID});
  return textureGrad(uArt, w.xz * k + 0.5, vec2(-f.y, f.x) * far * k, f * far * k * length(gaze.xyz) / max(abs(gaze.y), 0.01));
}
void paint(float m, vec3 w, vec3 n) {
  if (m > 8.5) { iron(0.45 * uWear); return; }
  if (m > 6.5) {                                  // a seventies coaster: four sets of rounded squares, one inside another, printed on shiny black
    vec2 q = turn(uMat.z) * (w.xz - uMat.xy) / uBig.x / uMugLong; base = vec3(0.0075, 0.0050, 0.0050); shine = 1.1; tight = 90.0;
    if (n.y > 0.5) {
      const vec3 O = vec3(0.50, 0.082, 0.014), M = vec3(0.53, 0.275, 0.044), C = vec3(0.60, 0.575, 0.46), K = vec3(0.0075, 0.0050, 0.0050); // orange, mustard, cream and black
      vec3 rings[4]; if (q.y < 0.0) { if (q.x < 0.0) rings = vec3[4](M, C, O, K); else rings = vec3[4](O, M, C, K); } else if (q.x < 0.0) rings = vec3[4](O, K, C, M); else rings = vec3[4](C, O, M, K);
      float e = 0.0003 + 0.6 * length(gaze.xyz) / (uLens * uPx * 100.0) * sqrt(length(gaze.xyz) / max(abs(gaze.y), 0.05)); vec2 g = abs(q) - 0.0635;
      for (int i = 0; i < 4; i++) { float s = float(i); base = mix(base, rings[i], smoothstep(e, -e, rbox(g, vec2(0.0590 - 0.0133 * s), 0.0250 - 0.0048 * s))); }
      float scuff = uWear * smoothstep(0.80, 0.92, rough(q * 95.0 + 4.0) * 0.6 + rough(q * 27.0) * 0.4); base = mix(base, base * 0.8 + 0.035, scuff); shine *= 1.0 - 0.5 * uWear * rough(q * 21.0 + 9.0);
    }
    return;
  }
  if (m > 5.5) {                                  // a seventies mug: rows of orange squares pressed into dark brown glaze, and coffee
    float h = (w.y - 0.034) / uBig.x - MAT; vec2 at = turn(uMug.z) * (w.xz - uMug.xy) / uBig.x / uMugLong; float l = length(at); shine = 1.5; tight = 80.0;
    if (l < 0.1125 && h < 0.217) { base = mix(vec3(0.300, 0.190, 0.105), vec3(0.420, 0.300, 0.190), smoothstep(0.090, 0.110, l) * 0.8 + 0.25 * noise(w.xz * 46.0) * smoothstep(0.030, 0.100, l)); shine = 0.7; return; } // made with plenty of milk
    if (l < 0.1185) { base = vec3(0.30, 0.185, 0.030) * (0.85 + 0.3 * noise(w.xz * 30.0)); return; } // it's mustard inside
    base = vec3(0.040, 0.0145, 0.0095) * (0.9 + 0.2 * noise(vec2(l * 40.0, h * 40.0)));
    if (l < 0.126) {
      vec2 g = at; float around = atan(g.y, g.x) * 9.0 / 6.28319; vec2 id = vec2(floor(around), floor((h - 0.018) / 0.0885)), q = (vec2(fract(around), fract((h - 0.018) / 0.0885)) - 0.5) * vec2(0.0852, 0.0885);
      if (id.y > -0.5 && id.y < 2.5) {
        q += 0.0010 * vec2(sin(q.y * 190.0 + id.x * 2.0), sin(q.x * 170.0 + id.y * 3.0)); // it was all done by hand
        float o = rbox(q, vec2(0.0375), 0.013), s = rbox(q, vec2(0.0185) - 0.0022 * cos(q.yx * 120.0), 0.004), d = length(q) - 0.0082, e = 0.0011 + 0.0006 * uPx;
        vec3 glaze = mix(vec3(0.34, 0.088, 0.012), vec3(0.46, 0.170, 0.026), smoothstep(-0.03, 0.04, q.y) * 0.6 + 0.4 * noise(q * 120.0 + id * 7.0)), line_ = vec3(0.009, 0.004, 0.003);
        base = mix(base, line_, smoothstep(0.0042 + e, 0.0042 - e, o)); base = mix(base, glaze, smoothstep(e, -e, o)); base = mix(base, line_, smoothstep(0.0035 + e, 0.0035 - e, s)); base = mix(base, vec3(0.046, 0.0175, 0.013), smoothstep(e, -e, s));
        base = mix(base, line_, smoothstep(0.0028 + e, 0.0028 - e, d)); base = mix(base, glaze * 1.1, smoothstep(e, -e, d));
      }
    }
    return;
  }
  if (m > 3.5) {                                  // the same as the table's legs, polished by years of sitting on it
    bool seat = m > 4.5; float l = length(w.xz), board = floor(w.x / 0.23 + 0.5), s = seat ? 60.0 + board : 70.0 + sign(w.x) + 2.0 * sign(w.z);
    base = stuff(seat ? vec2(w.z, w.x + w.y * 0.5) * vec2(1.2, 1.7) : vec2(w.y, (w.x + w.z) * 1.4), s); float worn = fbm(w.xz * 7.0 + w.y * 3.0 + s);
    if (seat) base *= 1.0 - 0.70 * smoothstep(0.0045, 0.0015, abs(abs(w.x) - 0.115)); // made from three boards
    base = mix(base, base * vec3(1.28, 1.24, 1.16), uWear * (seat ? smoothstep(0.30, 0.10, l) * 0.8 : 0.0)); base *= 1.0 - uWear * 0.45 * smoothstep(0.45, 0.75, worn) * (seat ? smoothstep(0.12, 0.34, l) : smoothstep(0.75, 0.0, w.y) + 0.2);
    base = mix(base, vec3(0.045, 0.027, 0.015), uWear * 0.7 * smoothstep(0.80, 0.90, rough((seat ? w.xz : w.yx) * 26.0) * 0.6 + rough((seat ? w.xz : w.yz) * 9.0) * 0.4)); shine = seat ? 0.55 : 0.35; return;
  }
  float worn = fbm(w.xz * 4.0);
  if (m > 2.8) { vec4 c = laid(w); base = n.y > 0.5 && c.a > 0.5 ? pow(c.rgb / c.a, vec3(2.2)) : length(w.xz - uPack.xy) < 0.20 ? vec3(0.50, 0.47, 0.41) * (0.75 + 0.25 * step(0.5, fract(w.y * 190.0))) : uBack * 0.88; if (n.y < 0.5) glow = base * (ambient() * 1.1 + 0.075 * keyLight()); shine = 0.5; return; } // the baize throws some light back up at its sides, or the one in the shade would look like a black mark
  bool top = m < 1.5; if (top && uCloth > 0.5) {  // baize, rubbed thin in the middle, faded by the sun and spilt on
    base = uBaize * (0.80 + 0.4 * noise(w.xz * 270.0)) * (0.85 + 0.3 * worn); shine = 0.0;
    base = mix(base, (uBaize * 0.9 + vec3(0.069, 0.031, 0.010)) * (0.8 + 0.4 * rough(w.xz * 270.0)), uWear * 0.50 * smoothstep(0.30, 0.75, rough(w.xz * 1.7 + 8.0)));
    base = mix(base, (uBaize * 0.3 + vec3(0.126, 0.105, 0.060)) * (0.75 + 0.5 * rough(w.xz * vec2(190.0, 230.0) + 20.0)), uWear * 0.6 * smoothstep(0.60, 0.90, worn * 0.62 + rough(w.xz * 9.0 + 3.0) * 0.22 + 0.24 * smoothstep(0.35, 0.85, max(abs(w.x), abs(w.z)))));
    for (int i = 0; i < 3; i++) { float tone = smoothstep(0.30, 0.70, rough(w.xz * 9.0 + 31.0)); base = mix(base, base * vec3(0.62, 0.50, 0.42) + mix(vec3(0.046, 0.027, 0.012), vec3(0.012, 0.006, 0.002), tone), uWear * (i < 1 ? 0.95 : 0.70) * (0.35 + 0.55 * tone) * smoothstep(0.021, 0.006, abs(length(w.xz - (i < 1 ? vec2(0.625, -0.62) : i < 2 ? vec2(-0.60, 0.3125) : vec2(-0.552, 0.375))) - 0.118) + 0.014 * rough(w.xz * 23.0 + float(i)))); } // where the mug has stood before
    vec4 c = laid(w); base = mix(base, pow(c.rgb / max(c.a, 0.01), vec3(2.2)), c.a); shine = 0.6 * c.a; return;
  }
  // The varnish has worn off the corners and the front edge, and it's been knocked about.
  bool leg = m > 2.2; vec2 at = top ? w.xz : leg ? vec2(w.y, w.x + w.z) : abs(w.z) > abs(w.x) ? w.xz : w.zx;
  float board = floor(w.z / 0.27); // the top's made of boards too
  float kind = top ? uTopKind : uKind;
  vec3 wood = stuffOf(top ? vec2(w.x + board * 1.8, w.z * 1.5) : at * vec2(1.0, 1.5), top ? 90.0 + (kind < 0.5 ? board : 0.0) : 80.0 + m + sign(w.z) + 3.0 * sign(w.x), top ? uTopPale : uPale, top ? uTopDark : uDark, kind);
  if (top && kind < 0.5) wood *= (0.88 + 0.24 * h11(board + 7.0)) * (0.35 + 0.65 * smoothstep(0.0, 0.005, min(fract(w.z / 0.27), 1.0 - fract(w.z / 0.27)) * 0.27));
  if (top) { vec4 c = laid(w); wood = mix(wood, pow(c.rgb / max(c.a, 0.01), vec3(2.2)), c.a); metal *= 1.0 - c.a; if (c.a > 0.5) { base = wood; shine = 0.5; return; } }
  if (kind > 0.5) { base = wood; shine = top ? 0.5 : 1.2; tight = 60.0; return; } worn = fbm(at * vec2(4.0, 9.0) + m);
  float off = uWear * smoothstep(0.50, 0.66, worn * 0.7 + (top ? -0.08 : leg ? 0.12 : 0.30 * smoothstep(1.02, 1.30, length(w.xz)) + 0.10)), nick = uWear * 0.75 * smoothstep(0.80, 0.90, rough(at * 31.0) * 0.6 + rough(at * 11.0) * 0.4);
  base = mix(wood * (1.0 - 0.35 * uWear * smoothstep(0.4, 0.7, worn)), mix(wood, vec3(dot(wood, vec3(0.36, 0.50, 0.14))), 0.5) * vec3(1.75, 1.62, 1.45) + 0.012, off * 0.75); base = mix(base, vec3(0.030, 0.018, 0.010), nick); shine = 0.7 * (1.0 - off); tight = 45.0;
}`;

  // On the empty end of the shelf, or the windowsill once the shelf's full: a puzzle cube and a few draughts pieces.
  // Made of: 1 cube, 2 dark piece, 3 light piece.
  const SHELF = `
const float MAN = 0.62; // how big the pieces are, beside the cube
uniform vec3 uLift; uniform int uSquare[54]; uniform float uLogoAt; uniform vec4 uLogoWay; uniform sampler2D uLogo; // how far the cube's been picked up; the colour of each square on it, in the order of the sides in cube-rules.js; and which side has the lettering, and which ways that goes
uniform vec2 uLong; uniform vec3 uCube; uniform float uLedge; // 1 on the windowsill, where there's no wall close behind
float cubie(vec3 q, float y, float h) { return block(q - vec3(0.0, y, 0.0), vec3(0.25, h, 0.25), 0.022); }
vec2 map(vec3 p) {
  hole = vec2(99.0 * uLedge); vec3 q = p - vec3(uCube.x, 0.25, uCube.y) - uLift; q.xz = turn(uCube.z) * q.xz / uLong; loc = q; vec2 r = vec2(cubie(q, 0.0, 0.25), 1.0);
  for (int i = 0; i < 5; i++) {
    vec3 a = i == 0 ? vec3(-0.17, 0.085, 0.36) : i == 1 ? vec3(-0.15, 0.255, 0.345) : i == 2 ? vec3(0.228, 0.218, 0.37) : i == 3 ? vec3(0.60, 0.085, 0.46) : vec3(-0.18, 0.425, 0.37), v = (p - vec3(-0.17, 0.0, 0.40)) / MAN / vec3(uLong.x, 1.0, uLong.y) + vec3(-0.17, 0.0, 0.40) - a;
    if (i == 2) v = vec3(dot(v.xy, vec2(0.5, -0.866)), dot(v.xy, vec2(0.866, 0.5)), v.z); // leaning on the pile
    float l = length(v.xz), d = plate(l - 0.20, v.y, 0.085, 0.030); d = MAN * max(d, -plate(abs(l - 0.125) - 0.010, abs(v.y) - 0.085, 0.010, 0.004));
    if (d < r.x) { r = vec2(d, i == 1 || i == 2 ? 3.0 : 2.0); loc = v + vec3(0.0, float(i) * 2.0, 0.0); }
  }
  r.x *= min(1.0, min(uLong.x, uLong.y)); return r;
}
void paint(float m, vec3 w, vec3 n) {
  float i = floor((w.y + 0.5) / 2.0); vec3 v = vec3(w.x, w.y - i * 2.0, w.z); bool light = m > 2.5;
  vec3 wood = timber(v.xz * vec2(1.4, 2.0) + vec2(0.0, v.y), 40.0 + i, light ? vec3(0.56, 0.40, 0.22) : vec3(0.060, 0.046, 0.040), light ? vec3(0.36, 0.22, 0.10) : vec3(0.014, 0.011, 0.010)).rgb;
  if (m < 1.5) {                                       // three by three, as somebody left it
    vec3 a = abs(w); vec2 uv; int face;
    if (a.y > max(a.x, a.z)) { uv = w.xz; face = w.y > 0.0 ? 2 : 3; } else if (a.x > a.z) { uv = w.zy; face = w.x > 0.0 ? 0 : 1; } else { uv = w.xy; face = w.z > 0.0 ? 4 : 5; }
    vec2 g = uv / 0.16667 + 1.5, f = fract(g) - 0.5; ivec2 c = clamp(ivec2(floor(g)), 0, 2); int pick = uSquare[face * 9 + c.y * 3 + c.x]; float d = max(rbox(f, vec2(0.425), 0.0), (abs(f.x) + abs(f.y) - 0.80) * 0.7071);
    vec3 k = pick == 0 ? vec3(0.72, 0.70, 0.62) : pick == 1 ? vec3(0.78, 0.55, 0.015) : pick == 2 ? vec3(0.012, 0.055, 0.34) : pick == 3 ? vec3(0.006, 0.21, 0.055) : pick == 4 ? vec3(0.78, 0.125, 0.009) : vec3(0.42, 0.010, 0.015);
    if (float(face) == uLogoAt && c == ivec2(1)) { vec2 p = vec2(dot(f, uLogoWay.xy), -dot(f, uLogoWay.zw)) / 0.85 + 0.5; if (all(lessThan(abs(p - 0.5), vec2(0.5)))) k *= 1.0 - 0.95 * textureLod(uLogo, p, max(0.0, log2(128.0 / 0.142 / (uAt.z * uPx * 100.0 * uLens / uCam.z)))).a; }
    base = mix(k, vec3(0.010), smoothstep(-0.02, 0.02, d)); shine = 1.6; tight = 70.0;
  } else { base = wood; shine = 1.0; tight = 45.0; }
}`;

  // A small electric fire with two bars, stood on the floor. One unit is its width.
  // Made of: 1 the case, with a polished hollow behind the bars, 3 bar, 4 the wires in front, 5 feet, knob and flex.
  const HEATER = `
uniform vec2 uLong; uniform float uTree; uniform vec3 uFire; // how far from the wall, which way it faces, and whether it's on
vec2 map(vec3 p) {
  vec3 q = p - vec3(0.0, 0.0, uFire.x); q.xz = turn(uFire.y) * q.xz / uLong; loc = q; float y = q.y - 0.55, bowl = length(vec2(y, q.z - 0.16)) - 0.265;
  vec2 r = vec2(max(block(q - vec3(0.0, 0.53, 0.0), vec3(0.50, 0.38, 0.15), 0.06), -max(abs(q.x) - 0.43, bowl)), 1.0);
  r = both(r, vec2(max(length(vec2(abs(y) - 0.105, q.z - 0.030)) - 0.021, abs(q.x) - 0.435), 3.0));
  vec3 g = vec3(q.x - 0.094 * clamp(floor(q.x / 0.094 + 0.5), -4.0, 4.0), y, q.z - 0.172 - 0.03 * cos(y * 5.8));
  r = both(r, vec2(0.7 * min(max(length(g.xz) - 0.0065, abs(y) - 0.285), max(length(g.yz) - 0.0065, abs(q.x) - 0.40)), 4.0));
  vec3 a = vec3(abs(q.x) - 0.36, q.y - 0.085, q.z); float black = min(block(a, vec3(0.035, 0.085, 0.045), 0.015), block(a + vec3(0.0, 0.06, 0.0), vec3(0.040, 0.024, 0.215), 0.018));
  black = min(black, plate(length(q.xz - vec2(0.33, -0.01)) - 0.050, q.y - 0.925, 0.022, 0.008));
  r = both(r, vec2(black, 5.0)); r.x *= min(1.0, min(uLong.x, uLong.y));
  // Its flex runs along the floor to a double socket on the wall, with its two switches side by side in the middle. The other half's for the tree's lights, in December, which have a thinner one (uCord in shed.js is the rest of it, just as thin): uTree is how far off the floor's flex comes up.
  // It droops out of the back, wanders over the boards and curls up to its plug, the way a cord does: each of these is where it's heading, and it turns gently half way to the next.
  vec2 foot = vec2(-0.40, -0.13) * uLong * turn(uFire.y); vec3 a0 = vec3(foot.x, 0.22, foot.y + uFire.x), a1 = vec3(foot.x - 0.20, 0.012, foot.y + uFire.x + 0.03), a2 = vec3(-0.90, 0.012, 0.60), a3 = vec3(-0.98, 0.012, 0.26), a4 = vec3(-0.722, 0.012, 0.13), a5 = vec3(-0.722, 0.38, 0.090);
  float flex = min(min(bend(p, a0, a1, (a1 + a2) * 0.5), bend(p, (a1 + a2) * 0.5, a2, (a2 + a3) * 0.5)), min(bend(p, (a2 + a3) * 0.5, a3, (a3 + a4) * 0.5), bend(p, (a3 + a4) * 0.5, a4, a5))) - 0.012; if (uTree > 1.5) { r = vec2(9.0, 1.0); flex = 9.0; } // the heater's been put away, and there's only the socket
  vec3 k = p - vec3(-0.81, 0.44, 0.020); vec3 q1 = k - vec3(0.088, -0.010, 0.052); if (uTree > 0.5) { q1.x = (uTree > 1.5 ? -k.x : min(abs(k.x), 1.0)) - 0.088; flex = min(flex, min(bend(p, vec3(-0.898, 0.38, 0.090), vec3(-0.898, 0.007, 0.13), vec3(-1.12, 0.007, 0.10)) - 0.0068, seg(p, vec3(-1.12, 0.007, 0.10), vec3(-1.30, 0.007, 0.10), 0.0068, 0.0068))); }
  flex = min(flex, min(block(q1, vec3(0.047, 0.050, 0.030), 0.014), block(q1 + vec3(0.0, 0.052, -0.004), vec3(0.015, 0.016, 0.014), 0.006))); r = both(r, vec2(flex, 5.0));
  float plate_ = min(block(k, vec3(0.158, 0.094, 0.020), 0.012), block(vec3(abs(k.x) - 0.0205, k.y - 0.0445, k.z - 0.019) * vec3(1.0, 0.985, 1.0) + vec3(0.0, 0.0, 0.09 * (k.y - 0.0445)), vec3(0.0125, 0.0230, 0.008), 0.003)); if (plate_ < r.x) { r = vec2(plate_, 6.0); loc = k; }
  return r;
}
void paint(float m, vec3 w, vec3 n) {
  float y = w.y - 0.55, near_ = length(vec2(abs(y) - 0.105, w.z - 0.030)), on = uFire.z; vec3 hot = vec3(1.0, 0.150, 0.012);
  if (m > 5.5) {                                  // the socket
    base = vec3(0.70, 0.69, 0.655) * (1.0 - 0.20 * uWear * rough(w.xy * 14.0)); shine = 0.9; vec2 s = vec2(abs(abs(w.x) - 0.088), w.y); float e = 0.0012, side = abs(w.x) - 0.088;
    float slot = min(max(abs(side) - 0.0058, abs(s.y - 0.020) - 0.0105), max(abs(s.x - 0.0245) - 0.0088, abs(s.y + 0.030) - 0.0058)); // one long hole at the top, and two below
    base = mix(base, vec3(0.80, 0.79, 0.76), smoothstep(0.0030 + e, 0.0030 - e, slot)); base = mix(base, vec3(0.010), smoothstep(e, -e, slot));
    float key = rbox(vec2(abs(w.x) - 0.0205, w.y - 0.0445), vec2(0.0125, 0.0230), 0.003); base *= 1.0 - 0.60 * smoothstep(0.0022, 0.0004, abs(key)); // the switches
    base *= 1.0 - 0.45 * smoothstep(0.0020, 0.0004, abs(length(vec2(abs(w.x) - 0.1315, w.y)) - 0.0083)); return; // and a cap over each screw
  }
  if (m > 4.5) { base = vec3(0.014); shine = 0.5; return; }
  if (m > 3.5) { base = vec3(0.50); metal = 0.9; glow = hot * on * 0.10; return; }
  if (m > 2.5) {                                  // wire wound round a clay rod
    float coil = 0.5 + 0.5 * sin(w.x * 330.0), end = smoothstep(0.385, 0.395, abs(w.x)); base = mix(vec3(0.46, 0.43, 0.38) * (0.65 + 0.35 * coil), vec3(0.62, 0.60, 0.55), end);
    glow = vec3(1.0, 0.070, 0.004) * on * (1.0 - end) * (1.7 + 1.9 * coil) * smoothstep(0.42, 0.34, abs(w.x)); return;
  }
  if (length(vec2(y, w.z - 0.16)) < 0.272 && abs(w.x) < 0.436) { base = vec3(0.74, 0.73, 0.70) * (1.0 - 0.35 * uWear * rough(w.xy * 9.0)); metal = 1.0; shine = 1.2; glow = hot * on * (0.07 + 0.62 * exp(-near_ * 13.0)) * smoothstep(0.50, 0.30, abs(w.x)); return; }
  base = vec3(0.50, 0.435, 0.30) * (0.92 + 0.16 * noise(w.xy * 4.0)); shine = 1.1; tight = 45.0;
  float edge_ = max(abs(w.x) - 0.40, abs(w.y - 0.53) - 0.28) / 0.10, chip = uWear * smoothstep(0.73, 0.82, rough(w.xy * 11.0 + w.z * 8.0) * 0.6 + rough(w.xy * 37.0 + w.z * 21.0) * 0.4 + 0.10 * edge_);
  base = mix(base, vec3(0.075, 0.040, 0.022), chip); base *= 1.0 - 0.35 * uWear * smoothstep(0.35, 0.75, rough(w.xy * 2.3 + 5.0)) * smoothstep(0.60, 0.15, w.y); shine *= 1.0 - chip;
  glow = hot * base * on * 0.35 * smoothstep(0.10, 0.17, w.z) * exp(-near_ * 3.0);
}`;

  // A carved pumpkin on a little slatted table, with a candle in it, for one night of the year. One unit is half a metre.
  // Made of: 1 its skin, 2 where it's been cut and you can see the light, 3 the table, 4 the stalk. On the shelf there are some more candles, 5, with their wicks, 6, and a box of matches, 7.
  const PUMPKIN = `
uniform vec2 uLong;
uniform vec3 uGrin;                                 // how far from the wall, which way it's looking, and how brightly its candle's burning
const float RIND = 0.345, HIGH = 1.375, ASKEW = 0.34;             // how big it is, how far up the middle of it is, and how far the table's turned from it
float skin(vec3 q) { float a = atan(q.x, q.z), top = q.y / RIND, rib = pow(abs(cos(a * 5.0 + 0.35)), 0.55), l = length(vec3(q.x, q.y * 1.17, q.z)), in_ = smoothstep(0.34, 0.0, length(q.xz) / RIND) * 0.20 * step(0.0, q.y); return (l - RIND * (0.925 + 0.085 * rib * smoothstep(1.05, 0.5, abs(top)) - in_ + 0.018 * sin(a * 2.0 + 1.0))) * 0.72; }
float zig(float x) { return abs(fract(x) - 0.5) * 2.0; }
float face(vec2 s) {                                // how far outside the cuts it is, seen from in front, where it's 1 from the middle to the side
  vec2 e = vec2(abs(s.x), s.y); float eye = max(max(dot(e - vec2(0.13, 0.11), vec2(-0.690, 0.724)), dot(e - vec2(0.13, 0.11), vec2(0.0, -1.0)) + 0.10 * (e.x - 0.13)), dot(e - vec2(0.59, 0.16), vec2(0.985, 0.170)));
  float nose = max(dot(e - vec2(0.0, 0.06), vec2(0.890, 0.456)), -0.105 - s.y), u = s.x / 0.70, mid = -0.42 + 0.44 * s.x * s.x, half_ = 0.205 * (1.0 - u * u); float mouth = max(s.y - mid - half_ + 0.125 * zig(s.x * 3.1 + 0.5) * smoothstep(1.0, 0.7, abs(u)), mid - half_ + 0.120 * zig(s.x * 3.1) * smoothstep(1.0, 0.7, abs(u)) - s.y) * 0.62;
  return min(min(eye, nose), max(mouth, abs(s.x) - 0.69));
}
vec2 map(vec3 p) {
  vec3 q = p - vec3(0.0, HIGH, uGrin.x); q.xz = turn(uGrin.y) * q.xz / uLong; loc = q; float d = skin(q); vec2 r = vec2(d, 1.0);
  if (d < 0.12 && q.z > 0.0) { float f = face(q.xy / RIND) * RIND, cut_ = max(d, -max(f, -(d + 0.036))); r = vec2(cut_, d < -0.004 ? 2.0 : 1.0); }
  float up_ = clamp((q.y - 0.20) / 0.17, 0.0, 1.0); vec3 v = q - vec3(0.055 * up_ * up_, 0.0, 0.02 * up_); float stalk = max(length(v.xz) - mix(0.055, 0.026, up_) * (1.0 + 0.14 * cos(atan(v.x, v.z) * 5.0)), abs(q.y - 0.285) - 0.090) * 0.7; if (stalk < r.x) r = vec2(stalk, 4.0);
  // The table's made of slats: six across the top, and five for a shelf that rests on rails between its legs.
  vec3 t = vec3(turn(-ASKEW) * q.xz, p.y).xzy, a = abs(t); float slat = 0.1433;
  float wood = block(vec3(t.x, t.y - 1.062, t.z - slat * (clamp(floor(t.z / slat), -3.0, 2.0) + 0.5)), vec3(0.430, 0.024, 0.0625), 0.009);
  wood = min(wood, block(vec3(a.x - 0.372, t.y - 0.519, a.z - 0.350), vec3(0.030, 0.519, 0.046), 0.006));
  wood = min(wood, block(vec3(a.x - 0.372, abs(t.y - 0.665) - 0.335, t.z), vec3(0.021, 0.038, 0.310), 0.005)); wood = min(wood, block(vec3(t.x, t.y - 0.330, a.z - 0.368), vec3(0.345, 0.038, 0.020), 0.005));
  wood = min(wood, block(vec3(t.x, t.y - 0.386, t.z - 0.122 * clamp(floor(t.z / 0.122 + 0.5), -2.0, 2.0)), vec3(0.392, 0.018, 0.047), 0.007)); if (wood < r.x) { r = vec2(wood, 3.0); loc = t; }
  if (block(t - vec3(0.0, 0.560, 0.0), vec3(0.350, 0.170, 0.300), 0.0) < min(r.x, 0.06)) { // what's on the shelf, which starts at 0.404
    vec3 a_ = t - vec3(-0.235, 0.404, 0.030), b_ = t - vec3(-0.128, 0.404, 0.055), c_ = t - vec3(-0.135, 0.434, 0.180); c_.xz = turn(0.20) * c_.xz; c_ = c_.yxz; c_.y += 0.13; // two standing up, one of them half burnt down, and one on its side
    float wax = plate(length(a_.xz) - 0.036, a_.y - 0.135, 0.135, 0.008), dip = b_.y - 0.170 + 0.10 * length(b_.xz) * (0.5 + 0.5 * sin(atan(b_.x, b_.z) * 3.0)); wax = min(wax, max(plate(length(b_.xz) - 0.037, b_.y - 0.090, 0.090, 0.010), dip)); wax = min(wax, plate(length(c_.xz) - 0.031, c_.y - 0.13, 0.13, 0.007)); if (wax < r.x) { r = vec2(wax, 5.0); loc = t; }
    float wick = min(seg(a_, vec3(0.0, 0.26, 0.0), vec3(0.006, 0.300, 0.002), 0.0050, 0.0040), min(seg(b_, vec3(0.0, 0.15, 0.0), vec3(-0.010, 0.200, 0.004), 0.0055, 0.0045), seg(c_, vec3(0.0, 0.25, 0.0), vec3(0.004, 0.292, 0.0), 0.0050, 0.0040))); if (wick < r.x) { r = vec2(wick, 6.0); loc = vec3(b_.y > 0.0 && length(b_.xz) < 0.05 ? 1.0 : 0.0, 0.0, 0.0); }
    vec3 k = t - vec3(0.165, 0.434, 0.120); k.xz = turn(-0.32) * k.xz; float box_ = block(k, vec3(0.118, 0.030, 0.070), 0.003); if (box_ < r.x) { r = vec2(box_, 7.0); loc = k; }
  }
  r.x *= min(1.0, min(uLong.x, uLong.y));
  return r;
}
void paint(float m, vec3 w, vec3 n) {
  vec3 fire = vec3(1.0, 0.36, 0.050); float strong = mix(0.62, 1.0, uNight) * uGrin.z;
  if (m > 6.5) { // matches: a yellow label with a flame on it, and a brown strip down each long side to strike them on
    vec2 q = w.xz / vec2(0.118, 0.070); base = vec3(0.62, 0.36, 0.045); if (w.y > 0.027) { float f = length(vec2(w.x, (w.z - 0.008) * 1.05)) - 0.046; base = mix(base, vec3(0.50, 0.028, 0.020), max(smoothstep(0.004, 0.0, f), smoothstep(0.80, 0.83, max(abs(q.x), abs(q.y))))); vec2 e = vec2(w.x + 0.010 * sin((w.z + 0.03) * 60.0), w.z - 0.012); base = mix(base, vec3(0.80, 0.62, 0.16), smoothstep(0.003, 0.0, length(vec2(e.x * (1.0 + max(-e.y, 0.0) * 26.0), e.y * 0.62)) - 0.018)); }
    else if (abs(w.z) > 0.0665) base = mix(vec3(0.50, 0.028, 0.020), vec3(0.055, 0.030, 0.022), step(abs(w.y), 0.021)); else base = mix(vec3(0.36, 0.27, 0.17), vec3(0.10, 0.07, 0.045), smoothstep(0.0015, 0.0, abs(abs(w.y) - 0.024))); // the ends, where the tray slides out
    base *= 1.0 - 0.30 * uWear * noise(w.xz * 60.0 + w.y * 40.0); shine = 0.25; return;
  }
  if (m > 5.5) { base = w.x > 0.5 ? vec3(0.018) : vec3(0.52, 0.48, 0.38); shine = 0.0; return; } // one of them's been lit before
  if (m > 4.5) { base = vec3(0.70, 0.62, 0.44) * (0.94 + 0.08 * noise(vec2(w.x * 30.0, w.y * 12.0))); shine = 0.7; tight = 30.0; glow = base * 0.035; return; }
  if (m > 3.5) { float a = noise(vec2(atan(w.x, w.z) * 4.0, w.y * 14.0)); base = mix(vec3(0.17, 0.145, 0.055), vec3(0.075, 0.060, 0.028), a); shine = 0.3; return; }
  if (m > 2.5) {                                  // whatever the big table's legs are made of
    vec3 a = abs(w); bool top = w.y > 1.037, shelf = w.y > 0.369 && w.y < 0.405 && a.z < 0.305, leg = !top && !shelf && a.x > 0.341 && a.z > 0.303, side = !top && !shelf && !leg && a.x > 0.350;
    float s = 63.0 + (top ? floor(w.z / 0.1433) : shelf ? 20.0 + floor(w.z / 0.122 + 0.5) : leg ? 40.0 + sign(w.x) + 2.0 * sign(w.z) : 50.0 + sign(w.x + w.z));
    base = stuff(top || shelf ? vec2(w.x, w.z + w.y * 0.7) : leg ? vec2(w.y, w.x + w.z) : side ? vec2(w.z, w.y) : w.xy, s); shine = 0.9; tight = 45.0; if (uKind < 0.5) base *= 0.90 + 0.20 * fract(s * 0.618); // no two slats are quite the same
    float rubbed = max(max(a.x - 0.36, a.z - 0.36) * 8.0, 0.0) * float(top); base *= 1.0 - uWear * (0.16 * smoothstep(0.55, 0.80, noise(w.xz * 9.0 + w.y * 5.0)) + 0.22 * smoothstep(0.30, 0.0, w.y)); if (uKind < 0.5) base = mix(base, base * 1.30, uWear * rubbed * noise(w.xz * 21.0));
    vec2 bolt = vec2(a.z > 0.394 ? a.x - 0.372 : a.z - 0.350, abs(w.y - 0.665) - 0.335); float l = length(bolt); if (leg && (a.z > 0.394 || a.x > 0.400)) { base *= 1.0 - 0.55 * smoothstep(0.020, 0.0145, l); if (l < 0.0145) { base = vec3(0.50, 0.49, 0.47) * (1.0 - 0.80 * smoothstep(0.0065, 0.0050, l)); metal = 0.7; } }
    if (top) { vec2 at = turn(ASKEW) * w.xz; glow = min(base, vec3(0.34)) * fire * 3.6 * strong * exp(-3.2 * length(vec2(at.x * 0.8, at.y - 0.36))) * smoothstep(0.10, 0.30, at.y); } return; // light from its mouth on the table
  }
  float f = face(w.xy / RIND), rib = pow(abs(cos(atan(w.x, w.z) * 5.0 + 0.35)), 0.55), mark = noise(w.xy * 9.0 + w.z * 5.0) * 0.6 + noise(w.xy * 34.0 + w.z * 21.0) * 0.4;
  if (m > 1.5) { float near_ = length(w.xy / RIND - vec2(0.0, -0.22)); if (skin(w) < -0.020) { base = vec3(0.10, 0.04, 0.008); glow = mix(vec3(2.5, 1.20, 0.20), vec3(0.80, 0.155, 0.008), smoothstep(0.05, 0.80, near_)) * strong; } else { base = vec3(0.62, 0.30, 0.07); glow = fire * 0.62 * strong; } shine = 0.1; return; } // the flame's low down in the middle, and the edges of the cuts are the pale flesh
  base = mix(vec3(0.23, 0.048, 0.005), vec3(0.52, 0.140, 0.013), rib) * (0.78 + 0.44 * mark); base = mix(base, vec3(0.16, 0.13, 0.03), 0.6 * smoothstep(0.42, 0.16, length(w.xz) / RIND) * step(0.0, w.y)); shine = 0.9; tight = 28.0;
  float lid = w.y - 0.215 - 0.010 * sin(atan(w.x, w.z) * 7.0); base *= 1.0 - 0.75 * smoothstep(0.0055, 0.0015, abs(lid)); glow = fire * strong * (0.20 * smoothstep(0.006, 0.001, abs(lid)) + step(0.0, w.z) * 0.16 * exp(-max(f, 0.0) * 13.0)); // the lid's been cut round, and the skin's thin beside the holes
}`;

  // A basket for waste paper, with some in it, and a ball of it that missed. One unit is how high it is. Made of: 1 basket, 2 its rim, 3 paper.
  const BIN = `
uniform vec2 uLong; uniform vec4 uBin; // how far from the wall, how far it's turned, and where the one that missed is
float folds = 0.0; vec3 way_ = vec3(0.0, 1.0, 0.0); // how deep in a fold we are, and which way is out from the middle of that ball
float crumpled(vec3 p, float r, float s) { // a sheet of paper that's been screwed up. crumple(), below, has worked out how far it reaches each way, and s is which way round it is
  float l = length(p); way_ = p / max(l, 1e-4); if (l > r * 1.45) { folds = 0.0; return l - r * 1.38; } p.xz = turn(s) * p.xz; p.yz = turn(s * 1.7) * p.yz;
  vec4 c = textureLod(uArt, vec2(atan(p.z, p.x) / 6.28319 + 0.5, acos(clamp(p.y / l, -1.0, 1.0)) / 3.14159), 0.0); folds = 1.0 - c.g; return (l - r * mix(0.55, 1.40, c.r)) * 0.42;
}
float heap(vec3 q, vec3 p) { // the ones in the basket, and the one on the floor
  float d = crumpled(q - vec3(0.13, 0.90, 0.10), 0.170, 1.0), f = folds, e = crumpled(q - vec3(-0.17, 0.87, 0.06), 0.160, 2.4); vec3 o = q - vec3(0.13, 0.90, 0.10); if (e < d) { d = e; f = folds; o = way_; }
  e = crumpled(q - vec3(0.02, 0.86, -0.19), 0.165, 4.1); if (e < d) { d = e; f = folds; o = way_; } e = crumpled(p - vec3(uBin.z, 0.150, uBin.w), 0.155, 5.6); if (e < d) { d = e; f = folds; o = way_; o.xz = turn(uBin.y) * o.xz; } way_ = normalize(o); folds = f; return d;
}
vec2 map(vec3 p) {
  vec3 q = p - vec3(0.0, 0.0, uBin.x); q.xz = turn(uBin.y) * q.xz / uLong; loc = q; float l = length(q.xz), y = clamp(q.y, 0.0, 1.0), wide = mix(0.300, 0.395, y), a = atan(q.z, q.x);
  float side = max((abs(l - wide) - 0.016 - 0.007 * cos(a * 28.0) * cos(floor(y * 17.0) * 3.14159)) * 0.75, max(-q.y, q.y - 0.965)); side = min(side, max(l - 0.30, abs(q.y - 0.03) - 0.02));
  vec2 r = both(vec2(side, 1.0), vec2(length(vec2(l - 0.395, q.y - 0.965)) - 0.030, 2.0));
  return both(r, vec2(heap(q, p), 3.0)) * vec2(min(1.0, min(uLong.x, uLong.y)), 1.0);
}
void paint(float m, vec3 w, vec3 n) {
  if (m > 2.5) { // plain white paper, with the light lost down between the folds
    vec3 p = w; p.xz = turn(-uBin.y) * p.xz; heap(w, p + vec3(0.0, 0.0, uBin.x)); float in_ = clamp(folds, 0.0, 1.0); n.xz = turn(uBin.y) * n.xz; in_ = max(in_, 0.80 * smoothstep(0.55, 0.15, dot(n, way_))); // where it's steep, that's no edge of a slab but the shadow under a sheet
    base = mix(vec3(0.90, 0.895, 0.875), vec3(0.89, 0.85, 0.75), uWear * 0.5) * mix(1.0, 0.13, in_ * in_ * (3.0 - 2.0 * in_)); shine = 0.04; return;
  }
  float a = atan(w.z, w.x), row = floor(w.y * 17.0), t = fract(w.y * 17.0), v = noise(vec2(a * 9.0 + row * 7.3, row)); base = mix(vec3(0.42, 0.270, 0.120), vec3(0.265, 0.150, 0.060), v) * (0.55 + 0.45 * sin(t * 3.14159)); shine = 0.35;
  if (m < 1.5) base *= 0.72 + 0.28 * cos(a * 28.0) * cos(row * 3.14159); else base = vec3(0.34, 0.205, 0.088) * (0.75 + 0.25 * sin(a * 60.0 + w.y * 90.0));
  if (length(w.xz) < mix(0.300, 0.395, w.y) - 0.01 && m < 1.5) base *= 0.35; // dark inside
  base = mix(base, base * vec3(0.62, 0.58, 0.55), uWear * smoothstep(0.45, 0.75, rough(vec2(a * 2.0, w.y * 3.0) + 3.0))); base = mix(base, vec3(0.50, 0.40, 0.25), uWear * 0.5 * smoothstep(0.72, 0.85, rough(vec2(a * 9.0, w.y * 15.0))));
}`;

  // The box that the game on the table came out of, stood on the floor and leaning back against the wall. One unit is half its width.
  const CRATE = `
uniform vec3 uFoot, uBoxSide; uniform mat3 uBoxWay; uniform float uDeep_; uniform sampler2D uFront; // the middle of the bottom edge of its back, its colour, which way it faces and half how deep it is
vec2 map(vec3 p) {
  vec3 q = (p - uFoot) * uBoxWay - vec3(0.0, 1.0, uDeep_); loc = q; float lid = uDeep_ * 0.58; // the lid comes most of the way down over the bottom half
  return vec2(min(block(q + vec3(0.0, 0.0, uDeep_ - lid), vec3(0.975, 0.975, lid), 0.012), block(q - vec3(0.0, 0.0, uDeep_ - lid), vec3(1.0, 1.0, lid), 0.014)), 1.0);
}
void paint(float m, vec3 w, vec3 n) {
  if (w.z > uDeep_ - 0.012) { vec2 uv = vec2(0.5 + w.x * 0.5, 0.5 - w.y * 0.5); base = pow(textureLod(uFront, clamp(uv, 0.002, 0.998), max(0.0, log2(512.0 * length(gaze) / (uPx * 100.0 * uLens)))).rgb, vec3(2.2)); shine = 0.55; return; }
  float d = (w.z + uDeep_) / (2.0 * uDeep_); shine = 0.5; base = uBoxSide * (d < 0.42 ? 0.72 : 1.0);
  base = mix(base, base + 0.10, smoothstep(0.96, 1.0, d) * 0.7); base = mix(base, vec3(0.50, 0.40, 0.26), uWear * smoothstep(0.62, 0.80, noise(vec2(w.x + w.y, w.y - w.x) * vec2(9.0, 6.0))) * smoothstep(0.93, 1.0, d) * 0.7);
}`;

  // The boxes that the games were delivered in, piled up in the corner by the window and never thrown away. One unit is half a metre: x is along the wall, and nought is where the pile starts.
  // Made of: 1 to 5 the boxes, the last of them left open, and 6 one that's been flattened and stood behind the rest.
  const CARTONS = `
uniform vec4 uPile[6], uSlip; uniform vec3 uPileBy[6], uPileOn[6]; uniform vec4 uSlipBy; uniform float uAway; uniform sampler2D uLabels; // where the middle of each is and how it's turned, half its size, and what's stuck or printed on its front, its right side and its top. uAway: how far the pile is off the wall. uSlip: where a bit of paper comes out from under one of them, and which way (see diary.js). uSlipBy: half its width, how far it goes along the top of the one below and how much of it hangs down the front, and it's nothing across when it isn't there; and how far that end's been lifted
vec2 map(vec3 p) {
  vec2 r = vec2(9.0, 0.0); loc = p; p.z -= uAway;
  for (int i = 0; i < 6; i++) {
    vec3 q = p - uPile[i].xyz, b = uPileBy[i]; if (i == 5) q.yz = turn(-0.10) * q.yz; q.xz = turn(uPile[i].w) * q.xz; float d = block(q, b, 0.010);
    if (i == 4 && d < 0.6) { // its flaps are folded out
      d = max(d, -block(q - vec3(0.0, 0.10, 0.0), b - vec3(0.014, 0.0, 0.014), 0.004));
      vec3 e = vec3(q.x, q.y - b.y, abs(q.z) - b.z); e.zy = turn(q.z > 0.0 ? 0.62 : -0.35) * e.zy; d = min(d, block(e - vec3(0.0, 0.0, b.z * 0.92), vec3(b.x - 0.006, 0.007, b.z * 0.92), 0.004));
      e = vec3(abs(q.x) - b.x, q.y - b.y, q.z); e.xy = turn(q.x > 0.0 ? 0.95 : 0.40) * e.xy; d = min(d, block(e - vec3(b.z * 0.92, 0.0, 0.0), vec3(b.z * 0.92, 0.007, b.z - 0.006), 0.004)) * 0.9;
    }
    if (d < r.x) { r = vec2(d, float(i) + 1.0); loc = q; }
  }
  if (uSlipBy.x > 0.0) { vec3 q = p - uSlip.xyz; q.xz = turn(uSlip.w) * q.xz; float e = uSlipBy.y, l = uSlipBy.z; vec2 g = vec2(cos(0.98 + uSlipBy.w), sin(0.98 + uSlipBy.w)); vec3 v = vec3(q.x, (q.z - e) * g.y + q.y * g.x, (q.z - e) * g.x - q.y * g.y - 0.5 * l); v.y -= 1.6 * v.z * v.z; float d = block(q - vec3(0.0, 0.0, 0.5 * e - 0.05), vec3(uSlipBy.x, 0.003, 0.5 * e + 0.05), 0.001), f = block(v, vec3(uSlipBy.x, 0.003, 0.5 * l), 0.001) * 0.85; if (min(d, f) < r.x) { r = vec2(min(d, f), 7.0); loc = vec3(q.x, 0.0, f < d ? 0.5 * l - v.z : l + e - q.z); } }
  return r;
}
void stick(float which, vec2 at) { // one of the pictures from labels(), with \`at\` from -1 to 1 across it
  if (which < 0.0 || max(abs(at.x), abs(at.y)) > 1.0) return; vec2 uv = (vec2(mod(which, 2.0), floor(which / 2.0)) + 0.5 + vec2(at.x, -at.y) * 0.496) * vec2(0.5, 0.33333);
  vec4 k = textureLod(uLabels, uv, max(0.0, log2(512.0 / 0.52 * length(gaze) / (uPx * 100.0 * uLens)) - 0.4)); base = base * (1.0 - k.a) + pow(k.rgb / max(k.a, 0.004), vec3(2.2)) * k.a * 0.86; shine = mix(shine, 0.35, k.a);
}
void paint(float m, vec3 w, vec3 n) {
  if (m > 6.5) { base = vec3(0.70, 0.62, 0.45) * (0.90 + 0.14 * noise(w.xz * 60.0)); shine = 0.05; tight = 12.0; vec2 at = vec2(0.5 + 0.5 * w.x / uSlipBy.x, w.z * 0.5 / uSlipBy.x); if (at.y < 1.0) { vec4 k = textureLod(uLabels, vec2(at.x * 0.5, 1.0 - at.y * 0.33333), max(0.0, log2(256.0 / uSlipBy.x * length(gaze) / (uPx * 100.0 * uLens)) - 0.8)); base = base * (1.0 - k.a) + pow(k.rgb / max(k.a, 0.004), vec3(2.2)) * k.a; } return; } // w.z: how far it is from its end
  int i = int(m - 0.5); vec3 b = uPileBy[i], on = uPileOn[i], s = abs(w) - b; float id = m * 7.3, big = length(gaze) / (uPx * 100.0 * uLens); // big: how much of it there is to a dot
  bool top = s.y > s.x && s.y > s.z, side = !top && s.x > s.z; vec2 at = top ? w.xz : side ? vec2(-w.z, w.y) : w.xy, half_ = top ? b.xz : side ? b.zy : b.xy; if (side && w.x < 0.0) at.x = -at.x;
  base = mix(vec3(0.49, 0.312, 0.160), vec3(0.57, 0.380, 0.205), h11(id)) * (0.88 + 0.20 * fbm(at * vec2(9.0, 5.0) + id) + 0.06 * noise(at * 190.0)); shine = 0.08; tight = 14.0;
  base *= 1.0 - 0.10 * smoothstep(0.012, 0.004, big) * (0.5 + 0.5 * cos(at.x * 420.0)); // the ridges inside it show through
  float edge = min(half_.x - abs(at.x), half_.y - abs(at.y)); base = mix(base, base * 1.22 + 0.02, smoothstep(0.022, 0.004, edge) * (0.4 + 0.6 * noise(at * 34.0 + id))); // rubbed pale along the folds
  base *= 1.0 - uWear * 0.34 * smoothstep(0.62, 0.80, fbm(at * 3.4 + id * 2.0)); base *= 1.0 - uWear * 0.30 * smoothstep(0.010, 0.0, abs(at.x * 0.55 + at.y - 0.55 * half_.x * (h11(id + 2.0) - 0.2) - 0.03 * noise(at * 7.0)) ) * step(0.0, at.x); // marks, and a crease
  if (i == 5) { base *= 1.0 - 0.45 * smoothstep(0.012, 0.003, min(abs(abs(at.x) - half_.x * 0.52), abs(at.y - half_.y * 0.50))); return; } // where it used to fold
  if (i == 4 && (w.y > b.y - 0.02 || max(s.x, s.z) > 0.002 || s.x < -0.012 && s.z < -0.012 && !top)) { base *= w.y > b.y - 0.02 || max(s.x, s.z) > 0.002 ? 1.05 : 0.30 + 0.70 * smoothstep(-b.y, b.y, w.y); return; } // the flaps, and inside
  float tape = top ? abs(w.z) : side && w.y > b.y - 0.17 - 0.012 * noise(vec2(w.z * 60.0, id)) ? abs(w.z) : 1.0;
  if (top) base *= 1.0 - 0.6 * smoothstep(0.005, 0.001, abs(w.z));
  if (tape < 0.052 && i != 4) { base = mix(base, vec3(0.42, 0.235, 0.085) * (0.90 + 0.16 * noise(vec2(at.x * 5.0, at.y * 60.0))), 0.72); shine = 0.9; tight = 30.0; }
  float which = top ? on.z : side ? (w.x > 0.0 ? on.y : -1.0) : w.z > 0.0 ? on.x : -1.0; vec2 to = vec2(h11(id + 4.0) - 0.5, h11(id + 9.0) - 0.5) * 0.10; stick(which, (at - to) / min(0.27, min(half_.x, half_.y) * 0.86));
}`;
  const pile = (how, [kx, kz] = [1, 1]) => pile_(how).map(([[x, y, z, a], [w, h, d], on]) => { const c = Math.cos(a), s = Math.sin(a); return [[x * kx, y, z * kz, a], [w * Math.hypot(kx * c, kz * s), h, d * Math.hypot(kx * s, kz * c)], on]; }); // kx and kz: how much further they reach along the wall and out from it than usual
  const pile_ = ([a, b, c, d, e, f]) => [ // [its middle, how it's turned], half its size, and which of the labels are on it
    [[0.50, 0.37, 0.47, -0.05 + a * 0.04], [0.46, 0.37, 0.38], [1, 3, -1]], [[0.46 + b * 0.03, 0.99, 0.43, 0.16 + b * 0.10], [0.37, 0.25, 0.31], [0, 1, -1]], [[0.50 + c * 0.06, 1.37, 0.42, -0.30 + c * 0.22], [0.23, 0.13, 0.17], [1, -1, 0]],
    [[1.58, 0.55, 0.52 + d * 0.04, 0.05 + d * 0.04], [0.52, 0.55, 0.44], [3, 1, -1]], [[1.60 + e * 0.05, 1.41, 0.50, -0.12 + e * 0.08], [0.42, 0.31, 0.34], [2, 0, -1]], [[0.92 + f * 0.05, 0.93, 0.115, 0], [0.60, 0.93, 0.010], [-1, -1, -1]]];
  function slip(how, long) { // where that bit of paper is: it comes out from under the front of the open one, and its end hangs over the one below. As uSlip and uSlipBy
    const all = pile(how, long), [[x, y, z, a], [w, h, d]] = all[4], [[x3, , z3, a3], [, , d3]] = all[3], p = -0.66 * w, c = Math.cos(a), s = Math.sin(a), X = x + p * c + d * s, Z = z - p * s + d * c, way = a + 0.20;
    const ledge = (d3 - (X - x3) * Math.sin(a3) - (Z - z3) * Math.cos(a3)) / Math.cos(way - a3); return [[X, y - h + 0.004, Z, way], [0.11, Math.max(0.03, ledge + 0.012), 0.11]];
  }
  function labels() { // two labels and two things that are printed on the cardboard, two to a row, and under them what's written on the end of the bit of paper
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 1536; const INK = '#2b211a', HAND = '"Segoe Print", "Ink Free", cursive', FONT = 'Bahnschrift, "Segoe UI", sans-serif', at = (i, draw) => { x.save(); x.translate(i % 2 * 512, (i >> 1) * 512); draw(); x.restore(); };
    const text = (t, a, b, font, fill = INK, align = 'left') => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(t, a, b); };
    const stamp = (a, b, w, h, colour, price, draw, tilt = 0) => { x.save(); x.translate(a, b); x.rotate(tilt); x.shadowColor = '#0006'; x.shadowBlur = 5; x.fillStyle = '#f8f3e6'; x.fillRect(0, 0, w, h); x.shadowColor = 'transparent'; x.globalCompositeOperation = 'destination-out'; const nick = (p, q) => { x.beginPath(); x.arc(p, q, 2.6, 0, 7); x.fill(); }; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#cdbfa6'; for (let p = 5; p < w; p += 9) { nick(p, 0); nick(p, h); } for (let q = 5; q < h; q += 9) { nick(0, q); nick(w, q); }
      x.fillStyle = colour; x.fillRect(7, 7, w - 14, h - 14); x.save(); x.translate(w / 2, h / 2 - 4); x.fillStyle = x.strokeStyle = '#fbf6ea'; draw(); x.restore(); text(price, w - 12, h - 18, `700 15px ${FONT}`, '#fbf6ea', 'right'); x.restore(); };
    const die = () => { x.save(); x.rotate(0.2); x.beginPath(); x.roundRect(-18, -18, 36, 36, 7); x.fill(); x.fillStyle = '#7a1c1c'; for (const [a, b] of [[-9, -9], [9, 9], [0, 0], [9, -9], [-9, 9]]) { x.beginPath(); x.arc(a, b, 3.6, 0, 7); x.fill(); } x.restore(); }, piece = t => () => { x.font = '46px "Segoe UI Symbol", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 2); };
    const postmark = (a, b) => { x.save(); x.translate(a, b); x.rotate(-0.12); x.strokeStyle = '#1d1d24b0'; x.fillStyle = '#1d1d24b0'; x.lineWidth = 3; for (const r of [38, 26]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.font = `700 12px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('6 DEC', 0, 0); for (let i = 0; i < 5; i++) { x.beginPath(); for (let k = 0; k <= 24; k++) x.lineTo(42 + k * 6, -24 + i * 12 + 4 * Math.sin(k * 0.8)); x.stroke(); } x.restore(); };
    const paper = (a, b, w, h, fill) => { x.save(); x.shadowColor = '#0007'; x.shadowBlur = 8; x.fillStyle = fill; x.fillRect(a, b, w, h); x.restore(); };
    at(0, () => { // a white one, written by hand
      paper(14, 70, 484, 372, '#f3ecdb'); stamp(300, 86, 84, 100, '#a8322b', '2nd', die, -0.03); stamp(394, 82, 84, 100, '#27538c', '66p', piece('♞'), 0.05); postmark(292, 130); text('FROM: DICE & BOARD CO.', 34, 100, `600 17px ${FONT}`); x.fillStyle = '#a8322b'; x.fillRect(34, 116, 200, 4);
      ['Winnie', 'The Game Shed', 'Bottom of the Garden', 'Uffington  DB6 6SX'].forEach((t, i) => { x.save(); x.translate(34 + i * 3, 214 + i * 57); x.rotate(-0.015); text(t, 0, 0, `700 ${i ? 34 : 44}px ${HAND}`, '#1b2550'); x.restore(); }); });
    at(1, () => { // this way up
      x.strokeStyle = x.fillStyle = '#3a1712'; x.lineWidth = 9; x.strokeRect(40, 60, 432, 392); for (const a of [140, 372]) { x.beginPath(); x.moveTo(a, 92); x.lineTo(a + 62, 172); x.lineTo(a + 24, 172); x.lineTo(a + 24, 290); x.lineTo(a - 24, 290); x.lineTo(a - 24, 172); x.lineTo(a - 62, 172); x.fill(); } x.fillRect(74, 304, 364, 10);
      text('THIS WAY UP', 256, 350, `800 50px ${FONT}`, '#3a1712', 'center'); text('FRAGILE', 256, 412, `800 60px ${FONT}`, '#3a1712', 'center'); });
    at(2, () => { // one that's come by air
      paper(20, 100, 472, 312, '#e9dcc0'); x.save(); x.beginPath(); x.rect(20, 100, 472, 312); x.rect(38, 118, 436, 276); x.clip('evenodd'); for (let i = -14; i < 34; i++) { x.fillStyle = ['#b5342e', '#f1e9d8', '#2a4f8d', '#f1e9d8'][(i + 16) % 4]; x.beginPath(); x.moveTo(20 + i * 24, 100); x.lineTo(44 + i * 24, 100); x.lineTo(-268 + 312 + i * 24 - 120, 412); x.lineTo(-292 + 312 + i * 24 - 120, 412); x.fill(); } x.restore();
      stamp(376, 126, 86, 102, '#2f6b46', '£1.20', piece('♛'), -0.04); postmark(330, 176); text('BY AIR', 56, 144, `800 24px ${FONT}`, '#2a4f8d'); ['Winnie,', 'The Game Shed,', 'Uffington'].forEach((t, i) => text(t, 62 + i * 6, 214 + i * 60, `700 38px ${HAND}`, '#241d18')); });
    at(3, () => { // what's in it
      x.strokeStyle = x.fillStyle = '#26323f'; x.lineWidth = 8; x.beginPath(); x.roundRect(156, 60, 200, 200, 34); x.stroke(); for (const [a, b] of [[206, 110], [306, 110], [206, 160], [306, 160], [206, 210], [306, 210]]) { x.beginPath(); x.arc(a, b, 17, 0, 7); x.fill(); } text('BOARD GAMES', 256, 316, `800 58px ${FONT}`, '#26323f', 'center'); text('KEEP DRY   ·   6 PIECES', 256, 376, `600 31px ${FONT}`, '#26323f', 'center'); x.fillRect(66, 410, 380, 7); });
    at(4, () => { x.fillStyle = 'rgba(70, 96, 140, .45)'; for (const b of [150, 290, 430]) x.fillRect(0, b, 512, 4); for (const [t, a, b, r] of [['it found me.', 30, 120, -0.02], ['It’s coming', 40, 262, -0.03], ['back.', 52, 398, -0.012]]) { x.save(); x.translate(a, b); x.rotate(r); text(t, 0, 0, `700 ${b < 200 ? 56 : 66}px "Segoe Script", "Ink Free", "Bradley Hand ITC", cursive`, '#1c2340'); x.restore(); } }); // the last of the page in diary.js
    return c;
  }

  // The clock on the wall, which tells the right time. One unit is half its width. Made of: 1 its wooden rim, 2 the face.
  const CLOCK = `
uniform vec2 uTime, uLong; // which way the hands point, and how wide and tall it is beside its usual size
vec2 map(vec3 p) { p.xy /= uLong; loc = p; float r = length(p.xy); return vec2(min(1.0, min(uLong.x, uLong.y)), 1.0) * both(vec2(plate(abs(r - 0.905) - 0.095, p.z - 0.11, 0.11, 0.060), 1.0), vec2(plate(r - 0.84, p.z - 0.055, 0.055, 0.004), 2.0)); }
float hand(vec2 p, float a, float l, float w, float soft) { // it tapers to a point, with a stub on the other side of the middle
  vec2 q = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); float t = clamp((q.y + 0.13) / (l + 0.13), 0.0, 1.0), d = length(vec2(q.x, q.y - clamp(q.y, -0.13, l))) - w * (1.0 - 0.72 * t);
  return smoothstep(soft, -soft, d);
}
void paint(float m, vec3 w, vec3 n) {
  if (m < 1.5) { // dark wood that's been knocked and handled
    float a = atan(w.y, w.x); base = timber(vec2(a * 1.3, (length(w.xy) - 0.9) * 2.6 + w.z), 17.0, vec3(0.235, 0.118, 0.052), vec3(0.092, 0.040, 0.017)).rgb; shine = 1.0; tight = 45.0;
    float off = uWear * smoothstep(0.62, 0.76, rough(w.xy * 9.0 + w.z * 14.0) * 0.55 + rough(w.xy * 31.0) * 0.45 + 0.05); base = mix(base * (1.0 - 0.25 * uWear * rough(w.xy * 4.0)), vec3(0.30, 0.20, 0.115), off * 0.75); shine *= 1.0 - off; return;
  }
  float px = (uSideOn ? uCorner - uCam.x : uCam.z) / (uAt.z * uPx * 100.0 * uLens), k = 0.012 + px * 0.7; vec2 s = w.xy + vec2(-0.022, 0.032); base = art(vec2(0.5 + w.x / 1.68, 0.5 - w.y / 1.68), 512.0 / 1.68); shine = 0.0;
  base *= 1.0 - 0.45 * max(hand(s, uTime.x, 0.42, 0.040, k + 0.02), hand(s, uTime.y, 0.66, 0.032, k + 0.02)); base = mix(base, vec3(0.012, 0.011, 0.012), max(max(hand(w.xy, uTime.x, 0.42, 0.040, px * 0.8), hand(w.xy, uTime.y, 0.66, 0.032, px * 0.8)), smoothstep(px, -px, length(w.xy) - 0.055)));
  base *= 0.55 + 0.45 * smoothstep(0.84, 0.70, length(w.xy)); float c = w.x * 0.8 + w.y * 0.6; // the rim shades it, and the glass over it catches the light
  glow = mix(vec3(0.050, 0.054, 0.060), vec3(0.046, 0.030, 0.015), uEve) * uMoonlit * (smoothstep(0.10, 0.16, c) * smoothstep(0.44, 0.38, c) + 0.6 * smoothstep(0.48, 0.52, c) * smoothstep(0.60, 0.56, c)) * (1.0 - 0.5 * uWear * rough(w.xy * 7.0));
}`;

  // A lamp with an enamelled tin shade, hung from the roof by its flex. One unit is half its width, and y starts at the shade's rim.
  // Made of: 1 the shade, 2 the bulb, 3 the fitting, 4 the flex.
  const LAMP = `
uniform vec2 uLong;
uniform vec3 uHang;           // how far out from the wall it hangs, and how far it's tipped
uniform vec3 uBulb;           // where the bulb is in the picture, and how big the shade is there
vec2 map(vec3 p) {
  p.z -= uHang.x; p.y -= 6.0; p.xy = turn(uHang.y) * p.xy; p.zy = turn(uHang.z) * p.zy; p.y += 6.0; p.xz /= mix(uLong, vec2(1.0), smoothstep(0.75, 0.95, p.y)); loc = p; vec2 q = vec2(length(p.xz), p.y); // its flex is as thick as ever
  float t = clamp((q.x - 0.17) / 0.81, 0.0, 1.0), y = 0.66 * (1.0 - t * t * (1.55 - 0.55 * t)) + 0.01, shell = max(abs(q.y - y) * 0.60 - 0.012, max(q.x - 0.985, 0.16 - q.x)); // a bell, spun out of sheet metal
  shell = min(shell, length(vec2(q.x - 0.985, q.y - 0.012)) - 0.026);
  vec2 r = vec2(shell, 1.0); r = both(r, vec2(max(length(vec3(p.x, p.y - 0.10, p.z)) - 0.235, -99.0), 2.0));
  r = both(r, vec2(min(plate(q.x - 0.165, p.y - 0.76, 0.15, 0.05), plate(q.x - 0.10, p.y - 0.40, 0.24, 0.03)), 3.0));
  return both(r, vec2(max(q.x - 0.030, 0.8 - p.y), 4.0)) * vec2(min(1.0, min(uLong.x, uLong.y)) * (uLong == vec2(1.0) ? 1.0 : 0.8), 1.0);
}
void paint(float m, vec3 w, vec3 n) {
  if (m > 3.5) { base = vec3(0.075, 0.050, 0.036) * (0.7 + 0.5 * step(0.5, fract(w.y * 9.0 + atan(w.z, w.x) * 0.32))); shine = 0.1; return; } // twisted, and covered in cloth
  if (m > 2.5) { base = vec3(0.020, 0.018, 0.017); shine = 0.9; glow = vec3(0.10, 0.045, 0.012) * uBurn * smoothstep(0.60, 0.20, w.y); return; }
  if (m > 1.5) { base = vec3(0.62, 0.60, 0.55); shine = 1.4; tight = 80.0; glow = mix(vec3(0.05) * uMoonlit, vec3(5.2, 3.7, 1.9), uBurn); return; }
  bool in_ = dot(n.xz, w.xz) < 0.0 || n.y < -0.3; float r = length(w.xz), chip = uWear * smoothstep(0.66, 0.74, rough(w.xz * 6.0 + w.y * 5.0) * 0.55 + rough(w.xz * 21.0 + 7.0) * 0.45 + 0.13 * smoothstep(0.80, 1.0, r));
  base = in_ ? vec3(0.66, 0.63, 0.55) : vec3(0.020, 0.088, 0.064); shine = 1.3; tight = 55.0; base *= 1.0 - 0.45 * uWear * smoothstep(0.35, 0.75, rough(w.xz * 2.1 + 9.0)) * (in_ ? 0.5 : 1.0);
  base = mix(base, mix(vec3(0.012), vec3(0.14, 0.052, 0.018), rough(w.xz * 33.0)), chip); shine *= 1.0 - chip;
  if (in_) glow = base * vec3(2.6, 1.55, 0.66) * uBurn * (1.0 - 0.45 * r); else glow = vec3(0.012, 0.010, 0.003) * uBurn;
}`;
  const LAMPLIGHT = LOOK.replace('l = lampWay(w), day', 'l = normalize(vec3(0.40, -0.72, 0.86)), day').replace('  o = s * 0.25;', `  o = s * 0.25; float d = length(vP - uBulb.xy) / uBulb.z; vec2 fade = smoothstep(vec2(3.4, 2.6), vec2(1.6, 1.0), abs(vP - uBulb.xy) / uBulb.z);
  o.rgb += vec3(1.0, 0.62, 0.27) * uBurn * mix(0.45, 1.0, uNight) * step(uCut, 0.0) * fade.x * fade.y * (0.42 * exp(-d * 2.6) + 0.14 * exp(-d * 0.9)); // the glow round it`).replace('for (int i = 0; i < 4; i++) s +=', 'if (abs(vP.x - uBulb.x) < 1.25 * uBulb.z && vP.y - uBulb.y < 0.6 * uBulb.z) for (int i = 0; i < 4; i++) s +=');

  // What's laid on top of the table: a game of klondike, which is yours if you've one going. `game` is as in klondike-rules.js, and without one there's nothing,
  // as closeup.js does the cards when we're sitting at the table. The box they came in stays on the windowsill.
  function patience(game, back, worn = true) {
    const S = 1704, c = document.createElement('canvas'), x = c.getContext('2d'), u = S / 2 / LAID, { W, H } = Cards; c.width = c.height = S; x.scale(u, u); x.translate(LAID, LAID); // the table's own units, from its middle
    const put = ([px, py], k, up) => { const [a, dx, dy] = Cards.lean(k, game.sheet); x.save(); x.translate(px + dx, py + dy); x.rotate(a); x.save(); x.shadowColor = 'rgba(0, 8, 4, .6)'; x.shadowBlur = 0.016 * u; x.shadowOffsetX = -0.006 * u; x.shadowOffsetY = 0.004 * u; Cards.outline(x); x.fillStyle = Cards.EDGE; x.fill(); x.restore(); up ? Cards.front(x, Cards.face(k, game)) : Cards.back(x, back); if (worn) Cards.use(x, up ? Cards.face(k, game) : Cards.backOf(k, game.sheet)); x.strokeStyle = 'rgba(40, 30, 20, .35)'; x.lineWidth = 0.0022; Cards.outline(x); x.stroke(); x.restore(); };
    if (game) {
      const on = Cards.laid(game); game.piles.forEach((l, i) => { const at = on.pile(i, l.length, game.down[i]); l.forEach((k, j) => put(at[j], k, j >= game.down[i])); });
      game.homes.forEach((l, i) => { if (l.length) put(on.home(i), l.at(-1), true); }); game.cells?.forEach((l, i) => { if (l.length) put(on.free(i), l[0], true); }); const n = Math.min(3, game.waste.length); game.waste.slice(-n).forEach((k, i) => put([on.waste[0] + i * on.fan, on.waste[1]], k, true));
      game.stock.forEach((k, i) => { if (i === game.stock.length - 1 || on.slid(i) !== on.slid(i + 1)) put([on.stock[0] + on.slid(i), on.stock[1]], k, false); }); // the top of the pack: it's a block of its own in the room
    }
    return c;
  }
  function lid(c, back) { const x = c.getContext('2d'); x.setTransform(c.width / 0.226, 0, 0, c.height / 0.316, c.width / 2, c.height / 2); boxTop(x, back, false); } // the same, for the one on the windowsill, which doesn't say what it is
  function sheet(x, w, h) { // the pad's top sheet, squared, with a game of Dots and Boxes just begun
    const r = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(77), j = k => (r() - 0.5) * k, u = w / 6.2, at = (a, b) => [u * (0.85 + a * 1.5) + j(2), h * 0.17 + b * u * 1.5 + j(2)]; x.fillStyle = '#f3ecd8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6f9ac44d'; x.lineWidth = 1; x.beginPath(); for (let i = u / 2; i < w; i += u / 2) { x.moveTo(i, 0); x.lineTo(i, h); } for (let i = u / 2; i < h; i += u / 2) { x.moveTo(0, i); x.lineTo(w, i); } x.stroke();
    x.fillStyle = '#5d5348'; x.fillRect(0, 0, w, h * 0.035); const P = [0, 1, 2, 3, 4].map(b => [0, 1, 2, 3].map(a => at(a, b))), line = (a, b, c, d, hex) => { x.strokeStyle = hex; x.lineWidth = w / 48; x.lineCap = 'round'; x.beginPath(); x.moveTo(...P[b][a]); x.lineTo(...P[d][c]); x.stroke(); }, B = '#2a55a8', R = '#b52a25'; // its bound edge's at the top
    for (const l of [[0, 0, 1, 0, B], [1, 0, 1, 1, R], [0, 1, 1, 1, B], [0, 0, 0, 1, R], [1, 1, 2, 1, B], [2, 2, 3, 2, R], [2, 2, 2, 3, B], [0, 3, 1, 3, R], [3, 0, 3, 1, B], [1, 3, 1, 4, B]]) line(...l); x.globalAlpha = 0.16; x.fillStyle = B; x.fillRect(P[0][0][0], P[0][0][1], u * 1.5, u * 1.5); x.globalAlpha = 1;
    x.fillStyle = '#26282d'; for (const row of P) for (const p of row) { x.beginPath(); x.arc(...p, w / 38, 0, 7); x.fill(); }
  }
  function onSill(c, back) { // what's on the front of the things leaning on the windowsill, side by side
    const l = document.createElement('canvas'); l.width = c.width / 2; l.height = c.height; lid(l, back); const x = c.getContext('2d'); x.drawImage(l, 0, 0); x.translate(c.width / 2, 0); sheet(x, c.width / 2, c.height);
  }
  function boxTop(x, back, words = true) {
    Cards.outline(x, 0.226, 0.316, 0.004); x.fillStyle = back; x.fill(); x.strokeStyle = '#ead9b5'; x.lineWidth = 0.004; Cards.outline(x, 0.196, 0.286, 0.010); x.stroke(); Cards.suit(x, 0, 0, -0.006, 0.105); if (!words) return; x.fillStyle = '#ead9b5'; x.textAlign = 'center'; x.scale(0.001, 0.001); x.font = '700 34px Georgia, serif'; x.fillText('PLAYING', 0, -85); x.fillText('CARDS', 0, 105);
  }
  function dealt() { // somebody's game, left half done
    const pack = Cards.shuffled(), piles = [0, 1, 2, 3, 4, 5, 6].map(i => pack.splice(0, i + 1)), waste = pack.splice(0, Math.floor(any(0, 4))); return { piles, down: piles.map((_, i) => i), homes: [[], [], [], []], waste, stock: pack, sheet: 1 + Math.floor(any(0, 1e5)) };
  }

  // The dartboard's face. It's laid out like a tournament board, 1496 across: thin wires, a black surround with the maker's name on it, and round the edge a ring of white
  // wire that the numbers are fixed to. The top half's numbers read from the middle outwards, and the bottom half's are the other way up, so that none of them's upside down.
  const LETTERS = { // the maker's name, in strokes. How wide each is, how thick, and its lines: M to, L line, Q curve. The A has a bar of its own as well, which is thinner
    W: [1.29, 0.32, 'M.16 0L.16 .60Q.16 .84 .4025 .84Q.645 .84 .645 .60L.645 .04M.645 .60Q.645 .84 .8875 .84Q1.13 .84 1.13 .60L1.13 0'], I: [0.32, 0.32, 'M.16 0L.16 1'],
    M: [1.29, 0.32, 'M.16 1L.16 .40Q.16 .145 .4025 .145Q.645 .145 .645 .40L.645 .97M.645 .40Q.645 .145 .8875 .145Q1.13 .145 1.13 .40L1.13 1'], A: [0.92, 0.32, 'M.16 1L.16 .47Q.16 .13 .46 .13Q.76 .13 .76 .47L.76 1', 0.25, 'M.16 .645L.76 .645'], U: [0.88, 0.32, 'M.16 0L.16 .56Q.16 .84 .44 .84Q.72 .84 .72 .56L.72 0'],
    N: [0.86, 0.32, 'M.16 1L.16 .45Q.16 .15 .43 .15Q.70 .15 .70 .45L.70 1'], E: [0.80, 0.25, 'M.80 .125L.43 .125Q.125 .125 .125 .5Q.125 .875 .43 .875L.80 .875M.13 .5L.74 .5'],
  };
  const MAKER = ['WIN', 'NIE'];
  const FIGURES = ['M.32 .02Q.04 .02 .04 .5Q.04 .98 .32 .98Q.60 .98 .60 .5Q.60 .02 .32 .02', 'M.02 .24L.24 .02L.24 .98', 'M.05 .26Q.06 .02 .32 .02Q.58 .02 .58 .27Q.58 .46 .30 .70L.03 .98L.62 .98', 'M.05 .03L.56 .03L.27 .39Q.60 .38 .60 .68Q.60 .98 .30 .98Q.08 .98 .03 .80', 'M.46 .98L.46 .02L.02 .68L.64 .68', 'M.56 .03L.12 .03L.07 .44Q.18 .35 .32 .35Q.60 .36 .60 .66Q.60 .98 .30 .98Q.10 .98 .04 .82', 'M.48 .02Q.04 .28 .04 .67Q.04 .98 .32 .98Q.60 .98 .60 .68Q.60 .40 .33 .40Q.10 .40 .05 .62', 'M.03 .03L.60 .03L.22 .98', 'M.32 .45Q.08 .44 .08 .23Q.08 .02 .32 .02Q.56 .02 .56 .23Q.56 .44 .32 .45Q.03 .46 .03 .72Q.03 .98 .32 .98Q.61 .98 .61 .72Q.61 .46 .32 .45', 'M.16 .98Q.60 .72 .60 .33Q.60 .02 .32 .02Q.04 .02 .04 .32Q.04 .60 .31 .60Q.54 .60 .59 .38'], NARROW = [0.64, 0.28, 0.64, 0.64, 0.66, 0.64, 0.64, 0.62, 0.64, 0.64];
  function art(worn, size = 1024) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), k = size / 1496, px = 748 / 0.95, step = Math.PI / 10; c.width = c.height = size; x.setTransform(k, 0, 0, k, size / 2, size / 2); // px: one of the board's own units
    const ring = (a, b, r1, r2, fill) => { x.beginPath(); x.arc(0, 0, r2 * px, a, b); x.arc(0, 0, r1 * px, b, a, true); x.fillStyle = fill; x.fill(); }, RED = '#cf211c', GREEN = '#14832f', PALE = '#ecd4a8', DARK = '#17171a', order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    let seed = 11; const rand = (a = 0, b = 1) => a + (b - a) * (seed = seed * 48271 % 2147483647) / 2147483647, round = (r, a, draw) => { x.save(); x.rotate(a); x.translate(0, -r); draw(); x.restore(); }; // round: that far out, and that far round from the top
    x.fillStyle = '#121214'; x.fillRect(-748, -748, 1496, 1496);
    order.forEach((n, i) => { const a = (i - 0.5) * step - Math.PI / 2, b = a + step; ring(a, b, 0.06, 0.72, i % 2 ? PALE : DARK); ring(a, b, 0.415, 0.455, i % 2 ? GREEN : RED); ring(a, b, 0.68, 0.72, i % 2 ? GREEN : RED); });
    x.save(); x.strokeStyle = 'rgba(96, 66, 34, 0.42)'; x.lineWidth = 1.5; x.lineJoin = 'round'; // the fine cracks in the pale beds
    for (let i = 1; i < 20; i += 2) for (const [from, to] of [[0.10, 0.41], [0.46, 0.67], [0.46, 0.67]]) { let r = rand(from, from + 0.03), a = (i + rand(-0.45, 0.45)) * step; x.beginPath(); x.moveTo(Math.sin(a) * r * px, -Math.cos(a) * r * px); while (r < to && Math.abs(a / step - i) < 0.5) { r += rand(0.004, 0.028); a += rand(-0.030, 0.030) * (rand() < 0.25 ? 2.4 : 1); a = Math.max((i - 0.5) * step, Math.min((i + 0.5) * step, a)); x.lineTo(Math.sin(a) * Math.min(r, to) * px, -Math.cos(a) * Math.min(r, to) * px); } x.stroke(); }
    x.restore(); ring(0, 7, 0, 0.066, GREEN); ring(0, 7, 0, 0.028, RED);
    // What's printed on the surround.
    { const word = [...MAKER.join('')], gap = 0.10, wide = word.reduce((s, l) => s + LETTERS[l][0] + gap, -gap), TALL = Math.min(62, 388 / wide); /* as on a real one: it fills the space under the 20, and its ends tuck in under the 5 and the 1 */ let at = -wide / 2; x.strokeStyle = PALE; x.lineCap = 'butt'; x.lineJoin = 'round'; for (const l of word) { const [w, thick, path, thin, bar] = LETTERS[l]; round(617, (at + w / 2) * TALL / 617, () => { x.scale(TALL, TALL); x.translate(-w / 2, -0.5); x.lineWidth = thick; x.stroke(new Path2D(path)); if (bar) { x.lineWidth = thin; x.stroke(new Path2D(bar)); } }); at += w + gap; } }
    const under = (text, r, font, fill, open = 0) => { x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = [...text].map(l => x.measureText(l).width + open), all = w.reduce((a, b) => a + b, 0); let at = -all / 2; [...text].forEach((l, i) => { x.save(); x.rotate(-(at + w[i] / 2) / r); x.translate(0, r); x.fillStyle = Array.isArray(fill) ? fill[i] : fill; x.fillText(l, 0, 0); x.restore(); at += w[i]; }); }; // along the bottom, the right way up
    under('SHED6', 602, '900 68px "Segoe UI Black", "Arial Black", sans-serif', [PALE, PALE, PALE, PALE, RED], 9); under('GAME SHED TOURNAMENT', 641, '700 15px Bahnschrift, "Segoe UI", sans-serif', PALE, 4.5);
    for (const [s, words] of [-1, 1].map(s => [s, [MAKER[0], '6', MAKER[1]]])) { x.save(); x.rotate(s * -0.94); x.translate(0, 623); x.lineWidth = 5; x.strokeStyle = RED; x.fillStyle = '#0c0c0d'; x.beginPath(); x.roundRect(-88, -16, 176, 32, 16); x.fill(); x.stroke(); x.fillStyle = PALE; x.beginPath(); x.moveTo(-16, -13); x.lineTo(28, -13); x.lineTo(16, 13); x.lineTo(-28, 13); x.fill(); x.fillStyle = RED; x.beginPath(); x.moveTo(33, -13); x.lineTo(74, -13); x.arc(72, 0, 13, -1.57, 1.57); x.lineTo(21, 13); x.fill(); x.font = 'italic 900 21px Bahnschrift, "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [[words[0], -52, PALE], [words[1], 0, '#141414'], [words[2], 52, '#141414']].forEach(([t, a, f]) => { x.fillStyle = f; x.fillText(t, a, 1); }); x.restore(); }
    const wires = () => { x.beginPath(); for (const r of [0.028, 0.066, 0.415, 0.455, 0.68, 0.72]) { x.moveTo(r * px, 0); x.arc(0, 0, r * px, 0, 7); } for (let i = 0; i < 20; i++) { const a = (i - 0.5) * step; x.moveTo(Math.cos(a) * 0.066 * px, Math.sin(a) * 0.066 * px); x.lineTo(Math.cos(a) * 0.745 * px, Math.sin(a) * 0.745 * px); } };
    x.lineCap = 'round'; x.save(); x.translate(1.6, 2.2); wires(); x.strokeStyle = 'rgba(0, 0, 0, 0.45)'; x.lineWidth = 3; x.stroke(); x.restore(); wires(); x.strokeStyle = '#c3c4c2'; x.lineWidth = 2.3; x.stroke();
    if (worn) { x.setTransform(size / 1024, 0, 0, size / 1024, 0, 0); use(x, r => r * 512 / 0.95, 512); x.setTransform(k, 0, 0, k, size / 2, size / 2); }
    // The ring, the numbers on it and the four clips that hold it. They stand up off the board, so they have shadows.
    const TALL = 75, wire = new Path2D(); wire.arc(0, 0, 733, 0, 7); order.forEach((n, i) => {
      const a = i * step, flip = i > 5 && i < 15, word = [...String(n)].map(Number), gap = 0.16, wide = word.reduce((s, d) => s + NARROW[d] + gap, -gap); let at = -wide / 2; const m = new DOMMatrix().rotate(a * 180 / Math.PI + (flip ? 180 : 0)).translate(0, flip ? 733 - TALL : -733).scale(TALL);
      for (const d of word) { wire.addPath(new Path2D(FIGURES[d]), m.translate(at, 0)); at += NARROW[d] + gap; }
    });
    x.lineCap = x.lineJoin = 'round'; for (const [dx, dy, w, c] of [[4, 5, 9, 'rgba(0, 0, 0, 0.55)'], [0, 0, 8.4, '#a9a9a4'], [-0.9, -1.2, 5.6, '#efeee8']]) { x.save(); x.translate(dx, dy); x.strokeStyle = c; x.lineWidth = w; x.stroke(wire); x.restore(); }
    if (worn) { x.save(); x.lineCap = 'butt'; for (let i = 0; i < 34; i++) { const a = rand(0, 6.28); x.strokeStyle = `rgba(${rand(110, 150)}, ${rand(62, 84)}, 30, ${rand(0.35, 0.85)})`; x.lineWidth = rand(3, 7); x.beginPath(); x.arc(0, 0, 733, a, a + rand(0.008, 0.045)); x.stroke(); } x.restore(); } // where the white's come off it
    for (const a of [0.768, 2.356, 3.927, 5.515]) round(722, a, () => { for (const [d, f] of [[6, 'rgba(0, 0, 0, 0.5)'], [0, '#3a3d42']]) { x.save(); x.translate(d * 0.7, d); x.fillStyle = f; x.beginPath(); x.moveTo(-34, -24); x.lineTo(34, -24); x.lineTo(34, 4); x.lineTo(20, 27); x.lineTo(-20, 27); x.lineTo(-34, 4); x.fill(); x.restore(); } x.fillStyle = '#4c5057'; x.fillRect(-34, -24, 68, 9); x.fillStyle = '#aeb4bb'; x.beginPath(); x.arc(0, 6, 7.5, 0, 7); x.fill(); });
    c.ring = wire; return c;
  }
  // Your own darts leave marks in it as well, like the ones it has when it's old. c is what art() gave back, and they don't show where the numbers stand in front of them.
  function pit(c, list) {
    const k = c.width / 1496, px = 748 / 0.95, x = c.getContext('2d'); x.setTransform(k, 0, 0, k, c.width / 2, c.width / 2); x.lineWidth = 12;
    for (const [a, b] of list) {
      const p = a * px, q = -b * px; if (x.isPointInStroke(c.ring, c.width / 2 + p * k, c.width / 2 + q * k)) continue; const odd = n => { const v = Math.sin(a * 127.1 + b * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); }, r = 2.8 + 1.4 * odd(1);
      x.fillStyle = 'rgba(238, 222, 184, 0.34)'; x.beginPath(); x.arc(p + 1.6, q + 1.75, r + 1.3, 0, 7); x.fill(); x.fillStyle = `rgba(8, 5, 3, ${0.65 + 0.3 * odd(2)})`; x.beginPath(); x.ellipse(p, q, r, r * (0.65 + 0.35 * odd(3)), odd(4) * 3, 0, 7); x.fill();
    }
  }

  // Years of darts: yellowed, rusty round the wires, rubbed numbers, and holes all over, thickest where everyone aims.
  function use(x, at, C) {
    let seed = 7; const rand = (a = 0, b = 1) => a + (b - a) * (seed = seed * 48271 % 2147483647) / 2147483647, bell = () => rand() + rand() + rand() - 1.5;
    x.fillStyle = 'rgba(112, 74, 30, 0.26)'; x.beginPath(); x.arc(C, C, at(0.735), 0, 7); x.fill();
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.28), r = at(Math.sqrt(rand()) * 0.70), s = at(rand(0.05, 0.16)), px = C + Math.cos(a) * r, py = C + Math.sin(a) * r, g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, i % 3 ? 'rgba(38, 24, 12, 0.34)' : 'rgba(206, 180, 130, 0.22)'); g.addColorStop(1, 'rgba(60, 40, 20, 0)'); x.fillStyle = g; x.fillRect(px - s, py - s, s * 2, s * 2); }
    x.lineCap = 'round';
    for (let i = 0; i < 150; i++) { const a = rand(0, 6.28), r = at([0.066, 0.415, 0.455, 0.68, 0.72][i % 5]); x.strokeStyle = `rgba(${104 + rand(0, 40)}, ${48 + rand(0, 20)}, 18, ${rand(0.4, 0.95)})`; x.lineWidth = rand(2.4, 4.6); x.beginPath(); x.arc(C, C, r, a, a + rand(0.02, 0.16)); x.stroke(); }
    const hole = (px, py) => { if (Math.hypot(px - C, py - C) > at(0.93)) return; const r = rand(1.5, 2.9); x.fillStyle = 'rgba(238, 222, 184, 0.34)'; x.beginPath(); x.arc(px + 1.1, py + 1.2, r + 0.9, 0, 7); x.fill(); x.fillStyle = `rgba(8, 5, 3, ${rand(0.6, 0.95)})`; x.beginPath(); x.ellipse(px, py, r, r * rand(0.6, 1), rand(0, 3), 0, 7); x.fill(); };
    for (const [a, r, n, w] of [[-Math.PI / 2, 0.435, 210, 0.11], [Math.PI * 0.6, 0.435, 130, 0.10], [0, 0, 150, 0.09], [-Math.PI / 2, 0.70, 70, 0.09], [Math.PI * 0.4, 0.70, 50, 0.08]]) for (let i = 0; i < n; i++) hole(C + Math.cos(a) * at(r) + bell() * at(w), C + Math.sin(a) * at(r) + bell() * at(w));
    for (let i = 0; i < 420; i++) { const a = rand(0, 6.28), r = at(Math.sqrt(rand()) * 0.80); hole(C + Math.cos(a) * r, C + Math.sin(a) * r); }
    for (let i = 0; i < 420; i++) { const a = rand(0, 6.28), r = at(rand(0.755, 0.93)), l = rand(2, 13); x.strokeStyle = i % 4 ? 'rgba(19, 18, 17, 0.8)' : 'rgba(120, 98, 70, 0.5)'; x.lineWidth = rand(0.8, 3.2); x.beginPath(); x.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); x.lineTo(C + Math.cos(a) * r + bell() * l, C + Math.sin(a) * r + bell() * l); x.stroke(); }
  }

  // A sheet of paper that's been screwed up into a ball, for BIN: big flaps of it lie over each other, bent and creased, with loose corners, and dark gaps between them. It's worked out once, for every way out from the middle:
  // red is how far the paper is, and green is how much light gets to it.
  function crumple() {
    let seed = 41; const rand = (a = 0, b = 1) => a + (b - a) * (seed = seed * 48271 % 2147483647) / 2147483647, W = 384, H = 192, far = new Float32Array(W * H).fill(0.60), LOW = 0.55, HIGH = 1.40;
    const unit = v => { const l = Math.hypot(...v); return v.map(k => k / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], N = 17, flaps = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + 0.5) / N, a = i * 2.39996, c = unit([Math.sqrt(1 - y * y) * Math.cos(a) + rand(-0.2, 0.2), y + rand(-0.2, 0.2), Math.sqrt(1 - y * y) * Math.sin(a) + rand(-0.2, 0.2)]), u = unit(cross(c, unit([rand(-1, 1), rand(-1, 1), rand(-1, 1)]))), v = cross(c, u), n = 4 + Math.floor(rand(0, 3)), big = rand(0.70, 1.15), long = rand(0.6, 1), from = rand(0, 6.28);
      const edge = Array.from({ length: n }, (_, k) => { const b = from + (k + rand(-0.28, 0.28)) / n * 6.283, r = big * rand(0.72, 1.15); return [Math.cos(b) * r, Math.sin(b) * r * long]; }), way = rand(0, 3.14);
      flaps.push({ c, u, v, edge, at: rand(0.84, 1.00), tilt: [rand(-0.24, 0.24), rand(-0.24, 0.24)], way: [Math.cos(way), Math.sin(way)], fold: rand(-0.15, 0.15), up: rand(-0.34, 0.26), bow: rand(-0.30, 0.10), wave: rand(0, 6.28), curl: rand(0, 1) < 0.6 ? rand(0.3, 1.1) : 0, crease: [rand(0, 3.14), rand(0, 3.14)].map(a => [Math.cos(a), Math.sin(a), rand(-0.35, 0.35), rand(-0.16, 0.16)]) });
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const b = (j + 0.5) / H * Math.PI, a = ((i + 0.5) / W - 0.5) * 2 * Math.PI, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; let most = far[j * W + i];
      for (const f of flaps) {
        const k = dot(d, f.c); if (k < 0.35) continue; const x = dot(d, f.u) / k, y = dot(d, f.v) / k; let inside = false; for (let p = 0, q = f.edge.length - 1; p < f.edge.length; q = p++) { const [ax, ay] = f.edge[p], [bx, by] = f.edge[q]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; } if (!inside) continue;
        const s = x * f.way[0] + y * f.way[1] - f.fold, t = y * f.way[0] - x * f.way[1], bent = v => Math.sqrt(v * v + 0.0016), h = f.at + f.tilt[0] * x + f.tilt[1] * y + f.up * bent(s) + f.bow * t * t + 0.05 * Math.sin(t * 5 + f.wave) * s + f.curl * Math.max(0, t - 0.22) ** 2 + f.crease.reduce((n, [a, b, at, k]) => n + k * bent(x * a + y * b - at), 0); most = Math.max(most, Math.min(HIGH, h * Math.sqrt(1 + x * x + y * y) * (1 - 0.18 * (x * x + y * y))));
      }
      far[j * W + i] = most;
    }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), out = x.createImageData(W, H), ways = Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.5236), Math.sin(i * 0.5236)]);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { // how high the paper stands round about, seen from here
      const me = far[j * W + i], wide = 1 / Math.max(0.12, Math.sin((j + 0.5) / H * Math.PI)); let shut = 0;
      for (const [a, b] of ways) { let up = 0; for (const s of [2, 4, 7, 12]) { const jj = Math.max(0, Math.min(H - 1, Math.round(j + b * s))), ii = ((Math.round(i + a * s * wide) % W) + W) % W; up = Math.max(up, (far[jj * W + ii] - me) / (s * 0.0164 * me + 0.02)); } shut += Math.max(0, Math.atan(up) / 1.571 - 0.12); }
      const o = (j * W + i) * 4; out.data[o] = 255 * (me - LOW) / (HIGH - LOW); out.data[o + 1] = 255 * Math.max(0, 1 - shut / ways.length * 1.9); out.data[o + 3] = 255;
    }
    x.putImageData(out, 0, 0); return c;
  }

  // Where the coaster is, how far it's turned and how far it reaches: under the mug, but not under the table's edging. It's put down any old way, and so is the mug on it.
  const coaster = (broad, deep, [w, d]) => { const [x, z] = left.mug, [a, b, t] = left.coaster, k = left.big.mug, far = (0.122 * (Math.abs(Math.cos(t)) + Math.abs(Math.sin(t))) + 0.025) * k * Math.max(w, d), keep = (v, edge) => Math.max(far - edge, Math.min(edge - far, v)); return [x > 50 ? x : keep(x + a * k, CARDTABLE.hx * broad - CARDTABLE.half), x > 50 ? z : keep(z + b * k, CARDTABLE.hz * deep - CARDTABLE.half), t, far]; }; // x is past 50 when the mug's been put away

  const of = part => SHAPES + (part === DARTS || part === TABLE || part === PUMPKIN ? STUFF : '') + part + (part === LAMP ? LAMPLIGHT : LOOK);
  return { lid, onSill, darts: of(DARTS), window: of(WINDOW), table: of(TABLE), shelf: of(SHELF), heater: of(HEATER), bin: of(BIN), crate: of(CRATE), cartons: of(CARTONS), pile, slip, labels, pumpkin: () => of(PUMPKIN), clock: of(CLOCK), lamp: of(LAMP), art, pit, crumple, patience, dealt, left, coaster, MADE, TURNED, SLATE: { x: +SLATE.x, hx: +SLATE.hx, hy: +SLATE.hy, z: +SLATE.z }, TOP: CARDTABLE.TOP, BACK: CARDTABLE.BACK };
})();
