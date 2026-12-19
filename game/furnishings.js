// The solid things in the shed, for shed.js: a dartboard, a folding chair, the window, a folding card table, and
// what's lying on the shelf. The view from the window is painted in village.js. Each group has map(), which says how far any point is
// from the nearest thing and what that is made of, and paint(), which colours it. Lengths are in units, with
// y upwards and z out from the wall. map() also leaves `loc`, the place within the thing itself.
const Furnishings = (() => {
  const SHAPES = `
in vec2 vP;
uniform vec3 uAt;             // where its middle is on the wall, and its size
uniform float uFrom;          // how far out it reaches
uniform bool uSideOn;         // on the side wall
uniform bool uShelf;          // standing on the shelf
uniform sampler2D uArt;
uniform vec4 uView;           // how the view outside fits the picture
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
  rd.y = -rd.y; light = normalize(light * vec3(1.0, -1.0, 1.0)); ro = vec3(ro.x - uAt.x, uAt.y - ro.y, ro.z) / uAt.z; vec3 at = ro + rd * (ro.z - uFrom) / -rd.z;
  vec3 p = at, n = vec3(0.0, 0.0, 1.0), from = at, w = vec3(0.0); float m = 0.0, sh = 1.0, ao = 0.0, t = 0.02; int stage = 0, k = 0;
  // One loop does it all: in from the room until something's there, round it to find which way it faces,
  // back towards the light to see what's in the way, and out a little to see how hemmed in it is.
  for (int i = 0; i < 200; i++) {
    vec2 d = map(at); bool next = false;
    if (stage == 0) {
      if (d.x < 0.0012) { m = d.y; w = loc; p = at; n = vec3(0.0); stage = 1; at = p + corner(0) * 0.003; }
      else {
        at += rd * max(d.x, 0.0012);
        if (uShelf && at.y < 0.0) { at -= rd * (at.y / rd.y); if (at.z > 0.70) return vec4(0.0); p = at; n = vec3(0.0, 1.0, 0.0); next = true; }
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
  base = vec3(0.10, 0.095, 0.09); glow = vec3(0.0); metal = 0.0; paint(m, w, n);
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
vec2 map(vec3 p) {
  vec3 b = p - vec3(0.0, 0.0, 0.10); loc = b; vec2 r = vec2(plate(length(b.xy) - 0.95, b.z, 0.10, 0.03), 1.0);
  for (int i = 0; i < 3; i++) {                       // three darts, each drooping its own way
    vec3 a = i == 0 ? vec3(0.035, 0.485, 0.10) : i == 1 ? vec3(-0.06, 0.40, 0.10) : vec3(0.30, -0.17, 0.10), u = normalize(i == 0 ? vec3(0.20, 0.24, 0.9) : i == 1 ? vec3(-0.26, 0.17, 0.9) : vec3(0.17, 0.10, 0.9));
    vec3 v = b - a; float t = dot(v, u); vec3 s = normalize(cross(u, vec3(0.2, 1.0, 0.0))), w = cross(s, u); vec2 q = vec2(dot(v, s), dot(v, w)); float l = length(q);
    float d = max(l - (t < 0.10 ? 0.006 : t < 0.32 ? 0.026 - 0.003 * step(0.5, fract(t * 34.0)) : 0.011), max(-t, t - 0.52)) * 0.7;
    if (d < r.x) { r = vec2(d, 2.0); loc = v; }
    float f = max(min(abs(q.x), abs(q.y)) - 0.0035, max(max(abs(q.x), abs(q.y)) - 0.092 * smoothstep(0.40, 0.50, t), max(0.42 - t, t - 0.68))) * 0.7;
    if (f < r.x) { r = vec2(f, 3.0); loc = v; }
  }
  return r;
}
void paint(float m, vec3 w, vec3 n) {
  if (m < 1.5) {
    if (n.z > 0.5) { base = art(vec2(0.5 + w.x / 1.9, 0.5 - w.y / 1.9), 539.0) * (0.72 + 0.5 * noise(w.xy * 95.0)); base = mix(base, base * 0.75 + 0.02, 0.6 * uWear * smoothstep(0.62, 0.76, noise(w.xy * 60.0))); }
    else base = vec3(0.012, 0.012, 0.013);
    shine = 0.06;
  } else if (m < 2.5) { base = w.z < 0.10 || w.z > 0.29 ? vec3(0.30) : vec3(0.52, 0.34, 0.11); metal = 1.0; }
  else { base = vec3(0.42, 0.018, 0.022); shine = 0.7; }
}`;

  // A folded chair on a nail. Made of: 4 chair rail, 5 chair slat, 6 bolt, 9 nail.
  const CHAIR = `
vec2 map(vec3 p) {
  vec2 r = vec2(9.0, 0.0);
  vec3 c = p - vec3(0.03, 0.0, 0.0); c.xy = turn(0.022) * c.xy; float x = abs(c.x);
  float rail = min(block(vec3(x - 0.71, c.y + 1.84, c.z - 0.11), vec3(0.052, 1.84, 0.042), 0.018), block(vec3(x - 0.575, c.y + 2.30, c.z - 0.20), vec3(0.046, 1.36, 0.036), 0.016));
  rail = min(rail, min(seg(vec3(x, c.yz), vec3(0.0, -3.02, 0.20), vec3(0.56, -3.02, 0.20), 0.028, 0.028), seg(vec3(x, c.yz), vec3(0.0, -3.40, 0.11), vec3(0.70, -3.40, 0.11), 0.028, 0.028)));
  float k = clamp(floor((c.y + 1.88) / 0.195 + 0.5), -3.0, 3.0);
  float slat = min(min(block(vec3(c.x, c.y + 0.21, c.z - 0.115), vec3(0.67, 0.145, 0.026), 0.014), block(vec3(c.x, c.y + 0.62, c.z - 0.115), vec3(0.67, 0.095, 0.026), 0.014)), block(vec3(c.x, c.y + 1.88 - k * 0.195, c.z - 0.265), vec3(0.655, 0.082, 0.020), 0.012));
  if (rail < r.x) { r = vec2(rail, 4.0); loc = c; } if (slat < r.x) { r = vec2(slat, 5.0); loc = c; }
  r = both(r, vec2(plate(length(vec2(x - 0.575, c.y + 2.86)) - 0.030, c.z - 0.23, 0.022, 0.010), 6.0));
  return both(r, vec2(nail(p, vec2(0.03, -0.39), 0.30), 9.0));
}
void paint(float m, vec3 w, vec3 n) {
  bool slat = m > 4.5; float s = slat ? 60.0 + floor(w.y * 5.1) : 70.0 + sign(w.x);
  vec3 wood = timber(slat ? w.xy * vec2(1.0, 1.4) : vec2(w.y, w.x * 1.6 + w.z), s, vec3(0.40, 0.265, 0.145), vec3(0.20, 0.115, 0.052)).rgb; float worn = fbm(slat ? w.xy * vec2(3.0, 9.0) + s : w.xy * vec2(12.0, 2.6));
  if (m < 5.5) {                                  // old blue paint, chipped back to the wood
    float chip = uWear * smoothstep(0.585, 0.625, worn), thin = uWear * smoothstep(0.42, 0.66, worn) * 0.22;
    base = mix(mix(vec3(0.082, 0.158, 0.190) * (0.86 + 0.28 * h11(s)), wood, thin), wood, chip); shine = 0.45 * (1.0 - chip);
  } else iron(0.45 * uWear);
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

  // A folded card table, resting on two brackets.
  // Made of: 1 baize, 2 edge, 2.5 legs, 9 bracket.
  const TABLE = `
vec2 map(vec3 p) {
  vec3 c = p; c.xy = turn(-0.010) * c.xy; loc = c; float x = abs(c.x);
  vec2 r = vec2(plate(abs(rbox(c.xy, vec2(0.885), 0.075)) - 0.065, c.z - 0.19, 0.060, 0.022), 2.0);
  r = both(r, vec2(block(c - vec3(0.0, 0.0, 0.18), vec3(0.87, 0.87, 0.036), 0.010), 1.0));
  float legs = min(block(vec3(x - 0.76, c.y + 0.30, c.z - 0.085), vec3(0.050, 1.12, 0.036), 0.014), block(vec3(x - 0.63, c.y + 0.38, c.z - 0.085), vec3(0.046, 1.10, 0.034), 0.014)); // one pair folds up inside the other
  legs = min(legs, min(block(vec3(c.x, c.y + 1.12, c.z - 0.085), vec3(0.74, 0.032, 0.020), 0.010), block(vec3(c.x, c.y + 1.27, c.z - 0.085), vec3(0.61, 0.030, 0.020), 0.010))); r = both(r, vec2(legs, 2.5));
  vec3 h = vec3(x - 0.55, c.y + 0.968, c.z); return both(r, vec2(min(block(h - vec3(0.0, 0.0, 0.14), vec3(0.040, 0.018, 0.14), 0.008), block(h - vec3(0.0, 0.050, 0.275), vec3(0.040, 0.065, 0.014), 0.008)), 9.0));
}
void paint(float m, vec3 w, vec3 n) {
  bool across = m > 2.2 ? abs(w.x) < 0.58 : abs(w.y) > abs(w.x); float s = 80.0 + m + (across ? sign(w.y) : 3.0 * sign(w.x)), worn = fbm(w.xy * 4.0);
  vec3 wood = timber((across ? w.xy : w.yx) * vec2(1.0, 1.5), s, vec3(0.30, 0.150, 0.064), vec3(0.130, 0.056, 0.022)).rgb;
  if (m < 1.5) {                                       // baize, rubbed thin in the middle
    base = vec3(0.012, 0.115, 0.058) * (0.70 + 0.6 * noise(w.xy * 120.0)) * (0.85 + 0.3 * worn); shine = 0.0;
    base = mix(base, base * 1.5 + 0.012, uWear * smoothstep(0.75, 0.1, length(w.xy) + (worn - 0.5)) * 0.55);
  } else if (m < 2.8) { base = wood * (1.0 - 0.18 * uWear * smoothstep(0.4, 0.7, worn)); shine = 0.7; tight = 45.0; }
  else iron(0.45 * uWear);
}`;

  // On the empty end of the shelf: a puzzle cube, a few draughts pieces and a pack of cards.
  // Made of: 1 cube, 2 dark piece, 3 light piece, 4 cards.
  const SHELF = `
float cubie(vec3 q, float y, float h) { return block(q - vec3(0.0, y, 0.0), vec3(0.25, h, 0.25), 0.022); }
vec2 map(vec3 p) {
  vec3 q = p - vec3(-0.88, 0.25, 0.36); q.xz = turn(0.52) * q.xz; loc = q; vec2 r = vec2(cubie(q, -0.0845, 0.1655), 1.0);
  q.xz = turn(0.30) * q.xz; float top = cubie(q, 0.1675, 0.0825); if (top < r.x) { r.x = top; loc = q + vec3(0.0, 0.0, 0.0); }
  for (int i = 0; i < 5; i++) {
    vec3 a = i == 0 ? vec3(-0.17, 0.085, 0.36) : i == 1 ? vec3(-0.15, 0.255, 0.345) : i == 2 ? vec3(0.228, 0.218, 0.37) : i == 3 ? vec3(0.60, 0.085, 0.46) : vec3(-0.18, 0.425, 0.37), v = p - a;
    if (i == 2) v = vec3(dot(v.xy, vec2(0.5, -0.866)), dot(v.xy, vec2(0.866, 0.5)), v.z); // leaning on the pile
    float l = length(v.xz), d = plate(l - 0.20, v.y, 0.085, 0.030); d = max(d, -plate(abs(l - 0.125) - 0.010, abs(v.y) - 0.085, 0.010, 0.004));
    if (d < r.x) { r = vec2(d, i == 1 || i == 2 ? 3.0 : 2.0); loc = v + vec3(0.0, float(i) * 2.0, 0.0); }
  }
  q = p - vec3(1.06, 0.315, 0.28); q.xz = turn(-0.36) * q.xz; float d = block(q, vec3(0.22, 0.315, 0.075), 0.010); if (d < r.x) { r = vec2(d, 4.0); loc = q; }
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
  } else if (m < 3.5) { base = wood; shine = 1.0; tight = 45.0; }
  else {                                               // the back of a pack of cards
    base = vec3(0.60, 0.57, 0.50); shine = 0.9;
    if (abs(w.z) > 0.066) {
      vec2 d = abs(w.xy) - vec2(0.185, 0.278); float in_ = max(d.x, d.y); vec2 g = vec2(w.x + w.y, w.x - w.y) * 17.0, f = abs(fract(g) - 0.5); float lace = smoothstep(0.40, 0.46, max(f.x, f.y)) + smoothstep(0.16, 0.10, length(f));
      vec3 red = mix(vec3(0.40, 0.012, 0.020), vec3(0.60, 0.50, 0.44), clamp(lace, 0.0, 1.0) * 0.75); float o_ = length(w.xy) - 0.095; red = mix(red, vec3(0.60, 0.57, 0.50), smoothstep(0.006, -0.006, abs(o_) - 0.012)); if (o_ < -0.012) red = vec3(0.40, 0.012, 0.020);
      base = in_ < 0.0 ? red : base; if (abs(w.y - 0.235) < 0.0025) base *= 0.45; // the flap
    }
  }
}`;

  // The dartboard's face.
  function art() {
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
    x.stroke();
    return c;
  }

  const of = part => SHAPES + part + LOOK;
  return { darts: of(DARTS), chair: of(CHAIR), window: of(WINDOW), table: of(TABLE), shelf: of(SHELF), art };
})();
