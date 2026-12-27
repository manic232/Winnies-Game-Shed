// A game of Peg Solitaire: the pegs in the board and the ones lying beside it, and the results. It's the one game here for one player.
// The boards and rules are in peg-rules.js and the shapes in pegboard.js. `app` holds what main.js shares with every game.
const Pegs = app => {
  const { $, el, wait, store, save, everyone, player, ask, look, confetti, calm, shapeTo, erase, noGames, tally } = app;
  const data = store.peg, set = store.settings, { BOARDS } = PegRules; // data: { games, lineup, current }
  const rand = (a, b) => a + Math.random() * (b - a), round = v => v.map(x => Math.round(x * 1e4) / 1e4), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const LIFT = 0.62; // how far a peg is picked up

  // ids: [who's playing]; board: its name; middle: whether the last peg has to end up in the circled hole; n: jumps made so far;
  // pegs: each as { at: its hole, or -1 once it's been taken out, slot: how many were taken before it, p, o: where it is and how it's turned, seed };
  // past: every jump so far as [from, over, to], if it's a game that allows undoing.
  if (data.current && data.current.pegs.length !== BOARDS[data.current.board]?.count - 1) data.current = null; // the board's a different shape now, so there's nothing to go back to
  let g = data.current, over = false, busy = false, active = false;
  const piles = { 1: null, [-1]: null }; // a throw that's still going on each side of the board, 1 being the right
  let views = [], sel = -1, drag = null, note = '', run = 0; // views: what's drawn, in the same order as g.pegs; sel: the peg that's picked up

  const plan = () => Pegboard.plan(g ? g.board : boardName()), boardName = () => BOARDS[set.pegBoard] ? set.pegBoard : 'classic';
  const filled = () => { const b = BOARDS[g.board].holes.map(() => false); for (const p of g.pegs) if (p.at >= 0) b[p.at] = true; return b; };
  const moves = () => PegRules.moves(g.board, filled()), pegIn = hole => g.pegs.findIndex(p => p.at === hole), left = () => g.pegs.filter(p => p.at >= 0).length;
  const canPlay = () => active && g && !over && !busy, inPlay = () => !!(g && !over && g.n > 0);
  const pegsLeft = n => `${n} peg${n === 1 ? '' : 's'} left`;

  // ---- where things go ----
  const seat = hole => { const [x, z] = plan().holes[hole]; return round([x, PEG.top, z]); }, upright = a => round(Q.axis(0, 1, 0, a));
  const lying = side => g.pegs.map((_, i) => i).filter(i => g.pegs[i].at < 0 && Math.sign(g.pegs[i].p[0]) === side), soft = () => LOOKS.table[look.table].sound === 'felt', spot = i => ({ p: g.pegs[i].p, q: g.pegs[i].o });
  const sound = part => LOOKS[part][look[part]].sound, click = (power, x, on = sound('pegboard')) => Sound.piece(sound('pegs'), on, power, x), onTable = (power, x) => click(power, x, LOOKS.table[look.table].sound);

  let laid = null; // until there's a game to play, it's set out ready for one, as { board, pegs }
  const fill = name => { const b = BOARDS[name], free = b.holes.map((_, i) => i).filter(i => i !== b.start); return { board: name, pegs: free.map((at, i) => ({ at, p: seat(at), o: upright(rand(0, 6.28)), seed: i + 1 })) }; };
  function showPegs() { // puts everything straight where it belongs
    if (!g && laid?.board !== boardName()) laid = fill(boardName()); sel = -1; views = (g || laid).pegs.map(p => ({ p: [...p.p], q: p.o, side: 'pegs', kind: 1, off: p.at < 0, seed: p.seed, glow: 0 }));
    Table3D.setPegs({ name: g ? g.board : boardName(), ring: g?.middle ? BOARDS[g.board].end : -1, marks: [] }); Table3D.setPieces(views);
  }
  // Moves peg `i`: straight up out of its hole, across, and down. `high` is how far up it goes. A later job for the same peg takes over.
  function carry(i, to, o, ms, high = PEG.top + LIFT + 0.18) {
    const v = views[i], p = v.p, q = v.q, job = v.job = {}; high = Math.max(high, p[1], to[1]);
    return Table3D.animate(ms, t => {
      if (v.job !== job) return; const up = smooth(t / 0.34), along = smooth((t - 0.20) / 0.56), down = smooth((t - 0.66) / 0.34);
      v.p = [p[0] + (to[0] - p[0]) * along, t < 0.66 ? p[1] + (high - p[1]) * up : high + (to[1] - high) * down, p[2] + (to[2] - p[2]) * along]; v.q = t < 1 ? Q.slerp(q, o, along) : o;
    });
  }

  // ---- picking a peg up and putting it back ----
  function pick(hole) {
    const i = pegIn(hole), v = views[i]; if (i < 0) return; if (sel >= 0 && sel !== hole) putBack();
    sel = hole; note = ''; const p = v.p, [x, , z] = seat(hole), job = v.job = {}; click(0.12, x);
    Table3D.animate(150, t => { if (v.job === job) { v.p = [p[0] + (x - p[0]) * t, p[1] + (PEG.top + LIFT * 0.55 - p[1]) * smooth(t), p[2] + (z - p[2]) * t]; } }); refresh();
  }
  function putBack() {
    const i = sel < 0 ? -1 : pegIn(sel); sel = -1; if (i < 0) return; const v = views[i], to = g.pegs[i].p;
    const far = Math.hypot(v.p[0] - to[0], v.p[2] - to[2]) > 0.3; if (far) return carry(i, to, g.pegs[i].o, 320).then(() => { if (g?.pegs[i]?.p === to) click(0.25, to[0]); });
    const p = v.p, job = v.job = {}; return Table3D.animate(130, t => { if (v.job === job) v.p = p.map((a, k) => a + (to[k] - a) * smooth(t)); }).then(() => { if (g?.pegs[i]?.p === to) click(0.22, to[0]); });
  }
  function choose(hole) { // a click on a hole, or on the peg in it
    if (!canPlay()) return;
    if (pegIn(hole) >= 0) {
      if (sel === hole) { putBack(); note = ''; return refresh(); }
      if (moves().some(m => m[0] === hole)) return pick(hole);
      putBack(); note = 'That peg has nowhere to jump.'; return refresh();
    }
    if (sel < 0) { note = 'Pick up a peg first, then click the hole it should jump to.'; return refresh(); }
    const m = moves().find(m => m[0] === sel && m[2] === hole); if (m) return jump(m);
    note = 'It has to jump over one peg, into an empty hole.'; refresh();
  }

  // ---- a jump ----
  async function jump(m) {
    busy = true; const here = ++run, [from, mid, to] = m, i = pegIn(from), j = pegIn(mid), dropped = !!drag?.live; sel = -1; note = '';
    // Everything is settled and saved first, so closing the game partway through can't undo a jump.
    const ready = [1, -1].filter(s => !piles[s]), n = s => lying(s).length + 1, side = ready.length === 1 ? ready[0] : Math.random() < n(-1) / (n(1) + n(-1)) ? 1 : -1, rest = lying(side); // two throws can't share a side at once
    const sim = PegToss.toss(g.board, { p: seat(mid), q: g.pegs[j].o }, rest.map(spot), side, soft()), end = sim ? sim.frames.at(-1) : [PegToss.gap(g.board, rest.map(spot), side)], slot = g.pegs.filter(p => p.at < 0).length;
    Object.assign(g.pegs[i], { at: to, p: seat(to) }); Object.assign(g.pegs[j], { at: -1, slot }); (sim ? [j, ...rest] : [j]).forEach((id, k) => Object.assign(g.pegs[id], { p: round(end[k].p), o: round(end[k].q) }));
    g.n++; if (set.undoPeg) (g.past ??= []).push(m); else delete g.past;
    const done = !moves().length; let result; if (done) result = record(); save(); refresh();
    const a = views[i], b = views[j], x = seat(to)[0], near = Math.hypot(a.p[0] - x, a.p[2] - seat(to)[2]) < 0.5;
    await carry(i, g.pegs[i].p, g.pegs[i].o, dropped || near ? 200 : 430, near ? a.p[1] : undefined); if (here !== run) return; click(0.42, x);
    await wait(60); await piles[side]; if (here !== run) return;
    b.off = true; b.job = {}; sweep(sim, [j, ...rest], side);
    if (done) { await Promise.all(Object.values(piles)); if (here === run) finish(result); return; }
    busy = false; refresh();
  }
  function sweep(sim, ids, side) { // shows a throw. ids: the pegs in it, in the same order
    const drawn = views, pegs = g.pegs, j = ids[0], last = sim ? sim.frames.length - 1 : 0; if (sim) Sound.clatter(sim.hits, sound('pegs'));
    const going = sim ? Table3D.animate(sim.duration * 1000, t => {
      const f = t * last, a = Math.floor(f), b = Math.min(last, a + 1), u = f - a;
      ids.forEach((id, i) => { const A = sim.frames[a][i], B = sim.frames[b][i], v = drawn[id]; if (pegs[id].at >= 0) return; v.p = A.p.map((x, k) => x + (B.p[k] - x) * u); v.q = Q.slerp(A.q, B.q, u); });
    }) : carry(j, pegs[j].p, pegs[j].o, 460).then(() => onTable(0.22, pegs[j].p[0]));
    return piles[side] = going.then(() => { piles[side] = null; });
  }

  // ---- how it ends ----
  const solved = x => x.left === 1 && (!x.middle || !!x.hit);
  function record(gave) {
    const r = { date: Date.now(), ids: [...g.ids], board: g.board, left: left(), ...(g.middle ? { middle: 1 } : {}), ...(pegIn(BOARDS[g.board].end) >= 0 ? { hit: 1 } : {}), ...(gave ? { gave: 1 } : {}), ...Hints.kept(g) };
    data.games.push(r); data.current = null; delete g.past; return r;
  }
  async function finish(r) {
    const here = run, won = solved(r), name = BOARDS[r.board].name, best = bestOn(r.ids[0], r.board, data.games.filter(x => x !== r)); over = true; note = ''; busy = true; refresh();
    if (won) { const v = views[pegIn(g.pegs.find(p => p.at >= 0).at)]; await Table3D.animate(calm.matches ? 400 : 1200, t => { v.glow = calm.matches ? 0.8 : t < 1 ? 0.9 * (0.5 - 0.5 * Math.cos(t * 5 * Math.PI)) : 0.8; }); } else await wait(350);
    if (here !== run) return; busy = false;
    $('overTitle').textContent = won ? 'Solved!' : pegsLeft(r.left);
    $('overNote').textContent = r.gave ? `${player(r.ids[0]).name} gave up.` : won ? (r.middle ? 'One peg left, in the circled hole. Perfect!' : 'One peg left. Well done!')
      : r.left === 1 ? 'One peg left, but not in the circled hole. So close!' : r.left === 2 ? 'No more jumps. So close!' : r.left < 5 ? 'No more jumps. That’s a good try.' : 'No more jumps.'; $('overNote').textContent += Hints.note(r, player);
    const row = (text, flag) => el('li', {}, counter(), el('span', { className: 'name', textContent: text }), el('span', { className: 'flag plainFlag', textContent: flag }));
    $('overList').replaceChildren(row(player(r.ids[0]).name, pegsLeft(r.left)), ...(best ? [row(`Best on ${name} before`, pegsLeft(best))] : []));
    if (won) { Sound.win(); confetti(220); } $('overDialog').showModal(); refresh();
  }

  // ---- dragging ----
  function grab(e, hole) { if (!e.button && !drag && canPlay() && pegIn(hole) >= 0 && moves().some(m => m[0] === hole)) drag = { id: e.pointerId, hole, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false }; }
  const HELD = PEG.top + LIFT, aimed = d => Table3D.fromScreen(d.x + d.off[0], d.y + d.off[1], HELD);
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    if (!canPlay()) { drag = null; return; }
    if (sel >= 0 && sel !== drag.hole) putBack(); sel = drag.hole; note = '';
    const i = pegIn(sel), s = seat(sel), [x, y] = Table3D.toScreen([s[0], HELD, s[2]]), grip = Table3D.toScreen(s); Object.assign(drag, { live: true, i, off: [x - (grip[0] + drag.sx) / 2, y - (grip[1] + drag.sy) / 2] }); // halfway between the pointer and where the peg was taken hold of
    views[i].job = {}; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  function under(d) { // the hole it would go in, if it can
    const [x, z] = aimed(d), list = moves().filter(m => m[0] === d.hole).map(m => ({ m, far: Math.hypot(plan().holes[m[2]][0] - x, plan().holes[m[2]][1] - z) })).sort((a, b) => a.far - b.far)[0]; return list && list.far < 0.62 ? list.m : null;
  }
  function follow(now, before, d) { // each frame, the peg catches up with the pointer, and is drawn towards a hole it can go in
    if (drag !== d) return;
    const dt = Math.min(0.05, (now - before) / 1000), v = views[d.i], near = 1 - Math.exp(-dt * 26), m = under(d); let [x, z] = aimed(d); if (m) { const h = plan().holes[m[2]]; x += (h[0] - x) * 0.6; z += (h[1] - z) * 0.6; }
    [x, z] = Table3D.onCloth([x, z]); v.p = [v.p[0] + (x - v.p[0]) * near, v.p[1] + (HELD - v.p[1]) * near, v.p[2] + (z - v.p[2]) * near];
    Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  let dropped = 0; // when a drag last ended, so the click that follows it is ignored
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return;
    const d = drag; document.body.classList.remove('dragging'); if (!d.live) { drag = null; return; }
    if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; } dropped = performance.now();
    const m = cancelled || !canPlay() ? null : under(d), [x, z] = aimed(d), home = plan().holes[d.hole]; if (m) { jump(m); drag = null; return; }
    drag = null; if (!cancelled && Math.hypot(x - home[0], z - home[1]) > 0.6) note = 'It has to jump over one peg, into an empty hole.'; putBack(); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (drag?.live) letGo(null, true); else if (sel >= 0) { putBack(); note = ''; refresh(); } } });

  // ---- an invisible button over every hole ----
  let hover = -1;
  const buttons = Array.from({ length: Math.max(...Object.values(BOARDS).map(b => b.count)) }, (_, i) => {
    const b = el('button', { type: 'button', hidden: true, onclick: () => { if (performance.now() - dropped > 80) choose(i); } });
    b.addEventListener('pointerdown', e => grab(e, i)); b.addEventListener('pointerenter', () => { hover = i; light(); }); b.addEventListener('pointerleave', () => { if (hover === i) { hover = -1; light(); } });
    b.addEventListener('focus', light); b.addEventListener('blur', light); $('squares').append(b); return b;
  });
  const clue = Hints.of(app, { key: 'pegClue', game: () => over ? null : g, who: () => g.ids[0], can: canPlay, at: () => filled().map(Number).join(''), none: 'I can’t see a way to finish from here, though there may be one.', clear: () => { note = ''; }, refresh,
    find: async () => { const got = await PegRules.solve(g.board, filled(), g.middle); return got?.lost ? { word: `There’s no way to finish with one peg from here.${g.past?.length ? ' You could undo some of it, or see how few you can leave.' : ' See how few you can leave.'}` } : got && { from: got.move[0], to: got.move[2], word: 'Try the peg that’s lit up. Jump it into the marked hole.' }; } });
  function light() { // the peg you're pointing at, and the ones that can jump if those are being shown
    if (!g || !active || over) return; const on = canPlay(), can = on && set.pegMoves ? new Set(moves().map(m => m[0])) : null, f = buttons.findIndex(b => b.matches(':focus-visible'));
    g.pegs.forEach((p, i) => { if (views[i]) views[i].glow = !on || p.at < 0 ? 0 : p.at === sel ? 0.7 : p.at === hover || p.at === f ? 1 : can?.has(p.at) && sel < 0 ? 0.55 : 0; });
    const c = on && clue.now(); if (c && c.from >= 0 && (sel < 0 || sel === c.from)) { if (sel < 0) views[pegIn(c.from)].glow = 1; return Table3D.setPegs({ marks: [c.to] }); }
    Table3D.setPegs({ marks: on && sel >= 0 && set.pegMoves ? moves().filter(m => m[0] === sel).map(m => m[2]) : on && f >= 0 && sel >= 0 && pegIn(f) < 0 ? [f] : can && sel < 0 ? [...can] : [] }); // the ones that can jump have a bright ring round them too, as a peg lit up on its own is easy to miss
  }
  function placeButtons() {
    const on = canPlay(), b = on && filled(), spots = on ? plan().holes : [];
    buttons.forEach((n, i) => {
      n.hidden = !on || i >= spots.length; if (n.hidden) return; const [x, z] = spots[i], high = b[i] ? PEG.top + (i === sel ? LIFT * 0.55 : 0) + PEG.tall - PEG.head : PEG.top, r = b[i] ? PEG.head + 0.07 : 0.36;
      const pts = Array.from({ length: 12 }, (_, k) => k * Math.PI / 6).map(a => Table3D.toScreen([x + Math.cos(a) * r, high - (b[i] && Math.sin(a) > 0 ? 0.30 : 0), z + Math.sin(a) * r]));
      shapeTo(n, pts, b[i] ? 101 + i : 100);
      const row = plan().holes.findIndex(h => Math.abs(h[1] - z) < 0.01), rows = [...new Set(plan().holes.map(h => h[1].toFixed(2)))]; n.setAttribute('aria-label', `Row ${rows.indexOf(z.toFixed(2)) + 1}, hole ${i - row + 1}, ${b[i] ? i === sel ? 'peg, picked up' : 'peg' : 'empty'}${g.middle && i === BOARDS[g.board].end ? ', where the last peg should end' : ''}`);
    });
  }

  // ---- the slip of paper, messages and buttons ----
  const counter = () => disc(LOOKS.pegs[look.pegs].hex);
  function disc(c) { // a small picture of a peg
    const t = document.createElement('template');
    t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><path d="M8.300 9h3.400l.5 4h1.100v1.800h-1.700V19H8.400v-4.200H6.700V13h1.100z" fill="${c}" stroke="#0008" stroke-width=".7"/><circle cx="10" cy="6" r="5.200" fill="${c}" stroke="#0008" stroke-width=".7"/><path d="M6.400 4.900a3.900 3.900 0 0 1 3.200-2.800" fill="none" stroke="#fff8" stroke-width="1" stroke-linecap="round"/></svg>`;
    return t.content.firstChild;
  }
  // A little plan of a board: a dot for each hole, one of them empty, and a circle round the one to finish in.
  function picture(name, ring) {
    const b = BOARDS[name], xs = b.holes.map(p => p[0]), zs = b.holes.map(p => p[1]), hx = Math.max(...xs) + 0.75, hz = Math.max(...zs) + 0.75, w = Math.max(hx, hz * 1.45), t = document.createElement('template');
    t.innerHTML = `<svg viewBox="${-w} ${-w / 1.45} ${w * 2} ${w * 2 / 1.45}" aria-hidden="true">${b.holes.map(([x, z], i) => `<circle cx="${x.toFixed(2)}" cy="${z.toFixed(2)}" r=".31" class="${i === b.start ? 'gap' : ''}"/>${ring && i === b.end ? `<circle cx="${x.toFixed(2)}" cy="${z.toFixed(2)}" r=".46" class="ring"/>` : ''}`).join('')}</svg>`;
    return t.content.firstChild;
  }
  // What the New game window offers besides the player: which board, where to finish, and what the pegs are made of.
  function choices(made, then) {
    const tile = k => {
      const input = el('input', { type: 'radio', name: 'shape', value: k, checked: k === boardName(), onchange: () => { set.pegBoard = k; save(); if (!g && active) { showPegs(); app.layout(); } then(); } });
      return el('label', { title: `${BOARDS[k].count} holes` }, input, picture(k, set.pegMiddle), el('span', { textContent: BOARDS[k].name }));
    };
    const b = BOARDS[boardName()], box = el('input', { type: 'checkbox', name: 'shape-middle', value: 'on', checked: !!set.pegMiddle, onchange: () => { set.pegMiddle = box.checked; save(); then(); } });
    return [el('legend', { textContent: 'Board' }), el('div', { className: 'looks shapes' }, ...Object.keys(BOARDS).map(tile)),
      el('label', { className: 'setting' }, box, el('span', {}, el('b', { textContent: 'Finish in the circled hole' }), !set.pegMiddle ? 'The last peg has to end up in one particular hole, with a circle round it. When off, it can be anywhere.'
        : b.off ? `The last peg has to end up in the hole with a circle round it. On the ${b.name} board it can never be in the exact middle, so this is the closest there is.` : 'The last peg has to end up in the hole with a circle round it.')),
      el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: 'Pegs' })), ...made('pegs'))];
  }
  function refresh() {
    if (!active) return;
    if (!g) $('sheet').replaceChildren();
    else { const n = left(), best = bestOn(g.ids[0], g.board), num = (v, k) => el('td', {}, Hand.number(v, k));
      $('sheet').replaceChildren(el('table', { className: 'slip' },
        el('thead', {}, el('tr', {}, el('th', { textContent: BOARDS[g.board].name, scope: 'col' }), el('th', { textContent: 'Pegs', scope: 'col', title: 'Pegs left on the board' }))),
        el('tbody', {}, el('tr', { className: over ? '' : 'now' }, el('th', { scope: 'row' }, el('span', {}, counter(), el('span', { className: 'name', textContent: player(g.ids[0]).name }))), num(n, 'pg' + n)),
          ...(best ? [el('tr', {}, el('th', { scope: 'row' }, el('span', {}, el('span', { className: 'name', textContent: 'Best so far' }))), num(best, 'pb' + best))] : [])))); }
    app.usePaper();
    const done = !!g && over && !busy;
    $('pegAgain').hidden = !!g && !done; $('pegAgain').textContent = g ? 'Play again' : 'Choose a board'; app.whereNext('peg', done);
    $('pegUndo').hidden = !g || over || !g.past?.length; $('pegUndo').disabled = busy; $('pegGiveUp').hidden = !g || over || !g.n; $('pegGiveUp').disabled = !canPlay();
    clue.show(); $('status').textContent = message(); light(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing and a board to start.';
    if (over) return busy ? '' : 'Game over.';
    if (busy) return '';
    return note || clue.word() || (drag?.live ? 'Let go over an empty hole.' : sel >= 0 ? 'Now click the hole it should jump to.' : g.n ? `${pegsLeft(left())}.` : `${player(g.ids[0]).name}, pick a peg to jump with.`);
  }

  $('pegUndo').onclick = async () => {
    if (!canPlay() || !g.past?.length) return; if (sel >= 0) putBack();
    const here = ++run; busy = true; note = ''; refresh(); await Promise.all(Object.values(piles)); if (here !== run) return;
    const [from, mid, to] = g.past.pop(), i = pegIn(to), j = g.pegs.reduce((a, p, k) => p.at < 0 && (a < 0 || p.slot > g.pegs[a].slot) ? k : a, -1), was = spot(j), side = Math.sign(was.p[0]), rest = lying(side).filter(k => k !== j);
    Object.assign(g.pegs[i], { at: from, p: seat(from) }); Object.assign(g.pegs[j], { at: mid, p: seat(mid), o: upright(rand(0, 6.28)) }); delete g.pegs[j].slot; g.n--;
    const sim = PegToss.settle(g.board, rest.map(spot), side, soft(), was); if (sim) rest.forEach((id, k) => { const e = sim.frames.at(-1)[k]; Object.assign(g.pegs[id], { p: round(e.p), o: round(e.q) }); }); // any that were lying on it drop down
    save(); refresh();
    await carry(i, g.pegs[i].p, g.pegs[i].o, 360); if (here !== run) return; click(0.35, g.pegs[i].p[0]); const back = carry(j, g.pegs[j].p, g.pegs[j].o, 420); if (sim) sweep(sim, rest, side); await back; if (here !== run) return; views[j].off = false; click(0.35, g.pegs[j].p[0]); busy = false; refresh();
  };
  $('pegGiveUp').onclick = async () => {
    if (!canPlay()) return; if (!await ask('Give up this game?', `It goes in the results with ${pegsLeft(left())}.`, 'Give up') || !canPlay()) return;
    run++; putBack(); const r = record(true); save(); finish(r);
  };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids); };
  $('pegAgain').onclick = again;

  // ---- starting ----
  async function start(ids) {
    const here = ++run, old = views, last = g || laid, name = boardName(), b = BOARDS[name], same = last?.board === name; laid = null; over = false; note = ''; sel = -1; busy = true;
    g = data.current = { ids: [...ids].slice(0, 1), board: name, middle: !!set.pegMiddle, n: 0, pegs: [], sheet: 1 + Math.floor(Math.random() * 1e6) };
    const free = b.holes.map((_, i) => i).filter(i => i !== b.start), keep = new Map(); // a peg that's already in a hole stays there
    if (same) last.pegs.forEach((p, i) => { if (p.at >= 0 && p.at !== b.start) keep.set(i, p.at); });
    const rest = free.filter(h => ![...keep.values()].includes(h)); let k = 0;
    g.pegs = Array.from({ length: b.count - 1 }, (_, i) => { if (keep.has(i)) { const { slot, ...p } = last.pegs[i]; return p; } const at = rest[k++]; return { at, p: seat(at), o: upright(rand(0, 6.28)), seed: i + 1 }; });
    data.lineup = [...g.ids]; save(); showPegs(); refresh(); app.layout();
    if (!calm.matches) {
      const go = views.map((v, i) => i).filter(i => !keep.has(i));
      for (const i of go) if (same && old[i]) { views[i].p = [...old[i].p]; views[i].q = old[i].q; views[i].off = true; } else { const [x, , z] = g.pegs[i].p; views[i].p = [x + rand(-0.2, 0.2), 7 + rand(0, 1), z + 5]; }
      await Promise.all(go.map(async (i, n) => { await wait(n * 26); if (here !== run) return; await carry(i, g.pegs[i].p, g.pegs[i].o, same ? 460 : 420, same ? undefined : 0); if (here !== run) return; views[i].off = false; if (n % 2 === 0) click(rand(0.16, 0.30), g.pegs[i].p[0]); }));
    }
    if (here !== run) return; Table3D.redraw(); busy = false; refresh();
  }
  function show() { active = true; run++; busy = false; drag = null; note = ''; hover = -1; showPegs(); refresh(); }
  function hide() { active = false; run++; drag = null; sel = -1; for (const b of buttons) b.hidden = true; }
  function forget(id) { // a player has been removed
    erase(data, id);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } else views = []; }
  }

  // ---- results ----
  function bestOn(id, name, games = data.games) { const list = games.filter(x => x.ids[0] === id && x.board === name && !x.gave); return list.length ? Math.min(...list.map(x => x.left)) : 0; }
  const played = id => data.games.filter(x => x.ids[0] === id);
  function summary(id) { const list = played(id); return tally(list.filter(solved).length, list.length, 'Solved'); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people = everyone().map(p => { const list = played(p.id), done = list.filter(x => !x.gave); return { p, n: list.length, won: list.filter(solved).length, mid: list.filter(x => solved(x) && x.hit).length, few: done.length ? Math.min(...done.map(x => x.left)) : '–' }; }).filter(x => x.n).sort((a, b) => b.won - a.won || a.n - b.n);
    const boards = Object.keys(BOARDS).map(k => ({ k, list: data.games.filter(x => x.board === k) })).filter(x => x.list.length).map(x => { const done = x.list.filter(r => !r.gave), few = done.length ? Math.min(...done.map(r => r.left)) : 0; return { ...x, few, who: few ? [...new Set(done.filter(r => r.left === few).map(r => player(r.ids[0]).name))] : [] }; });
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Solved'], ['In the circle'], ['Games'], ['Fewest left']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'pw' + x.p.id), 'pts'), ...[x.mid, x.n, x.few].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Best on each board' }),
      table([['Board', 1], ['Player', 1], ['Pegs left'], ['Solved']], boards.map(x => el('tr', {}, cell(BOARDS[x.k].name, 'l'), cell(x.who.length > 2 ? `${x.who[0]} and ${x.who.length - 1} others` : x.who.join(' and ') || '–', 'l'), cell(x.few ? String(x.few) : '–'), cell(`${x.list.filter(solved).length} of ${x.list.length}`)))),
      el('h3', { textContent: 'Latest games' }),
      table([['Player', 1], ['Board', 1], ['Result', 1], ['Pegs left'], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, el('td', { className: 'l name' }, el('span', { className: solved(x) ? 'won' : '', textContent: player(x.ids[0]).name })), cell(BOARDS[x.board].name, 'l'), cell((x.gave ? 'Gave up' : solved(x) ? x.middle ? 'Solved, in the circle' : 'Solved' : 'Not solved') + Hints.tag(x, player), 'l'), cell(String(x.left)), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${player(g.ids[0]).name}, ${BOARDS[g.board].name}, ${pegsLeft(left())}` : '1 player, 14 boards';

  // What comes down when somebody wins: see bits.js.
  const bits = () => [[Bits.turned([[0, 0], [0.10, 0], [0.11, 0.40], [0.20, 0.42], [0.20, 0.48], [0.11, 0.52], [0.22, 0.62], [0.29, 0.80], [0.24, 0.98], [0.12, 1.08], [0, 1.10]], LOOKS.pegs[look.pegs].hex)]];

  return { bits, name: 'Peg Solitaire', proper: true, solo: true, noun: 'pegs', parts: ['pegs'], rim: 'pegboard', rules: 'pegRules', get corner() { const { hx, hz } = plan(); return [hx, PEG.top, PEG.z - hz]; }, choices,
    data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
