// A game of Tower of Hanoi: picking discs up, moving them, and the results. It's for one player.
// The rules are in hanoi-rules.js and the shapes in hanoiset.js. `app` holds what main.js shares with every game.
const Hanoi = app => {
  const { $, el, wait, store, save, everyone, player, ask, look, confetti, calm, shapeTo, erase, noGames, tokenOf } = app;
  const data = store.hanoi, set = store.settings, R = HanoiRules, B = HanoiSet, { DISCS, FEWEST } = R, smooth = Solid.smooth; // data: { games, lineup, current }

  // ids: [who's playing]; posts: what's on each, as in hanoi-rules.js; n: how many moves so far; past: what they were, as [from, to], for taking them back; sheet: picks the marks on the paper.
  if (data.current && !R.sound(data.current.posts)) data.current = null;
  let g = data.current, over = false, busy = false, active = false, run = 0, note = '';
  let views = [], sel = -1, drag = null, hover = -1; // views: the discs as they're drawn, smallest first; sel: the post that the disc in your hand came from

  const canPlay = () => active && !!g && !over && !busy, inPlay = () => !!(g && !over && g.n > 0), moves = n => `${n} move${n === 1 ? '' : 's'}`;
  const partOf = n => n % 2 ? 'hanoiothers' : 'hanoidiscs', sound = part => LOOKS[part][look[part]].sound;
  function click(n, p, power) { const at = g.posts[p].indexOf(n), under = at > 0 ? partOf(g.posts[p][at - 1]) : 'hanoibase'; Sound.piece(sound(partOf(n)), sound(under), power, B.postX(p)); } // what it's landed on

  // ---- where things go ----
  const spot = n => { const p = g.posts.findIndex(l => l.includes(n)); return B.seat(p, g.posts[p].indexOf(n)); }, allowed = () => sel < 0 || !set.hanoiShow ? [] : [0, 1, 2].filter(p => R.can(g.posts, sel, p));
  const clue = Hints.of(app, { key: 'hanoiClue', game: () => over ? null : g, who: () => g.ids[0], can: canPlay, at: () => g.posts.join('|'), clear: () => { note = ''; }, refresh: () => refresh(),
    find: async () => { const m = R.next(g.posts), on = ['left', 'middle', 'right']; return m && { from: m[0], to: m[1], word: `Try moving the top disc on the ${on[m[0]]} post to the ${on[m[1]]} one.` }; } });
  const show_ = () => { const c = canPlay() && clue.now(); if (c && sel < 0) { const n = R.top(g.posts, c.from); if (views[n - 1]) views[n - 1].glow = 0.8; } Table3D.setPieces([...B.board(c && (sel < 0 || sel === c.from) ? [c.to] : canPlay() ? allowed() : []), ...views]); };
  function lay() { // puts everything straight where it belongs
    sel = -1; drag = null; const posts = g ? g.posts : R.start(); views = []; posts.forEach((l, p) => l.forEach((n, i) => { views[n - 1] = B.discAt(n, B.seat(p, i)); })); show_();
  }
  // Moves a disc straight up off its post, across, and down. A later job for the same one takes over.
  function carry(n, to, ms) {
    const v = views[n - 1], a = v.p, job = v.job = {}, flat = Math.abs(a[0] - to[0]) < 0.02 && Math.abs(a[2] - to[2]) < 0.02, high = Math.max(B.LIFT, a[1], to[1]);
    return Table3D.animate(calm.matches ? 1 : ms, t => {
      if (v.job !== job) return; if (flat) { v.p = a.map((x, k) => x + (to[k] - x) * smooth(t)); return; }
      const up = smooth(t / 0.30), along = smooth((t - 0.24) / 0.46), down = Math.max(0, (t - 0.66) / 0.34) ** 1.7; v.p = [a[0] + (to[0] - a[0]) * along, t < 0.66 ? a[1] + (high - a[1]) * up : high + (to[1] - high) * down, a[2] + (to[2] - a[2]) * along];
    }).then(() => v.job === job);
  }

  // ---- moving a disc ----
  function pick(p) {
    const n = R.top(g.posts, p); if (!n) { note = 'There’s nothing on that post.'; return refresh(); } sel = p; note = ''; Sound.piece(sound(partOf(n)), sound('hanoibase'), 0.10, B.postX(p)); carry(n, [B.postX(p), B.LIFT, B.size.z], 230); refresh();
  }
  async function putBack() { if (sel < 0) return; const p = sel, n = R.top(g.posts, p), here = run; sel = -1; if (await carry(n, spot(n), 260) && here === run && g?.posts[p].includes(n)) click(n, p, 0.26); }
  function choose(p) { // a click on a post
    if (!canPlay()) return; if (sel < 0) return pick(p); if (p === sel) { putBack(); note = ''; return refresh(); }
    if (!R.can(g.posts, sel, p)) { note = 'A disc can’t go on top of a smaller one.'; return refresh(); } move(p);
  }
  async function move(p) { // it's all settled and saved first, so closing the game can't undo a move
    const from = sel, n = R.top(g.posts, from), here = ++run, dropped = !!drag?.live; busy = true; sel = -1; note = ''; g.posts[from].pop(); g.posts[p].push(n); g.n++; (g.past ??= []).push([from, p]); const won = R.solved(g.posts); if (won) record(); save(); refresh();
    if (!await carry(n, spot(n), dropped ? 260 : 440) || here !== run) return; click(n, p, 0.42); busy = false; if (won) return finish(); refresh();
  }

  async function undo() { // the last move, in front of you
    if (!canPlay() || !set.undoHanoi || !g.past?.length || drag?.live) return; if (sel >= 0) putBack(); const [from, to] = g.past.pop(), n = g.posts[to].pop(), here = ++run; g.posts[from].push(n); g.n--; busy = true; note = ''; save(); refresh();
    if (!await carry(n, spot(n), 380) || here !== run) return; click(n, from, 0.36); busy = false; refresh();
  }

  // ---- how it ends ----
  function record() { data.games.push({ date: Date.now(), ids: [...g.ids], moves: g.n, ...Hints.kept(g) }); data.current = null; over = true; }
  async function finish() {
    const here = run, r = data.games.at(-1), name = player(r.ids[0]).name, before = bestOf(r.ids[0], data.games.slice(0, -1)); busy = true; refresh(); await wait(450); if (here !== run) return; busy = false;
    $('overTitle').textContent = 'Solved!'; $('overNote').textContent = r.moves === FEWEST ? `${name} moved the whole tower in ${FEWEST} moves. It can’t be done in fewer!` : `${name} moved the whole tower in ${moves(r.moves)}. The fewest it can take is ${FEWEST}.`; $('overNote').textContent += Hints.note(r, player);
    $('overList').replaceChildren(el('li', {}, counter(), el('span', { className: 'name', textContent: name }), el('span', { className: 'flag', textContent: !before ? 'First time solved' : r.moves < before ? 'New personal best' : '' }), Hand.number(r.moves, 'ho' + r.date)));
    Sound.win(); confetti(220); $('overDialog').showModal(); refresh();
  }

  // ---- pointing, clicking and dragging ----
  const buttons = [0, 1, 2].map(p => {
    const b = el('button', { type: 'button', hidden: true, onclick: () => { if (performance.now() - dropped > 80) choose(p); } }); b.dataset.for = 'hanoi'; b.addEventListener('pointerdown', e => { if (!e.button && !drag && canPlay() && g.posts[p].length) drag = { id: e.pointerId, p, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, live: false }; });
    b.addEventListener('pointerenter', () => { hover = p; light(); }); b.addEventListener('pointerleave', () => { if (hover === p) hover = -1; light(); }); b.addEventListener('focus', () => light()); b.addEventListener('blur', () => light()); $('squares').append(b); return b;
  });
  let dropped = 0; // when a drag last ended, so the click that follows it is ignored
  const under = d => { const [x] = Table3D.fromScreen(d.x + d.off, d.y, B.LIFT * 0.6); return [0, 1, 2].reduce((a, p) => Math.abs(B.postX(p) - x) < Math.abs(B.postX(a) - x) ? p : a, 0); }; // the post it's nearest
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; if (!canPlay()) { drag = null; return; } // a shaky click isn't a drag
    if (sel >= 0 && sel !== drag.p) putBack(); sel = drag.p; note = ''; const n = R.top(g.posts, sel); drag.n = n; drag.live = true; drag.off = Table3D.toScreen([B.postX(sel), B.LIFT, B.size.z])[0] - drag.sx; views[n - 1].job = {}; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  });
  function follow(now, before, d) { // it comes up off its post first, and then goes along above them
    if (drag !== d) return; const k = 1 - Math.exp(-Math.min(0.05, (now - before) / 1000) * 24), v = views[d.n - 1], free = v.p[1] > B.TOP + B.HIGH - 0.05, wide_ = B.postX(2) + 0.6, near = B.postX(under(d)); let [x] = Table3D.fromScreen(d.x + d.off, d.y, B.LIFT); if (Math.abs(near - x) < 0.9) x += (near - x) * 0.5;
    v.p = [free ? v.p[0] + (Math.max(-wide_, Math.min(wide_, x)) - v.p[0]) * k : v.p[0], v.p[1] + (B.LIFT + 0.05 - v.p[1]) * k, B.size.z]; Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return; const d = drag; document.body.classList.remove('dragging'); if (!d.live) { drag = null; return; } if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; } dropped = performance.now();
    const p = cancelled || !canPlay() ? sel : under(d); if (p !== sel && R.can(g.posts, sel, p)) { move(p); drag = null; return; } drag = null; if (p !== sel) note = 'A disc can’t go on top of a smaller one.'; putBack(); refresh();
  }
  addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (drag?.live) letGo(null, true); else if (sel >= 0) { putBack(); note = ''; refresh(); } } });
  function placeButtons() { // one over each post, as wide as the biggest disc and as high as the post
    const on = canPlay(), r = B.APART / 2 - 0.02; buttons.forEach((b, p) => {
      b.hidden = !on; if (!on) return; const x = B.postX(p), z = B.size.z, pts = [[x - r, B.TOP, z + 2], [x + r, B.TOP, z + 2], [x + r, B.TOP + 1.2, z], [x + r, B.LIFT + 0.5, z], [x - r, B.LIFT + 0.5, z], [x - r, B.TOP + 1.2, z]].map(q => Table3D.toScreen(q));
      shapeTo(b, pts, 100);
      const list = g.posts[p]; b.setAttribute('aria-label', `${['Left', 'Middle', 'Right'][p]} post, ${list.length ? `${list.length} disc${list.length === 1 ? '' : 's'}, with number ${list.at(-1)} on top${sel === p ? ', picked up' : ''}` : 'empty'}`);
    });
  }
  function light() { // the disc you'd pick up, and where it can go if that's being shown
    if (!active) return; const on = canPlay(), f = buttons.findIndex(b => b.matches(':focus-visible')), at = f >= 0 ? f : hover, n = on && sel < 0 && at >= 0 ? R.top(g.posts, at) : 0; views.forEach((v, i) => { v.glow = i + 1 === n ? 0.6 : 0; }); show_();
  }

  // ---- the slip of paper, messages and buttons ----
  function disc(c) { return tokenOf(`<rect x="9" y="2" width="2" height="15" rx="1" fill="#5c4030"/>${[[1.5, 13], [3.5, 9.4], [5.5, 5.8]].map(([x, y]) => `<rect x="${x}" y="${y}" width="${20 - x * 2}" height="3.500" rx="1.300" fill="${c}" stroke="#0008" stroke-width=".7"/>`).join('')}`); }
  const counter = () => disc(LOOKS.hanoidiscs[look.hanoidiscs].hex);
  function refresh() {
    if (!active) return; if (!g) $('sheet').replaceChildren(); else {
      const n = over ? data.games.at(-1).moves : g.n, best = bestOf(g.ids[0], over ? data.games.slice(0, -1) : data.games), row = (name, v, k, now) => el('tr', { className: now ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, ...(now !== undefined ? [counter()] : []), el('span', { className: 'name', textContent: name }))), el('td', {}, Hand.number(v, k)));
      $('sheet').replaceChildren(el('table', { className: 'slip' }, el('thead', {}, el('tr', {}, el('th', { textContent: 'Tower of Hanoi', scope: 'col' }), el('th', { textContent: 'Moves', scope: 'col' }))), el('tbody', {}, row(player(g.ids[0]).name, n, 'hn' + n, !over), ...(best ? [row('Best so far', best, 'hb' + best)] : []))));
    }
    app.usePaper(); const done = !!g && over && !busy; $('hanoiAgain').hidden = !!g && !done; $('hanoiAgain').textContent = g ? 'Play again' : 'Choose a player'; app.whereNext('hanoi', done); $('hanoiUndo').hidden = !g || over || !set.undoHanoi; $('hanoiUndo').disabled = !canPlay() || !g.past?.length; $('hanoiGiveUp').hidden = !g || over || !g.n; $('hanoiGiveUp').disabled = !canPlay();
    clue.show(); $('status').textContent = message(); light(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start.'; if (over) return busy ? '' : 'Game over.'; if (note) return note; if (busy) return ''; if (clue.word()) return clue.word();
    return drag?.live ? 'Let go over the post it should go on.' : sel >= 0 ? 'Now click the post it should go on.' : g.n ? `${moves(g.n)} so far.` : `${player(g.ids[0]).name}, move the whole tower to one of the other posts.`;
  }
  $('hanoiUndo').onclick = undo;
  $('hanoiGiveUp').onclick = async () => { if (!canPlay() || !await ask('Give up this game?', 'It won’t count in the results.', 'Give up') || !canPlay()) return; run++; g = data.current = null; save(); lay(); refresh(); app.layout(); app.openPlayers(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids); }; $('hanoiAgain').onclick = again;
  const choices = made => [el('legend', { textContent: 'The set' }), ...[['hanoidiscs', 'Disc set one'], ['hanoiothers', 'Disc set two'], ['hanoibase', 'Base and posts']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made(part, name)))];

  // ---- starting ----
  async function start(ids) { // the tower's built again, from the bottom up. Any that are there already stay put
    const here = ++run, was = views.map(v => v.p); over = false; note = ''; busy = true; g = data.current = { ids: [...ids].slice(0, 1), posts: R.start(), n: 0, sheet: 1 + Math.floor(Math.random() * 1e6) }; data.lineup = [...g.ids]; save(); lay(); refresh(); app.layout();
    if (!calm.matches) {
      const go = g.posts[0].filter(n => was[n - 1] && Math.hypot(...was[n - 1].map((x, k) => x - views[n - 1].p[k])) > 0.01), off = was.length ? go : g.posts[0]; off.forEach(n => { views[n - 1].p = [...was[n - 1]]; }); Table3D.redraw(); for (const n of off.slice().reverse()) { const v = views[n - 1], a = v.p, i = off.length - 1 - off.indexOf(n); Table3D.animate(260, t => { if (here === run && !v.down) v.p = [a[0], a[1] + (B.LIFT + 0.2 + (DISCS - n) * B.THICK - a[1]) * smooth(t), a[2]]; }); await wait(i ? 45 : 60); if (here !== run) return; }
      if (off.length) await wait(240); if (here !== run) return; for (const n of off) { views[n - 1].down = true; const to = spot(n), v = views[n - 1], a = v.p; await Table3D.animate(n > 4 ? 190 : 150, t => { if (here !== run) return; const e = smooth(t * 1.5), d = Math.max(0, (t - 0.45) / 0.55) ** 1.6; v.p = [a[0] + (to[0] - a[0]) * e, a[1] + (to[1] - a[1]) * d, to[2]]; }); if (here !== run) return; v.p = to; click(n, 0, 0.30); }
    }
    busy = false; refresh();
  }
  function show() { active = true; run++; busy = false; note = ''; hover = -1; lay(); refresh(); }
  function hide() { active = false; run++; drag = null; sel = -1; hover = -1; for (const b of buttons) b.hidden = true; }
  function forget(id) { // a player has been removed
    erase(data, id); if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } }
  }

  // ---- results ----
  const played = (id, games = data.games) => games.filter(x => x.ids[0] === id); function bestOf(id, games) { const l = played(id, games); return l.length ? Math.min(...l.map(x => x.moves)) : 0; }
  function summary(id) { const l = played(id); return l.length ? `Best ${moves(bestOf(id))}` : 'Not solved yet'; }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames('Nobody’s solved it yet. Results appear here when you do.');
    const people = everyone().map(p => ({ p, n: played(p.id).length, best: bestOf(p.id) })).filter(x => x.n).sort((a, b) => a.best - b.best);
    return [el('h3', { textContent: 'Player records' }), table([['Player', 1], ['Fewest moves'], ['Solved']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.best, 'hw' + x.p.id), 'pts'), cell(String(x.n))))),
      el('h3', { textContent: 'Latest games' }), table([['Player', 1], ['Moves'], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, name(player(x.ids[0])), cell(String(x.moves) + Hints.tag(x, player)), cell(day(x.date)))))];
  }
  const state = () => inPlay() ? `Carry on: ${player(g.ids[0]).name}, ${moves(g.n)}` : '1 player';

  // What comes down when somebody wins: see bits.js.
  const bits = () => Array.from({ length: DISCS }, (_, i) => { const r = 0.20 + i * 0.045, h = 0.11; return [Bits.turned([[0, 0], [r - 0.03, 0], [r, 0.03], [r, h - 0.03], [r - 0.03, h], [0, h]], LOOKS[partOf(i + 1)][look[partOf(i + 1)]].hex)]; });

  return { bits, name: 'Tower of Hanoi', proper: true, solo: true, picks: 'what the set’s made of', noun: 'discs', parts: ['hanoidiscs', 'hanoiothers'], rim: 'hanoibase', rules: 'hanoiRules', sits: () => ({ foot: [0, TABLE_Y, B.size.z], half: B.size.hx }), get corner() { return [B.postX(2) + B.radius(DISCS), B.LIFT, B.size.z]; }, choices, data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
