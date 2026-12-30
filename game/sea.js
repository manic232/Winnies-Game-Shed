// A game of Battle at Sea: setting out the fleets, whose turn it is, the shots and the results.
// The rules and the computer players are in sea-rules.js, and the shapes in seaboard.js. `app` holds what main.js shares with every game.
const Sea = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, shapeTo, erase, noGames, tally, tokenOf } = app;
  const data = store.sea, set = store.settings, R = SeaRules, B = SeaBoard, { FLEET, N } = R; // data: { games, lineup, current }
  const smooth = Solid.smooth, LOW = TABLE_Y + 0.12; // ships wait on the table beside the board before they're put out

  // ids: the two players; phase: 'place' or 'play'; placing: who's setting out their fleet; turn; fleets: each player's ships, as { at, down }, or null for one that's still to be put out;
  // shots: everything each has fired, as { c, hit, sunk }; again: whether a hit gets another shot.
  let g = data.current, over = false, busy = false, active = false, run = 0, note = '', said = '';
  let seen = false, ships = [], theirs = [], pegs = [], inShips = [], held = null, hover = null, ghost = null, clued = null, near = 0; // clued: the place that a hint's pointing out
  // near: whose side of the board is towards us; seen: whether the person whose turn it is has asked to see their ships; held: the ship that's been picked up, as { i, down, grip, from, live }

  const nameOf = s => player(g.ids[s]).name, isCpu = s => !!levelOf(player(g.ids[s])), other = s => 1 - s, people = () => [0, 1].filter(s => !isCpu(s)), sound = part => LOOKS[part][look[part]].sound;
  const me = () => { const p = people(); return p.length === 1 ? p[0] : p.length ? g.phase === 'place' ? g.placing : g.turn : 0; }; // whose side of the board we're looking at
  const hides = () => set.seaHide && people().length > 1, open = () => !!g && (over || !people().length || !hides() || seen), placing = () => active && !!g && !over && !busy && g.phase === 'place' && !g.set && !isCpu(g.placing) && open(), canFire = () => active && !!g && !over && !busy && g.phase === 'play' && !isCpu(g.turn);
  const back = Undo.of(app, { key: 'undoSea', button: 'seaUndo', game: () => over || g?.phase !== 'play' ? null : g, can: () => active && !busy, show: () => show() });
  const inPlay = () => !!(g && !over && (g.phase === 'play' || g.fleets.some((f, s) => !isCpu(s) && f.some(Boolean))));

  // ---- where things go ----
  const wayOf = s => s.down + (s.back ? 2 : 0), harbour = B.waiting, poseOf = (s, i, side) => s.fleets[i] ? B.poseOf(side, i, s.fleets[i].at, wayOf(s.fleets[i])) : harbour(i), mine = () => g.fleets[me()], poses = () => FLEET.map((_, i) => mine()[i] ? B.poseOf(1, i, mine()[i].at, wayOf(mine()[i])) : harbour(i));
  const dulled = (s, i, side) => !R.afloat(g.shots[other(s)]).includes(i) && (side < 0 || !taken(s, i)); // whether the pegs on the board for player s's ship are a duller red. They are once it's sunk, so they don't look like part of one that's still afloat. The ones that go with it when it's taken off stay bright
  const pegFor = (side, s, shot, y) => Object.assign(B.pegAt(side, shot.c, shot.hit, y ?? (shot.hit && (side > 0 ? open() : over || !people().length) ? B.deckOf(R.shipAt(g.fleets[s], shot.c)) : 0)), { side_: side, cell: shot.c, dull: shot.hit && dulled(s, R.shipAt(g.fleets[s], shot.c), side) ? 1 : 0 }); // a peg goes in the ship it's hit, if that can be seen
  // A ship that's been sunk is taken off the board, with the pegs in it, and put down beside it. inShips: the pegs in the other player's. (There's a setting for leaving them.)
  const taken = (s, i) => set.seaClear && !over && g.phase === 'play' && !R.afloat(g.shots[other(s)]).includes(i), along = (p, a, b) => { const q = Q.mul(b.q, [-a.q[0], -a.q[1], -a.q[2], a.q[3]]), d = Q.rot(q, p.map((x, k) => x - a.p[k])); return d.map((x, k) => x + b.p[k]); }, round = (q, a, b) => Q.mul(Q.mul(b.q, [-a.q[0], -a.q[1], -a.q[2], a.q[3]]), q); // along: where something in the ship ends up when the ship goes from a to b, and round: which way up
  const holds = (s, i, side = 1) => { const at = new Set(R.cellsOf(g.fleets[s][i], i)); return pegs.filter(v => v.side_ === side && at.has(v.cell)); }, far = i => B.waiting(i, -1), found = (s, i, y = 0) => B.poseOf(-1, i, g.fleets[s][i].at, wayOf(g.fleets[s][i]), y); // far: where the other player puts theirs down; found: where one of theirs is on their side of the board
  async function lift(v, all, to, ms, high, pause, here) { // `all` is the pegs in it, which go with it
    const a = { p: [...v.p], q: v.q }, was = all.map(k => ({ p: [...k.p], q: k.q })), move = () => { if (here === run) all.forEach((k, n) => { k.p = along(was[n].p, a, v); k.q = round(was[n].q, a, v); }); }; await wait(pause); if (here !== run) return;
    const go = carry(v, to, ms, high); Table3D.animate(calm.matches ? 1 : ms, move); await go; if (here !== run) return; move(); Table3D.redraw(); Sound.piece(sound('ships'), LOOKS.table[look.table].sound, 0.4, v.p[0]);
  }
  const takeOff = (s, i, here) => lift(ships[i], holds(s, i), harbour(i), 850, 1.1, 450, here);
  // One of the other player's goes from their side of the board, with the pegs they'd put in it. Yours stay where they are on the upright part, as they're how you know where you've fired.
  const inTheirs = (s, i, cell, b = far(i)) => { const k = B.pegAt(-1, cell, true, B.deckOf(i)), a = found(s, i); return Object.assign(k, { p: along(k.p, a, b), q: round(k.q, a, b) }); }, inAll = (s, i, at) => R.cellsOf(g.fleets[s][i], i).map(c => inTheirs(s, i, c, at)); // the pegs in it, when it's at b
  const settled = (s, i) => { for (const k of holds(s, i, -1)) k.p = B.pegAt(-1, k.cell, true, 0).p; }; // with no ship to stand in, yours go right into the board
  const clear = (s, i, here) => { const v = theirs.find(v => v.which === i); if (!v) return; const all = inAll(s, i, { p: v.p, q: v.q }); inShips.push(...all); settled(s, i); show_(); return lift(v, all, far(i), 1100, 1.6, 450, here); }; // when only computers are playing, you can see both fleets
  async function raise(s, i, here) { // otherwise it comes up from behind
    const at = B.away(i, g.fleets[s][i].at, wayOf(g.fleets[s][i])), v = B.shipAt(at, i), all = inAll(s, i, at); await wait(450); if (here !== run) return; theirs.push(v); inShips.push(...all); show_(); await lift(v, all, far(i), 1150, 5.2, 0, here);
  }
  // Everyone has pegs of their own beside the board, and each one that's used is taken from there. In a very long game they run out, and the rest come from off the table.
  let laid = 1 + Math.floor(Math.random() * 1e6); // until there's a game to play, it's set out ready for one: the number its pegs are strewn by
  let strewn = null; function spare(s) { // the ones that are left, for player s
    const sheet = g ? g.sheet : laid; if (strewn?.sheet !== sheet) strewn = { sheet, of: [1, 2].map(k => { let r = sheet * 7 + k * 7919; return B.strewn(() => { r = r * 16807 % 2147483647; return r / 2147483647; }); }) };
    const side = s === (g ? near : 0) ? 1 : -1, shots = g ? g.shots[s] : [], hits = shots.filter(x => x.hit).length; return [[true, hits], [false, shots.length - hits]].flatMap(([hit, n]) => strewn.of[s][hit ? 'hit' : 'miss'].slice(n).map((at, i) => B.loose(side, at, hit, (n + i) % 17 + 1)));
  }
  function taking(s, hit) { spare(s); const n = g.shots[s].filter(x => x.hit === hit).length, side = s === near ? 1 : -1; return B.loose(side, strewn.of[s][hit ? 'hit' : 'miss'][n] || [15, 3, 1], hit, n % 17 + 1); }
  let left_ = []; const leaveOut = () => { left_ = [0, 1].flatMap(spare); };
  const show_ = () => Table3D.setPieces([...B.board(), ...ships.filter(Boolean), ...theirs, ...left_, ...pegs, ...inShips, ...(clued ? [clued] : []), ...(ghost ? [ghost] : [])]);
  function lay() { // puts everything straight where it belongs
    const room = g?.phase === 'place' && !over; if (B.room !== room) { B.room = room; if (active) app.layout(); }
    held = null; ghost = clued = null; ships = theirs = pegs = []; inShips = []; if (!g) { ships = FLEET.map((_, i) => B.shipAt(harbour(i), i)); leaveOut(); return show_(); } const a = near = me(), b = other(a); leaveOut();
    if (open() && (g.phase === 'play' || !isCpu(g.placing) || !people().length)) ships = poses().map((p, i) => g.phase === 'play' || !isCpu(a) ? B.shipAt(p, i) : null); theirs = g.fleets[b].map((s, i) => s && (taken(b, i) ? B.shipAt(far(i), i) : over || !people().length ? Object.assign(B.shipAt(found(b, i), i), { which: i }) : null)).filter(Boolean);
    pegs = [...g.shots[a].map(x => pegFor(-1, b, x)), ...g.shots[b].map(x => pegFor(1, a, x))];
    FLEET.forEach((_, i) => { if (g.phase !== 'play' || !taken(a, i)) return; const was = poses()[i], to = harbour(i); for (const k of holds(a, i)) if (ships[i]) { k.p = along(k.p, was, to); k.q = round(k.q, was, to); } else k.gone = true; if (ships[i]) Object.assign(ships[i], { p: [...to.p], q: to.q }); });
    FLEET.forEach((_, i) => { if (g.phase !== 'play' || !taken(b, i)) return; settled(b, i); inShips.push(...inAll(b, i)); });
    pegs = pegs.filter(k => !k.gone); show_();
  }
  function carry(v, to, ms, lift = 0.5) { const a = v.p, q = v.q, job = v.job = {}; return Table3D.animate(calm.matches ? 1 : ms, t => { if (v.job !== job) return; const e = smooth(t), y = Math.max(a[1], to.p[1]) + lift; v.p = [a[0] + (to.p[0] - a[0]) * e, t < 0.5 ? a[1] + (y - a[1]) * Math.sin(t * Math.PI) : to.p[1] + (y - to.p[1]) * Math.sin(t * Math.PI), a[2] + (to.p[2] - a[2]) * e]; v.q = t < 1 ? Q.slerp(q, to.q, e) : to.q; }); }

  // ---- setting out a fleet ---- Pick a ship up and it follows the pointer, and sits over the place it would go. Turning it keeps hold of it by the same part.
  const ready = () => g.phase === 'place' && mine().every(Boolean);
  const landing = h => { if (!h.over || h.over.side < 0) return -1; const c = h.over.c - (h.down ? 0 : h.grip), r = h.over.r - (h.down ? h.grip : 0), n = FLEET[h.i].size - 1; return Math.max(0, Math.min(N - 1 - (h.down ? n : 0), r)) * N + Math.max(0, Math.min(N - 1 - (h.down ? 0 : n), c)); }; // the place nearest the top left that it would cover, kept on the board
  function pick(i, grip, point) {
    if (!placing()) return; const s = mine()[i]; held = { i, down: s ? s.down : 0, back: s?.back ? 1 : 0, grip, from: s, over: s ? { side: 1, c: s.at % N + (s.down ? 0 : grip), r: Math.floor(s.at / N) + (s.down ? grip : 0) } : null, point: point || null }; note = ''; mine()[i] = null; hold(); refresh(); requestAnimationFrame(t => follow(t, t - 16, held));
  }
  function hold() { if (!held) return; const at = landing(held); if (at >= 0) { const p = B.poseOf(1, held.i, at, wayOf(held)); held.to = { p: [p.p[0], 0.30, p.p[2]], q: p.q }; } else { const [x, z_] = held.point || [ships[held.i].p[0], ships[held.i].p[2]], z = Math.max(z_, B.FRONT + 0.4), k = ((FLEET[held.i].size - 1) / 2 - held.grip) * B.U; held.to = { p: [x + (held.down ? 0 : k), 0.42, z + (held.down ? k : 0)], q: B.poseOf(1, held.i, 0, wayOf(held)).q }; } ships[held.i].job = null; }
  function follow(now, before, h) { if (held !== h) return; const k = 1 - Math.exp(-Math.min(0.05, (now - before) / 1000) * 22), v = ships[h.i]; v.p = v.p.map((x, j) => x + (h.to.p[j] - x) * k); v.q = Q.slerp(v.q, h.to.q, k); v.glow = 0.25; Table3D.redraw(); requestAnimationFrame(t => follow(t, now, h)); }
  function turnRound(by = 1) { // a quarter turn, about the part that's being held
    if (!held) return; const way = (wayOf(held) + by + 4) % 4, back = way > 1 ? 1 : 0; if (back !== held.back) held.grip = FLEET[held.i].size - 1 - held.grip; held.down = way % 2; held.back = back; note = ''; hold(); refresh();
  }
  function settle(i, hard = 0.4) { const v = ships[i], to = poses()[i]; v.glow = 0; carry(v, to, 170, 0).then(() => { if (active && ships[i] === v && !held) Sound.piece(sound('ships'), sound('seagrid'), hard, to.p[0]); }); }
  function putDown() { if (!held) return; const h = held, at = landing(h); if (at < 0) return putBack(); if (!R.fits(mine(), h.i, at, h.down)) { note = 'There’s another ship in the way.'; return refresh(); } held = null; mine()[h.i] = { at, down: h.down, back: h.back }; note = ''; save(); settle(h.i); refresh(); }
  function putBack() { if (!held) return; const h = held; held = null; mine()[h.i] = h.from; settle(h.i, 0.2); refresh(); }
  function shuffle() { if (!placing()) return; held = null; g.fleets[me()] = R.anywhere(); note = ''; save(); ships.forEach((v, i) => setTimeout(() => { if (ships[i] === v) settle(i, 0.25); }, i * 70)); refresh(); } // unless Ready's been pressed since, and the board's been cleared for the next player
  const gripOf = (i, e) => { const p = poses()[i], s = mine()[i], point = pointAt(e, s ? 0.12 : LOW), off = s?.down ? point[1] - p.p[2] : point[0] - p.p[0]; return Math.max(0, Math.min(FLEET[i].size - 1, Math.round(off / B.U + (FLEET[i].size - 1) / 2))); };
  const shipUnder = e => { const all = poses(), on = pointAt(e), off = pointAt(e, LOW); return FLEET.findIndex((f, i) => { if (held?.i === i) return false; const [x, z] = mine()[i] ? on : off, p = all[i].p, down = mine()[i]?.down, a = f.size * B.U / 2, b = B.U / 2; return Math.abs(x - p[0]) < (down ? b : a) && Math.abs(z - p[2]) < (down ? a : b); }); };
  async function done() { // this fleet's ready
    if (!placing() || held || !ready()) return; if (g.net) { g.set = 1; note = ''; Sound.place(); save(); refresh(); return fleetsIn(); } const here = ++run, next = [0, 1].find(s => g.fleets[s].some(x => !x)); note = ''; busy = true; seen = false; if (next === undefined) g.phase = 'play'; else g.placing = next; save(); said = next === undefined ? '' : 'All set.'; lay(); refresh(); await wait(200); if (here !== run) return; busy = false; refresh(); computerTurn();
  }

  // With a friend at another computer, you both set out at the same time. Whoever fires first goes on the list first, and it starts when both fleets are in.
  function fleetsIn() {
    const game = g, here = () => active && g === game && !over && g.phase === 'place', s = g.placed; if (!here()) return;
    if (s > 1) { g.phase = 'play'; delete g.set; save(); said = 'You’re both ready.'; seen = true; lay(); refresh(); return computerTurn(); }
    if (!isCpu(s)) { if (!g.set) return; Online.did(g, g.ids[s], ['fleet', g.fleets[s]]); g.placed++; save(); return fleetsIn(); }
    return Online.turn(g, here, { fleet: list => { const f = FLEET.map(() => null); if (!Array.isArray(list) || list.length !== f.length || !list.every((x, i) => { if (!x || !Number.isInteger(x.at) || x.at < 0 || x.at >= N * N || !R.fits(f, i, x.at, x.down ? 1 : 0)) return false; f[i] = { at: x.at, down: x.down ? 1 : 0, back: x.back ? 1 : 0 }; return true; })) return false; Online.did(g, g.ids[s], ['fleet', f]); g.fleets[s] = f; g.placed++; save(); fleetsIn(); } });
  }

  // ---- a shot ----
  function fade(s, i, side) { if (!dulled(s, i, side)) return; const all = holds(s, i, side).filter(k => !k.dull); Table3D.animate(calm.matches ? 1 : 600, t => { for (const k of all) k.dull = t; }); }
  async function shoot(c) {
    if (busy || over || g.phase !== 'play' || g.shots[g.turn].some(x => x.c === c)) return; const here = ++run, s = g.turn, foe = other(s), side = s === me() ? -1 : 1, shot = R.fire(g.fleets[foe], g.shots[s], c); Online.did(g, g.ids[s], ['fire', c]); if (!isCpu(s)) back.keep(); busy = true; note = ''; ghost = clued = null; said = `${nameOf(s)} fires at ${R.name(c)}…`; // it's all settled and saved first
    const from = taking(s, !!shot.hit); g.shots[s].push(shot); leaveOut(); const won = !R.afloat(g.shots[s]).length; if (won) record(s); else if (!(g.again && shot.hit)) g.turn = foe; save();
    const turned = g.turn; g.turn = s; const v = Object.assign(pegFor(side, foe, shot), { dull: 0 }), end = v.p; pegs.push(v); g.turn = turned; v.p = from.p; const to = v.q, out_ = side < 0 ? [end[0], end[1], end[2] + 0.8] : [end[0], end[1] + 0.8, end[2]], over_ = side < 0 ? 1.4 : 9.0; show_(); refresh(); // the other player reaches over the top of the board
    await Table3D.animate(calm.matches ? 1 : side < 0 ? 720 : 950, t => { const a = smooth(Math.min(1, t / 0.78)), b = smooth(Math.max(0, (t - 0.74) / 0.26)); v.p = [0, 1, 2].map(k => from.p[k] + (out_[k] - from.p[k]) * a + (end[k] - out_[k]) * b + (k === 1 ? Math.sin(a * Math.PI) * over_ : 0)); v.q = t < 1 ? Q.slerp(from.q, to, smooth(Math.min(1, t / 0.6))) : to; }); // up, across, and straight into its hole
    if (here !== run) return;
    Sound.piece(sound(shot.hit ? 'hitpegs' : 'misspegs'), shot.hit ? sound('ships') : sound('seagrid'), shot.hit ? 0.55 : 0.30, end[0]); if (shot.sunk >= 0) for (const [ms, power] of [[110, 0.5], [230, 0.35]]) setTimeout(() => { if (here === run) Sound.piece(sound('ships'), sound('seagrid'), power, end[0]); }, ms); // it knocks against the board as it goes down
    said = `${nameOf(s)} fired at ${R.name(c)}. ${shot.sunk >= 0 ? `Hit, and sunk the ${FLEET[shot.sunk].name.toLowerCase()}!` : shot.hit ? 'It’s a hit!' : 'It’s a miss.'}`; told = true; refresh(); if (shot.sunk >= 0) fade(foe, shot.sunk, side); if (!won && shot.sunk >= 0 && taken(foe, shot.sunk) && (side < 0 || ships[shot.sunk])) { await (side > 0 ? takeOff : people().length ? raise : clear)(foe, shot.sunk, here); if (here !== run) return; }
    if (won) return finish(); const swap = people().length > 1 && g.turn !== s; await wait(swap ? 1900 : isCpu(s) ? 700 : 900); told = false; if (here !== run) return;
    if (swap) { seen = false; lay(); } busy = false; refresh(); computerTurn();
  }
  let told = false; // the result of a shot is being shown, before the turn passes
  async function computerTurn() {
    if (g?.net && g.phase === 'place') return fleetsIn();
    const mine_ = run, game = g, here = () => active && mine_ === run && g === game && g && !over && (g.phase === 'play' ? isCpu(g.turn) : isCpu(g.placing)); if (!g || !here()) return;
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(70); return here(); };
    if (g.net) return Online.turn(g, () => pause(0), { fire: c => Number.isInteger(c) && c >= 0 && c < N * N && !g.shots[g.turn].some(x => x.c === c) && shoot(c), resign: () => resign(g.turn) });
    const job = R.ponder(g.shots[g.turn], levelOf(player(g.ids[g.turn]))); if (!await pause(people().length ? 750 : 450)) return; const c = await job; if (await pause(0)) shoot(c);
  }
  function choose(c) { if (!canFire()) return; if (g.shots[g.turn].some(x => x.c === c)) { note = `You’ve already fired at ${R.name(c)}.`; return refresh(); } shoot(c); }

  // ---- how it ends ----
  function record(w, gave) { data.games.push({ date: Date.now(), ids: [...g.ids], winner: w, shots: g.shots.map(x => x.length), hits: g.shots.map(x => x.filter(y => y.hit).length), left: R.afloat(g.shots[other(w)]).length, ...(gave ? { resigned: 1 } : {}), ...Hints.kept(g) }); data.current = null; over = true; }
  const plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
  async function finish() {
    const here = run, r = data.games.at(-1), w = r.winner; refresh(); await wait(r.resigned ? 300 : 900); if (here !== run) return; busy = false; told = false; seen = true; lay(); // everything can be seen now
    $('overTitle').textContent = `${nameOf(w)} wins`; $('overNote').textContent = r.resigned ? `${nameOf(other(w))} resigned.` : `${nameOf(w)} sank the whole fleet in ${plural(r.shots[w], 'shot')}, with ${plural(r.left, 'ship')} still afloat.`; $('overNote').textContent += Hints.note(r, player);
    $('overList').replaceChildren(...[w, other(w)].map(s => el('li', {}, counter(), el('span', { className: 'name', textContent: nameOf(s) }), el('span', { className: 'flag plainFlag', textContent: r.shots[s] ? `${plural(r.hits[s], 'hit')} from ${plural(r.shots[s], 'shot')}` : 'No shots' }))));
    Sound.win(); confetti(220, g.ids[w]); $('overDialog').showModal(); refresh();
  }

  // ---- pointing, clicking and dragging ----
  const pointAt = (e, y = 0.12) => Table3D.fromScreen(e.clientX, e.clientY, y); let press = null, dropped = false;
  addEventListener('pointerdown', e => { if (!active || !placing() || e.target.closest?.('button:not([data-for=sea]), a, input, select, dialog, #bar')) return; if (e.button || held) return; const p = pointAt(e), i = shipUnder(e); if (i >= 0) press = { i, id: e.pointerId, x: e.clientX, y: e.clientY, grip: gripOf(i, e), p }; });
  addEventListener('mousedown', e => { if (!active || !held || e.button !== 1 && e.button !== 2 || e.target.closest?.('dialog, #bar')) return; e.preventDefault(); turnRound(); }); // this one's sent even when the left button's down already, and stopping it stops the page scrolling by itself
  addEventListener('contextmenu', e => { if (active && g?.phase === 'place' && !over) e.preventDefault(); });
  addEventListener('wheel', e => { if (!active || !held) return; e.turning = true; /* so it doesn't zoom as well */ if (Date.now() - (held.wheel || 0) > 180) { held.wheel = Date.now(); turnRound(e.deltaY < 0 ? -1 : 1); } }, { passive: true, capture: true });
  addEventListener('pointermove', e => {
    if (!active) return; if (press && e.pointerId === press.id && !press.live && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) { press.live = true; pick(press.i, press.grip, press.p); document.body.classList.add('dragging'); }
    if (held) { held.point = pointAt(e); held.over = B.under(...held.point); const at = landing(held), was = held.at; held.at = at; hold(); if (at !== was && note) { note = ''; refresh(); } }
  });
  function release(e, cancelled) { if (!press || e && e.pointerId !== press.id) return; const p = press; press = null; if (!p.live) return; document.body.classList.remove('dragging'); dropped = true; setTimeout(() => { dropped = false; }, 0); if (!held) return; if (cancelled) return putBack(); held.point = pointAt(e); held.over = B.under(...held.point); const at = landing(held); if (at >= 0 && !R.fits(mine(), held.i, at, held.down)) { putBack(); note = 'There’s another ship in the way.'; return refresh(); } putDown(); }
  addEventListener('pointerup', e => release(e)); addEventListener('pointercancel', e => release(e, true)); addEventListener('blur', () => release(null, true));

  // Invisible buttons: a place to fire at or put a ship, and one over each ship that's waiting.
  const button = (fn, focus) => { const b = el('button', { type: 'button', hidden: true, onclick: fn }); b.dataset.for = 'sea'; b.addEventListener('focus', () => { if (b.matches(':focus-visible')) focus(); }); $('squares').append(b); return b; };
  const spots = Array.from({ length: N * N }, (_, c) => { const aim = () => { hover = c; if (held) { held.over = { side: 1, c: c % N, r: Math.floor(c / N) }; hold(); } light(); }, b = button(e => { if (dropped) return; if (g.phase === 'play') return choose(c); if (!placing()) return; if (held) { if (!e.detail) aim(); return putDown(); } const i = R.shipAt(mine(), c); if (i < 0) { note = 'Pick up a ship first.'; return refresh(); } const at = R.cellsOf(mine()[i], i).indexOf(c); pick(i, at, e.detail ? pointAt(e) : null); }, aim); b.addEventListener('pointerenter', () => { hover = c; light(); }); b.addEventListener('pointerleave', () => { if (hover === c) hover = null; light(); }); return b; });
  const docks = FLEET.map((f, i) => button(e => { if (dropped || !placing()) return; if (held) return putBack(); pick(i, e.detail ? gripOf(i, e) : 0, e.detail ? pointAt(e) : null); }, () => {}));
  function cover(b, at, label) { const pts = at.map(p => Table3D.toScreen(p)); shapeTo(b, pts, 100); b.setAttribute('aria-label', label); }
  function placeButtons() {
    const fire_ = canFire(), put = placing(), h = B.U / 2, side = fire_ ? -1 : 1, had = fire_ && new Map(g.shots[g.turn].map(x => [x.c, x]));
    spots.forEach((b, c) => { b.hidden = !fire_ && !put; if (b.hidden) return; cover(b, B.square(side, c), R.name(c) + (fire_ ? had.has(c) ? had.get(c).hit ? ', a hit' : ', a miss' : '' : R.shipAt(mine(), c) >= 0 ? `, your ${FLEET[R.shipAt(mine(), c)].name.toLowerCase()}` : '')); });
    docks.forEach((b, i) => { b.hidden = !put || !!mine()[i] || held?.i === i; if (b.hidden) return; const { p } = harbour(i), a = FLEET[i].size * h; cover(b, [[-a, h], [a, h], [a, -h], [-a, -h]].map(([x, z]) => [p[0] + x, p[1] + 0.1, p[2] + z]), `${FLEET[i].name}, ${FLEET[i].size} long. Pick it up`); });
    const on = active && !!g; cards.forEach((c, k) => { c.hidden = !on; if (!on) return; const a = near, dock = g.phase === 'place' && !k, [x, y] = Table3D.toScreen(k ? [0, 0.1, B.near] : dock ? [-B.size.hx - 2.2, TABLE_Y, B.near - 0.6] : [0, B.high, B.MID]); if (dock && mine().every(Boolean)) { c.hidden = true; return; } c.textContent = dock ? 'Waiting to go out' : `${nameOf(k ? a : other(a))}’s ${k ? 'fleet' : 'waters'}`; c.classList.toggle('now', g.phase === 'play' && !over && (k ? (told ? g.shots[a].length < g.shots[other(a)].length : isCpu(g.turn) && people().length > 0) : g.turn === a)); c.style.left = x - c.offsetWidth / 2 + 'px'; c.style.top = (k || dock ? y - 4 : y - c.offsetHeight - 6) + 'px'; });
  }
  const cards = [0, 1].map(() => { const c = el('span', { className: 'placeCard', hidden: true }); $('squares').append(c); return c; }); // whose stretch of sea each one is
  const clue = Hints.of(app, { key: 'seaClue', game: () => over || g?.phase !== 'play' ? null : g, who: () => g.ids[g.turn], can: canFire, at: () => `${g.turn}|${g.shots[g.turn].length}`, clear: () => { note = said = ''; }, refresh,
    find: async () => { const c = await R.ponder(g.shots[g.turn], 10); return c >= 0 ? { c, word: `${R.name(c)} looks like a good place to try.` } : null; } }); // it's told no more than you are: where you've fired, and what came of it
  function light() { const on = canFire() && hover !== null && !g.shots[g.turn].some(x => x.c === hover), c = canFire() ? clue.now() : null, was = ghost || clued; clued = c ? B.markAt(-1, c.c) : null; ghost = on && hover !== c?.c ? B.markAt(-1, hover) : null; if (was || ghost || clued) show_(); }

  // ---- the slip of paper, messages and buttons ----
  function disc(c, part) { return tokenOf(/pegs$/.test(part) ? `<path d="M8.4 10h3.2l-.7 8.500H9.100z" fill="${c}" stroke="#0008" stroke-width=".7"/><circle cx="10" cy="6.500" r="4.800" fill="${c}" stroke="#0008" stroke-width=".7"/>` : `<path d="M1.200 11.600h17.600l-2.200 5H3.600z" fill="${c}" stroke="#0008" stroke-width=".7" stroke-linejoin="round"/><path d="M5 11.300V8.600h3.200V5.400h3v3.200h3.600v2.700z" fill="${c}" stroke="#0008" stroke-width=".7" stroke-linejoin="round"/><path d="M9.700 5.200V2.400" stroke="#0009" stroke-width=".9"/>`); }
  const counter = () => disc(LOOKS.ships[look.ships].hex);
  function refresh() {
    if (!active) return; if (!g) $('sheet').replaceChildren();
    else { const a = me(), num = (v, k) => el('td', {}, Hand.number(v, k)), play_ = g.phase === 'play'; $('sheet').replaceChildren(el('table', { className: 'slip dominoSlip' }, el('thead', {}, el('tr', {}, el('th', { textContent: 'Battle at Sea', scope: 'col' }), el('th', { textContent: 'Afloat', scope: 'col', title: 'Ships that haven’t been sunk' }), el('th', { textContent: 'Shots', scope: 'col' }))),
      el('tbody', {}, ...[a, other(a)].map(s => { const left = R.afloat(g.shots[other(s)]), gone = FLEET.filter((_, i) => !left.includes(i)).map(f => f.name); return el('tr', { className: !over && s === (play_ ? g.turn : g.placing) && !told ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counter(), el('span', { className: 'name', textContent: nameOf(s) })), ...(gone.length ? [el('small', { className: 'gone', textContent: `Sunk: ${gone.join(', ').toLowerCase()}` })] : [])), num(left.length, `sa${s}${left.length}`), num(g.shots[s].length, `ss${s}${g.shots[s].length}`)); })))); }
    app.usePaper(); const end = !!g && over && !busy, put = placing(), hidden = active && !!g && !over && !busy && !open() && !isCpu(g.phase === 'place' ? g.placing : g.turn);
    $('seaAgain').hidden = !!g && !end; $('seaAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('sea', end); $('seaShow').hidden = !hidden; if (hidden) $('seaShow').textContent = g.phase === 'place' ? `${nameOf(g.placing)}, set out my fleet` : `${nameOf(g.turn)}, show my fleet`; $('seaShow').classList.toggle('go', g?.phase === 'place'); $('seaShow').classList.toggle('dim', g?.phase !== 'place');
    $('seaReady').hidden = !put || !ready(); $('seaTurn').hidden = !put || !held; $('seaMix').hidden = !put || !!held; back.draw(); clue.show(); $('seaResign').hidden = !g || over || g.phase !== 'play' || !people().length; $('seaResign').disabled = busy || !!g && isCpu(g.turn); $('status').textContent = message(); light(); if (!app.fits()) placeButtons();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.'; if (over) return busy ? said : 'Game over.'; if (busy) return said; if (note) return note; const s = g.phase === 'place' ? g.placing : g.turn, add = x => [said, x].filter(Boolean).join(' ');
    if (g.phase === 'place') return g.set ? `Waiting for ${nameOf(other(g.placing))} to set out their fleet…` : !open() ? `${nameOf(s)}, it’s your turn to set out your fleet. ${nameOf(other(s))}, no peeking!` : held ? 'Click where it should go. Press R or the middle mouse button to turn it.' : ready() ? 'Press Ready when you’re happy with that, or move any of them again.' : `${nameOf(s)}, put your ships out on your side. Click one to pick it up, or drag it.`;
    return isCpu(s) ? add(`${nameOf(s)} is thinking…`) : clue.word() || add(`${nameOf(s)}, where will you fire?`);
  }
  $('seaReady').onclick = done; $('seaMix').onclick = shuffle; $('seaTurn').onclick = () => turnRound(); $('seaShow').onclick = () => { if (!active || busy || open()) return; seen = true; note = ''; lay(); refresh(); };
  function resign(s) { Online.did(g, g.ids[s], ['resign']); run++; busy = true; record(other(s), true); save(); finish(); }
  $('seaResign').onclick = async () => { if (!canFire()) return; const s = g.turn; if (!await ask('Resign this game?', `${nameOf(other(s))} wins.`, 'Resign') || !canFire()) return; resign(s); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start([...g.ids].reverse()); }; $('seaAgain').onclick = again; // whoever went second goes first
  addEventListener('keydown', e => { if (!active || document.querySelector('dialog[open]')) return; if (held && e.key === 'Escape') { press = null; document.body.classList.remove('dragging'); putBack(); } if (held && e.key.toLowerCase() === 'r' && !e.repeat && !e.ctrlKey && !e.metaKey) turnRound(); });

  // ---- starting ----
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('sea', ids)) return; 
    run++; ids = [...ids].slice(0, 2); over = busy = seen = told = false; note = said = ''; const cpu = ids.map(id => !!levelOf(player(id))), fleets = cpu.map((c, i) => c && !Online.isFriend(ids[i]) ? R.anywhere() : FLEET.map(() => null)), next = cpu.indexOf(false); g = data.current = { ids, phase: next < 0 ? 'play' : 'place', placing: Math.max(0, next), turn: 0, fleets, shots: [[], []], again: set.seaAnother ? 1 : 0, sheet: g ? 1 + Math.floor(Math.random() * 1e6) : laid }; laid = 1 + Math.floor(Math.random() * 1e6); if (Online.far(ids)) { g.placed = 0; Online.begun('sea', g, { again: v => v === 0 || v === 1 }); } data.lineup = [...ids]; if (cpu.filter(x => !x).length === 1) seen = true; save(); lay(); refresh(); app.layout(); computerTurn();
  }
  function show() { active = true; run++; busy = told = seen = false; held = press = null; note = said = ''; hover = null; lay(); refresh(); computerTurn(); }
  function hide() { if (held) { mine()[held.i] = held.from; held = null; save(); } active = false; run++; press = null; for (const b of [...spots, ...docks, ...cards]) b.hidden = true; }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    erase(data, id, kept);
    if (g?.ids.includes(id)) { held = null; g = data.current = null; over = false; if (active) { show(); app.layout(); } }
  }

  // ---- what to choose before a game ----
  function choices(made) {
    return [el('legend', { textContent: 'Ships and pegs' }), ...[['ships', 'Ships'], ['hitpegs', 'Hits'], ['misspegs', 'Misses']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made(part, name)))];
  }
  const about = n => `Click a name to choose the two players. ${n > 1 ? 'The first one fires first, and after that you take turns to start.' : 'It can be a friend on this computer or one of the computer opponents.'}`;

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.ids[x.winner] === id, sum = (l, id, k) => l.reduce((a, x) => a + x[k][x.ids.indexOf(id)], 0);
  function summary(id) { const l = played(id); return tally(l.filter(x => wonBy(x, id)).length, l.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people_ = everyone().map(p => { const l = played(p.id), won = l.filter(x => wonBy(x, p.id)), fair = won.filter(x => !x.resigned), shots = sum(l, p.id, 'shots'); return { p, n: l.length, won: won.length, quick: fair.length ? Math.min(...fair.map(x => x.shots[x.winner])) : '–', aim: shots ? `${Math.round(sum(l, p.id, 'hits') / shots * 100)}%` : '–' }; }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = (x, i) => el('td', { className: 'l name' }, el('span', { className: x.winner === i ? 'won' : '', textContent: player(x.ids[i]).name }));
    return [el('h3', { textContent: 'Player records' }), table([['Player', 1], ['Won'], ['Lost'], ['Won %'], ['Fewest shots'], ['Hits']], people_.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'vw' + x.p.id), 'pts'), ...[x.n - x.won, Math.round(x.won / x.n * 100), x.quick, x.aim].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }), table([['Players', 1], ['', 1], ['Result', 1], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x, 0), who(x, 1), cell(`${player(x.ids[x.winner]).name} won ${x.resigned ? '(resigned)' : `in ${x.shots[x.winner]}`}${Hints.tag(x, player)}`, 'l'), cell(day(x.date)))))];
  }
  const state = () => inPlay() ? `Carry on: ${nameOf(0)} and ${nameOf(1)}, ${g.phase === 'place' ? 'setting out' : `${g.shots[0].length + g.shots[1].length} shots fired`}` : '2 players, people or computers';

  // What comes down when somebody wins: see bits.js.
  const bits = () => {
    const hex = p => LOOKS[p][look[p]].hex, grey = hex('ships'), peg = p => [Bits.turned([[0, 0], [0.09, 0], [0.10, 0.36], [0.19, 0.42], [0.25, 0.56], [0.20, 0.70], [0.10, 0.77], [0, 0.78]], hex(p))];
    const ship = n => [Bits.turned([[0, 0], [0.09, 0.10], [0.17, 0.34], [0.18, n * 0.44 - 0.2], [0.12, n * 0.44], [0, n * 0.44 + 0.02]], grey), Bits.block({ w: 0.15, h: 0.34, d: 0.16, colour: grey, at: [0, 0.02, 0.20] }), Bits.turned([[0, 0], [0.05, 0], [0.05, 0.16], [0, 0.16]], grey, [0, 0.12, 0.30])]; return [peg('hitpegs'), peg('misspegs'), peg('hitpegs'), peg('misspegs'), ship(3), ship(4)];
  };

  return { bits, name: 'Battle at Sea', proper: true, noun: 'ships', parts: ['ships'], rim: 'seaframe', rules: 'seaRules', label: at => at ? 'Second' : 'First', get corner() { return [B.size.hx, B.high, B.MID]; }, choices, about, data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get holding() { return !!held; }, get views() { return ships; }, choose };
};
