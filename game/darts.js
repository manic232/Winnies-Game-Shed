// A game of darts on the shed's own dartboard: throwing, the blackboard, whose turn it is and the results.
// The rules and the computer players' aim are in darts-rules.js, and closeup.js draws the darts. `app` holds what main.js shares with every game.
const Darts = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, erase, noGames, tally, tokenOf } = app;
  const data = store.darts, set = store.settings, R = DartsRules, S = Furnishings.SLATE, FACE = Closeup.FACE, round = v => v.map(x => Math.round(x * 1e4) / 1e4), unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, smooth = Solid.smooth; // data: { games, lineup, current, arms }, where arms is how hard and how straight each player usually throws
  data.arms ??= {}; if (data.last && !data.last.ids?.every(id => player(id))) delete data.last;
  const board_ = () => g || data.last || null; // data.last: how the board and the slate were left when the last game was over, for as long as there isn't another

  // ids: who's playing; from, into and out: what it starts on, and whether it takes a double to start and to finish; legs: how many to win; won: how many each has; first: who started this one;
  // turn; left and open: what each has to go, and whether they've started scoring; begin: the same for whoever's turn it is, when it began; darts: what they've thrown this turn, { p, u, roll, n, m, fell };
  // done: '' while there are darts to throw, then 'next', 'leg' or 'game'; rows: what each had left after every turn of this leg; thrown, points, high and close: for the results.
  let g = data.current, over = false, busy = false, active = false, run = 0, said = '';
  function leave() { const { ids, from, legs, won, first, turn, thrown, left, rows, darts, begin, sheet } = g; data.last = structuredClone({ ids, from, legs, won, first, turn, thrown, left, rows, darts, begin, sheet }); }
  let hand = null, mouse = null, hold = null, writing = null, quiver = null; // hand: the dart that's held or on its way; hold: while the button's down; writing: the score being chalked up, { t, k }

  const nameOf = t => player(g.ids[t]).name, isCpu = t => !!levelOf(player(g.ids[t])), canThrow = () => active && !!g && !over && !busy && !g.done && !isCpu(g.turn) && Shed.near === 'darts' && !Shed.moving, inPlay = () => !!(g && !over && g.thrown.some(n => n)), plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
  const back = Undo.of(app, { key: 'undoDart', button: 'dartUndo', game: () => over ? null : g, can: () => active && !busy && !hold, show: () => show() });
  const STEADY = { steady: [0.017, 0.60, 0.010], natural: [0.030, 1, 0.014], shaky: [0.055, 1.4, 0.022] }, nerve = () => STEADY[set.dartHand] || STEADY.natural; // how far the hand wanders, how much the flick matters, and what's left to chance

  // ---- everyone's flights ---- They're the colour nearest to their own, unless they've picked another. No two are the same.
  const PIECES = { ...LOOKS.klonback, ...Flags.LIST }, NEAR = { red: 'red', blue: 'blue', orange: 'yellow', teal: 'green', purple: 'mahogany', pink: 'white', ivory: 'ivory', black: 'black' }, wish = id => PIECES[set.dartFlights[id]] ? set.dartFlights[id] : NEAR[player(id).colour] || 'red';
  const { held, picks: pencils } = app.shareOut({ kinds: PIECES, key: 'dartFlights', wish, name: k => PIECES[k].name, draw: k => disc(PIECES[k]), taken: 'these', whose: 'flights', changed: () => { if (active) refresh(); } });
  const wings = (t, ids = g.ids) => { const f = PIECES[held(ids)[t]]; return { colour: f.hex, flag: f.flag ?? -1 }; }; // a plain colour, or one of the flags

  // ---- the blackboard ---- A canvas the size of the slate, which closeup.js and shed.js both draw.
  const slate = document.createElement('canvas'), CW = slate.width = 816, CH = slate.height = 1104, x = slate.getContext('2d'), lengths = {}, WHITE = a => `rgba(238, 240, 234, ${a})`; slate.changed = 0;
  let grain = null;
  function speckle() { // the slate showing through the chalk
    const c = document.createElement('canvas'), y = c.getContext('2d'); c.width = c.height = 256; const d = y.createImageData(256, 256); let s = 5;
    for (let i = 0; i < 65536; i++) { s = s * 48271 % 2147483647; const v = s / 2147483647; d.data[i * 4 + 3] = v > 0.80 ? 190 : v > 0.55 ? 70 : 18; } y.putImageData(d, 0, 0); return x.createPattern(c, 'repeat');
  }
  const lines = {}, long = d => lengths[d] ??= (() => { const p = lines[d] = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); return p.getTotalLength(); })();
  // Writes something in capitals or numbers, with its middle at `px`. `h` is how tall, `seed` how crooked, and `k` how much of it's been written so far.
  // Between one stroke and the next the chalk's lifted off the slate, and that counts as a HOP. `tip` is where the chalk is, for whatever's part of the way through being written: [across, down, how far off the slate].
  const HOP = 34; let tip = null;
  function chalk(text, px, py, h, { seed = '', k = 1, most = 1e4, thick = 7.5 } = {}) {
    const drawn = Array.isArray(text); if (!drawn) text = String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); const r = Hand.wobble(seed + ':' + (drawn ? 'picture' : text)), parts = drawn ? text : [...text].map(ch => Hand.can(ch) ? { d: Hand.strokes(ch), w: 62 } : ch === ' ' ? { d: [], w: 34 } : { ch, w: 52 }), wide = parts.reduce((a, p) => a + p.w, 0) - 4, z = Math.min(h / 100, most / wide);
    x.save(); x.translate(px - wide * z / 2, py + (h - 100 * z) / 2); x.rotate(r() * 0.016); x.scale(z, z); x.strokeStyle = x.fillStyle = WHITE(0.92); x.lineCap = x.lineJoin = 'round'; const all = parts.flatMap(p => p.d || []); let to = k >= 1 ? 1e9 : (all.reduce((a, d) => a + long(d), 0) + HOP * (all.length - 1)) * k, at = 0, was = null; const place = (d, l) => { const q = lines[d].getPointAtLength(l), m = x.getTransform(); return [m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f]; };
    for (const p of parts) {
      x.save(); x.translate(at + r() * 2, r() * 4); x.rotate(r() * 0.05); x.lineWidth = thick / Math.max(0.35, z) * (1 + r() * 0.06); if (p.ch && k >= 1) { x.font = '600 84px "Segoe Print", "Comic Sans MS", cursive'; x.fillText(p.ch, 0, 88); }
      for (const d of p.d || []) { if (to <= 0) break; const l = long(d); if (was && k < 1) { if (to < HOP) { const a = place(d, 0), e = smooth(to / HOP); tip = [was[0] + (a[0] - was[0]) * e, was[1] + (a[1] - was[1]) * e, Math.sin(e * Math.PI) * 0.05]; to = 0; break; } to -= HOP; } x.setLineDash(to >= l ? [] : [to, 1000]); x.stroke(new Path2D(d)); if (k < 1) { tip = [...place(d, Math.min(l, to)), 0]; was = tip; } to -= l; } x.restore(); at += p.w;
    }
    x.restore();
  }
  function stroke(a, b, seed, thick = 6, faint = 0.85, k = 1) { const r = Hand.wobble(seed); x.strokeStyle = WHITE(faint); x.lineWidth = thick; x.lineCap = 'round'; x.setLineDash([]); x.beginPath(); const p = [a[0] + r() * 3, a[1] + r() * 2], m = [(a[0] + b[0]) / 2 + r() * 5, (a[1] + b[1]) / 2 + r() * 4], q = [b[0] + r() * 3, b[1] + r() * 2], part = (u, v) => [0, 1].map(i => u[i] + (v[i] - u[i]) * k); x.moveTo(...p); if (k < 1) { const c = part(p, m), e = part(c, part(m, q)); x.quadraticCurveTo(...c, ...e); tip = [...e, 0]; } else x.quadraticCurveTo(...m, ...q); x.stroke(); }
  // A turn of 180 is as good as it gets, so for a moment the slate says so instead of the scores, with a drawing of the three darts.
  let boast = null; const DART = { w: 58, d: ['M27 0 L27 24', 'M22 24 L32 24 L33 54 L21 54 Z', 'M22 34 L32 34', 'M22 44 L32 44', 'M27 54 L27 70', 'M27 66 L12 78 L12 99 L27 89 L42 99 L42 78 Z', 'M27 68 L27 89'] }; // boast: { name, k }, whose it is and how much of it's been written
  function wellDone() {
    const { name, k } = boast, mid = CW / 2, at = (a, b) => Math.max(0, Math.min(1, (k - a) / (b - a))), say = (what, y, h, a, b, more) => { const p = at(a, b); if (p > 0) chalk(what, mid, y, h, { seed: 'boast' + y, k: p, most: CW - 110, ...more }); };
    say('180!', 90, 290, 0, 0.26, { thick: 17 }); say([DART, DART, DART], 440, 270, 0.26, 0.66, { thick: 7 }); say('WELL DONE', 780, 104, 0.66, 0.88, { thick: 9 }); say(name, 925, 104, 0.88, 1, { thick: 9 });
  }
  function drawSlate() {
    tip = null;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, CW, CH);
    const now_g = g, g_ = board_(); if (boast) wellDone(); else if (g_) { const g = g_, over_ = over || !now_g; // the last game's scores stay up until there's a new one
      const n = g.ids.length, w = CW / n, seed = g.sheet, top = g.legs > 1 ? 166 : 124, pitch = 66, fits = Math.floor((948 - top) / pitch);
      g.ids.forEach((id, t) => {
        const mid = (t + 0.5) * w, now = !over_ && t === g.turn; chalk(player(id).name, mid, 34, 54, { seed: seed + 'n' + t, most: w - 44, thick: 6.5 }); stroke([mid - w / 2 + 26, 106], [mid + w / 2 - 26, 106], seed + 'u' + t, now ? 8 : 4); if (now) stroke([mid - w / 2 + 34, 117], [mid + w / 2 - 30, 116], seed + 'v' + t, 5); // two lines under whoever's turn it is
        if (g.legs > 1) for (let i = 0; i < g.won[t]; i++) { const a = mid + (i - (g.won[t] - 1) / 2) * 20; stroke([a + 3, 128], [a - 3, 160], seed + 'w' + t + i); }
        if (t) stroke([t * w, 30], [t * w, 940], seed + 'l' + t, 4, 0.45); const now_ = writing?.t === t ? writing.k : 1, k = Math.max(0, Math.min(1, (now_ - 0.26) / 0.74)), cross = Math.min(1, now_ / 0.16), all = [g.from, ...g.rows[t]], skip = Math.max(0, all.length - fits);
        all.slice(skip).forEach((v, i) => { const back = all.length - skip - 1 - i, y = top + i * pitch + 8; if (!back && k <= 0) return; chalk(v, mid, y, 48, { seed: seed + 'r' + t + (i + skip), k: back ? 1 : k, most: w - 36 }); if (back > 1 || back && now_ > 0) stroke([mid - 46, y + 33], [mid + 46, y + 17], seed + 'x' + t + (i + skip), 5, 0.85, back > 1 ? 1 : cross); }); // the old ones are crossed out, and the last of them just before the new one's written
      });
      // How crooked each dart's writing is goes by how many had been thrown before this turn, so it doesn't change when the next one lands.
      stroke([24, 962], [CW - 24, 960], seed + 'b', 4, 0.6); for (let i = 0; i < 3; i++) { const d = g.darts[i], mid = (i + 0.5) * CW / 3; if (d) chalk(R.short(d), mid, 994, 66, { seed: seed + 'd' + g.turn + (g.thrown[g.turn] - g.darts.length) + i, most: 200 }); else stroke([mid - 18, 1030], [mid + 18, 1029], seed + 'e' + i, 4, 0.35); }
    }
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = grain ??= speckle(); x.fillRect(0, 0, CW, CH); slate.changed++;
  }

  // ---- the darts ----
  const LEFT = Furnishings.left.darts.map((p, i) => ({ p: [...p, FACE], u: Furnishings.left.tilt[i], roll: i, colour: PIECES.red.hex })); // what somebody left in the board, until there's a game
  const stuck = () => { const b = board_(); return !b ? LEFT.map(d => ({ ...d })) : b.darts.filter(d => !d.fell && (!d.box || Shed.holds(d.box))).map(d => ({ p: Shed.whereIn(d.box) || d.p, u: d.u, roll: d.roll, box: d.box, ...wings(b.turn, b.ids) })); }, tilted = () => unit([(Math.random() - 0.5) * 0.36, 0.05 + Math.random() * 0.22, 0.9]);
  let flying = []; // ones being thrown or taken out, with any that are still in the board
  // The stick of chalk: it comes up from below, crosses out the last score, writes the new one and goes away again. `spot` is a place on the slate, like `tip`.
  let stick = null; const onSlate = ([a, b, off]) => [S.x + (a / CW - 0.5) * 2 * S.hx, (0.5 - b / CH) * 2 * S.hy, S.z + 0.004 + off], AWAY = p => [p[0] + 0.55, p[1] - 1.5, p[2] + 1.1], HOLD = unit([0.42, -0.62, 0.62]);
  function rub(was) { // the sound of it: one scrape for each stroke, for as long as the chalk's on the slate. Gives back where it's got to
    if (!tip || tip[2] > 0.001) { if (was) Sound.chalkUp(); return null; } const now = performance.now(); if (!was) Sound.chalkDown(); else Sound.chalkMove(Math.min(1, Math.hypot(tip[0] - was[0], tip[1] - was[1]) / Math.max(4, now - was[2]))); return [tip[0], tip[1], now];
  }
  async function write(here, t) { // the score, or if there's a `boast`, that
    const seen = !calm.matches, set_ = k => { if (boast) boast.k = k; else writing.k = k; }; if (!boast) writing = { t }; set_(1e-4); drawSlate(); let at = tip ? onSlate(tip) : [S.x, 0, S.z], was = null; const from = AWAY(at), way = k => { const e = smooth(k); return from.map((v, i) => v + (at[i] - v) * e + (i === 2 ? Math.sin(e * Math.PI) * 0.12 : 0)); };
    if (seen) { stick = { p: from, u: HOLD }; await Table3D.animate(330, k => { if (here !== run) return; stick = { p: way(k), u: HOLD }; show_(); }); if (here !== run) return; }
    await Table3D.animate(!seen ? 60 : boast ? 3000 : 1150, k => {
      if (here !== run) return; set_(Math.max(1e-4, k)); drawSlate(); const to = tip && onSlate(tip); if (to && seen) { const slow = !boast && k > 0.16 && k < 0.30 ? 0.35 : 1; at = at.map((v, i) => v + (to[i] - v) * slow); if (slow < 1) at[2] = S.z + 0.05; stick = { p: at, u: HOLD }; } if (seen) was = rub(was); show_();
    }); Sound.chalkUp(); if (here !== run) return; if (boast) boast.k = 1; else writing = null; if (!seen) return;
    const end = [...at], to = AWAY(end); Table3D.animate(360, k => { if (here !== run) return; const e = k * k; stick = k < 1 ? { p: end.map((v, i) => v + (to[i] - v) * e), u: HOLD } : null; show_(); });
  }
  function show_() { const all = flying.length ? [...flying] : stuck(); if (quiver && all[quiver.i]) all[quiver.i] = { ...all[quiver.i], u: quiver.u }; if (hand) all.push(hand); Closeup.show({ darts: all, chalk: slate, stick }); }
  for (const d of [data.current, data.last].flatMap(b => b?.darts || [])) if (d.box?.name && !d.box.at && !d.fell) d.fell = true; // the boxes may well have moved since. One that's in the front of a box or a label goes with it, but one that had caught a box side on has dropped out
  async function pull(here) { // takes them all out
    const out = stuck(), A = out.map(d => d.p), holed = out.map(({ p, box }) => ({ p, box })); flying = out.map(d => Object.assign(d, { box: null })); if (!out.length) return; Sound.pull(0);
    Shed.pierce(holed); // each hole was made when the dart went in, unless you left while it was in the air or they've been filled in since
    await Table3D.animate(calm.matches ? 60 : 440, k => { if (here !== run) return; out.forEach((d, i) => { const e = smooth(Math.max(0, Math.min(1, k * 1.5 - i * 0.25))); d.p = [A[i][0] + e * 0.5, A[i][1] - e * e * 2.1, A[i][2] + e * 2.4]; }); show_(); });
  }
  // The dart in your hand. From where we are, its point is right over the place it's aimed at.
  const HELD = () => Math.max(1.45, Closeup.eye()[2] - 4.4), before = (p, z) => { const e = Closeup.eye(), k = (e[2] - z) / (e[2] - FACE); return [e[0] + (p[0] - e[0]) * k, e[1] + (p[1] - e[1]) * k, z]; };
  function lift(at, push = 0, back = 0) { hand = { p: before(at, HELD() + back - push * 0.45), u: unit([0.15 - push * 0.05, -0.36 + push * 0.2, 0.93]), roll: 0.5, ...wings(g.turn), shadow: false }; }

  // ---- throwing your own ---- Hold the button, push the mouse forwards, and let go. Speeds allow for the size of the window.
  // Nobody lets go at exactly the right moment, so it counts up to LATE ms after the push, and a push that comes up to EARLY ms after letting go counts too. ENOUGH is the shortest push that throws.
  const track = [], size = () => Math.max(500, innerHeight) / 900, SLOW = 0.30, SPAN = 24, LATE = 260, EARLY = 150, ENOUGH = 20; let noise = [];
  const sway = now => { const [far] = nerve(), t = Math.max(0, now - hold.since) / 1000, tired = Math.min(1.7, 0.85 + Math.max(0, t - 3) * 0.09), ease = Math.min(1, t * 2.5); return [0, 1].map(k => far * tired * ease * (Math.sin(t * noise[k] + noise[k + 2]) * 0.62 + Math.sin(t * noise[k] * 2.3 + noise[k + 4]) * 0.38)); };
  // How fast it's going is measured over the last SPAN ms, and not from one report to the next: a mouse can send a thousand a second, and then most of them have hardly moved.
  function pace(i) { const b = track[i], t = b.t - SPAN; let k = i - 1; while (k > 0 && track[k].t > t) k--; const a = track[k], c = track[k + 1], y = a.t >= t || c.t - a.t > 40 ? a.y : a.y + (c.y - a.y) * (t - a.t) / (c.t - a.t); return (y - b.y) / SPAN / size(); }
  function pushed(now) { // the quick push forwards at the end of the mouse's track: { from: where it starts, far, pace, side }
    let j = track.length - 1; while (j > 0 && now - track[j].t < LATE && pace(j) <= SLOW) j--; if (j < 1 || now - track[j].t > LATE || pace(j) <= SLOW) return null;
    let i = j; for (let k = j - 1; k > 0 && track[j].t - track[k].t < 320 && track[i].t - track[k].t < 40; k--) if (pace(k) > SLOW) i = k; const begun = track[i].t - SPAN; while (i > 0 && track[i].t > begun) i--; while (i < j - 1 && track[i + 1].y >= track[i].y) i++; // back to where it set off from
    const a = track[i], b = track[j], up = (a.y - b.y) / size(), since = Math.max(a.t, track[i + 1].t - 16); if ((a.y - track.at(-1).y) / size() < up * 0.5) return null; // it's been pulled back again, so they've changed their mind
    return { from: { x: a.x, y: a.y, t: since }, far: up, pace: up / Math.max(8, b.t - since), side: Math.atan2(b.x - a.x, a.y - b.y) };
  }
  function grab(e) {
    if (e.button) return; if (hold?.late) letGo(null, true); if (hold || !canThrow()) return; noise = [1.5 + Math.random() * 0.8, 1.9 + Math.random() * 0.8, ...Array.from({ length: 4 }, () => Math.random() * 6.28)]; hold = { id: e.pointerId, since: e.timeStamp, at: null }; mouse = [e.clientX, e.clientY]; track.length = 0; track.push({ t: e.timeStamp, x: e.clientX, y: e.clientY }); said = '';
    document.body.classList.add('dragging'); try { oche.setPointerCapture(e.pointerId); } catch { /* it isn't a real pointer */ } refresh(); requestAnimationFrame(steady);
  }
  function moved(e) {
    mouse = [e.clientX, e.clientY]; if (!hold || hold.id !== e.pointerId) return idle(); for (const c of [...(e.getCoalescedEvents?.() || []), e]) if (c.timeStamp > track.at(-1).t) track.push({ t: c.timeStamp, x: c.clientX, y: c.clientY }); if (track.length > 400) track.splice(0, 200);
  }
  const aimed = p => { const [a, b] = Closeup.boardAt(p.x, p.y), s = sway(p.t); return [a + s[0], b + s[1]]; };
  function steady(now) { // while it's held
    if (!hold) return; if (!canThrow() || document.querySelector('dialog[open]')) return letGo(null, true); const last = track.at(-1), p = pushed(Math.max(now, last.t));
    if (hold.late && (p?.far > 2 * ENOUGH || now - hold.late > EARLY)) return letGo(); if (p && p.far > 10) lift(hold.at ??= aimed(p.from), Math.min(1, p.far / 110)); else { hold.at = null; lift(aimed({ ...last, t: now })); } show_(); requestAnimationFrame(steady);
  }
  function idle() { // it's in your hand, but you aren't aiming yet
    if (hold || busy) return; if (!canThrow() || !mouse) { if (hand) { hand = null; show_(); } return; } const [a, b] = Closeup.boardAt(...mouse); lift([a, b - 0.05], 0, 0.25); show_();
  }
  function letGo(e, cancelled) { // with no push yet, it waits a moment, as they may have let go just before it: `steady` sees to that
    if (!hold || e && e.pointerId !== hold.id) return; if (e) moved(e); const now = e ? e.timeStamp : performance.now(), p = cancelled ? null : pushed(now), spot = p && p.far >= ENOUGH && aimed(p.from); if (!spot && !cancelled && !hold.late) { hold.late = now; return; } hold = null; document.body.classList.remove('dragging');
    if (!spot) { if (!cancelled) said = 'Push the mouse forwards and let go in one quick movement.'; idle(); return refresh(); }
    const clamp = (v, m) => Math.max(-m, Math.min(m, v)), arm = data.arms[g.ids[g.turn]] ??= { pace: p.pace, side: clamp(p.side, 0.5) }, hard = Math.log(p.pace / arm.pace), bent = p.side - arm.side, [, much, luck] = nerve(); // next to how they usually throw
    arm.pace *= Math.exp(clamp(hard, 0.8) * 0.2); arm.side = clamp(arm.side + clamp(bent, 0.5) * 0.2, 0.6); throwAt(R.around([spot[0] + clamp(0.4 * Math.tan(clamp(bent, 1)), 0.5) * much, spot[1] + clamp(0.2 * hard, 0.4) * much], luck), 250 - 60 * clamp(hard, 1));
  }

  // ---- a throw ---- It's settled and saved first, so closing the game can't undo a bad one.
  function land(to) { // where the dart ends up: in the board, in the wall, or on the floor if it hits the slate or, now and then, one of the board's wires
    let [a, b] = to;
    const [l, top] = Closeup.boardAt(0, 0), [right, low] = Closeup.boardAt(innerWidth, innerHeight); a = Math.max(-3.6, l + 0.05, Math.min(4.2, right - 0.05, a)); b = Math.max(-3, low + 0.05, Math.min(2.2, top - 0.05, b)); // anywhere you can see
    for (let n = 0; n < 20; n++) { const o = g.darts.find(d => !d.fell && Math.hypot(d.p[0] - a, d.p[1] - b) < 0.024); if (!o) break; const r = Math.atan2(b - o.p[1], a - o.p[0]) + (n ? 0.5 : 0); a = o.p[0] + Math.cos(r) * 0.025; b = o.p[1] + Math.sin(r) * 0.025; } // not through one that's there already
    const r = Math.hypot(a, b), slab = Math.abs(a - S.x) < S.hx + 0.065 && Math.abs(b) < S.hy + 0.065, wire = R.bounces([a, b], to); const box = r > R.EDGE && !slab && Shed.strike([a, b, FACE]); if (box) return { p: box.p, wire: false, fell: !box.at, box }; // side on, it glances off
    return { p: [a, b, r <= R.EDGE ? FACE : slab ? 0.06 : 0], wire, fell: wire || r > R.EDGE && slab };
  }
  async function throwAt(to, ms = 260) {
    if (busy || over || !g || g.done) return; const here = ++run, t = g.turn, there = stuck(), { p, fell, wire, box } = land(to), h = fell || box ? { n: 0, m: 1 } : R.hit(p), r = R.take({ left: g.left[t], open: g.open[t] }, h, g.out, g.into), began = g.begin; Online.did(g, g.ids[t], ['throw', ...to]); busy = true; said = ''; if (!isCpu(t)) back.keep();
    const d = { p: round(p), u: round(tilted()), roll: Math.round(Math.random() * 157) / 100, n: h.n, m: h.m, fell, ...(box?.at ? { box: { on: box.on, name: box.name, row: box.row, at: round(box.at), p: round(p) } } : {}) }; g.darts.push(d); g.thrown[t]++;
    if (r.bust) { g.left[t] = began.left; g.open[t] = began.open; g.done = 'next'; } else { g.left[t] = r.left; g.open[t] = r.open; if (r.won) { g.won[t]++; g.done = g.won[t] >= g.legs ? 'game' : 'leg'; } else if (g.darts.length === 3) g.done = 'next'; }
    if (g.done) { const got = began.left - g.left[t]; g.rows[t].push(g.left[t]); g.points[t] += got; g.high[t] = Math.max(g.high[t], got); if (r.won) g.close[t] = Math.max(g.close[t], got); writing = { t, k: 0 }; } if (g.done === 'game') record(t); save();
    const from = hand || { p: [0.9, -1.1, Closeup.eye()[2] - 2.8], u: unit([0.2, -0.3, 0.93]), ...wings(t), roll: 0 }, A = from.p, U = from.u, one = { ...from, shadow: true, box: d.box }, flat = [d.u[0] * 0.4, d.u[1] * 0.4, d.u[2]]; hand = null; flying = [...there, one]; controls(); if (!box) Shed.startle(p, false);
    await Table3D.animate(calm.matches ? 60 : ms, k => { if (here !== run) return; const e = k * (0.86 + 0.14 * k), w = k < 0.8 ? flat : d.u; one.p = A.map((v, i) => v + (p[i] - v) * e + (i === 1 ? Math.sin(k * Math.PI) * 0.07 : 0)); one.u = unit(U.map((v, i) => v + (w[i] - v) * Math.min(1, k * 1.3))); one.roll = from.roll + (d.roll - from.roll) * k; show_(); }); if (here !== run) return; Shed.startle(p, true);
    if (fell) {
      wire ? Sound.wire(p[0] * 0.35) : Sound.dart(true, -0.4); const b = one.p, w = one.u, off = wire ? 1.1 : 0.5; await Table3D.animate(calm.matches ? 60 : 430, k => { if (here !== run) return; one.p = [b[0] + k * 0.1, b[1] - 3.4 * k * k + 0.15 * k, b[2] + 0.06 + k * off]; one.u = unit([w[0] + k * 1.2, w[1] + k * 2.4, w[2]]); show_(); }); if (here !== run) return; Sound.piece('metal', 'table', 0.2, -3); flying = [];
    } else {
      flying = []; Shed.pierce([d]); /* the hole it makes */ Sound.dart(p[2] < 0.1 || !!box && box.on !== 'box', p[0] * 0.35); drawSlate(); show_(); if (!calm.matches) await Table3D.animate(260, k => { if (here !== run) return; const s = Math.sin(k * 22) * 0.10 * (1 - k) ** 2; quiver = k < 1 ? { i: there.length, u: unit([d.u[0] + s * 0.4, d.u[1] + s, d.u[2]]) } : null; show_(); }); if (here !== run) return; quiver = null; // it quivers a little
    }
    said = told(t, h, r, fell, p, wire, box); if (g.done) { refresh(); return endTurn(true); } busy = false; refresh(); idle(); computerTurn();
  }
  function told(t, h, r, fell, p, wire, box) {
    const what = wire ? 'It hit the wire and bounced out. No score.' : box?.on === 'shelf' ? fell ? 'It bounced off the shelf.' : 'In the shelf.' : box?.on === 'label' ? `In the label for ${Games.by[box.name].title}.` : box ? `${fell ? 'It glanced off' : 'In'} the ${Games.by[box.name].title} box.` : fell ? 'That hit the blackboard.' : !h.n ? Math.hypot(p[0], p[1]) > R.EDGE ? 'In the wall.' : 'Outside the double ring.' : `${R.named(h)[0].toUpperCase()}${R.named(h).slice(1)}.`;
    return r.won ? `${what} ${nameOf(t)} wins${g.legs > 1 ? g.done === 'game' ? ' the game' : ' the leg' : ''}!` : r.bust ? `${what} Bust! ${nameOf(t)} stays on ${g.left[t]}.` : `${what}${!r.open ? ' It takes a double to start.' : ''}`;
  }

  // After the last dart of a turn: the score's chalked up, the darts come out, and it's somebody else's go.
  async function endTurn(fresh) {
    const here = run, t = g.turn, done = g.done, pause = async ms => { await wait(ms); while (here === run && active && (document.querySelector('dialog[open]') || Shed.moving)) await wait(70); return here === run && active; }; busy = true; writing = { t, k: 0 }; if (!await pause(fresh ? 520 : 200)) return;
    await write(here, t); if (here !== run) return; refresh(); if (done === 'game') return finish();
    if (g.begin.left - g.left[t] === 180 && await pause(700)) { boast = { name: player(g.ids[t]).name, k: 0 }; await write(here, t); if (here !== run || !await pause(2600)) return; boast = null; drawSlate(); show_(); }
    if (!await pause(done === 'leg' ? 1900 : isCpu(t) ? 1000 : 700)) return; await pull(here); if (here !== run) return; flying = [];
    if (done === 'leg') { g.first = (g.first + 1) % g.ids.length; newLeg(); } else { g.turn = (t + 1) % g.ids.length; g.darts = []; g.done = ''; begin(); } save(); said = ''; busy = false; refresh(); idle(); computerTurn();
  }
  const begin = () => { g.begin = { left: g.left[g.turn], open: g.open[g.turn] }; }, newLeg = () => { g.turn = g.first; g.left = g.ids.map(() => g.from); g.open = g.ids.map(() => !g.into); g.rows = g.ids.map(() => []); g.darts = []; g.done = ''; begin(); };
  async function computerTurn() {
    const mine = run, game = g, here = () => active && mine === run && g === game && g && !over && !g.done && isCpu(g.turn); if (!g || !here()) return; if (g.net) return Online.turn(g, async () => { while (here() && (busy || document.querySelector('dialog[open]') || Shed.moving)) await wait(70); return here(); }, { throw: (a, b) => [a, b].every(v => Number.isFinite(v) && Math.abs(v) < 20) && throwAt([a, b], 270) }); const spread = R.SPREAD[levelOf(player(g.ids[g.turn]))], began = performance.now();
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]') || Shed.moving)) await wait(70); return here(); };
    const aim = await R.ponder(g.left[g.turn], 3 - g.darts.length, g.begin.left, g.open[g.turn], g.out, spread); if (await pause(Math.max(0, (g.darts.length ? 560 : 1000) - (performance.now() - began)))) throwAt(R.around(aim, spread), 270);
  }

  // ---- how it ends ----
  function record(w) { data.games.push({ date: Date.now(), ids: [...g.ids], winner: w, from: g.from, legs: g.legs, won: [...g.won], thrown: [...g.thrown], points: [...g.points], high: [...g.high], close: [...g.close] }); leave(); data.current = null; over = true; }
  const average = (points, thrown) => thrown ? (points / thrown * 3).toFixed(1) : '0.0';
  async function finish() {
    const here = run, r = data.games.at(-1), w = r.winner; await wait(700); if (here !== run) return; busy = false; $('overTitle').textContent = `${nameOf(w)} wins`; $('overNote').textContent = r.legs > 1 ? `${nameOf(w)} won ${r.legs} legs of ${r.from}, with a best finish of ${r.close[w]}.` : `${nameOf(w)} went from ${r.from} to nothing in ${plural(r.thrown[w], 'dart')}, with ${r.close[w]} in the last turn.`;
    $('overList').replaceChildren(...g.ids.map((_, t) => t).sort((a, b) => (b === w) - (a === w) || r.won[b] - r.won[a] || g.left[a] - g.left[b]).map(t => el('li', {}, disc(PIECES[held(g.ids)[t]]), el('span', { className: 'name', textContent: nameOf(t) }), el('span', { className: 'flag plainFlag', textContent: `${r.legs > 1 ? plural(r.won[t], 'leg') + ', ' : t !== w ? `${g.left[t]} left, ` : ''}averaged ${average(r.points[t], r.thrown[t])}` }))));
    Sound.win(); confetti(220, g.ids[w]); $('overDialog').showModal(); refresh();
  }

  // One invisible button, over everything you can throw at. With the keyboard, the arrows move the aim and Enter throws.
  const oche = el('button', { type: 'button', hidden: true, className: 'oche' }); oche.dataset.for = 'darts'; $('squares').append(oche);
  oche.addEventListener('pointerdown', grab); oche.addEventListener('pointermove', moved); oche.addEventListener('pointerup', e => letGo(e)); oche.addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true)); oche.addEventListener('contextmenu', e => e.preventDefault());
  oche.addEventListener('pointerleave', () => { if (!hold) { mouse = null; idle(); } });
  oche.addEventListener('keydown', e => {
    if (!canThrow() || hold) return; const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; mouse ??= Closeup.onBoard([0, 0, FACE]);
    if (go) { e.preventDefault(); const s = e.shiftKey ? 2 : 9; const r = oche.getBoundingClientRect(); mouse = [Math.max(r.left, Math.min(r.right, mouse[0] + go[0] * s)), Math.max(r.top, Math.min(r.bottom, mouse[1] + go[1] * s))]; return idle(); }
    if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); const [far, much, luck] = nerve(); throwAt(R.around(Closeup.boardAt(...mouse), far * 0.5 + 0.026 * much + luck)); }
  });
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && hold) letGo(null, true); });
  function placeButtons() {
    const on = canThrow(); oche.hidden = !on; if (!on) return; const t = $('bar').offsetHeight, b = innerHeight - $('controls').offsetHeight; Object.assign(oche.style, { left: 0, top: t + 'px', width: '100%', height: Math.max(80, b - t) + 'px', zIndex: 100 });
    oche.setAttribute('aria-label', `The dartboard. ${nameOf(g.turn)}, you have ${g.left[g.turn]} left. Use the arrow keys to aim and Enter to throw.`);
  }

  // ---- messages and buttons ----
  function disc(k) { const c = k.hex || k; return tokenOf(`<path d="M10 1.500 16.600 4.600v8.200L10 18.600 3.400 12.800V4.600z" fill="${c}" stroke="#0008" stroke-width=".8" stroke-linejoin="round"/>${k.draw ? `<image href="${Flags.url(k)}" x="3.400" y="1.500" width="13.200" height="17.100" preserveAspectRatio="none" style="clip-path: path('M10 1.500 16.600 4.600v8.200L10 18.600 3.400 12.800V4.600z')"/>` : ''}<path d="M10 1.500v17.100" stroke="#0007" stroke-width="1"/><path d="M5 5.600 8.600 4v10.600L5 11.900z" fill="#fff3"/>`); }
  const counter = () => disc(PIECES.red.hex);
  function controls() {
    const done = !!g && over && !busy; $('dartAgain').hidden = !!g && !done; $('dartAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('darts', done); document.documentElement.classList.toggle('throwing', !!g && !over && !isCpu(g.turn) && active); back.draw(); $('dartEnd').hidden = !g || over; $('dartEnd').disabled = busy; $('status').textContent = message(); if (!app.fits()) placeButtons();
  }
  function refresh() { if (!active) return; $('sheet').replaceChildren(); drawSlate(); show_(); controls(); }
  function message() {
    const plain = s => s.replace(/\.$/, ''); // a score looks better without a full stop on the end
    if (!g) return 'Choose who’s playing to start a game.'; if (over) return busy ? plain(said) : 'Game over.'; if (busy) return plain(said); const t = g.turn, n = 3 - g.darts.length, left = g.left[t]; if (hold) return 'Push forwards and let go to throw.'; if (isCpu(t)) return plain(said) || `${nameOf(t)} is up next, with ${left} left`;
    const way = set.dartWays && g.open[t] && R.way(left, n, g.out), hint = way ? ` You could finish with ${way.map(R.named).join(', then ')}.` : ''; return [said, g.darts.length ? `${left} left, ${plural(n, 'dart')} to go.` : `${nameOf(t)}, you need ${left}.`].filter(Boolean).join(' ').replace(/\.$/, hint || !g.thrown[t] ? '.' : '') + (plain(hint) || (!g.thrown[t] ? ' Hold the button to aim, then push the mouse forwards and let go.' : ''));
  }
  $('dartEnd').onclick = async () => { if (!g || over || busy || !await ask('End this game?', 'It won’t count in the results.', 'End game') || !g || over) return; run++; leave(); g = data.current = null; busy = false; hand = null; said = ''; save(); refresh(); app.layout(); app.openPlayers(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start([...g.ids.slice(1), g.ids[0]]); }; $('dartAgain').onclick = again; // someone else goes first

  // ---- starting ----
  const FROM = [501, 301], LEGS = [1, 2, 3], from = () => FROM.includes(set.dartFrom) ? set.dartFrom : 501, legs = () => LEGS.includes(set.dartLegs) ? set.dartLegs : 1;
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('darts', ids)) return; 
    const here = ++run; ids = [...ids].slice(0, 4); busy = true; stick = hand = writing = quiver = null; said = ''; if (stuck().length) { await pull(here); if (here !== run) return; flying = []; } const none = () => ids.map(() => 0); over = false;
    delete data.last; g = data.current = { ids, from: from(), into: !!set.dartIn, out: set.dartOut !== false, legs: legs(), won: none(), first: 0, turn: 0, thrown: none(), points: none(), high: none(), close: none(), sheet: 1 + Math.floor(Math.random() * 1e6) }; Online.begun('darts', g, { from: v => FROM.includes(v), into: v => typeof v === 'boolean', out: v => typeof v === 'boolean', legs: v => LEGS.includes(v) }); newLeg(); data.lineup = [...ids]; save(); busy = false; refresh(); app.layout();
    const cpu = ids.find(id => levelOf(player(id))); if (cpu && cpu !== ids[0] && !g.net) R.ponder(170, 3, 170, true, g.out, R.SPREAD[levelOf(player(cpu))]); computerTurn(); // it takes them a moment to work out what they like to aim at, so they can make a start
  }
  function show() { active = true; run++; busy = false; stick = hold = hand = quiver = writing = boast = null; flying = []; said = ''; if (g?.done && !over) { busy = true; writing = { t: g.turn, k: 0 }; } refresh(); if (busy) endTurn(); else computerTurn(); }
  function hide() { active = false; run++; busy = false; stick = hold = hand = quiver = writing = boast = null; flying = []; oche.hidden = true; document.documentElement.classList.remove('throwing'); drawSlate(); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    const { [id]: gone, ...rest } = set.dartFlights; set.dartFlights = rest; delete data.arms[id]; erase(data, id, kept); if (data.last?.ids.includes(id)) { delete data.last; if (!g) drawSlate(); } if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } else drawSlate(); }
  }

  // ---- what to choose before a game ----
  function choices(made, then, ids) {
    const parts = [['dartbarrels', 'Barrels'], ['dartframe', 'Blackboard']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made(part, name)));
    return [...(ids.length ? [el('legend', { textContent: 'Flights' }), ...pencils(ids, 'pencil-', then)] : [el('legend', { textContent: 'Darts' })]), ...parts];
  }
  const about = n => `Click a name to choose who’s playing, from two to four. ${n > 1 ? 'Turns go in the order shown.' : ''}`;

  // ---- results ----
  const played = id => data.games.filter(y => y.ids.includes(id)), mine = (l, id, k) => l.map(y => y[k][y.ids.indexOf(id)]), sum = l => l.reduce((a, b) => a + b, 0), averaged = (l, id) => average(sum(mine(l, id, 'points')), sum(mine(l, id, 'thrown')));
  function summary(id) { const l = played(id); return tally(l.filter(y => y.ids[y.winner] === id).length, l.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people = everyone().map(p => { const l = played(p.id); return { p, n: l.length, won: l.filter(y => y.ids[y.winner] === p.id).length, avg: averaged(l, p.id), high: Math.max(...mine(l, p.id, 'high')), close: Math.max(...mine(l, p.id, 'close')) || '–' }; }).filter(y => y.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = y => el('td', { className: 'l name several' }, ...y.ids.flatMap((id, t) => [t ? ', ' : '', el('span', { className: t === y.winner ? 'won' : '', textContent: player(id).name + (y.legs > 1 ? ` ${y.won[t]}` : '') })]));
    return [el('h3', { textContent: 'Player records' }), table([['Player', 1], ['Won'], ['Lost'], ['Average'], ['Best turn'], ['Best finish']], people.map(y => el('tr', {}, name(y.p), cell(Hand.number(y.won, 'dw' + y.p.id), 'pts'), ...[y.n - y.won, y.avg, y.high, y.close].map(v => cell(String(v)))))), el('p', { className: 'note', textContent: 'The average is for each turn of three darts.' }),
      el('h3', { textContent: 'Latest games' }), table([['Players', 1], ['Game'], ['Date']], data.games.slice(-10).reverse().map(y => el('tr', {}, who(y), cell(String(y.from)), cell(day(y.date)))))];
  }
  drawSlate(); Closeup.show({ flags: Flags.sheet() }); Shed.show({ flags: Flags.sheet() });

  // What comes down when somebody wins: see bits.js.
  const bits = () => {
    const steel = LOOKS.dartbarrels[look.dartbarrels].hex; return (g ? held(g.ids) : ['red', 'blue']).map(k => { const c = PIECES[k].hex, own = PIECES[k].draw && ((x, w, h) => Flags.on(PIECES[k], x, w, h)), wing = turn => Bits.block({ ...(own && (turn ? { sides: [own, own] } : { front: own })),  ...(turn ? { w: 0.01, d: 0.52 } : { w: 0.52, d: 0.01 }), h: 0.44, colour: c, at: [0, 0.72, 0] }); return [Bits.turned([[0, 0], [0.012, 0.02, '#c9ccd0'], [0.020, 0.34, steel], [0.060, 0.38, steel], [0.085, 0.60, steel], [0.080, 0.98, steel], [0.045, 1.04, '#26262a'], [0.035, 1.70, '#26262a'], [0, 1.72]], steel), wing(0), wing(1)]; });
  };

  return { bits, name: 'Darts', proper: true, place: 'darts', seats: 4, noun: 'darts', parts: [], rim: 'dartframe', rules: 'dartsRules', choices, about, data, start, again, show, hide, refresh, placeButtons, arrive: refresh, forget, summary, results, inPlay, counter, disc, pencils: then => pencils(g ? g.ids : data.lineup, 'stylePencil-', then), slate, throwAt,
    get stuck() { const b = board_(); return b ? b.darts.filter(d => !d.fell).map(d => ({ p: Shed.whereIn(d.box) || d.p, box: d.box, tilt: d.u, roll: d.roll, ...wings(b.turn, b.ids) })) : null; }, get game() { return g; }, get over() { return over; }, get busy() { return busy; } };
};
