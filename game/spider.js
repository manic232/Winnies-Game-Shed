// A small spider that lives in the cobweb in the corner of the shed. It sits there most of the time, and every so
// often it gets up, has a wander round that part of the wall and goes home. It walks as a real one does: each foot stays put while the body moves
// over it, and neighbouring legs take turns to step.
const Spider = (() => {
  const W = 480, H = 330, HOME = [46, 58], STEP = 0.06; // STEP: seconds a foot is in the air
  // Each leg on one side, front to back: which way it points from straight ahead, and how far it reaches.
  const LEGS = [[0.50, 23], [1.12, 19], [1.80, 18], [2.52, 24]];
  let canvas, x, evening = 0, timer = null, out = false;
  const rand = (a, b) => a + Math.random() * (b - a), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const free = () => !calm.matches && !document.hidden && canvas.offsetWidth > 0;

  function init(c) { canvas = c; x = c.getContext('2d'); sit(); rest(rand(14, 28)); }
  function fresh(a) { // a spider at home, facing this way
    const s = { p: [...HOME], a, v: 0, w: 0, want: 0, hold: 0, set: 0, t: 1, feet: [] };
    for (const side of [-1, 1]) LEGS.forEach(([b, r], i) => { const q = a + side * b; s.feet.push({ side, a: b, r, i, set: (i + (side > 0 ? 1 : 0)) % 2, at: [s.p[0] + Math.cos(q) * r, s.p[1] + Math.sin(q) * r], from: null }); });
    return s;
  }
  let self = fresh(0.8);
  function sit() { const k = devicePixelRatio; if (canvas.width !== W * k) { canvas.width = W * k; canvas.height = H * k; } draw(self, k); }
  function rest(seconds) { clearTimeout(timer); timer = setTimeout(() => { if (free() && !out) go(); else rest(rand(10, 25)); }, seconds * 1000); }

  function go() {
    out = true;
    sit(); const k = devicePixelRatio, s = self;
    // Out through the web, a look round, and home again.
    const stops = [[rand(70, 120), rand(45, 85)], ...Array.from({ length: 1 + Math.floor(rand(1, 3.9)) }, () => [rand(90, W - 60), rand(30, H - 60)]), [rand(60, 110), rand(40, 80)], HOME];
    let last = performance.now(); const end = last + 60000;
    const step = now => {
      const dt = Math.min(0.04, (now - last) / 1000); last = now;
      if (!free() || now > end || !stops.length) { if (Math.hypot(s.p[0] - HOME[0], s.p[1] - HOME[1]) > 12) self = fresh(0.8); sit(); out = false; rest(rand(45, 110)); return; } // if it's interrupted, it's back home by the time you look
      walk(s, stops, dt); draw(s, k); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function walk(s, stops, dt) {
    const was = s.a, [tx, ty] = stops[0], dx = tx - s.p[0], dy = ty - s.p[1];
    if (Math.hypot(dx, dy) < 9) { stops.shift(); s.want = 0; s.hold = stops.length > 1 ? rand(0.8, 3.2) : 0; }
    s.hold -= dt;
    if (s.hold < 0) { const go_ = s.want === 0 || !stops.length; s.want = go_ ? rand(58, 105) : 0; s.hold = go_ ? rand(0.5, 1.9) : rand(0.15, 1.0); } // it runs, stops, and runs on
    s.v += (s.want - s.v) * Math.min(1, dt * 14);
    const off = Math.atan2(dy, dx) - s.a, bend = Math.atan2(Math.sin(off), Math.cos(off)); s.a += Math.max(-3.4, Math.min(3.4, bend * 5)) * dt * Math.min(1, s.v / 45);
    const slow = Math.max(0.25, Math.cos(Math.max(-1.4, Math.min(1.4, bend)))); s.p[0] += Math.cos(s.a) * s.v * slow * dt; s.p[1] += Math.sin(s.a) * s.v * slow * dt;
    s.w = (s.a - was) / (dt || 1); // how fast it's turning
    // The two sets of legs take strict turns, so neither can be left behind. A foot lands ahead of where it
    // belongs by half of what the body will cover before its next turn.
    const spot = (f, lead) => { const a = s.a + s.w * lead + f.side * f.a, go_ = s.v * lead; return [s.p[0] + Math.cos(s.a) * go_ + Math.cos(a) * f.r, s.p[1] + Math.sin(s.a) * go_ + Math.sin(a) * f.r]; };
    if (s.t >= 1) {
      const strays = n => Math.max(...s.feet.filter(f => f.set === n).map(f => { const to = spot(f, 0); return Math.hypot(to[0] - f.at[0], to[1] - f.at[1]); }));
      const next = strays(1 - s.set) > 2.5 ? 1 - s.set : strays(s.set) > 2.5 ? s.set : -1;
      if (next >= 0) { s.set = next; s.t = 0; for (const f of s.feet) if (f.set === next) f.from = f.at; }
    }
    if (s.t < 1) {
      s.t = Math.min(1, s.t + dt / STEP);
      for (const f of s.feet) if (f.set === s.set) { const to = spot(f, (1 - s.t) * STEP + STEP / 2), e = s.t * s.t * (3 - 2 * s.t); f.at = [f.from[0] + (to[0] - f.from[0]) * e, f.from[1] + (to[1] - f.from[1]) * e]; }
    }
    for (const f of s.feet) { // and a leg is only so long
      const to = spot(f, 0), d = Math.hypot(f.at[0] - to[0], f.at[1] - to[1]), most = f.r * 0.36; if (d > most) f.at = [to[0] + (f.at[0] - to[0]) * most / d, to[1] + (f.at[1] - to[1]) * most / d];
    }
  }

  function draw(s, k) {
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    const c = Math.cos(s.a), n = Math.sin(s.a), put = (f, l) => [s.p[0] + c * f - n * l, s.p[1] + n * f + c * l];
    const legs = () => {
      for (const f of s.feet) {
        const hip = put(2.6 - f.i * 1.5, f.side * 2.2), [fx, fy] = f.at, mx = (hip[0] + fx) / 2, my = (hip[1] + fy) / 2, dx = fx - hip[0], dy = fy - hip[1], way = f.side * (f.i < 2 ? 1 : -1) * 0.20; // bent at the knee
        const knee = [mx - dx * 0.10 - dy * way, my - dy * 0.10 + dx * way];
        x.lineWidth = 1.7; x.beginPath(); x.moveTo(...hip); x.lineTo(...knee); x.stroke(); x.lineWidth = 0.95; x.beginPath(); x.moveTo(...knee); x.lineTo(fx, fy); x.stroke();
      }
    };
    const body = () => { x.beginPath(); x.ellipse(...put(-6.4, 0), 6.2, 4.5, s.a, 0, 7); x.fill(); x.beginPath(); x.ellipse(...put(1.6, 0), 3.9, 3.1, s.a, 0, 7); x.fill(); };
    x.save(); x.translate(3.2, 4.4); x.strokeStyle = x.fillStyle = '#000'; x.globalAlpha = 0.26; legs(); body(); x.restore(); // its shadow
    const dim = 1 - 0.35 * evening, tone = (r, g, b) => `rgb(${r * dim}, ${g * dim * (1 - 0.1 * evening)}, ${b * dim * (1 - 0.25 * evening)})`;
    x.strokeStyle = tone(58, 41, 29); legs(); x.fillStyle = tone(44, 31, 23); body();
    x.fillStyle = tone(98, 74, 52); x.globalAlpha = 0.75; for (const [f, w] of [[-3.6, 1.5], [-6.0, 1.9], [-8.4, 1.3]]) { x.beginPath(); x.ellipse(...put(f, 0), 0.8, w, s.a, 0, 7); x.fill(); } // markings on its back
    x.globalAlpha = 0.30; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(s.p[0] - c * 6.4 - 1.5, s.p[1] - n * 6.4 - 1.8, 1.7, 1.1, -0.6, 0, 7); x.fill(); x.globalAlpha = 1;
  }

  function show(on) { canvas.hidden = !on; if (on && !out) sit(); } // for anyone who'd rather not see it; it goes home if it was out

  return { init, go, show, setEvening(v) { evening = v; if (canvas && !out) sit(); }, get out() { return out; } };
})();
