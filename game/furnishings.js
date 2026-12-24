// The solid things in the shed, for shed.js: a dartboard, the window, a card table and stool, and what's
// lying on the shelf. The view from the window is painted in village.js. Each group has map(), which says how far any point is
// from the nearest thing and what that is made of, and paint(), which colours it. Lengths are in units, with
// y upwards and z out from the wall. map() also leaves `loc`, the place within the thing itself.
const Furnishings = (() => {
  // Nobody puts things back in quite the same place, so each time the game starts everything's been left a little differently.
  const any = (a, b) => a + Math.random() * (b - a), one = list => list[Math.floor(Math.random() * list.length)], near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), about = (p, d) => p.map(v => v + any(-d, d));
  const pushed = side => [any(-0.40, 0.40), side * any(0.82, 1.28), any(0, 1.57)]; // a stool: near the table, but never lined up with it
  const left = (() => {
    const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], at = (n, r) => { const a = order.indexOf(n) * Math.PI / 10; return [Math.sin(a) * r, Math.cos(a) * r]; };
    const aim = one([at(20, 0.43), at(20, 0.43), at(20, 0.43), at(19, 0.43), at(18, 0.43), at(16, 0.70), at(20, 0.70), [0, 0]]), darts = []; // three darts thrown at one thing, more or less
    while (darts.length < 3) { const w = any(0.05, 0.34), a = any(0, 6.28), p = [aim[0] + Math.cos(a) * w, aim[1] + Math.sin(a) * w]; if (Math.hypot(...p) < 0.80 && darts.every(d => near(d, p) > 0.10)) darts.push(p); }
    const tilt = darts.map(() => { const v = [any(-0.30, 0.30), any(0.06, 0.26), 0.9], l = Math.hypot(...v); return v.map(k => k / l); });
    // The mug and the Newton's cradle are always at the far end of the table, the cradle near the left corner and the mug near the right one, and they stay there whatever's played. No game reaches that far. Each is [across, towards the player, how far it's turned], and the mug's handle never points at the game.
    const cradle = [any(-0.81, -0.70), any(-0.745, -0.718), any(-0.20, 0.20)], mug = [any(0.75, 0.87), any(-0.752, -0.715), any(-0.65, 0.90)];
    // A pack of cards leaning against the window, on its sill: where the bottom of its back is, half its size, and which way across, up and out it faces.
    const lean = any(0.33, 0.39), yaw = any(-0.10, 0.10), c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(lean), b = Math.sin(lean), sill = { at: [one([any(-0.73, -0.67), any(0.58, 0.62)]), -0.464, -0.066], hw: 0.076, hh: 0.106, hd: 0.021, across: [c, 0, -s], up: [-b * s, a, -b * c], out: [a * s, b, a * c] };
    // Places on the table are [across, towards the player], and the last of each three is how far it's turned.
    // Beside it a pad of paper leans there too, in the same way, with a pencil lying in front.
    const lean2 = any(0.29, 0.33), yaw2 = any(-0.12, 0.12), c2 = Math.cos(yaw2), s2 = Math.sin(yaw2), a2 = Math.cos(lean2), b2 = Math.sin(lean2), pad = { at: [sill.at[0] - Math.sign(sill.at[0]) * any(0.22, 0.25), -0.464, -0.058], hw: 0.104, hh: 0.130, hd: 0.009, across: [c2, 0, -s2], up: [-b2 * s2, a2, -b2 * c2], out: [a2 * s2, b2, a2 * c2], pencil: [any(-0.03, 0.03), any(0.050, 0.075), any(-0.16, 0.16)] };
    // And a little puzzle in the middle: three posts on a base, with discs to move between them.
    const yaw3 = any(-0.10, 0.10), c3 = Math.cos(yaw3), s3 = Math.sin(yaw3), tower = { at: [any(-0.012, 0.012) + (sill.at[0] > 0 ? -0.062 : 0.010), -0.464, any(-0.075, -0.060)], hw: 0.200, hh: 0.0605, hd: 0.069, across: [c3, 0, -s3], up: [0, 1, 0], out: [s3, 0, c3] };
    return { sill, pad, tower, darts, tilt, cradle, mug, pack: [...Cards.stock, 0], stool: pushed(1), stool2: pushed(-1), bin: [any(0, 1), any(0.03, 0.14), any(0, 6.28), one([-1, 1]) * any(0.95, 1.25), any(0.35, 0.8)], cube: [any(-0.95, -0.82), any(0.32, 0.46), any(0, 1.57)], ledge: -Math.sign(sill.at[0]) * any(0.56, 0.60), heater: [any(-0.04, 0.04), any(-0.10, 0.24), any(0, 1)] };
  })();
  const SHAPES = `
in vec2 vP;
uniform vec3 uAt;             // where its middle is on the wall, and its size
uniform float uFrom;          // how far out it reaches
uniform bool uSideOn;         // on the side wall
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
float nail(vec3 p, vec2 at, float out_) { return min(plate(length(p.xy - at) - 0.026, p.z, out_, 0.004), plate(length(p.xy - at) - 0.058, p.z - out_, 0.012, 0.006)); }
vec3 art(vec2 uv, float across) { return pow(textureLod(uArt, uv, max(0.0, log2(across / (uAt.z * uPx * 100.0 * uLens / uCam.z)))).rgb, vec3(2.2)); } // across: picture pixels to a unit
void iron(float rust) { base = mix(vec3(0.105, 0.102, 0.10), vec3(0.11, 0.048, 0.020), rust); metal = 0.7 - 0.5 * rust; }
`;

  // For the things you can choose a material for. The numbers are from MADE, below.
  const STUFF = `
uniform vec3 uPale, uDark; uniform float uKind; // 0 wood, 1 marble, 2 granite, 3 slate, 4 steel
vec3 stuffOf(vec2 at, float s, vec3 pale, vec3 dark, float kind) {
  if (kind < 0.5) return timber(at, s, pale, dark).rgb;
  float a = fbm(at * 1.6 + s), b = kind < 1.5 ? 1.5 * a * smoothstep(0.075, 0.0, abs(noise(at * 1.5 + a * 2.6 + s) - 0.5)) : kind < 2.5 ? smoothstep(0.35, 0.75, noise(at * 62.0)) : kind < 3.5 ? a : 0.7 * noise(vec2(at.x * 3.0, at.y * 130.0));
  if (kind > 3.5) metal = 0.85; return mix(pale, dark, clamp(b, 0.0, 1.0)) * (0.90 + 0.2 * a);
}
vec3 stuff(vec2 at, float s) { return stuffOf(at, s, uPale, uDark, uKind); }
`;
  const MADE = { // the pale and dark of each material in looks.js, and which kind it is
    oak: [[0.43, 0.262, 0.125], [0.225, 0.122, 0.052], 0], walnut: [[0.205, 0.122, 0.072], [0.088, 0.047, 0.027], 0], mahogany: [[0.30, 0.150, 0.064], [0.130, 0.056, 0.022], 0], pine: [[0.56, 0.365, 0.175], [0.345, 0.205, 0.088], 0], maple: [[0.60, 0.455, 0.275], [0.42, 0.29, 0.155], 0], ebony: [[0.055, 0.043, 0.037], [0.016, 0.012, 0.011], 0],
    marble: [[0.60, 0.595, 0.58], [0.24, 0.24, 0.25], 1], nero: [[0.026, 0.026, 0.030], [0.34, 0.335, 0.32], 1], granite: [[0.40, 0.31, 0.275], [0.105, 0.088, 0.085], 2], slate: [[0.105, 0.128, 0.152], [0.052, 0.066, 0.082], 3], steel: [[0.50, 0.51, 0.53], [0.36, 0.37, 0.39], 4],
  };

  const LOOK = `
vec3 corner(int i) { return 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0); }
vec4 look(vec2 P) {           // colour, already multiplied by how solid it is here
  vec3 rd = ray(P), ro = uCam, light = mix(SUN, LAMP, uEve); float strength = 1.0; scr = P;
  if (uSideOn) { rd = vec3(rd.z, rd.y, -rd.x); ro = vec3(ro.z, ro.y, uCorner - ro.x); light = mix(vec3(0.35, -0.50, 0.80), vec3(0.50, -0.65, 0.60), uEve); strength = mix(0.62, 0.92, uEve); }
  if (uSideOn && uStand > 1.0) { light = mix(vec3(0.70, -0.50, -0.62), vec3(0.86, -0.72, 0.40), uEve); strength = 0.92; } // out in the room, where the sun reaches
  rd.y = -rd.y; light = normalize(light * vec3(1.0, -1.0, 1.0)); ro = vec3(ro.x - uAt.x, uAt.y - ro.y, ro.z) / uAt.z; vec3 at = ro + rd * (rd.z < 0.0 ? max((ro.z - uFrom) / -rd.z, 0.0) : 0.0);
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
        if (uStand > 0.0 && at.y < 0.0) { at -= rd * (at.y / rd.y); if (at.z > uStand) return vec4(0.0); p = at; n = vec3(0.0, 1.0, 0.0); next = true; }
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
    if (next) { stage = 2; from = p + n * 0.012; at = from + light * t; }
  }
  sh = clamp(sh, 0.0, 1.0); sh = sh * sh * (3.0 - 2.0 * sh);
  vec3 where_ = vec3(uAt.x + p.x * uAt.z, uAt.y - p.y * uAt.z, p.z * uAt.z); if (uSideOn) where_ = vec3(uCorner - where_.z, where_.y, where_.x);
  float l = lit(where_), key = l / (l + 0.28) * strength;              // how much of the light here comes from the one lamp or window
  if (m < 0.5) return vec4(0.0, 0.0, 0.0, 1.0 - (1.0 - 0.62 * key * (1.0 - sh)) * (1.0 - 0.34 * ao));
  base = vec3(0.10, 0.095, 0.09); glow = vec3(0.0); metal = 0.0; gaze = p - ro; paint(m, w, n);
  float ndl = max(dot(n, light), 0.0); vec3 E = -rd, H = normalize(light + E), R = reflect(rd, n);
  vec3 c = base * (1.0 - metal) * (keyLight() * ndl * sh * l * 0.78 * strength + ambient() * (1.0 - 0.75 * ao) * (0.55 + 0.45 * l));
  vec3 around = mix(vec3(0.20, 0.16, 0.12), mix(vec3(1.15, 1.18, 1.25), vec3(1.30, 0.86, 0.46), uEve), smoothstep(-0.25, 0.95, dot(R, normalize(vec3(-0.45, 0.65, 0.75)))));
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
uniform vec4 uBarrel; uniform sampler2D uChalk; uniform float uChalky; // what's written on the blackboard, if anything is
vec2 map(vec3 p) {
  vec3 b = p - vec3(0.0, 0.0, 0.10); loc = b; vec2 r = vec2(plate(length(b.xy) - 0.95, b.z, 0.10, 0.03), 1.0);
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
  else if (m < 3.5) { base = uFlight[int((m - 2.95) * 10.0)]; shine = 0.7; }
  else if (m < 4.5) {
    bool up = abs(w.x) - ${SLATE.hx} > abs(w.y) - ${SLATE.hy}; vec2 at = up ? w.yx : w.xy; base = stuff(at * vec2(1.6, 2.4) + w.z, 21.0 + (up ? 3.0 + sign(w.x) : sign(w.y))); shine = 0.4;
    base *= 1.0 - 0.6 * smoothstep(0.004, 0.0, abs(abs(w.x) - ${SLATE.hx} - abs(w.y) + ${SLATE.hy})); if (uKind < 0.5) base *= 1.0 - 0.35 * uWear * smoothstep(0.5, 0.75, rough(at * vec2(4.0, 17.0)));
  } else { // slate that's been wiped more often than it's been washed
    float a = roughs(w.xy * vec2(2.2, 1.1) + 3.0), b = roughs(w.xy * vec2(4.0, 14.0) + 11.0); base = vec3(0.017, 0.020, 0.021) * (0.8 + 0.4 * noise(w.xy * 60.0)) + vec3(0.050, 0.052, 0.050) * (0.10 + uWear * (0.9 * smoothstep(0.35, 0.75, a) + 0.35 * smoothstep(0.45, 0.70, b))); shine = 0.15;
    if (uChalky > 0.5 && n.z > 0.5) { vec4 c = textureLod(uChalk, vec2(0.5 + w.x / (2.0 * ${SLATE.hx}), 0.5 - w.y / (2.0 * ${SLATE.hy})), max(0.0, log2(float(textureSize(uChalk, 0).x) / (2.0 * ${SLATE.hx}) / (uAt.z * uPx * 100.0 * uLens / uCam.z)))); base = mix(base, pow(c.rgb / max(c.a, 0.01), vec3(2.2)), c.a); }
  }
}`;

  // The window: an opening in the side wall, lined and framed in the shed's own timber. One unit is the width of a game
  // box. Made of: 1 the boards round it, 1.4 the part that opens, 1.6 the lining, 2 glass, 3 sill, 4 iron, 5 a pack of cards leaning on it, 6 a pad of paper beside that, 7 its pencil, 8 the posts and base of the puzzle, 9 and 10 its discs.
  const WINDOW = `
uniform vec3 uDeck, uDeckSize, uBack; uniform vec3 uPad, uPadSize, uPencil; uniform vec3 uTower, uTowerA, uTowerB, uTowerC; uniform mat3 uTowerWay; uniform mat3 uDeckWay, uPadWay; uniform sampler2D uLid; // where the foot of the pack is, half its size, and which way it faces
const vec2 GAP = vec2(0.87, 0.47);
vec2 map(vec3 p) {
  hole = GAP; loc = p; vec2 q = abs(p.xy) - GAP; float in_ = max(q.x, q.y);
  vec2 r = vec2(min(block(vec3(q.x - 0.070, p.y, p.z - 0.026), vec3(0.072, 0.47, 0.028), 0.008), block(vec3(p.x, p.y - 0.548, p.z - 0.032), vec3(1.035, 0.078, 0.034), 0.008)), 1.0); // one each side, and one across the top
  r = both(r, vec2(max(max(-in_, in_ - 0.05), abs(p.z + 0.11) - 0.11), 1.6));
  r = both(r, vec2(plate(abs(rbox(p.xy, GAP - 0.034, 0.004)) - 0.034, p.z + 0.145, 0.024, 0.007), 1.4));
  r = both(r, vec2(block(p - vec3(0.0, 0.0, -0.155), vec3(GAP, 0.006), 0.002), 2.0));
  r = both(r, vec2(block(p - vec3(0.0, -0.490, 0.005), vec3(1.015, 0.026, 0.140), 0.010), 3.0));
  r = both(r, vec2(block(p - vec3(0.0, -0.560, 0.018), vec3(0.950, 0.050, 0.018), 0.006), 1.2));
  vec3 k = (p - uDeck) * uDeckWay - vec3(0.0, uDeckSize.yz); float deck = block(k, uDeckSize, 0.003); if (deck < r.x) { r = vec2(deck, 5.0); loc = k; }
  k = (p - uPad) * uPadWay - vec3(0.0, uPadSize.yz); deck = block(k, uPadSize, 0.002); if (deck < r.x) { r = vec2(deck, 6.0); loc = k; }
  k = p - vec3(uPad.x + uPencil.x, -0.452, uPencil.y); k.xz = turn(uPencil.z) * k.xz; float tip = smoothstep(-0.095, -0.135, k.x); deck = max(max(abs(k.y), max(abs(k.y * 0.5 + k.z * 0.866), abs(k.y * 0.5 - k.z * 0.866))) - mix(0.0115, 0.0015, tip), abs(k.x) - 0.135) * 0.8; if (deck < r.x) { r = vec2(deck, 7.0); loc = k; }
  k = (p - uTower) * uTowerWay - vec3(0.0, 0.0605, 0.069); if (block(k, vec3(0.202, 0.062, 0.071), 0.0) < r.x) { // sized as it is on the table: see hanoiset.js
    k = (k + vec3(0.0, 0.0605, 0.0)) / 0.0298; vec3 o = vec3(abs(k.x) > 2.175 ? k.x - sign(k.x) * 4.35 : k.x, k.yz);
    deck = min(block(k - vec3(0.0, 0.21, 0.0), vec3(6.72, 0.21, 2.32), 0.10), max(length(o.xz) - 0.15, abs(o.y - 2.1) - 1.9)) * 0.0298; if (deck < r.x) { r = vec2(deck, 8.0); loc = k; }
    o = vec3(k.x + 4.35, k.y - 0.42, k.z); float i = floor(o.y / 0.36); for (float j = -1.0; j < 1.5; j++) { float l = clamp(i + j, 0.0, 7.0); deck = plate(length(o.xz) - (1.956 - 0.168 * l), o.y - 0.36 * l - 0.18, 0.176, 0.08) * 0.0298; if (deck < r.x) { r = vec2(deck, 9.0 + mod(l, 2.0)); loc = vec3(o.x, o.y + l * 3.0, o.z); } }
  }
  return both(r, vec2(min(seg(p, vec3(-0.16, -0.425, -0.105), vec3(0.16, -0.425, -0.105), 0.008, 0.008), length(p - vec3(0.16, -0.425, -0.105)) - 0.015), 4.0)); // the stay
}
vec3 undo(vec3 y) { y = min(y, 0.97); vec3 a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y; return (-b + sqrt(b * b + 0.56 * a * y)) / (2.0 * a); } // finish() backwards, so the view keeps its own colours
void paint(float m, vec3 w, vec3 n) {
  if (m > 1.8 && m < 2.2) {
    vec2 d = GAP - 0.068 - abs(w.xy), wave = vec2(noise(w.xy * vec2(7.0, 3.0)), noise(w.xy * vec2(3.0, 8.0) + 9.0)) - 0.5; // old glass isn't quite flat
    vec2 uv = (scr - uView.xy) * uView.zw + wave * 0.006; uv = clamp(uv, 0.004, 0.996) * vec2(1.0, 0.5); float lod = max(0.0, log2(uView.z * 1200.0 / (uPx * 100.0)));
    vec3 view = mix(textureLod(uArt, uv, lod).rgb, textureLod(uArt, uv + vec2(0.0, 0.5), lod).rgb, uEve);
    float under = (scr.y - uView.y) * uView.w; if (under > 0.97 && gaze.y < 0.0) { // past the foot of the garden wall there's grass, right up to the shed. It's a real place, not a picture, so it's seen from wherever we are
      vec3 g = w + gaze * ((-uLawn.x - w.y) / gaze.y); vec2 at = g.xz * 1.6 + wave * 0.05; float far = length(gaze) / (uLens * uPx * 100.0) * (uLawn.x + abs(g.z)) * 2.0;
      float tuft = noise(at * 2.1) * 0.5 + noise(at * 5.3 + 7.0) * 0.3 + noise(at * 1.1 + 3.0) * 0.4, blade = mix(noise(vec2(at.x * 38.0 + noise(at * 6.0) * 5.0, at.y * 11.0)), 0.5, clamp(far * 3.0, 0.0, 1.0)); bool cold = uLawn.y > 0.5;
      vec3 lawn = cold ? uLawn.yzw * (0.90 + 0.09 * tuft + 0.03 * blade) : uLawn.yzw * (0.62 + 0.42 * tuft) * (0.70 + 0.62 * blade); if (cold) lawn = mix(lawn, vec3(0.40, 0.42, 0.30), 0.55 * smoothstep(0.80, 0.90, noise(at * 9.0) * 0.55 + noise(at * 31.0) * 0.45)); // a few blades come through the snow
      lawn = mix(lawn, lawn * vec3(0.16, 0.19, 0.30), uEve); lawn += uEve * vec3(0.30, 0.18, 0.06) * exp(-dot(vec2(g.x * 0.55, g.z + 1.2), vec2(g.x * 0.55, g.z + 1.2)) * 0.9) * (0.4 + 0.6 * tuft); // after dark the window lights a patch of it
      view = mix(view, lawn, smoothstep(0.97, 0.985, under)); uv.y = 0.5;
    }
    // A couple of smears where somebody wiped it with a sleeve, and dust in the corners.
    vec2 a = mat2(0.90, 0.44, -0.44, 0.90) * (w.xy - vec2(-0.46, -0.16)), b = mat2(0.80, -0.60, 0.60, 0.80) * (w.xy - vec2(0.30, 0.02)); a.y += a.x * a.x * 1.6; b.y -= b.x * b.x * 1.2;
    float smear = smoothstep(0.075, 0.01, abs(a.y)) * smoothstep(0.24, 0.05, abs(a.x)) * (0.25 + 0.75 * noise(a * vec2(6.0, 120.0))) + 0.8 * smoothstep(0.060, 0.01, abs(b.y)) * smoothstep(0.19, 0.04, abs(b.x)) * (0.25 + 0.75 * noise(b * vec2(6.0, 130.0) + 4.0));
    float dust = exp(-min(d.x, d.y) * 45.0) * 0.5 + exp(-(d.x + d.y) * 17.0) * 0.9; dust *= 0.5 + noise(w.xy * 34.0) * 0.8;
    float most = max(view.r, max(view.g, view.b)), lit_ = max(smoothstep(0.10, 0.30, view.r - view.b), smoothstep(0.62, 0.85, most) * smoothstep(0.18, 0.40, most - min(view.r, min(view.g, view.b)))); view *= mix(vec3(1.0), mix(vec3(0.30, 0.31, 0.38), vec3(1.0), lit_), uEve); // after dark there's only the light from the windows, and the stars
    float haze = uWear * (smear * mix(0.46, 0.34, uEve) + dust * 0.26); vec3 grey = mix(vec3(0.86, 0.87, 0.85), vec3(0.150, 0.125, 0.105), uEve);
    float cloudy = abs(uWet) * (1.0 - 0.75 * uEve * smoothstep(0.12, 0.35, view.r - view.b) * smoothstep(0.75, 0.85, uv.y * 2.0 + 0.25)); vec3 dull = vec3(dot(view, vec3(0.30, 0.55, 0.15))) * (uWet < 0.0 ? vec3(0.97, 1.0, 1.04) : vec3(0.74, 0.79, 0.84)) + (uWet < 0.0 ? 0.04 : 0.02); // overcast, and misty further off
    view = mix(view, mix(dull, mix(vec3(0.66, 0.70, 0.74), vec3(0.060, 0.068, 0.100), uEve), 0.62 * smoothstep(0.75, 0.20, uv.y * 2.0)), 0.72 * cloudy);
    view = mix(view, grey, clamp(haze, 0.0, 0.6)); view = view * 0.965 + 0.018;
    vec2 q = (w.xy - vec2(-0.50, 0.26)) * vec2(1.0, 1.3); view += uEve * vec3(0.30, 0.19, 0.085) * exp(-dot(q, q) * 55.0) * 0.8; // the lamp, reflected
    glow = undo(pow(view, vec3(2.2))); base = vec3(0.004); shine = 0.25; tight = 90.0; return;
  }
  if (m > 7.5) { // turned wood
    vec3 c = m < 8.5 ? uTowerC : m < 9.5 ? uTowerA : uTowerB; float g = fbm(m < 8.5 ? vec2(w.x * 0.5, w.z * 5.0 + w.y * 3.0) : vec2(w.x * 1.2 + w.y, w.z * 6.0 + w.y * 2.0)); base = c * (0.72 + 0.50 * g); shine = 0.8; tight = 40.0; glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uEve); return;
  }
  if (m > 6.5) { // yellow paint, a bare point, a metal band and a rubber
    float x = w.x; base = x < -0.127 ? vec3(0.03) : x < -0.095 ? vec3(0.62, 0.41, 0.20) : x < 0.108 ? vec3(0.80, 0.46, 0.012) : x < 0.122 ? vec3(0.42, 0.40, 0.34) : vec3(0.60, 0.22, 0.19); shine = 0.7; glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uEve); return;
  }
  if (m > 5.5) { // a game's been left on the top sheet, and the rest show as lines along the edges
    float big = uAt.z * uPx * 100.0 * uLens / uCam.z; base = vec3(0.70, 0.67, 0.57) * (0.80 + 0.20 * step(0.4, fract(w.z * 420.0))); shine = 0.1;
    if (w.z > uPadSize.z - 0.003) { vec2 q = w.xy / uPadSize.xy; base = pow(textureLod(uLid, vec2(0.754 + 0.242 * q.x, 0.5 - 0.492 * q.y), max(0.0, log2(256.0 / (2.0 * uPadSize.x) / big))).rgb, vec3(2.2)) * 0.86; }
    glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uEve); return;
  }
  if (m > 4.5) { // the front of the box has a picture on it, and the rest is plain
    float big = uAt.z * uPx * 100.0 * uLens / uCam.z; base = uBack * (0.94 + 0.12 * noise(w.xy * 60.0)); shine = 0.6;
    if (w.z > uDeckSize.z - 0.004) { vec2 q = w.xy / uDeckSize.xy; base = pow(textureLod(uLid, vec2(0.25 + 0.246 * q.x, 0.5 - 0.5 * q.y), max(0.0, log2(256.0 / (2.0 * uDeckSize.x) / big))).rgb, vec3(2.2)); }
    if (uWear > 0.5) { vec3 e = uDeckSize - abs(w); float near = min(max(e.x, e.y), min(max(e.y, e.z), max(e.x, e.z))); base = mix(base, vec3(0.50, 0.44, 0.34), 0.7 * smoothstep(0.006, 0.001, near) * smoothstep(0.35, 0.65, noise(w.xy * 50.0 + w.z * 40.0))); } // its corners are rubbed
    base = mix(base, vec3(dot(base, vec3(0.36, 0.50, 0.14))), 0.12) * 0.72; glow = base * mix(vec3(0.10, 0.11, 0.125), vec3(0.004, 0.005, 0.009), uEve); return;
  }
  if (m > 3.5) { iron(0.45 * uWear); return; }
  bool up = m < 1.1 ? w.y < 0.47 : m < 1.3 || m > 2.5 ? false : abs(w.x) - 0.87 > abs(w.y) - 0.47; float s = 12.0 + m * 5.0 + (up ? 5.0 + sign(w.x) : sign(w.y));
  vec2 at = (up ? vec2(w.y, w.x + w.z) : vec2(w.x, w.y + w.z)) * 2.4; // the same timber as the walls, gone grey the same way
  base = timber(at, s, vec3(0.330, 0.212, 0.117), vec3(0.148, 0.080, 0.039)).rgb; float grey = smoothstep(0.35, 0.70, fbm(at * vec2(0.6, 1.4) + s));
  base = mix(base, vec3(dot(base, vec3(0.36, 0.50, 0.14))) * vec3(1.02, 0.97, 0.90), 0.16 + 0.34 * grey) * (0.88 + 0.24 * h11(s + 2.0));
  if (m > 1.1 && m < 1.3) base *= 0.8;
  if (m < 1.1) { vec2 d = vec2(abs(w.x) - 0.940, up ? abs(w.y) - 0.38 : w.y - 0.548); if (up || abs(w.x) > 0.8) { float l = length(d); base = mix(base, vec3(0.05, 0.042, 0.04), smoothstep(0.013, 0.008, l)); } } // nails
  if (m > 2.5) base *= 1.0 - 0.25 * uWear * smoothstep(0.55, 0.75, noise(w.xz * vec2(7.0, 16.0))); // rings and weather on the sill
  float by = smoothstep(0.06, -0.16, w.z); glow = base * mix(vec3(1.00, 1.08, 1.22), vec3(0.020, 0.026, 0.050), uEve) * by * (0.25 + 0.75 * max(0.0, 0.35 - 0.65 * n.z + max(n.y, 0.0))); // daylight on the way in
  shine = 0.12;
}`;

  const LAID = 1.02; // how far the picture of what's on the table reaches from the middle. It has to go past the box, or the edge of its lid is smeared across the cloth
  // A card table set up under the window with the last game that was played on it (table3d.js draws those, except for the cards), a mug of coffee, and a wooden stool pushed under it. The
  // player has their back to us, so once it's turned x runs from their left to their right and z towards them, from the table's middle.
  // Made of: 1 its top, 2 edge, 2.5 legs, 3 cards, 4 stool's legs, 5 its seat, 6 mug, 9 iron.
  const TABLE = `
const float STOOL = 1.25; // its size. It's a bit lower than that makes it, so that there's room for your knees
uniform vec3 uMug, uPack, uStool, uStool2; // where each has been left, and how far it's turned
uniform vec3 uTopPale, uTopDark; uniform float uTopKind; // what the top's made of, if it isn't cloth. uPale, uDark and uKind are its edging and legs
uniform vec3 uBaize, uBack; uniform float uCards, uCloth; // how thick the rest of the pack is, and whether there's a cloth on the table
const float TOP = ${CARDTABLE.TOP}, BACK = ${CARDTABLE.BACK}; const vec2 HALF = vec2(${CARDTABLE.hx}, ${CARDTABLE.hz}); // how high the table is, and how far its middle is from the wall
vec2 map(vec3 p) {
  vec3 c = vec3(BACK - p.z, p.y - TOP, p.x), t = c, a = vec3(abs(c.x), c.y, abs(c.z)); loc = c;
  vec2 r = vec2(plate(abs(rbox(c.xz, HALF, ${CARDTABLE.corner})) - ${CARDTABLE.half}, c.y, ${CARDTABLE.rim}, 0.020), 2.0);
  r = both(r, vec2(block(c, vec3(HALF.x - 0.015, ${CARDTABLE.cloth}, HALF.y - 0.015), 0.008), 1.0));
  a.xz -= HALF - 0.945; float legs = block(vec3(a.x - 0.83, c.y + 0.68, a.z - 0.83), vec3(0.040, 0.65, 0.040), 0.012);
  legs = min(legs, min(block(vec3(a.x - 0.85, c.y + 0.115, c.z), vec3(0.018, 0.075, HALF.y - 0.145), 0.006), block(vec3(c.x, c.y + 0.115, a.z - 0.85), vec3(HALF.x - 0.145, 0.075, 0.018), 0.006))); r = both(r, vec2(legs, 2.5));
  r = both(r, vec2(min(seg(a, vec3(0.83, -0.52, 0.80), vec3(0.83, -0.17, 0.50), 0.011, 0.011), seg(a, vec3(0.80, -0.52, 0.83), vec3(0.50, -0.17, 0.83), 0.011, 0.011)), 9.0)); // the stays that lock the legs
  vec3 b, k = c - vec3(uPack.x, 0.046, uPack.y); k.xz = turn(uPack.z) * k.xz;
  r = both(r, vec2(uCards > 0.0 ? block(k + vec3(0.0, 0.012 - uCards, 0.0), vec3(${Cards.W / 2}, uCards, ${Cards.H / 2}), min(uCards, 0.003)) : 1.0, 3.0)); // the rest of the pack
  b = c - vec3(uMug.x, 0.034, uMug.y); float l = length(b.xz), cup = max(plate(l - 0.122, b.y - 0.145, 0.145, 0.005), -max(l - 0.111, 0.214 - b.y)); // straight sided, with the coffee an inch from the top
  b.xz = turn(uMug.z) * b.xz; cup = min(cup, max(length(max(abs(vec2(rbox(vec2(b.x - 0.150, b.y - 0.180), vec2(0.062, 0.070), 0.036), b.z)) - vec2(0.002, 0.010), 0.0)) - 0.009, 0.116 - l)); r = both(r, vec2(cup, 6.0));
  // The stool: a round seat, dished a little, on four legs that lean outwards, with a rail between each pair.
  vec3 st = t.z > 0.0 ? uStool : uStool2; r.x = min(r.x, abs(t.z) + 0.30); // one on each side. The other one's never nearer than that
  c = (t + vec3(-st.x, TOP, -st.y)) / STOOL; c.y /= 0.80; c.xz = turn(st.z) * c.xz; l = length(c.xz); vec3 q = vec3(abs(c.x), c.y, abs(c.z));
  float seat = plate(l - 0.335, c.y - 0.800 + 0.016 * smoothstep(0.30, 0.05, l), 0.042, 0.020) * STOOL * 0.80; if (seat < r.x) { r = vec2(seat, 5.0); loc = c; }
  float leg = min(seg(q, vec3(0.170, 0.77, 0.170), vec3(0.262, 0.0, 0.262), 0.036, 0.027), min(seg(q, vec3(0.0, 0.27, 0.230), vec3(0.230, 0.27, 0.230), 0.019, 0.019), seg(q, vec3(0.214, 0.40, 0.0), vec3(0.214, 0.40, 0.214), 0.019, 0.019))) * STOOL * 0.80;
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
  if (m > 5.5) {                                  // a seventies mug: rows of orange squares pressed into dark brown glaze, and coffee
    float h = w.y - 0.034; vec2 at = w.xz - uMug.xy; float l = length(at); shine = 1.5; tight = 80.0;
    if (l < 0.1125 && h < 0.217) { base = mix(vec3(0.300, 0.190, 0.105), vec3(0.420, 0.300, 0.190), smoothstep(0.090, 0.110, l) * 0.8 + 0.25 * noise(w.xz * 46.0) * smoothstep(0.030, 0.100, l)); shine = 0.7; return; } // made with plenty of milk
    if (l < 0.1185) { base = vec3(0.30, 0.185, 0.030) * (0.85 + 0.3 * noise(w.xz * 30.0)); return; } // it's mustard inside
    base = vec3(0.040, 0.0145, 0.0095) * (0.9 + 0.2 * noise(vec2(l * 40.0, h * 40.0)));
    if (l < 0.126) {
      vec2 g = turn(uMug.z) * at; float around = atan(g.y, g.x) * 9.0 / 6.28319; vec2 id = vec2(floor(around), floor((h - 0.018) / 0.0885)), q = (vec2(fract(around), fract((h - 0.018) / 0.0885)) - 0.5) * vec2(0.0852, 0.0885);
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
  if (m > 3.5) {                                  // plain pale wood, polished by years of sitting on it
    bool seat = m > 4.5; float l = length(w.xz), board = floor(w.x / 0.23 + 0.5), s = seat ? 60.0 + board : 70.0 + sign(w.x) + 2.0 * sign(w.z);
    base = timber(seat ? vec2(w.z, w.x + w.y * 0.5) * vec2(1.2, 1.7) : vec2(w.y, (w.x + w.z) * 1.4), s, vec3(0.43, 0.285, 0.150), vec3(0.225, 0.128, 0.058)).rgb; float worn = fbm(w.xz * 7.0 + w.y * 3.0 + s);
    if (seat) base *= 1.0 - 0.70 * smoothstep(0.0045, 0.0015, abs(abs(w.x) - 0.115)); // made from three boards
    base = mix(base, base * vec3(1.28, 1.24, 1.16), uWear * (seat ? smoothstep(0.30, 0.10, l) * 0.8 : 0.0)); base *= 1.0 - uWear * 0.45 * smoothstep(0.45, 0.75, worn) * (seat ? smoothstep(0.12, 0.34, l) : smoothstep(0.75, 0.0, w.y) + 0.2);
    base = mix(base, vec3(0.045, 0.027, 0.015), uWear * 0.7 * smoothstep(0.80, 0.90, rough((seat ? w.xz : w.yx) * 26.0) * 0.6 + rough((seat ? w.xz : w.yz) * 9.0) * 0.4)); shine = seat ? 0.55 : 0.35; return;
  }
  float worn = fbm(w.xz * 4.0);
  if (m > 2.8) { vec4 c = laid(w); base = n.y > 0.5 && c.a > 0.5 ? pow(c.rgb / c.a, vec3(2.2)) : length(w.xz - uPack.xy) < 0.20 ? vec3(0.50, 0.47, 0.41) * (0.75 + 0.25 * step(0.5, fract(w.y * 190.0))) : uBack * 0.88; shine = 0.5; return; }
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
uniform vec3 uCube; uniform float uLedge; // 1 on the windowsill, where there's no wall close behind
float cubie(vec3 q, float y, float h) { return block(q - vec3(0.0, y, 0.0), vec3(0.25, h, 0.25), 0.022); }
vec2 map(vec3 p) {
  hole = vec2(99.0 * uLedge); vec3 q = p - vec3(uCube.x, 0.25, uCube.y); q.xz = turn(uCube.z) * q.xz; loc = q; vec2 r = vec2(cubie(q, -0.0845, 0.1655), 1.0);
  q.xz = turn(0.30) * q.xz; float top = cubie(q, 0.1675, 0.0825); if (top < r.x) { r.x = top; loc = q + vec3(0.0, 0.0, 0.0); }
  for (int i = 0; i < 5; i++) {
    vec3 a = i == 0 ? vec3(-0.17, 0.085, 0.36) : i == 1 ? vec3(-0.15, 0.255, 0.345) : i == 2 ? vec3(0.228, 0.218, 0.37) : i == 3 ? vec3(0.60, 0.085, 0.46) : vec3(-0.18, 0.425, 0.37), v = (p - vec3(-0.17, 0.0, 0.40)) / MAN + vec3(-0.17, 0.0, 0.40) - a;
    if (i == 2) v = vec3(dot(v.xy, vec2(0.5, -0.866)), dot(v.xy, vec2(0.866, 0.5)), v.z); // leaning on the pile
    float l = length(v.xz), d = plate(l - 0.20, v.y, 0.085, 0.030); d = MAN * max(d, -plate(abs(l - 0.125) - 0.010, abs(v.y) - 0.085, 0.010, 0.004));
    if (d < r.x) { r = vec2(d, i == 1 || i == 2 ? 3.0 : 2.0); loc = v + vec3(0.0, float(i) * 2.0, 0.0); }
  }
  return r;
}
void paint(float m, vec3 w, vec3 n) {
  float i = floor((w.y + 0.5) / 2.0); vec3 v = vec3(w.x, w.y - i * 2.0, w.z); bool light = m > 2.5;
  vec3 wood = timber(v.xz * vec2(1.4, 2.0) + vec2(0.0, v.y), 40.0 + i, light ? vec3(0.56, 0.40, 0.22) : vec3(0.060, 0.046, 0.040), light ? vec3(0.36, 0.22, 0.10) : vec3(0.014, 0.011, 0.010)).rgb;
  if (m < 1.5) {                                       // three by three, and not solved yet
    vec3 a = abs(vec3(w.x, w.y, w.z)); vec2 uv; float face;
    if (a.y > 0.243) { uv = w.xz; face = 1.0; } else if (a.x > a.z) { uv = w.zy; face = w.x > 0.0 ? 2.0 : 3.0; } else { uv = w.xy; face = w.z > 0.0 ? 4.0 : 5.0; }
    vec2 g = uv / 0.16667 + 1.5, c = floor(g), f = fract(g) - 0.5; float pick = floor(h21(c * 3.7 + face * 11.3 + 2.0) * 6.0), d = rbox(f, vec2(0.41), 0.10);
    vec3 k = pick < 1.0 ? vec3(0.72, 0.71, 0.67) : pick < 2.0 ? vec3(0.78, 0.56, 0.02) : pick < 3.0 ? vec3(0.50, 0.012, 0.015) : pick < 4.0 ? vec3(0.78, 0.16, 0.008) : pick < 5.0 ? vec3(0.010, 0.075, 0.36) : vec3(0.008, 0.22, 0.050);
    base = mix(k, vec3(0.010), smoothstep(-0.02, 0.02, d)); shine = 1.6; tight = 70.0;
  } else { base = wood; shine = 1.0; tight = 45.0; }
}`;

  // A small electric fire with two bars, stood on the floor. One unit is its width.
  // Made of: 1 the case, with a polished hollow behind the bars, 3 bar, 4 the wires in front, 5 feet, knob and flex.
  const HEATER = `
uniform float uTree; uniform vec3 uFire; // how far from the wall, which way it faces, and whether it's on
vec2 map(vec3 p) {
  vec3 q = p - vec3(0.0, 0.0, uFire.x); q.xz = turn(uFire.y) * q.xz; loc = q; float y = q.y - 0.55, bowl = length(vec2(y, q.z - 0.16)) - 0.265;
  vec2 r = vec2(max(block(q - vec3(0.0, 0.53, 0.0), vec3(0.50, 0.38, 0.15), 0.06), -max(abs(q.x) - 0.43, bowl)), 1.0);
  r = both(r, vec2(max(length(vec2(abs(y) - 0.105, q.z - 0.030)) - 0.021, abs(q.x) - 0.435), 3.0));
  vec3 g = vec3(q.x - 0.094 * clamp(floor(q.x / 0.094 + 0.5), -4.0, 4.0), y, q.z - 0.172 - 0.03 * cos(y * 5.8));
  r = both(r, vec2(0.7 * min(max(length(g.xz) - 0.0065, abs(y) - 0.285), max(length(g.yz) - 0.0065, abs(q.x) - 0.40)), 4.0));
  vec3 a = vec3(abs(q.x) - 0.36, q.y - 0.085, q.z); float black = min(block(a, vec3(0.035, 0.085, 0.045), 0.015), block(a + vec3(0.0, 0.06, 0.0), vec3(0.040, 0.024, 0.215), 0.018));
  black = min(black, plate(length(q.xz - vec2(0.33, -0.01)) - 0.050, q.y - 0.925, 0.022, 0.008));
  r = both(r, vec2(black, 5.0));
  // Its flex runs along the floor to a double socket on the wall, with its two switches side by side in the middle. The other half's for the tree's lights, in December: uTree is how far off the floor's flex comes up.
  // It droops out of the back, wanders over the boards and curls up to its plug, the way a cord does: each of these is where it's heading, and it turns gently half way to the next.
  vec2 foot = vec2(-0.40, -0.13) * turn(uFire.y); vec3 a0 = vec3(foot.x, 0.22, foot.y + uFire.x), a1 = vec3(foot.x - 0.20, 0.012, foot.y + uFire.x + 0.03), a2 = vec3(-0.90, 0.012, 0.60), a3 = vec3(-0.98, 0.012, 0.26), a4 = vec3(-0.722, 0.012, 0.13), a5 = vec3(-0.722, 0.38, 0.090);
  float flex = min(min(bend(p, a0, a1, (a1 + a2) * 0.5), bend(p, (a1 + a2) * 0.5, a2, (a2 + a3) * 0.5)), min(bend(p, (a2 + a3) * 0.5, a3, (a3 + a4) * 0.5), bend(p, (a3 + a4) * 0.5, a4, a5))) - 0.012;
  vec3 k = p - vec3(-0.81, 0.44, 0.020); vec3 q1 = k - vec3(0.088, -0.010, 0.052); if (uTree > 0.5) { q1.x = min(abs(k.x), 1.0) - 0.088; flex = min(flex, min(bend(p, vec3(-0.898, 0.38, 0.090), vec3(-0.898, 0.012, 0.13), vec3(-1.12, 0.012, 0.10)) - 0.012, seg(p, vec3(-1.12, 0.012, 0.10), vec3(-1.30, 0.012, 0.10), 0.012, 0.012))); }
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

  // A basket for waste paper, with some in it, and a ball of it that missed. One unit is how high it is. Made of: 1 basket, 2 its rim, 3 paper.
  const BIN = `
