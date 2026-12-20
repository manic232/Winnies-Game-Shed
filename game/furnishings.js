// The solid things in the shed, for shed.js: a dartboard, the window, a card table and stool, and what's
// lying on the shelf. The view from the window is painted in village.js. Each group has map(), which says how far any point is
// from the nearest thing and what that is made of, and paint(), which colours it. Lengths are in units, with
// y upwards and z out from the wall. map() also leaves `loc`, the place within the thing itself.
const Furnishings = (() => {
  // Nobody puts things back in quite the same place, so each time the game starts everything's been left a little differently.
  const any = (a, b) => a + Math.random() * (b - a), one = list => list[Math.floor(Math.random() * list.length)], near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), about = (p, d) => p.map(v => v + any(-d, d));
  const left = (() => {
    const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], at = (n, r) => { const a = order.indexOf(n) * Math.PI / 10; return [Math.sin(a) * r, Math.cos(a) * r]; };
    const aim = one([at(20, 0.43), at(20, 0.43), at(20, 0.43), at(19, 0.43), at(18, 0.43), at(16, 0.70), at(20, 0.70), [0, 0]]), darts = []; // three darts thrown at one thing, more or less
    while (darts.length < 3) { const w = any(0.05, 0.34), a = any(0, 6.28), p = [aim[0] + Math.cos(a) * w, aim[1] + Math.sin(a) * w]; if (Math.hypot(...p) < 0.80 && darts.every(d => near(d, p) > 0.10)) darts.push(p); }
    const tilt = darts.map(() => { const v = [any(-0.30, 0.30), any(0.06, 0.26), 0.9], l = Math.hypot(...v); return v.map(k => k / l); });
    const mug = about(one([[0.70, 0.52], [0.44, 0.66], [0.04, 0.67], [0.71, -0.62], [0.36, -0.64]]), 0.04), box = about(one([[-0.68, 0.64], [-0.34, 0.66], [0.62, -0.64], [0.66, 0.62], [0.10, 0.67]].filter(p => near(p, mug) > 0.52)), 0.03);
    // Places on the table are [across, towards the player], and the last of each three is how far it's turned.
    return { darts, tilt, mug: [...mug, any(-1.5, 0.9)], pack: [...about([-0.742, -0.565], 0.022), any(-0.14, 0.14)], box: [...box, any(-0.7, 0.7)], stool: [any(-0.28, 0.28), any(0.84, 1.16), any(0, 1.57)], cube: [any(-0.95, -0.82), any(0.32, 0.46), any(0, 1.57)], heater: [any(-0.04, 0.04), any(-0.10, 0.24)] };
  })();
  const SHAPES = `
in vec2 vP;
uniform vec3 uAt;             // where its middle is on the wall, and its size
uniform float uFrom;          // how far out it reaches
uniform bool uSideOn;         // on the side wall
uniform float uStand;         // how far out the shelf or floor it stands on goes, or 0 if it's hanging up
uniform sampler2D uArt;
uniform vec4 uView;           // how the view outside fits the picture
vec3 gaze = vec3(0.0);        // from where we are to what we're looking at
vec2 scr, hole = vec2(0.0);   // where we are in the picture; the opening the window's in
vec3 loc, base, glow = vec3(0.0); float metal = 0.0, shine = 0.2, tight = 30.0;
vec2 both(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float seg(vec3 p, vec3 a, vec3 b, float r, float s) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(r, s, h); }
float block(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float plate(float d, float z, float half_, float r) { vec2 q = vec2(d + r, abs(z) - half_ + r); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; } // an outline given some thickness
float nail(vec3 p, vec2 at, float out_) { return min(plate(length(p.xy - at) - 0.026, p.z, out_, 0.004), plate(length(p.xy - at) - 0.058, p.z - out_, 0.012, 0.006)); }
vec3 art(vec2 uv, float across) { return pow(textureLod(uArt, uv, max(0.0, log2(across / (uAt.z * uPx * 100.0)))).rgb, vec3(2.2)); } // across: picture pixels to a unit
void iron(float rust) { base = mix(vec3(0.105, 0.102, 0.10), vec3(0.11, 0.048, 0.020), rust); metal = 0.7 - 0.5 * rust; }
`;

  const LOOK = `
vec3 corner(int i) { return 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0); }
vec4 look(vec2 P) {           // colour, already multiplied by how solid it is here
  vec3 rd = ray(P), ro = uCam, light = mix(SUN, LAMP, uEve); float strength = 1.0; scr = P;
  if (uSideOn) { rd = vec3(rd.z, rd.y, -rd.x); ro = vec3(ro.z, ro.y, uCorner - ro.x); light = mix(vec3(0.35, -0.50, 0.80), vec3(0.50, -0.65, 0.60), uEve); strength = mix(0.62, 0.92, uEve); }
  if (uSideOn && uStand > 0.0) { light = mix(vec3(0.70, -0.50, -0.62), vec3(0.86, -0.72, 0.40), uEve); strength = 0.92; } // out in the room, where the sun reaches
  rd.y = -rd.y; light = normalize(light * vec3(1.0, -1.0, 1.0)); ro = vec3(ro.x - uAt.x, uAt.y - ro.y, ro.z) / uAt.z; vec3 at = ro + rd * (ro.z - uFrom) / -rd.z;
  vec3 p = at, n = vec3(0.0, 0.0, 1.0), from = at, w = vec3(0.37); float m = 0.0, sh = 1.0, ao = 0.0, t = 0.02; int stage = 0, k = 0;
  // (w doesn't start at nought, because Windows' shader compiler then takes it for whole numbers all the way through.)
  // One loop does it all: in from the room until something's there, round it to find which way it faces,
  // back towards the light to see what's in the way, and out a little to see how hemmed in it is.
  for (int i = 0; i < 200; i++) {
    vec2 d = map(at); bool next = false;
    if (stage == 0) {
      if (d.x < 0.0012) { m = d.y; w = loc; p = at; n = vec3(0.0); stage = 1; at = p + corner(0) * 0.003; }
      else {
        at += rd * max(d.x, 0.0012);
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

  // The dartboard. Made of: 1 board, 2 dart, 3 flight.
  const DARTS = `
