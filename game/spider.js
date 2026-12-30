// A small spider that lives in the cobweb in the corner of the shed. It sits there most of the time, and every so
// often it gets up, has a wander and goes home. Mostly it keeps near its web, but now and then it goes a long way along the wall, wherever
// there's a way through: round the games and anything that's standing in front of the wall, and behind the tree or the plant. It walks as a real one does: each foot stays put while the body moves
// over it, then lifts and swings forward to take a new hold. Neighbouring legs are half a stride apart, and in each set of four the back ones go a
// little before the front ones, so the steps run along it like a ripple. The front legs reach out and pull, and the back ones push.
const Spider = (() => {
  const S = 116, HOME = [46, 58]; // S: how big its picture is, which goes about with it. Places are measured from the corner that the web's in, to the left and down
  // Each leg on one side, front to back: which way it points from straight ahead, how far away its foot belongs, and how far ahead of the middle it's joined on.
  const LEGS = [[0.46, 24, 3.4], [0.95, 20, 2.1], [1.84, 19, 0.7], [2.62, 26, -0.5]], STRIDE = 22, DOWN = 0.62, SWEEP = STRIDE * DOWN; // STRIDE: how far it goes in one whole stride. DOWN: how much of that each foot's on the wall
  let canvas, x, evening = 0, gloom = 0, timer = null, out = false, big = 1, slim = 1, most = 1; // big: how long it is beside its usual size, slim: how wide it is beside that, and most: whichever's more. It walks about in units of its own, so a big one takes longer strides
  const rand = (a, b) => a + Math.random() * (b - a), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const free = () => !calm.matches && !document.hidden && canvas.offsetWidth > 0;

  const home = () => HOME.map(v => Math.max(v, 27 * big * most) / big); // where it sits, in its own units
  let behind = null; // when it's behind the tree or the plant: the shape of that, to cut out of its picture (see veil in shed.js)
  let ahead = []; // and what's in front of the wall when we're sitting at the table (see before in shed.js), which is cut out as well
  let corner = [0, 0], over = []; // over: what it can walk across that sticks out from the wall: [x, y, half its width, half its height, how far out]
  function init(c) { canvas = c; x = c.getContext('2d'); sit(); larder(); rest(rand(14, 28)); }
  function place(at) { if (at.join() === corner.join()) return; corner = at; if (canvas) { out ? recall() : sit(); larder(); } } // where the web is on the page
  function recall() { called = true; }
  let called = false;
  function fresh(a) { // a spider at home, facing this way
    const s = { p: home(), a, v: 0, w: 0, want: 0, hold: 0, beat: 0.3, tail: a, still: 0, feet: [] }; // beat: how far it is through a stride, from 0 to 1. tail: which way its back half points, which follows on behind
    for (const side of [-1, 1]) LEGS.forEach(([b, r, hip], i) => {
      const f = { side, a: b, r, i, hip, far: 0, off: ((i + (side > 0 ? 1 : 0)) % 2) * 0.5 + i * -0.045, at: null, from: null, t: 1, lift: 0, long: 0.1, reach: 1 }, n = beatOf(s, f), ahead = n < DOWN ? 0.5 - n / DOWN : (n - DOWN) / (1 - DOWN) - 0.5;
      f.at = belongs(s, f, ahead * SWEEP); f.far = Math.hypot(Math.cos(b) * r + SWEEP / 2 - hip, Math.sin(b) * r - 2.2) * 1.05; if (i > 1) f.far = Math.hypot(Math.cos(b) * r - SWEEP / 2 - hip, Math.sin(b) * r - 2.2) * 1.05; s.feet.push(f); // far: how long the leg is
    });
    return s;
  }
  const beatOf = (s, f) => ((s.beat + f.off) % 1 + 1) % 1; // where this leg is in its own stride: its foot's down until DOWN, and then in the air
  const belongs = (s, f, ahead, turned = 0) => { const a = s.a + turned + f.side * f.a; return [s.p[0] + Math.cos(s.a + turned / 2) * ahead + Math.cos(a) * f.r * f.reach, s.p[1] + Math.sin(s.a + turned / 2) * ahead + Math.sin(a) * f.r * f.reach]; };
  let self = fresh(0.8);
  function sit() { over = []; ahead = []; behind = null; Shed.veil?.(null); show_(self); }
  // Close to the wall, as for darts, it's seen bigger than it is on the page, so its picture has to be finer.
  let nearer = 1; const measure = () => { const r = canvas.offsetWidth && canvas.getBoundingClientRect().width / canvas.offsetWidth; return r ? Math.max(1, Math.min(8 / Math.max(1, big * most), Math.ceil(r * 2 - 0.1) / 2)) : nearer; };
  function sharpen() { if (!canvas || canvas.hidden) return; const now = measure(); if (now === nearer) return; nearer = now; if (!out) show_(self); }
  function show_(s) { // its picture is moved a whole dot at a time, and it's drawn in it wherever it is in between, so it's always sharp
    const size = Math.round(S * big * most), k = devicePixelRatio * nearer, w = Math.round(size * k); if (canvas.width !== w) { canvas.width = canvas.height = w; canvas.style.width = canvas.style.height = size + 'px'; }
    const at = s.p.map(v => Math.round(v * big)), up = Math.max(0, ...over.filter(([a, b, w_, h]) => Math.abs(at[0] - a) < w_ + 12 * big * most && Math.abs(at[1] - b) < h + 12 * big * most).map(o => o[4]));
    canvas.style.transform = `translate3d(${corner[0] - at[0] - size / 2}px, ${corner[1] + at[1] - size / 2}px, ${3 + up}px) scaleX(-1)`; draw(s, k, [size / 2 / big - at[0] / big, size / 2 / big - at[1] / big]);
    if (ahead.length) { x.save(); x.globalCompositeOperation = 'destination-out'; x.setTransform(k, 0, 0, k, (size / 2 - at[0]) * k, (size / 2 - at[1]) * k); x.globalAlpha = 1; x.fillStyle = '#000'; for (const o of ahead) { x.beginPath(); for (const p of o) x.lineTo(...p); x.fill(); } x.restore(); }
    if (behind) cut(k * big, [size / 2 / big - at[0] / big, size / 2 / big - at[1] / big], w);
  }
  function cut(k, off, w) { // three corners of its picture, and where those are in the picture of the tree, are enough to lay one over the other
    const [a, b, c] = [[0, 0], [w, 0], [0, w]].map(p => behind.on(p.map((v, i) => (v / k - off[i]) * big / 100 * (i ? 1 : -1)))), [p, q, r, s] = [(b[0] - a[0]) / w, (b[1] - a[1]) / w, (c[0] - a[0]) / w, (c[1] - a[1]) / w], d = p * s - q * r; if (!(Math.abs(d) > 1e-9)) return;
    x.save(); x.globalCompositeOperation = 'destination-out'; x.setTransform(s / d, -q / d, -r / d, p / d, (r * a[1] - s * a[0]) / d, (q * a[0] - p * a[1]) / d); x.drawImage(behind.pic, 0, 0); x.restore();
  }

  // What's in its larder: a few flies that have got themselves caught in the web. They're somewhere else each time, and stay there for the whole visit.
  let webBig = [1, 1]; const caught = []; for (let i = 0, want = 3 + Math.floor(Math.random() * 2); i < 200 && caught.length < want; i++) { const a = rand(0.16, 1.40), r = rand(42, 150), p = [Math.cos(a) * r, Math.sin(a) * r]; if ([HOME, ...caught.map(f => f.p)].every((q, k) => Math.hypot(p[0] - q[0], p[1] - q[1]) > (k ? 34 : 40))) caught.push({ p, a: rand(0, 6.28), size: rand(1.1, 1.4), silk: Math.random(), along: a }); }
  function larder() {
    const c = document.getElementById('flies'); if (!c) return; c.hidden = !web || Math.min(...webBig) < 0.1; if (c.hidden) return; const [W, H] = webBig.map(v => Math.round(175 * v)), own = (webBig[0] + webBig[1]) / 2, k = devicePixelRatio * 2, y = c.getContext('2d'), dim = (1 - 0.35 * evening) * (1 - 0.75 * gloom), tone = (r, g, b, a = 1) => `rgba(${r * dim}, ${g * dim}, ${b * dim * (1 - 0.15 * evening)}, ${a})`;
    c.width = Math.round(W * k); c.height = Math.round(H * k); c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.transform = `translate3d(${corner[0] - W}px, ${corner[1]}px, 2px)`; y.lineCap = 'round'; const oval = (a, b, w, h, t = 0) => { y.beginPath(); y.ellipse(a, b, w, h, t, 0, 7); y.fill(); };
    for (const f of caught) {
      const put = () => { y.setTransform(k * own, 0, 0, k * own, c.width - f.p[0] * k * webBig[0], f.p[1] * k * webBig[1]); }, turn = () => { y.rotate(f.a); y.scale(f.size, f.size); }; put(); y.strokeStyle = tone(225, 222, 212, 0.34); y.lineWidth = 0.5; for (const t of [0.3, 1.5, 2.6, 3.7, 5.1]) { y.beginPath(); y.moveTo(0, 0); y.lineTo(Math.cos(t + f.a) * 9, Math.sin(t + f.a) * 9); y.stroke(); } // the threads that hold it
      put(); y.translate(1.6, 2.2); turn(); y.fillStyle = 'rgba(0, 0, 0, .22)'; oval(0, 0, 4.6, 2.3); put(); turn(); // its shadow on the wall
      y.strokeStyle = tone(26, 24, 26); y.lineWidth = 0.5; for (const s of [-1, 1]) for (const [a, b] of [[1.6, 0.9], [0.4, 0], [-0.8, -1.0]]) { y.beginPath(); y.moveTo(a, 0); y.lineTo(a + b * 1.4, s * 2.9); y.lineTo(a + b * 2.6, s * 3.9); y.stroke(); }
      y.fillStyle = tone(44, 48, 54); oval(-1.9, 0, 2.7, 1.7); y.fillStyle = tone(30, 31, 36); oval(1.1, 0, 1.7, 1.5); y.fillStyle = tone(98, 30, 24); oval(2.9, -0.75, 0.8, 0.75); oval(2.9, 0.75, 0.8, 0.75); // its back half, its middle and its eyes
      y.fillStyle = tone(205, 212, 216, 0.46); oval(-1.7, -1.7, 3.0, 1.05, 0.42); oval(-1.7, 1.7, 3.0, 1.05, -0.42); if (f.silk > 0.45) { y.strokeStyle = tone(235, 232, 222, 0.62); y.lineWidth = 0.55; for (const a of [-3.4, -2.1, -0.8, 0.5, 1.6]) { y.beginPath(); y.moveTo(a - 0.5, -2.0); y.quadraticCurveTo(a + 0.7, 0, a - 0.3, 2.0); y.stroke(); } } // its wings, and for some of them, what it's been wrapped up in
    }
  }
  function rest(seconds) { clearTimeout(timer); timer = setTimeout(() => { if (typeof Rearrange === 'undefined' || !Rearrange.ready || !Shed.inside.spot) return rest(4); /* the shed isn't ready yet: some computers take a while */ if (free() && !out && !Rearrange.open) go(); else rest(rand(10, 25)); }, seconds * 1000); }

  // ---- where it goes ----
  // The wall as squares, and whether there's room for it on each of them.
  const STEP = 0.2;
  function chart(all = false) { // all: even where it's out of sight
    const { web, floor, left, solid, sees } = Shed.wall(), r = 0.20 * big * most, cols = Math.ceil((web[0] - left) / STEP), rows = Math.ceil((floor - web[1]) / STEP), at = i => [web[0] - (i % cols + 0.5) * STEP, web[1] + (Math.floor(i / cols) + 0.5) * STEP], n = cols * rows, clear = new Uint8Array(n);
    const inside = (o, x, y) => { let sign = 0; for (let i = 0; i < o.length; i++) { const [a, b] = o[i], [c, d] = o[(i + 1) % o.length], s = (c - a) * (y - b) - (d - b) * (x - a), l = Math.hypot(c - a, d - b) || 1; sign = i ? Math.min(sign, s / l * o.way) : s / l * o.way; } return sign > -r; }; // or near enough to it to touch
    for (const o of solid) { let a = 0; o.forEach(([x, y], i) => { const [c, d] = o[(i + 1) % o.length]; a += x * d - c * y; }); o.way = Math.sign(a) || 1; o.box = [0, 1].flatMap(k => [Math.min(...o.map(p => p[k])) - r, Math.max(...o.map(p => p[k])) + r]); }
    for (let i = 0; i < n; i++) { const [x, y] = at(i); clear[i] = y < floor - r && x > left + r && (all || sees(x, y, r)) && !solid.some(o => x > o.box[0] && x < o.box[1] && y > o.box[2] && y < o.box[3] && inside(o, x, y)) ? 1 : 0; }
    const cell = ([x, y]) => { let best = -1, least = 1e9; for (let i = 0; i < n; i++) if (clear[i]) { const [a, b] = at(i), d = (a - x) ** 2 + (b - y) ** 2; if (d < least) { least = d; best = i; } } return best; }; // the nearest one with room
    function from(start) { // how far it is to everywhere it can get to from there, and the way
      const far = new Float32Array(n).fill(-1), back = new Int32Array(n).fill(-1); let edge = [start]; if (start < 0) return { far, back }; far[start] = 0;
      while (edge.length) { const next = []; for (const i of edge) { const c = i % cols; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const j = i + dx + dy * cols; if (c + dx < 0 || c + dx >= cols || j < 0 || j >= n || !clear[j] || dx && dy && (!clear[i + dx] || !clear[i + dy * cols])) continue; const d = far[i] + STEP * (dx && dy ? 1.414 : 1); if (far[j] < 0 || d < far[j] - 1e-4) { far[j] = d; back[j] = i; next.push(j); } } } edge = next; }
      return { far, back };
    }
    const open = (a, b) => { const p = at(a), q = at(b), m = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (STEP * 0.5)); for (let k = 1; k < m; k++) { const x = p[0] + (q[0] - p[0]) * k / m, y = p[1] + (q[1] - p[1]) * k / m; if (!clear[Math.floor((web[0] - x) / STEP) + Math.floor((y - web[1]) / STEP) * cols]) return false; } return true; };
    function route(a, b) { // the corners it turns on the way from one to the other
      const { far, back } = from(a); if (b < 0 || far[b] < 0) return []; const way = [b]; while (way[0] !== a) way.unshift(back[way[0]]); const out_ = []; let i = 0; while (i < way.length - 1) { let j = Math.min(way.length - 1, i + 22); while (j > i + 1 && !open(way[i], way[j])) j--; out_.push(way[j]); i = j; } return out_;
    }
    return { n, at, clear, cell, from, route, own: ([x, y]) => [(web[0] - x) * 100 / big, (y - web[1]) * 100 / big], web };
  }
  // Most of the time it only looks round near its web. Sometimes it goes further, and once in a while as far as it can get.
  // It can be told where to go instead. WALKS: the places it calls at, as [how far along the wall from the left end, how far down it], from 0 to 1, or round the dartboard.
  const WALKS = { board: ([x, y, r]) => [[x + 1.25 * r, y - 0.9 * r], [x + 1.2 * r, y + 0.6 * r], [x, y + 1.3 * r], [x + 1.25 * r, y]], left: (b, at) => [at(0.02, 0.04), at(0.02, 0.35), at(0.10, 0.62), at(0.04, 0.97)], bottom: (b, at) => [at(0.04, 0.97), at(0.30, 0.97), at(0.62, 0.97), at(0.97, 0.97)] };
  function outing(kind = Math.random()) {
    const told = WALKS[kind], map = chart(), start = map.cell([map.web[0] - home()[0] * big / 100, map.web[1] + home()[1] * big / 100]), { far } = map.from(start), [lo, hi] = kind < 0.60 ? [0.5, 3.6] : kind < 0.82 ? [3.2, 8] : [8, 99], all = [...far.keys()].filter(i => far[i] > 0.4); if (!all.length) return null;
    const most = Math.max(...all.map(i => far[i])), pick = list => list[Math.floor(rand(0, list.length))], some = (a, b) => { const list = all.filter(i => far[i] >= Math.min(a, most * 0.7) && far[i] <= b); return pick(list.length ? list : all); }, by = (i, r) => { const [x, y] = map.at(i), list = all.filter(j => { const [a, b] = map.at(j); return Math.hypot(a - x, b - y) < r; }); return pick(list); };
    const visits = []; if (told) { const { web, floor, left, board } = Shed.wall(); visits.push(...told(board, (a, b) => [left + (web[0] - left) * a, web[1] + (floor - web[1]) * b]).map(p => { let best = start, least = 1e9; for (const i of all) { const [x, y] = map.at(i), d = Math.hypot(x - p[0], y - p[1]); if (d < least) { least = d; best = i; } } return best; })); } else visits.push(some(lo, hi)); if (!told) for (let k = Math.floor(rand(hi > 9 ? 1 : 0, 3.9)); k > 0; k--) visits.push(hi < 4 || Math.random() < 0.3 ? some(lo, hi) : by(visits.at(-1), 2.4)); if (!told) visits.push(some(0.4, 1.4));
    const stops = []; let here = start; for (const i of visits) { const way = map.route(here, i); if (!way.length) continue; way.forEach((c, k) => { const p = map.own(map.at(c)), last = k === way.length - 1; stops.push({ p: last ? p : p.map(v => v + rand(-5, 5)), stay: last ? Math.random() < 0.3 ? rand(3, 9) : rand(0.8, 3.2) : 0 }); }); here = i; }
    const own = ([x, y, w, h], up) => [(map.web[0] - x) * 100, (y - map.web[1]) * 100, w * 100, h * 100, up]; over = Shed.wall().high.map(([r, up]) => own(r, up)); stops.push(...map.route(here, start).slice(0, -1).map(c => ({ p: map.own(map.at(c)), stay: 0 })), { p: home(), stay: 0 }); return stops;
  }

  let stops = [], hop = null, sulking = false; // where it's off to next; the jump it's making, or about to; and whether it's had a fright, so it runs straight home and won't come out again for a good while
  function go(kind) { if (out) return; const way = outing(kind); if (!way) return rest(rand(45, 110)); stops = way; roam(); }
  function roam() {
    out = true; called = false; const s = self;
    let last = performance.now(); const end = last + 300000;
    const step = now => {
      const dt = Math.min(0.04, (now - last) / 1000); last = now;
      if (!free() || called || now > end || !stops.length) { if (Math.hypot(s.p[0] - home()[0], s.p[1] - home()[1]) > 12) self = fresh(0.8); hop = null; sit(); out = false; rest(sulking ? rand(240, 420) : rand(45, 110)); sulking = false; return; } // if it's interrupted, it's back home by the time you look
      if (hop) leap(s, dt); else walk(s, stops, dt); behind = Shed.veil(s.p.map((v, i) => i ? v * big / 100 : -v * big / 100), 0.62 * big * most); ahead = Shed.before(); show_(s); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // A dart's on its way to this place on the wall, or it's just gone in there (`landed`). If it would have hit the spider, that stops dead and then jumps clear just before it lands, so it never does. One that lands close by makes it jump as well. Either way it runs for home.
  const HIT = 44, CLOSE = 78, CLEAR = 54; // how near the dart has to be for each of those, and how far off it is after its jump
  function startle(at, landed) {
    if (!canvas || !free() || hop || sulking && landed) return; const s = self, p = at.map(v => v / big), d = Math.hypot(p[0] - s.p[0], p[1] - s.p[1]); if (d > (landed ? CLOSE : HIT)) return;
    const map = chart(true), far = q => Math.hypot(q[0] - p[0], q[1] - p[1]), from = q => Math.hypot(q[0] - s.p[0], q[1] - s.p[1]); let best = null, least = 1e9;
    for (let i = 0; i < map.n; i++) { if (!map.clear[i]) continue; const q = map.own(map.at(i)), l = from(q); if (l > 130 || l < 14 || far(q) < Math.max(CLEAR, d)) continue; const c = l + rand(0, 12) + (q[0] > s.p[0] + 6 ? 30 : 0); /* towards home if it can, so it needn't run back past the dart */ if (c < least) { least = c; best = q; } }
    sulking = true; s.v = s.w = 0; hop = { from: [...s.p], to: best || [...s.p], t: 0, wait: landed ? 0.05 : 0.11, long: 0.10, after: 0.16, feet: s.feet.map(f => [...f.at]) };
    const start = map.cell([map.web[0] - hop.to[0] * big / 100, map.web[1] + hop.to[1] * big / 100]), end = map.cell([map.web[0] - home()[0] * big / 100, map.web[1] + home()[1] * big / 100]); stops = [...map.route(start, end).slice(0, -1).map(c => ({ p: map.own(map.at(c)), stay: 0 })), { p: home(), stay: 0 }];
    if (!out) { clearTimeout(timer); roam(); }
  }
  function leap(s, dt) { // it's still for a moment, then all its feet leave the wall at once, and it's still again where it comes down
    hop.t += dt; const e = Math.max(0, Math.min(1, (hop.t - hop.wait) / hop.long)), k = e * (2 - e); s.p = hop.from.map((v, i) => v + (hop.to[i] - v) * k);
    s.feet.forEach((f, i) => { const to = belongs(s, f, 0); if (e > 0) f.at = hop.feet[i].map((v, j) => v + (to[j] - v) * k); f.lift = 9 * Math.sin(Math.PI * e); f.t = 1; });
    if (hop.t > hop.wait + hop.long + hop.after) { hop = null; s.want = s.v = 0; s.hold = 0; }
  }

  function walk(s, stops, dt) {
    const was = s.a, [tx, ty] = stops[0].p, dx = tx - s.p[0], dy = ty - s.p[1];
    if (Math.hypot(dx, dy) < (stops[0].stay ? 9 : stops.length > 1 ? sulking ? 20 : 14 : 9)) { const { stay } = stops.shift(); if (stay || !stops.length) { s.want = 0; s.hold = stay; } }
    s.hold -= dt; if (sulking && stops.length) { s.want = 235; s.hold = 1; } // it doesn't stop for anything
    if (s.hold < 0) { const go_ = s.want === 0 || !stops.length; s.want = go_ ? rand(58, 105) : 0; s.hold = go_ ? rand(0.5, 2.2) : Math.random() < 0.12 ? rand(1.5, 4.5) : rand(0.15, 1.0); } // it runs, stops, and runs on
    s.v += (s.want - s.v) * Math.min(1, dt * 14);
    const off = Math.atan2(dy, dx) - s.a, bend = Math.atan2(Math.sin(off), Math.cos(off)); s.a += (sulking ? Math.max(-14, Math.min(14, bend * 14)) : Math.max(-3.4, Math.min(3.4, bend * 5))) * dt * Math.min(1, s.v / 45);
    const slow = Math.max(0.25, Math.cos(Math.max(-1.4, Math.min(1.4, bend)))); s.p[0] += Math.cos(s.a) * s.v * slow * dt; s.p[1] += Math.sin(s.a) * s.v * slow * dt;
    s.w = (s.a - was) / (dt || 1); // how fast it's turning
    s.tail += Math.atan2(Math.sin(s.a - s.tail), Math.cos(s.a - s.tail)) * Math.min(1, dt * 9);
    const going = s.v * slow, step = (f, long) => { f.from = f.at; f.t = 0; f.long = long; };
    s.beat += (going + Math.abs(s.w) * 11) * dt / STRIDE; s.still = going < 4 ? s.still + dt : 0;
    for (const f of s.feet) {
      const n = beatOf(s, f), here = belongs(s, f, 0);
      if (f.t >= 1) { // on the wall. It's let go when it's this leg's turn, or if it's been left too far behind
        const up = f.was < DOWN && n >= DOWN && s.still < 0.1, left = Math.hypot(f.at[0] - here[0], f.at[1] - here[1]) > SWEEP * 0.72;
        if (up || left) { f.reach = 1; step(f, Math.max(0.07, Math.min(0.19, (1 - DOWN) * STRIDE / Math.max(1, going + Math.abs(s.w) * 11)))); }
        else if (f.i === 0 && s.still > 0.25 && Math.random() < dt * 0.9) { f.reach = rand(0.94, 1.16); step(f, rand(0.20, 0.34)); } // stopped, it feels about in front of it
      }
      f.was = n;
      if (f.t < 1) { // in the air: it comes down as far ahead of where it belongs as it'll be behind when it's next let go
        f.t = Math.min(1, f.t + dt / f.long); const left = (1 - f.t) * f.long, e = f.t * f.t * (3 - 2 * f.t), to = belongs(s, f, going * left + SWEEP / 2 * Math.min(1, going / 45), s.w * (left + 0.06));
        f.at = [f.from[0] + (to[0] - f.from[0]) * e, f.from[1] + (to[1] - f.from[1]) * e]; f.lift = 5 * Math.sin(Math.PI * Math.min(1, f.t * 1.05)) ** 0.8 || 0;
      } else f.lift = 0;
    }
  }

  function draw(s, k, [ox, oy]) {
    k *= big; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); x.setTransform(k, 0, 0, k, ox * k, oy * k); x.lineCap = x.lineJoin = 'round'; if (slim !== 1) { x.translate(...s.p); x.rotate(s.a); x.scale(1, slim); x.rotate(-s.a); x.translate(-s.p[0], -s.p[1]); } // only ever across it, so its feet still stay put as it walks
    const sway = Math.sin(s.beat * Math.PI * 2) * Math.min(1, s.v / 50), a = s.a + sway * 0.035, c = Math.cos(a), n = Math.sin(a), put = (f, l) => [s.p[0] + c * f - n * (l + sway * 0.45), s.p[1] + n * f + c * (l + sway * 0.45)];
    const tc = Math.cos(s.tail), tn = Math.sin(s.tail), waist = put(-1.2, 0), back = (f, l) => [waist[0] + tc * (f + 1.2) - tn * l, waist[1] + tn * (f + 1.2) + tc * l]; // its back half
    // Each leg goes up from the body to the knee, over, and down to the foot, so the further in the foot is, the higher the knee. dark: its shadow, where each part's as far away as it's high.
    const LOW = 2.6, from = (p, high, dark) => dark ? [p[0] + high * 0.62, p[1] + high * 0.85] : p;
    const legs = dark => {
      for (const f of s.feet) {
        const hip = put(f.hip, f.side * 2.2), dx = f.at[0] - hip[0], dy = f.at[1] - hip[1], d = Math.min(f.far * 0.995, Math.hypot(dx, dy)) || 1, ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy), A = f.far * 0.45, B = f.far * 0.55;
        const k = Math.max(-A, Math.min(A, (d * d + A * A - B * B) / (2 * d))), high = Math.sqrt(Math.max(0, A * A - k * k)), way = f.side * (f.i < 2 ? 1 : -1) * 0.30 * high; // the leg leans over a bit as well
        const joint = (u, w) => [hip[0] + ux * u - uy * w, hip[1] + uy * u + ux * w], knee = joint(Math.max(2.5, k), way), shin = joint(k + (d - k) * 0.62, way * 0.52), foot = [hip[0] + ux * d, hip[1] + uy * d];
        const line = (w, a, b) => { x.lineWidth = w; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }, K = from(knee, LOW + high * 0.62, dark), S = from(shin, high * 0.32 + f.lift * 0.7, dark);
        line(1.8, from(hip, LOW, dark), K); line(1.35, K, S); line(0.85, S, from(foot, f.lift, dark));
      }
    };
    const body = dark => { x.beginPath(); x.ellipse(...from(back(-6.4, 0), 4.6, dark), 6.2, 4.5, s.tail, 0, 7); x.fill(); x.beginPath(); x.ellipse(...from(put(1.6, 0), 3.6, dark), 3.9, 3.1, a, 0, 7); x.fill(); };
    x.save(); x.strokeStyle = x.fillStyle = '#000'; x.globalAlpha = 0.26; legs(true); body(true); x.restore(); // its shadow
    const light = (1 - 0.35 * evening) * (1 - 0.75 * gloom), dark = light * (1 - 0.30 * (1 - evening) * (1 - gloom)), tone = (r, g, b, dim = dark) => `rgb(${r * dim}, ${g * dim * (1 - 0.1 * evening)}, ${b * dim * (1 - 0.25 * evening)})`; // dark: by day it would look too pale on the wall, all but its markings
    x.strokeStyle = tone(58, 41, 29); legs(); x.fillStyle = tone(44, 31, 23); body();
    x.fillStyle = tone(98, 74, 52, light); x.globalAlpha = 0.75; for (const [f, w] of [[-3.6, 1.5], [-6.0, 1.9], [-8.4, 1.3]]) { x.beginPath(); x.ellipse(...back(f, 0), 0.8, w, s.tail, 0, 7); x.fill(); } // markings on its back
    x.globalAlpha = 0.30; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(back(-6.4, 0)[0] - 1.5, back(-6.4, 0)[1] - 1.8, 1.7, 1.1, -0.6, 0, 7); x.fill(); x.globalAlpha = 1;
  }

  let wanted = true, stored = false, web = true; const look_ = () => { if (!canvas) return; const on = wanted && !stored; if (canvas.hidden === !on) return; canvas.hidden = !on; if (!on && out) recall(); if (on && !out) sit(); };
  function show(on) { wanted = on; look_(); } // for anyone who'd rather not see it; it goes home if it was out
  function putAway(on) { stored = on; look_(); } // or for anyone who's put it away, in Customise your shed
  function setWeb(on, size = webBig) { web = on; if (size.join() !== webBig.join() || document.getElementById('flies')?.hidden === on) { webBig = size; larder(); } } // the flies go when the web does, but the spider stays

  function setSize(long, wide = long) { if (long === big && wide / long === slim) return; big = long; slim = wide / long; most = Math.max(1, slim); self = fresh(0.8); if (canvas && !out) sit(); }
  return { init, go, startle, show, setWeb, putAway, setSize, place, recall, sharpen, home, get size() { return big * most; }, setEvening(v, dark = 0) { evening = v; gloom = dark; if (canvas && !out) sit(); if (canvas) larder(); }, get out() { return out; } };
})();
