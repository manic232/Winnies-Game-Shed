// A game of Reversi: the discs on the board and in the piles beside it, whose turn it is, and the results.
// The rules are in reversi-rules.js. `app` holds what main.js shares with every game.
const Reversi = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm } = app;
  const { DARK, LIGHT } = ReversiRules, data = store.reversi, set = store.settings; // data: { games, lineup, current }
  const rand = (a, b) => a + Math.random() * (b - a), round = v => v.map(x => Math.round(x * 1e4) / 1e4);
  const PART = { [DARK]: 'darkside', [LIGHT]: 'lightside' }, PILES = 30, HIGH = 5; // discs in each player's piles at the start, and in each pile

  // ids: [dark player, light player]; near: the side nearest you; n: discs put down so far; discs: all 64, as { sq: square, or -1
  // when it's still beside the board, up: the side showing, from: whose pile it's in (1 the near player's, -1 the far one's),
  // slot: its place there, p, o: where it lies and how it's turned, seed }.
  let g = data.current, over = false, busy = false, active = false;
  let views = [];                 // what's drawn: the same list as g.discs, on its way to the same places
  let drag = null;                // the disc being dragged from the pile
  let hover = -1, note = '', run = 0;

  const idOf = side => g.ids[side === DARK ? 0 : 1], nameOf = side => player(idOf(side)).name;
  const isCpu = side => !!levelOf(player(idOf(side)));
  const board = () => { const b = new Array(64).fill(0); for (const d of g.discs) if (d.sq >= 0) b[d.sq] = d.up; return b; };
  const canPlay = () => active && g && !over && !busy && !isCpu(g.turn);
  const inPlay = () => !!(g && !over && g.n > 0);
  const legal = () => ReversiRules.moves(board(), g.turn);

  // ---- where things go ----
  const YAW = a => Q.axis(0, 1, 0, a), facing = (up, a) => round(up === DARK ? YAW(a) : Q.mul(YAW(a), Q.axis(1, 0, 0, Math.PI)));
  function centre(sq) { // of a square, with the near player's side at the bottom
    const f = g?.near === LIGHT ? 1 : -1; return [BOARD.x + f * (ReversiRules.colOf(sq) - 3.5) * SQUARE, BOARD.z + f * (ReversiRules.rowOf(sq) - 3.5) * SQUARE];
  }
  const stray = k => (Math.random() + Math.random() + Math.random() - 1.5) * k; // nobody puts a disc down dead centre
  const spotOn = sq => { const [x, z] = centre(sq); return round([x + stray(0.08), DISC.h, z + stray(0.08)]); };
  const pileOf = side => side === g.near ? 1 : -1;      // each player's spare discs are on their own right
  function pileSpot(from, slot) { // six piles of five, the last of them nearest the player
    const k = Math.floor(slot / HIGH), col = k % 2, row = k >> 1, lean = (k * 37 % 11 - 5) / 11;
    return round([from * (BOARD.hx + RIM + 0.66 + col * 1.02 + lean * 0.10), TABLE_Y + DISC.h * (2 * (slot % HIGH) + 1), BOARD.z + from * (0.55 + row * 1.06 - lean * 0.12)].map((v, i) => i === 1 ? v : v + stray(0.045)));
  }
  const nextFrom = side => { // the disc this side picks up next: from their own piles, or the other player's once those are used up
    const top = from => g.discs.reduce((best, d, i) => d.sq < 0 && d.from === from && (best < 0 || d.slot > g.discs[best].slot) ? i : best, -1), own = top(pileOf(side)); return own >= 0 ? own : top(-pileOf(side));
  };
  const made = up => LOOKS[PART[up]][look[PART[up]]], click = (up, power, x) => Sound.piece(made(up).sound, LOOKS.mat[look.mat].sound, power, x);

  const fresh = near => { // the spares in their piles, and then the four in the middle
    const first = ReversiRules.start(), home = [...first.keys()].filter(sq => first[sq]);
    return Array.from({ length: 64 }, (_, i) => {
      if (i >= PILES * 2) { const sq = home[i - PILES * 2]; return { sq, up: first[sq], from: first[sq] === near ? 1 : -1, slot: -1, p: spotOn(sq), o: facing(first[sq], rand(0, 6.28)), seed: i + 1 }; }
      const from = i % 2 ? -1 : 1, slot = i >> 1, up = from * near; return { sq: -1, up, from, slot, p: pileSpot(from, slot), o: facing(up, rand(0, 6.28)), seed: i + 1 };
    });
  };
  let laid = null; // until there's a game to play, it's set out ready for one
  function heap() { (g ? g.discs : laid)?.forEach((d, i) => { if (views[i]) views[i].over = d.sq < 0 && d.slot % HIGH > 0; }); }
  function showDiscs() { // puts everything straight where it belongs
    views = (g ? g.discs : laid ??= fresh(DARK)).map(d => ({ p: [...d.p], q: d.o, seed: d.seed, glow: 0 })); heap(); Table3D.setPieces(views);
  }
  // Moves disc `i` to where it belongs, rising `lift` on the way. A later job for the same disc takes over.
  function carry(i, ms, lift) {
    const v = views[i], d = g.discs[i], p = v.p, q = v.q, to = d.p, o = d.o, job = v.job = {};
    return Table3D.animate(ms, t => {
      if (v.job !== job) return; const e = t * t * (3 - 2 * t), up = Math.sin(Math.PI * e) * lift;
      v.p = p.map((x, n) => x + (to[n] - x) * e + (n === 1 ? up : 0)); v.q = t < 1 ? Q.slerp(q, o, Math.min(1, e * 1.15)) : o;
    });
  }
  // Turns disc `i` over, tipping away from the disc that trapped it.
  function turnOver(i, [x, z], ms) {
    const v = views[i], d = g.discs[i], p = v.p, q = v.q, to = d.p, o = d.o, job = v.job = {}, dx = p[0] - x, dz = p[2] - z, l = Math.hypot(dx, dz) || 1, lift = rand(0.62, 0.78);
    return Table3D.animate(ms, t => {
      if (v.job !== job) return; const e = t * t * (3 - 2 * t), h = 4 * t * (1 - t) * lift;
      v.p = p.map((a, n) => a + (to[n] - a) * e + (n === 1 ? h : 0)); v.q = t < 1 ? Q.mul(Q.axis(dz / l, 0, -dx / l, Math.PI * e), q) : o;
    });
  }

  // ---- a move ----
  async function makeMove(m, drop = null) { // `drop`: the disc was dragged there, and is let go at that place
    busy = true; const here = ++run, side = g.turn, human = !isCpu(side), i = nextFrom(side), b = board(); hover = -1;
    // Everything is settled and saved first, so closing the game partway through can't undo a move.
    Online.did(g, idOf(side), ['move', m.sq]); const before = human && set.undoDisc && !g.net ? JSON.stringify({ discs: g.discs, turn: g.turn, n: g.n }) : null, at = centre(m.sq);
    const turning = m.turns.map(sq => g.discs.findIndex(d => d.sq === sq));
    Object.assign(g.discs[i], { sq: m.sq, up: side, p: drop ? round([drop[0], DISC.h, drop[1]]) : spotOn(m.sq), o: facing(side, rand(0, 6.28)) });
    for (const k of turning) {
      const d = g.discs[k], dx = d.p[0] - at[0], dz = d.p[2] - at[1], l = Math.hypot(dx, dz) || 1, home = centre(d.sq);
      d.up = side; d.o = round(Q.mul(YAW(stray(0.5)), Q.mul(Q.axis(dz / l, 0, -dx / l, Math.PI), d.o))); d.p = round([home[0] + (d.p[0] - home[0]) * 0.5 + stray(0.07), DISC.h, home[1] + (d.p[2] - home[1]) * 0.5 + stray(0.07)]);
    }
    const after = ReversiRules.play(b, m, side), reply = ReversiRules.moves(after, -side).length, again = !reply && ReversiRules.moves(after, side).length;
    if (reply) g.turn = -side; g.n++; if (before) g.undo = before; else if (human) delete g.undo;
    const result = !reply && !again && ending(after); if (result) record(result); save();
    note = ''; heap(); showHints(); refresh(side, b);

    views[i].over = false; await carry(i, drop ? 110 : 430, drop ? 0 : 1.15); click(side, 0.42, at[0]);
    await wait(90);
    const [c, r] = [ReversiRules.colOf(m.sq), ReversiRules.rowOf(m.sq)]; // in each direction, one after another
    await Promise.all(turning.map((k, n) => { const s = m.turns[n], far = Math.max(Math.abs(ReversiRules.colOf(s) - c), Math.abs(ReversiRules.rowOf(s) - r)); return wait((far - 1) * 115 + rand(0, 35)).then(() => turnOver(k, at, 400)).then(() => click(side, rand(0.20, 0.30), g.discs[k]?.p[0] || 0)); }));
    if (here !== run) return;
    if (result) return finish(result);
    busy = false; if (again) note = `${nameOf(-side)} can’t go anywhere, so ${nameOf(side)} has another turn.`;
    refresh(); computerTurn();
  }

  // ---- how it ends ----
  function ending(b) {
    const [d, l] = ReversiRules.count(b), full = d + l === 64, why = !d || !l ? 'Every disc on the board is the same colour.' : full ? 'The board is full.' : 'Neither player can go.';
    return { winner: Math.sign(d - l), count: [d, l], how: `${why} ${d === l ? `It’s ${d} each.` : `${nameOf(d > l ? DARK : LIGHT)} has ${Math.max(d, l)} discs and ${nameOf(d > l ? LIGHT : DARK)} has ${Math.min(d, l)}.`}` };
  }
  function record(r) {
    data.games.push({ date: Date.now(), ids: [...g.ids], winner: r.winner, count: r.count, moves: g.n, ...(r.resigned ? { resigned: 1 } : {}) });
    data.current = null; delete g.undo;
  }
  function finish(r) {
    over = true; busy = false; note = ''; refresh();
    $('overTitle').textContent = r.winner ? `${nameOf(r.winner)} wins` : 'It’s a draw'; $('overNote').textContent = r.how;
    $('overList').replaceChildren(...(r.winner === LIGHT ? [LIGHT, DARK] : [DARK, LIGHT]).map(s => el('li', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }), el('span', { className: 'flag plainFlag', textContent: `${r.count[s === DARK ? 0 : 1]} discs` }))));
    Sound.win(); if (r.winner && (!isCpu(r.winner) || isCpu(DARK) && isCpu(LIGHT))) confetti(220);
    $('overDialog').showModal();
  }

  // ---- the computer's turn ----
  async function computerTurn() {
    const mine = run, game = g, here = () => active && mine === run && g === game && !over && isCpu(g.turn);
    if (!g || over || !isCpu(g.turn)) return;
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(80); return here(); };
    if (g.net) return Online.turn(g, () => pause(note ? 900 : 0), { move: sq => { const m = legal().find(m => m.sq === sq); return !!m && makeMove(m); }, resign: () => resign(g.turn) });
    const thinking = ReversiRules.ponder(board(), g.turn, levelOf(player(idOf(g.turn))));
    if (!await pause(note ? 2000 : 850)) return;
    const got = await thinking; if (await pause(0) && got) makeMove(got.move);
  }

  // ---- clicking and dragging ----
  function choose(sq) {
    if (!canPlay()) return;
    const m = legal().find(x => x.sq === sq); if (m) return makeMove(m);
    note = 'You have to trap at least one disc, in a straight line.'; refresh();
  }
  function grab(e) { if (!e.button && !drag && canPlay()) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false }; }
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    if (!canPlay()) { drag = null; return; }
    const i = nextFrom(g.turn), p = g.discs[i].p, from = Table3D.fromScreen(drag.sx, drag.sy, p[1]); note = '';
    Object.assign(drag, { live: true, i, off: [p[0] - from[0], p[2] - from[1]], level: p[1], tip: [0, 0], base: views[i].q, to: facing(g.turn, rand(0, 6.28)), t: 0 });
    views[i].job = {}; views[i].glow = 0; views[i].over = false; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  function aimed(d) { // the place under the pointer: the disc rises straight up from there
    const [x, z] = Table3D.fromScreen(d.x, d.y, DISC.h), on = Math.abs(x - BOARD.x) < BOARD.hx + RIM && Math.abs(z - BOARD.z) < BOARD.hz + RIM, [a, b] = on ? [x, z] : Table3D.fromScreen(d.x, d.y, d.level), keep = (v, m) => Math.max(-m, Math.min(m, v));
    return [BOARD.x + keep(a + (on ? 0 : d.off[0]) - BOARD.x, BOARD.hx + YARD), BOARD.z + keep(b + (on ? 0 : d.off[1]) - BOARD.z, BOARD.hz + 1.2)];
  }
  const under = d => { // the square it would go down on
    const [x, z] = aimed(d); let sq = -1, best = SQUARE * 0.62; for (let s = 0; s < 64; s++) { const c = centre(s), l = Math.hypot(c[0] - x, c[1] - z); if (l < best) { best = l; sq = s; } } return sq;
  };
  function follow(now, before, d) { // each frame, the disc catches up with the pointer
    if (drag !== d) return;
    const dt = Math.min(0.05, (now - before) / 1000), v = views[d.i], [x, z] = aimed(d), near = 1 - Math.exp(-dt * 32), dx = (x - v.p[0]) * near, dz = (z - v.p[2]) * near, lean = a => Math.max(-0.2, Math.min(0.2, a * 0.018));
    d.tip = [d.tip[0] + (lean(dz / dt) - d.tip[0]) * near * 0.5, d.tip[1] + (lean(-dx / dt) - d.tip[1]) * near * 0.5]; d.t = Math.min(1, d.t + dt * 5);
    v.p = [v.p[0] + dx, v.p[1] + (Math.max(0.50, d.level + 0.15) - v.p[1]) * (1 - Math.exp(-dt * 20)), v.p[2] + dz]; v.q = Q.mul(Q.mul(Q.axis(1, 0, 0, d.tip[0]), Q.axis(0, 0, 1, d.tip[1])), Q.slerp(d.base, d.to, d.t));
    const sq = under(d); if (sq !== hover) { hover = sq; showHints(); }
    Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return;
    const d = drag; drag = null; document.body.classList.remove('dragging'); if (!d.live) return;
    if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; }
    const [x, z] = aimed(d), sq = cancelled ? -1 : under(d), m = canPlay() && sq >= 0 && legal().find(k => k.sq === sq); hover = -1;
    if (m) { const c = centre(sq), inside = (v, w) => w + Math.max(-0.10, Math.min(0.10, v - w)); return makeMove(m, [inside(x, c[0]), inside(z, c[1])]); } // it lies where it was let go, give or take
    if (sq >= 0) note = board()[sq] ? 'There’s already a disc there.' : 'You have to trap at least one disc, in a straight line.';
    carry(d.i, 380, 0.7).then(() => { heap(); click(g?.discs[d.i]?.up || DARK, 0.2, 5); }); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));

  const buttons = Array.from({ length: 64 }, (_, sq) => {
    const b = el('button', { type: 'button', hidden: true, onclick: () => choose(sq) });
    b.addEventListener('pointerenter', () => { if (!drag && canPlay()) { hover = sq; showHints(); } }); b.addEventListener('pointerleave', () => { if (!drag && hover === sq) { hover = -1; showHints(); } });
    $('squares').append(b); return b;
  });
  const pile = el('button', { type: 'button', hidden: true, tabIndex: -1, onclick: () => { if (canPlay()) { note = 'Drag it to a square, or just click the square.'; refresh(); } } }); pile.setAttribute('aria-hidden', 'true');
  const glow = v => { const i = g && canPlay() ? nextFrom(g.turn) : -1; if (views[i]) { views[i].glow = v; Table3D.redraw(); } };
  pile.addEventListener('pointerdown', grab); pile.addEventListener('pointerenter', () => { if (!drag) glow(0.8); }); pile.addEventListener('pointerleave', () => { if (!drag) glow(0); });
  $('squares').append(pile);

  function over_(n, pts, z) { // lays a button over a shape on the screen
    const l = Math.min(...pts.map(p => p[0])), t = Math.min(...pts.map(p => p[1])), r = Math.max(...pts.map(p => p[0])), d = Math.max(...pts.map(p => p[1]));
    Object.assign(n.style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: d - t + 'px', zIndex: z, clipPath: `polygon(${pts.map(p => `${(p[0] - l).toFixed(1)}px ${(p[1] - t).toFixed(1)}px`).join()})` });
  }
  function placeButtons() { // invisible, over each empty square and the next disc in the pile
    const on = canPlay(), b = on && board();
    buttons.forEach((n, sq) => {
      n.hidden = !on || !!b[sq]; if (n.hidden) return;
      const [x, z] = centre(sq), h = SQUARE / 2; over_(n, [[-h, h], [h, h], [h, -h], [-h, -h]].map(([dx, dz]) => Table3D.toScreen([x + dx, 0, z + dz])), 100);
      n.setAttribute('aria-label', `${'ABCDEFGH'[ReversiRules.colOf(sq)]}${ReversiRules.rowOf(sq) + 1}, empty`);
    });
    const i = on ? nextFrom(g.turn) : -1; pile.hidden = i < 0; if (i < 0) return;
    const p = g.discs[i].p, r = DISC.r + 0.05; over_(pile, Array.from({ length: 12 }, (_, k) => k * Math.PI / 6).map(a => Table3D.toScreen([p[0] + Math.cos(a) * r, p[1] + (Math.sin(a) > 0 ? -DISC.h : DISC.h), p[2] + Math.sin(a) * r])), 101);
  }
  function showHints() {
    if (!active) return; const can = canPlay() ? legal().map(m => m.sq) : [];
    Table3D.setHints((set.showSquares ? can : set.discSpot ? can.filter(sq => sq === hover) : []).map(centre));
  }

  // ---- the slip of paper, messages and buttons ----
  const counter = side => disc(made(side).hex, made(-side).hex);
  function disc(c, back) { // a small picture of a disc, with its other side just showing
    const t = document.createElement('template');
    t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10.9" r="8.6" fill="${back || c}" stroke="#0008" stroke-width=".7"/><circle cx="10" cy="9.2" r="8.6" fill="${c}" stroke="#0007" stroke-width=".7"/><path d="M3.6 7.4a6.8 6.8 0 0 1 12.8 0" fill="none" stroke="#fff6" stroke-width=".9" stroke-linecap="round"/></svg>`;
    return t.content.firstChild;
  }
  function refresh(turn = g?.turn, shown = null) { // while a move's being made, the slip still shows how things were
    if (!active) return;
    if (!g) $('sheet').replaceChildren();
    else {
      const [d, l] = ReversiRules.count(shown || board());
      $('sheet').replaceChildren(el('table', { className: 'slip' },
        el('thead', {}, el('tr', {}, el('th', { textContent: 'Player', scope: 'col' }), el('th', { textContent: 'Discs', scope: 'col' }))),
        el('tbody', {}, ...[-g.near, g.near].map(s => { const n = s === DARK ? d : l; // laid out as you're sitting: the far player first
          return el('tr', { className: !over && s === turn ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }))), el('td', {}, ...(set.countDiscs || over ? [Hand.number(n, 'rv' + idOf(s) + n)] : [])));
        }))));
    }
    app.usePaper();
    $('revAgain').hidden = !!g && !over; $('revAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('reversi', g && over);
    $('revUndo').hidden = !g || over || busy || !g.undo; $('revResign').hidden = !g || over || !g.n || isCpu(DARK) && isCpu(LIGHT); $('revResign').disabled = !canPlay();
    $('status').textContent = message(); showHints(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.';
    if (over) return 'Game over.';
    if (busy) return note;
    if (isCpu(g.turn)) return note || `${nameOf(g.turn)} is thinking…`;
    return note || (drag?.live ? 'Drop it on a square where it traps a disc.' : `${nameOf(g.turn)}, it’s your turn.`);
  }

  $('revUndo').onclick = async () => {
    if (!g || over || busy || !g.undo) return;
    const here = ++run; busy = true; note = ''; refresh();
    const was = g.discs; Object.assign(g, JSON.parse(g.undo)); delete g.undo; save();
    await Promise.all(g.discs.map((d, i) => i).filter(i => was[i].sq !== g.discs[i].sq || was[i].up !== g.discs[i].up || was[i].p.some((x, k) => x !== g.discs[i].p[k])).sort((a, b) => (g.discs[a].sq < 0) - (g.discs[b].sq < 0)).map((i, k) => wait(k * 55).then(() => carry(i, 460, g.discs[i].sq < 0 ? 1.1 : 0.75))));
    if (here !== run) return; heap(); click(g.turn, 0.35, 0); busy = false; refresh(); computerTurn();
  };
  function resign(side) { Online.did(g, idOf(side), ['resign']); run++; const r = { winner: -side, count: ReversiRules.count(board()), how: `${nameOf(side)} resigned.`, resigned: true }; record(r); save(); finish(r); }
  $('revResign').onclick = async () => {
    if (!canPlay()) return; const side = g.turn;
    if (!await ask('Resign this game?', `${nameOf(-side)} wins.`, 'Resign') || !canPlay() || g.turn !== side) return;
    resign(side);
  };
  const again = () => { if (!g) app.openPlayers(); else if (over) start(set.swapDiscs ? [g.ids[1], g.ids[0]] : g.ids); };
  $('revAgain').onclick = again;
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && drag?.live) letGo(null, true); });

  // ---- starting ----
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('reversi', ids)) return; 
    const here = ++run, old = views, kept = g ? null : laid, cpu = ids.map(id => !!levelOf(player(id))); over = false; note = ''; hover = -1; busy = true;
    g = data.current = { ids: [...ids], near: cpu[0] && !cpu[1] ? LIGHT : DARK, turn: DARK, n: 0, discs: [], sheet: 1 + Math.floor(Math.random() * 1e6) }; // a person playing a computer sits nearest
    Online.begun('reversi', g); laid = null; g.discs = kept && g.near === DARK ? kept : fresh(g.near);
    data.lineup = [...ids]; save(); showDiscs(); refresh(); app.layout();
    // Set out by hand, from wherever the last game left them.
    if (!calm.matches && g.discs !== kept) {
      views.forEach((v, i) => { const was = old[i], d = g.discs[i]; if (was) { v.p = [...was.p]; v.q = was.q; } else v.p = [d.p[0] + rand(-1, 1), 1.2 + i * 0.01, d.p[2] > 0 ? 13 : -15]; v.over = false; });
      await Promise.all(views.map((v, i) => { const laid = i >= PILES * 2, at = laid ? PILES * 34 + 250 + (i - PILES * 2) * 210 : (i >> 1) * 34; return wait(at).then(() => here === run && carry(i, laid ? 480 : 560, 1.1)).then(() => { if (here === run && (laid || i % 3 === 0)) click(g.discs[i].up, laid ? 0.38 : rand(0.10, 0.20), g.discs[i].p[0]); }); }));
    }
    if (here !== run) return; heap(); busy = false; refresh(); computerTurn();
  }
  function show() { active = true; run++; busy = false; drag = null; hover = -1; note = ''; showDiscs(); refresh(); computerTurn(); }
  function hide() { active = false; run++; drag = null; for (const b of [...buttons, pile]) b.hidden = true; Table3D.setHints([]); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    if (!kept) data.games = data.games.filter(x => !x.ids.includes(id)); data.lineup = data.lineup.filter(x => x !== id);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) show(); else views = []; }
  }

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.winner && x.ids[x.winner === DARK ? 0 : 1] === id;
  function summary(id) { const list = played(id); return list.length ? `Won ${list.filter(x => wonBy(x, id)).length} of ${list.length}` : 'No games yet'; }
  function results(table, cell, name, day) {
    if (!data.games.length) return [el('p', { className: 'note', textContent: 'No finished games yet. Results appear here at the end of each game.' })];
    const people = everyone().map(p => {
      const list = played(p.id), won = list.filter(x => wonBy(x, p.id)), drawn = list.filter(x => !x.winner).length, most = won.filter(x => !x.resigned).map(x => Math.abs(x.count[0] - x.count[1]));
      return { p, n: list.length, won: won.length, drawn, lost: list.length - won.length - drawn, lead: most.length ? Math.max(...most) : '–' };
    }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = (x, i) => el('td', { className: 'l name' }, el('span', { className: x.winner && wonBy(x, x.ids[i]) ? 'won' : '', textContent: player(x.ids[i]).name }));
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Won'], ['Drawn'], ['Lost'], ['Won %'], ['Biggest win']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'rw' + x.p.id), 'pts'), ...[x.drawn, x.lost, Math.round(x.won / x.n * 100), x.lead].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }),
      table([['Dark', 1], ['Light', 1], ['Result', 1], ['Discs'], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x, 0), who(x, 1), cell(x.winner ? `${player(x.ids[x.winner === DARK ? 0 : 1]).name} won` : 'Draw', 'l'), cell(x.resigned ? 'Resigned' : x.count.join('–')), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${nameOf(DARK)} and ${nameOf(LIGHT)}, move ${g.n + 1}` : '2 players, people or computers';

  // What comes down when somebody wins: see bits.js.
  const bits = () => { const [a, b] = ['darkside', 'lightside'].map(p => LOOKS[p][look[p]].hex); return [[Bits.disc({ r: 0.55, d: 0.18, front: a, back: b })]]; };

  return { bits, name: 'Reversi', proper: true, noun: 'discs', parts: ['darkside', 'lightside'], rim: 'edge', rules: 'reversiRules', data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