uniform vec3 uDart[3], uTilt[3]; // where each one went in, and which way it droops
vec2 map(vec3 p) {
  vec3 b = p - vec3(0.0, 0.0, 0.10); loc = b; vec2 r = vec2(plate(length(b.xy) - 0.95, b.z, 0.10, 0.03), 1.0);
  for (int i = 0; i < 3; i++) {
    vec3 u = uTilt[i], v = b - uDart[i]; float t = dot(v, u); vec3 s = normalize(cross(u, vec3(0.2, 1.0, 0.0))), w = cross(s, u); vec2 q = vec2(dot(v, s), dot(v, w)); float l = length(q);
    float d = max(l - (t < 0.10 ? 0.006 : t < 0.32 ? 0.026 - 0.003 * step(0.5, fract(t * 34.0)) : 0.011), max(-t, t - 0.52)) * 0.7;
    if (d < r.x) { r = vec2(d, 2.0); loc = v; }
    float f = max(min(abs(q.x), abs(q.y)) - 0.0035, max(max(abs(q.x), abs(q.y)) - 0.092 * smoothstep(0.40, 0.50, t), max(0.42 - t, t - 0.68))) * 0.7;
    if (f < r.x) { r = vec2(f, 3.0); loc = v; }
  }
  return r;
}
void paint(float m, vec3 w, vec3 n) {
  if (m < 1.5) {
    if (n.z > 0.5) { base = art(vec2(0.5 + w.x / 1.9, 0.5 - w.y / 1.9), 539.0) * (0.72 + 0.5 * noise(w.xy * 95.0)); base = mix(base, base * 0.70 + 0.02, 0.8 * uWear * smoothstep(0.52, 0.70, noise(w.xy * 60.0))); }
    else base = mix(vec3(0.012, 0.012, 0.013), vec3(0.16, 0.125, 0.085), uWear * smoothstep(0.50, 0.75, rough(w.xy * 13.0 + w.z * 9.0))); // the rim, scuffed through to the fibre
    shine = 0.06;
  } else if (m < 2.5) { base = w.z < 0.10 || w.z > 0.29 ? vec3(0.30) : vec3(0.52, 0.34, 0.11); metal = 1.0; }
  else { base = vec3(0.42, 0.018, 0.022); shine = 0.7; }
}`;

  // The window: an opening in the side wall, lined and framed in the shed's own timber. One unit is the width of a game
  // box. Made of: 1 the boards round it, 1.4 the part that opens, 1.6 the lining, 2 glass, 3 sill, 4 iron.
  const WINDOW = `
