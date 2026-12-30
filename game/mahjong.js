// A game of Mahjong for one: taking the tiles off in pairs, and the results.
// The layouts and rules are in mahjong-rules.js, and the tiles and their pictures in mahjongset.js. `app` holds what main.js shares with every game.
const Mahjong = app => {
  const { $, el, store, save, everyone, player, ask, look, confetti, calm, shapeTo, erase, noGames, tally, svgOf, tokenOf } = app;
  const data = store.mahjong, set = store.settings, R = MahjongRules, M = MahjongSet, { LAYOUTS } = R, smooth = Solid.smooth; // data: { games, lineup, current }

  // ids: who's playing; board: the layout; tiles: the picture on each; gone: the pairs that have been taken off, in order; lie: where each of those is lying beside the board, as { p, o }; hints: how many were asked for; sheet: the marks on the paper.
  let g = data.current, over = false, busy = false, active = false, run = 0, note = '';
  let there = [], views = [], aside = {}, flights = [], picked = -1, hover = -1, shown = []; // there: which tiles are left; views and aside: the tiles as they're drawn, on the board and beside it; flights: the ones being tossed there, as { side, ids, going }; shown: the two a hint has pointed out

  const boardName = () => LAYOUTS[set.mahBoard] ? set.mahBoard : 'turtle', left = () => there.filter(Boolean).length, inPlay = () => !!(g && !over && g.gone.length), canPlay = () => active && !!g && !over && !busy, sound = () => LOOKS.mahtiles[look.mahtiles].sound, felt = () => LOOKS.mahfield[look.mahfield].sound;
  const stuck = () => !!g && left() > 0 && !R.pairs(g.board, g.tiles, there).length, plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;

  // ---- the tiles ----
  const lean = i => { const a = Math.sin(i * 12.9898 + (g || laid || { sheet: 1 }).sheet) * 43758.5, r = a - Math.floor(a); return Q.axis(0, 1, 0, (r - 0.5) * 0.016); }, sitting = i => M.place(g ? g.board : boardName(), i); // nobody lays them perfectly straight
  const show_ = () => Table3D.setPieces([...M.board(), ...views.filter(Boolean), ...Object.values(aside)]);
  const round = v => v.map(x => Math.round(x * 1e4) / 1e4), soft = () => LOOKS.table[look.table].sound === 'felt', lying = side => Object.keys(g.lie).map(Number).filter(i => Math.sign(g.lie[i].p[0]) === side), spot = i => ({ p: g.lie[i].p, q: g.lie[i].o }), put = (i, { p, q }) => { g.lie[i] = { p: round(p), o: round(q) }; };
  function rest() { flights = []; aside = {}; if (!g) return; g.lie ??= {}; g.gone.flat().forEach((i, k) => { if (!g.lie[i]) { const side = k % 2 ? 1 : -1; put(i, { p: TileToss.gap(lying(side).map(spot), side), q: Q.axis(0, 1, 0, Math.random() * 6) }); } aside[i] = M.tileAt(g.lie[i].p, g.tiles[i], i + 1, g.lie[i].o); }); } // everything that's been taken off, where it's come to rest. A game from before they were kept has none of them yet
  let laid = null; // until there's a game to play, it's set out ready for one, as { board, tiles, sheet }
  function lay() { if (!g && laid?.board !== boardName()) laid = { board: boardName(), tiles: R.deal(boardName()).tiles, sheet: 1 + Math.floor(Math.random() * 1e6) }; const { tiles } = g || laid; there = tiles.map(() => true); if (g) g.gone.flat().forEach(i => { there[i] = false; }); rest(); views = there.map((t, i) => t ? M.tileAt(sitting(i), tiles[i], i + 1, lean(i)) : null); show_(); }
  function lift(i, up) { const v = views[i]; if (!v) return; const a = v.p[1], b = sitting(i)[1] + (up ? 0.16 : 0), job = v.job = {}; Table3D.animate(calm.matches ? 1 : 110, t => { if (v.job === job) v.p = [v.p[0], a + (b - a) * smooth(t), v.p[2]]; }); }
  function choose(i) {
    if (!canPlay() || !there[i]) return; shown = []; const why = R.bar(g.board, there, i), x = sitting(i)[0];
    if (why) { note = why === 'over' ? 'There’s another tile on top of that one.' : 'That one’s shut in. It needs its left or right side clear.'; Sound.piece(sound(), sound(), 0.08, x); return refresh(); }
    if (picked === i) { drop(); return refresh(); } const was = picked; if (was >= 0 && R.match(g.tiles[was], g.tiles[i])) return take(was, i);
    note = was >= 0 ? `${R.called(g.tiles[was])} and ${R.called(g.tiles[i]).toLowerCase().replace(/^(east|south|west|north)/, m => m[0].toUpperCase() + m.slice(1))} don’t match.` : ''; if (was >= 0) lift(was, false); picked = i; lift(i, true); Sound.piece(sound(), sound(), 0.14, x); refresh();
  }
  function drop() { if (picked >= 0) { lift(picked, false); Sound.piece(sound(), sound(), 0.12, sitting(picked)[0]); } picked = -1; note = ''; }
  // Off to one side, knocking about any that are in the way. Where they all end up is settled straight away, so closing the game can't lose any. If it's going to hit one that's still moving, it waits for that first.
  function toss(i, side, late) {
    const v = aside[i] = views[i], here = run, others = lying(side), sim = TileToss.toss({ p: v.p, q: v.q }, others.map(spot), side, soft()), ids = [i, ...others]; views[i] = null; v.glow = 0; v.job = null;
    if (sim) sim.moved.forEach(k => put(ids[k], sim.ends[k])); else put(i, { p: TileToss.gap(others.map(spot), side), q: Q.axis(0, 1, 0, Math.random() * 6) });
    const mine = { side, ids: new Set(sim ? sim.moved.map(k => ids[k]) : [i]) }, before = flights.filter(f => f.side === side && [...mine.ids].some(k => f.ids.has(k))).map(f => f.going); flights.push(mine);
    return mine.going = Promise.all([...before, app.wait(late)]).then(() => here === run && (sim ? play(sim, ids) : slide(i))).then(() => { flights = flights.filter(f => f !== mine); });
  }
  function play(sim, ids) { // shows what was worked out
    const here = run, last = sim.frames.length - 1, end = () => sim.moved.forEach(k => { const v = aside[ids[k]]; if (v) { v.p = [...sim.ends[k].p]; v.q = sim.ends[k].q; } }); if (calm.matches) { end(); return Table3D.redraw(); } Sound.clatter(sim.hits, sound());
    return Table3D.animate(sim.duration * 1000, t => { if (here !== run) return; const f = t * last, a = Math.floor(f), b = Math.min(last, a + 1), u = f - a; for (const k of sim.moved) { const v = aside[ids[k]], A = sim.frames[a][k], B = sim.frames[b][k]; if (v) { v.p = A.p.map((x, n) => x + (B.p[n] - x) * u); v.q = Q.slerp(A.q, B.q, u); } } });
  }
  function slide(i) { const v = aside[i], a = v.p, q = v.q, { p, o } = g.lie[i], here = run; return Table3D.animate(calm.matches ? 1 : 520, t => { if (here !== run) return; const e = smooth(t); v.p = a.map((x, k) => x + (p[k] - x) * e + (k === 1 ? 1.5 * Math.sin(Math.PI * e) : 0)); v.q = Q.slerp(q, o, e); }).then(() => { if (here === run) Sound.piece(sound(), felt(), 0.3, p[0]); }); }
  function take(a, b) { // a pair comes off, one to each side; you can carry on with the next while they're going
    const here = run, two = sitting(a)[0] <= sitting(b)[0] ? [a, b] : [b, a]; picked = -1; note = ''; Sound.piece(sound(), sound(), 0.42, sitting(a)[0]); g.gone.push([a, b]); g.lie ??= {}; there[a] = there[b] = false; two.forEach((i, k) => toss(i, k ? 1 : -1, k * 70)); const done = !left(); if (done) record(); save(); show_();
    if (done) busy = true; refresh(); if (done) Promise.all(flights.map(f => f.going)).then(() => { if (here === run) finish(); });
  }
  function undo() { // the last pair goes back, and any that were lying on them drop
    if (!canPlay() || !set.undoMah || !g.gone.length) return; const two = g.gone.pop(), from = two.map(i => aside[i]), falls = []; run++; if (picked >= 0) views[picked].p = sitting(picked); picked = -1; shown = []; note = '';
    const was = two.map(i => g.lie[i]); two.forEach(i => { delete g.lie[i]; there[i] = true; }); rest(); was.forEach(({ p }) => { const side = Math.sign(p[0]), ids = lying(side), sim = TileToss.settle(ids.map(spot), side, soft(), p); if (sim) { sim.moved.forEach(k => put(ids[k], sim.ends[k])); falls.push([sim, ids]); } }); save();
    two.forEach((i, n) => {
      const p = sitting(i), o = lean(i), v = views[i] = M.tileAt(from[n].p, g.tiles[i], i + 1, from[n].q), a = v.p, q = v.q, job = v.job = {}, high = Math.max(a[1], p[1]) + 1.1; Table3D.animate(calm.matches ? 1 : 460 + n * 60, t => { if (v.job !== job) return; const up = smooth(Math.min(1, t / 0.4)), along = smooth(Math.max(0, Math.min(1, (t - 0.15) / 0.6))), down = Math.max(0, (t - 0.6) / 0.4) ** 1.6; v.p = [a[0] + (p[0] - a[0]) * along, t < 0.6 ? a[1] + (high - a[1]) * up : high + (p[1] - high) * down, a[2] + (p[2] - a[2]) * along]; v.q = Q.slerp(q, o, along); }).then(() => { if (v.job === job && active) Sound.piece(sound(), sound(), 0.3, p[0]); });
    }); show_(); falls.forEach(([sim, ids]) => play(sim, ids)); refresh();
  }
  function hint() { if (!canPlay() || !set.mahHint || g.hints >= Hints.MOST) return; const all = R.pairs(g.board, g.tiles, there); if (picked >= 0) drop(); if (!all.length) { note = 'There are no pairs left to take.'; return refresh(); } g.hints++; save(); const now = shown.join(), next = all.filter(p => p.join() !== now); shown = (next.length ? next : all)[Math.floor(Math.random() * (next.length || all.length))]; note = `Here’s a pair: ${[...new Set(shown.map(i => R.called(g.tiles[i])))].join(' and ')}.`; refresh(); }

  // ---- how it ends ----
  function record() { data.games.push({ date: Date.now(), ids: [...g.ids], board: g.board, left: left(), hints: g.hints }); data.current = null; over = true; }
  function finish() {
    const r = data.games.at(-1), name = player(g.ids[0]).name, before = data.games.slice(0, -1).filter(x => x.ids[0] === g.ids[0] && x.board === g.board), best = before.length ? Math.min(...before.map(x => x.left)) : Infinity; busy = false;
    $('overTitle').textContent = r.left ? `${r.left} tiles left` : 'You cleared them all'; $('overNote').textContent = r.left ? 'Every deal can be cleared, and you can have another go at this one.' : `${name} took off all ${LAYOUTS[g.board].count} tiles of the ${LAYOUTS[g.board].name}${r.hints ? ` with ${plural(r.hints, 'hint')}` : ''}.`;
    $('overList').replaceChildren(el('li', {}, counter(), el('span', { className: 'name', textContent: name }), el('span', { className: 'flag', textContent: !before.length ? `First go at the ${LAYOUTS[g.board].name}` : r.left < best ? 'New personal best' : '' }), Hand.number(r.left, 'mo' + r.date))); if (!r.left) { Sound.win(); confetti(220); } $('overDialog').showModal(); refresh();
  }

  // Invisible buttons, one over the face of each tile.
  const buttons = Array.from({ length: 144 }, (_, i) => { const b = el('button', { type: 'button', hidden: true, onclick: () => choose(i) }); b.dataset.for = 'mahjong'; b.addEventListener('pointerenter', () => { hover = i; light(); }); b.addEventListener('pointerleave', () => { if (hover === i) hover = -1; light(); }); $('squares').append(b); return b; });
  function placeButtons() {
    const on = canPlay(), w = M.W / 2, d = M.L / 2; buttons.forEach((b, i) => {
      b.hidden = !on || !there[i]; if (b.hidden) return; const [x, y, z] = sitting(i), top = y + M.H / 2, pts = [[x - w, z + d, top - M.H], [x + w, z + d, top - M.H], [x + w, z + d, top], [x + w, z - d, top], [x - w, z - d, top], [x - w, z + d, top]].map(([a, c, h]) => Table3D.toScreen([a, h, c])); // its near side counts as well as its face
      shapeTo(b, pts, 10 + LAYOUTS[g.board].places[i][2] * 20 + LAYOUTS[g.board].places[i][1]);
      b.setAttribute('aria-label', R.called(g.tiles[i])); b.setAttribute('aria-pressed', picked === i);
    });
  }
  function light() { const open = canPlay() && set.mahFree ? new Set(R.free(g.board, there)) : null; views.forEach((v, i) => { if (v) v.glow = picked === i ? 1 : shown.includes(i) ? 0.85 : canPlay() && hover === i ? 0.5 : open?.has(i) ? 0.32 : 0; }); Table3D.redraw(); }

  // ---- the slip of paper, messages and buttons ----
  function disc(c) { const pale = M.light(c); return tokenOf(`<rect x="3.800" y="1.400" width="12.400" height="17.200" rx="1.800" fill="${c}" stroke="#0008" stroke-width=".8"/><circle cx="10" cy="6.200" r="2.400" fill="none" stroke="${pale ? '#17408f' : '#86b4ff'}" stroke-width="1.200"/><circle cx="10" cy="13.800" r="2.400" fill="none" stroke="${pale ? '#b3151b' : '#ff6f64'}" stroke-width="1.200"/>`); }
  const counter = () => disc(LOOKS.mahtiles[look.mahtiles].hex);
  function refresh() {
    if (!active) return; if (!g) $('sheet').replaceChildren(); else { const n = left(); $('sheet').replaceChildren(el('table', { className: 'slip dominoSlip' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Mahjong', el('small', { textContent: LAYOUTS[g.board].name })), el('th', { textContent: 'Tiles left', scope: 'col' }))), el('tbody', {}, el('tr', {}, el('th', { scope: 'row' }, el('span', {}, counter(), el('span', { className: 'name', textContent: player(g.ids[0]).name }))), el('td', {}, Hand.number(n, 'ml' + n)))))); }
    app.usePaper(); const done = !!g && over && !busy; $('mahAgain').hidden = !!g && !done; $('mahAgain').textContent = g ? 'Play again' : 'Choose a layout'; $('mahSame').hidden = !done || !left(); app.whereNext('mahjong', done); $('mahHint').hidden = !canPlay() || !set.mahHint; $('mahHint').disabled = !!g && g.hints >= Hints.MOST; $('mahHint').textContent = !g || g.hints < Hints.MOST ? `Show me a pair (${Hints.MOST - (g?.hints || 0)} left)` : 'No hints left'; $('mahUndo').hidden = !canPlay() || !set.undoMah || !g.gone.length; $('mahGiveUp').hidden = !g || over; $('mahGiveUp').disabled = busy; $('mahGiveUp').textContent = g && !g.gone.length ? 'End game' : 'Give up';
    $('status').textContent = message(); light(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.'; if (over) return busy ? '' : left() ? `${left()} tiles left.` : 'All clear!'; if (busy) return ''; if (note) return note;
    if (set.mahStuck && stuck()) return `There are no pairs left to take.${set.undoMah && g.gone.length ? ' You can undo, or give up.' : ''}`; return picked >= 0 ? `${R.called(g.tiles[picked])}. Now find its match.` : g.gone.length ? 'Find the next pair.' : 'Find two tiles that match. Each needs its left or right side clear, and nothing on top.';
  }
  $('mahUndo').onclick = undo; $('mahHint').onclick = hint;
  $('mahGiveUp').onclick = async () => { if (!canPlay()) return; const game = g; if (!g.gone.length) { if (!await ask('End this game?', 'It won’t count in the results.', 'End game') || game !== g || !canPlay()) return; run++; g = data.current = null; picked = -1; shown = []; note = ''; save(); lay(); refresh(); app.layout(); return app.openPlayers(); } if (!await ask('Give up?', `There are ${left()} tiles left. That goes in the results.`, 'Give up') || game !== g || !canPlay()) return; if (picked >= 0) drop(); shown = []; note = ''; record(); save(); finish(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids); }; $('mahAgain').onclick = again; $('mahSame').onclick = () => { if (g && over && !busy) start(g.ids, g); };
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && picked >= 0 && !document.querySelector('dialog[open]')) { drop(); refresh(); } });

  // ---- starting ----
  const gather = old => { const from = old.map(v => [v.p, Math.random() * 0.35]); return Table3D.animate(620, t => old.forEach((v, i) => { const [a, late] = from[i], u = Math.max(0, Math.min(1, (t - late) / 0.65)); v.p = [a[0] * (1 - 0.4 * u), a[1] + 2.4 * smooth(u), a[2] + (24 - a[2]) * u * u]; })); }; // swept up, towards you and off the table
  async function start(ids, same) { // the tiles are laid out a layer at a time
    const here = ++run, board = same ? same.board : boardName(), kept = !g && !same && laid?.board === board ? laid : null; laid = null; over = false; busy = true; picked = -1; shown = []; note = ''; g = data.current = { ids: [ids[0]], board, tiles: same ? [...same.tiles] : kept ? kept.tiles : R.deal(board).tiles, gone: [], lie: {}, hints: 0, sheet: kept ? kept.sheet : 1 + Math.floor(Math.random() * 1e6) }; data.lineup = [ids[0]]; save();
    const old = [...views.filter(Boolean), ...Object.values(aside)]; if (old.length && !kept && !calm.matches) { refresh(); await gather(old); if (here !== run) return; } lay(); refresh(); app.layout();
    if (!calm.matches && !kept) {
      const places = LAYOUTS[board].places, top = Math.max(...places.map(p => p[2])) + 1, homes = views.map(v => v.p), wait_ = places.map((p, i) => (p[2] + (p[0] / 30 + p[1] / 60) * 0.9 + (i * 7 % 5) * 0.02) / (top + 0.4) * 0.8), LAND = 0.2, total = 900 + top * 260; let heard = 0;
      views.forEach((v, i) => { v.p = [homes[i][0], 40, homes[i][2]]; }); await Table3D.animate(total, t => { if (here !== run) return; let down = 0; views.forEach((v, i) => { const u = Math.max(0, Math.min(1, (t - wait_[i]) / LAND)), e = 1 - (1 - u) ** 2, h = homes[i]; v.p = u ? [h[0], h[1] + (1 - e) * 4.5, h[2] + (1 - e) * 2] : [h[0], 40, h[2]]; if (u >= 1) down++; }); if (down >= heard + 9) { heard = down; Sound.piece(sound(), felt(), 0.16 + Math.random() * 0.1, (Math.random() - 0.5) * 8); } }); if (here !== run) return; views.forEach((v, i) => { v.p = homes[i]; });
    }
    busy = false; refresh();
  }
  function show() { active = true; run++; busy = false; note = ''; picked = hover = -1; shown = []; lay(); refresh(); }
  function hide() { active = false; run++; picked = hover = -1; flights = []; for (const b of buttons) b.hidden = true; }
  function forget(id) { // a player has been removed
    erase(data, id); if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } }
  }

  // ---- what to choose before a game ----
  function picture(k) { // the layout from above, with the higher tiles paler
    const l = LAYOUTS[k], [w, h] = l.size, W = Math.max(w * 0.76, h * 1.45) + 0.9, H = W / 1.45, x0 = l.mid[0] * 0.76 - W / 2, y0 = l.mid[1] - H / 2;
    return svgOf(`<svg viewBox="${x0} ${y0} ${W} ${H}" aria-hidden="true">${l.places.map(([x, y, z]) => `<rect x="${x / 2 * 0.76 + 0.03 - z * 0.05}" y="${y / 2 + 0.03 - z * 0.07}" width=".7" height=".94" rx=".1" fill="${['#c9ab74', '#d8c08d', '#e6d3a6', '#f2e4c0', '#fdf4d8'][z]}"/>`).join('')}</svg>`);
  }
  function choices(made, then) {
    const tile = k => { const input = el('input', { type: 'radio', name: 'shape', value: k, checked: k === boardName(), onchange: () => { set.mahBoard = k; save(); if (!g && active) lay(); then(); } }); return el('label', { title: `${LAYOUTS[k].count} tiles` }, input, picture(k), el('span', { textContent: LAYOUTS[k].name })); };
    return [el('legend', { textContent: 'Layout' }), el('div', { className: 'looks shapes layouts' }, ...Object.keys(LAYOUTS).map(tile)), ...[['mahtiles', 'Tiles'], ['mahbacks', 'Backs']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made(part, name)))];
  }

  // ---- results ----
  const played = id => data.games.filter(x => x.ids[0] === id), solved = l => l.filter(x => !x.left).length;
  function summary(id) { const l = played(id); return tally(solved(l), l.length, 'Cleared'); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const boardOf = k => (LAYOUTS[k] || { name: '?' }).name, rows = everyone().flatMap(p => Object.keys(LAYOUTS).map(k => { const l = played(p.id).filter(x => x.board === k); return { p, k, n: l.length, won: solved(l), best: Math.min(...l.map(x => x.left)) }; })).filter(x => x.n);
    return [el('h3', { textContent: 'Player records' }), table([['Player', 1], ['Layout', 1], ['Cleared'], ['Games'], ['Fewest left']], rows.map(x => el('tr', {}, name(x.p), cell(boardOf(x.k), 'l'), cell(Hand.number(x.won, 'mw' + x.p.id + x.k), 'pts'), ...[x.n, x.best].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }), table([['Player', 1], ['Layout', 1], ['Result', 1], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, name(player(x.ids[0])), cell(boardOf(x.board), 'l'), cell((x.left ? `${x.left} left` : 'Cleared') + (x.hints ? `, ${plural(x.hints, 'hint')}` : ''), 'l'), cell(day(x.date)))))];
  }
  const state = () => inPlay() ? `Carry on: ${player(g.ids[0]).name}, ${g.tiles.length - g.gone.length * 2} tiles left` : '1 player, and every deal can be cleared';

  // What comes down when somebody wins: see bits.js.
  const bits = () => {
    const c = LOOKS.mahtiles[look.mahtiles].hex, under = LOOKS.mahbacks[look.mahbacks].hex, { cw, ch, cols, rows } = M.cells, s = Object.assign(document.createElement('canvas'), { width: cw * cols, height: ch * rows }); M.sheet(M.light(c))(s.getContext('2d'));
    return Array.from({ length: 16 }, () => { const n = Math.floor(Math.random() * 42), two = way => (x, w, h) => { x.fillStyle = under; way ? x.fillRect(0, h * (way > 0 ? 0.55 : 0), w, h * 0.45) : x.fillRect(0, 0, w * 0.45, h); }; return [Bits.block({ w: 0.86, h: 1.14, d: 0.56, colour: c, front: (x, w, h) => x.drawImage(s, n % cols * cw, Math.floor(n / cols) * ch, cw, ch, w * 0.04, h * 0.04, w * 0.92, h * 0.92), back: under, sides: [(x, w, h) => { x.fillStyle = under; x.fillRect(w * 0.55, 0, w * 0.45, h); }, two(0), two(1), two(-1)] })]; });
  };

  return { bits, name: 'Mahjong', proper: true, solo: true, picks: 'a layout', noun: 'tiles', parts: ['mahtiles'], rim: 'mahframe', rules: 'mahjongRules', get corner() { return [M.size.hx, 0.5, M.size.z - M.size.hz]; }, choices, data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose };
};
