// A game of Klondike, FreeCell, Spider or Pyramid, for one, on the shed's card table: moving the cards about, and the results.
// The rules are in klondike-rules.js, freecell-rules.js, spider-rules.js and pyramid-rules.js, the cards and where they go in cards.js, and closeup.js draws them. `app` holds what main.js shares with every game.
const Klondike = app => {
  const { $, el, store, save, everyone, player, ask, look, confetti, calm, shapeTo, erase, noGames, tally, svgOf, tokenOf } = app;
  const data = store.klondike, set = store.settings, smooth = Solid.smooth, T = Cards.THICK; // data: { games, lineup, current }

  // As in klondike-rules.js, and ids: who's playing; moves: everything that's been done, for undo; sheet: the marks on the paper and how crooked the cards are.
  let g = data.current, over = false, busy = false, active = false, run = 0, note = '', stuck = false;
  let views = [], order = [], picked = null, hover = null, drag = null, asked = 0; // views: each card as closeup.js wants it; order: the way they lie on each other; picked: where the cards in your hand came from; hover: what the mouse is over

  const inPlay = () => !!(g && !over && g.moves.length), canPlay = () => active && !!g && !over && !busy && Shed.near === 'klondike' && !Shed.moving, plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`, same = (a, b) => !!a && !!b && a.waste === b.waste && a.home === b.home && a.cell === b.cell && a.pile === b.pile && (a.n ?? -1) === (b.n ?? -1);
  const now = () => g || Shed.dealt; // what's on the table: somebody else's game, until you start one
  const RULES = { klondike: KlondikeRules, freecell: FreecellRules, spider: SpiderRules, pyramid: PyramidRules }, NAMES = { klondike: 'Klondike', freecell: 'FreeCell', spider: 'Spider', pyramid: 'Pyramid' }, PAGES = { klondike: 'klondikeRules', freecell: 'freecellRules', spider: 'spiderRules', pyramid: 'pyramidRules' };
  const which = y => y?.cells ? 'freecell' : y?.game || 'klondike', wanted = () => RULES[set.klonGame] ? set.klonGame : 'klondike', is = name => which(g) === name, free = () => is('freecell'); // which of them a game or a result is, which the next one will be, and whether this one's that
  let R, C; // the rules, and where everything goes, for the game that's on the table
  function sort_() { R = RULES[which(now())]; C = Object.assign(Object.create(Cards), Cards.laid(now())); }
  const all_ = () => [...g.piles.map((_, i) => ({ pile: i })), ...g.homes.map((_, i) => ({ home: i })), ...(g.cells || []).map((_, i) => ({ cell: i })), ...(R.pairs && g.waste.length ? [{ waste: true }] : [])], listAt = t => t.waste ? g.waste : t.home !== undefined ? g.homes[t.home] : t.cell !== undefined ? g.cells[t.cell] : g.piles[t.pile], placeOf = t => t.waste ? [C.waste[0] + (Math.min(3, g.waste.length) - 1) * C.fan, C.waste[1]] : t.home !== undefined ? C.home(t.home) : t.cell !== undefined ? C.free(t.cell) : C.pile(t.pile, g.piles[t.pile].length || 1, g.down[t.pile]).at(-1); // everywhere a card might go, what's there now, and where that is

  // ---- where each card goes ----
  function places() { // { p, turn, up, gap } for every card, and the order they lie in
    sort_(); const G = now(), at = [], list = [], put = (k, [x, z], n, up, gap = 0.0028) => { const [a, dx, dz] = C.lean(k, G.sheet); at[k] = { k: C.face(k, G), back: C.backOf(k, G.sheet), p: [x + dx, n * T, z + dz], turn: a, up, gap, soft: 1 }; list.push(k); };
    G.stock.forEach((k, i) => { put(k, [C.stock[0] + C.slid(i), C.stock[1]], i, 0); if (i) at[k].soft = 0; });
    G.waste.forEach((k, i) => { const back = G.waste.length - 1 - i, shown = Math.min(3, G.waste.length); put(k, [C.waste[0] + Math.max(0, shown - 1 - back) * C.fan, C.waste[1]], i, 1); if (back > 3) at[k].soft = 0; });
    G.homes.forEach((l, h) => l.forEach((k, i) => { put(k, C.home(h), i, 1); if (i < l.length - 1) at[k].soft = 0.6; }));
    G.cells?.forEach((l, i) => l.forEach(k => put(k, C.free(i), 0, 1)));
    G.piles.forEach((l, i) => { const p = C.pile(i, l.length, G.down[i]); l.forEach((k, n) => put(k, p[n], R.row ? R.row(i) : n, n < G.down[i] ? 0 : 1)); });
    return { at, list };
  }
  function lay() { const { at, list } = places(); order = list; views = at.map(v => v && { ...v, glow: 0, job: null }); show_(); }
  function show_() { const high = [], low = []; for (const k of order) (views[k].over ? high : low).push(views[k]); high.sort((a, b) => a.over - b.over); Closeup.show({ cards: [...low, ...high], spots: spots(), back: look.klonback }); }
  // Sends every card to where it should be now. `lead` are ones that go on top of everything on the way, and `late` how long each waits.
  let trips = 0;
  function settle({ lead = [], ms = 210, late = () => 0, high = 0.05, pack = false, shade = 1 } = {}) { // shade: how dark their shadows are on the way; pack: they're coming off the top of the pack, so the first to go is the top one, and it isn't let down until it's clear of the rest
    const { at, list } = places(); order = list; (pack ? [...lead].reverse() : lead).forEach(k => { views[k].over = ++trips; }); const all = [];
    for (const k of list) {
      const v = views[k], to = at[k], far = Math.hypot(v.p[0] - to.p[0], v.p[2] - to.p[2]), flip = Math.abs(v.up - to.up) > 0.01; if (v.job && same_(v.job.to, to)) continue; if (far < 1e-4 && !flip && Math.abs(v.p[1] - to.p[1]) < 0.02 && !v.over) { Object.assign(v, to); v.job = null; continue; }
      const a = { p: v.p, turn: v.turn, up: v.up, gap: v.gap }, job = v.job = { to }, wait_ = late(k), total = wait_ + (calm.matches ? 60 : ms); if (flip && !v.over) v.over = ++trips; const rise = lead.includes(k) && far > 0.02 ? high : flip ? 0.012 : 0, off = pack && lead.includes(k); let gone = false; // gone: it starts over the pack and the card after it, and finishes over the one before it
      all.push(Table3D.animate(total, t => {
        if (v.job !== job) return; const u = Math.max(0, (t * total - wait_) / (total - wait_)), e = smooth(u), y = Math.sin(u * Math.PI) * rise; if (!u) return; if (off && !gone && u > 0.5) { gone = true; v.over = ++trips; } const fall = off ? smooth(Math.max(0, u * 2 - 1)) : e; v.p = a.p.map((q, i) => q + (to.p[i] - q) * (i === 1 ? fall : e) + (i === 1 ? y : 0)); v.turn = a.turn + (to.turn - a.turn) * e; v.up = a.up + (to.up - a.up) * (off ? smooth(Math.max(0, (u - 0.12) / 0.88)) : e); v.gap = a.gap + (to.gap - a.gap) * e + y; v.soft = u < 1 ? to.soft * shade : to.soft;
        if (u >= 1) { v.over = 0; v.job = null; } queue();
      }));
    }
    show_(); return Promise.all(all);
  }
  const same_ = (a, b) => a.up === b.up && a.p.every((v, i) => Math.abs(v - b.p[i]) < 1e-6); let queued = false; function queue() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; if (active) show_(); }); } } // once a frame is enough, however many cards are moving
  const sound = (power = 0.5, x = 0) => Sound.card(power, x * 0.8);

  // ---- your moves ----
  const called_ = k => C.called(C.face(k, g)); // the name of a card
  const can = to => !!picked && !R.bar(g, picked, to), targets = () => picked ? all_().filter(can) : [], whole = what => what.pile === undefined || what.n >= g.down[what.pile] && !R.mixed?.(g, what); // whole: whether that can be picked up, with everything on it
  function why(code, from, to) { // a word about why that won't do
    const k = R.cards(g, from)[0], name = k === undefined ? '' : called_(k), on = (to.pile !== undefined || to.waste) && listAt(to).at(-1);
    return { down: 'That one’s still face down.', under: 'Turn that one over first.', king: 'Only a king can go in an empty column.', one: 'Cards go home one at a time.', each: 'A free cell only holds one card.', full: 'There’s already a card there.', mixed: is('pyramid') ? 'That one’s still covered.' : is('spider') ? 'The cards on that one aren’t in order and all one suit, so they can’t go with it.' : 'The cards on that one aren’t in order, so they can’t go with it.', alone: 'Only a king goes by itself.', itself: 'A king goes by itself. Click it to take it away.', sum: is('pyramid') && on !== undefined && on !== false ? `The ${name} and the ${called_(on)} make ${R.rank(k) + R.rank(on)}, not 13.` : '', room: free() ? `There’s only room to move ${plural(R.room(g, to.pile ?? -1), 'card')} at the moment.` : '', ace: 'A home pile has to start with an ace.', suit: 'That pile’s for a different suit.', next: 'It isn’t that card’s turn to go home yet.', order: on === false || on === undefined ? '' : !is('spider') && C.red(k) === C.red(on) ? `The ${name} and the ${called_(on)} are the same colour.` : `The ${name} doesn’t go on the ${called_(on)}.` }[code] || '';
  }
  function raise(from, up) { for (const [i, k] of R.cards(g, from).entries()) { const v = views[k], a = v.p[1], to = places().at[k].p[1] + (up ? 0.030 : 0), gap = v.gap, b = up ? 0.032 : 0.0028, job = v.job = { to: { up: 9, p: [0, 0, 0] } }; if (up) v.over = ++trips; Table3D.animate(calm.matches ? 1 : 110, t => { if (v.job !== job) return; const e = smooth(t); v.p = [v.p[0], a + (to - a) * e, v.p[2]]; v.gap = gap + (b - gap) * e; if (t >= 1) { v.job = null; if (!up) v.over = 0; } queue(); }); } }
  function pick(from) { picked = from; raise(from, true); const k = R.cards(g, from)[0]; sound(0.3, views[k].p[0]); }
  function drop() { if (!picked) return; const from = picked; picked = null; raise(from, false); sound(0.25, views[R.cards(g, from)[0]].p[0]); }
  function choose(what) { // a click on a card, a pile or an empty place
    if (!canPlay()) return; if (what.stock) { if (picked) drop(); note = ''; return turn(); } const to = what.home !== undefined ? { home: what.home } : what.cell !== undefined ? { cell: what.cell } : what.pile !== undefined ? { pile: what.pile } : R.pairs ? { waste: true } : null;
    if (picked) { if (same(picked, what)) { drop(); note = ''; return refresh(); } const code = to ? R.bar(g, picked, to) : 'waste'; if (!code) return play(to); note = code === 'waste' ? '' : why(code, picked, to); } else note = '';
    const l = R.cards(g, what), down = what.pile !== undefined && what.n < g.down[what.pile]; if (down && !picked && R.covered(g, what.pile) && what.n === g.piles[what.pile].length - 1) return uncover(what.pile); if (!picked && l.length && !whole(what)) note = why(down ? 'down' : 'mixed', what, {}); if (!l.length || !whole(what)) { if (picked && !note) drop(); return refresh(); } if (picked) drop(); if (R.alone?.(g, what)) { picked = what; return play({ home: 0 }); } pick(what); refresh(); // a king in Pyramid just goes
  }
  function send(what) { // a double-click, if you've asked for that: the first click picked it up, and this puts it down where it goes. If there's a choice of columns, it's the nearest
    if (set.klonDouble === 'off' || R.pairs || !canPlay() || !picked || !same(picked, what)) return false; const all = targets(), x = what.cell !== undefined ? C.free(what.cell)[0] : C.column(what.pile ?? 0), bare = t => !g.piles[t.pile].length && what.pile !== undefined && what.n === 0; // moving a whole column to an empty one is no use
    const home = set.klonDouble !== 'column' && all.find(t => t.home !== undefined), column = (set.klonDouble !== 'home' || is('spider')) && all.filter(t => t.pile !== undefined && !bare(t)).sort((a, b) => Math.abs(C.column(a.pile) - x) - Math.abs(C.column(b.pile) - x))[0], to = home || column || all.find(t => t.cell !== undefined);
    if (to) play(to); else { drop(); note = 'There’s nowhere for that one to go.'; refresh(); } return true;
  }
  function play(to, put) { // the cards in your hand go there
    const from = picked, l = R.cards(g, from), x = placeOf(to)[0]; if (R.pairs && to.home === undefined) l.push(...R.cards(g, to)); picked = null; note = ''; for (const k of l) views[k].job = null; const m = R.move(g, from, to, !set.klonTurn); g.moves.push(m);
    const flip = m.flip ? g.piles[from.pile].at(-1) : -1, here = run, ms = put ? 110 : 210; settle({ lead: l, ms, high: put ? 0.004 : 0.05, late: k => k === flip ? ms * 0.7 : 0 }); setTimeout(() => { if (here === run) sound(0.6, x); }, ms * 0.8); if (flip >= 0) setTimeout(() => { if (here === run) sound(0.35, C.column(from.pile)); }, ms * 1.6); after(m, ms);
  }
  async function after(m, ms) { // what follows from that: in Spider, a finished suit goes home once the last of it has landed
    const here = run, went = R.tidy?.(g, m, !set.klonTurn) || [], won = R.home(g) === R.ALL; if (won) record(); save();
    if (went.length) { busy = true; refresh(); await app.wait(ms + 90); if (here !== run) return; busy = false; m.runs.forEach((r, i) => setTimeout(() => { if (here === run) { sound(0.6, C.column(r.pile)); setTimeout(() => { if (here === run) sound(0.7, C.home(r.home)[0]); }, 330); } }, i * 200)); settle({ lead: went, ms: 340, high: 0.05, late: k => Math.floor(went.indexOf(k) / 13) * 200 + went.indexOf(k) % 13 * 9 }); }
    if (won) return finish(); check(); refresh();
  }
  function uncover(i) { const k = g.piles[i].at(-1); g.moves.push(R.uncover(g, i)); save(); settle({ lead: [k], ms: 230, high: 0.01 }); sound(0.45, C.column(i)); check(); refresh(); } // turning one over yourself
  function turn() { // from the pack
    const m = R.turn(g); if (!m) { note = R.wait?.(g) || 'There are no cards left in the pack.'; return refresh(); } g.moves.push(m); save(); const new_ = m.turn ? g.waste.slice(-m.turn) : g.stock, here = run;
    if (m.deal) { const row = g.piles.map(l => l.at(-1)); settle({ lead: row, ms: 230, high: 0.05, pack: true, late: k => Math.max(0, row.indexOf(k)) * 46 }); row.forEach((_, i) => setTimeout(() => { if (here === run) sound(0.4, C.column(i)); }, 170 + i * 46)); return after(m, 230 + 9 * 46); } // another row, in Spider
    if (m.again) { settle({ lead: new_, ms: 320, high: 0.03 }); sound(0.6, C.stock[0]); setTimeout(() => { if (here === run) sound(0.5, C.stock[0]); }, 190); } else { settle({ lead: new_, ms: 250, high: 0.05, pack: true, late: k => Math.max(0, new_.indexOf(k)) * 85 }); new_.forEach((_, i) => setTimeout(() => { if (here === run) sound(0.5, C.waste[0]); }, 130 + i * 85)); } check(); refresh();
  }
  function undo() { if (!canPlay() || !set.undoKlon || !g.moves.length) return; if (picked) drop(); const m = g.moves.pop(), was = whose(); R.undo(g, m); const to = whose(); note = ''; save(); settle({ lead: order.filter(k => was[k] !== to[k]), ms: 200 }); sound(0.5); check(); refresh(); }
  const whose = () => { const at = []; for (const [name, lists] of Object.entries({ p: g.piles, h: g.homes, c: g.cells || [], w: [g.waste], s: [g.stock] })) lists.forEach((l, i) => l.forEach(k => { at[k] = name + i; })); return at; }; // which list each card's in
  async function check() { // whether there's any way left to win, if you've asked to be told
    const mine = ++asked; stuck = false; if (!set.klonStuck || !g || over || !active) return; const G = g, r = await R.ponder({ cells: G.cells, piles: G.piles, down: G.down.map((n, i) => R.covered(G, i) ? n - 1 : n), homes: G.homes, waste: G.waste, stock: G.stock, three: G.three, suits: G.suits, left: G.left }, 2500); if (mine !== asked || g !== G || over) return; stuck = r === 'lost'; if (stuck) refresh();
  }

  // ---- how it ends ----
  function record() { data.games.push({ date: Date.now(), ids: [...g.ids], ...is('klondike') ? { three: g.three } : { game: which(g) }, ...g.suits && { suits: g.suits }, ...g.once && { once: true }, home: R.home(g), moves: g.moves.filter(m => m.up === undefined).length, ...Hints.kept(g) }); data.current = null; over = true; stuck = false; }
  const KINDS = { one: 'Turn one', three: 'Turn three', freecell: 'FreeCell', spider1: 'Spider, one suit', spider2: 'Spider, two suits', spider4: 'Spider, four suits', pyramid: 'Pyramid', pyramid1: 'Pyramid, once through' }, kind = y => ({ klondike: y.three ? 'three' : 'one', spider: 'spider' + y.suits, pyramid: y.once ? 'pyramid1' : 'pyramid' })[which(y)] || which(y), called = y => KINDS[kind(y)]; // y: a game, or a result
  const wins = y => y.home === RULES[which(y)].ALL, count = (y, n = y.home) => which(y) === 'pyramid' ? `${plural(n, 'card')} cleared` : `${plural(n, 'card')} home`; // whether a result's a win, and how far it got
  async function finish() {
    const here = run, r = data.games.at(-1), name = player(g.ids[0]).name, before = data.games.slice(0, -1).filter(y => y.ids[0] === g.ids[0] && kind(y) === kind(r)), best = before.length ? Math.max(...before.map(y => y.home)) : -1; busy = true; refresh(); if (wins(r)) await app.wait(650); if (here !== run) return; busy = false;
    $('overTitle').textContent = !wins(r) ? count(r) : is('pyramid') ? 'You cleared the pyramid' : 'You got them all home'; $('overNote').textContent = wins(r) ? `${name} won in ${plural(r.moves, 'move')}${{ klondike: `, turning ${r.three ? 'three cards' : 'one card'} at a time`, spider: `, with ${{ 1: 'one suit', 2: 'two suits', 4: 'all four suits' }[r.suits]}`, pyramid: r.once ? ', going through the pack only once' : '' }[which(r)] || ''}.` : { freecell: 'Nearly every game can be won, but they’re not all easy.', spider: 'Most games can be won, but it takes some doing.', pyramid: r.once ? 'Hardly any games can be won in one go through the pack.' : 'A lot of games can’t be won, however well you play.' }[which(r)] || 'Not every game can be won, however well you play.'; $('overNote').textContent += Hints.note(r, player);
    $('overList').replaceChildren(el('li', {}, counter(), el('span', { className: 'name', textContent: name }), el('span', { className: 'flag', textContent: !before.length ? `First go at ${is('klondike') ? called(r).toLowerCase() : NAMES[which(r)]}` : r.home > best ? 'New personal best' : '' }), Hand.number(r.home, 'ko' + r.date))); if (wins(r)) { Sound.win(); confetti(220); } $('overDialog').showModal(); refresh();
  }

  // ---- dragging ---- A card, and everything on it.
  let dropped = false; // swallows the click that comes after a drag
  function grab(e, what) { if (e.button || drag || !canPlay() || what.stock || !R.cards(g, what).length || !whole(what)) return; drag = { id: e.pointerId, what, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, live: false }; }
  const UP = 0.075;
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; if (!canPlay()) { drag = null; return; }
    if (picked && !same(picked, drag.what)) drop(); if (!picked) pick(drag.what); const l = R.cards(g, picked), at = Closeup.tableAt(drag.sx, drag.sy), to = places().at, p = to[l[0]].p; Object.assign(drag, { live: true, l, off: [p[0] - at[0], p[2] - at[1]], rows: l.map(k => to[k].p[2] - p[2]) }); /* it may still be on its way there */ l.forEach(k => { views[k].job = null; views[k].over = ++trips; }); note = ''; document.body.classList.add('dragging'); refresh(); const d = drag; requestAnimationFrame(t => follow(t, t - 16, d));
  }
  const aimed = d => { const [x, z] = Closeup.tableAt(d.x, d.y, UP); const { x: X, z: Z } = Shed.cloth, hold = (v, m) => Math.max(-m, Math.min(m, v)); return [hold(x + d.off[0], X / CARDTABLE.K - Cards.W / 2), hold(z + d.off[1], Z / CARDTABLE.K - Cards.H / 2)]; };
  function follow(t, was, d) { if (drag !== d) return; const k = 1 - Math.exp(-Math.min(0.05, (t - was) / 1000) * 30), [x, z] = aimed(d); d.l.forEach((c, i) => { const v = views[c], to = [x, UP + i * T, z + d.rows[i]]; v.p = v.p.map((q, j) => q + (to[j] - q) * k); v.gap += (UP - v.gap) * k; if (i) v.gap = 0.004; }); show_(); requestAnimationFrame(n => follow(n, t, d)); }
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.live) return; document.body.classList.remove('dragging'); dropped = true; setTimeout(() => { dropped = false; }, 0); if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; }
    const [x, z] = aimed(d); let best = null, near = 9, wrong = null, close = 9; if (!cancelled && canPlay()) for (const to of all_()) { // the nearest place it can go, or failing that the one it was meant for
      const p = placeOf(to), dx = Math.abs(p[0] - x), dz = Math.abs(p[1] - z), far = Math.hypot(dx, dz * 0.5); if (dx > C.W * 0.8 || dz > C.H * 0.95) continue; const code = R.bar(g, picked, to); if (!code && far < near) { near = far; best = to; } if (code && code !== 'same' && far < close) { close = far; wrong = why(code, picked, to); }
    }
    if (best) return play(best, true); const l = d.l; picked = null; note = wrong || ''; settle({ lead: l, ms: 190, high: 0.01 }); sound(0.3, x); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));

  // Invisible buttons: the pack, what's been turned over, the home piles, the columns' empty places and every card in them, and the free cells.
  const buttons = [{ stock: true }, { waste: true }, ...[0, 1, 2, 3].map(i => ({ home: i })), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => Array.from({ length: 20 }, (_, n) => ({ pile: i, n }))), ...[0, 1, 2, 3].map(i => ({ cell: i }))].map(button);
  function button(what) {
    const b = el('button', { type: 'button', hidden: true, onclick: e => { if (!dropped && !(e.detail === 2 && send(what))) choose(what); } }); b.dataset.for = 'klondike'; b.addEventListener('pointerdown', e => grab(e, what)); b.addEventListener('pointerenter', () => { hover = what; light(); }); b.addEventListener('pointerleave', () => { if (hover === what) hover = null; light(); }); $('squares').append(b); return { b, what };
  }
  const enough = new Map(buttons.filter(({ what }) => what.pile !== undefined).map(({ what }) => what.pile).map(i => [i, 20])); // how many there are for each column. Spider's are longer, and there are more of them, and so there are of the places in a pyramid
  function placeButtons() {
    const on = canPlay(); g?.piles.forEach((l, i) => { for (let n = enough.get(i) || 0; n < Math.max(1, l.length); n++) { buttons.push(button({ pile: i, n })); enough.set(i, n + 1); } }); for (const { b, what } of buttons) {
      const l = what.pile === undefined ? null : g?.piles[what.pile]; b.hidden = !on || what.pile !== undefined && (!l || what.n >= Math.max(R.pairs ? 0 : 1, l.length)) || (what.cell !== undefined ? !free() : what.stock && (free() || is('spider') && !g.stock.length)) || what.waste && !g.waste.length || what.home !== undefined && (is('spider') || !g.homes[what.home]); if (b.hidden) continue; let x, z, h = C.H / 2, k, last = true;
      if (what.stock) { [x, z] = C.stock; x += C.slid(g.stock.length - 1); } else if (what.waste) { [x, z] = placeOf(what); k = g.waste.at(-1); } else if (what.home !== undefined) { [x, z] = C.home(what.home); k = g.homes[what.home].at(-1); } else if (what.cell !== undefined) { [x, z] = C.free(what.cell); k = g.cells[what.cell][0]; } else { const all = C.pile(what.pile, Math.max(1, l.length), g.down[what.pile]); [x, z] = all[what.n]; k = l[what.n]; if (what.n < l.length - 1) { last = false; h = (all[what.n + 1][1] - z) / 2; z += h - C.H / 2; } }
      const w = C.W / 2, pts = [[x - w, z + h], [x + w, z + h], [x + w, z - h], [x - w, z - h]].map(([a, c]) => Closeup.onTable([a, 0.004, c])); shapeTo(b, pts, 100 + (R.row && what.pile !== undefined ? R.row(what.pile) : what.n || 0));
      const name = k === undefined ? '' : called_(k)[0].toUpperCase() + called_(k).slice(1); b.setAttribute('aria-label', what.stock ? g.stock.length ? `The pack, ${plural(g.stock.length, 'card')}` : g.waste.length ? 'Go through the pack again' : 'The pack is empty' : what.waste ? name : R.pairs ? what.home !== undefined ? `Cards you’ve taken away, ${g.homes[0].length}` : `${name}, row ${R.row(what.pile) + 1}${R.mixed(g, what) ? ', covered' : ''}` : what.home !== undefined ? `Home pile ${what.home + 1}, ${name || 'empty'}` : what.cell !== undefined ? `Free cell ${what.cell + 1}, ${name || 'empty'}` : !l.length ? `Column ${what.pile + 1}, empty` : what.n < g.down[what.pile] ? `Column ${what.pile + 1}, face down${last && R.covered(g, what.pile) ? '. Turn it over' : ''}` : `Column ${what.pile + 1}, ${name}${last ? '' : ' and the cards on it'}`); b.setAttribute('aria-pressed', same(picked, what));
    }
  }
  const spots = () => { if (!g) return []; const c = clued(), goes = [...(set.klonShow && !over ? targets() : []), ...(c?.to ? [c.to] : [])], out = []; if (!g.stock.length && !free() && !is('spider')) out.push({ p: C.stock, glow: c?.turn ? 0.9 : canPlay() && hover?.stock && g.waste.length && !R.wait?.(g) ? 0.6 : 0 }); g.homes.forEach((l, i) => { if (is('spider') ? i === g.homes.findIndex(h => !h.length) : !l.length || l.length === 1 && picked?.home === i) out.push({ p: C.home(i), glow: goes.some(t => t.home === i) ? 0.9 : 0 }); }); g.cells?.forEach((l, i) => { if (!l.length || picked?.cell === i) out.push({ p: C.free(i), glow: goes.some(t => t.cell === i) ? 0.9 : canPlay() && !picked && hover?.cell === i ? 0.3 : 0 }); }); if (!R.pairs) g.piles.forEach((l, i) => { if (!l.length || picked?.pile === i && !picked.n) out.push({ p: C.pile(i, 1, 0)[0], glow: goes.some(t => t.pile === i) ? 0.9 : 0 }); }); return out; };
  const clue = Hints.of(app, { key: 'klonClue', game: () => over ? null : g, who: () => g.ids[0], can: canPlay, at: () => JSON.stringify([g.piles, g.down, g.waste, g.homes, g.cells]), none: 'I can’t see anything useful to do from here.', clear: () => { if (picked) drop(); note = ''; }, refresh, find: async () => {
    const table = () => JSON.stringify([g.piles, g.down, g.homes, g.cells]), was = table(), hint = await (R.suggest || R.hint)(g), m = hint && { ...hint, ...!hint.from?.waste && !hint.to?.waste && { still: () => table() === was && (!hint.turn || !!R.hint(g)?.turn) } }; // going through the pack doesn't change it
    if (!m) return null; if (m.turn) return { ...m, word: g.stock.length ? is('spider') ? 'Try dealing another row.' : 'Try the pack.' : 'Go through the pack again.' }; if (m.over !== undefined) return { ...m, word: `Turn over the last card in column ${m.over + 1}.` };
    if (R.pairs) return { ...m, word: m.to.home !== undefined ? `Take the ${called_(R.cards(g, m.from)[0])} away.` : `Try the ${called_(R.cards(g, m.from)[0])} with the ${called_(R.cards(g, m.to)[0])}.` };
    const l = R.cards(g, m.from), name = called_(l[0]) + (l.length > 1 ? ', and what’s on it,' : ''); return { ...m, word: m.to.home !== undefined ? `Try taking the ${name} home.` : m.to.cell !== undefined ? `Try the ${name} in a free cell.` : g.piles[m.to.pile].length ? `Try the ${name} on the ${called_(g.piles[m.to.pile].at(-1))}.` : `Try the ${name} in the empty column.` };
  } });
  const clued = () => { const c = canPlay() && clue.now(); return c && (!picked || c.from && same(picked, c.from)) ? c : null; };
  function light() { // what you're holding, what you could pick up, and where it can go if you've asked to see that
    for (const v of views) if (v) v.glow = 0; if (g && !over) { const goes = set.klonShow ? targets() : [], on = (k, n) => { if (k !== undefined) views[k].glow = Math.max(views[k].glow, n); }; if (canPlay() && hover && !drag?.live) { if (hover.stock) on(g.stock.at(-1), 0.4); else if (whole(hover) || !R.pairs && hover.n === g.piles[hover.pile].length - 1) R.cards(g, hover).forEach(k => on(k, 0.4)); } goes.forEach(t => on(listAt(t).at(-1), 0.85)); if (picked) R.cards(g, picked).forEach(k => on(k, 0.6)); const c = clued(); if (c) { if (c.turn) on(g.stock.at(-1), 0.85); else if (c.over !== undefined) on(g.piles[c.over].at(-1), 0.85); else { if (!picked) R.cards(g, c.from).forEach(k => on(k, 0.85)); on(listAt(c.to).at(-1), 0.85); } } } queue();
  }

  // ---- the slip of paper, messages and buttons ----
  function swatch(c) { return tokenOf(`<rect x="2" y="2" width="16" height="16" rx="2.500" fill="${c}" stroke="#0008" stroke-width=".8"/>`); }
  function disc(c, part) { if (part === 'klonpattern') c = LOOKS.klonback[look.klonback].hex; if (part === 'table' || part === 'tablewood') return swatch(c || `rgb(${LOOKS.table[look.table].rgb.map(v => Math.round(Math.min(1, v) ** (1 / 2.2) * 255)).join()})`); const [r, b, l] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), ink = r + b + l > 430 ? '#6d5a45' : '#efe8d8'; return tokenOf(`<rect x="3.600" y="1" width="12.800" height="18" rx="1.600" fill="#f1ead9" stroke="#0008" stroke-width=".7"/><rect x="5" y="2.400" width="10" height="15.200" rx=".8" fill="${c}"/><path d="M5 6.200 8.800 2.400M5 10 12.600 2.400M5 13.800 15 3.800M5.600 17.600 15 7.600M9.400 17.600 15 11.400M13.200 17.600 15 15.200M15 6.200 11.200 2.400M15 10 7.400 2.400M15 13.800 5 3.800M14.400 17.600 5 7.600M10.600 17.600 5 11.400M6.800 17.600 5 15.200" stroke="${ink}" stroke-width=".5" opacity=".75"/>`); }
  const counter = () => disc(LOOKS.klonback[look.klonback].hex);
  function refresh() {
    if (!active) return; $('gameTitle').textContent = NAMES[which(g)]; if (!g) $('sheet').replaceChildren(); else { const n = R.home(g); $('sheet').replaceChildren(el('table', { className: 'slip dominoSlip' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, NAMES[which(g)], ...(free() ? [] : [el('small', { textContent: { klondike: called(g), spider: { 1: 'One suit', 2: 'Two suits', 4: 'Four suits' }[g.suits], pyramid: g.once ? 'Once through' : 'Three times through' }[which(g)] })])), el('th', { textContent: is('pyramid') ? 'Cleared' : 'Cards home', scope: 'col' }))), el('tbody', {}, el('tr', {}, el('th', { scope: 'row' }, el('span', {}, counter(), el('span', { className: 'name', textContent: player(g.ids[0]).name }))), el('td', {}, Hand.number(n, 'kh' + n)))))); }
    app.usePaper(); const done = !!g && over && !busy; $('klonAgain').hidden = !!g && !done; $('klonAgain').textContent = g ? 'Play again' : 'Choose who’s playing'; app.whereNext('klondike', done); $('klonUndo').hidden = !g || over || !set.undoKlon || !g.moves.length; $('klonGiveUp').hidden = !g || over; $('klonGiveUp').disabled = busy; $('klonGiveUp').textContent = g && !g.moves.length ? 'End game' : 'Give up';
    clue.show(); $('status').textContent = message(); light(); show_(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.'; if (over) return busy ? '' : R.home(g) !== R.ALL ? `${count(g, R.home(g))}.` : is('pyramid') ? 'All cleared!' : 'All home!'; if (busy) return ''; if (note) return note; if (drag?.live) return R.pairs ? 'Let go over the card that makes 13 with it.' : 'Let go where it should go.'; if (clue.word() && (!clue.now() || clued())) return clue.word();
    if (picked) { const l = R.cards(g, picked), name = called_(l[0]); if (R.pairs) return `The ${name}. Now click the card that makes 13 with it.`; return `The ${name}${l.length > 1 ? ` and ${plural(l.length - 1, 'card')} on it` : ''}. Now click where to put ${l.length > 1 ? 'them' : 'it'}.`; } if (stuck && set.klonStuck) return `There’s no way to win from here.${set.undoKlon && g.moves.length ? ' You can undo, or give up.' : ''}`;
    if (free()) { const n = g.cells.filter(l => !l.length).length; return g.moves.length ? n ? `${plural(n, 'free cell')} left.` : 'The free cells are all full.' : 'Move a card by dragging it, or by clicking it and then where it goes. The four places on the left are the free cells.'; }
    if (is('spider')) { const n = g.stock.length / 10; return g.moves.length ? n ? `${plural(n, 'more row')} to deal.` : 'There are no more rows to deal.' : 'Move a card by dragging it, or by clicking it and then where it goes. Click the pack to deal another row.'; }
    if (is('pyramid')) { const more = g.left ? ` ${g.left === 1 ? 'Once' : 'Twice'} more through after that.` : ''; return !g.moves.length ? 'Take away two cards that make 13: click one and then the other. Kings go by themselves. Click the pack to turn cards over.' : g.stock.length ? `${plural(g.stock.length, 'card')} left in the pack.${more}` : R.wait(g) || 'The pack’s run out. Click the empty place to go through it again.'; }
    return g.moves.length ? g.stock.length ? `${plural(g.stock.length, 'card')} left in the pack.` : g.waste.length ? 'The pack’s run out. Click the empty place to go through it again.' : 'The pack’s all used.' : 'Move a card by dragging it, or by clicking it and then where it goes. Click the pack to turn cards over.';
  }
  $('klonUndo').onclick = undo;
  $('klonGiveUp').onclick = async () => { if (!canPlay()) return; const game = g; if (!g.moves.length) { if (!await ask('End this game?', 'It won’t count in the results.', 'End game') || game !== g || !canPlay()) return; run++; g = data.current = null; picked = null; note = ''; save(); lay(); refresh(); app.layout(); return app.openPlayers(); } if (!await ask('Give up?', `${is('pyramid') ? `You’ve cleared ${plural(R.home(g), 'card')}` : `You’ve got ${plural(R.home(g), 'card')} home`}. That goes in the results.`, 'Give up') || game !== g || !canPlay()) return; if (picked) drop(); note = ''; record(); save(); finish(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids); }; $('klonAgain').onclick = again;
  addEventListener('keydown', e => { if (!active || e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (drag?.live) return letGo(null, true); if (picked) { drop(); note = ''; refresh(); } });

  // ---- starting ----
  async function start(ids) { // the cards are gathered up, and dealt a row at a time
    const here = ++run, sheet = 1 + Math.floor(Math.random() * 1e6); over = false; busy = true; picked = null; note = ''; stuck = false; asked++; const from = views.map(v => v), game = { ids: [ids[0]], ...RULES[wanted()].deal({ klondike: !!set.klonThree, spider: [1, 2, 4].includes(set.klonSuits) ? set.klonSuits : 1, pyramid: !!set.klonOnce }[wanted()]), moves: [], sheet }; g = data.current = game; data.lineup = [ids[0]]; save();
    if (calm.matches || !from.length) { lay(); busy = false; refresh(); app.layout(); check(); return; }
    const true_ = { piles: game.piles, stock: game.stock }, dealt = []; for (let r = 0; r < 7; r++) game.piles.forEach(l => { if (r < l.length) dealt.push(l[r]); }); game.stock = [...game.stock, ...[...dealt].reverse()]; game.piles = game.piles.map(() => []); const back = () => { game.piles = true_.piles; game.stock = true_.stock; }; // for a moment it's all one pack
    const pack = game.stock, { at } = places(); for (const k of pack) views[k] ??= { ...at[k], p: [C.stock[0], 0.5, C.stock[1] - 1.2], glow: 0, job: null }; setTimeout(() => { if (here === run) for (const k of pack) views[k].k = at[k].k; }, 210); // Spider wants another pack, and may have fewer suits. They change while they're being turned over
    settle({ lead: pack, ms: 420, high: 0.03 }); back(); refresh(); app.layout(); sound(0.6); await app.wait(460); if (here !== run) return; for (const v of views) if (v) { v.over = 0; v.job = null; } order = pack; show_(); sound(0.7, C.stock[0]); await app.wait(160); if (here !== run) return;
    dealt.forEach((k, i) => setTimeout(() => { if (here === run && active) sound(0.35, places().at[k].p[0]); }, i * 46 + 120)); await settle({ lead: dealt, ms: 210, high: 0.06, pack: true, late: k => Math.max(0, dealt.indexOf(k)) * 46 }); if (here !== run) return; busy = false; lay(); refresh(); check();
  }
  // They come from their box on the windowsill the first time, and go wherever they were left.
  async function fetch(from) { // from: where the box is, in the table's own units
    if (!active) return; const { at, list } = places(), here = run; order = [...list]; views = at.map((v, k) => v && { ...v, p: from ? [from[0], from[1] + list.indexOf(k) * T, from[2]] : [v.p[0], 0.5, v.p[2] - 1.2], turn: 0, up: 0, glow: 0, job: null }); show_();
    sound(0.5); for (let i = 1; i < 6; i++) setTimeout(() => { if (here === run) sound(0.35); }, i * 130); await settle({ lead: list, ms: 620, high: 0.16, shade: 0.12, late: k => 60 + list.indexOf(k) / list.length * 400 }); if (here === run) { lay(); refresh(); }
  }
  function show() { active = true; run++; busy = false; note = ''; picked = hover = drag = null; stuck = false; lay(); refresh(); check(); }
  function hide() { active = false; run++; asked++; busy = false; picked = hover = drag = null; for (const { b } of buttons) b.hidden = true; }
  function forget(id) { erase(data, id); if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } } } // a player has been removed

  // ---- what to choose before a game ----
  function picture(three) { const back = LOOKS.klonback[look.klonback].hex, card = (x, y, fill, text = '') => `<rect x="${x}" y="${y}" width="17" height="24" rx="1.600" fill="${fill}" stroke="#0007" stroke-width=".6"/>${text && `<text x="${x + 3.2}" y="${y + 8}" font-family="Georgia, serif" font-weight="700" font-size="7.500" text-anchor="middle" fill="#b4161f">${text}</text>`}`; return svgOf(`<svg viewBox="0 0 58 40" aria-hidden="true">${card(6, 9, '#f1ead9')}<rect x="7.500" y="10.500" width="14" height="21" rx=".8" fill="${back}"/>${three ? card(27, 8, '#fbf6ea', '9') + card(32.5, 8, '#fbf6ea', '4') + card(38, 8, '#fbf6ea', 'Q') : card(30, 8, '#fbf6ea', 'Q')}</svg>`); }
  function drawn(game) { // a small picture of how each game's laid out
    if (game === 'spider' || game === 'pyramid') return other(game); const cells = game === 'freecell', back = LOOKS.klonback[look.klonback].hex, n = cells ? 8 : 7, w = 6, x0 = 29 - (n * 7 - 1) / 2, card = (i, y, fill) => `<rect x="${x0 + i * 7}" y="${y}" width="${w}" height="8.400" rx=".8" fill="${fill}" stroke="#0007" stroke-width=".5"/>`, FACE = '#fbf6ea', NONE = '#0002';
    const top = cells ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => card(i, 2, i === 0 ? FACE : NONE)) : [card(0, 2, back), card(1, 2, FACE), ...[3, 4, 5, 6].map(i => card(i, 2, NONE))]; for (let i = 0; i < n; i++) { const deep = cells ? i < 4 ? 7 : 6 : i + 1; for (let k = 0; k < deep; k++) top.push(card(i, 13 + k * 2.6, cells || k === deep - 1 ? FACE : back)); } return svgOf(`<svg viewBox="0 0 58 40" aria-hidden="true">${top.join('')}</svg>`);
  }
  const tiny = (x, y, w, h, fill) => `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w}" height="${h}" rx=".8" fill="${fill}" stroke="#0007" stroke-width=".5"/>`;
  function other(game) { // and Spider's and Pyramid's
    const back = LOOKS.klonback[look.klonback].hex, FACE = '#fbf6ea', out = []; if (game === 'spider') { for (let i = 0; i < 3; i++) out.push(tiny(3 + i * 1.2, 2, 4.6, 6.6, back)); for (let i = 0; i < 6; i++) out.push(tiny(18.2 + i * 5.3, 2, 4.6, 6.6, '#0002')); for (let i = 0; i < 10; i++) { const n = i < 4 ? 6 : 5; for (let k = 0; k < n; k++) out.push(tiny(2.7 + i * 5.3, 13 + k * 2.6, 4.6, 6.6, k === n - 1 ? FACE : back)); } }
    else { out.push(tiny(5, 2.5, 5.6, 8, back), tiny(12, 2.5, 5.6, 8, FACE)); for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) out.push(tiny(29 - 2.8 + (i - r / 2) * 6.4, 2.5 + r * 4.4, 5.6, 8, FACE)); } return svgOf(`<svg viewBox="0 0 58 40" aria-hidden="true">${out.join('')}</svg>`);
  }
  function suited(n) { // the suits there'll be
    const S = { S: 'M0-5C2-2 5-.5 5 2C5 4.500 1.800 4.800.700 3C.700 4.500 1.200 5.200 2 6H-2C-1.200 5.200-.700 4.500-.700 3C-1.800 4.800-5 4.500-5 2C-5-.5-2-2 0-5Z', H: 'M0 5.500C-2 2.500-5.200.500-5.200-2C-5.200-5-1.200-5.500 0-2.500C1.200-5.500 5.200-5 5.200-2C5.200.500 2 2.500 0 5.500Z', D: 'M0-6L4.200 0L0 6L-4.200 0Z', C: 'M-.700 2C-2 4-5.200 3.200-5.200.600C-5.200-1.200-3.500-2-2.400-1.700C-3.500-3.500-2.200-5.500 0-5.500S3.500-3.500 2.400-1.700C3.500-2 5.200-1.200 5.200.600C5.200 3.200 2 4 .700 2C.700 4 1.200 5 2 6H-2C-1.200 5-.700 4-.700 2Z' }, l = [...'SHDC'].slice(0, n), gap = 13;
    return svgOf(`<svg viewBox="0 0 58 40" aria-hidden="true">${l.map((s, i) => { const x = 29 + (i - (n - 1) / 2) * gap; return `${tiny(x - 5.8, 11.5, 11.6, 17, '#fbf6ea')}<path d="${S[s]}" transform="translate(${x} 20) scale(.72)" fill="${'HD'.includes(s) ? '#b4161f' : '#17181c'}"/>`; }).join('')}</svg>`);
  }
  const passes = once => svgOf(`<svg viewBox="0 0 58 40" aria-hidden="true">${tiny(11, 8, 17, 24, LOOKS.klonback[look.klonback].hex)}<text x="41" y="26" font-family="Georgia, serif" font-weight="700" font-size="17" text-anchor="middle" fill="#3a2a18">×${once ? 1 : 3}</text></svg>`);
  function choices(made, then) {
    const pick_ = (k, title) => { const input = el('input', { type: 'radio', name: 'card game', value: k, checked: wanted() === k, onchange: () => { set.klonGame = k; save(); then(); } }); return el('label', { title }, input, drawn(k), el('span', { textContent: NAMES[k] })); };
    const tile = (key, value, called_, drawing, name, title) => { const input = el('input', { type: 'radio', name: 'shape', value: called_, checked: (set[key] || FIRST[key]) === value, onchange: () => { set[key] = value; save(); then(); } }); return el('label', { title }, input, drawing, el('span', { textContent: name })); }, FIRST = { klonThree: false, klonSuits: 1, klonOnce: false };
    const more = { klondike: () => ['Turning over the pack', tile('klonThree', false, 'one', picture(false), 'One at a time', 'Easier'), tile('klonThree', true, 'three', picture(true), 'Three at a time', 'Harder, as you can only use the top one')],
      spider: () => ['How many suits', tile('klonSuits', 1, 'suits1', suited(1), 'One', 'The easiest: every card’s a spade'), tile('klonSuits', 2, 'suits2', suited(2), 'Two', 'Harder: spades and hearts'), tile('klonSuits', 4, 'suits4', suited(4), 'Four', 'Very hard: two whole packs')],
      pyramid: () => ['Going through the pack', tile('klonOnce', false, 'passes3', passes(false), 'Three times', 'Easier'), tile('klonOnce', true, 'passes1', passes(true), 'Once', 'Much harder: hardly any games can be won like this')] }[wanted()]?.();
    return [el('legend', { textContent: 'Which game' }), el('div', { className: 'looks shapes' }, pick_('klondike', 'Most of the cards start face down, so there’s some luck in it'), pick_('freecell', 'All the cards are face up, and nearly every game can be won'), pick_('spider', 'Two packs in ten columns: a long one, and it can be very hard'), pick_('pyramid', 'Take away pairs that make 13: a quick one, with a lot of luck in it')),
      ...(more ? [el('h3', { textContent: more[0] }), el('div', { className: 'looks shapes' }, ...more.slice(1))] : []), ...[['klonback', 'Backs'], ['klonpattern', 'Pattern'], ['table', 'Table'], ['tablewood', 'Edge']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made(part, name)))];
  }

  // ---- results ----
  const played = id => data.games.filter(y => y.ids[0] === id), won = l => l.filter(wins).length;
  function summary(id) { const l = played(id); return tally(won(l), l.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const rows = everyone().flatMap(p => Object.keys(KINDS).map(k => { const l = played(p.id).filter(y => kind(y) === k); return { p, k, n: l.length, won: won(l), best: Math.max(...l.map(y => y.home)), mean: Math.round(l.reduce((a, y) => a + y.home, 0) / l.length) }; })).filter(y => y.n);
    return [el('h3', { textContent: 'Player records' }), table([['Player', 1], ['Game', 1], ['Won'], ['Games'], ['Best'], ['Average']], rows.map(y => el('tr', {}, name(y.p), cell(KINDS[y.k], 'l'), cell(Hand.number(y.won, 'kw' + y.p.id + y.k), 'pts'), ...[y.n, y.best, y.mean].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }), table([['Player', 1], ['Game', 1], ['Result', 1], ['Date']], data.games.slice(-10).reverse().map(y => el('tr', {}, name(player(y.ids[0])), cell(called(y), 'l'), cell((wins(y) ? 'Won' : `${y.home} ${which(y) === 'pyramid' ? 'cleared' : 'home'}`) + Hints.tag(y, player), 'l'), cell(day(y.date)))))];
  }

  // What comes down when somebody wins: see bits.js.
  const bits = () => Array.from({ length: 20 }, () => { const k = Math.floor(Math.random() * 52), on = draw => (x, w, h) => { x.translate(w / 2, h / 2); x.scale(w / Cards.W, h / Cards.H); draw(x); }; return [Bits.block({ w: 0.92, h: 0.92 * Cards.H / Cards.W, d: 0.02, colour: Cards.EDGE, front: on(x => Cards.front(x, k)), back: on(x => Cards.back(x, LOOKS.klonback[look.klonback].hex)) })]; });

  sort_();
  return { bits, get name() { return NAMES[which(g)]; }, proper: true, solo: true, place: 'klondike', picks: 'which game to play', noun: 'cards', parts: [], rim: 'table', get rules() { return PAGES[g ? which(g) : wanted()]; }, choices, data, start, again, show, hide, fetch, refresh, placeButtons, arrive: () => { refresh(); check(); }, forget, summary, results, inPlay, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, choose, get picked() { return picked; } };
};
