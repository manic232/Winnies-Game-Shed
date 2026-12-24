// A game of 4 In Line: the discs in the grid and in the piles beside it, whose turn it is, and the results.
// The rules are in four-rules.js and the shapes in rack.js. `app` holds what main.js shares with every game.
const Four = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm } = app;
  const data = store.four, set = store.settings; // data: { games, lineup, current }
  const rand = (a, b) => a + Math.random() * (b - a), round = v => v.map(x => Math.round(x * 1e4) / 1e4);
  const PART = { 1: 'ones', [-1]: 'twos' }, EACH = 21, HIGH = 7, OVER = FOUR.top + 0.66, G = 42; // discs each, how many to a pile, where one's held above the grid, and how fast they fall

  // ids: [who has the first colour, who has the second]; first: which of them started; n: discs played so far;
  // discs: all 42, the first colour's 21 and then the other's, as { s: side, sq: place in the grid, or -1 while it's beside it,
  // slot: its place in the piles, p, o: where it is and how it's turned, seed }.
  let g = data.current, over = false, busy = false, active = false;
  let views = [];                 // what's drawn: the same list as g.discs, on its way to the same places
  let drag = null;                // the disc being dragged
  let held = -1, hover = -1, note = '', run = 0; // held: the disc waiting above the grid; hover: the column it's over

  const idOf = side => g.ids[side === 1 ? 0 : 1], nameOf = side => player(idOf(side)).name;
  const isCpu = side => !!levelOf(player(idOf(side)));
  const board = () => { const b = FourRules.start(); for (const d of g.discs) if (d.sq >= 0) b[d.sq] = d.s; return b; };
  const canPlay = () => active && g && !over && !busy && !isCpu(g.turn);
  const inPlay = () => !!(g && !over && g.n > 0);

  // ---- where things go ----
  const STANDING = Q.axis(1, 0, 0, Math.PI / 2), standing = a => round(Q.mul(Q.axis(0, 0, 1, a), STANDING)), lying = a => round(Q.axis(0, 1, 0, a));
  const spot = sq => round([FOUR.x(FourRules.colOf(sq)), FOUR.y(FourRules.rowOf(sq)), 0]), above = c => [FOUR.x(c), OVER, 0];
  const PILES = [[4.95, -0.40], [5.92, 0.12], [5.00, 0.72]]; // the first player's are on the left and the second's on the right
  const stray = k => (Math.random() + Math.random() + Math.random() - 1.5) * k; // nobody stacks them perfectly
  const pileSpot = (side, slot) => { const [x, z] = PILES[Math.floor(slot / HIGH)]; return round([-side * x + stray(0.04), TABLE_Y + FOUR.h * (2 * (slot % HIGH) + 1), z + stray(0.04)]); };
  const nextOf = side => g.discs.reduce((best, d, i) => d.s === side && d.sq < 0 && (best < 0 || d.slot > g.discs[best].slot) ? i : best, -1);
  const made = side => LOOKS[PART[side]][look[PART[side]]], click = (side, power, x, on = LOOKS.grid[look.grid].sound) => Sound.piece(made(side).sound, on, power, x);
  const onTable = (side, power, x) => click(side, power, x, LOOKS.table[look.table].sound);

  const waiting_ = i => { const s = i < EACH ? 1 : -1, slot = i % EACH; return { s, sq: -1, slot, p: pileSpot(s, slot), o: lying(rand(0, 6.28)), seed: i + 1 }; };
  let laid = null; // until there's a game to play, it's set out ready for one
  function heap() { (g ? g.discs : laid)?.forEach((d, i) => { if (views[i]) views[i].over = d.sq >= 0 || d.slot % HIGH > 0; }); }
  function showDiscs() { // puts everything straight where it belongs
    views = (g ? g.discs : laid ??= Array.from({ length: EACH * 2 }, (_, i) => waiting_(i))).map(d => ({ p: [...d.p], q: d.o, side: PART[d.s], seed: d.seed, glow: 0 })); held = -1; heap(); Table3D.setSlide(0); Table3D.setPieces(views);
  }
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  // Moves disc `i` somewhere, going up before it goes along, or along before it goes down. A later job for the same disc takes over.
  function carry(i, to, o, ms) {
    const v = views[i], p = v.p, q = v.q, job = v.job = {}, up = to[1] >= p[1], far = Math.abs(to[1] - p[1]) > 1; v.over = true;
    return Table3D.animate(ms, t => {
      if (v.job !== job) return; const soon = far ? smooth(t * 1.5) : smooth(t), late = far ? smooth((t - 0.3) / 0.7) : smooth(t), along = up ? late : soon, high = up ? soon : late;
      v.p = [p[0] + (to[0] - p[0]) * along, p[1] + (to[1] - p[1]) * high, p[2] + (to[2] - p[2]) * along]; v.q = t < 1 ? Q.slerp(q, o, smooth(t * 1.2)) : o;
    });
  }
  // Lets go of disc `i` so it drops to height `to`, bouncing a little. `hit` is called each time it lands, with how hard.
  function drop(i, to, bounce, hit) {
    const v = views[i], [x, from, z] = v.p, q = v.q, job = v.job = {}, turn = rand(-0.5, 0.5), legs = []; let at = Math.sqrt(2 * Math.max(0.001, from - to) / G), speed = at * G, n = 0; const first = at;
    for (; bounce && speed * bounce > 0.7 && legs.length < 3;) { speed *= bounce; legs.push([at, speed]); at += 2 * speed / G; bounce *= 0.8; }
    const lands = [first, ...legs.slice(1).map(l => l[0])], total = at + 0.001;
    return Table3D.animate(total * 1000, t => {
      if (v.job !== job) return; const s = t * total, leg = legs.findLast(l => s >= l[0]), u = leg ? s - leg[0] : 0;
      v.p = [x, t >= 1 ? to : s < first ? from - G * s * s / 2 : to + (leg ? Math.max(0, leg[1] * u - G * u * u / 2) : 0), z]; v.q = Q.mul(Q.axis(0, 0, 1, turn * Math.min(1, s / first)), q);
      while (n < lands.length && s >= lands[n]) { hit?.(n ? 0.25 / n : Math.min(1, first * 1.9)); n++; }
    });
  }

  // ---- the disc you're about to play waits above the column you point at ----
  function hold(c, lift) { // lift: it's being picked up from its pile
    if (!canPlay() || drag?.live || set.fourPick && held < 0 && !lift) return; const i = nextOf(g.turn); if (i < 0) return; // there may be nothing in your hand yet
    if (held === i && hover === c) return;
    const from = held === i ? 130 : 360; hover = c; held = i; note = ''; carry(i, above(c), standing(g.discs[i].seed), from); showHints();
  }
  function putDown(quiet) { // back on its pile
    const i = held; held = hover = -1; showHints(); if (i < 0 || !g || g.discs[i].sq >= 0) return Promise.resolve();
    const d = g.discs[i]; return carry(i, d.p, d.o, 360).then(() => { if (held !== i && g?.discs[i] === d && d.sq < 0) { heap(); if (!quiet) click(d.s, 0.16, d.p[0], made(d.s).sound); } });
  }

  // ---- a move ----
  async function makeMove(c) {
    busy = true; const here = ++run, side = g.turn, human = !isCpu(side), i = nextOf(side), b = board(), sq = FourRules.landing(b, c); if (held >= 0 && held !== i) putDown(true); hover = -1;
    // Everything is settled and saved first, so closing the game partway through can't undo a move.
    Online.did(g, idOf(side), ['move', c]); const before = human && set.undoFour && !g.net ? JSON.stringify({ discs: g.discs, turn: g.turn, n: g.n }) : null;
    const turned = standing(g.discs[i].seed); Object.assign(g.discs[i], { sq, p: spot(sq), o: turned });
    const after = FourRules.play(b, c, side), line = FourRules.four(after); g.turn = -side; g.n++; if (before) g.undo = before; else if (human) delete g.undo;
    const result = line ? { winner: side, how: describe(line) } : g.n === 42 ? { winner: 0, how: 'The grid is full, and nobody has four in a row.' } : null;
    if (result) record(result); save(); note = ''; showHints(); refresh(side);

    const v = views[i], to = above(c), near = Math.hypot(v.p[0] - to[0], v.p[1] - to[1], v.p[2]); held = -1;
    if (near > 0.01) await carry(i, to, turned, near > 2 ? 520 : 60 + near * 90); // it's usually there already
    if (here !== run) return; v.p = to; await drop(i, spot(sq)[1], 0.24, power => click(side, 0.15 + 0.5 * power, to[0]));
    if (here !== run) return; v.p = g?.discs[i]?.p || v.p; await wait(90); if (here !== run) return;
    if (result) return finish(result, line);
    busy = false; refresh(); computerTurn();
  }

  // ---- how it ends ----
  function describe({ side, lines }) {
    const [a, b] = lines[0], way = Math.abs(b - a) === 1 ? 'across' : Math.abs(b - a) === 7 ? 'straight up' : 'diagonally', n = new Set(lines.flat()).size;
    return `${nameOf(side)} has ${lines.length > 1 && n > 5 ? `${lines.length} lines of four at once` : `four in a row, ${way}`}.`;
  }
  function record(r) {
    data.games.push({ date: Date.now(), ids: [...g.ids], winner: r.winner, moves: g.n, ...(r.resigned ? { resigned: 1 } : {}) });
    data.current = null; delete g.undo;
  }
  async function finish(r, line) {
    const here = run; over = true; note = ''; refresh();
    if (line) { // the four that did it light up
      const won = line.squares.map(sq => views[g.discs.findIndex(d => d.sq === sq)]).filter(Boolean);
      await Table3D.animate(calm.matches ? 500 : 1300, t => { for (const v of won) v.glow = calm.matches ? 0.8 : t < 1 ? 0.9 * (0.5 - 0.5 * Math.cos(t * 5 * Math.PI)) : 0.8; }); if (here !== run) return;
    }
    busy = false;
    $('overTitle').textContent = r.winner ? `${nameOf(r.winner)} wins` : 'It’s a draw'; $('overNote').textContent = r.how;
    const used = s => g.discs.filter(d => d.s === s && d.sq >= 0).length;
    $('overList').replaceChildren(...(r.winner === -1 ? [-1, 1] : [1, -1]).map(s => el('li', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }), el('span', { className: 'flag plainFlag', textContent: `${used(s)} disc${used(s) === 1 ? '' : 's'} played` }))));
    Sound.win(); if (r.winner && (!isCpu(r.winner) || isCpu(1) && isCpu(-1))) confetti(220);
    $('overDialog').showModal(); refresh();
  }

  // ---- the computer's turn ----
  async function computerTurn() {
    const mine = run, game = g, here = () => active && mine === run && g === game && !over && isCpu(g.turn);
    if (!g || over || !isCpu(g.turn)) return;
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(80); return here(); };
    if (g.net) return Online.turn(g, () => pause(0), { move: c => FourRules.moves(board()).includes(c) && makeMove(c), resign: () => resign(g.turn) });
    const thinking = FourRules.ponder(board(), g.turn, levelOf(player(idOf(g.turn))));
    if (!await pause(800)) return;
    const got = await thinking; if (await pause(0) && got) makeMove(got.move);
  }

  // ---- clicking and dragging ----
  function choose(c) {
    if (!canPlay()) return; if (set.fourPick && held < 0) { note = 'Pick up a disc from your pile first.'; return refresh(); }
    if (FourRules.moves(board()).includes(c)) return makeMove(c);
    note = 'That column is full.'; refresh();
  }
  function grab(e) { if (!e.button && !drag && canPlay()) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false }; }
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    if (!canPlay()) { drag = null; return; }
    const i = nextOf(g.turn); note = ''; held = hover = -1;
    Object.assign(drag, { live: true, i, base: views[i].q, to: standing(g.discs[i].seed), t: 0 });
    views[i].job = {}; views[i].glow = 0; views[i].over = true; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  const EDGE = FOUR.hx + FOUR.post + FOUR.r + 0.06;
  const aimed = d => Table3D.fromScreenUp(d.x, d.y, 0), under = d => { const x = aimed(d)[0], c = Math.round(x / FOUR.across + 3); return Math.abs(x) < FOUR.hx + FOUR.post ? Math.max(0, Math.min(6, c)) : -1; }; // the column it would go down
  function follow(now, before, d) { // each frame, the disc catches up with the pointer, going over the grid and not through it
    if (drag !== d) return;
    const dt = Math.min(0.05, (now - before) / 1000), v = views[d.i], c = under(d), near = 1 - Math.exp(-dt * 26); let [x, y] = aimed(d); d.t = Math.min(1, d.t + dt * 5);
    x = Math.max(-7.5, Math.min(7.5, x)); const inside = Math.abs(x) < EDGE, high = v.p[1] > OVER - 0.12; y = inside ? Math.max(OVER, Math.min(OVER + 0.5, y)) : Math.max(TABLE_Y + FOUR.r + 0.05, Math.min(OVER + 0.5, y));
    if (c >= 0) x += (FOUR.x(c) - x) * 0.6; if (inside && !high && Math.abs(v.p[0]) > EDGE - 0.01) x = Math.sign(v.p[0]) * EDGE; else if (!inside && Math.abs(v.p[0]) < EDGE - 0.01) y = Math.max(y, OVER);
    v.p = [v.p[0] + (x - v.p[0]) * near, v.p[1] + (y - v.p[1]) * near, v.p[2] + (0 - v.p[2]) * near]; v.q = Q.slerp(d.base, d.to, d.t);
    if (c !== hover) { hover = c; showHints(); }
    Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return;
    const d = drag; drag = null; document.body.classList.remove('dragging'); if (!d.live) return;
    if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; }
    const c = cancelled ? -1 : under(d), ok = canPlay() && c >= 0 && FourRules.moves(board()).includes(c); hover = -1; held = d.i;
    if (ok) return makeMove(c);
    if (c >= 0) note = 'That column is full.'; putDown(); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));

  const buttons = [0, 1, 2, 3, 4, 5, 6].map(c => {
    const b = el('button', { type: 'button', hidden: true, onclick: () => choose(c), onfocus: () => { if (b.matches(':focus-visible')) hold(c); } });
    const leave = async () => { await wait(70); if (held >= 0 && !set.fourPick && !buttons.some(x => x.matches(':hover, :focus-visible')) && canPlay() && !drag) putDown(); };
    b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hold(c); }); b.addEventListener('pointerleave', leave); b.addEventListener('blur', leave);
    $('squares').append(b); return b;
  });
  const pile = el('button', { type: 'button', hidden: true, tabIndex: -1, onclick: () => { if (!canPlay() || drag) return; if (!set.fourPick) note = 'Drag it over a column, or just click the column.'; else { note = ''; if (held >= 0) putDown(); else hold(g.turn === 1 ? 0 : 6, true); } refresh(); } });
  const glow = v => { const i = g && canPlay() ? nextOf(g.turn) : -1; if (views[i]) { views[i].glow = v; Table3D.redraw(); } };
  pile.addEventListener('pointerdown', grab); pile.addEventListener('pointerenter', () => { if (!drag) glow(0.8); }); pile.addEventListener('pointerleave', () => { if (!drag) glow(0); });
  $('squares').append(pile);

  function over_(n, pts, z) { // lays a button over a shape on the screen
    const l = Math.min(...pts.map(p => p[0])), t = Math.min(...pts.map(p => p[1])), r = Math.max(...pts.map(p => p[0])), d = Math.max(...pts.map(p => p[1]));
    Object.assign(n.style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: d - t + 'px', zIndex: z, clipPath: `polygon(${pts.map(p => `${(p[0] - l).toFixed(1)}px ${(p[1] - t).toFixed(1)}px`).join()})` });
  }
  function placeButtons() { // invisible, over each column and the next disc in the pile
    const on = canPlay(), b = on && board();
    buttons.forEach((n, c) => {
      n.hidden = !on; if (n.hidden) return; const x = FOUR.x(c), l = x - (c ? 0.5 : 0.6), r = x + (c < 6 ? 0.5 : 0.6);
      over_(n, [[l, FOUR.under], [r, FOUR.under], [r, OVER + 0.5], [l, OVER + 0.5]].map(([a, y]) => Table3D.toScreen([a, y, 0.2])), 100);
      const full = [0, 1, 2, 3, 4, 5].filter(k => b[k * 7 + c]).length; n.setAttribute('aria-label', `Column ${c + 1}, ${full === 6 ? 'full' : full ? `${full} disc${full > 1 ? 's' : ''} in it` : 'empty'}`);
    });
    const i = on ? nextOf(g.turn) : -1; pile.hidden = i < 0; if (i < 0) return; pile.tabIndex = set.fourPick ? 0 : -1; if (set.fourPick) { pile.removeAttribute('aria-hidden'); pile.setAttribute('aria-label', held >= 0 ? 'Put the disc back on your pile' : 'Pick up a disc'); } else pile.setAttribute('aria-hidden', 'true');
    const p = g.discs[i].p, r = FOUR.r + 0.06; over_(pile, Array.from({ length: 12 }, (_, k) => k * Math.PI / 6).map(a => Table3D.toScreen([p[0] + Math.cos(a) * r, p[1] + (Math.sin(a) > 0 ? -FOUR.h : FOUR.h), p[2] + Math.sin(a) * r])), 101);
  }
  function showHints() { // the place it would land in
    if (!active) return; const sq = set.fourHint && hover >= 0 && canPlay() ? FourRules.landing(board(), hover) : -1;
    Table3D.setHints(sq < 0 ? [] : [spot(sq).slice(0, 2)]);
  }

  // ---- the slip of paper, messages and buttons ----
  const counter = side => disc(made(side).hex);
  function disc(c) { // a small picture of a disc
    const t = document.createElement('template');
    t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.8" fill="${c}" stroke="#0008" stroke-width=".7"/><circle cx="10" cy="10" r="6.3" fill="none" stroke="#0004" stroke-width="1"/><circle cx="10" cy="10.5" r="6.3" fill="none" stroke="#fff5" stroke-width=".6"/><path d="M3 7.6a7.4 7.4 0 0 1 14 0" fill="none" stroke="#fff7" stroke-width=".9" stroke-linecap="round"/></svg>`;
    return t.content.firstChild;
  }
  function refresh(turn = g?.turn) { // while a move's being made, the slip still shows whose it is
    if (!active) return;
    if (!g) $('sheet').replaceChildren();
    else $('sheet').replaceChildren(el('table', { className: 'slip' },
      el('thead', {}, el('tr', {}, el('th', { textContent: 'Player', scope: 'col' }), el('th', { textContent: 'Left', scope: 'col', title: 'Discs left to play' }))),
      el('tbody', {}, ...[1, -1].map(s => { const n = g.discs.filter(d => d.s === s && d.sq < 0).length;
        return el('tr', { className: !over && s === turn ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counter(s), el('span', { className: 'name', textContent: nameOf(s) }))), el('td', {}, Hand.number(n, 'fr' + idOf(s) + n)));
      }))));
    app.usePaper();
    const done = !!g && over && !busy;
    $('fourAgain').hidden = !!g && !done; $('fourAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('four', done);
    $('fourUndo').hidden = !g || over || busy || !g.undo; $('fourResign').hidden = !g || over || !g.n || isCpu(1) && isCpu(-1); $('fourResign').disabled = !canPlay();
    $('status').textContent = message(); showHints(); if (!app.fits()) placeButtons();
    if (canPlay() && held < 0 && !drag) { const c = buttons.findIndex(b => b.matches(':hover, :focus-visible')); if (c >= 0 && matchMedia('(hover: hover)').matches && !document.querySelector('dialog[open]')) { const n = note; hold(c); note = n; } } // still pointing at a column when the turn comes round
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.';
    if (over) return busy ? '' : 'Game over.';
    if (busy) return note;
    if (isCpu(g.turn)) return `${nameOf(g.turn)} is thinking…`;
    return note || (drag?.live ? 'Let go over a column.' : set.fourPick && held >= 0 ? 'Click the column you want it to go down.' : set.fourPick ? `${nameOf(g.turn)}, it’s your turn. Pick up a disc from your pile.` : `${nameOf(g.turn)}, it’s your turn.`);
  }

  $('fourUndo').onclick = async () => {
    if (!g || over || busy || !g.undo) return;
    const here = ++run; busy = true; note = ''; if (held >= 0) putDown(true); refresh();
    const was = g.discs; Object.assign(g, JSON.parse(g.undo)); delete g.undo; save();
    const back = g.discs.map((d, i) => i).filter(i => was[i].sq !== g.discs[i].sq).sort((a, b) => was[b].sq - was[a].sq); // the top ones first
    await Promise.all(back.map((i, k) => wait(k * 170).then(async () => { const d = g?.discs[i]; if (here !== run || !d) return; const up = [views[i].p[0], OVER, 0]; await carry(i, up, views[i].q, 160 + (OVER - views[i].p[1]) * 60); if (here === run) await carry(i, d.p, d.o, 460); if (here === run) click(d.s, 0.25, d.p[0], made(d.s).sound); })));
    if (here !== run) return; heap(); busy = false; refresh(); computerTurn();
  };
  function resign(side) { Online.did(g, idOf(side), ['resign']); run++; putDown(true); const r = { winner: -side, how: `${nameOf(side)} resigned.`, resigned: true }; record(r); save(); finish(r); }
  $('fourResign').onclick = async () => {
    if (!canPlay()) return; const side = g.turn;
    if (!await ask('Resign this game?', `${nameOf(-side)} wins.`, 'Resign') || !canPlay() || g.turn !== side) return;
    resign(side);
  };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids, set.fourTurns ? -g.first : g.first); };
  $('fourAgain').onclick = again;
  addEventListener('keydown', e => {
    if (!active || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && drag?.live) letGo(null, true);
    if (/^[1-7]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) choose(e.key - 1); // the columns, from the left
  });

  // ---- starting ----
  async function start(ids, first = 1) {
    if (Online.far(ids) && !await Online.agree('four', ids)) return; 
    const here = ++run, old = views, last = g || laid && { discs: laid }; laid = null; over = false; note = ''; held = hover = -1; busy = true;
    g = data.current = { ids: [...ids], first, turn: first, n: 0, discs: [], sheet: 1 + Math.floor(Math.random() * 1e6) };
    Online.begun('four', g, { first: v => v === 1 || v === -1, turn: v => v === g.first });
    g.discs = Array.from({ length: EACH * 2 }, (_, i) => {
      const s = i < EACH ? 1 : -1, slot = i % EACH, was = last?.discs[i]; if (was && was.sq < 0 && was.slot === slot) return { ...was }; // still where it was
      return waiting_(i);
    });
    data.lineup = [...ids]; save(); showDiscs(); refresh(); app.layout();
    if (!calm.matches) {
      if (!old.length) { // the first time, they're brought to the table
        views.forEach((v, i) => { const p = g.discs[i].p; v.p = [Math.sign(p[0]) * 15, p[1] + 1, p[2]]; });
        await Promise.all(views.map((v, i) => { const d = g.discs[i]; return wait((i % EACH) * 34).then(() => here === run && carry(i, d.p, d.o, 520)).then(() => { if (here === run && i % 2) click(d.s, rand(0.10, 0.20), d.p[0], made(d.s).sound); }); }));
      } else { // after that, the bar at the bottom slides out and they all drop through, to be stacked up again
        views.forEach((v, i) => { if (old[i]) { v.p = [...old[i].p]; v.q = old[i].q; } });
        const inside = views.map((v, i) => i).filter(i => last?.discs[i]?.sq >= 0);
        if (inside.length) {
          Sound.piece(LOOKS.stand[look.stand].sound, LOOKS.grid[look.grid].sound, 0.35, 5); await Table3D.animate(240, t => Table3D.setSlide(0.42 * smooth(t))); if (here !== run) return;
          inside.sort((a, b) => views[a].p[1] - views[b].p[1]);
          await Promise.all(inside.map(async (i, k) => {
            const v = views[i], d = g.discs[i], floor = TABLE_Y + FOUR.r * 0.9; await drop(i, floor, 0, k % 2 ? null : p => onTable(d.s, 0.10 + 0.25 * p, v.p[0])); if (here !== run) return;
            const lie = [v.p[0] + rand(-0.25, 0.25), TABLE_Y + FOUR.h * rand(1, 4), rand(0.3, 1.5)]; await carry(i, lie, lying(rand(0, 6)), 190); if (here !== run) return; // out it comes, and falls over
            await wait(160 + d.slot * 26); if (here !== run) return; const up = [(lie[0] + d.p[0]) / 2, 0.9, 1.9]; await carry(i, up, d.o, 200); if (here !== run) return; // round the front of the post
            await carry(i, d.p, d.o, 240); if (here === run && k % 2) click(d.s, rand(0.12, 0.22), d.p[0], made(d.s).sound);
          })); if (here !== run) return;
          Sound.piece(LOOKS.stand[look.stand].sound, LOOKS.grid[look.grid].sound, 0.3, 5); await Table3D.animate(200, t => Table3D.setSlide(0.42 * (1 - smooth(t))));
        }
        await Promise.all(views.map((v, i) => g.discs[i].p.some((x, k) => Math.abs(x - v.p[k]) > 0.01) && here === run ? carry(i, g.discs[i].p, g.discs[i].o, 300) : 0)); // one that was still being held
      }
    }
    if (here !== run) return; heap(); Table3D.redraw(); busy = false; refresh(); computerTurn();
  }
  function show() { active = true; run++; busy = false; drag = null; note = ''; showDiscs(); refresh(); computerTurn(); }
  function hide() { active = false; run++; drag = null; held = hover = -1; for (const b of [...buttons, pile]) b.hidden = true; Table3D.setHints([]); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    if (!kept) data.games = data.games.filter(x => !x.ids.includes(id)); data.lineup = data.lineup.filter(x => x !== id);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) show(); else views = []; }
  }

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.winner && x.ids[x.winner === 1 ? 0 : 1] === id, discsIn = x => Math.ceil(x.moves / 2);
  function summary(id) { const list = played(id); return list.length ? `Won ${list.filter(x => wonBy(x, id)).length} of ${list.length}` : 'No games yet'; }
  function results(table, cell, name, day) {
    if (!data.games.length) return [el('p', { className: 'note', textContent: 'No finished games yet. Results appear here at the end of each game.' })];
    const people = everyone().map(p => {
      const list = played(p.id), won = list.filter(x => wonBy(x, p.id)), drawn = list.filter(x => !x.winner).length, quick = won.filter(x => !x.resigned).map(discsIn);
      return { p, n: list.length, won: won.length, drawn, lost: list.length - won.length - drawn, quick: quick.length ? `${Math.min(...quick)} discs` : '–' };
    }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = (x, i) => el('td', { className: 'l name' }, el('span', { className: wonBy(x, x.ids[i]) ? 'won' : '', textContent: player(x.ids[i]).name }));
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Won'], ['Drawn'], ['Lost'], ['Won %'], ['Quickest win']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'fw' + x.p.id), 'pts'), ...[x.drawn, x.lost, Math.round(x.won / x.n * 100), x.quick].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }),
      table([['Players', 1], ['', 1], ['Result', 1], ['Discs played'], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x, 0), who(x, 1), cell(x.winner ? `${player(x.ids[x.winner === 1 ? 0 : 1]).name} won${x.resigned ? ' (resigned)' : ''}` : 'Draw', 'l'), cell(String(x.moves)), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${nameOf(1)} and ${nameOf(-1)}, move ${g.n + 1}` : '2 players, people or computers';

  // What comes down when somebody wins: see bits.js.
  const bits = () => ['ones', 'twos'].map(p => [Bits.disc({ r: 0.55, d: 0.18, front: LOOKS[p][look[p]].hex, rings: [0.78], dish: 0.78 })]);

  return { bits, name: '4 In Line', proper: true, noun: 'discs', parts: ['ones', 'twos'], places: ['First', 'Second'], get sides() { return [made(1).name, made(-1).name]; }, beside: true, rim: 'stand', rules: 'fourRules', corner: [FOUR.hx + FOUR.post, FOUR.top, 0],
    data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
