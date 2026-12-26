// Draws the sheet of paper the scores are written on. There are two pictures: the sheet itself
// and its shadow go behind the printing, and a layer of light, creases and stains goes over it,
// so that they show on the ink and the pencil too.
const Paper = (() => {
  const EDGE = 40;  // room around the sheet for its shadow
  const EAR = 24;   // size of the folded corner
  let under, over, ear, want = { wear: true, cup: true, seed: 1, color: '#f9f5e8' }, drawn = '', timer = 0;

  const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // Smooth noise from 0 to 1, read from a small repeating table.
  const N = 256, grid = (() => { const r = random(77), g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = r(); return g; })();
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = (j & 255) << 8, b = (j + 1 & 255) << 8, c = i & 255, d = i + 1 & 255;
    const p = grid[a + c], q = grid[b + c];
    return p + (grid[a + d] - p) * u + (q + (grid[b + d] - q) * u - p - (grid[a + d] - p) * u) * v;
  }

  // The marks on this particular sheet. `quiet` is where the players' columns start: stains keep to the left of it.
  function marksFor(w, h, quiet) {
    const r = random(want.seed * 7919 + 13), m = { off: r() * 200 };
    m.foldY = h * (0.485 + r() * 0.03); m.foldX = w * (0.47 + r() * 0.06);
    m.dir = r() < 0.5 ? 1 : -1;
    const R = Math.min(78, quiet * 0.3), low = r() < 0.6;
    m.ring = { x: R * 0.8 + r() * Math.max(0, quiet - R * 1.5), y: low ? h * (0.64 + r() * 0.2) : h * (0.16 + r() * 0.2), r: R, gap: r() * 6.28 };
    m.drips = Array.from({ length: 3 }, () => { const a = r() * 6.28, d = R * (1.15 + r() * 0.5); return { x: m.ring.x + Math.cos(a) * d, y: m.ring.y + Math.sin(a) * d, r: 2 + r() * 4 }; });
    // Short creases where it's been handled, each from an edge inwards.
    m.creases = Array.from({ length: 4 }, (_, i) => {
      const side = (i + Math.floor(r() * 2)) % 4, t = 0.12 + r() * 0.76, len = 45 + r() * 110, bend = (r() - 0.5) * 1.5;
      const [x, y, a] = side === 0 ? [0, t * h, 0] : side === 1 ? [w, t * h, Math.PI] : side === 2 ? [t * w, 0, Math.PI / 2] : [t * w, h, -Math.PI / 2];
      return { x, y, dx: Math.cos(a + bend), dy: Math.sin(a + bend), len, up: r() < 0.5 ? 1 : -1 };
    });
    m.smudge = { x: quiet + (w - quiet) * (0.3 + r() * 0.5), y: h * (0.2 + r() * 0.6) };
    m.tear = { y: h * (r() < 0.5 ? 0.1 + r() * 0.25 : 0.6 + r() * 0.2), len: 9 + r() * 5 };
    // Where it's been rubbed, for paper nobody has stood a cup on.
    m.scuffs = Array.from({ length: 5 }, (_, i) => { const a = (r() - 0.5) * 1.6; return { x: w * (0.1 + 0.8 * (i + r()) / 5), y: h * (0.15 + r() * 0.75), c: Math.cos(a), s: Math.sin(a), long: 13 + r() * 22, wide: 3.5 + r() * 5 }; });
    return m;
  }
  const scuffAt = (f, x, y) => { // how rubbed it is here, in fine lines
    const px = x - f.x, py = y - f.y, a = px * f.c + py * f.s, b = py * f.c - px * f.s + a * a * 0.004, l = Math.hypot(a / f.long, b / f.wide) + (noise(x / 7, y / 7 + f.x) - 0.5) * 0.9;
    return l > 1 ? 0 : smooth(1, 0.3, l) * (0.25 + 0.75 * smooth(0.45, 0.72, noise(a / 11 + f.y, b / 0.9)));
  };

  // The sheet's outline. The top was torn off a pad, so it's rougher than the cut sides.
  function outline(w, h, m) {
    const p = new Path2D(), o = m.off, rough = want.wear ? 1 : 0.5, step = 3;
    const side = (t, k) => (noise(t / 46 + o, k) - 0.5) * 1.1 * rough + (noise(t / 4 + o, k + 9) - 0.5) * 0.25 * rough;
    p.moveTo(1, 1);
    for (let x = 2; x < w - 1; x += step) p.lineTo(x, 1 + (noise(x / 3.2 + o, 31) - 0.5) * 0.9 + (noise(x / 24 + o, 37) - 0.5) * 0.7);
    for (let y = 2; y < h - (want.wear ? EAR : 1); y += step) {
      if (want.wear && y >= m.tear.y && y < m.tear.y + step) { p.lineTo(w - 0.5, y - 1.2); p.lineTo(w - m.tear.len * 0.55, y + 0.8); p.lineTo(w - m.tear.len, y + 3.5); p.lineTo(w - m.tear.len * 0.5, y + 2.6); p.lineTo(w - 1.2, y + 2.2); }
      else p.lineTo(w - 1 + side(y, 3), y);
    }
    if (want.wear) { p.lineTo(w - 1, h - EAR); p.lineTo(w - EAR, h - 1); } else p.lineTo(w - 1, h - 1);
    for (let x = w - (want.wear ? EAR : 1) - 2; x > 1; x -= step) p.lineTo(x, h - 1 + side(x, 5));
    for (let y = h - 2; y > 1; y -= step) p.lineTo(1 + side(y, 7), y);
    p.closePath(); return p;
  }

  function drawUnder(w, h, dpr, path, m) {
    under.width = Math.round((w + EDGE * 2) * dpr); under.height = Math.round((h + EDGE * 2) * dpr);
    const c = under.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, EDGE * dpr, EDGE * dpr);
    // Paper lies almost flat, so its shadow is thin and tight, and widens where an edge lifts.
    const cast = (blur, dx, dy, alpha, shape) => { c.save(); c.filter = `blur(${blur * dpr}px)`; c.translate(dx, dy); c.fillStyle = `rgba(10,5,2,${alpha})`; c.fill(shape); c.restore(); };
    const lift = want.wear ? 1 : 0.55, bow = new Path2D();
    bow.moveTo(6, 8); bow.lineTo(w - 3, 5); bow.quadraticCurveTo(w + 1, h * 0.5, w + 9 * lift, h - 8); bow.lineTo(w - 10, h + 9 * lift); bow.quadraticCurveTo(w * 0.45, h - 4, 8, h + 5 * lift); bow.closePath();
    cast(9, 3, 4, 0.5, bow); cast(3.2, 2.2, 2.8, 0.55, path); cast(0.8, 0.8, 1, 0.5, path);
    c.fillStyle = want.color; c.fill(path);
    // The cut edge catches the light on the top left and is dark on the far side.
    c.save(); c.clip(path); c.lineWidth = 1.6; c.filter = `blur(${0.4 * dpr}px)`;
    c.translate(0.9, 0.9); c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke(path);
    c.translate(-1.6, -1.6); c.strokeStyle = 'rgba(70,48,22,.22)'; c.stroke(path); c.restore();
  }

  // Works out how the sheet bends, then how brightly each point is lit from the top left. It's a lot of sums, so it can be stopped after any row and carried on with later.
  function* shade(w, h, dpr, m) {
    const W = Math.round(w * dpr), H = Math.round(h * dpr), img = new ImageData(W, H), out = img.data, wear = want.wear, o = m.off, inv = 1 / dpr;
    const height = new Float32Array((W + 1) * (H + 1)), rub = new Float32Array((W + 1) * (H + 1));
    for (let j = 0, i = 0; j <= H; j++, yield) for (let k = 0; k <= W; k++, i++) {
      const x = k * inv, y = j * inv;
      let z = noise(x * 0.9 + o, y * 0.55) * 0.055 + noise(x * 0.31, y * 0.37 + o) * 0.05 + (noise(x / 95 + o, y / 130) + noise(x / 210, y / 170 + o)) * 4.2;
      if (wear) {
        // Folded in four at some point: each fold is a sharp bend with the fibres crushed along it.
        const a = y - m.foldY - (noise(x / 38, o) - 0.5) * 1.6, b = x - m.foldX - (noise(y / 41, o + 5) - 0.5) * 1.6, A = Math.abs(a), B = Math.abs(b);
        z += m.dir * 5 * Math.exp(-A / 34) - m.dir * 3.6 * Math.exp(-B / 30);
        z -= 0.28 * Math.exp(-a * a / 0.9) + 0.22 * Math.exp(-b * b / 0.9);
        let t = Math.exp(-a * a / 0.8) * smooth(0.36, 0.72, noise(x / 4.5, o + 60)) + Math.exp(-b * b / 0.8) * smooth(0.42, 0.76, noise(y / 4.5, o + 70));
        for (const f of m.creases) {
          const px = x - f.x, py = y - f.y, along = px * f.dx + py * f.dy; if (along < -2 || along > f.len) continue;
          const off = px * f.dy - py * f.dx + (noise(along / 17, f.len) - 0.5) * 7, d = Math.abs(off); if (d > 26) continue;
          const fade = 1 - smooth(f.len * 0.35, f.len, along);
          z += f.up * fade * 1.5 * Math.exp(-d / 7); t += 0.45 * fade * Math.exp(-d * d / 0.5) * smooth(0.4, 0.8, noise(along / 3.5, f.len + 9));
        }
        if (!want.cup) for (const f of m.scuffs) { const u = scuffAt(f, x, y); if (u) { t += 0.36 * u; z += 0.20 * u; } }
        rub[i] = t;
      }
      height[i] = z;
    }
    for (let j = 0, p = 0; j < H; j++, yield) for (let k = 0; k < W; k++, p += 4) {
      const i = j * (W + 1) + k, x = k * inv, y = j * inv;
      const slope = ((height[i + 1] - height[i]) + (height[i + W + 1] - height[i])) * dpr;
      // Brighter towards the lamp, and a little mottled, as paper is.
      let L = 1 - slope * 0.62 - 0.085 * (x / w * 0.4 + y / h * 0.9) + (noise(x / 7 + o, y / 7) - 0.5) * 0.02, R = 1, G = 1, B = 1;
      const fibre = noise(x * 0.16 + o, y * 1.5) * noise(x * 1.4, y * 0.2 + o); if (fibre > 0.8) L -= (fibre - 0.8) * 0.5;
      if (wear) {
        const q = m.ring, dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy), far = q.r + 14; let s = 0;
        if (want.cup && d < far) {
          const ang = Math.atan2(dy, dx), wob = (noise(Math.cos(ang) * 2.2 + 9, Math.sin(ang) * 2.2 + o) - 0.5) * 5, e = d - q.r - wob;
          const strength = 0.3 + 0.7 * smooth(0.25, 0.7, noise(Math.cos(ang - q.gap) * 1.6 + 40, Math.sin(ang - q.gap) * 1.6 + o));
          s += strength * (0.75 * Math.exp(-e * e / 2.2) + 0.34 * (e < 0 ? Math.exp(e / 5) : Math.exp(-e / 1.2))) + (e < 0 ? 0.07 * noise(x / 14, y / 14 + o) : 0);
        }
        if (want.cup) for (const t of m.drips) { const e = Math.hypot(x - t.x, y - t.y) - t.r + (noise(x / 3, y / 3) - 0.5) * 1.4; if (e < 2) s += 0.28 * smooth(0.8, -0.8, e) + 0.35 * Math.exp(-e * e / 0.7); }
        const near = Math.min(x, y, w - x, h - y), grime = Math.exp(-near / 13) * (0.35 + 0.9 * noise(x / 33 + o, y / 33)) * 0.5 + 0.1 * smooth(0.55, 0.85, noise(x / 75, y / 75 + o)); // thumbed edges, old patches
        const sx = x - m.smudge.x, sy = y - m.smudge.y, g = Math.exp(-(sx * sx / 700 + (sy - sx * 0.35) ** 2 / 90)) * (0.5 + noise(x / 9, y / 2.5)) * 0.1; // graphite wiped by a hand
        R *= (1 - 0.26 * s) * (1 - 0.1 * grime) * (1 - g); G *= (1 - 0.42 * s) * (1 - 0.15 * grime) * (1 - g); B *= (1 - 0.64 * s) * (1 - 0.27 * grime) * (1 - g * 0.95);
      }
      // "Hard light": middle grey changes nothing, darker multiplies and lighter whitens, which is how worn ink shows the paper.
      const worn = 0.6 * Math.min(1, rub[i]), tone = v => 127.5 * (v > 1 ? 1 + (v - 1) * 0.9 : v);
      out[p] = tone(R * L) + worn * 110; out[p + 1] = tone(G * L) + worn * 104; out[p + 2] = tone(B * L) + worn * 92; out[p + 3] = 255;
    }
    return img;
  }
  function drawOver(img, w, h, dpr, path) {
    over.width = img.width; over.height = img.height; const c = over.getContext('2d'); c.putImageData(img, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (want.wear) { // the shadow under the folded corner
      c.globalCompositeOperation = 'multiply'; c.filter = `blur(${2.2 * dpr}px)`; c.fillStyle = 'rgba(60,40,25,.6)';
      c.beginPath(); c.moveTo(w + 4, h - EAR + 1); c.lineTo(w - EAR - 1, h - EAR - 1); c.lineTo(w - EAR + 1, h + 4); c.fill(); c.filter = 'none';
    }
    c.globalCompositeOperation = 'destination-in'; c.fill(path);
    c.globalCompositeOperation = 'destination-out'; c.lineWidth = 1.8; c.stroke(path); // keeps just inside the edge, where there's paper behind it
  }

  let job = 0, sort = ''; // job: which picture's being made; sort: what sort of paper it was the last time
  function draw() {
    timer = 0; const mine = ++job;
    // --k is how big the page is beside its usual size, if it's one that gets bigger as we go nearer: then everything on the paper does, so the fold and the marks are always the same.
    const page = under.parentElement, k = parseFloat(page.style.getPropertyValue('--k')) || 1, w = page.offsetWidth / k, h = page.offsetHeight / k; if (!w || !h) return;
    const dpr = Math.min(2 * k, (devicePixelRatio || 1) * k, Math.sqrt(3e6 / (w * h))), who = page.querySelector('th.who'), quiet = who ? who.offsetLeft / k : w * 0.5;
    const key = [w, h, dpr, quiet, want.wear, want.cup, want.seed].join(), all = `${key},${want.color}`; if (all === drawn) return;
    const m = marksFor(w, h, quiet), path = outline(w, h, m);
    const now = JSON.stringify(want), same = drawn && now === sort, work = drawn.startsWith(`${key},`) ? null : shade(w, h, dpr, m), done = img => { drawUnder(w, h, dpr, path, m); if (img) drawOver(img, w, h, dpr, path); ear.hidden = !want.wear; drawn = all; sort = now; };
    if (!work || !same) { let r; if (work) do r = work.next(); while (!r.done); return done(r?.value); }
    // The same sheet, only bigger or smaller, as when the view's zoomed in or out: the last picture of it does until this one's ready, so it's made a little at a time and nothing has to wait for it.
    const some = () => { if (mine !== job) return; const until = performance.now() + 3; let r; do r = work.next(); while (!r.done && performance.now() < until); if (r.done) done(r.value); else setTimeout(some, 4); }; some();
  }

  function init(els) { ({ under, over, ear } = els); new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, drawn ? 120 : 0); }).observe(under.parentElement); }
  function set(changes) { Object.assign(want, changes); clearTimeout(timer); timer = setTimeout(draw, 0); }
  return { init, set, random };
})();