const vec2 GAP = vec2(0.87, 0.47);
vec2 map(vec3 p) {
  hole = GAP; loc = p; vec2 q = abs(p.xy) - GAP; float in_ = max(q.x, q.y);
  vec2 r = vec2(min(block(vec3(q.x - 0.070, p.y, p.z - 0.026), vec3(0.072, 0.47, 0.028), 0.008), block(vec3(p.x, p.y - 0.548, p.z - 0.032), vec3(1.035, 0.078, 0.034), 0.008)), 1.0); // one each side, and one across the top
  r = both(r, vec2(max(max(-in_, in_ - 0.05), abs(p.z + 0.11) - 0.11), 1.6));
  r = both(r, vec2(plate(abs(rbox(p.xy, GAP - 0.034, 0.004)) - 0.034, p.z + 0.145, 0.024, 0.007), 1.4));
  r = both(r, vec2(block(p - vec3(0.0, 0.0, -0.155), vec3(GAP, 0.006), 0.002), 2.0));
  r = both(r, vec2(block(p - vec3(0.0, -0.490, 0.005), vec3(1.015, 0.026, 0.140), 0.010), 3.0));
  r = both(r, vec2(block(p - vec3(0.0, -0.560, 0.018), vec3(0.950, 0.050, 0.018), 0.006), 1.2));
  return both(r, vec2(min(seg(p, vec3(-0.16, -0.425, -0.105), vec3(0.16, -0.425, -0.105), 0.008, 0.008), length(p - vec3(0.16, -0.425, -0.105)) - 0.015), 4.0)); // the stay
}
vec3 undo(vec3 y) { y = min(y, 0.97); vec3 a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y; return (-b + sqrt(b * b + 0.56 * a * y)) / (2.0 * a); } // finish() backwards, so the view keeps its own colours
void paint(float m, vec3 w, vec3 n) {
  if (m > 1.8 && m < 2.2) {
    vec2 d = GAP - 0.068 - abs(w.xy), wave = vec2(noise(w.xy * vec2(7.0, 3.0)), noise(w.xy * vec2(3.0, 8.0) + 9.0)) - 0.5; // old glass isn't quite flat
    vec2 uv = (scr - uView.xy) * uView.zw + wave * 0.006; uv = clamp(uv, 0.004, 0.996) * vec2(1.0, 0.5); float lod = max(0.0, log2(uView.z * 1200.0 / (uPx * 100.0)));
    vec3 view = mix(textureLod(uArt, uv, lod).rgb, textureLod(uArt, uv + vec2(0.0, 0.5), lod).rgb, uEve);
    // A couple of smears where somebody wiped it with a sleeve, and dust in the corners.
    vec2 a = mat2(0.90, 0.44, -0.44, 0.90) * (w.xy - vec2(-0.46, -0.16)), b = mat2(0.80, -0.60, 0.60, 0.80) * (w.xy - vec2(0.30, 0.02)); a.y += a.x * a.x * 1.6; b.y -= b.x * b.x * 1.2;
    float smear = smoothstep(0.075, 0.01, abs(a.y)) * smoothstep(0.24, 0.05, abs(a.x)) * (0.25 + 0.75 * noise(a * vec2(6.0, 120.0))) + 0.8 * smoothstep(0.060, 0.01, abs(b.y)) * smoothstep(0.19, 0.04, abs(b.x)) * (0.25 + 0.75 * noise(b * vec2(6.0, 130.0) + 4.0));
    float dust = exp(-min(d.x, d.y) * 45.0) * 0.5 + exp(-(d.x + d.y) * 17.0) * 0.9; dust *= 0.5 + noise(w.xy * 34.0) * 0.8;
    float haze = uWear * (smear * mix(0.46, 0.34, uEve) + dust * 0.26); vec3 grey = mix(vec3(0.86, 0.87, 0.85), vec3(0.42, 0.35, 0.29), uEve);
    float cloudy = abs(uWet) * (1.0 - 0.75 * uEve * smoothstep(0.12, 0.35, view.r - view.b) * smoothstep(0.75, 0.85, uv.y * 2.0 + 0.25)); vec3 dull = vec3(dot(view, vec3(0.30, 0.55, 0.15))) * (uWet < 0.0 ? vec3(0.97, 1.0, 1.04) : vec3(0.74, 0.79, 0.84)) + (uWet < 0.0 ? 0.04 : 0.02); // overcast, and misty further off
    view = mix(view, mix(dull, mix(vec3(0.66, 0.70, 0.74), vec3(0.20, 0.22, 0.30), uEve), 0.62 * smoothstep(0.75, 0.20, uv.y * 2.0)), 0.72 * cloudy);
    view = mix(view, grey, clamp(haze, 0.0, 0.6)); view = view * 0.965 + 0.018;
    vec2 q = (w.xy - vec2(-0.50, 0.26)) * vec2(1.0, 1.3); view += uEve * vec3(0.30, 0.19, 0.085) * exp(-dot(q, q) * 55.0) * 0.8; // the lamp, reflected
    glow = undo(pow(view, vec3(2.2))); base = vec3(0.004); shine = 0.25; tight = 90.0; return;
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

  // A card table set up under the window with a game of patience laid out on it, a mug of coffee, and a wooden stool pushed under it. The
  // player has their back to us, so once it's turned x runs from their left to their right and z towards them, from the table's middle.
  // Made of: 1 baize, 2 edge, 2.5 legs, 3 cards and their box, 4 stool's legs, 5 its seat, 6 mug, 9 iron.
  const TABLE = `
const float STOOL = 1.25; // its size
uniform vec3 uMug, uPack, uCase, uStool; // where each has been left, and how far it's turned
const float TOP = 1.32, BACK = 1.13; // how high the table is, and how far its middle is from the wall
vec2 map(vec3 p) {
  vec3 c = vec3(BACK - p.z, p.y - TOP, p.x), t = c, a = vec3(abs(c.x), c.y, abs(c.z)); loc = c;
  vec2 r = vec2(plate(abs(rbox(c.xz, vec2(0.945), 0.085)) - 0.065, c.y, 0.046, 0.020), 2.0);
  r = both(r, vec2(block(c, vec3(0.93, 0.034, 0.93), 0.008), 1.0));
  float legs = block(vec3(a.x - 0.83, c.y + 0.68, a.z - 0.83), vec3(0.040, 0.65, 0.040), 0.012);
  legs = min(legs, min(block(vec3(a.x - 0.85, c.y + 0.115, c.z), vec3(0.018, 0.075, 0.80), 0.006), block(vec3(c.x, c.y + 0.115, a.z - 0.85), vec3(0.80, 0.075, 0.018), 0.006))); r = both(r, vec2(legs, 2.5));
  r = both(r, vec2(min(seg(a, vec3(0.83, -0.52, 0.80), vec3(0.83, -0.17, 0.50), 0.011, 0.011), seg(a, vec3(0.80, -0.52, 0.83), vec3(0.50, -0.17, 0.83), 0.011, 0.011)), 9.0)); // the stays that lock the legs
  vec3 b = c - vec3(uCase.x, 0.066, uCase.y), k = c - vec3(uPack.x, 0.046, uPack.y); b.xz = turn(uCase.z) * b.xz; k.xz = turn(uPack.z) * k.xz;
  r = both(r, vec2(min(block(k, vec3(0.102, 0.013, 0.144), 0.003), block(b, vec3(0.113, 0.032, 0.158), 0.005)), 3.0)); // the rest of the pack, and the box it came in
  b = c - vec3(uMug.x, 0.034, uMug.y); float l = length(b.xz), cup = max(plate(l - 0.122, b.y - 0.145, 0.145, 0.018), -max(l - 0.106, 0.274 - b.y)); // full nearly to the brim
  b.xz = turn(uMug.z) * b.xz; cup = min(cup, max(length(vec2(length(vec2(b.x - 0.122, (b.y - 0.150) * 0.85)) - 0.078, b.z * 0.8)) - 0.017, 0.112 - l)); r = both(r, vec2(cup, 6.0));
  // The stool: a round seat, dished a little, on four legs that lean outwards, with a rail between each pair.
  c = (t + vec3(-uStool.x, TOP, -uStool.y)) / STOOL; c.xz = turn(uStool.z) * c.xz; l = length(c.xz); vec3 q = vec3(abs(c.x), c.y, abs(c.z));
  float seat = plate(l - 0.335, c.y - 0.800 + 0.016 * smoothstep(0.30, 0.05, l), 0.042, 0.020) * STOOL; if (seat < r.x) { r = vec2(seat, 5.0); loc = c; }
  float leg = min(seg(q, vec3(0.170, 0.77, 0.170), vec3(0.262, 0.0, 0.262), 0.036, 0.027), min(seg(q, vec3(0.0, 0.27, 0.230), vec3(0.230, 0.27, 0.230), 0.019, 0.019), seg(q, vec3(0.214, 0.40, 0.0), vec3(0.214, 0.40, 0.214), 0.019, 0.019))) * STOOL;
  if (leg < r.x) { r = vec2(leg, 4.0); loc = c; }
  return r;
}
// What's laid on the baize, seen from straight above. It's nearly edge on to us, so it's blurred more one way than the other.
vec4 laid(vec3 w) {
  float far = length(gaze.xyz) / (uLens.x * uPx * 100.0); vec2 f = normalize(vec2(-gaze.z, gaze.x)), k = vec2(0.5 / 0.92);
  return textureGrad(uArt, w.xz * k + 0.5, vec2(-f.y, f.x) * far * k, f * far * k * length(gaze.xyz) / max(abs(gaze.y), 0.01));
}
void paint(float m, vec3 w, vec3 n) {
  if (m > 8.5) { iron(0.45 * uWear); return; }
  if (m > 5.5) {                                  // blue and white stripes, and coffee
    float h = w.y - 0.034, l = length(w.xz - uMug.xy); shine = 1.6; tight = 70.0;
    if (l < 0.108 && h < 0.278) { base = mix(vec3(0.026, 0.010, 0.004), vec3(0.15, 0.075, 0.030), smoothstep(0.092, 0.106, l)); return; }
    base = mix(vec3(0.66, 0.63, 0.55), vec3(0.020, 0.075, 0.23), l > 0.142 || l < 0.112 ? 0.0 : smoothstep(0.28, 0.22, abs(fract(h / 0.084 + 0.18) - 0.5)) * step(h, 0.272));
    base = mix(base, vec3(0.16, 0.075, 0.028), uWear * 0.6 * smoothstep(0.010, 0.004, abs(w.x - uMug.x + 0.045)) * step(uMug.y, w.z) * smoothstep(0.185, 0.215, h)); return; // a drip down the side
  }
  if (m > 3.5) {                                  // plain pale wood, polished by years of sitting on it
    bool seat = m > 4.5; float l = length(w.xz), board = floor(w.x / 0.23 + 0.5), s = seat ? 60.0 + board : 70.0 + sign(w.x) + 2.0 * sign(w.z);
    base = timber(seat ? vec2(w.z, w.x + w.y * 0.5) * vec2(1.2, 1.7) : vec2(w.y, (w.x + w.z) * 1.4), s, vec3(0.43, 0.285, 0.150), vec3(0.225, 0.128, 0.058)).rgb; float worn = fbm(w.xz * 7.0 + w.y * 3.0 + s);
    if (seat) base *= 1.0 - 0.70 * smoothstep(0.0045, 0.0015, abs(abs(w.x) - 0.115)); // made from three boards
    base = mix(base, base * vec3(1.28, 1.24, 1.16), uWear * (seat ? smoothstep(0.30, 0.10, l) * 0.8 : 0.0)); base *= 1.0 - uWear * 0.45 * smoothstep(0.45, 0.75, worn) * (seat ? smoothstep(0.12, 0.34, l) : smoothstep(0.75, 0.0, w.y) + 0.2);
    base = mix(base, vec3(0.045, 0.027, 0.015), uWear * 0.7 * smoothstep(0.80, 0.90, rough((seat ? w.xz : w.yx) * 26.0) * 0.6 + rough((seat ? w.xz : w.yz) * 9.0) * 0.4)); shine = seat ? 0.55 : 0.35; return;
  }
  float worn = fbm(w.xz * 4.0);
  if (m > 2.8) { vec4 c = laid(w); base = n.y > 0.5 && c.a > 0.5 ? pow(c.rgb / c.a, vec3(2.2)) : length(w.xz - uPack.xy) < 0.20 ? vec3(0.50, 0.47, 0.41) * (0.75 + 0.25 * step(0.5, fract(w.y * 190.0))) : vec3(0.36, 0.012, 0.020); shine = 0.5; return; }
  if (m < 1.5) {                                  // baize, rubbed thin in the middle, faded by the sun and spilt on
    base = vec3(0.012, 0.115, 0.058) * (0.80 + 0.4 * noise(w.xz * 270.0)) * (0.85 + 0.3 * worn); shine = 0.0;
    base = mix(base, vec3(0.080, 0.135, 0.062) * (0.8 + 0.4 * rough(w.xz * 270.0)), uWear * 0.50 * smoothstep(0.30, 0.75, rough(w.xz * 1.7 + 8.0)));
    base = mix(base, vec3(0.130, 0.140, 0.078) * (0.75 + 0.5 * rough(w.xz * vec2(190.0, 230.0) + 20.0)), uWear * 0.6 * smoothstep(0.60, 0.90, worn * 0.62 + rough(w.xz * 9.0 + 3.0) * 0.22 + 0.24 * smoothstep(0.35, 0.85, max(abs(w.x), abs(w.z)))));
    for (int i = 0; i < 3; i++) base = mix(base, vec3(0.030, 0.018, 0.007), uWear * (i < 1 ? 0.85 : 0.62) * smoothstep(0.021, 0.006, abs(length(w.xz - (i < 1 ? uMug.xy + vec2(-0.12, 0.08) : i < 2 ? vec2(0.30, 0.60) : vec2(-0.26, 0.52))) - 0.118) + 0.014 * rough(w.xz * 23.0 + float(i)))); // where the mug has stood before
    vec4 c = laid(w); base = mix(base, pow(c.rgb / max(c.a, 0.01), vec3(2.2)), c.a); shine = 0.6 * c.a; return;
  }
  // The varnish has worn off the corners and the front edge, and it's been knocked about.
  bool leg = m > 2.2; vec2 at = leg ? vec2(w.y, w.x + w.z) : abs(w.z) > abs(w.x) ? w.xz : w.zx;
  vec3 wood = timber(at * vec2(1.0, 1.5), 80.0 + m + sign(w.z) + 3.0 * sign(w.x), vec3(0.30, 0.150, 0.064), vec3(0.130, 0.056, 0.022)).rgb; worn = fbm(at * vec2(4.0, 9.0) + m);
  float off = uWear * smoothstep(0.50, 0.66, worn * 0.7 + (leg ? 0.12 : 0.30 * smoothstep(1.02, 1.30, length(w.xz)) + 0.10)), nick = uWear * 0.75 * smoothstep(0.80, 0.90, rough(at * 31.0) * 0.6 + rough(at * 11.0) * 0.4);
  base = mix(wood * (1.0 - 0.35 * uWear * smoothstep(0.4, 0.7, worn)), mix(wood, vec3(dot(wood, vec3(0.36, 0.50, 0.14))), 0.5) * vec3(1.75, 1.62, 1.45) + 0.012, off * 0.75); base = mix(base, vec3(0.030, 0.018, 0.010), nick); shine = 0.7 * (1.0 - off); tight = 45.0;
}`;

  // On the empty end of the shelf: a puzzle cube and a few draughts pieces.
  // Made of: 1 cube, 2 dark piece, 3 light piece.
  const SHELF = `
uniform vec3 uCube;
float cubie(vec3 q, float y, float h) { return block(q - vec3(0.0, y, 0.0), vec3(0.25, h, 0.25), 0.022); }
vec2 map(vec3 p) {
  vec3 q = p - vec3(uCube.x, 0.25, uCube.y); q.xz = turn(uCube.z) * q.xz; loc = q; vec2 r = vec2(cubie(q, -0.0845, 0.1655), 1.0);
  q.xz = turn(0.30) * q.xz; float top = cubie(q, 0.1675, 0.0825); if (top < r.x) { r.x = top; loc = q + vec3(0.0, 0.0, 0.0); }
  for (int i = 0; i < 5; i++) {
    vec3 a = i == 0 ? vec3(-0.17, 0.085, 0.36) : i == 1 ? vec3(-0.15, 0.255, 0.345) : i == 2 ? vec3(0.228, 0.218, 0.37) : i == 3 ? vec3(0.60, 0.085, 0.46) : vec3(-0.18, 0.425, 0.37), v = p - a;
    if (i == 2) v = vec3(dot(v.xy, vec2(0.5, -0.866)), dot(v.xy, vec2(0.866, 0.5)), v.z); // leaning on the pile
    float l = length(v.xz), d = plate(l - 0.20, v.y, 0.085, 0.030); d = max(d, -plate(abs(l - 0.125) - 0.010, abs(v.y) - 0.085, 0.010, 0.004));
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
uniform vec3 uFire; // how far from the wall, which way it faces, and whether it's on
vec2 map(vec3 p) {
  vec3 q = p - vec3(0.0, 0.0, uFire.x); q.xz = turn(uFire.y) * q.xz; loc = q; float y = q.y - 0.55, bowl = length(vec2(y, q.z - 0.16)) - 0.265;
  vec2 r = vec2(max(block(q - vec3(0.0, 0.53, 0.0), vec3(0.50, 0.38, 0.15), 0.06), -max(abs(q.x) - 0.43, bowl)), 1.0);
  r = both(r, vec2(max(length(vec2(abs(y) - 0.105, q.z - 0.030)) - 0.021, abs(q.x) - 0.435), 3.0));
  vec3 g = vec3(q.x - 0.094 * clamp(floor(q.x / 0.094 + 0.5), -4.0, 4.0), y, q.z - 0.172 - 0.03 * cos(y * 5.8));
  r = both(r, vec2(0.7 * min(max(length(g.xz) - 0.0065, abs(y) - 0.285), max(length(g.yz) - 0.0065, abs(q.x) - 0.40)), 4.0));
  vec3 a = vec3(abs(q.x) - 0.36, q.y - 0.085, q.z); float black = min(block(a, vec3(0.035, 0.085, 0.045), 0.015), block(a + vec3(0.0, 0.06, 0.0), vec3(0.040, 0.024, 0.215), 0.018));
  black = min(black, plate(length(q.xz - vec2(0.33, -0.01)) - 0.050, q.y - 0.925, 0.022, 0.008));
  return both(r, vec2(min(black, min(seg(q, vec3(0.40, 0.20, -0.15), vec3(0.52, 0.014, -0.25), 0.013, 0.013), seg(q, vec3(0.52, 0.014, -0.25), vec3(1.60, 0.014, -0.10), 0.013, 0.013))), 5.0));
}
void paint(float m, vec3 w, vec3 n) {
  float y = w.y - 0.55, near_ = length(vec2(abs(y) - 0.105, w.z - 0.030)), on = uFire.z; vec3 hot = vec3(1.0, 0.150, 0.012);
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

  // A game of klondike just dealt, for the top of the table: seven piles, the rest of the pack, and the box beside it.
  function patience() {
    const S = 1536, c = document.createElement('canvas'), x = c.getContext('2d'), u = S / 1.84, W = 0.205, H = 0.288; c.width = c.height = S; x.scale(u, u); x.translate(0.92, 0.92); // the table's own units, from its middle
    let seed = 11; const rand = (a, b) => a + (b - a) * (seed = seed * 48271 % 2147483647) / 2147483647, RED = '#b4161f', INK = '#17181c';
    const edge = (w, h, r) => { x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); };
    const suit = (s, px, py, k, up = 1) => { // drawn, so that it doesn't depend on which fonts there are
      x.save(); x.translate(px, py); x.scale(k, k * up); x.fillStyle = s === 1 || s === 2 ? RED : INK; x.beginPath();
      if (s === 2) { x.moveTo(0, -0.55); x.lineTo(0.40, 0); x.lineTo(0, 0.55); x.lineTo(-0.40, 0); }
      else if (s === 1) { x.moveTo(0, 0.52); x.bezierCurveTo(-0.85, -0.10, -0.40, -0.78, 0, -0.28); x.bezierCurveTo(0.40, -0.78, 0.85, -0.10, 0, 0.52); }
      else { if (s) { for (const [a, b] of [[0, -0.28], [-0.27, 0.10], [0.27, 0.10]]) { x.moveTo(a + 0.25, b); x.arc(a, b, 0.25, 0, 7); } } else { x.moveTo(0, -0.55); x.bezierCurveTo(0.90, 0.10, 0.36, 0.56, 0, 0.18); x.bezierCurveTo(-0.36, 0.56, -0.90, 0.10, 0, -0.55); } x.moveTo(-0.16, 0.55); x.lineTo(0.16, 0.55); x.lineTo(0.03, 0); x.lineTo(-0.03, 0); }
      x.fill(); x.restore();
    };
    const back = (w, h) => {
      x.save(); edge(w, h, 0.014); x.fillStyle = '#e9e2d2'; x.fill(); edge(w - 0.026, h - 0.026, 0.006); x.clip(); x.fillStyle = '#a3171f'; x.fill(); x.strokeStyle = '#e3bfb4'; x.lineWidth = 0.0028;
      for (let i = -14; i < 15; i++) { x.beginPath(); x.moveTo(i * 0.026 - 0.2, -0.2); x.lineTo(i * 0.026 + 0.2, 0.2); x.moveTo(i * 0.026 + 0.2, -0.2); x.lineTo(i * 0.026 - 0.2, 0.2); x.stroke(); }
      x.fillStyle = '#e9e2d2'; x.beginPath(); x.arc(0, 0, 0.044, 0, 7); x.fill(); x.fillStyle = '#a3171f'; x.beginPath(); x.arc(0, 0, 0.034, 0, 7); x.fill(); x.restore();
    };
    const PIPS = { 1: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]] }; PIPS[5] = [...PIPS[4], [0, 0]]; PIPS[6] = [...PIPS[4], [-1, 0], [1, 0]]; PIPS[7] = [...PIPS[6], [0, -0.5]]; PIPS[8] = [...PIPS[7], [0, 0.5]]; PIPS[9] = [...PIPS[4], [-1, -0.34], [1, -0.34], [-1, 0.34], [1, 0.34], [0, 0]]; PIPS[10] = [...PIPS[9].slice(0, 8), [0, -0.67], [0, 0.67]];
    const front = (n, s) => {
      edge(W, H, 0.014); x.fillStyle = '#f2ecdd'; x.fill(); const name = [, 'A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][n];
      for (const r of [0, Math.PI]) { x.save(); x.rotate(r); x.fillStyle = s === 1 || s === 2 ? RED : INK; x.font = '700 0.052px Georgia, serif'; x.textAlign = 'center'; x.scale(n === 10 ? 0.8 : 1, 1); x.fillText(name, (-W / 2 + 0.023) / (n === 10 ? 0.8 : 1), -H / 2 + 0.049); x.restore(); x.save(); x.rotate(r); suit(s, -W / 2 + 0.023, -H / 2 + 0.072, 0.028); x.restore(); }
      if (n < 11) for (const [a, b] of PIPS[n]) suit(s, a * 0.042, b * 0.094, n === 1 ? 0.092 : 0.046, b > 0 ? -1 : 1);
      else { // a court card: a king, queen or jack, the same either way up
        x.save(); x.beginPath(); x.rect(-0.062, -0.112, 0.124, 0.224); x.fillStyle = '#e8d9a8'; x.fill(); x.lineWidth = 0.003; x.strokeStyle = '#3a4a86'; x.stroke(); x.clip();
        for (const r of [0, Math.PI]) { x.save(); x.rotate(r); x.fillStyle = s === 1 || s === 2 ? '#a81c22' : '#23346f'; x.beginPath(); x.moveTo(-0.07, 0.002); x.lineTo(-0.048, -0.045); x.lineTo(0.048, -0.045); x.lineTo(0.07, 0.002); x.fill(); x.fillStyle = '#d9a92f'; x.fillRect(-0.011, -0.046, 0.022, 0.05); x.fillRect(-0.028, -0.100, 0.056, n === 11 ? 0.010 : 0.020); x.fillStyle = n === 12 ? '#8a5a24' : '#6b4a2a'; x.beginPath(); x.arc(0, -0.068, 0.027, 0, 7); x.fill(); x.fillStyle = '#efcfae'; x.beginPath(); x.ellipse(0, -0.067, 0.017, 0.021, 0, 0, 7); x.fill(); x.restore(); }
        x.restore(); suit(s, -0.044, -0.092, 0.034); x.save(); x.rotate(Math.PI); suit(s, -0.044, -0.092, 0.034); x.restore();
      }
    };
    const put = (px, py, turn, draw) => { x.save(); x.translate(px, py); x.rotate(turn); x.save(); x.shadowColor = 'rgba(0, 8, 4, .6)'; x.shadowBlur = 0.016 * u; x.shadowOffsetX = -0.006 * u; x.shadowOffsetY = 0.004 * u; edge(W, H, 0.014); x.fillStyle = '#e9e2d2'; x.fill(); x.restore(); draw(); x.strokeStyle = 'rgba(40, 30, 20, .35)'; x.lineWidth = 0.0022; edge(W, H, 0.014); x.stroke(); x.restore(); };
    const deck = Array.from({ length: 52 }, (_, i) => [i % 13 + 1, i / 13 | 0]), next = () => deck.splice(Math.floor(Math.random() * deck.length), 1)[0]; // spades 0, hearts 1, diamonds 2, clubs 3
    const placed = ([px, py, a], fn) => { x.save(); x.translate(px, py); x.rotate(-a); fn(); x.restore(); };
    Array.from({ length: 7 }, next).forEach(([n, s], i) => { const px = -0.742 + i * 0.225; for (let k = 0; k <= i; k++) put(px + rand(-0.004, 0.004), -0.215 + k * 0.066 + rand(-0.002, 0.002), rand(-0.020, 0.020), () => k < i ? back(W, H) : front(n, s)); });
    for (let i = 0, n = Math.floor(any(0, 4)); i < n; i++) { const c = next(); put(-0.500 + i * 0.048 + any(-0.006, 0.006), -0.565 + any(-0.008, 0.008), any(-0.08, 0.08), () => front(...c)); } // a few turned over already
    placed(left.pack, () => back(0.204, 0.288)); // the top of the pack: it's a block of its own in the room
    placed(left.box, () => { edge(0.226, 0.316, 0.004); x.fillStyle = '#a3171f'; x.fill(); x.strokeStyle = '#ead9b5'; x.lineWidth = 0.004; edge(0.196, 0.286, 0.010); x.stroke(); suit(0, 0, -0.006, 0.105); x.fillStyle = '#ead9b5'; x.font = '700 0.034px Georgia, serif'; x.textAlign = 'center'; x.fillText('PLAYING', 0, -0.085); x.fillText('CARDS', 0, 0.105); });
    return c;
  }

  // The dartboard's face.
  function art(worn) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 1024;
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

  const of = part => SHAPES + part + LOOK;
  return { darts: of(DARTS), window: of(WINDOW), table: of(TABLE), shelf: of(SHELF), heater: of(HEATER), art, patience, left };
})();
