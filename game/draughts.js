// A game of draughts: the pieces on the board, whose turn it is, and the results.
// The rules are in draughts-rules.js, and the pieces thrown beside the board in toss.js.
// `app` holds what main.js shares with every game.
const Draughts = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, shapeTo, erase, noGames, tally } = app;
  const { DARK, LIGHT } = DraughtsRules;
  const data = store.draughts; // { games, lineup, current }
  const rand = (a, b) => a + Math.random() * (b - a), round = v => v.map(x => Math.round(x * 1e4) / 1e4);
  const NAMES = { [DARK]: 'dark', [LIGHT]: 'light' };

  // ids: [dark player, light player]; near: the side nearest you; men: every piece, as { s: side, sq: square or -1 when
  // it's beside the board, up: 1 if it's on top of another, p, o: where it lies and how it's turned, seed }.
  // own: people spot captures for themselves.
  // quiet: moves since a piece was taken or a man moved; seen: positions since then, to spot repeats.
  let g = data.current, over = false, busy = false, active = false;
  let views = [];                 // what's drawn: the same list as g.men, on its way to the same places
  let picked = null;              // { sq, routes: [moves], done: [squares already landed on] }
  let drag = null;                // the piece being dragged with the pointer
  let note = '', run = 0;
  let settling = Promise.resolve(); // done when every thrown piece has come to rest
  const piles = {};               // the same, for the pile on each side of the board

  const idOf = side => g.ids[side === DARK ? 0 : 1], nameOf = side => player(idOf(side)).name;
  const isCpu = side => !!levelOf(player(idOf(side)));
  const board = () => { const b = new Array(32).fill(0); for (const m of g.men) if (m.sq >= 0) b[m.sq] = m.s * (m.up || Math.abs(b[m.sq]) === 2 ? 2 : 1); return b; };
  const boardOf = key => [[...key.slice(0, 32)].map(c => +c - 2), key[32] === 'd' ? DARK : LIGHT];
  const taken = side => 12 - board().filter(v => v * side < 0).length; // a king counts as one
  const canPlay = () => active && g && !over && !busy && !isCpu(g.turn);
  const inPlay = () => !!(g && !over && g.n > 0);
  // Spotting captures yourself: any of your pieces can be picked up, every jump is made one at a time, and nothing says there's one to take until you've missed it.
  const alone = () => inPlay() ? !!g.own : !!store.settings.draughtsOwn, byHand = () => { if (inPlay()) { if (store.settings.draughtsOwn) g.own = 1; else delete g.own; putDown(); save(); } refresh(); }; // byHand: the setting's been changed

  // ---- where things go ----
  const YAW = a => Q.axis(0, 1, 0, a), LEVEL = m => PIECE.h * (m.up ? 3 : 1);
  const FLIP = Q.axis(1, 0, 0, Math.PI), crownUp = () => round(Q.mul(YAW(rand(-0.35, 0.35)), FLIP));
  function turnKings() { // games saved before pieces had crowns
    if (g) for (const m of g.men) if (m.up && Q.rot(m.o, [0, 1, 0])[1] > 0) m.o = crownUp();
  }
  function centre(sq) { // of a square, with the near player's side at the bottom
    const f = g?.near === LIGHT ? 1 : -1;
    return [BOARD.x + f * (DraughtsRules.colOf(sq) - 3.5) * SQUARE, BOARD.z + f * (DraughtsRules.rowOf(sq) - 3.5) * SQUARE];
  }
  const stray = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.088; // nobody puts a piece down dead centre
  const spotOn = sq => { const [x, z] = centre(sq); return [x + stray(), z + stray()]; };
  const pileOf = side => side === g.near ? 1 : -1;      // each player puts the pieces they take on their own right
  const soft = () => LOOKS.table[look.table].sound === 'felt';
  const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-3);

  const fresh = () => Array.from({ length: 24 }, (_, i) => { const s = i < 12 ? DARK : LIGHT, sq = i < 12 ? i : i + 8, [x, z] = spotOn(sq); return { s, sq, up: 0, p: round([x, PIECE.h, z]), o: round(YAW(rand(0, 6.28))), seed: i + 1 }; });
  let laid = null; // until there's a game to play, it's set out ready for one
  function showMen() { // puts everything straight where it belongs
    views = (g ? g.men : laid ??= fresh()).map(m => ({ p: [...m.p], q: m.o, side: NAMES[m.s], seed: m.seed, glow: 0 }));
    Table3D.setPieces(views);
  }
  const click = (side, power, x, on = 'board') => Sound.piece(LOOKS[NAMES[side]][look[NAMES[side]]].sound, on === 'board' ? LOOKS.board[look.board].sound : LOOKS[NAMES[side]][look[NAMES[side]]].sound, power, x);

  // Moves views [i, ...] together from where they are to [p, q] each, rising `lift` on the way.
  function carry(list, to, ms, lift, ease = t => t * t * (3 - 2 * t)) {
    const from = list.map(i => [views[i].p, views[i].q]), drawn = views, job = {}; // a later job for the same piece takes over
    list.forEach(i => { views[i].job = job; });
    return Table3D.animate(ms, t => {
      const e = ease(t), up = Math.sin(Math.PI * e) * lift;
      list.forEach((i, k) => { const v = drawn[i]; if (v?.job !== job) return; v.p = from[k][0].map((x, n) => x + (to[k][0][n] - x) * e + (n === 1 ? up : 0)); v.q = t < 1 ? Q.slerp(from[k][1], to[k][1], e) : to[k][1]; });
    });
  }
  const stackOn = sq => g.men.map((m, i) => i).filter(i => g.men[i].sq === sq).sort((a, b) => (g.men[a].up || 0) - (g.men[b].up || 0));

  // ---- a move ----
  // One step or jump: the piece is picked up, carried over and put down.
  async function hop(list, to, rise, last, ms = 230) {
    const [x, z] = to, base = views[list[0]].p, far = Math.hypot(x - base[0], z - base[2]);
    const ends = list.map((i, k) => last ? [g.men[i].p, g.men[i].o] : [[x + views[i].p[0] - base[0], PIECE.h * (2 * k + 1), z + views[i].p[2] - base[2]], g.men[i].o]);
    await carry(list, ends, ms + far * 95, rise);
    click(g.men[list[0]].s, list.length > 1 ? 0.5 : 0.38, x);
  }
  // `done`: how many of its squares have been reached already. `drop`: the piece was dragged to the next one, and is let go at `drop.at`.
  async function makeMove(m, done = 0, drop = null) {
    busy = true; const here = ++run, side = g.turn, list = stackOn(m.from), human = !isCpu(side);
    // Everything is settled and saved first, so closing the game partway through can't undo a move.
    const before = human && store.settings.undoMove && !g.net ? JSON.stringify({ men: g.men, turn: g.turn, n: g.n, quiet: g.quiet, seen: g.seen }) : null;
    const jumped = m.took.map(stackOn), tall = jumped.map(l => l.length > 1), man = list.length === 1, end = m.path.at(-1);
    picked = null; note = ''; showHints(); refresh();
    if (m.took.length) await piles[pileOf(side)]; // two throws can't share a pile at once
    const prior = board(), after = DraughtsRules.play(prior, m), crown = man && Math.abs(after[end]) === 2;
    if (man || m.took.length) { g.quiet = 0; g.seen = []; } else { g.quiet++; g.seen.push(DraughtsRules.keyOf(prior, side)); }
    // Where the taken pieces will come to rest. The top one of a king goes first.
    const flying = jumped.flatMap((l, i) => [...l].reverse().map((id, k) => ({ id, wait: i * 0.13 + k * 0.1 }))), to = pileOf(side);
    const lying = g.men.map((_, i) => i).filter(i => g.men[i].sq < 0 && Math.sign(g.men[i].p[0]) === to);
    let sim = null;
    if (flying.length) {
      const rest = lying.map(i => ({ p: g.men[i].p, q: g.men[i].o }));
      sim = Toss.toss(flying.map(f => ({ p: views[f.id].p, q: views[f.id].q, wait: f.wait })), rest, to, side === g.near ? 0.7 : -0.7, soft());
      flying.forEach((f, i) => {
        const e = sim ? sim.frames.at(-1)[i] : { p: Toss.gap(rest, to), q: YAW(rand(0, 6)) };
        if (!sim) rest.push(e);
        Object.assign(g.men[f.id], { sq: -1, up: 0, p: round(e.p), o: round(e.q) });
      });
      if (sim) lying.forEach((id, i) => { const e = sim.frames.at(-1)[flying.length + i]; Object.assign(g.men[id], { p: round(e.p), o: round(e.q) }); });
    }
    Online.did(g, idOf(side), ['move', m.from, m.path]); const [x, z] = drop && done === m.path.length - 1 ? drop.at : spotOn(end);
    list.forEach((i, k) => { const v = views[i]; Object.assign(g.men[i], { sq: end, p: round([x + (k ? v.p[0] - views[list[0]].p[0] : 0), LEVEL(g.men[i]), z + (k ? v.p[2] - views[list[0]].p[2] : 0)]), o: k ? crownUp() : round(Q.mul(YAW(rand(-0.5, 0.5)), g.men[i].o)) }); });
    const cap = crown ? crownFor(side, end, x, z) : -1;
    if (alone()) g.own = 1; else delete g.own;
    g.turn = -side; g.n++; if (before) g.undo = before; else if (human) delete g.undo;
    const result = outcome(); if (result) record(result); save();

    for (let k = done; k < m.path.length; k++) await hop(list, k === m.path.length - 1 ? [x, z] : centre(m.path[k]), drop && k === done ? 0 : m.took.length ? (tall[k] ? 0.72 : 0.46) : 0.16, k === m.path.length - 1, drop && k === done ? 110 : 230);
    if (flying.length) settling = Promise.all([settling, piles[to] = sweep(sim, flying.map(f => f.id), lying)]);
    if (cap >= 0) {
      await settling; await wait(120);
      await carry([cap], [[g.men[cap].p, g.men[cap].o]], 820, 1.9); click(side, 0.55, x, 'piece');
      note = `${nameOf(side)} has a king!`;
    }
    if (here !== run) return;
    if (result) { await settling; return finish(result); }
    busy = false; refresh(); computerTurn();
  }
  // A king gets a second piece on top: one of its own colour that's been taken, or a spare if there isn't one.
  function crownFor(side, sq, x, z) {
    const free = g.men.map((m, i) => ({ m, i })).filter(({ m }) => m.s === side && m.sq < 0);
    const clear = free.filter(({ m }) => !g.men.some(o => o !== m && o.sq < 0 && o.p[1] > m.p[1] + 0.05 && Math.hypot(o.p[0] - m.p[0], o.p[2] - m.p[2]) < PIECE.r * 2));
    let i = clear.length ? clear[Math.floor(Math.random() * clear.length)].i : -1;
    if (i < 0) {
      i = g.men.push({ s: side, seed: Math.round(rand(1, 99)), spare: 1 }) - 1; // from off the edge of the table
      views.push({ p: [pileOf(side) * 2, 1.5, side === g.near ? 13 : -16], q: crownUp(), side: NAMES[side], seed: g.men[i].seed, glow: 0 });
    }
    Object.assign(g.men[i], { sq, up: 1, p: round([x + stray() * 0.5, PIECE.h * 3, z + stray() * 0.5]), o: crownUp() });
    return i;
  }
  async function sweep(sim, flying, lying) { // the taken pieces go to the side of the board
    const ids = [...flying, ...lying], drawn = views, men = g.men;
    if (!sim) { await carry(flying, flying.map(i => [men[i].p, men[i].o]), 650, 1.2); click(men[flying[0]].s, 0.4, men[flying[0]].p[0], 'piece'); return; }
    Sound.clatter(sim.hits, LOOKS[NAMES[men[flying[0]].s]][look[NAMES[men[flying[0]].s]]].sound);
    const last = sim.frames.length - 1;
    await Table3D.animate(sim.duration * 1000, t => {
      const f = t * last, a = Math.floor(f), b = Math.min(last, a + 1), u = f - a;
      ids.forEach((id, i) => { const A = sim.frames[a][i], B = sim.frames[b][i], v = drawn[id]; if (!v) return; v.p = A.p.map((x, n) => x + (B.p[n] - x) * u); v.q = Q.slerp(A.q, B.q, u); });
    });
  }

  // ---- how it ends ----
  function outcome() {
    const b = board(), side = g.turn, left = b.filter(v => v * side > 0).length;
    if (!left) return { winner: -side, how: `${nameOf(-side)} took every piece.` };
    if (!DraughtsRules.moves(b, side).length) return { winner: -side, how: `${nameOf(side)} can’t move.` };
    const key = DraughtsRules.keyOf(b, side);
    if (g.seen.filter(k => k === key).length >= 2) return { winner: 0, how: 'The same position has come up three times.' };
    if (g.quiet >= 80) return { winner: 0, how: 'That’s 40 moves each without a piece being taken or an uncrowned piece moving.' };
    return null;
  }
  function record(r) {
    data.games.push({ date: Date.now(), ids: [...g.ids], winner: r.winner, taken: [taken(DARK), taken(LIGHT)], moves: Math.ceil(g.n / 2), ...Hints.kept(g) });
    data.current = null; delete g.undo;
  }
  function finish(r) {
    over = true; busy = false; note = ''; refresh();
    $('overTitle').textContent = r.winner ? `${nameOf(r.winner)} wins` : 'It’s a draw';
    $('overNote').textContent = r.how + Hints.note(data.games.at(-1), player);
    const order = r.winner === LIGHT ? [LIGHT, DARK] : [DARK, LIGHT];
    $('overList').replaceChildren(...order.map(s => { const n = taken(s); return el('li', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }), el('span', { className: 'flag plainFlag', textContent: n === 12 ? 'took all 12' : `took ${n}` })); }));
    Sound.win(); if (r.winner && !isCpu(r.winner) || r.winner && isCpu(DARK) && isCpu(LIGHT)) confetti(220);
    $('overDialog').showModal();
  }

  // ---- the computer's turn ----
  async function computerTurn() {
    const mine = run, game = g, here = () => active && mine === run && g === game && !over && isCpu(g.turn);
    if (!g || over || !isCpu(g.turn)) return;
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(80); return here(); };
    const move = async m => { const list = stackOn(m.from); await carry(list, raised(list), 200, 0); if (await pause(150)) makeMove(m); else if (active && g === game) showMen(); };
    if (g.net) return Online.turn(g, async () => { await settling; return pause(0); }, { move: (from, path) => { const m = DraughtsRules.moves(board(), g.turn).find(m => m.from === from && m.path.join() === path.join()); return !!m && move(m); }, resign: () => resign(g.turn), draw: () => agreed(g.turn) });
    const thinking = DraughtsRules.ponder(board(), g.turn, levelOf(player(idOf(g.turn))), g.seen.map(boardOf));
    if (!await pause(g.undo && g.n ? 1100 : 750)) return;
    const got = await thinking; await settling;
    if (!await pause(0) || !got) return;
    move(got.move);
  }

  // ---- clicking ----
  const raised = list => list.map((i, k) => [[g.men[i].p[0], PIECE.h * (2 * k + 1) + 0.30, g.men[i].p[2]], Q.mul(Q.axis(1, 0, 0, 0.07), g.men[i].o)]);
  function putDown() {
    if (!picked || picked.done.length) return;
    const list = stackOn(picked.sq), v = views[list[0]], far = v ? Math.hypot(v.p[0] - g.men[list[0]].p[0], v.p[2] - g.men[list[0]].p[2]) : 0; picked = null;
    carry(list, list.map(i => [g.men[i].p, g.men[i].o]), 130 + far * 70, far > 0.5 ? 0.35 : 0).then(() => click(g.men[list[0]]?.s || DARK, 0.18, 0));
  }
  const reaches = (m, sq) => alone() ? m.path[picked.done.length] === sq : m.path.indexOf(sq, picked.done.length) >= 0;
  function whyNot(sq) { // what to say when the picked-up piece can't go to `sq`
    const n = picked.done.length, must = picked.routes[0]?.took.length; if (!alone()) return n ? 'You have to keep taking with this piece.' : must ? 'You have to take a piece.' : 'It can’t go there.';
    if (picked.routes.some(m => m.path.indexOf(sq, n) >= 0)) return 'Make one jump at a time.'; if (n) return 'You have to keep taking with this piece.';
    const b = board(), v = b[picked.sq], up = DraughtsRules.rowOf(sq) - DraughtsRules.rowOf(picked.sq), across = DraughtsRules.colOf(sq) - DraughtsRules.colOf(picked.sq);
    const step = !b[sq] && Math.abs(up) === 1 && Math.abs(across) === 1 && (Math.abs(v) === 2 || up === Math.sign(v)); // it could have gone there, but for something to take
    return step ? 'Look again. You can take a piece, so you have to.' : 'It can’t go there.';
  }
  // The picked-up piece goes to `sq`, or on through it if there's only one way. False if it can't.
  async function go(sq, drop) {
    const n = picked.done.length, on = picked.routes.filter(m => reaches(m, sq)); if (!on.length) return false;
    const ends = on.filter(m => m.path.at(-1) === sq).sort((x, y) => y.took.length - x.took.length), m = alone() ? on.find(m => m.path.length === n + 1) : ends[0] || on.length === 1 && on[0];
    if (m) { makeMove(m, !drop ? n : ends[0] ? m.path.length - 1 : m.path.indexOf(sq, n), drop); return true; }
    // The way on from here forks, so go this far and let the player choose.
    const upTo = on[0].path.indexOf(sq, n) + 1, list = stackOn(picked.sq), jumped = on[0];
    picked.routes = on.filter(m => m.path.slice(0, upTo).join() === jumped.path.slice(0, upTo).join()); picked.done = jumped.path.slice(0, upTo);
    busy = true; refresh();
    for (let k = drop ? upTo - 1 : n; k < upTo; k++) await hop(list, centre(jumped.path[k]), drop ? 0 : stackOn(jumped.took[k]).length > 1 ? 0.72 : 0.46, false, drop ? 110 : 230);
    busy = false;
    if (alone()) refresh();
    else if (picked.routes.length === 1) makeMove(picked.routes[0], upTo);
    else { note = 'There’s more to take. Choose which way to go.'; refresh(); }
    return true;
  }
  async function choose(sq) {
    if (!canPlay()) return;
    const b = board(), all = DraughtsRules.moves(b, g.turn), must = all[0].took.length > 0;
    note = '';
    if (picked) {
      if (picked.routes.some(m => reaches(m, sq))) return go(sq);
      if (picked.done.length) { if (!alone() || sq !== standing()) note = whyNot(sq); return refresh(); }
    }
    if (b[sq] * g.turn > 0) {
      if (picked?.sq === sq) { putDown(); return refresh(); }
      const routes = all.filter(m => m.from === sq); putDown();
      if (!routes.length && !alone()) note = must ? 'You have to take a piece, and that one can’t.' : 'That piece can’t move.';
      else { picked = { sq, routes, done: [] }; const list = stackOn(sq); carry(list, raised(list), 130, 0); }
    } else if (picked) { note = whyNot(sq); if (/Look again/.test(note)) putDown(); }
    refresh();
  }
  // ---- dragging ----
  const standing = () => picked ? picked.done.at(-1) ?? picked.sq : -1; // the square the picked-up piece is at
  function grab(e, sq) {
    if (e.button || drag || !canPlay() || !(picked?.done.length ? sq === standing() : board()[sq] * g.turn > 0)) return;
    drag = { sq, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false };
  }
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    const up = picked && !picked.done.length && picked.sq === drag.sq ? 0.3 : 0; // it was picked up with a click first
    if (canPlay() && !picked?.done.length && !up) choose(drag.sq);
    if (!canPlay() || !picked) { drag = null; return; }
    const list = stackOn(picked.sq), level = PIECE.h * (list.length * 2 - 1) + up, from = Table3D.fromScreen(drag.sx, drag.sy, level), hold = {};
    const m = g.men[list[0]].p, home = picked.done.length ? centre(standing()) : [m[0], m[2]]; // not where it's drawn, as it may still be gliding back
    Object.assign(drag, { live: true, list, level, off: [home[0] - from[0], home[1] - from[1]], tip: [0, 0] });
    list.forEach(i => { views[i].job = hold; views[i].glow = 0; });
    document.body.classList.add('dragging'); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  function aimed(d) { // the place under the pointer: the piece rises straight up from there
    const [x, z] = Table3D.fromScreen(d.x, d.y, d.level);
    return Table3D.onCloth([x + d.off[0], z + d.off[1]]);
  }
  function follow(now, before, d) { // each frame, the piece catches up with the pointer, and rises over anything in its way
    if (drag !== d) return;
    const dt = Math.min(0.05, (now - before) / 1000), low = views[d.list[0]], [x, z] = aimed(d), near = 1 - Math.exp(-dt * 32);
    const others = {}; for (const m of g.men) if (m.sq >= 0 && m.sq !== picked.sq && Math.hypot(m.p[0] - low.p[0], m.p[2] - low.p[2]) < PIECE.r * 2 + 0.14) others[m.sq] = (others[m.sq] || 0) + 1;
    const want = PIECE.h + Math.max(0.30, ...Object.values(others).map(n => n * 2 * PIECE.h + 0.08)), y = low.p[1] + (want - low.p[1]) * (1 - Math.exp(-dt * 20));
    const dx = (x - low.p[0]) * near, dz = (z - low.p[2]) * near, lean = v => Math.max(-0.16, Math.min(0.16, v * 0.016));
    d.tip = [d.tip[0] + (lean(dz / dt) - d.tip[0]) * near * 0.5, d.tip[1] + (lean(-dx / dt) - d.tip[1]) * near * 0.5];
    const tilt = Q.mul(Q.axis(1, 0, 0, d.tip[0]), Q.axis(0, 0, 1, d.tip[1])), base = [low.p[0] + dx, y, low.p[2] + dz];
    d.list.forEach((i, k) => { const r = k ? Q.rot(tilt, [g.men[i].p[0] - g.men[d.list[0]].p[0], PIECE.h * 2 * k, g.men[i].p[2] - g.men[d.list[0]].p[2]]) : [0, 0, 0]; views[i].p = base.map((v, n) => v + r[n]); views[i].q = Q.mul(tilt, g.men[i].o); });
    Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  let dropped = false; // swallows the click that comes after a drag
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return;
    const d = drag; if (!d.live) { drag = null; return; }
    if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; }
    const [x, z] = aimed(d); drag = null; document.body.classList.remove('dragging'); dropped = true; setTimeout(() => { dropped = false; }, 0);
    let sq = -1, best = SQUARE * 0.62;
    if (!cancelled) for (let s = 0; s < 32; s++) { const c = centre(s), l = Math.hypot(c[0] - x, c[1] - z); if (l < best) { best = l; sq = s; } }
    const here = standing(), n = picked.done.length, c = sq >= 0 && centre(sq), inside = (v, m) => m + Math.max(-0.11, Math.min(0.11, v - m)); // it lies where it was let go, give or take
    note = '';
    if (sq >= 0 && sq !== here && picked.routes.some(m => reaches(m, sq))) return go(sq, { at: [inside(x, c[0]), inside(z, c[1])] });
    if (n) { // partway through taking: back to where it had got to
      const [cx, cz] = centre(here); if (sq !== here) note = sq >= 0 ? whyNot(sq) : 'You have to keep taking with this piece.';
      carry(d.list, d.list.map((i, k) => [[cx, PIECE.h * (2 * k + 1), cz], g.men[i].o]), 200, 0.2);
    } else {
      if (sq >= 0 && sq !== here) note = whyNot(sq);
      putDown();
    }
    refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));

  const buttons = Array.from({ length: 32 }, (_, sq) => {
    const b = el('button', { type: 'button', onclick: () => { if (!dropped) choose(sq); } }), glow = v => { if (g) stackOn(sq).forEach(i => { if (views[i]) views[i].glow = v; }); Table3D.redraw(); };
    b.addEventListener('pointerdown', e => grab(e, sq));
    b.addEventListener('pointerenter', () => { if (!drag && canPlay() && !picked?.done.length && (alone() ? board()[sq] * g.turn > 0 : movable().has(sq))) glow(0.8); }); b.addEventListener('pointerleave', () => { if (!drag?.live) { glow(0); showHints(); } });
    $('squares').append(b); return b;
  });
  const movable = () => new Set(DraughtsRules.moves(board(), g.turn).map(m => m.from));
  function placeButtons() { // invisible, over each square and whatever stands on it
    const on = canPlay(), b = on && board(), here = on ? standing() : -1, held = here >= 0 ? stackOn(picked.sq).length : 0;
    buttons.forEach((n, sq) => {
      n.hidden = !on || !(b[sq] * g.turn > 0 || picked && (!b[sq] || sq === picked.sq)); if (n.hidden) return;
      const [x, z] = centre(sq), h = SQUARE / 2, tall = sq === here ? held * 2 * PIECE.h + (picked.done.length ? 0 : 0.3) : Math.abs(b[sq]) * 2 * PIECE.h;
      const pts = [[-h, 0, h], [h, 0, h], [h, 0, -h], [h * 0.8, tall, -h * 0.75], [-h * 0.8, tall, -h * 0.75], [-h, 0, -h]].map(([dx, y, dz]) => Table3D.toScreen([x + dx, y, z + dz]));
      shapeTo(n, pts, Math.round((z + 10) * 10));
      n.setAttribute('aria-label', `Square ${sq + 1}, ${b[sq] ? `${nameOf(Math.sign(b[sq]))}’s ${Math.abs(b[sq]) === 2 ? 'king' : 'piece'}` : 'empty'}`); n.setAttribute('aria-pressed', picked?.sq === sq);
    });
  }
  const clue = Hints.of(app, { key: 'draughtsClue', game: () => over ? null : g, who: () => idOf(g.turn), can: canPlay, at: () => board().join('') + g.turn, clear: () => { note = ''; }, refresh,
    find: async () => { const got = await DraughtsRules.ponder(board(), g.turn, 9, g.seen.map(boardOf)), m = got?.move; return m && { from: m.from, path: [...m.path], word: `Try the piece that’s lit up. Take it to the ${m.path.length > 1 ? 'marked squares, one after the other' : 'marked square'}.` }; } });
  function showHints() {
    const on = active && store.settings.moves && canPlay() && !alone(), can = on && !picked ? movable() : new Set();
    views.forEach((v, i) => { v.glow = g && can.has(g.men[i].sq) ? 0.45 : 0; }); const c = active && clue.now(); if (c && (!picked || picked.sq === c.from)) { if (!picked) views.forEach((v, i) => { if (g.men[i].sq === c.from) v.glow = 0.8; }); return Table3D.setHints([...new Set(c.path)].map(centre)); }
    Table3D.setHints(on && picked ? [...new Set(picked.routes.flatMap(m => m.path.slice(picked.done.length)))].map(centre) : []);
  }

  // ---- the slip of paper, messages and buttons ----
  const counter = side => disc(LOOKS[NAMES[side]][look[NAMES[side]]].hex);
  function disc(c) { // a small picture of a piece
    const t = document.createElement('template');
    t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9.3" fill="${c}" stroke="#0007" stroke-width=".7"/><circle cx="10" cy="10" r="6.1" fill="#0000001f" stroke="#fff5" stroke-width=".6"/><circle cx="10" cy="10" r="3.6" fill="none" stroke="#0005" stroke-width=".9"/></svg>`;
    return t.content.firstChild;
  }
  function refresh() {
    if (!active) return;
    if (!g) $('sheet').replaceChildren();
    else $('sheet').replaceChildren(el('table', { className: 'slip' },
      el('thead', {}, el('tr', {}, el('th', { textContent: 'Player', scope: 'col' }), el('th', { textContent: 'Taken', scope: 'col' }))),
      el('tbody', {}, ...[-g.near, g.near].map(s => { const n = taken(s); // laid out as you're sitting: the far player first
        return el('tr', { className: !over && s === g.turn ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }))), el('td', {}, Hand.number(n, idOf(s) + n)));
      }))));
    app.usePaper();
    const mine = canPlay(), two = g && !isCpu(DARK) && !isCpu(LIGHT), person = g && !over && (!isCpu(DARK) || !isCpu(LIGHT));
    $('again').hidden = !!g && !over; $('again').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('draughts', g && over);
    $('undoMove').hidden = !g || over || busy || !g.undo; $('undoMove').textContent = 'Undo last move';
    $('offerDraw').hidden = $('resign').hidden = !person || !g.n; $('offerDraw').disabled = $('resign').disabled = !mine || !!picked?.done.length;
    $('offerDraw').textContent = two ? 'Agree a draw' : 'Offer a draw';
    clue.show(); $('status').textContent = message(); showHints(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.';
    if (over) return 'Game over.';
    const said = note ? note + ' ' : '';
    if (isCpu(g.turn)) return said + (busy ? '' : `${nameOf(g.turn)} is thinking…`);
    if (busy) return note; if (!note && clue.word()) return clue.word();
    if (picked) return said || (alone() && picked.done.length ? `${nameOf(g.turn)}, it’s still your turn.` : 'Choose where to move it.');
    if (said && !/king/.test(said)) return said;
    return said + (!alone() && DraughtsRules.moves(board(), g.turn)[0].took.length ? `${nameOf(g.turn)}, you have to take a piece.` : `${nameOf(g.turn)}, it’s your turn.`);
  }

  $('undoMove').onclick = async () => {
    if (!g || over || busy || !g.undo) return;
    run++; busy = true; picked = null; note = ''; refresh();
    await settling;
    Object.assign(g, JSON.parse(g.undo)); delete g.undo; turnKings(); save();
    views.length = g.men.length; Table3D.setPieces(views); // a spare used as a crown goes away again
    const list = views.map((_, i) => i).filter(i => !same(views[i].p, g.men[i].p) || !same(views[i].q, g.men[i].o));
    await Promise.all(list.map((i, k) => wait(k * 60).then(() => carry([i], [[g.men[i].p, g.men[i].o]], 480, 0.9))));
    click(g.turn, 0.4, 0); busy = false; refresh(); computerTurn();
  };
  function resign(side) { Online.did(g, idOf(side), ['resign']); end({ winner: -side, how: `${nameOf(side)} resigned.` }); }
  function agreed(side) { Online.did(g, idOf(side), ['draw']); end({ winner: 0, how: 'You agreed a draw.' }); }
  $('resign').onclick = async () => {
    if (!canPlay()) return; const side = g.turn;
    if (!await ask('Resign this game?', `${nameOf(-side)} wins.`, 'Resign') || !canPlay() || g.turn !== side) return;
    resign(side);
  };
  $('offerDraw').onclick = async () => {
    if (!canPlay()) return; const side = g.turn;
    if (g.net) { // your friend's asked, at their end
      putDown(); busy = true; note = `Waiting for ${nameOf(-side)}’s answer…`; refresh(); const here = run, yes = await Online.offer(g); if (here !== run) return; busy = false; if (yes) return agreed(side); note = `${nameOf(-side)} hasn’t agreed to a draw.`; return refresh();
    }
    if (isCpu(-side)) { // it agrees when it isn't ahead and the game has had time to develop
      busy = true; refresh(); const t = await DraughtsRules.ponder(board(), side, 4, g.seen.map(boardOf)); busy = false;
      if (g.n < 40 || !t || t.score < -20) { note = `${nameOf(-side)} would rather play on.`; return refresh(); }
      return end({ winner: 0, how: `${nameOf(-side)} agreed to a draw.` });
    }
    if (await ask('Agree a draw?', `Both of you need to agree. Nobody wins this game.`, 'Agree a draw') && canPlay() && g.turn === side) end({ winner: 0, how: 'You agreed a draw.' });
  };
  function end(r) { putDown(); picked = null; run++; record(r); save(); finish(r); }
  const again = () => { if (!g) app.openPlayers(); else if (over) start(store.settings.swap ? [g.ids[1], g.ids[0]] : g.ids); };
  $('again').onclick = again;
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && picked && !document.querySelector('dialog[open]')) { if (drag?.live) return letGo(null, true); putDown(); note = ''; refresh(); } });

  // ---- starting ----
  function nearSide(ids) { // a person playing a computer sits nearest
    const cpu = ids.map(id => !!levelOf(player(id))); return cpu[0] && !cpu[1] ? LIGHT : DARK;
  }
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('draughts', ids)) return; 
    run++; over = false; picked = null; note = ''; busy = true; await settling;
    const old = views, was = g || laid, kept = g ? null : laid; laid = null;
    g = data.current = { ids: [...ids], near: nearSide(ids), turn: DARK, n: 0, quiet: 0, seen: [], men: [], sheet: 1 + Math.floor(Math.random() * 1e6) };
    Online.begun('draughts', g); g.men = fresh(); if (kept) g.men.forEach((m, i) => { if (Math.hypot(m.p[0] - kept[i].p[0], m.p[2] - kept[i].p[2]) < 0.4) Object.assign(m, { p: kept[i].p, o: kept[i].o }); });
    data.lineup = [...ids]; save();
    showMen(); refresh(); app.layout();
    // Set out by hand, from wherever the last game left them.
    if (!calm.matches) {
      views.forEach((v, i) => { const from = old[i], near = g.men[i].s === g.near; if (from && was) { v.p = [...from.p]; v.q = from.q; } else { v.p = [rand(-3, 3), 1.2, near ? 13 : -15]; } });
      await Promise.all(views.map((v, i) => { const k = i < 12 ? i : 23 - i; return kept && same(v.p, g.men[i].p) ? null : wait(k * 45).then(() => carry([i], [[g.men[i].p, g.men[i].o]], 620, 1.1)).then(() => click(g.men[i].s, rand(0.12, 0.24), g.men[i].p[0])); }));
    }
    busy = false; refresh(); computerTurn();
  }
  function show() {
    active = true; run++; busy = false; picked = drag = null; note = ''; turnKings(); showMen(); refresh(); computerTurn();
  }
  function hide() { active = false; run++; picked = drag = null; buttons.forEach(b => { b.hidden = true; }); Table3D.setHints([]); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    erase(data, id, kept);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) show(); else views = []; }
  }

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.winner && x.ids[x.winner === DARK ? 0 : 1] === id;
  function summary(id) { const list = played(id); return tally(list.filter(x => wonBy(x, id)).length, list.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people = everyone().map(p => {
      const list = played(p.id), won = list.filter(x => wonBy(x, p.id)).length, drawn = list.filter(x => !x.winner).length;
      return { p, n: list.length, won, drawn, lost: list.length - won - drawn, took: list.reduce((a, x) => a + x.taken[x.ids.indexOf(p.id)], 0) };
    }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = (x, i) => el('td', { className: 'l name' }, el('span', { className: x.winner && wonBy(x, x.ids[i]) ? 'won' : '', textContent: player(x.ids[i]).name }));
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Won'], ['Drawn'], ['Lost'], ['Won %'], ['Pieces taken']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'dw' + x.p.id), 'pts'), ...[x.drawn, x.lost, Math.round(x.won / x.n * 100), x.took].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }),
      table([['Dark', 1], ['Light', 1], ['Result', 1], ['Moves'], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x, 0), who(x, 1), cell((x.winner ? `${player(x.ids[x.winner === DARK ? 0 : 1]).name} won` : 'Draw') + Hints.tag(x, player), 'l'), cell(String(x.moves)), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${nameOf(DARK)} and ${nameOf(LIGHT)}, move ${Math.floor(g.n / 2) + 1}` : '2 players, people or computers';

  function extras() { // what else the New game window offers
    const box = el('input', { type: 'checkbox', name: 'draughts-own', checked: !!store.settings.draughtsOwn, onchange: () => { store.settings.draughtsOwn = box.checked; save(); refresh(); } });
    return [el('label', { className: 'setting' }, box, el('span', {}, el('b', { textContent: 'Spot captures yourself' }), 'More of a challenge. You’re not told when there’s a piece to take, and you make every jump. When off, you get some help.'))];
  }

  // What comes down when somebody wins: see bits.js.
  const bits = () => ['dark', 'light'].map(p => [Bits.disc({ r: 0.55, d: 0.22, front: LOOKS[p][look[p]].hex, rings: [0.84, 0.62, 0.40] })]);

  return { bits, name: 'Draughts', extras, byHand, get own() { return alone(); }, noun: 'pieces', parts: ['dark', 'light'], rim: 'frame', rules: 'draughtsRules', data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
