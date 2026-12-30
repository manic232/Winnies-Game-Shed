// Playing with the puzzle cube: picking it up, turning it, mixing it up and putting it back. How it turns is in cube-rules.js and what it looks like in cubeset.js.
// It's laid out as a game, so that main.js can put it on the table like the others, but nobody's playing and nobody wins. `app` holds what main.js shares with every game.
const CubeGame = app => {
  const { $, el, wait, store, save, ask, confetti, calm, shapeTo, noGames } = app;
  const data = store.cube, set = store.settings, R = CubeRules, B = CubeSet, { HUB, SEAT, HALF, WAYS } = B, smooth = Solid.smooth, QUARTER = Math.PI / 2, LONG = 400; // LONG: how many turns are remembered

  // at: how it's been turned, as in cube-rules.js; way: which of the 24 ways up it was put down; past: the turns since it was last mixed up, as [axis, layer, quarters]; mixed: it's been mixed up and not solved since. Nothing's saved until it's been touched.
  if (data.current && !(R.sound(data.current.at) && WAYS[data.current.way])) data.current = null;
  const g = { at: R.FOUND, way: 0, past: [], mixed: true, ...data.current, ids: [] }, keep = () => { const { at, way, past, mixed } = g; data.current = { at, way, past, mixed, ids: [] }; save(); };
  const START = Q.axis(0, 1, 0, -0.62), facing = () => Q.mul(START, WAYS[g.way]); // how it's held to begin with, so that you see three sides
  let held = facing(), part = null, active = false, busy = false, drag = null, job = null, run = 0, turned = false, looked = false, lift = 0, thinking = false; // thinking: Solve it is being worked out. lift: 0 when it's been put down on the table, and 1 when it's in your hand. held: which way round it is; part: the layer that's part of the way round, as [axis, layer, angle]; job: what's moving by itself; turned and looked: you've found out how

  const draw = () => { if (active) Table3D.setPieces(B.pieces(g.at, held, part, SEAT.map((v, i) => v + (HUB[i] - v) * lift))); }, clack = power => Sound.piece('dice', 'dice', power, 0);
  function finish() { if (job) { const j = job; job = null; j.end(); } } // whatever's still moving gets there at once
  function move(ms, step, end) { finish(); const mine = job = { end }; return Table3D.animate(calm.matches ? 1 : ms, t => { if (job !== mine) return; step(t); if (t >= 1) { job = null; end(); } placeButton(); }); }

  // ---- turning a layer ----
  // It's settled and saved first, and then goes the rest of the way round from where it is, so closing the game can't undo it.
  function settle(axis, layer, from, n, ms, quiet) {
    if (n) { g.at = R.turn(g.at, [axis, layer, n]); if (!quiet) { g.past.push([axis, layer, n]); if (g.past.length > LONG) g.past.shift(); turned = true; } keep(); } const off = from - n * QUARTER, done = !!n && !quiet && g.mixed && R.solved(g.at); if (done) { g.mixed = false; g.past = []; keep(); }
    part = [axis, layer, off]; refresh(); return move(ms, t => { part[2] = off * (1 - smooth(t)); draw(); }, () => { part = null; draw(); if (n) clack(quiet ? 0.20 : 0.32); if (done) { Sound.win(); confetti(160); } });
  }
  const twist = (t, ms = 210, quiet) => settle(t[0], t[1], 0, t[2], ms, quiet);
  // A lot of turns, one after another. If it's put down before they're finished, it's left as it is by then.
  async function run_(list, ms, end) {
    const here = ++run; busy = true; g.past = []; refresh(); if (calm.matches) { g.at = list.reduce(R.turn, g.at); draw(); clack(0.3); } else for (const t of list) { await twist(t, ms, true); if (here !== run) return; }
    busy = false; end?.(); keep(); refresh();
  }
  const sure = async (title, text, yes) => !busy && lift === 1 && (!(g.mixed && g.past.length > 3) || await ask(title, text, yes)) && !busy && active && lift === 1; // asks first if you've got anywhere with it
  async function mix() { if (!await sure('Mix it up again?', 'You’d lose how far you’ve got with it.', 'Mix it up')) return; finish(); g.mixed = true; run_(R.mix(), 78); }
  async function solve() { if (R.solved(g.at) || !await sure('Solve it for you?', 'It’ll turn itself until it’s done, and you’d lose how far you’ve got with it.', 'Solve it')) return; finish(); const here = ++run; busy = thinking = true; refresh(); const list = await CubeSolver.solve(g.at); if (here !== run) return; thinking = false; run_(list, 130, () => { g.mixed = false; }); }
  function undo() { if (busy || !set.undoCube || !g.past.length) return; finish(); const [axis, layer, n] = g.past.pop(); g.at = R.turn(g.at, [axis, layer, -n]); keep(); part = [axis, layer, n * QUARTER]; refresh(); const off = part[2]; move(240, t => { part[2] = off * (1 - smooth(t)); draw(); }, () => { part = null; draw(); clack(0.28); }); }

  // ---- pointing at it ----
  const span = v => Math.hypot(...v), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const flat = p => Table3D.toScreen(p.map((v, i) => v + HUB[i])), place = p => flat(Q.rot(held, p.map(v => v * B.SIDE))); // where a place on the cube is on the screen, in little cubes from its middle
  function ways() { const o = flat([0, 0, 0]), d = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => { const p = flat(v); return [p[0] - o[0], p[1] - o[1]]; }), row = k => d.map(v => v[k]), unit = v => v.map(x => x / span(v)); return { right: unit(row(0)), up: unit(row(1)).map(v => -v), px: span(row(0)) }; } // which way right and up are, as we see it, and how many pixels there are to a unit
  function under(x, y) { // the square under the mouse: which side of the cube and where on it
    for (const f of R.FACES) {
      const a = [f[1], f[2], f[0]], b = cross(f, a), at = (u, v) => place(f.map((n, i) => n * 1.5 + a[i] * u + b[i] * v)), c = [at(-1.5, -1.5), at(1.5, -1.5), at(1.5, 1.5), at(-1.5, 1.5)], turn = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (turn(c[0], c[1], c[2]) >= 0 || !c.every((p, i) => turn(p, c[(i + 1) % 4], [x, y]) <= 0)) continue;
      let best = null; for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const p = at(u, v), d = Math.hypot(p[0] - x, p[1] - y); if (!best || d < best.d) best = { d, f, p: f.map((n, i) => n * 1.5 + a[i] * u + b[i] * v) }; } return best;
    }
    return null;
  }
  const beside = e => { const [x, y] = flat([0, 0, 0]); return Math.hypot(e.clientX - x, e.clientY - y) < ways().px * HALF * 3; }; // on the cube, or no further from its side than the cube is wide. Dragging there turns it round. A click any further out leaves the table
  function choose(d, dx, dy) { // which layer you mean by dragging it that way: of the two that go through the square, the one that would move most nearly like that
    let best = null; for (let axis = 0; axis < 3; axis++) { if (d.on.f[axis]) continue; const a = [0, 1, 2].map(i => i === axis ? 1 : 0), e = 0.02, p = d.on.p, w = cross(a, p), [x0, y0] = place(p), [x1, y1] = place(p.map((v, i) => v + w[i] * e)), way = [(x1 - x0) / e, (y1 - y0) / e], l = Math.max(20, span(way)), fit = Math.abs(dx * way[0] + dy * way[1]) / l; if (!best || fit > best.fit) best = { fit, axis, layer: Math.round(p[axis]), way: way.map(v => v / l) }; }
    best.slow = Math.max(0.5, best.fit / Math.hypot(dx, dy)) * ways().px * HALF * 0.85; return best; // slow: how many pixels turn it by one radian, going the way you started off. It's the same for a side that's nearly edge on, or that would hardly move
  }
  const canPlay = () => active && !busy && !Shed.moving && !document.querySelector('dialog[open]');
  const button = el('button', { type: 'button', hidden: true, ariaLabel: 'The cube', tabIndex: -1 }); button.dataset.for = 'cube'; $('squares').append(button);
  const ROOM = 'html, body, #near, #near *, #table, #squares, #bar, #controls, #controls .actions';
  addEventListener('pointerdown', e => {
    if (drag || e.button && e.button !== 2 || !canPlay() || !(e.target === button || e.target.matches?.(ROOM) && !e.target.closest('button'))) return; if (!beside(e)) return; finish(); const on = e.button ? null : under(e.clientX, e.clientY);
    drag = { id: e.pointerId, on, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, live: false, was: [] };
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag, dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.live && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return; if (!canPlay()) return letGo(null, true);
    if (!d.live) { d.live = true; document.body.classList.add('dragging'); if (d.on) d.layer = choose(d, e.clientX - d.sx, e.clientY - d.sy); }
    if (d.layer) { const { axis, layer, way, slow } = d.layer, a = ((e.clientX - d.sx) * way[0] + (e.clientY - d.sy) * way[1]) / slow, now = performance.now(); part = [axis, layer, a - 0.07 * Math.sin(4 * a)]; d.was.push([now, a]); while (d.was.length > 2 && now - d.was[0][0] > 90) d.was.shift(); } // it's a little stiffer when it's lined up, like a real one
    else { const { right, up, px } = ways(), k = 1 / (px * HALF * 1.25); held = Q.norm(Q.mul(Q.mul(Q.axis(...up, dx * k), Q.axis(...right, dy * k)), held)); looked = true; }
    d.x = e.clientX; d.y = e.clientY; draw(); placeButton();
  });
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return; const d = drag; drag = null; document.body.classList.remove('dragging'); if (!d.live) return; if (!d.layer) { refresh(); return; }
    const [axis, layer, a] = part, first = d.was[0], last = d.was.at(-1), idle = performance.now() - last[0], speed = idle < 60 && last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0, n = cancelled ? 0 : Math.round(a / QUARTER + Math.max(-0.45, Math.min(0.45, speed * 90 / QUARTER))); // a flick carries it on
    settle(axis, layer, a, n, 90 + 130 * Math.min(1, Math.abs(a - n * QUARTER) / QUARTER * 2));
  }
  addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true)); addEventListener('contextmenu', e => { if (active) e.preventDefault(); });

  // ---- the keyboard ---- Top, front and so on are whichever sides are that way at the moment.
  const nearest = (v, not = []) => R.FACES.filter(f => !not.some(n => n.every((x, i) => Math.abs(x) === Math.abs(f[i])))).reduce((a, f) => { const k = Q.rot(held, f).reduce((s, x, i) => s + x * v[i], 0); return !a || k > a.k ? { f, k } : a; }, null).f;
  function sides() { const { right, up } = ways(), out = cross(right, up), U = nearest(up), F = nearest(out, [U]), minus = v => v.map(x => -x + 0), side = cross(U, F).map(x => x + 0); return { U, D: minus(U), F, B: minus(F), R: side, L: minus(side) }; }
  addEventListener('keydown', e => {
    if (!canPlay() || drag || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input, textarea, select')) return; const k = e.key.toUpperCase(), arrow = { ARROWLEFT: ['U', -1], ARROWRIGHT: ['U', 1], ARROWUP: ['R', -1], ARROWDOWN: ['R', 1] }[k]; const turns = { W: 'U', S: 'D', A: 'L', D: 'R', Q: 'F', E: 'B' }[k]; if (!arrow && !turns) return; e.preventDefault(); finish(); const s = sides();
    if (arrow) { const [by, way] = arrow, from = held; looked = true; return move(260, t => { held = Q.norm(Q.mul(from, Q.axis(...s[by], way * QUARTER * smooth(t)))); draw(); }, () => { refresh(); }); }
    const f = s[turns], axis = f.findIndex(Boolean); twist([axis, f[axis], (e.shiftKey ? 1 : -1) * f[axis]]);
  });

  // ---- what's round it ----
  function placeButton() { // over the cube, whichever way it's being held
    const on = active && !busy && lift === 1; button.hidden = !on; if (!on) return; const p = [-1.5, 1.5].flatMap(x => [-1.5, 1.5].flatMap(y => [-1.5, 1.5].map(z => place([x, y, z])))).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
    shapeTo(button, [...half(p), ...half(p.slice().reverse())], 100);
  }
  function message() { if (busy) return thinking ? 'Working it out…' : ''; if (!g.mixed && R.solved(g.at)) return 'All done!'; if (!turned) return 'Drag any square to turn that part of the cube.'; if (!looked) return 'Drag beside the cube to see the other sides.'; return ''; }
  function refresh() {
    if (!active) return; $('sheet').replaceChildren(); app.usePaper(); draw(); $('cubeMix').disabled = busy; $('cubeSolve').disabled = busy || R.solved(g.at); $('cubeUndo').hidden = !set.undoCube; $('cubeUndo').disabled = busy || !g.past.length; $('status').textContent = message(); if (!app.fits()) placeButton();
  }
  $('cubeMix').onclick = mix; $('cubeSolve').onclick = solve; $('cubeUndo').onclick = undo;

  // ---- picking it up and putting it back ----
  // from: where it is in the shed, from shed.js, or nothing if it can't be seen. It's drawn as it's going to be held, and moved from there by table3d.js.
  const turnOf = ([a, b, c]) => { const w = Math.sqrt(Math.max(0, 1 + a[0] + b[1] + c[2])) / 2; return w > 0.05 ? [(b[2] - c[1]) / (4 * w), (c[0] - a[2]) / (4 * w), (a[1] - b[0]) / (4 * w), w] : [0, 1, 0, 0]; }, back = q => [-q[0], -q[1], -q[2], q[3]];
  function fetch(there) { // there: where it is in the shed, from shed.js, or nothing if it can't be seen. It's drawn as it's going to be held, and moved from there by table3d.js.
    lift = 1; held = facing(); draw(); if (!there) return; const { thing, unit } = there, p0 = there.at(0, thing.hh, thing.hd), q0 = Q.mul(turnOf(there.ways), Q.mul(WAYS[g.way], back(held))), k0 = thing.hw * unit / HALF, r = HALF * 1.8;
    return Table3D.animate(1000, t => {
      const k = smooth((t - 0.04) / 0.92), size = k0 + (1 - k0) * k, q = Q.slerp(q0, [0, 0, 0, 1], smooth(k * 1.1)), p = p0.map((v, i) => v + (HUB[i] - v) * k); p[1] += Math.sin(Math.PI * k) * 1.4; const off = Q.rot(q, HUB.map(v => -v * size)), by = { q, size, p: p.map((v, i) => v + off[i]) };
      Table3D.setCarry(t < 1 ? { stage: null, men: Table3D.parts().men.map(() => by), away: 1, around: [-r, r].flatMap(x => [-r, r].flatMap(y => [-r, r].map(z => [p[0] + x * size, p[1] + y * size, p[2] + z * size]))) } : null); if (t >= 1) clack(0.12);
    });
  }
  const pickUp = quick => Table3D.animate(calm.matches || quick ? 1 : 900, t => { lift = smooth(t); draw(); if (t >= 1) refresh(); }); // off the table, where it was left
  function putDown() { let best = 0, near = -1; const q = Q.mul(back(START), held); WAYS.forEach((w, i) => { const k = Math.abs(Q.dot(w, q)); if (k > near) { near = k; best = i; } }); if (best !== g.way) { g.way = best; keep(); } } // on whichever side it's nearest to standing on
  function setDown() { // it's left on the table as we walk away
    finish(); run++; busy = thinking = false; drag = null; document.body.classList.remove('dragging'); putDown(); part = null; button.hidden = true; const from = held, to = facing(), high = lift; return Table3D.animate(calm.matches ? 1 : 900, t => { const k = smooth(t); lift = high * (1 - k); held = t < 1 ? Q.slerp(from, to, smooth(k * 1.15)) : to; draw(); if (t >= 1 && high) clack(0.16); });
  }

  function show() { finish(); active = true; busy = thinking = false; run++; lift = Shed.near === 'out' && !$('homeDialog').open ? 1 : 0; held = facing(); part = null; draw(); refresh(); }
  function hide() { if (active) { finish(); putDown(); } active = false; run++; busy = false; drag = null; button.hidden = true; }
  // The one on the windowsill: the colour of each square on each of its sides, and which way up the lettering is.
  function onSill() { const at = g.at, w = R.WAYS[g.way], out = new Array(54).fill(0); let logo = [-1, 0, 0, 0]; for (const s of R.stickers(at)) { const f = R.on(w, R.FACES[s.side]), p = R.on(w, s.at); const side = R.FACES.findIndex(q => q.every((v, i) => v === f[i] + 0)), axis = side >> 1, [u, v] = [[2, 1], [0, 2], [0, 1]][axis]; out[side * 9 + (p[v] + 1) * 3 + p[u] + 1] = s.c; if (s.c === 0 && s.at.filter(Boolean).length === 1) { const i = R.HOMES.findIndex(h => h[0] === 1 && !h[1] && !h[2]), up = R.on(w, R.on(R.WAYS[R.wayAt(at, i)], [0, 1, 0])), across = R.on(w, R.on(R.WAYS[R.wayAt(at, i)], [0, 0, -1])); logo = [side, across[u], across[v], up[u], up[v]]; } } return { out, logo }; }

  const bits = () => B.COLOURS.map(c => { const hex = '#' + c.map(v => Math.round(Math.pow(v, 1 / 2.2) * 255).toString(16).padStart(2, '0')).join(''); return Bits.die(hex, hex, 0.62); });
  return { bits, around: beside, toy: true, name: 'Winnie’s Cube', proper: true, solo: true, picks: '', noun: 'squares', parts: [], rim: 'tray', rules: 'cubeRules', get corner() { return [HUB[0] + HALF, HUB[1] + HALF, HUB[2]]; }, choices: () => [], data, start: show, again: show, show, hide, refresh, placeButtons: placeButton, forget() {}, summary: () => '', results: () => noGames(), inPlay: () => false, state: () => '', counter: () => el('span'), fetch, pickUp, setDown, onSill,
    get game() { return g; }, get over() { return false; }, get busy() { return false; }, /* you can always put it down, even part-way through being mixed up */ get working() { return busy; }, get holding() { return !!drag; }, get at() { return g.at; }, get held() { return held; }, get part() { return part; }, get lift() { return lift; }, screenOf: place };
};
