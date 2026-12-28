// A game with letter tiles: making words on the board from the letters on your rack, challenging them, the scores and the results.
// The rules are in letters-rules.js, the words in words.js, and the shapes and pictures in lettersboard.js. `app` holds what main.js shares with every game.
const Letters = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, shapeTo, erase, noGames, tally, tokenOf } = app, R = LettersRules, B = LettersBoard, NAME = 'Letter Grid';
  const data = store.letters, set = store.settings, smooth = Solid.smooth, HELD = 1.0; // data: { games, lineup, current }

  // ids: the players, in the order they take turns; s: the game, as in letters-rules.js; near: who's sitting nearest us; put: the letters that have been put on the board this turn but not
  // played yet, as { at, id, as }; won: who has won, or -2 for a draw.
  let g = data.current, over = false, busy = false, active = false, run = 0, note = '', said = '', seen = false;
  let views = [], sel = -1, drag = null, hover = -1, aim = -1, swapping = null, ghost = null, marks = [], bright = [], drawing = null; // marks: the squares a hint's pointing out; drawing: while you all draw to see who starts, the letters that have come out of the bag, as { letter: square }; views: what's drawn, one for each letter; sel: the one that's picked up; aim: the square it would go on; swapping: the ones that are going back in the bag; bright: the word that's just been played

  const s = () => g.s, nameOf = p => player(g.ids[p]).name, isCpu = p => !!levelOf(player(g.ids[p])), people = () => g.ids.map((_, p) => p).filter(p => !isCpu(p)), inPlay = () => !!(g && !over && s().begun), going = () => !!g && !over && !s().end;
  const back = Undo.of(app, { key: 'undoLet', button: 'letUndo', game: () => over ? null : g, can: () => active && !busy && !drag?.live && going(), show: () => show() });
  const hides = () => set.letHide && people().length > 1, open = () => !!g && (over || !!s().end || !hides() || seen), myTurn = () => active && going() && !busy && !isCpu(s().turn) && s().turn === g.near && !R.ready(s()) && s().out < 0, canPlay = () => myTurn() && open(), doubting = () => active && going() && !busy && !isCpu(s().turn) && !!s().last?.open && !g.put.length && !swapping;
  const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`, list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`, mine = () => g ? s().racks[g.near] : [], placed = id => g.put.find(c => c.id === id);
  const sound = () => LOOKS.lettiles[look.lettiles].sound, ground = () => LOOKS.letfield[look.letfield].sound, tap = (power, x = 0, rack) => Sound.piece(sound(), rack ? LOOKS.letracks[look.letracks].sound : ground(), power, x);

  // ---- where everything is ----
  const seats = () => g ? { 2: [0, 2], 3: [0, 1, 3], 4: [0, 1, 2, 3] }[g.ids.length] : [0, 2], seatOf = p => seats()[(p - g.near + g.ids.length) % g.ids.length], lean = (id, k) => { const v = Math.sin((id + 1) * 12.9898 + k * 78.233 + (g?.sheet || 0)) * 43758.5; return (v - Math.floor(v) - 0.5) * 2; }; // nobody puts them down perfectly straight
  const onBoard = (at, id) => { const [x, y, z] = B.spot(at); return { p: [x + lean(id, 1) * 0.008, y, z + lean(id, 2) * 0.008], q: Q.axis(0, 1, 0, lean(id, 3) * 0.022) }; };
  function poses() { // where each letter should be, and what's showing on it
    const out = R.TILES.map(() => ({ ...B.inBag(), face: 0, bag: true })); if (!g) return out; if (drawing) { for (const [id, at] of Object.entries(drawing)) out[id] = { ...onBoard(at, +id), face: B.faceOf(+id) }; return out; } s().board.forEach((id, at) => { if (id >= 0) out[id] = { ...onBoard(at, id), face: B.faceOf(id, s().as[id]) }; });
    s().racks.forEach((r, p) => r.forEach((id, i) => { const own = p === g.near, shown = own ? open() : over || !!s().end; out[id] = { ...B.onRack(seatOf(p), i, own && !shown), face: shown ? B.faceOf(id) : 0 }; })); for (const c of g.put) out[c.id] = { ...onBoard(c.at, c.id), face: B.faceOf(c.id, c.as) };
    if (sel >= 0 && !placed(sel)) out[sel] = lifted(out[sel]); for (const id of swapping || []) out[id] = lifted(out[id]); return out;
  }
  const lifted = to => ({ ...to, p: [to.p[0], to.p[1] + 0.20, to.p[2] - 0.12] });
  const show_ = () => Table3D.setPieces([...B.board(seats()), ...views.filter(v => v.out), ...marks, ...(ghost ? [ghost] : [])]), wear = (id, face) => { views[id].print = B.printOf(face); };
  function put() { B.lean = app.above() ? B.LAID : B.MINE; sel = -1; swapping = null; ghost = null; marks = []; bright = []; drawing = null; B.around = seats(); const at = poses(); views = at.map((to, id) => ({ ...B.tileAt(to.p, to.face, id, to.q), out: !to.bag })); show_(); } // everything straight where it belongs
  // Moves a letter: up, across and down if there's a `high`, or straight there. In and out of the bag it slides through the opening first. A later job for the same one takes over.
  function carry(id, to, ms, high) {
    const v = views[id], q = v.q, job = v.job = {}, by = B.byBag(), out = high !== undefined && !v.out, back = high !== undefined && to.bag, a = v.p, p = out ? by : a, end = back ? by : to.p; if (high !== undefined) high = Math.max(high, p[1], end[1]); v.home = to; if (!v.out) { v.out = true; show_(); } if (to.face) wear(id, to.face);
    return Table3D.animate(calm.matches ? 40 : ms, t => {
      if (v.job !== job) return; const T = 0.24, u = out ? Math.max(0, (t - T) / (1 - T)) : back ? Math.min(1, t / (1 - T)) : t, slip = out && t < T ? [a, by, t / T] : back && t > 1 - T ? [by, to.p, (t - 1 + T) / T] : null; if (slip) { v.p = slip[0].map((x, k) => x + (slip[1][k] - x) * slip[2]); if (t === 1) { v.p = to.p; v.q = to.q; v.out = false; show_(); } return; } const along = high === undefined ? smooth(u) : smooth((u - 0.10) / 0.72), up = smooth(u / 0.30), down = smooth((u - 0.70) / 0.30);
      v.p = [p[0] + (end[0] - p[0]) * along, high === undefined ? p[1] + (end[1] - p[1]) * along : u < 0.70 ? p[1] + (high - p[1]) * up : high + (end[1] - high) * down, p[2] + (end[2] - p[2]) * along]; v.q = u < 1 ? Q.slerp(q, to.q, along) : to.q; if (t === 1) { v.p = to.p; wear(id, to.face); if (to.bag) { v.out = false; show_(); } }
    });
  }
  const off = (id, to) => views[id].out !== !to.bag || !to.bag && (Math.hypot(...to.p.map((x, k) => x - views[id].p[k])) > 0.002 || Math.abs(Q.dot(views[id].q, to.q)) < 0.99999);
  async function settle(ms = 260, not = []) { // everything that isn't where it should be goes there: on and off the racks, and in and out of the bag one at a time
    const at = poses(), here = run, go = at.map((to, id) => id).filter(id => !not.includes(id) && id !== drag?.id && off(id, at[id])); at.forEach((to, id) => { if (views[id].out && !to.bag && !go.includes(id)) wear(id, to.face); }); let n = 0;
    await Promise.all(go.map(async id => { const to = at[id], bag = to.bag || !views[id].out, far = Math.hypot(to.p[0] - views[id].p[0], to.p[2] - views[id].p[2]) > 1.2; if (!bag) return carry(id, to, far ? ms + 160 : ms, far ? HELD : undefined); await wait(calm.matches ? 0 : n++ * 95); if (here !== run) return; await carry(id, to, 540, 1.75); if (here === run) tap(to.bag ? 0.07 : 0.16, to.p[0], !to.bag); })); Table3D.redraw();
  }

  // ---- the game going round ----
  const WHY = { none: '', line: 'The letters have to go in one straight line, across or down.', gap: 'There’s a gap. The letters have to join up into one word.', middle: 'The first word has to cover the star in the middle.', two: 'The first word needs at least two letters.', touch: 'It has to join on to a letter that’s already on the board.', barred: 'That word isn’t allowed in this game.' };
  async function onwards() { // gets ready for whoever's turn it is
    if (!active || !going()) return refresh(); if (R.ready(s())) return finish(); const p = s().turn; sel = -1; swapping = null;
    if (isCpu(p)) { refresh(); return computerTurn(); }
    if (g.near !== p) { const here = ++run; busy = true; seen = false; g.near = p; save(); refresh(); await settle(520); if (here !== run) return; busy = false; tap(0.2, 0, true); } refresh();
  }
  const keep = () => { const { put } = g; g.put = []; back.keep(); g.put = put; }; // it goes back with your letters on your rack
  async function makeMove(cells, sure) { // sure: a friend's, that's been checked against the word list
    const p = s().turn, human = !isCpu(p), here = ++run; busy = true; sel = -1; note = ''; bright = []; if (human) { keep(); sure = set.letCheck; } Online.did(g, g.ids[p], ['play', cells, sure ? 1 : 0]); const r = R.play(s(), cells); g.put = []; if (sure || !human && !people().length) R.settle(s()); // Everything is settled and saved first, so closing the game partway through can't undo a move.
    said = `${nameOf(p)} played ${list(r.words.map(w => w.text))} for ${many(r.score, 'point')}${r.all ? `, with ${R.ALL} for using all seven` : ''}.`; save(); refresh();
    if (!human) for (const c of cells) { carry(c.id, { ...onBoard(c.at, c.id), face: B.faceOf(c.id, c.as) }, 420, HELD).then(() => { if (here === run) tap(0.34, views[c.id].p[0]); }); await wait(calm.matches ? 0 : 150); if (here !== run) return; }
    await wait(human ? 60 : 420); if (here !== run) return; const ids = r.words[0].cells.map(at => s().board[at]); bright = ids; if (!calm.matches) Table3D.animate(800, t => { for (const id of ids) if (bright === ids) views[id].glow = 0.55 * Math.sin(t * Math.PI); }).then(() => { if (bright === ids) { bright = []; light(); } });
    await settle(); await wait(human ? 250 : 120); if (here !== run) return; busy = false; onwards();
  }
  async function noGo() { const p = s().turn, here = ++run; if (!isCpu(p)) keep(); Online.did(g, g.ids[p], ['pass']); R.pass(s()); g.put = []; said = `${nameOf(p)} passed.`; note = ''; busy = true; save(); refresh(); await settle(); await wait(isCpu(p) ? 500 : 200); if (here !== run) return; busy = false; onwards(); }
  const sameBag = b => Array.isArray(b) && b.length === s().bag.length && [...b].sort().join() === [...s().bag].sort().join(); // the same letters, in the order that they came out in on a friend's computer
  async function change(ids, bag) { // some letters are swapped for new ones
    const p = s().turn, here = ++run; busy = true; if (!isCpu(p)) keep(); g.put = []; R.swap(s(), ids); if (bag && sameBag(bag)) s().bag = [...bag]; Online.did(g, g.ids[p], ['swap', ids, [...s().bag]]); swapping = null; sel = -1; note = ''; said = `${nameOf(p)} swapped ${many(ids.length, 'letter')}.`; save(); refresh(); await settle(); await wait(250); if (here !== run) return; busy = false; onwards();
  }
  async function challenge(got) { // by whoever's turn it is
    const by = s().turn, l = s().last, free = got ? got.free : set.letFree, r = R.challenge(s(), free), here = ++run, wrong = r.wrong.map(w => w.text); busy = true; note = ''; sel = -1; bright = []; if (got && sameBag(got.bag)) s().bag = [...got.bag]; Online.did(g, g.ids[by], ['doubt', free ? 1 : 0, [...s().bag]]); save();
    said = r.right ? `${nameOf(by)} challenged. ${list(wrong)} ${wrong.length > 1 ? 'aren’t' : 'isn’t'} in the word list, so ${nameOf(l.p)} takes the letters back and loses the ${many(l.score, 'point')}.` : `${nameOf(by)} challenged, but ${l.words.length > 1 ? 'those are all real words' : `${l.words[0].text} is a real word`}${free ? '.' : `, so ${nameOf(by)} misses a turn.`}`; refresh();
    if (r.right) await settle(420); await wait(isCpu(by) ? 900 : 350); if (here !== run) return; busy = false; onwards();
  }

  // ---- the computer's turn ----
  async function computerTurn() {
    const game = g, mine_ = run, here = () => active && g === game && mine_ === run && going() && isCpu(s().turn), pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(80); return here(); }, level = levelOf(player(g.ids[s().turn]));
    if (g.net) { // a friend, at another computer
      const p = s().turn, own = l => Array.isArray(l) && l.length > 0 && l.length <= R.HAND && new Set(l).size === l.length && l.every(id => s().racks[p].includes(id)), out = () => s().out >= 0;
      return Online.turn(g, () => pause(0), {
        play: (cells, sure) => { if (out() || !Array.isArray(cells) || !own(cells.map(c => c?.id)) || !cells.every(c => Number.isInteger(c.at) && c.at >= 0 && c.at < R.CELLS && s().board[c.at] < 0 && (R.TILES[c.id] || Number.isInteger(c.as) && c.as > 0 && c.as < 27))) return false; cells = cells.map(c => ({ at: c.at, id: c.id, ...(R.TILES[c.id] ? {} : { as: c.as }) })); return R.judge(s(), cells).ok && makeMove(cells, !!sure); },
        pass: () => !out() && noGo(), swap: (ids, bag) => !out() && R.canSwap(s()) && own(ids) && Array.isArray(bag) && change(ids, bag), doubt: (free, bag) => !!s().last?.open && Array.isArray(bag) && challenge({ free: !!free, bag }), accept: () => out() && !!s().last?.open && accept(),
      });
    }
    if (!await pause(700)) return; if (R.doubts(s(), level)) { if (await pause(900)) challenge(); return; } if (s().last?.open) { R.settle(s()); if (R.ready(s())) return finish(); }
    const thinking = R.think(s(), level); if (!await pause(650)) return; const m = await thinking; if (!await pause(0)) return; if (m.cells) makeMove(m.cells); else if (m.swap) change(m.swap); else noGo();
  }

  // ---- how it ends ----
  async function finish() {
    const here = ++run, e = R.finish(s()), out = s().out, left = e.left.reduce((a, b) => a + b, 0); g.won = e.won; data.games.push({ date: Date.now(), ids: [...g.ids], scores: [...s().scores], winner: e.won, best: s().best.map(b => b && { ...b }), ...Hints.kept(g) }); data.current = null; over = true; busy = true; seen = true; note = ''; g.put = []; save();
    const how = out >= 0 ? `${nameOf(out)} used up every letter${left ? `, and gains the ${many(left, 'point')} left on the other racks` : ''}.` : 'Everyone passed twice running.'; said = how; refresh(); await settle(420); await wait(700); if (here !== run) return; busy = false; refresh();
    const won = e.won; $('overTitle').textContent = won === -2 ? 'It’s a draw' : `${nameOf(won)} wins`; const top = s().best.map((b, p) => b && { ...b, p }).filter(Boolean).sort((a, b) => b.score - a.score)[0]; $('overNote').textContent = `${how} Everyone else loses what they had left.${top ? ` The best move was ${nameOf(top.p)}’s ${top.word}, for ${top.score}.` : ''}`.replace('running. Everyone else', 'running. Everyone') + Hints.note(data.games.at(-1), player);
    const order = g.ids.map((_, p) => p).sort((a, b) => (b === won) - (a === won) || s().scores[b] - s().scores[a]); $('overList').replaceChildren(...order.map(p => el('li', {}, counter(), el('span', { className: 'name', textContent: nameOf(p) }), el('span', { className: 'flag', textContent: e.left[p] ? `${e.left[p]} left over` : '' }), Hand.number(s().scores[p], 'lo' + p))));
    Sound.win(); if (won >= 0 && !isCpu(won) || !people().length) confetti(220); $('overDialog').showModal(); refresh();
  }

  // ---- putting letters on the board ----
  const free = at => at >= 0 && s().board[at] < 0 && !g.put.some(c => c.at === at), slotAt = (x, z) => z > B.SEATS[0].p[1] - 0.45 && Math.abs(x) < 2.9 ? Math.max(0, Math.min(6, Math.round(x / B.STEP) + 3)) : -1;
  function drop() { const id = sel; sel = -1; if (id >= 0) settle(140); }
  async function place(id, at) { // a letter goes on a square. A blank has to be told what it is
    if (!canPlay() || !free(at)) return backTo(id); let as; const was = placed(id), here = run; g.put = g.put.filter(c => c.id !== id); note = said = '';
    if (!R.TILES[id]) { as = was?.as; if (!as) { sel = id; busy = true; carry(id, { ...onBoard(at, id), p: [B.spot(at)[0], 0.32, B.spot(at)[2]], face: 0 }, 160); light(); as = await letter(); if (here !== run) return; busy = false; if (!as) { sel = -1; save(); settle(200); return refresh(); } } }
    sel = -1; g.put.push({ at, id, ...(as ? { as } : {}) }); save(); refresh(); const to = { ...onBoard(at, id), face: B.faceOf(id, as) }, far = Math.hypot(to.p[0] - views[id].p[0], to.p[2] - views[id].p[2]) > 0.8; carry(id, to, far ? 300 : 120, far ? HELD * 0.8 : undefined).then(() => { if (active && placed(id)?.at === at) tap(0.36, to.p[0]); });
  }
  function backTo(id) { sel = -1; if (g && placed(id)) { g.put = g.put.filter(c => c.id !== id); save(); } settle(240).then(() => active && tap(0.16, 0, true)); refresh(); } // back on the rack
  function order(id, to) { // moves a letter along the rack
    const r = mine(), from = r.indexOf(id); if (from < 0) return; r.splice(from, 1); r.splice(to, 0, id); g.put = g.put.filter(c => c.id !== id); sel = -1; save(); settle(170).then(() => active && tap(0.14, 0, true)); refresh();
  }
  function letter() { // which letter a blank stands for
    return new Promise(done => { let got = 0; $('letterPick').replaceChildren(...[...R.ABC].map((c, i) => el('button', { type: 'button', textContent: c.toUpperCase(), onclick: () => { got = i + 1; $('letterDialog').close(); } }))); $('letterDialog').addEventListener('close', () => done(got), { once: true }); $('letterDialog').showModal(); });
  }
  function choose(i) { // a click on a place on your rack
    const id = mine()[i]; if (!canPlay() || id === undefined) return; note = '';
    if (swapping) { if (swapping.includes(id)) swapping = swapping.filter(x => x !== id); else swapping.push(id); tap(0.1, 0, true); settle(130); return refresh(); }
    if (placed(id)) { if (sel >= 0) order(sel, i); return; } if (sel === id) { drop(); return refresh(); } if (sel >= 0) return order(sel, i); sel = id; tap(0.12, 0, true); settle(130); refresh();
  }
  function click(at) { if (!canPlay() || swapping) return; const c = g.put.find(c => c.at === at); if (c) return backTo(c.id); if (sel >= 0) place(sel, at); }
  function play() {
    if (!canPlay() || !g.put.length) return; if (sel >= 0) drop(); const r = R.judge(s(), g.put); if (!r.ok) { note = WHY[r.why]; return refresh(); }
    if (set.letCheck && !r.real) { const bad = r.words.filter(w => !w.real).map(w => w.text); note = `${list(bad)} ${bad.length > 1 ? 'aren’t' : 'isn’t'} in the word list.`; return refresh(); } makeMove(g.put.map(c => ({ ...c })));
  }

  // ---- dragging ----
  function grab(e, id) { if (!e.button && !drag && canPlay() && !swapping && id !== undefined) drag = { pointer: e.pointerId, id, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false }; }
  const over_ = d => { const [x, z] = Table3D.fromScreen(d.x, d.y, 0.3), at = B.under(x, z); return { x, z, at: at >= 0 && (free(at) || placed(d.id)?.at === at) ? at : -1, slot: slotAt(x, z) }; };
  function pull(e) {
    if (!drag || e.pointerId !== drag.pointer) return; drag.x = e.clientX; drag.y = e.clientY; if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    if (!canPlay()) { drag = null; return; } const was = sel; sel = drag.id; if (was >= 0 && was !== sel) settle(140, [sel]); note = said = ''; drag.live = true; views[sel].job = {}; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  function follow(now, before, d) { // each frame, it catches up with the pointer, and is drawn towards a square it can go on
    if (drag !== d) return; const v = views[d.id], k = 1 - Math.exp(-Math.min(0.05, (now - before) / 1000) * 24), o = over_(d); let { x, z } = o, q = [0, 0, 0, 1], y = 0.42; if (o.at >= 0) { const [a, , b] = B.spot(o.at); x += (a - x) * 0.5; z += (b - z) * 0.5; } else if (o.slot >= 0) { q = B.onRack(0, 0).q; y = 0.62; }
    [x, z] = Table3D.onCloth([x, z]); v.p = [v.p[0] + (x - v.p[0]) * k, v.p[1] + (y - v.p[1]) * k, v.p[2] + (z - v.p[2]) * k]; v.q = Q.slerp(v.q, q, k * 0.7); if (aim !== o.at) { aim = o.at; light(); } Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  let dropped = 0; // when a drag last ended, so the click that follows it is ignored
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.pointer) return; const d = drag; document.body.classList.remove('dragging'); drag = null; aim = -1; if (!d.live) return; if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; } dropped = performance.now();
    const o = over_(d); if (cancelled || !canPlay()) return backTo(d.id); if (o.at >= 0) { const was = placed(d.id); if (was?.at === o.at) { sel = -1; settle(120); return refresh(); } return place(d.id, o.at); } if (o.slot >= 0) return order(d.id, o.slot); backTo(d.id);
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));
  addEventListener('keydown', e => { if (!active || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') { if (drag?.live) letGo(null, true); else if (sel >= 0) { drop(); refresh(); } else if (swapping) stopSwap(); } if (e.key === 'Enter' && !e.repeat && !e.target.closest?.('button, input') && g?.put.length) play(); });

  // ---- an invisible button over every square, and every place on your rack; and a name card by everyone's ----
  const button = (act, i, held) => { const b = el('button', { type: 'button', hidden: true, onclick: () => { if (performance.now() - dropped > 80) act(i); } }); b.dataset.for = 'letters'; b.addEventListener('pointerdown', e => grab(e, held(i))); $('squares').append(b); return b; };
  const cells = Array.from({ length: R.CELLS }, (_, i) => { const b = button(click, i, i => g?.put.find(c => c.at === i)?.id), on = to => { if (!drag) { aim = to ? i : aim === i ? -1 : aim; light(); } }; b.addEventListener('pointerenter', () => on(true)); b.addEventListener('pointerleave', () => on(false)); b.addEventListener('focus', () => on(true)); b.addEventListener('blur', () => on(false)); return b; });
  const slots = Array.from({ length: R.HAND }, (_, i) => { const b = button(choose, i, i => { const id = mine()[i]; return id === undefined || placed(id) ? undefined : id; }); b.addEventListener('pointerenter', () => { hover = i; light(); }); b.addEventListener('pointerleave', () => { if (hover === i) { hover = -1; light(); } }); return b; }), cards = [0, 1, 2, 3].map(() => { const c = el('span', { className: 'placeCard', hidden: true }); c.setAttribute('aria-hidden', 'true'); $('squares').append(c); return c; });
  // A hint lights up the letters to use and the squares they go on, but not which goes where: the word's still yours to find. It's one that most people would know, if there is one.
  const clue = Hints.of(app, { key: 'letClue', game: () => over || g?.s.end ? null : g, who: () => g.ids[s().turn], can: () => canPlay() && !swapping, at: () => [s().turn, s().board.join(), [...mine()].sort((a, b) => a - b).join()].join('|'), none: 'I can’t see a word you could make.', clear: () => { note = said = ''; }, refresh,
    find: async () => {
      const rack = [...mine()], now = s(), breathe = () => new Promise(r => setTimeout(r)); let all = await R.find(now, rack, 3, true, breathe); if (!all.length) all = await R.find(now, rack, 4, true, breathe); if (!all.length) return null;
      const worth = m => { if (!now.bag.length) return m.score; const used = R.cellsOf(rack, m).map(c => c.id); return m.score + 0.6 * R.keeping(rack.filter(id => !used.includes(id)).map(id => R.TILES[id])); }, best = all.map(m => [worth(m), m]).reduce((a, b) => b[0] > a[0] ? b : a)[1], to = R.cellsOf(rack, best), one = to.length < 2; // using up a blank or an S for a few more points isn't worth it
      return { ids: to.map(c => c.id), cells: to.map(c => c.at), word: `${one ? 'The letter that’s lit up makes a word on the square that’s marked' : `The ${to.length} letters that are lit up make a word on the squares that are marked`}, for ${many(best.score, 'point')}.` };
    } });
  function light() { // the letters that are picked up or pointed at, and the square one would go on
    if (!active || !g) return; const on = canPlay(), c = on && !swapping && clue.now(), to = c ? c.cells.filter(free) : []; views.forEach((v, id) => { if (bright.includes(id)) return; const i = on ? mine().indexOf(id) : -1; v.glow = id === sel || swapping?.includes(id) ? 0.55 : i >= 0 && !placed(id) && i === hover && !drag ? 0.35 : on && !drag && sel < 0 && aim >= 0 && placed(id)?.at === aim ? 0.35 : c && c.ids.includes(id) && !placed(id) ? 1 : 0; });
    const next = on && sel >= 0 && aim >= 0 && free(aim) ? aim : -1, fresh = marks.map(m => m.at).join() !== to.join(); if (fresh) marks = to.map(at => ({ ...B.hintAt(at), at })); if (fresh || (ghost?.at ?? -1) !== next) { ghost = next < 0 ? null : { ...B.markAt(next), at: next }; show_(); } else Table3D.redraw();
  }
  const T = B.TILE / 2, CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function cover(b, pts3) { const pts = pts3.map(p => Table3D.toScreen(p)); shapeTo(b, pts); }
  const nameAt = at => `${'ABCDEFGHIJKLMNO'[at % 15]}${Math.floor(at / 15) + 1}`, said_ = { T: ', triple word', D: ', double word', t: ', triple letter', d: ', double letter', '.': '' }, called = id => R.TILES[id] ? R.char(R.TILES[id]).toUpperCase() : 'blank';
  function placeButtons() {
    const on = canPlay(); cells.forEach((b, at) => { const c = on && g.put.find(c => c.at === at); b.hidden = !on || !!swapping || !c && (sel < 0 || !free(at)); if (b.hidden) return; const [x, , z] = B.spot(at), h = B.CELL / 2; cover(b, CORNERS.map(([i, j]) => [x + i * h, c ? B.H : 0, z + j * h])); b.setAttribute('aria-label', c ? `${called(c.id)} on ${nameAt(at)}. Take it back` : `Put it on ${nameAt(at)}${said_[R.BONUS[at]]}`); });
    slots.forEach((b, i) => { const id = mine()[i]; b.hidden = !on || id === undefined || placed(id) && sel < 0; if (b.hidden) return; let { p, q } = B.onRack(0, i); if (id === sel || swapping?.includes(id)) p = lifted({ p }).p; cover(b, CORNERS.map(([x, z]) => Q.rot(q, [x * B.STEP / 2, B.H / 2, z * (T + 0.03)]).map((v, k) => v + p[k]))); b.setAttribute('aria-label', placed(id) ? 'An empty place on your rack' : `Your ${called(id)}${id === sel ? ', picked up' : ''}`); b.setAttribute('aria-pressed', id === sel || !!swapping?.includes(id)); });
    cards.forEach((c, p) => { c.hidden = !active || !g || p >= g.ids.length; if (c.hidden) return; const seat = seatOf(p), [x, z] = [[-2.75, 5.85], [-6.35, 2.55], [-2.75, -5.95], [6.35, 2.55]][seat], [sx, sy] = Table3D.toScreen([x, TABLE_Y + 0.1, z]); c.textContent = nameOf(p); c.classList.toggle('now', going() && s().turn === p); c.style.left = sx + 'px'; c.style.top = sy + 'px'; c.style.transform = `translate(${['-100%', '-50%', '-100%', '-50%'][seat]}, ${seat % 2 ? '0' : '-50%'}) rotate(${[-2, 1.5, 1.2, -1.5][seat]}deg)`; });
  }

  // ---- the slip of paper, messages and buttons ----
  function disc(c) { const pale = B.light(c); return tokenOf(`<rect x="1.500" y="1.500" width="17" height="17" rx="2.200" fill="${c}" stroke="#0008" stroke-width=".9"/><text x="9.200" y="14.600" text-anchor="middle" font-family="Gill Sans MT, Segoe UI, sans-serif" font-weight="600" font-size="13" fill="${pale ? '#1d1713' : '#f6ecd4'}">W</text>`); }
  const counter = () => disc(LOOKS.lettiles[look.lettiles].hex);
  function refresh() {
    if (!active) return; if (!g) $('sheet').replaceChildren(); else $('sheet').replaceChildren(el('table', { className: 'slip dominoSlip' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, NAME, el('small', { textContent: s().bag.length ? `${many(s().bag.length, 'letter')} in the bag` : 'The bag’s empty' })), el('th', { textContent: 'Score', scope: 'col' }))), el('tbody', {}, ...g.ids.map((_, p) => el('tr', { className: going() && s().turn === p ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counter(), el('span', { className: 'name', textContent: nameOf(p) }))), el('td', {}, Hand.number(s().scores[p], `ls${p}_${s().scores[p]}`)))))));
    app.usePaper(); const done = !!g && over && !busy, me = canPlay(), cover_ = active && going() && !busy && !isCpu(s().turn) && !open() && s().turn === g.near && s().out < 0, doubt = doubting(), last = doubt && s().out >= 0, free_ = me && !swapping, some = free_ && g.put.length > 0;
    $('letAgain').hidden = !!g && !done; $('letAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('letters', done); $('letShow').hidden = !cover_; if (cover_) $('letShow').textContent = `${nameOf(s().turn)}, show my letters`;
    $('letPlay').hidden = !some; $('letBack').hidden = !some; $('letChallenge').hidden = !doubt; $('letAccept').hidden = !last; $('letShuffle').hidden = !free_ || some; $('letSwap').hidden = !free_ || some || !R.canSwap(s()); $('letPass').hidden = !free_ || some;
    $('letSwapGo').hidden = $('letSwapNo').hidden = !(me && swapping); $('letSwapGo').disabled = !swapping?.length; $('letSwapGo').textContent = swapping?.length ? `Swap ${many(swapping.length, 'letter')}` : 'Swap them'; back.draw(); clue.show(); $('letEnd').hidden = !g || over; $('letEnd').disabled = busy; $('status').textContent = message(); light(); if (!app.fits()) placeButtons();
  }
  // Whether there's nothing at all you could play, if you've asked to be told. It's looked up once for each turn, a little at a time, and the message is put right when it's known.
  let looked = { key: '', none: false }; function stuck() {
    if (!set.letStuck || !canPlay()) return false; const key = JSON.stringify([s().board, [...mine()].sort((a, b) => a - b)]); if (looked.key === key) return looked.none; const mark = looked = { key, none: false };
    R.find(s(), mine(), 5, false, () => new Promise(r => setTimeout(r))).then(all => { mark.none = !all.length; if (looked === mark && mark.none) refresh(); }); return false;
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.'; const p = s().turn, add = x => [said, x].filter(Boolean).join(' '); if (over) return busy ? said : 'Game over.'; if (busy) return said; if (s().out >= 0) return add(isCpu(p) ? '' : `${nameOf(p)}, challenge it or accept it.`); if (isCpu(p)) return add(`${nameOf(p)} is thinking…`); if (!open()) return add(`${nameOf(p)}’s turn.`);
    if (note) return note; if (swapping) return 'Click the letters you want to change. It uses up your turn.'; if (drag?.live) return 'Let go over a square.'; if (sel >= 0) return 'Now click the square it should go on.';
    if (!g.put.length && clue.word()) return clue.word(); if (!g.put.length && stuck()) return add(`${nameOf(p)}, there’s no word you can make. ${R.canSwap(s()) ? 'Swap some letters, or pass.' : 'You’ll have to pass.'}`); if (g.put.length) { if (set.letScore) { const r = R.judge(s(), g.put); if (r.ok) return `That would score ${r.score}. Press Play when you’re ready.`; } return 'Press Play when your word’s finished.'; } return add(`${nameOf(p)}, ${s().moves ? 'your turn.' : R.empty(s()) ? 'make the first word, across the star.' : 'your turn.'}`);
  }
  function stopSwap() { swapping = null; settle(140); refresh(); }
  $('letPlay').onclick = play; $('letBack').onclick = () => { if (!canPlay()) return; g.put = []; sel = -1; note = ''; save(); settle(260).then(() => active && tap(0.2, 0, true)); refresh(); };
  $('letShuffle').onclick = () => { if (!canPlay()) return; sel = -1; const r = mine(), was = r.join(); for (let n = 0; n < 9 && r.join() === was; n++) r.sort(() => Math.random() - 0.5); save(); settle(300).then(() => active && tap(0.2, 0, true)); refresh(); };
  $('letSwap').onclick = () => { if (!canPlay() || !R.canSwap(s())) return; if (sel >= 0) drop(); swapping = []; note = ''; refresh(); }; $('letSwapNo').onclick = stopSwap; $('letSwapGo').onclick = () => { if (canPlay() && swapping?.length) change([...swapping]); };
  $('letPass').onclick = async () => { const game = g, here = run; if (canPlay() && await ask('Pass this turn?', 'You won’t score anything. If everyone passes twice running, the game’s over.', 'Pass') && game === g && here === run && canPlay()) noGo(); };
  $('letChallenge').onclick = async () => { const game = g, here = run; if (!doubting()) return; const w = s().last.words.map(x => x.text); if (await ask(`Challenge ${list(w)}?`, `If ${w.length > 1 ? 'any of them isn’t' : 'it isn’t'} in the word list, ${nameOf(s().last.p)} takes the letters back and scores nothing.${set.letFree ? '' : s().out >= 0 ? '' : ` If ${w.length > 1 ? 'they all are' : 'it is'}, you miss this turn.`}`, 'Challenge') && game === g && here === run && doubting()) challenge(); };
  function accept() { Online.did(g, g.ids[s().turn], ['accept']); R.settle(s()); save(); onwards(); }
  $('letAccept').onclick = () => { if (doubting()) accept(); };
  $('letShow').onclick = async () => { if (!active || busy || open()) return; const here = ++run; seen = true; busy = true; refresh(); await settle(420); if (here !== run) return; tap(0.2, 0, true); busy = false; refresh(); };
  $('letEnd').onclick = async () => { if (!g || over || busy || !await ask('End this game?', 'It won’t count in the results.', 'End game') || !g || over) return; run++; g = data.current = null; over = false; save(); put(); refresh(); app.layout(); app.openPlayers(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids); }; $('letAgain').onclick = again;

  // ---- starting ----
  // Everyone draws a letter from the bag and puts it down in front of them, for all to see. If it's a tie, those players draw again. Then they all go back.
  const drew = t => R.TILES[t] ? `${/[aefhilmnorsx]/.test(R.char(R.TILES[t])) ? 'an' : 'a'} ${R.char(R.TILES[t]).toUpperCase()}` : 'a blank';
  async function drawForIt(here) {
    drawing = {}; const last = s().draws.length - 1, long = ms => wait(calm.matches ? ms * 1.3 : ms);
    for (const [n, round] of s().draws.entries()) {
      said = n ? `It’s a tie, so ${list(round.map(([p]) => nameOf(p)))} draw again.` : 'Everyone draws a letter, to see who goes first. The nearest to A starts.'; refresh(); await long(n ? 900 : 700); if (here !== run) return false;
      for (const [p, t] of round) { const k = (n % 5) * 2 - (last > 0 ? Math.min(4, last) : 0); drawing[t] = [157 + k, 109 + k * 15, 67 + k, 115 + k * 15][seatOf(p)]; } await settle(); if (here !== run) return false; // in front of them, with the next go beside it
      said = `${list(round.map(([p, t]) => `${nameOf(p)} drew ${drew(t)}`))}.`; refresh(); await long(1300 + 350 * round.length); if (here !== run) return false;
    }
    const [p, t] = s().draws[last].slice().sort((a, b) => R.TILES[a[1]] - R.TILES[b[1]])[0]; said = `${nameOf(p)} goes first, with ${drew(t)}${R.TILES[t] ? '' : ', which beats everything'}.`; bright = [t]; views[t].glow = 0.55; refresh(); Table3D.redraw(); await long(1900); if (here !== run) return false;
    bright = []; views[t].glow = 0; drawing = {}; await settle(); drawing = null; return here === run;
  }
  const drawn = v => Array.isArray(v) && v.length > 0 && v.length < 40 && v.every(r => Array.isArray(r) && r.length === 2 && r.every(d => Array.isArray(d) && (d[0] === 0 || d[0] === 1) && Number.isInteger(d[1]) && d[1] >= 0 && d[1] < R.TILES.length)), whole = x => x && drawn(x.draws) && x.n === 2 && (x.turn === 0 || x.turn === 1) && x.moves === 0 && x.last === null && x.end === null && x.board.length === R.CELLS && x.board.every(v => v === -1) && x.racks.length === 2 && x.racks.every(r => r.length === R.HAND) && x.scores.join() === '0,0' && [...x.racks.flat(), ...x.bag].sort((a, b) => a - b).join() === R.TILES.map((_, i) => i).join(); // a fair start, with every letter there
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('letters', ids)) return; 
    ids = [...ids].slice(0, 4); const here = ++run; over = false; busy = true; note = said = ''; seen = false; drag = null; g = data.current = { ids, near: 0, sheet: 1 + Math.floor(Math.random() * 1e6), put: [], s: R.fresh(ids.length, app.starter('letters', ids)) }; Online.begun('letters', g, { s: whole }); data.lineup = [...ids]; const who = people(), first = s().turn; g.near = !isCpu(first) ? first : who[0] ?? 0; save();
    put(); for (const v of views) v.out = false; show_(); app.layout(); if (s().draws.length) { if (!await drawForIt(here)) return; } else { said = `${nameOf(first)} goes first.`; refresh(); }
    await settle(); if (here !== run) return; busy = false; onwards();
  }
  function show() { active = true; run++; busy = false; drag = null; note = ''; hover = aim = -1; seen = false; put(); refresh(); if (going()) onwards(); }
  let tipping = 0; function lie() { // it's being seen from somewhere else, so your rack tips to match
    if (!active || !g) return; if (busy || drag?.live) return void setTimeout(lie, 150); const mine_ = ++tipping, from = B.lean, to = app.above() ? B.LAID : B.MINE; if (from === to) return; if (sel >= 0) drop();
    Table3D.animate(calm.matches ? 1 : 420, t => { if (mine_ !== tipping || !active) return; B.lean = t < 1 ? Math.round((from + (to - from) * smooth(t)) * 25) / 25 : to; const at = poses(); for (const id of mine()) if (!placed(id)) { const v = views[id]; v.job = null; v.p = at[id].p; v.q = at[id].q; } show_(); }).then(() => active && refresh());
  }
  function hide() { active = false; tipping++; run++; drag = null; sel = aim = -1; swapping = null; for (const b of [...cells, ...slots, ...cards]) b.hidden = true; }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    erase(data, id, kept); if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } else views = []; }
  }
  const choices = (made, then) => [el('legend', { textContent: 'Letters and racks' }), ...[['lettiles', 'Letters'], ['letracks', 'Racks']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made(part, name)))];
  const about = n => `Click a name to choose who’s playing, from two to four. ${n > 1 ? 'Turns go in the order shown, from whoever goes first.' : 'Then press Start.'}`;

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.winner >= 0 && x.ids[x.winner] === id, of = (x, id) => x.scores[x.ids.indexOf(id)];
  function summary(id) { const l = played(id); return tally(l.filter(x => wonBy(x, id)).length, l.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const rows = everyone().map(p => { const l = played(p.id), best = l.map(x => x.best[x.ids.indexOf(p.id)]).filter(Boolean).sort((a, b) => b.score - a.score)[0]; return { p, n: l.length, won: l.filter(x => wonBy(x, p.id)).length, top: Math.max(...l.map(x => of(x, p.id))), mean: Math.round(l.reduce((a, x) => a + of(x, p.id), 0) / l.length), best }; }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.top - a.top);
    const who = x => el('td', { className: 'l name several' }, ...x.scores.flatMap((n, k) => [k ? ', ' : '', el('span', { className: x.winner === k ? 'won' : '', textContent: `${player(x.ids[k]).name} ${n}` })]), Hints.tag(x, player));
    return [el('h3', { textContent: 'Player records' }), table([['Player', 1], ['Won'], ['Games'], ['Highest'], ['Average'], ['Best move', 1]], rows.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'lw' + x.p.id), 'pts'), ...[x.n, x.top, x.mean].map(v => cell(String(v))), cell(x.best ? `${x.best.word} ${x.best.score}` : '–', 'l')))),
      el('h3', { textContent: 'Latest games' }), table([['Players', 1], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x), cell(day(x.date)))))];
  }
  const state = () => g && !over ? `Carry on: ${g.ids.length === 2 ? `${nameOf(0)} and ${nameOf(1)}` : many(g.ids.length, 'player')}, ${many(s().bag.length, 'letter')} left in the bag` : '2 to 4 players, people or computers';

  // What comes down when somebody wins: see bits.js.
  const bits = () => {
    const c = LOOKS.lettiles[look.lettiles].hex, { cell, cols, rows } = B.cells, s = Object.assign(document.createElement('canvas'), { width: cell * cols, height: cell * rows }); B.sheet(B.light(c))(s.getContext('2d'));
    return [...Array(27).keys()].map(n => [Bits.block({ w: 0.9, h: 0.9, d: 0.22, colour: c, front: (x, w) => x.drawImage(s, n % cols * cell, Math.floor(n / cols) * cell, cell, cell, 0, 0, w, w), back: null })]);
  };

  return { lie, bits, name: NAME, starts: 'Draw letters for it', startsNote: 'Everyone draws a letter from the bag. The nearest to A goes first.', proper: true, seats: 4, noun: 'letters', parts: ['lettiles', 'letracks'], rim: 'letframe', rules: 'lettersRules', get corner() { return g?.ids.length > 2 ? [6.25, 0.5, B.size.z - 2.6] : [B.size.hx, 0.5, B.size.z - B.size.hz]; }, choices, about, data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose, click, play, get canPlay() { return canPlay(); } };
};
