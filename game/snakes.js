// A game of Snakes and Ladders: the counters, the die, whose turn it is and the results.
// The rules and the layout of each new board are in snakes-rules.js, and the shapes in snakesboard.js. `app` holds what main.js shares with every game.
const Snakes = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, diceTint, shapeTo, erase, noGames, tally } = app;
  const data = store.snakes, set = store.settings, R = SnakesRules, B = SnakesBoard, { LAST } = R; // data: { games, lineup, current }
  const round = v => v.map(x => Math.round(x * 1e4) / 1e4), smooth = Solid.smooth, FINISH = { exact: 'exact', bounce: 'bounce', any: 'any' }, rule = () => FINISH[set.snakeFinish] || 'exact';

  // ids: who's playing, in order; layout: where the snakes and ladders are; at: each player's square, with 0 for not started; slot: their place in it, when there's more than one there;
  // turn; phase: 'roll' or 'move'; roll: the last number thrown; rest: where the die lies; finish and sixes: the rules it's played by; throws and slides: how many each has had.
  let g = data.current, over = false, busy = false, active = false, run = 0, note = '', said = '';
  let built = null, views = [], die = null, drag = null, hover = -1, moving = null; // built: { key, items, stand }, made from the layout; moving: the counter on its way somewhere, as { t, from }

  const nameOf = t => player(g.ids[t]).name, isCpu = t => !!levelOf(player(g.ids[t])), auto = () => isCpu(g.turn) || set.snakeAuto && g.phase === 'move', canMove = () => active && g && !over && !busy && g.phase === 'move' && !auto(), inPlay = () => !!(g && !over && g.throws.some(n => n));
  const target = () => R.land(g.at[g.turn], g.roll, g.finish), sound = part => LOOKS[part][look[part]].sound;

  // ---- everyone's counter ---- It's the piece nearest to their own colour, unless they've picked another. No two are the same.
  const { mixed: MIXED, ...PIECES } = LOOKS.ladders, NEAR = { red: 'red', blue: 'blue', orange: 'yellow', teal: 'green', purple: 'mahogany', pink: 'white', ivory: 'ivory', black: 'black' }, wish = id => PIECES[set.snakeMen[id]] ? set.snakeMen[id] : NEAR[player(id).colour] || 'red';
  function held(ids) { const out = [], taken = []; for (const first of [true, false]) ids.forEach((id, t) => { if (!!set.snakeMen[id] !== first) return; const k = wish(id); taken.push(out[t] = !taken.includes(k) ? k : Object.keys(PIECES).find(x => !taken.includes(x) && !ids.some(i => wish(i) === x))); }); return out; }
  function swap(ids, t, k) { const now = held(ids), o = now.indexOf(k), to = { ...set.snakeMen, [ids[t]]: k }; if (o >= 0 && o !== t) to[ids[o]] = now[t]; set.snakeMen = to; save(); if (active) { lay(); refresh(); } } // if someone else has that one, they get yours
  function pencils(ids, prefix, then) { // a row to pick from for each player
    const has = held(ids); return ids.map((id, t) => { const row = el('div', { className: 'pencils counters', role: 'radiogroup' }, el('span', { className: 'name', textContent: player(id).name }), ...Object.keys(PIECES).map(k => {
      const i = el('input', { type: 'radio', name: prefix + id, value: k, checked: k === has[t], onchange: () => { swap(ids, t, k); then(); } }), o = has.indexOf(k); i.setAttribute('aria-label', PIECES[k].name);
      return el('label', { title: PIECES[k].name + (o >= 0 && o !== t ? `. ${player(ids[o]).name} has this one, so you’d swap` : '') }, i, disc(PIECES[k].hex)); })); row.setAttribute('aria-label', `${player(id).name}’s counter`); return row; });
  }

  // ---- where things go ----
  const key = () => g ? g.sheet : 0, big = () => g && g.ids.length > 4 ? 0.82 : 1;
  let first_ = null; // until there's a game to play, it's set out ready for one, with a couple of counters beside it
  const layout_ = () => g ? g.layout : first_ ??= R.make(), counters = () => { if (g) return held(g.ids); const l = held((data.lineup || []).filter(id => player(id).name !== '?').slice(0, 6)); for (const k of ['red', 'blue']) if (l.length < 2 && !l.includes(k)) l.push(k); return l; };
  function build() { if (built?.key === key()) return; const layout = layout_(); built = { key: key(), items: layout.map(B.pieceFor), stand: B.standing(B.MAN.r * big()), ends: new Map(layout.map((x, i) => [x.from, i])) }; }
  const spot = t => { const n = g ? g.at[t] : 0; return n ? built.stand(n)[g.slot[t]] : B.waiting(t); }, freeSlot = (t, n) => { const taken = g.at.map((m, i) => i !== t && m === n ? g.slot[i] : -1); let s = 0; while (taken.includes(s)) s++; return s; };
  const tints = () => { const c = diceTint('snakes'); return [c.hex, c.pip, c.clear]; }, dyeDice = () => { if (!active || !die) return; die.tints = tints(); Table3D.setGammon({ dice: [die] }); Table3D.redraw(); }, HOME = () => ({ p: [B.tray.x + 0.5, B.inner.floor + B.DIE / 2, B.tray.z + 0.6], q: B.turnUp(5, 0.3) });
  let high = 0; const drawn = () => [...B.board(layout_(), high), ...views], show_ = () => { Table3D.setPieces(drawn()); Table3D.setGammon({ dice: die ? [die] : [], lit: [], cube: null }); };
  function lay() { // puts everything straight where it belongs
    build(); const men = counters(); views = men.map((k, t) => B.counterAt(spot(t), k, t * 5 + 2, big())); die = { ...(g?.rest || HOME()), size: B.DIE, tints: tints(), glow: 0 }; show_(); watch(g?.rest?.p);
  }
  function carry(v, p, ms, lift = 0.45) { const a = v.p, job = v.job = {}; return Table3D.animate(calm.matches ? 1 : ms, t => { if (v.job !== job) return; const e = smooth(t), y = Math.max(a[1], p[1]) + lift; v.p = [a[0] + (p[0] - a[0]) * e, t < 0.5 ? a[1] + (y - a[1]) * Math.sin(t * Math.PI) : p[1] + (y - p[1]) * Math.sin(t * Math.PI), a[2] + (p[2] - a[2]) * e]; }); }
  const made = t => PIECES[held(g.ids)[t]].sound, click = (t, power, x, on = sound('snakeboard')) => Sound.piece(made(t), on, power, x);

  // ---- a turn ----
  // The die's thrown as in Five Dice, so once in a while it gets away too, over the side of the tray that hasn't got the board next to it. The tray's here in dice, and where it is on the table comes from `at`.
  const S = B.DIE, IN = B.inner, at = f => ({ p: [B.tray.x + f.p[0] * S, IN.floor + f.p[1] * S, B.tray.z + f.p[2] * S], q: f.q }), astray = p => !!p && Math.max(Math.abs(p[0] - B.tray.x) - B.tray.hx, Math.abs(p[2] - B.tray.z) - B.tray.hz) > 0;
  const bowl = { x: 0, z: 0, hx: IN.hx / S, hz: IN.hz / S, r: 0.3, soft: 0.6 }, nearBoard = x => x < B.size.x + B.size.hx + 0.75;
  bowl.out = {
    trays: [bowl], rim: (B.tray.hx - IN.hx) / S, top: (0.16 - IN.floor) / S, table: (TABLE_Y - IN.floor) / S, lost: q => { const { p } = at({ p: q }); return p[1] < 0.9 && nearBoard(p[0]); },
    good: q => { const { p: [x, , z] } = at({ p: q }), room = 0.55; return !nearBoard(x) && z > B.tray.z - 7.5 && z < B.tray.z + 4.2 && [[0, 0], [room, 0], [-room, 0], [0, room], [0, -room]].every(([a, b]) => !Shed.clothAt(x + a, z + b)); },
    start: () => ({ s: 1, p: [Math.random() * 1.2, 3.1 + Math.random(), bowl.hz + 2.6], v: [1 + Math.random() * 6, Math.random() * 5, -3 - Math.random() * 7] }),
  };
  const watch = p => Table3D.include(astray(p) ? [p] : [], placeButtons); // the view moves back for it if it has to
  async function roll(got) { // got: what a friend threw, at their computer
    if (!active || busy || over || !g || g.phase !== 'roll') return; const here = ++run, t = g.turn, n = got || Rules.rollDie(), from = g.at[t]; busy = true; note = said = ''; // it's settled and saved first, so closing the game can't undo a throw
    Online.did(g, g.ids[t], ['roll', n]); g.roll = n; g.throws[t]++; const stays = target() === from; if (stays) pass(); else g.phase = 'move';
    const sim = Physics.throwDice([n], Math.random() < Physics.strayChance ? 1 : 0, bowl), frames = sim ? sim.frames : [{ 0: { p: [0.2, 0.5, 0.1], q: B.turnUp(n, 0.4) } }], end = at(frames.at(-1)[0]); g.rest = { p: round(end.p), q: round(end.q) }; save(); refresh(); watch(); let seen_ = false;
    if (sim && !calm.matches) { const first = at(frames[0][0]), p = die.p, q = die.q; await Table3D.animate(240, u => { const e = smooth(u); die.p = [0, 1, 2].map(i => p[i] + (first.p[i] - p[i]) * e); die.p[1] += Math.sin(u * Math.PI) * 0.5; die.q = Q.slerp(q, first.q, e); }); if (here !== run) return; Sound.roll(sim.hits.map(h => ({ ...h, x: B.tray.x })), 0, 1); await Table3D.animate(sim.duration * 1000, u => { if (here !== run) return; if (!seen_ && sim.strays.length && u * sim.duration >= sim.escapeAt) { seen_ = true; watch(g.rest.p); } const k = u * (frames.length - 1), a = Math.floor(k), b = Math.min(frames.length - 1, a + 1), A = at(frames[a][0]), E = at(frames[b][0]); die.p = A.p.map((v, i) => v + (E.p[i] - v) * (k - a)); die.q = Q.slerp(A.q, E.q, k - a); }); }
    if (here !== run) return; die.p = [...g.rest.p]; die.q = g.rest.q; if (!seen_) watch(die.p); Table3D.redraw();
    if (stays) { said = `${nameOf(t)} rolled ${n === 6 ? 'a 6' : 'a ' + n}, but needs ${from === LAST - 1 ? 'a 1' : `${LAST - from} or less`} to finish.`; refresh(); await wait(1500); if (here !== run) return; }
    busy = false; refresh(); computerTurn();
  }
  function pass(again) { if (!again) g.turn = (g.turn + 1) % g.ids.length; g.phase = 'roll'; } // after a move, or if there isn't one
  async function move(put) { // to where the die says, one square at a time unless it's been carried there, and then up a ladder or down a snake
    if (busy || over || g.phase !== 'move') return; const here = ++run, t = g.turn, n = g.roll, from = g.at[t], steps = R.path(from, n, g.finish), to = target(), end = built.ends.get(to), x = end === undefined ? null : built.items[end]; busy = true; note = said = ''; drag = null; moving = { t, from };
    Online.did(g, g.ids[t], ['move']); const v = views[t]; v.glow = 0; v.over = false; g.at[t] = to; g.slot[t] = freeSlot(t, to); const first = spot(t); if (x) { g.at[t] = x.x.to; g.slot[t] = freeSlot(t, x.x.to); g[x.x.kind === 'snake' ? 'slides' : 'climbs'][t]++; } const won = g.at[t] === LAST, more = g.sixes && n === 6 && !won; pass(more); if (won) record(t); save(); refresh();
    if (put) { await carry(v, first, 130, 0.05); if (here !== run) return; click(t, 0.40, first[0]); }
    else for (let i = 0; i < steps.length; i++) { const last = i === steps.length - 1, [a, b] = B.square(steps[i]); await carry(v, last ? first : [a, 0, b], calm.matches ? 60 : 210, 0.34); if (here !== run) return; click(t, last ? 0.42 : 0.24, v.p[0]); }
    if (x) { // the climb or the slide
      await wait(260); if (here !== run) return; const ladder = x.x.kind === 'ladder', L = x.length, start = x.at(0), final = spot(t); await carry(v, [start[0], 0, start[1]], 200, 0.12); if (here !== run) return;
      if (ladder) { const rungs = Math.max(2, Math.round(L / 0.72)); for (let i = 1; i <= rungs; i++) { const [a, b] = x.at(L * i / rungs); await carry(v, [a, 0, b], calm.matches ? 40 : 150, 0.16); if (here !== run) return; click(t, 0.20, a, sound('ladders')); } }
      else await Table3D.animate(calm.matches ? 200 : 420 + L * 190, u => { if (here !== run) return; const s = L * 0.97 * (u * u * (2.2 - 1.2 * u)), [a, b] = x.at(s); v.p = [a, 0, b]; });
      if (here !== run) return; await carry(v, final, 180, 0.10); if (here !== run) return; click(t, 0.36, final[0]); said = `${nameOf(t)} ${ladder ? `climbed a ladder from ${to} to ${x.x.to}.` : `slid down a snake from ${to} to ${x.x.to}.`}`;
    }
    moving = null; if (won) return finish(); if (more) said = [said, `A six gets another throw.`].filter(Boolean).join(' '); busy = false; refresh(); computerTurn();
  }
  async function computerTurn() { // it only has the die to throw and the counter to move, and it does that second part for people who've asked
    const mine = run, game = g, here = () => active && mine === run && g === game && g && !over && auto(); if (!g || !here()) return;
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(70); return here(); };
    if (g.net && isCpu(g.turn)) return Online.turn(g, () => pause(0), { roll: n => g.phase === 'roll' && Number.isInteger(n) && n > 0 && n < 7 && roll(n), move: () => g.phase === 'move' && move() });
    if (await pause(g.phase === 'roll' ? said ? 1300 : 650 : 420)) g.phase === 'roll' ? roll() : move();
  }

  // ---- how it ends ----
  function record(w) { data.games.push({ date: Date.now(), ids: [...g.ids], winner: w, at: [...g.at], throws: [...g.throws], climbs: [...g.climbs], slides: [...g.slides] }); data.current = null; over = true; }
  const plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
  async function finish() {
    const here = run, r = data.games.at(-1), w = r.winner; refresh(); await wait(450); if (here !== run) return; busy = false;
    $('overTitle').textContent = `${nameOf(w)} wins`; $('overNote').textContent = `${nameOf(w)} got to 100 in ${plural(r.throws[w], 'throw')}, with ${plural(r.climbs[w], 'ladder')} and ${plural(r.slides[w], 'snake')} on the way.`;
    $('overList').replaceChildren(...g.ids.map((_, t) => t).sort((a, b) => r.at[b] - r.at[a]).map(t => el('li', {}, counterOf(t), el('span', { className: 'name', textContent: nameOf(t) }), el('span', { className: 'flag plainFlag', textContent: r.at[t] ? `Square ${r.at[t]}` : 'Not started' }))));
    Sound.win(); if (!isCpu(w) || g.ids.every((_, t) => isCpu(t))) confetti(220); $('overDialog').showModal(); refresh();
  }

  // ---- moving your own counter ---- Click the square it should go to, or drag it there.
  function choose(n) {
    if (!canMove() || n < 1) return; const from = g.at[g.turn], to = target(), count = g.roll; if (n === to) return move(); if (n === from) { note = 'Now click the square it should move to.'; return refresh(); }
    note = n < from && g.finish !== 'bounce' ? 'You go towards the higher numbers.' : `That isn’t ${plural(count, 'square')} on from ${from ? from : 'the start'}. Count again.`; refresh();
  }
  let dropped = false; // swallows the click that comes after a drag
  function grab(e, n) { if (!e.button && !drag && canMove() && n === g.at[g.turn]) drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, live: false }; }
  const aimed = d => { const [x, z] = Table3D.fromScreen(d.x, d.y, 0.5); return Table3D.onCloth([x + d.off[0], z + d.off[1]]); };
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; if (!canMove()) { drag = null; return; }
    const v = views[g.turn], at = Table3D.fromScreen(drag.sx, drag.sy, v.p[1] + 0.3); Object.assign(drag, { live: true, v, off: [v.p[0] - at[0], v.p[2] - at[1]] }); v.job = null; v.over = true; note = ''; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  function follow(now, before, d) { if (drag !== d) return; const dt = Math.min(0.05, (now - before) / 1000), k = 1 - Math.exp(-dt * 28), [x, z] = aimed(d), v = d.v; v.p = [v.p[0] + (x - v.p[0]) * k, v.p[1] + (0.45 - v.p[1]) * k, v.p[2] + (z - v.p[2]) * k]; Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d)); }
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.live) return; document.body.classList.remove('dragging'); dropped = true; setTimeout(() => { dropped = false; }, 0); if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; }
    const n = cancelled || !canMove() ? -1 : B.under(...aimed(d)); if (n === target()) return move(true); if (n > 0 && n !== g.at[g.turn]) choose(n); const v = views[g.turn]; carry(v, spot(g.turn), 220, 0.1).then(() => { v.over = false; Table3D.redraw(); }); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));

  // Invisible buttons: the start, beside the board, and then the 100 squares.
  const buttons = Array.from({ length: LAST + 1 }, (_, n) => { const b = el('button', { type: 'button', hidden: true, onclick: () => { if (!dropped) n ? choose(n) : g && canMove() && (note = 'Now click the square it should move to.', refresh()); } }); b.dataset.for = 'snakes'; b.addEventListener('pointerdown', e => grab(e, n)); b.addEventListener('pointerenter', () => { hover = n; light(); }); b.addEventListener('pointerleave', () => { if (hover === n) hover = -1; light(); }); $('squares').append(b); return b; });
  // And your counter itself, all of it, as its head covers part of the square behind. A click on it only counts as that square if that's where it should go.
  const mine = el('button', { type: 'button', hidden: true, tabIndex: -1, onclick: e => { if (!dropped) (document.elementsFromPoint(e.clientX, e.clientY).includes(buttons[target()]) ? move() : g && canMove() && (note = 'Now click the square it should move to.', refresh())); } }); mine.dataset.for = 'snakes'; mine.setAttribute('aria-hidden', 'true');
  mine.addEventListener('pointerdown', e => grab(e, g.at[g.turn])); mine.addEventListener('pointerenter', () => { hover = g.at[g.turn]; light(); }); mine.addEventListener('pointerleave', () => { if (g && hover === g.at[g.turn]) hover = -1; light(); }); $('squares').append(mine);
  function outline() { // round its foot and round its head, as they look from here
    const [x, y, z] = spot(g.turn), k = big(), ring = (h, r) => Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).map(a => Table3D.toScreen([x + Math.cos(a) * r * k, y + h * k, z + Math.sin(a) * r * k])), top = Table3D.toScreen([x, y + B.MAN.tall * k, z]);
    const pts = [...ring(0.03, B.MAN.r + 0.03), ...ring(0.52, 0.16), top].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const out = []; for (const p of l) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); };
    return [...half(pts), ...half(pts.reverse())];
  }
  const overDice = app.throwable(1, () => die ? [die] : [], $('snakeRoll'));
  function placeButtons() {
    overDice();
    const on = canMove(); mine.hidden = !on; if (on) { const pts = outline(); shapeTo(mine, pts, 101); }
    buttons.forEach((b, n) => {
      b.hidden = !on || !n && g.at[g.turn] > 0; if (b.hidden) return; const p = n ? B.square(n) : B.waiting(g.turn), [x, z] = n ? p : [p[0], p[2]], r = n ? 0.5 : 0.36, pts = [[x - r, z + r], [x + r, z + r], [x + r, z - r], [x - r, z - r]].map(([a, c]) => Table3D.toScreen([a, n ? 0 : TABLE_Y, c]));
      shapeTo(b, pts, 100);
      b.setAttribute('aria-label', n ? `Square ${n}${n === g.at[g.turn] ? ', where you are' : ''}` : 'Your counter, at the start');
    });
  }
  function light() { if (!g || busy) return; views.forEach((v, t) => { v.glow = canMove() && t === g.turn && !drag?.live ? hover === g.at[t] ? 1 : 0.55 : 0; }); Table3D.redraw(); } // yours, so you can tell which it is

  // ---- the slip of paper, messages and buttons ----
  function disc(c) { const t = document.createElement('template'); t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.2a4 4 0 0 1 2.5 7.1c.3 3.200 1.300 5.300 3.200 7.100v2.800H4.300v-2.800c1.900-1.800 2.900-3.900 3.200-7.100A4 4 0 0 1 10 1.200z" fill="${c}" stroke="#0008" stroke-width=".8" stroke-linejoin="round"/><path d="M7.700 5.200a2.400 2.400 0 0 1 1.900-2.300" fill="none" stroke="#fff9" stroke-width=".9" stroke-linecap="round"/></svg>`; return t.content.firstChild; }
  const counterOf = t => disc(PIECES[held(g.ids)[t]].hex), counter = () => disc('#8a5a34');
  function refresh() {
    if (!active) return; if (!g) $('sheet').replaceChildren();
    else $('sheet').replaceChildren(el('table', { className: 'slip dominoSlip' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Snakes and Ladders', el('small', { textContent: 'First to 100' })), el('th', { textContent: 'Square', scope: 'col' }))), el('tbody', {}, ...g.ids.map((_, t) => { const now = moving?.t === t ? moving.from : g.at[t]; return el('tr', { className: (moving ? t === moving.t : !over && t === g.turn) ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counterOf(t), el('span', { className: 'name', textContent: nameOf(t) }))), el('td', {}, Hand.number(now, `sn${t}${now}`))); }))));
    app.usePaper(); const done = !!g && over && !busy; $('snakeAgain').hidden = !!g && !done; $('snakeAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('snakes', done); $('snakeRoll').hidden = !g || over || g.phase !== 'roll' || isCpu(g.turn) || busy; $('snakeEnd').hidden = !g || over; $('snakeEnd').disabled = busy;
    $('status').textContent = message(); light(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.'; if (over) return busy ? '' : 'Game over.'; if (busy) return said; const add = x => [said, x].filter(Boolean).join(' '), t = g.turn; if (isCpu(t)) return said || `${nameOf(t)} is up next.`;
    if (g.phase === 'roll') return add(`${nameOf(t)}, roll the die.`); const away = astray(g.rest?.p) ? 'It got away! It still counts. ' : ''; if (auto()) return `${away}${nameOf(t)} rolled ${g.roll === 6 ? 'a 6' : 'a ' + g.roll}.`; if (note) return note; if (drag?.live) return 'Let go over the square it should be on.'; return `${away}${nameOf(t)}, you rolled ${g.roll}. ${g.at[t] ? 'Move your counter.' : 'Move your counter onto the board.'}`;
  }
  $('snakeRoll').onclick = () => { if (g && !isCpu(g.turn)) roll(); };
  const laid = l => Array.isArray(l) && l.length < 20 && l.every(x => x && (x.kind === 'snake' ? x.from > x.to && Math.abs(x.bend) < 1 && Math.abs(x.start) < 1 : x.kind === 'ladder' && x.from < x.to) && [x.from, x.to].every(n => Number.isInteger(n) && n > 0 && n <= LAST)); // a board that could be real
  $('snakeEnd').onclick = async () => { if (!g || over || busy || !await ask('End this game?', 'It won’t count in the results.', 'End game') || !g || over) return; run++; g = data.current = null; busy = false; save(); lay(); refresh(); app.layout(); app.openPlayers(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start([...g.ids.slice(1), g.ids[0]]); }; $('snakeAgain').onclick = again; // someone else goes first
  addEventListener('keydown', e => { if (!active || document.querySelector('dialog[open]')) return; if (e.key === 'Escape' && drag?.live) letGo(null, true); if (e.key === ' ' && !e.repeat && !e.target.closest?.('button, input') && !$('snakeRoll').hidden) { e.preventDefault(); $('snakeRoll').click(); } });

  // ---- starting ----
  async function start(ids) { // the old board's cleared, and a new one's put on the table
    if (Online.far(ids) && !await Online.agree('snakes', ids)) return; 
    const here = ++run; ids = [...ids].slice(0, 6); over = false; moving = null; busy = true; note = said = ''; const n = ids.length, none = () => ids.map(() => 0), kept = g ? null : first_; first_ = null; g = data.current = { ids, layout: kept || R.make(), at: none(), slot: none(), turn: 0, phase: 'roll', roll: 0, rest: null, finish: rule(), sixes: set.snakeSix ? 1 : 0, throws: none(), climbs: none(), slides: none(), sheet: 1 + Math.floor(Math.random() * 1e6) }; Online.begun('snakes', g, { layout: laid, finish: v => ['exact', 'bounce', 'any'].includes(v), sixes: v => v === 0 || v === 1 }); data.lineup = [...ids]; save(); lay(); refresh(); app.layout();
    if (!calm.matches && g.layout !== kept) {
      high = 1; show_(); await Table3D.animate(520, t => { if (here !== run) return; high = 1 - smooth(t); show_(); }); if (here !== run) return; Sound.piece(sound('snakeframe'), LOOKS.table[look.table].sound, 0.55, 0);
    }
    busy = false; refresh(); computerTurn();
  }
  function show() { active = true; run++; high = 0; busy = false; drag = null; note = said = ''; hover = -1; built = moving = null; lay(); refresh(); computerTurn(); }
  function hide() { active = false; run++; high = 0; drag = null; hover = -1; built = null; overDice(false); for (const b of [mine, ...buttons]) b.hidden = true; Table3D.setGammon({ dice: [], lit: [], cube: null }); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    const { [id]: gone, ...rest } = set.snakeMen; set.snakeMen = rest; erase(data, id, kept);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } }
  }

  // ---- what to choose before a game ----
  function choices(made_, then, ids) {
    const parts = [['serpents', 'Snakes'], ['ladders', 'Ladders']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made_(part, name))), pick = el('select', { name: 'snake-finish', onchange: () => { set.snakeFinish = pick.value; save(); } }, ...[['exact', 'Exact number only'], ['bounce', 'Go back the extra'], ['any', 'Any number will do']].map(([value, textContent]) => el('option', { value, textContent }))); pick.value = rule();
    const box = (k, title, text) => { const i = el('input', { type: 'checkbox', name: 'snake-' + k, checked: !!set[k], onchange: () => { set[k] = i.checked; save(); } }); return el('label', { className: 'setting' }, i, el('span', {}, el('b', { textContent: title }), text)); };
    return [...(ids.length ? [el('legend', { textContent: 'Counters' }), ...pencils(ids, 'pencil-', then)] : [el('legend', { textContent: 'Board and rules' })]), ...parts, el('label', { className: 'setting choice' }, el('span', {}, el('b', { textContent: 'Finishing' }), 'What happens if you roll more than you need to reach 100.'), pick), box('snakeSix', 'Another throw for a six', 'Anyone who rolls a six gets to go again.')];
  }
  const about = n => `Click a name to choose who’s playing, from two to six. ${n > 1 ? 'Turns go in the order shown.' : ''} It’s all luck, so every computer player is as good as any other.`;

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.ids[x.winner] === id, sum = (l, id, k) => l.reduce((a, x) => a + x[k][x.ids.indexOf(id)], 0);
  function summary(id) { const l = played(id); return tally(l.filter(x => wonBy(x, id)).length, l.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people = everyone().map(p => { const l = played(p.id), won = l.filter(x => wonBy(x, p.id)); return { p, n: l.length, won: won.length, quick: won.length ? Math.min(...won.map(x => x.throws[x.winner])) : '–', up: sum(l, p.id, 'climbs'), down: sum(l, p.id, 'slides') }; }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = x => el('td', { className: 'l name several' }, ...x.ids.flatMap((id, t) => [t ? ', ' : '', el('span', { className: t === x.winner ? 'won' : '', textContent: `${player(id).name} ${x.at[t]}` })]));
    return [el('h3', { textContent: 'Player records' }), table([['Player', 1], ['Won'], ['Lost'], ['Fewest throws'], ['Ladders'], ['Snakes']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'sw' + x.p.id), 'pts'), ...[x.n - x.won, x.quick, x.up, x.down].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }), table([['Players and squares', 1], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x), cell(day(x.date)))))];
  }
  const state = () => inPlay() ? `Carry on: ${g.ids.map(id => player(id).name).join(' and ')}, ${Math.max(...g.at) ? `${nameOf(g.at.indexOf(Math.max(...g.at)))} ahead on ${Math.max(...g.at)}` : 'just started'}`.replace(/ and (?=.* and )/g, ', ') : '2 to 6 players, a new board every game';

  // What comes down when somebody wins: see bits.js.
  const bits = () => {
    const c = diceTint('snakes'), wood = LOOKS.ladders[look.ladders].hex, bar = (w, h, at) => Bits.block({ w, h, d: 0.08, colour: wood, at }), ladder = [bar(0.09, 1.5, [-0.24, 0, 0]), bar(0.09, 1.5, [0.24, 0, 0]), ...[-0.54, -0.18, 0.18, 0.54].map(y => bar(0.44, 0.07, [0, y, 0]))];
    return [...(g ? held(g.ids) : ['red', 'blue', 'yellow']).map(k => [Bits.turned([[0, 0], [0.30, 0], [0.30, 0.08], [0.22, 0.16], [0.13, 0.42], [0.11, 0.60], [0.17, 0.68], [0.19, 0.78], [0.14, 0.91], [0, 0.96]], PIECES[k].hex)]), Bits.die(c.hex, c.pip, 0.66), ladder];
  };

  return { bits, name: 'Snakes and Ladders', proper: true, luck: true, seats: 6, noun: 'counters', parts: [], rim: 'snakeframe', rules: 'snakeRules', get corner() { return [B.size.hx, 0.3, B.size.z - B.size.hz]; }, choices, about, data, start, again, show, hide, refresh, dyeDice, placeButtons, forget, summary, results, inPlay, state, counter, disc, pencils: then => pencils(g ? g.ids : data.lineup, 'stylePencil-', then),
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