uniform vec4 uBin; // how far from the wall, how far it's turned, and where the one that missed is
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
  vec3 q = p - vec3(0.0, 0.0, uBin.x); q.xz = turn(uBin.y) * q.xz; loc = q; float l = length(q.xz), y = clamp(q.y, 0.0, 1.0), wide = mix(0.300, 0.395, y), a = atan(q.z, q.x);
  float side = max((abs(l - wide) - 0.016 - 0.007 * cos(a * 28.0) * cos(floor(y * 17.0) * 3.14159)) * 0.75, max(-q.y, q.y - 0.965)); side = min(side, max(l - 0.30, abs(q.y - 0.03) - 0.02));
  vec2 r = both(vec2(side, 1.0), vec2(length(vec2(l - 0.395, q.y - 0.965)) - 0.030, 2.0));
  return both(r, vec2(heap(q, p), 3.0));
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

  // The clock on the wall, which tells the right time. One unit is half its width. Made of: 1 its wooden rim, 2 the face.
  const CLOCK = `
uniform vec2 uTime; // which way the hands point
vec2 map(vec3 p) { loc = p; float r = length(p.xy); return both(vec2(plate(abs(r - 0.905) - 0.095, p.z - 0.11, 0.11, 0.060), 1.0), vec2(plate(r - 0.84, p.z - 0.055, 0.055, 0.004), 2.0)); }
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
  glow = mix(vec3(0.050, 0.054, 0.060), vec3(0.046, 0.030, 0.015), uEve) * (smoothstep(0.10, 0.16, c) * smoothstep(0.44, 0.38, c) + 0.6 * smoothstep(0.48, 0.52, c) * smoothstep(0.60, 0.56, c)) * (1.0 - 0.5 * uWear * rough(w.xy * 7.0));
}`;

  // A lamp with an enamelled tin shade, hung from the roof by its flex. One unit is half its width, and y starts at the shade's rim.
  // Made of: 1 the shade, 2 the bulb, 3 the fitting, 4 the flex.
  const LAMP = `
uniform vec3 uHang;           // how far out from the wall it hangs, and how far it's tipped
uniform vec3 uBulb;           // where the bulb is in the picture, and how big the shade is there
vec2 map(vec3 p) {
  p.z -= uHang.x; p.y -= 6.0; p.xy = turn(uHang.y) * p.xy; p.zy = turn(uHang.z) * p.zy; p.y += 6.0; loc = p; vec2 q = vec2(length(p.xz), p.y);
  float t = clamp((q.x - 0.17) / 0.81, 0.0, 1.0), y = 0.66 * (1.0 - t * t * (1.55 - 0.55 * t)) + 0.01, shell = max(abs(q.y - y) * 0.60 - 0.012, max(q.x - 0.985, 0.16 - q.x)); // a bell, spun out of sheet metal
  shell = min(shell, length(vec2(q.x - 0.985, q.y - 0.012)) - 0.026);
  vec2 r = vec2(shell, 1.0); r = both(r, vec2(max(length(vec3(p.x, p.y - 0.10, p.z)) - 0.235, -99.0), 2.0));
  r = both(r, vec2(min(plate(q.x - 0.165, p.y - 0.76, 0.15, 0.05), plate(q.x - 0.10, p.y - 0.40, 0.24, 0.03)), 3.0));
  return both(r, vec2(max(q.x - 0.030, 0.8 - p.y), 4.0));
}
void paint(float m, vec3 w, vec3 n) {
  if (m > 3.5) { base = vec3(0.075, 0.050, 0.036) * (0.7 + 0.5 * step(0.5, fract(w.y * 9.0 + atan(w.z, w.x) * 0.32))); shine = 0.1; return; } // twisted, and covered in cloth
  if (m > 2.5) { base = vec3(0.020, 0.018, 0.017); shine = 0.9; glow = vec3(0.10, 0.045, 0.012) * uEve * smoothstep(0.60, 0.20, w.y); return; }
  if (m > 1.5) { base = vec3(0.62, 0.60, 0.55); shine = 1.4; tight = 80.0; glow = mix(vec3(0.05), vec3(5.2, 3.7, 1.9), uEve); return; }
  bool in_ = dot(n.xz, w.xz) < 0.0 || n.y < -0.3; float r = length(w.xz), chip = uWear * smoothstep(0.66, 0.74, rough(w.xz * 6.0 + w.y * 5.0) * 0.55 + rough(w.xz * 21.0 + 7.0) * 0.45 + 0.13 * smoothstep(0.80, 1.0, r));
  base = in_ ? vec3(0.66, 0.63, 0.55) : vec3(0.020, 0.088, 0.064); shine = 1.3; tight = 55.0; base *= 1.0 - 0.45 * uWear * smoothstep(0.35, 0.75, rough(w.xz * 2.1 + 9.0)) * (in_ ? 0.5 : 1.0);
  base = mix(base, mix(vec3(0.012), vec3(0.14, 0.052, 0.018), rough(w.xz * 33.0)), chip); shine *= 1.0 - chip;
  if (in_) glow = base * vec3(2.6, 1.55, 0.66) * uEve * (1.0 - 0.45 * r); else glow = vec3(0.012, 0.010, 0.003) * uEve;
}`;
  const LAMPLIGHT = LOOK.replace('  o = s * 0.25;', `  o = s * 0.25; float d = length(vP - uBulb.xy) / uBulb.z; vec2 fade = smoothstep(vec2(3.4, 2.6), vec2(1.6, 1.0), abs(vP - uBulb.xy) / uBulb.z);
  o.rgb += vec3(1.0, 0.62, 0.27) * uEve * fade.x * fade.y * (0.42 * exp(-d * 2.6) + 0.14 * exp(-d * 0.9)); // the glow round it`).replace('for (int i = 0; i < 4; i++) s +=', 'if (abs(vP.x - uBulb.x) < 1.25 * uBulb.z && vP.y - uBulb.y < 0.6 * uBulb.z) for (int i = 0; i < 4; i++) s +=');

  // What's laid on top of the table: a game of klondike, which is yours if you've one going. `game` is as in klondike-rules.js, and without one there's nothing,
  // as closeup.js does the cards when we're sitting at the table. The box they came in stays on the windowsill.
  function patience(game, back, worn = true) {
    const S = 1704, c = document.createElement('canvas'), x = c.getContext('2d'), u = S / 2 / LAID, { W, H } = Cards; c.width = c.height = S; x.scale(u, u); x.translate(LAID, LAID); // the table's own units, from its middle
    const put = ([px, py], k, up) => { const [a, dx, dy] = Cards.lean(k, game.sheet); x.save(); x.translate(px + dx, py + dy); x.rotate(a); x.save(); x.shadowColor = 'rgba(0, 8, 4, .6)'; x.shadowBlur = 0.016 * u; x.shadowOffsetX = -0.006 * u; x.shadowOffsetY = 0.004 * u; Cards.outline(x); x.fillStyle = Cards.EDGE; x.fill(); x.restore(); up ? Cards.front(x, k) : Cards.back(x, back); if (worn) Cards.use(x, up ? k : Cards.backOf(k, game.sheet)); x.strokeStyle = 'rgba(40, 30, 20, .35)'; x.lineWidth = 0.0022; Cards.outline(x); x.stroke(); x.restore(); };
    if (game) {
      game.piles.forEach((l, i) => { const at = Cards.spread(l.length, game.down[i]); l.forEach((k, j) => put([Cards.column(i), at[j]], k, j >= game.down[i])); });
      game.homes.forEach((l, i) => { if (l.length) put(Cards.home(i), l.at(-1), true); }); const n = Math.min(3, game.waste.length); game.waste.slice(-n).forEach((k, i) => put([Cards.waste[0] + i * Cards.fan, Cards.waste[1]], k, true));
      if (game.stock.length) put(Cards.stock, game.stock.at(-1), false); // the top of the pack: it's a block of its own in the room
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

  // The dartboard's face.
  function art(worn, size = 1024) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = size; x.scale(size / 1024, size / 1024);
    const C = 512, R = 512 / 0.95, ring = (a, b, r1, r2, fill) => { x.beginPath(); x.arc(C, C, r2, a, b); x.arc(C, C, r1, b, a, true); x.fillStyle = fill; x.fill(); };
    x.fillStyle = '#131313'; x.fillRect(0, 0, 1024, 1024);
    const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], at = r => r * R, step = Math.PI / 10;
    order.forEach((n, i) => {
      const a = i * step - Math.PI / 2 - step / 2, b = a + step, plain = i % 2 ? '#d8c9a0' : '#1d1b19', bright = i % 2 ? '#1f7a44' : '#b3262a';
      ring(a, b, at(0.07), at(0.72), plain); ring(a, b, at(0.415), at(0.455), bright); ring(a, b, at(0.68), at(0.72), bright);
      x.font = `600 ${at(0.125)}px Bahnschrift, "Segoe UI", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e8e4da';
      x.fillText(n, C + Math.cos(a + step / 2) * at(0.815), C + Math.sin(a + step / 2) * at(0.815));
    });
    ring(0, 7, 0, at(0.066), '#1f7a44'); ring(0, 7, 0, at(0.028), '#b3262a');
    x.strokeStyle = '#b9b7b0'; x.lineWidth = 2.6; x.beginPath();
    for (const r of [0.028, 0.066, 0.415, 0.455, 0.68, 0.72]) { x.moveTo(C + at(r), C); x.arc(C, C, at(r), 0, 7); }
    for (let i = 0; i < 20; i++) { const a = (i - 0.5) * step; x.moveTo(C + Math.cos(a) * at(0.066), C + Math.sin(a) * at(0.066)); x.lineTo(C + Math.cos(a) * at(0.735), C + Math.sin(a) * at(0.735)); }
    x.stroke(); if (worn) use(x, at, C);
    return c;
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

  const of = part => SHAPES + (part === DARTS || part === TABLE ? STUFF : '') + part + (part === LAMP ? LAMPLIGHT : LOOK);
  return { lid, onSill, darts: of(DARTS), window: of(WINDOW), table: of(TABLE), shelf: of(SHELF), heater: of(HEATER), bin: of(BIN), clock: of(CLOCK), lamp: of(LAMP), art, crumple, patience, dealt, left, MADE, SLATE: { x: +SLATE.x, hx: +SLATE.hx, hy: +SLATE.hy, z: +SLATE.z }, TOP: CARDTABLE.TOP, BACK: CARDTABLE.BACK };
})();
