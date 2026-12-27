// A game of chess: the pieces on the board, whose turn it is, and the results.
// The rules are in chess-rules.js, and the shapes of the pieces in chessmen.js. `app` holds what main.js shares with every game.
const Chess = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, shapeTo, erase, noGames, tally } = app;
  const { LIGHT, DARK } = ChessRules, data = store.chess, set = store.settings; // data: { games, lineup, current }
  const rand = (a, b) => a + Math.random() * (b - a), round = v => v.map(x => Math.round(x * 1e4) / 1e4), clamp = (x, m) => Math.max(-m, Math.min(m, x));
  const PART = { [LIGHT]: 'lightmen', [DARK]: 'darkmen' }, KINDS = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];

  // ids: [light player, dark player]; near: the side nearest you; men: every piece, as { s: side, k: kind, sq: square, or -1 when it's
  // beside the board, to and slot: its place there, p, o: where it stands and how it's turned, seed }. n: moves made so far.
  // castle, ep and half are as in chess-rules.js; seen: positions since a piece was last taken or a pawn moved, to spot repeats.
  let g = data.current, over = false, busy = false, active = false;
  let views = [];                 // what's drawn: the same list as g.men, on its way to the same places
  let picked = null;              // { i, sq, routes: [moves] }
  let drag = null;                // the piece being dragged with the pointer
  let note = '', run = 0;

  const idOf = side => g.ids[side === LIGHT ? 0 : 1], nameOf = side => player(idOf(side)).name;
  const isCpu = side => !!levelOf(player(idOf(side)));
  const pos = () => { const b = new Array(64).fill(0); for (const m of g.men) if (m.sq >= 0) b[m.sq] = m.s * m.k; return { b, side: g.turn, castle: g.castle, ep: g.ep, half: g.half }; };
  const manOn = sq => g.men.findIndex(m => m.sq === sq);
  const taken = side => 16 - g.men.filter(m => m.s === -side && m.sq >= 0).length;
  const canPlay = () => active && g && !over && !busy && !isCpu(g.turn);
  const inPlay = () => !!(g && !over && g.n > 0);
  const size = k => Chessmen.SIZE[look.set][k]; // [radius of its foot, height]

  // ---- where things go ----
  const YAW = a => Q.axis(0, 1, 0, a), way = side => side === (g ? g.near : LIGHT) ? 0 : Math.PI; // pieces face the other player
  const turned = (s, k) => round(YAW(way(s) + (k === 2 ? rand(-0.3, 0.3) : k === 3 ? (Math.random() < 0.5 ? -1 : 1) * rand(1.1, 1.9) : k === 6 ? rand(-0.14, 0.14) : rand(0, 6.28))));
  function centre(sq) { // of a square, with the near player's side at the bottom
    const f = g?.near === DARK ? -1 : 1; return [BOARD.x + f * (ChessRules.colOf(sq) - 3.5) * SQUARE, BOARD.z - f * (ChessRules.rowOf(sq) - 3.5) * SQUARE];
  }
  const stray = k => (Math.random() + Math.random() + Math.random() - 1.5) * k; // nobody puts a piece down dead centre
  const spotOn = sq => { const [x, z] = centre(sq); return round([x + stray(0.075), 0, z + stray(0.075)]); };
  const pileOf = side => side === g.near ? 1 : -1;      // each player stands the pieces they take on their own right
  function pileSpot(to, slot) { // in rows alongside the board, starting nearest the player
    const row = Math.floor(slot / 9), k = slot % 9;
    return round([to * (BOARD.hx + RIM + 0.50 + row * 0.90) + stray(0.06), TABLE_Y, BOARD.z + to * (3.95 - k * 0.92 - (row % 2) * 0.12) + stray(0.06)]);
  }
  const freeSlot = to => { for (let s = 0; ; s++) if (!g.men.some(m => m.sq < 0 && m.to === to && m.slot === s)) return s; };
  const aside = (i, to) => { const m = g.men[i], slot = freeSlot(to); Object.assign(m, { sq: -1, to, slot, p: pileSpot(to, slot), o: round(YAW(rand(0, 6.28))) }); };

  const fresh = () => { const men = []; ChessRules.start().b.forEach((v, sq) => { if (v) { const s = Math.sign(v), k = Math.abs(v); men.push({ s, k, sq, p: spotOn(sq), o: turned(s, k), seed: men.length + 1 }); } }); return men; };
  let laid = null; // until there's a game to play, it's set out ready for one
  function showMen() { // puts everything straight where it belongs
    views = (g ? g.men : laid ??= fresh()).map(m => ({ p: [...m.p], q: m.o, side: PART[m.s], kind: m.k, seed: m.seed, glow: 0 })); Table3D.setPieces(views);
  }
  const click = (side, power, x, off = false) => Sound.piece(LOOKS[PART[side]][look[PART[side]]].sound, off ? LOOKS.table[look.table].sound : LOOKS.chequers[look.chequers].sound, power, x);

  // Moves piece `i` to where it belongs, or to `to`, rising `lift` on the way. A later job for the same piece takes over.
  function carry(i, ms, lift, to = null) {
    const v = views[i], p = v.p, q = v.q, m = g.men[i], end = to ? to[0] : m.p, o = to ? to[1] : m.o, job = v.job = {}, top = Math.max(p[1], end[1]) + lift, ease = t => t * t * (3 - 2 * t);
    return Table3D.animate(ms, t => {
      if (v.job !== job) return;
      const e = ease(t), up = lift > 0.5 ? ease(Math.min(1, t / 0.34)) * ease(Math.min(1, (1 - t) / 0.34)) : Math.sin(Math.PI * e), rest = p[1] + (end[1] - p[1]) * e; // over other pieces it goes up first, then across
      v.p = [p[0] + (end[0] - p[0]) * e, lift ? rest + (top - rest) * up : rest, p[2] + (end[2] - p[2]) * e]; v.q = t < 1 ? Q.slerp(q, o, e) : o;
    });
  }
  function clearance(i, from, to, skip = -1) { // how high it has to go to pass over whatever stands in the way
    const r = size(g.men[i].k)[0], dx = to[0] - from[0], dz = to[2] - from[2], l = dx * dx + dz * dz || 1; let high = 0;
    g.men.forEach((m, k) => {
      if (k === i || k === skip || m.sq < 0) return;
      const [R, h] = size(m.k), t = Math.max(0, Math.min(1, ((m.p[0] - from[0]) * dx + (m.p[2] - from[2]) * dz) / l));
      if (Math.hypot(m.p[0] - from[0] - dx * t, m.p[2] - from[2] - dz * t) < R + r) high = Math.max(high, h + 0.10);
    });
    return high || 0.20;
  }

  // ---- a move ----
  function words(m, side) { // what just happened, for anyone who blinked
    const at = ChessRules.nameOf(m.to), what = m.rook ? 'castles' : m.took ? `takes a ${KINDS[m.took]} on ${at}` : `moves ${m.kind === 6 ? 'their' : 'a'} ${KINDS[m.kind]} to ${at}`;
    return `${nameOf(side)} ${what}${m.becomes ? ` and gets a ${KINDS[m.becomes]}` : ''}.`;
  }
  async function makeMove(m, drop = null) { // `drop`: the piece was dragged there, and is let go at that place
    busy = true; const here = ++run, side = g.turn, human = !isCpu(side), i = manOn(m.from), was = pos(), man = g.men[i];
    // Everything is settled and saved first, so closing the game partway through can't undo a move.
    Online.did(g, idOf(side), ['move', m.from, m.to, m.becomes || 0]); const { undo, ...rest } = g, before = human && set.undoChess && !g.net ? JSON.stringify(rest) : null, hit = m.took ? manOn(m.at) : -1;
    const end = drop ? round([drop[0], 0, drop[1]]) : spotOn(m.to), from = views[i].p, high = drop ? 0 : clearance(i, from, end, hit), to = pileOf(side);
    picked = null; note = ''; if (m.took || m.kind === 1) g.seen = []; else g.seen.push(was);
    const next = ChessRules.play(was, m); Object.assign(g, { turn: next.side, castle: next.castle, ep: next.ep, half: next.half }); g.n++;
    if (hit >= 0) aside(hit, to);
    Object.assign(man, { sq: m.to, p: end, o: m.kind === 2 || m.kind === 6 ? turned(side, m.kind) : man.o });
    const rook = m.rook ? manOn(m.rook[0]) : -1; if (rook >= 0) Object.assign(g.men[rook], { sq: m.rook[1], p: spotOn(m.rook[1]) });
    const fresh = m.becomes ? swapFor(i, m.becomes) : -1;
    if (before) g.undo = before; else if (human) delete g.undo;
    const result = outcome(); if (result) record(result); save(); showHints(); refresh();

    const gone = hit >= 0 ? carry(hit, 760, 1.75).then(() => click(-side, 0.30, g?.men[hit]?.p[0] || 0, true)) : null; if (gone) await wait(drop ? 90 : 200);
    await carry(i, drop ? 130 : 300 + Math.hypot(end[0] - from[0], end[2] - from[2]) * 85 + (high > 0.5 ? 170 : 0), high, [end, fresh >= 0 ? views[i].q : man.o]); if (here !== run) return; click(side, 0.42, end[0]);
    if (rook >= 0) { await wait(70); await carry(rook, 640, 1.75); if (here !== run) return; click(side, 0.40, g.men[rook].p[0]); }
    if (fresh >= 0) { await wait(160); const off = carry(i, 700, 1.75).then(() => click(side, 0.25, end[0], true)); await wait(330); await carry(fresh, 780, 1.6); click(side, 0.45, end[0]); await off; }
    await gone; if (here !== run) return;
    if (result) { if (result.mate) await topple(-result.winner); if (here === run) finish(result); return; }
    busy = false; if (!human) note = words(m, side);
    refresh(); computerTurn();
  }
  // A pawn at the far end is swapped for another piece: one that's been taken if there is one, or else a spare.
  function swapFor(pawn, kind) {
    const m = g.men[pawn], to = pileOf(-m.s), at = { sq: m.sq, p: m.p }; let j = g.men.findIndex(x => x.s === m.s && x.k === kind && x.sq < 0);
    if (j < 0) { // from off the edge of the table
      j = g.men.push({ s: m.s, k: kind, seed: Math.round(rand(1, 99)) }) - 1; views.push({ p: [to * 2, 1.5, to > 0 ? 13 : -16], q: YAW(0), side: PART[m.s], kind, seed: g.men[j].seed, glow: 0 });
    }
    Object.assign(g.men[j], { sq: at.sq, p: at.p, o: turned(m.s, kind) }); delete g.men[j].slot; delete g.men[j].to; aside(pawn, to); return j;
  }
  function topple(side) { // a beaten king is laid on its side, wherever there's room
    const i = g.men.findIndex(m => m.s === side && m.k === 6), v = views[i], [R, H] = size(6), p0 = v.p, q0 = v.q, down = Math.PI / 2 + Math.asin((R - 0.09) / H);
    const room = a => {
      let least = 9; const far = R + H - 0.1; if (Math.abs(p0[0] + Math.cos(a) * far - BOARD.x) > BOARD.hx || Math.abs(p0[2] + Math.sin(a) * far - BOARD.z) > BOARD.hz) return 0; // not over the edge of the board
      g.men.forEach((m, k) => { if (k === i || m.sq < 0) return; const x = m.p[0] - p0[0], z = m.p[2] - p0[2], t = Math.max(R, Math.min(R + H, x * Math.cos(a) + z * Math.sin(a))); least = Math.min(least, Math.hypot(x - Math.cos(a) * t, z - Math.sin(a) * t) - size(m.k)[0]); });
      return least;
    };
    const [a, space] = Array.from({ length: 32 }, (_, k) => k / 32 * Math.PI * 2).map(a => [a, Math.min(room(a), 0.6) + Math.random() * 0.1]).sort((x, y) => y[1] - x[1])[0];
    if (space < 0.20) return wait(500); // no room, so it stays up
    const c = Math.cos(a), s = Math.sin(a); v.job = {};
    return wait(350).then(() => Table3D.animate(760, t => {
      const b = down * (t < 0.72 ? (t / 0.72) ** 2.6 : 1 - 0.05 * Math.sin((t - 0.72) / 0.28 * Math.PI)); // it rocks over the edge of its foot, and bounces a little
      v.p = [p0[0] + c * R * (1 - Math.cos(b)), p0[1] + R * Math.sin(b), p0[2] + s * R * (1 - Math.cos(b))]; v.q = Q.mul(Q.axis(s, 0, -c, b), q0);
    })).then(() => { click(side, 0.5, p0[0]); return wait(250); });
  }

  // ---- how it ends ----
  function outcome() {
    const p = pos(), side = g.turn;
    if (!ChessRules.moves(p).length) return ChessRules.inCheck(p) ? { winner: -side, how: `Checkmate! ${nameOf(side)}’s king has no way out.`, mate: 1 } : { winner: 0, how: `Stalemate. ${nameOf(side)} isn’t in check, but can’t move.` };
    if (ChessRules.tooFew(p)) return { winner: 0, how: 'Neither side has enough pieces left for a checkmate.' };
    const key = ChessRules.keyOf(p); if (g.seen.filter(x => ChessRules.keyOf(x) === key).length >= 2) return { winner: 0, how: 'The same position has come up three times.' };
    return g.half >= 100 ? { winner: 0, how: 'That’s 50 moves each without a piece being taken or a pawn moving.' } : null;
  }
  function record(r) {
    data.games.push({ date: Date.now(), ids: [...g.ids], winner: r.winner, moves: Math.ceil(g.n / 2), ...(r.mate ? { mate: 1 } : {}), ...(r.resigned ? { resigned: 1 } : {}), ...Hints.kept(g) }); data.current = null; delete g.undo;
  }
  function finish(r) {
    over = true; busy = false; note = ''; refresh();
    $('overTitle').textContent = r.winner ? `${nameOf(r.winner)} wins` : 'It’s a draw'; $('overNote').textContent = r.how + Hints.note(data.games.at(-1), player);
    $('overList').replaceChildren(...(r.winner === DARK ? [DARK, LIGHT] : [LIGHT, DARK]).map(s => el('li', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }), el('span', { className: 'flag plainFlag', textContent: `took ${taken(s)}` }))));
    Sound.win(); if (r.winner && (!isCpu(r.winner) || isCpu(DARK) && isCpu(LIGHT))) confetti(220);
    $('overDialog').showModal();
  }

  // ---- the computer's turn ----
  async function computerTurn() {
    const mine = run, game = g, here = () => active && mine === run && g === game && !over && isCpu(g.turn);
    if (!g || over || !isCpu(g.turn)) return;
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(80); return here(); };
    const move = async m => { const i = manOn(m.from); await carry(i, 200, 0, raised(i)); if (await pause(130)) makeMove(m); else if (active && g === game && mine === run) showMen(); };
    if (g.net) return Online.turn(g, () => pause(0), { move: (from, to, becomes) => { const m = ChessRules.moves(pos()).find(m => m.from === from && m.to === to && (m.becomes || 0) === becomes); return !!m && move(m); }, resign: () => resign(g.turn), draw: () => agreed(g.turn) });
    const thinking = ChessRules.ponder(pos(), levelOf(player(idOf(g.turn))), g.seen);
    if (!await pause(g.undo && g.n ? 1100 : 750)) return;
    const got = await thinking; if (!await pause(0) || !got) return;
    move(got.move);
  }

  // ---- clicking ----
  const raised = i => { const m = g.men[i]; return [[m.p[0], m.p[1] + 0.30, m.p[2]], Q.mul(Q.axis(1, 0, 0, 0.06), m.o)]; };
  function putDown() {
    if (!picked) return; const { i } = picked, m = g.men[i], v = views[i], far = Math.hypot(v.p[0] - m.p[0], v.p[2] - m.p[2]); picked = null;
    carry(i, 130 + far * 80, far > 0.5 ? clearance(i, v.p, m.p) : 0).then(() => click(m.s, 0.18, m.p[0]));
  }
  // The picked-up piece goes to `sq`. A pawn at the far end waits while you choose what it becomes.
  async function go(sq, drop) {
    const list = picked.routes.filter(m => m.to === sq); if (list.length === 1) return makeMove(list[0], drop);
    busy = true; showHints(); const side = g.turn, mine = run;
    if (!drop) { const [x, z] = centre(sq), v = views[picked.i]; await carry(picked.i, 420, 0.3, [[x, 1.9, z], v.q]); }
    const kind = await choosePiece(side); if (mine !== run) return; busy = false;
    if (kind) return makeMove(list.find(m => m.becomes === kind), drop || centre(sq));
    putDown(); refresh();
  }
  function choosePiece(side) {
    const d = $('promoteDialog'), kinds = [5, 4, 3, 2], pics = Table3D.manPictures(kinds, PART[side], 180, 230);
    return new Promise(done => {
      let kind = 0; $('promoteList').replaceChildren(...kinds.map((k, i) => el('button', { type: 'button', onclick: () => { kind = k; d.close(); } }, pics[i], KINDS[k][0].toUpperCase() + KINDS[k].slice(1))));
      d.onclose = () => done(kind); d.showModal();
    });
  }
  const unsafe = (from, to = -1) => ChessRules.moves(pos(), true).some(m => !m.ok && m.from === from && (to < 0 || m.to === to)); // a move it could make, but for the king
  function choose(sq) {
    if (!canPlay()) return; const p = pos(); note = '';
    if (picked) {
      if (picked.routes.some(m => m.to === sq)) return go(sq);
      if (picked.sq === sq) { putDown(); return refresh(); }
    }
    if (p.b[sq] * g.turn > 0) {
      const routes = ChessRules.moves(p).filter(m => m.from === sq); putDown();
      if (!routes.length) note = !unsafe(sq) ? 'That piece can’t move.' : ChessRules.inCheck(p) ? 'You’re in check, and that piece can’t help.' : 'Moving that would leave your king in check.';
      else { const i = manOn(sq); picked = { i, sq, routes }; carry(i, 130, 0, raised(i)); }
    } else if (picked) note = cannot(sq);
    refresh();
  }
  const cannot = sq => unsafe(picked.sq, sq) ? (ChessRules.inCheck(pos()) ? 'That doesn’t get your king out of check.' : 'That would leave your king in check.') : 'It can’t go there.';

  // ---- dragging ----
  function grab(e, sq) {
    if (e.button || drag || !canPlay() || !(pos().b[sq] * g.turn > 0)) return;
    drag = { sq, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false };
  }
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    if (canPlay() && picked?.sq !== drag.sq) choose(drag.sq);
    if (!canPlay() || !picked) { drag = null; return; }
    const { i } = picked, m = g.men[i].p, [x, y] = Table3D.toScreen([m[0], 0, m[2]]); views[i].job = {}; views[i].glow = 0;
    Object.assign(drag, { live: true, i, off: [x - drag.sx, y - drag.sy], tip: [0, 0] }); document.body.classList.add('dragging'); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  function aimed(d) { // the place on the board under its foot: what you took hold of matters less and less as you go
    const k = Math.max(0, 1 - Math.hypot(d.x - d.sx, d.y - d.sy) / 160), [x, z] = Table3D.fromScreen(d.x + d.off[0] * k, d.y + d.off[1] * k, 0);
    return Table3D.onCloth([x, z]);
  }
  function follow(now, before, d) { // each frame, the piece catches up with the pointer, and rises over anything in its way
    if (drag !== d) return;
    const dt = Math.max(0.001, Math.min(0.05, (now - before) / 1000)), v = views[d.i], [x, z] = aimed(d), near = 1 - Math.exp(-dt * 32), r = size(g.men[d.i].k)[0]; let want = 0.30;
    g.men.forEach((m, k) => { if (k === d.i || m.sq < 0) return; const [R, h] = size(m.k); if (Math.hypot(m.p[0] - v.p[0], m.p[2] - v.p[2]) < R + r + 0.10) want = Math.max(want, h + 0.06); });
    const dx = (x - v.p[0]) * near, dz = (z - v.p[2]) * near, lean = a => clamp(a * 0.014, 0.15);
    d.tip = [d.tip[0] + (lean(dz / dt) - d.tip[0]) * near * 0.5, d.tip[1] + (lean(-dx / dt) - d.tip[1]) * near * 0.5];
    v.p = [v.p[0] + dx, v.p[1] + (want - v.p[1]) * (1 - Math.exp(-dt * 22)), v.p[2] + dz]; v.q = Q.mul(Q.mul(Q.axis(1, 0, 0, d.tip[0]), Q.axis(0, 0, 1, d.tip[1])), g.men[d.i].o);
    Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  let dropped = false; // swallows the click that comes after a drag
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return;
    const d = drag; if (!d.live) { drag = null; return; }
    if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; }
    const [x, z] = aimed(d); drag = null; document.body.classList.remove('dragging'); dropped = true; setTimeout(() => { dropped = false; }, 0);
    let sq = -1, best = SQUARE * 0.70; if (!cancelled) for (let s = 0; s < 64; s++) { const c = centre(s), l = Math.hypot(c[0] - x, c[1] - z); if (l < best) { best = l; sq = s; } }
    note = ''; if (!picked) return refresh();
    if (sq >= 0 && picked.routes.some(m => m.to === sq)) { const c = centre(sq); return go(sq, [c[0] + clamp(x - c[0], 0.09), c[1] + clamp(z - c[1], 0.09)]); } // it stands where it was let go, give or take
    if (sq >= 0 && sq !== picked.sq) note = cannot(sq);
    putDown(); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));

  const movable = () => new Set(ChessRules.moves(pos()).map(m => m.from));
  const buttons = Array.from({ length: 64 }, (_, sq) => {
    const b = el('button', { type: 'button', hidden: true, onclick: () => { if (!dropped) choose(sq); } }), glow = v => { const i = g ? manOn(sq) : -1; if (views[i]) views[i].glow = v; Table3D.redraw(); };
    b.addEventListener('pointerdown', e => grab(e, sq));
    b.addEventListener('pointerenter', () => { if (!drag && canPlay() && (picked ? picked.routes.some(m => m.to === sq && m.took) : movable().has(sq))) glow(0.8); }); b.addEventListener('pointerleave', () => { if (!drag?.live) showHints(); });
    $('squares').append(b); return b;
  });
  function placeButtons() { // invisible, over each square and whatever stands on it
    const on = canPlay(), p = on && pos(), ends = new Set(picked?.routes.map(m => m.to));
    buttons.forEach((n, sq) => {
      const own = on && p.b[sq] * g.turn > 0; n.hidden = !on || !own && !picked; if (n.hidden) return;
      const [x, z] = centre(sq), h = SQUARE / 2, k = Math.abs(p.b[sq]), [r, tall] = k && (own || ends.has(sq)) ? size(k) : [0, 0], up = picked?.sq === sq ? 0.3 : 0;
      const pts = [[-h, 0, h], [h, 0, h], [h, 0, -h], ...(tall ? [[r * 0.75, tall + up, 0], [-r * 0.75, tall + up, 0]] : []), [-h, 0, -h]].map(([dx, y, dz]) => Table3D.toScreen([x + dx, y, z + dz]));
      shapeTo(n, pts, Math.round((z + 10) * 10));
      n.setAttribute('aria-label', `${ChessRules.nameOf(sq)}, ${k ? `${nameOf(Math.sign(p.b[sq]))}’s ${KINDS[k]}` : 'empty'}`); n.setAttribute('aria-pressed', picked?.sq === sq);
    });
  }
  const clue = Hints.of(app, { key: 'chessClue', game: () => over ? null : g, who: () => idOf(g.turn), can: canPlay, at: () => board_(), clear: () => { note = ''; }, refresh,
    find: async () => { const got = await ChessRules.ponder(pos(), 9, g.seen), m = got?.move || got; if (!m || !(m.from >= 0)) return null; const i = manOn(m.from); return { from: m.from, to: m.to, word: `Try the ${KINDS[g.men[i].k]} on ${ChessRules.nameOf(m.from)}. Take it to ${ChessRules.nameOf(m.to)}, the marked square.` }; } });
  const board_ = () => { const p = pos(); return [p.b.join(''), p.side, p.castle, p.ep].join('|'); };
  function showHints() {
    if (!active) return; const on = set.chessMoves && canPlay(), can = on && !picked ? movable() : new Set(), take = new Set(on && picked ? picked.routes.filter(m => m.took && m.at === m.to).map(m => m.at) : []);
    views.forEach((v, i) => { v.glow = !g ? 0 : can.has(g.men[i].sq) ? 0.40 : take.has(g.men[i].sq) ? 0.75 : 0; });
    const c = clue.now(); if (c && (!picked || picked.sq === c.from)) { if (!picked) views[manOn(c.from)].glow = 0.8; return Table3D.setHints([centre(c.to)]); }
    Table3D.setHints(on && picked ? [...new Set(picked.routes.map(m => m.to))].map(centre) : []);
  }

  // ---- the slip of paper, messages and buttons ----
  const counter = side => disc(LOOKS[PART[side]][look[PART[side]]].hex);
  function disc(c) { // a small picture of a pawn
    const t = document.createElement('template');
    t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.2a4 4 0 0 1 2.5 7.1h1.3v1.6h-1.9c.2 2.6 1 4.2 2.9 5.3v1.5h1v2.1H4.200v-2.100h1v-1.500c1.900-1.100 2.700-2.700 2.900-5.300H6.200V8.300h1.300A4 4 0 0 1 10 1.200z" fill="${c}" stroke="#0009" stroke-width=".8" stroke-linejoin="round"/><path d="M7.700 4.600a2.400 2.400 0 0 1 2-1.800" fill="none" stroke="#fff8" stroke-width=".9" stroke-linecap="round"/></svg>`;
    return t.content.firstChild;
  }
  function refresh() {
    if (!active) return; Table3D.setLetters(g && set.chessLetters ? g.near : 0);
    if (!g) $('sheet').replaceChildren();
    else $('sheet').replaceChildren(el('table', { className: 'slip' },
      el('thead', {}, el('tr', {}, el('th', { textContent: 'Player', scope: 'col' }), el('th', { textContent: 'Taken', scope: 'col' }))),
      el('tbody', {}, ...[-g.near, g.near].map(s => { // laid out as you're sitting: the far player first
        const n = taken(s); return el('tr', { className: !over && s === g.turn ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }))), el('td', {}, Hand.number(n, 'ch' + idOf(s) + n)));
      }))));
    app.usePaper();
    const mine = canPlay(), two = g && !isCpu(DARK) && !isCpu(LIGHT), person = g && !over && (!isCpu(DARK) || !isCpu(LIGHT));
    $('chessAgain').hidden = !!g && !over; $('chessAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('chess', g && over);
    $('chessUndo').hidden = !g || over || busy || !g.undo; $('chessDraw').hidden = $('chessResign').hidden = !person || !g.n; $('chessDraw').disabled = $('chessResign').disabled = !mine;
    $('chessDraw').textContent = two ? 'Agree a draw' : 'Offer a draw';
    clue.show(); $('status').textContent = message(); showHints(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.';
    if (over) return 'Game over.';
    if (busy) return note;
    const said = note ? note + ' ' : '', name = nameOf(g.turn);
    if (isCpu(g.turn)) return said + (ChessRules.inCheck(pos()) ? `Check! ${name} is thinking…` : `${name} is thinking…`);
    if (!note && clue.word()) return clue.word(); if (picked) return note || 'Choose where to move it.';
    return said + (/^(You’re|Moving|That)/.test(note) ? '' : ChessRules.inCheck(pos()) ? `Check! ${name}, protect your king.` : `${name}, it’s your turn.`);
  }

  $('chessUndo').onclick = async () => {
    if (!g || over || busy || !g.undo) return;
    const here = ++run; busy = true; picked = null; note = ''; refresh();
    const had = g.hints; g = data.current = JSON.parse(g.undo); if (had) g.hints = had; save(); views.length = g.men.length; Table3D.setPieces(views); // a spare that a pawn became goes away again
    const moved = i => [...views[i].p, ...views[i].q].some((x, k) => Math.abs(x - [...g.men[i].p, ...g.men[i].o][k]) > 1e-3);
    await Promise.all(views.map((_, i) => i).filter(moved).map((i, k) => wait(k * 90).then(() => here === run && carry(i, 620, 1.75))));
    if (here !== run) return; click(g.turn, 0.4, 0); busy = false; refresh(); computerTurn();
  };
  async function end(r) { putDown(); const here = ++run; record(r); save(); busy = true; refresh(); if (r.resigned) await topple(-r.winner); if (here === run) finish(r); }
  function resign(side) { Online.did(g, idOf(side), ['resign']); end({ winner: -side, how: `${nameOf(side)} resigned.`, resigned: 1 }); }
  function agreed(side) { Online.did(g, idOf(side), ['draw']); end({ winner: 0, how: 'You agreed a draw.' }); }
  $('chessResign').onclick = async () => {
    if (!canPlay()) return; const side = g.turn;
    if (await ask('Resign this game?', `${nameOf(-side)} wins.`, 'Resign') && canPlay() && g.turn === side) resign(side);
  };
  $('chessDraw').onclick = async () => {
    if (!canPlay()) return; const side = g.turn;
    if (g.net) { // your friend's asked, at their end
      putDown(); busy = true; note = `Waiting for ${nameOf(-side)}’s answer…`; refresh(); const here = run, yes = await Online.offer(g); if (here !== run) return; busy = false; if (yes) return agreed(side); note = `${nameOf(-side)} hasn’t agreed to a draw.`; return refresh();
    }
    if (isCpu(-side)) { // it agrees when it isn't ahead and the game has had time to develop
      putDown(); busy = true; refresh(); const here = run, t = await ChessRules.ponder(pos(), 7, g.seen); if (here !== run) return; busy = false;
      if (g.n < 60 || !t || t.score < -20) { note = `${nameOf(-side)} would rather play on.`; return refresh(); }
      return end({ winner: 0, how: `${nameOf(-side)} agreed to a draw.` });
    }
    if (await ask('Agree a draw?', 'Both of you need to agree. Nobody wins this game.', 'Agree a draw') && canPlay() && g.turn === side) end({ winner: 0, how: 'You agreed a draw.' });
  };
  const again = () => { if (!g) app.openPlayers(); else if (over) start(set.swapChess ? [g.ids[1], g.ids[0]] : g.ids); };
  $('chessAgain').onclick = again;
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && picked && !busy && !document.querySelector('dialog[open]')) { if (drag?.live) return letGo(null, true); putDown(); note = ''; refresh(); } });

  // ---- starting ----
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('chess', ids)) return; 
    const here = ++run, old = views, kept = g ? null : laid, cpu = ids.map(id => !!levelOf(player(id))); laid = null; over = false; picked = null; note = ''; busy = true;
    g = data.current = { ids: [...ids], near: cpu[0] && !cpu[1] ? DARK : LIGHT, turn: LIGHT, castle: 15, ep: -1, half: 0, n: 0, seen: [], men: [], sheet: 1 + Math.floor(Math.random() * 1e6) }; // a person playing a computer sits nearest
    Online.begun('chess', g); g.men = fresh(); if (kept) g.men.forEach((m, i) => { if (Math.hypot(m.p[0] - kept[i].p[0], m.p[2] - kept[i].p[2]) < 0.4) Object.assign(m, { p: kept[i].p, o: kept[i].o }); });
    data.lineup = [...ids]; save(); showMen(); refresh(); app.layout();
    // Set out by hand, from wherever the last game left them.
    if (!calm.matches) {
      views.forEach((v, i) => { const from = old[i]; if (from) { v.p = [...from.p]; v.q = from.q; } else v.p = [rand(-3, 3), 1.2, g.men[i].s === g.near ? 13 : -15]; });
      await Promise.all(views.map((v, i) => kept && v.p[0] === g.men[i].p[0] && v.p[2] === g.men[i].p[2] ? null : wait((i < 16 ? i : 31 - i) * 60).then(() => here === run && carry(i, 720, 1.75)).then(() => { if (here === run) click(g.men[i].s, rand(0.14, 0.26), g.men[i].p[0]); })));
    }
    if (here !== run) return; busy = false; refresh(); computerTurn();
  }
  function show() { active = true; run++; busy = false; picked = drag = null; note = ''; showMen(); refresh(); computerTurn(); }
  function hide() { active = false; run++; picked = drag = null; buttons.forEach(b => { b.hidden = true; }); Table3D.setHints([]); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    erase(data, id, kept);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) show(); else views = []; }
  }

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.winner && x.ids[x.winner === LIGHT ? 0 : 1] === id;
  function summary(id) { const list = played(id); return tally(list.filter(x => wonBy(x, id)).length, list.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people = everyone().map(p => {
      const list = played(p.id), won = list.filter(x => wonBy(x, p.id)), drawn = list.filter(x => !x.winner).length;
      return { p, n: list.length, won: won.length, drawn, lost: list.length - won.length - drawn, mates: won.filter(x => x.mate).length };
    }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = (x, i) => el('td', { className: 'l name' }, el('span', { className: x.winner && wonBy(x, x.ids[i]) ? 'won' : '', textContent: player(x.ids[i]).name }));
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Won'], ['Drawn'], ['Lost'], ['Won %'], ['Checkmates']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'cw' + x.p.id), 'pts'), ...[x.drawn, x.lost, Math.round(x.won / x.n * 100), x.mates].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }),
      table([['Light', 1], ['Dark', 1], ['Result', 1], ['Moves'], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x, 0), who(x, 1), cell((!x.winner ? 'Draw' : `${player(x.ids[x.winner === LIGHT ? 0 : 1]).name} won${x.mate ? ' by checkmate' : ''}`) + Hints.tag(x, player), 'l'), cell(String(x.moves)), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${nameOf(LIGHT)} and ${nameOf(DARK)}, move ${Math.floor(g.n / 2) + 1}` : '2 players, people or computers';

  // What comes down when somebody wins: see bits.js.
  const TURNED = { // how wide each piece is, from its foot up
    pawn: [[0, 0], [0.30, 0], [0.30, 0.10], [0.18, 0.18], [0.11, 0.42], [0.19, 0.50], [0.10, 0.54], [0.19, 0.68], [0.17, 0.80], [0.08, 0.88], [0, 0.89]], rook: [[0, 0], [0.33, 0], [0.33, 0.12], [0.21, 0.22], [0.18, 0.62], [0.27, 0.70], [0.27, 0.92], [0.16, 0.92], [0.15, 0.84], [0, 0.84]],
    bishop: [[0, 0], [0.32, 0], [0.32, 0.12], [0.18, 0.22], [0.11, 0.66], [0.21, 0.74], [0.11, 0.78], [0.19, 0.94], [0.12, 1.12], [0.05, 1.18], [0.06, 1.24], [0, 1.27]], queen: [[0, 0], [0.36, 0], [0.36, 0.13], [0.20, 0.25], [0.12, 0.84], [0.23, 0.93], [0.13, 0.98], [0.26, 1.24], [0.16, 1.25], [0.08, 1.34], [0, 1.37]], king: [[0, 0], [0.37, 0], [0.37, 0.13], [0.21, 0.25], [0.13, 0.90], [0.24, 0.99], [0.14, 1.04], [0.25, 1.30], [0.13, 1.36], [0.05, 1.40], [0.05, 1.56], [0, 1.57]],
  };
  const bits = () => ['darkmen', 'lightmen'].flatMap(p => ['pawn', 'pawn', 'pawn', 'rook', 'bishop', 'queen', 'king'].map(k => [Bits.turned(TURNED[k], LOOKS[p][look[p]].hex)]));

  return { bits, name: 'Chess', noun: 'pieces', sides: ['Light', 'Dark'], parts: ['lightmen', 'darkmen'], rim: 'surround', rules: 'chessRules', data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
