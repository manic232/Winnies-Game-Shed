// Rain or snow outside the shed window. Most of the time it's dry. Now and then a shower comes over, gets going, and
// clears up again, whether or not anybody's looking. In winter it's snow. shed.js says where the glass is in the picture, and
// is told when the sky clouds over, so that it can dull the view and the sunshine. It's always in the same order: it goes dull, it rains, the rain
// stops, and then it brightens up. shed.js says when it's dull enough, so the rain can never get ahead of the clouds. There's a
// setting to have it always dry, or always raining.
const Weather = (() => {
  const EASE = 30; // how many seconds it takes to come on, and to ease off again
  const any = (a, b) => a + Math.random() * (b - a), MINUTE = 60000, calm = matchMedia('(prefers-reduced-motion: reduce)');
  let canvas, x, tell, glass = null, evening = 0, kind = '', level = 0, want = 0, hard = 1, wind = 0, timer = null, bright = null, coming = '', turn = 0, mode = '', going = false, then = 0;
  let beads = [], runs = [], fresh = 0; const laps = [], falls = []; // drops on the glass, and the ones running down it. laps, falls: for each place that rain falls in, how many times it's been round, and whether there's a drop in it this time
  const FLAKES = 700, DROPS = 620, FLAT = 430, EYE = 5400, NEAR = 3.2, FAR = 170, WALL = 21; let flakes = [], spread = false; // the most at once; then how to turn places outside into places in village.js's picture: the height of the horizon, and how much the ground drops below it a metre away, from the nearest to the furthest that anything falls, and where the garden wall is
  const drift = (o, d) => o.slide ? o.slide(Math.min(FLAT + EYE / d, 1170)) : [0, 0]; // when you're looking out of the window, what's falling nearby slides past what's further off
  let foot = 780; const LENS = 900, deep = u => NEAR * Math.pow(FAR / NEAR, u), ground = d => d < WALL * 0.72 ? foot : Math.min(780, FLAT + EYE / d); // deep: how far away the one that's `u` of the way back is, in metres; ground: where it lands, which for anything this side of the garden wall is below the bottom of the glass
  // A soft white dot, stamped out at every size. Small ones have a stamp of their own, worked out dot by dot for the screen: a big one shrunk to a speck would twinkle as it moves.
  const flake = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64; g.addColorStop(0, '#ffffffff'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })(), specks = [];
  function speck(n) { // n: how many eighths of a dot it is from the middle to the edge
    if (specks[n]) return specks[n]; const R = n / 8, w = 2 * Math.ceil(R) + 3, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = w; const d = x.createImageData(w, w), N = 6;
    for (let i = 0; i < w * w; i++) { let v = 0; for (let k = 0; k < N * N; k++) v += Math.max(0, 1 - Math.hypot(i % w + (k % N + 0.5) / N - w / 2, Math.floor(i / w) + (Math.floor(k / N) + 0.5) / N - w / 2) / R); d.data.set([255, 255, 255, 255 * v / (N * N)], i * 4); }
    x.putImageData(d, 0, 0); return specks[n] = c;
  }
  const dab = (x, a, b, big, k) => { const n = Math.round(big * k * 8); if (n > 56) x.drawImage(flake, a - big, b - big, big * 2, big * 2); else { const c = speck(n), w = c.width / k; x.drawImage(c, a - w / 2, b - w / 2, w, w); } }; // k: how many of the screen's dots there are to one of ours

  // How hard it's coming down, from 0 to 1. It goes by the clock and not by what's been drawn, so it carries on while you're sitting at a game and can't see the window, and the sound can go by it as well.
  let from = 0, since = 0; const amount = (ahead = 0) => held ? from : Math.max(0, Math.min(1, from + (want ? 1 : -1) * ((performance.now() - since) / 1000 + ahead) / EASE)), head = to => { from = amount(); since = performance.now(); want = to; }; // head: which way it's going from now on. ahead: in how many seconds from now
  function init(c, changed) { canvas = c; x = c.getContext('2d'); tell = changed; Life.init(wake, () => evening > 0.15 || kind === 'rain' && amount() > 0.15, () => evening); if (mode === 'wet') start(); else if (!mode && Math.random() < 0.16) start(any(1, 6)); else timer = after(start, mode ? Infinity : any(6, 35) * MINUTE); }
  // Like setTimeout, but it can be made to wait: while you're customising the shed, the weather stays just as it is.
  let held = false; const jobs = new Set(), run = j => { if (j.left < 1e9) { j.at = performance.now(); j.id = setTimeout(() => { jobs.delete(j); j.f(); }, j.left); } };
  function after(f, ms) { const j = { f, left: ms, at: 0, id: 0 }; jobs.add(j); if (!held) run(j); return j; }
  const cancel = j => { if (j) { clearTimeout(j.id); jobs.delete(j); } };
  function hold(on) { if (on === held) return; head(want); held = on; for (const j of jobs) if (!on) run(j); else if (j.id) { clearTimeout(j.id); j.left = Math.max(0, j.left - (performance.now() - j.at)); j.id = 0; } wake(); }
  function start(minutes = any(2, 9)) {
    cancel(timer); cancel(bright); coming = now_(); const mine = ++turn; tell(coming === 'snow' ? -1 : 1, () => { if (mine === turn) { coming = ''; fall(); timer = after(stop, mode === 'wet' ? Infinity : minutes * MINUTE); } }); // it's dull before the first drops
  }
  const now_ = () => Village.snowy() ? 'snow' : 'rain'; // what it would be if it started now. coming: the same, while it's clouding over
  function turned() { // it's another month. If it was snowing and it's too warm for that now, or the other way round, it's over at once, and the rain has to start from the beginning like any other
    const over = () => { want = level = from = 0; beads = []; runs = []; flakes = []; dispatchEvent(new Event('weatherchange')); }; if (!want && !coming) { if (amount() && kind !== now_()) { over(); cancel(bright); tell(0); } return; } // it was easing off already
    if ((want ? kind : coming) === now_()) return; if (want) over(); start();
  }
  function fall() {
    const snow = now_(); if (snow !== kind) beads = [], runs = [], flakes = [], from = 0, since = performance.now();
    if (!amount()) { hard = any(0.3, 1); wind = any(-0.30, 0.04); } /* if the last lot's still easing off, it picks up again just as it was */ kind = snow; head(1); wake(); dispatchEvent(new Event('weatherchange'));
  }
  function choose(m) { // '' as it comes, 'dry' or 'wet'
    if (m === mode) return; mode = m; if (!canvas) return; if (m === 'wet') { if (want) { cancel(timer); timer = after(stop, Infinity); } else if (!coming) start(); } else if (want || coming) { if (m) stop(); else if (want) { cancel(timer); timer = after(stop, any(2, 9) * MINUTE); } } else { cancel(timer); timer = after(start, m ? Infinity : any(6, 35) * MINUTE); }
  }
  function stop(minutes = any(12, 45)) { cancel(timer); cancel(bright); turn++; coming = ''; timer = after(start, mode === 'dry' ? Infinity : minutes * MINUTE); bright = after(() => tell(0), amount() * EASE * 1000); head(0); wake(); // it doesn't brighten up until the last of it has fallen
    dispatchEvent(new Event('weatherchange')); }

  // `panes` are two outlines, [x, y] in page pixels: the glass, and the frame we're seeing it through.
  // The village leans a bit with the window, and everything that's out there goes with it: it's all drawn as if it were upright, and lean() does the rest. seen_ is how much of the upright picture that takes, to fill the glass: left, top, right and bottom.
  const lean = x => { const { x: a, y: b, tilt: m = [1, 0, 0, 1] } = glass.outlook; x.transform(...m, a - m[0] * a - m[2] * b, b - m[1] * a - m[3] * b); };
  const seen_ = () => { const { w, h, outlook: { x: a, y: b, tilt: [p, q, r, s] = [1, 0, 0, 1] } } = glass, det = p * s - q * r || 1, at = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => [a + (s * (x - a) - r * (y - b)) / det, b + (p * (y - b) - q * (x - a)) / det]); return [Math.min, Math.max].flatMap(f => [0, 1].map(i => f(...at.map(v => v[i])))); };
  function place(panes, holes = [], outlook, sight) { // holes: where something's in front of the glass, outlook: where the village is behind it, and sight: the part of the page that's in the picture
    if (!panes) { hide(); return; }
    const [xs, ys] = [0, 1].map(i => panes[0].map(p => p[i])), l = Math.floor(Math.min(...xs)), t = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - l, h = Math.ceil(Math.max(...ys)) - t, k = devicePixelRatio * Shed.zoom * Quality.k, was = glass || last;
    const L = Math.max(l, Math.floor(sight[0])), T = Math.max(t, Math.floor(sight[1])), W = Math.min(l + w, Math.ceil(sight[2])) - L, H = Math.min(t + h, Math.ceil(sight[3])) - T; if (W < 2 || H < 2) { hide(); return; } // only as much of it as we can see
    if (was && was.h !== h) for (const d of [...beads, ...runs]) { const a = w / was.w, b = h / was.h; d.x *= a; d.y *= b; d.r *= b; if (d.from !== undefined) d.from *= b; } // the drops stay where they are on the glass
    glass = { w, h, at: [L - l, T - t], outlook: outlook && { ...outlook, x: outlook.x - l, y: outlook.y - t }, ...Object.fromEntries(Object.entries({ panes, holes }).map(([k, list]) => [k, list.map(p => p.map(([a, b]) => [a - l, b - t]))])) }; canvas.hidden = false; foot = outlook ? Math.max(780, (seen_()[3] - glass.outlook.y) / outlook.k + 12) : 780; // from the table we look down through it, and see more of the garden
    if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); }
    Object.assign(canvas.style, { left: L + 'px', top: T + 'px', width: W + 'px', height: H + 'px' }); if (going) draw(performance.now() / 1000, 0); wake(); // it moves with the window as we walk about
  }
  let last = null; function hide() { last = glass || last; glass = null; canvas.hidden = true; }
  const seen = () => glass && !document.hidden && canvas.offsetWidth > 0;
  function wake() { if (going || !seen()) return; going = true; then = performance.now(); requestAnimationFrame(step); }
  let drawn = 0, quick = false; // drawn: when it was last seen. quick: smoke and leaves drift along, and don't need drawing as often as rain does
  function step(now) {
    if (!quick && now - then < 30 && seen()) { requestAnimationFrame(step); return; }
    const dt = Math.min(0.1, (now - then) / 1000); then = now; if (!seen()) { going = false; return; }
    level = calm.matches ? want : amount(); if (now - drawn > 2000) { if (!level) beads = [], runs = []; if (kind === 'snow') white(0); } drawn = now; /* you've been somewhere else, and it's been coming down, or drying up, all the while */ if (kind === 'snow') white(calm.matches ? 0 : dt); else if (!calm.matches) wet(dt);
    const show = lit(); draw(now / 1000, dt); quick = show || level > 0 || beads.length > 0 || flakes.some(f => f.on); going = !calm.matches && (Life.moving && !!glass.outlook || show || level > 0 || beads.length > 0 || flakes.some(f => f.on)); if (going) requestAnimationFrame(step);
  }

  // Drops land on the glass and sit there, until one gets too heavy and runs down, taking others with it.
  function wet(dt) {
    const { w, h } = glass, size = h / 330;
    for (fresh += dt * level * hard * 9; fresh > 1; fresh--) if (beads.length < 150) beads.push({ x: any(0, w), y: any(0, h), r: (0.6 + 2.0 * Math.random() ** 1.7) * size, a: 1 });
    if (Math.random() < dt * level * (0.5 + hard) * 1.1 && beads.length > 18) { const from = Array.from({ length: 4 }, () => Math.floor(Math.random() * beads.length)).sort((a, b) => beads[b].r - beads[a].r)[0], [b] = beads.splice(from, 1); runs.push({ ...b, r: Math.max(b.r, any(1.9, 2.7) * size), v: 0, go: 0, from: b.y }); }
    for (const r of runs) { // it runs, sticks, and runs on, straight down
      r.go -= dt; if (r.go < 0) { r.go = any(0.1, 0.7); r.to = Math.random() < 0.35 ? 4 : any(30, 130); } r.v += (r.to * size - r.v) * Math.min(1, dt * 7);
      r.y += r.v * dt; beads = beads.filter(b => Math.hypot(b.x - r.x, b.y - r.y) > r.r + b.r);
    }
    runs = runs.filter(r => r.y < h + 6); if (!want) for (const b of beads) b.a -= dt / any(15, 40); beads = beads.filter(b => b.a > 0); // and it dries when the rain's over
  }

  // Flakes fall all the way back to the hills. The further away one is, the smaller and slower it looks, and the higher up in the picture it lands. Each sways as it goes. The furthest take over a minute to land, so as it eases off they fade away on their way down (f.a), and the last of them are gone about when the sky clears.
  function white(dt) {
    const o = glass.outlook, most = o?.whole ? FLAKES * 1.55 : FLAKES, many = Math.round(most * level * (0.45 + 0.55 * hard)); if (!o) return; const [l, t, r] = seen_(), top = o.whole ? 0 : (t - o.y) / o.k, [from_, to_] = o.whole ? [-40, 1240] : [(l - o.x) / o.k - 40, (r - o.x) / o.k + 40]; while (flakes.length < most) flakes.push({ on: false, d: deep(Math.pow((flakes.length * 0.618) % 1, 0.8)) });
    if (!!o.whole !== spread) { spread = !!o.whole; if (spread) flakes.forEach((f, i) => { if (i >= FLAKES && i < many) Object.assign(f, { on: true, been: true, a: 1, quick: any(0.75, 1.3), size: any(0.030, 0.041), x: Math.random() < 0.2 ? any(-40, 108) : any(827, 1240), y: any(top, ground(f.d)), phase: any(0, 6.283) }); }); } // up at the window you can look along to where it wasn't snowing yet, as nobody could see it
    flakes.forEach((f, i) => {
      const s = LENS / f.d; if (f.on && f.y < top - 60) f.y = any(top, Math.max(top, ground(f.d))); if (f.on) { f.y += 0.95 * f.quick * s * dt; f.x += wind * 1.6 * s * dt; f.phase += dt * 1.3; f.a = Math.min(1, f.a + (i < many ? dt : -dt) / 5); if (f.y > ground(f.d) || f.a <= 0 || !dt && i >= many) f.on = false; }
      if (!f.on && i < many) { const from = f.been && dt ? top - 8 : any(top, ground(f.d)); Object.assign(f, { on: true, been: true, a: 1, quick: any(0.75, 1.3), size: any(0.030, 0.041), x: any(from_, to_), y: f.been || !dt ? from : from - (ground(f.d) - top), phase: any(0, 6.283) }); }
    });
  }

  const lit = () => !calm.matches && glass.outlook && evening > 0.6 && (Daylight.special() === 'bonfire' || newYear() > 0 && newYear() < 900), newYear = () => Daylight.newYear(); // when there are fireworks: all evening on Bonfire Night, and for a quarter of an hour from midnight on New Year's Eve
  const part = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; // the same for each drop every time
  const within = (p, q, r) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > r !== p[j][1] > r && q < (p[j][0] - p[i][0]) * (r - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
  const clear = (q, r) => { const k = devicePixelRatio * Shed.zoom * Quality.k; [q, r] = [q / k + glass.at[0], r / k + glass.at[1]]; return glass.panes.every(p => within(p, q, r)) && !glass.holes.some(p => within(p, q, r)); }; // whether you can see a dot of the picture we're drawing, with nothing in front of it
  function draw(t, dt) {
    const { w, h, panes, holes } = glass, k = devicePixelRatio * Shed.zoom * Quality.k, size = h / 330, dim = 1 - 0.45 * evening;
    x.setTransform(k, 0, 0, k, -glass.at[0] * k, -glass.at[1] * k); x.clearRect(0, 0, w, h); const show = lit(), alive = Life.moving && !!glass.outlook; if (!show && !alive && !level && !beads.length && !flakes.some(f => f.on)) return; x.save();
    for (const p of panes) { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); }
    for (const p of holes) { x.beginPath(); x.rect(-9, -9, w + 18, h + 18); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip('evenodd'); }
    if (show) Festive.fireworks(x, w, h, glass.outlook, Village.front(), dt, Daylight.special() === 'bonfire' ? 1 : newYear() < 300 ? 2.2 : 1.3);
    if (glass.outlook) { x.save(); lean(x); }
    if (alive) Life.draw(x, glass.outlook, evening, t, dt, kind === 'rain' && level > 0.15, calm.matches, clear);
    const o = glass.outlook, X = v => o.x + v * o.k, Y = v => o.y + v * o.k, night = evening > 0.5, whole = !!o?.whole, [l_, t_, r_, b_] = o ? seen_() : [0, 0, w, h], top = o && !whole ? (t_ - o.y) / o.k : 0;
    if (o && level > 0) { // it hangs like a mist in front of the hills, and thins out towards us
      const g = x.createLinearGradient(0, Y(top), 0, Y(690)), c = night ? (kind === 'snow' ? '120, 134, 160' : '58, 68, 88') : kind === 'snow' ? '232, 237, 243' : '150, 160, 171', a = level * (0.35 + 0.65 * hard) * (kind === 'snow' ? 0.62 : 0.60) * (night ? 0.45 : 1); for (const [t, k] of [[0, 0.45], [0.52, 1], [0.66, 0.70], [1, 0.10]]) g.addColorStop(t, `rgba(${c}, ${a * k})`); x.fillStyle = g; x.fillRect(l_, t_, r_ - l_, b_ - t_);
    }
    if (kind === 'rain' && o) {
      x.lineCap = 'round'; const most = DROPS * (whole ? 1.6 : 1), thick = most * (0.35 + 0.65 * hard), wide = whole ? 1560 : (r_ - l_) / o.k + 160, left = whole ? -80 : (l_ - o.x) / o.k - 80;
      for (let b = 0; b < 6; b++) { // from the hills forward, each lot of drops nearer than the last
        const at_ = 1 - (b + 0.5) / 6, near_ = 1 - at_, d0 = deep(at_), a = (0.20 + 0.16 * near_) * (night ? 0.75 * dim : 1.25); x.strokeStyle = night ? `rgba(176, 190, 214, ${a})` : `rgba(230, 238, 246, ${a})`; x.lineWidth = Math.max(0.55, Math.min(1.7, 9 / d0)) * Math.max(1, Math.min(2.2 * o.k, whole ? h / 420 : 99)); x.beginPath();
        for (let i = b; i < most; i += 6) {
          const d = deep(Math.min(1, at_ + (part(i, 1) - 0.5) / 6)), [dx, dy] = drift(o, d), s = LENS / d, land = ground(d), long = Math.min(70, 0.42 * s * (0.7 + 0.6 * part(i, 2))), trip = land - top + long, rate = 7.5 * s * (0.9 + 0.2 * part(i, 4)) / trip, run = part(i, 3) + t * rate, lap = Math.floor(run);
          if (laps[i] !== lap) { laps[i] = lap; falls[i] = i < thick * (want ? level : amount((1 - run % 1) / rate)); } if (!falls[i]) continue; // it's only settled at the top whether there's a drop here, so none of them come or go half way down, and the last have landed by the time it's over
          const y = top - long + (run % 1) * trip, across = left + part(i + lap * 7, 5) * wide + wind * (y - top); x.moveTo(X(across + dx), Y(y + dy)); x.lineTo(X(across + dx + wind * long), Y(Math.min(land, y + long) + dy));
        }
        x.stroke();
      }
      x.restore(); x.lineCap = 'round'; // what's on the glass isn't out there
      const bead = (b, a) => { // upside down, as a drop of water shows things: dark above, bright below
        x.globalAlpha = a * dim; x.fillStyle = 'rgba(38, 48, 52, 0.50)'; x.beginPath(); x.ellipse(b.x, b.y, b.r, b.r * 1.15, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(240, 246, 250, 0.75)'; x.beginPath(); x.ellipse(b.x, b.y + b.r * 0.38, b.r * 0.68, b.r * 0.55, 0, 0, 7); x.fill();
      };
      for (const b of beads) bead(b, 0.8 * b.a);
      for (const r of runs) { const g = x.createLinearGradient(0, Math.max(r.from, r.y - 90 * size), 0, r.y); g.addColorStop(0, 'rgba(230, 238, 244, 0)'); g.addColorStop(1, 'rgba(230, 238, 244, 0.42)'); x.globalAlpha = dim; x.strokeStyle = g; x.lineWidth = r.r * 1.1; x.beginPath(); x.moveTo(r.x, Math.max(r.from, r.y - 90 * size)); x.lineTo(r.x, r.y); x.stroke(); bead(r, 1); }
    } else {
      if (o) for (const f of flakes) if (f.on) { const s = LENS / f.d, [dx, dy] = drift(o, f.d), n = f.size * s * o.k, r = whole ? n * 13 / (n + 13) : Math.min(n, 7.3), big = Math.max(1.1, r); x.globalAlpha = Math.min(0.92, 0.95 * Math.max(0.5, Math.min(1, r / big + 0.2))) * dim * f.a; dab(x, X(f.x + dx + Math.sin(f.phase) * 0.22 * s), Y(f.y + dy), big, k); } // soft edges look smaller, so each is drawn twice as big
      if (o) x.restore();
    }
    x.restore();
  }

  return { init, start, stop, choose, hold, after, cancel, turned, place,
    setEvening(v) { evening = v; wake(); }, get kind() { return want ? kind : ''; }, get rain() { return kind !== 'rain' ? 0 : want ? Math.max(0.001, amount()) : amount(); } }; // rain: how hard it's raining, for the sound of it
})();
