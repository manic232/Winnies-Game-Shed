// A game of Dominoes: everyone's dominoes standing round the table, the line in the middle, the spare ones beside it, and the results.
// The rules of the six games are in domino-rules.js, and the shapes and where the line goes in bones.js. `app` holds what main.js shares with every game.
const Dominoes = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, shapeTo, erase, noGames, tally } = app, D = DominoRules, { GAMES, TILES, DOUBLE } = D;
  const data = store.dominoes, set = store.settings; // data: { games, lineup, current }
  const rand = (a, b) => a + Math.random() * (b - a), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const FLAT = TABLE_Y + BONE.h / 2, TALL = TABLE_Y + BONE.l / 2, GAP = 0.70, HELD = 1.15; // the middle of one lying down and of one standing up; between two in a row; how high one's carried

  // ids: the players, in the order they go round the table; s: the round being played, as in domino-rules.js; near: who's sitting nearest us;
  // slots: where each spare domino was put, by its number; won: which side has won the whole game, or -2 for a draw;
  // past: the round as it was before each thing a person did, if it's a game that allows undoing; own: people place their dominoes themselves.
  let g = data.current, over = false, busy = false, active = false;
  let views = [], sel = -1, turned = false, drag = null, note = '', said = '', run = 0, seen = false, hover = -1; // views: what's drawn, one for each domino; sel: the one that's picked up; turned: it's the other way round; seen: the player nearest us has asked to see theirs

  const s = () => g.s, rules = () => GAMES[s().game], nameOf = p => player(g.ids[p]).name, isCpu = p => !!levelOf(player(g.ids[p])), people = () => g.ids.map((_, p) => p).filter(p => !isCpu(p));
  const inRound = () => !!g && !over && !s().end, sideOf = p => D.teamOf(s(), p), sideName = k => s().pairs ? `${nameOf(k)} and ${nameOf(k + 2)}` : nameOf(k), sides = () => s().scores.map((_, k) => k);
  const hides = () => set.dominoHide && people().length > 1, open = () => !!g && (!!s().end || over || !hides() || seen); // whether the nearest player's can be seen
  const canPlay = () => active && inRound() && !busy && !isCpu(s().turn) && s().turn === g.near && open(), inPlay = () => !!(g && !over);
  const called = t => { const [a, b] = TILES[t], W = ['blank', 'one', 'two', 'three', 'four', 'five', 'six']; return a === b ? `double ${W[a]}` : `${W[b]}-${W[a]}`; }, many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;

  // Placing them yourself: any of yours can be picked up, every end is offered whether it fits or not, and nothing on the table says what can go or that nothing can.
  const byHand = () => { if (inPlay()) { if (set.dominoOwn) g.own = 1; else delete g.own; putBack(); save(); } refresh(); }, alone = () => !!g?.own, spareLeft = () => !!rules().draw && !!s().arms && s().yard.length > rules().leave;

  // ---- where things go ----
  const seats = () => ({ 2: [0, 2], 3: [0, 1, 3], 4: [0, 1, 2, 3] })[g.ids.length], seatOf = p => seats()[(p - g.near + g.ids.length) % g.ids.length]; // 0 nearest us, 1 on the left, 2 across the table and 3 on the right, so it goes round to the left
  const spares = () => 28 - GAMES[s().game].hand[s().pairs ? 3 : g.ids.length - 2] * g.ids.length, middle = () => g && spares() ? -1.35 : 0; // the line moves over to make room for the spare ones
  const spinAt = line => GAMES[s().game].spin ? line.findIndex(m => DOUBLE[m.t]) : -1, jog = (t, k) => { const v = Math.sin((t + 1) * 12.9898 + k * 78.233 + (g?.s.round || 0) * 37.7) * 43758.5; return (v - Math.floor(v) - 0.5) * 2; }; // always the same for the same domino
  const YAW = [0, -Math.PI / 2, Math.PI, Math.PI / 2], STAND = Q.axis(1, 0, 0, Math.PI / 2), OVER = Q.axis(0, 0, 1, Math.PI), yaw = a => Q.axis(0, 1, 0, a);
  const placed = (b, t = 0) => ({ p: [middle() + b.x * BONE.w + jog(t, 1) * 0.005, FLAT, -0.1 + b.z * BONE.w + jog(t, 2) * 0.005], q: yaw(Math.atan2(b.dx, b.dz) + jog(t, 3) * 0.007) });
  // The line has the whole width of the table to itself. As it gets near what's at the sides, the spare dominoes and everyone who's sitting there move out, a bit at a time, and the view goes back to take them in.
  const wide = () => g && g.ids.length > 2 ? 8.65 : 7.3, spread = () => Math.max(0, Shed.cloth.x - 0.3 - wide()), further = () => (spread() + (spares() ? 0 : 1.2)) / BONE.w, lineOf = line => Bones.line(line, spinAt(line), rules().sevens, further());
  let outFor = '', out_ = 0; function out() { // how far out they are now
    if (!g || !s().line.length) return 0; const key = [spread(), middle(), ...s().line.map(m => [m.t, m.arm, m.f])].join(); if (key === outFor) return out_; outFor = key; const m = middle(), xs = lineOf(s().line).map(b => [m + b.x * BONE.w, (Math.abs(b.dx) > 0.5 ? BONE.l : BONE.w) / 2]), right = Math.max(...xs.map(([x, h]) => x + h)), left = Math.max(...xs.map(([x, h]) => h - x)), need = Math.max(right - (spares() ? 3.6 : 6.2), left - 6.2); return out_ = need > 0 ? Math.min(spread(), Math.ceil(need / 1.5) * 1.5) : 0;
  }
  const LOWER = 0.65; // how far towards us things at the sides are with three or four players, to clear the slip of paper
  function inHand(p, i, n) { // the `i`th of this player's dominoes, of `n`: standing up facing them, or lying face up once the round's over
    const seat = seatOf(p), long = seat % 2 === 0, per = long ? 21 : 11, row = Math.floor(i / per), across = (i % per - (Math.min(n - row * per, per) - 1) / 2) * GAP, done = !!s().end || over, lying = done || seat === 0 && app.above(), t = s().hands[p][i]; // looking straight down, yours lie on the table so that you can see them
    const away = (long ? 0 : out()) + (lying ? long ? 4.25 : 8.02 : long ? seat ? 4.5 : 4.72 : 8.0) + row * (lying && !done ? 1.36 : 0.42) + jog(t, 8) * (lying ? 0.05 : 0.075), slip = jog(t, 9) * 0.022, way = YAW[seat] + (seat === 0 && !lying && !open() ? Math.PI : 0), sx = Math.sin(YAW[seat]), cz = Math.cos(YAW[seat]);
    return { p: [sx * away + cz * (across + slip), lying ? FLAT : TALL, cz * away - sx * (across + slip) + (long ? 0 : LOWER)], q: lying ? Q.mul(yaw(YAW[seat] + jog(t, 4) * 0.032), !done && !open() ? OVER : [0, 0, 0, 1]) : Q.mul(yaw(way + jog(t, 4) * 0.075), STAND) }; // nobody stands them in a perfect line
  }
  const yardTop = () => -(Math.ceil(spares() / 3) - 1) / 2 * 1.40 - 0.05 + (g.ids.length > 2 ? LOWER : 0), inYard = t => { const i = g.slots[t] ?? 0; return { p: [5.35 + out() + (i % 3) * 0.80 + jog(t, 5) * 0.05, FLAT, yardTop() + Math.floor(i / 3) * 1.40 + jog(t, 6) * 0.04], q: Q.mul(yaw(jog(t, 7) * 0.10), OVER) }; };
  function poses() { // where every domino should be, by its number
    const out = []; if (!g) return TILES.map(([a, b]) => ({ p: [(b - 3) * 0.86, FLAT, (a - 3) * 1.37], q: yaw(0) }));
    lineOf(s().line).forEach((b, i) => { out[s().line[i].t] = placed(b, s().line[i].t); });
    s().hands.forEach((h, p) => h.forEach((t, i) => { out[t] = inHand(p, i, h.length); })); for (const t of s().yard) out[t] = inYard(t); return out;
  }
  const sound = () => LOOKS.bones[look.bones].sound, click = (power, x = 0) => Sound.piece(sound(), LOOKS.table[look.table].sound, power, x);
  function knock(x) { for (const k of [0, 130]) setTimeout(() => active && Sound.piece(LOOKS.table[look.table].sound, LOOKS.table[look.table].sound, 0.55, x), k); }

  function frame() { Table3D.setBones({ wide: wide(), slots: [] }); watch(); }
  const watch = () => { const o = out(), x = wide() + o - 0.8; Table3D.include(o ? [-1, 1].flatMap(k => [[k * x, TABLE_Y + 0.5, -3.9], [k * x, TABLE_Y + 0.5, 4.15]]) : [], placeButtons); };
  function put() { sel = -1; const at = poses(); views = TILES.map((_, t) => ({ ...at[t], side: 'bones', tile: t, seed: t % 23 + 1, glow: 0 })); frame(); Table3D.setPieces(views); } // everything straight where it belongs
  // Moves domino `t`: up, across and down if there's a `high`, or straight there. A later job for the same one takes over.
  function carry(t, to, ms, high) {
    const v = views[t], p = v.p, q = v.q, job = v.job = {}; if (high !== undefined) high = Math.max(high, p[1], to.p[1]);
    return Table3D.animate(calm.matches ? 60 : ms, u => {
      if (v.job !== job) return; const along = high === undefined ? smooth(u) : smooth((u - 0.10) / 0.72), up = smooth(u / 0.30), down = smooth((u - 0.70) / 0.30);
      v.p = [p[0] + (to.p[0] - p[0]) * along, high === undefined ? p[1] + (to.p[1] - p[1]) * along : u < 0.70 ? p[1] + (high - p[1]) * up : high + (to.p[1] - high) * down, p[2] + (to.p[2] - p[2]) * along]; v.q = u < 1 ? Q.slerp(q, to.q, along) : to.q; if (u === 1) v.p = to.p;
    });
  }
  const off = (t, to) => Math.hypot(...to.p.map((x, k) => x - views[t].p[k])) > 0.002 || Math.abs(Q.dot(views[t].q, to.q)) < 0.99999;
  const settle = (ms = 320, not = []) => { const at = poses(); watch(); return Promise.all(at.map((to, t) => !not.includes(t) && t !== sel && t !== drag?.t && off(t, to) ? carry(t, to, ms) : 0)); }; // everything else shuffles to where it should be

  // ---- a round ----
  const snap = () => JSON.stringify({ s: s(), slots: g.slots, near: g.near });
  function remember() { if (set.undoDomino && !g.net) { (g.past ??= []).push(snap()); if (g.past.length > 40) g.past.shift(); } else delete g.past; }
  // With a friend at another computer, whoever asked for the game deals every round, and sends how they've come out.
  const host = () => g.ids.find(id => Online.isFriend(id) !== !!g.host), fair = x => x && Object.hasOwn(GAMES, x.game) && x.n === 2 && !x.pairs && typeof x.one === 'boolean' && x.hands.length === 2 && x.line.length === 0 && (x.turn === 0 || x.turn === 1) && x.lead === x.turn && !x.end && [...x.hands.flat(), ...x.yard].sort((a, b) => a - b).join() === TILES.map((_, i) => i).join();
  function awaitDeal() {
    if (!g?.net || g.host || over || !s().end) return; const mine = run, game = g, here = () => active && mine === run && g === game && !over && !!s().end;
    return Online.turn(g, async () => { while (here() && (busy || document.querySelector('dialog[open]'))) await wait(60); return here(); }, { deal: x => fair(x) && x.game === s().game && x.to === s().to && x.round === s().round + 1 && x.scores.join() === s().scores.join() && newRound(0, x) });
  }
  async function newRound(winner, dealt) { // dealt: it's been done already
    const here = ++run; busy = true; sel = -1; note = said = ''; seen = false; delete g.past; delete s().end; const old = views.length ? views : null;
    if (!dealt) D.deal(s(), winner, Math.random, s().round ? -1 : app.starter('dominoes', g.ids)); else if (dealt !== true) g.s = dealt; if (dealt !== true) Online.did(g, g.net && host(), ['deal', JSON.parse(JSON.stringify(s()))]); g.slots = {}; s().yard.forEach((t, i) => { g.slots[t] = i; }); const who = people(); if (!who.includes(g.near)) g.near = who[0] ?? 0; if (!isCpu(s().turn)) g.near = s().turn;
    save(); const at = poses(), cx = middle(); views = old || TILES.map((_, t) => ({ ...at[t], side: 'bones', tile: t, seed: t % 23 + 1, glow: 0 })); frame(); Table3D.setPieces(views); refresh(); app.layout();
    if (!calm.matches) { // face down, stirred round with both hands, then everyone takes theirs
      const order = TILES.map((_, t) => t).sort((a, b) => jog(a, 8) - jog(b, 8)), RINGS = [[4, 0.92], [9, 2.25], [15, 3.58]], spin = order.map((t, i) => { let k = i, ring = 0; while (k >= RINGS[ring][0]) k -= RINGS[ring++][0]; return { t, r: RINGS[ring][1], a: k / RINGS[ring][0] * 2 * Math.PI, way: ring % 2 ? -1 : 1, quick: 1.5 - ring * 0.33 }; });
      const where = (o, u) => { const a = o.a + o.way * o.quick * 2.6 * smooth(u * 0.94), r = o.r + Math.sin(u * 9 + o.t) * 0.06; return { p: [cx + Math.cos(a) * r, FLAT, -0.1 + Math.sin(a) * r], q: Q.mul(yaw(Math.PI / 2 - a + Math.sin(u * 7 + o.t * 2) * 0.10), OVER) }; };
      if (old) await Promise.all(spin.map(o => carry(o.t, where(o, 0), 420, 0.5 + (o.t % 5) * 0.12))); else for (const o of spin) Object.assign(views[o.t], where(o, 0)); if (here !== run) return;
      let next = 0; await Table3D.animate(1300, u => { if (here !== run) return; for (const o of spin) { const w = where(o, u); Object.assign(views[o.t], w); } if (u > next && u < 0.85) { click(rand(0.10, 0.34), cx + rand(-3, 3)); next = u + rand(0.025, 0.06); } }); if (here !== run) return;
      const deal = []; for (let i = 0; i < 28; i++) for (let p = 0; p < g.ids.length; p++) { const t = s().hands[(s().lead + p) % g.ids.length][i]; if (t !== undefined) deal.push(t); }
      await Promise.all([...deal.map(async (t, i) => { await wait(i * 42); if (here !== run) return; await carry(t, at[t], 400, 1.0); if (here === run && i % 2 === 0) click(rand(0.12, 0.22), at[t].p[0]); }), ...s().yard.map(async (t, i) => { await wait(120 + i * 34); if (here === run) await carry(t, at[t], 520); })]);
      if (here !== run) return;
    } else put();
    busy = false; const p = s().lead; said = s().first >= 0 ? `${nameOf(p)} has the ${called(s().first)}, so ${isCpu(p) ? 'goes' : 'you go'} first.` : ''; if (said && !isCpu(p)) said = `${nameOf(p)} has the ${called(s().first)} and goes first.`; onwards();
  }
  async function onwards() { // gets ready for whoever's turn it is
    if (!active || !inRound()) return refresh(); const p = s().turn; sel = -1; turned = false;
    if (isCpu(p)) { refresh(); return computerTurn(); }
    if (g.near !== p) { const here = ++run; busy = true; seen = false; g.near = p; save(); refresh(); const at = poses(); await Promise.all(at.map((to, t) => off(t, to) ? carry(t, to, 620, s().hands.some(h => h.includes(t)) ? 1.9 : undefined) : 0)); if (here !== run) return; busy = false; click(0.2); }
    refresh();
  }
  const ends = r => r.over ? ` That would take ${sideName(sideOf(r.p))} past ${s().to}, so it doesn’t count.` : !rules().count ? '' : ` The ends add up to ${r.ends}${r.made ? `: ${many(r.made, 'point')}` : ''}.`;
  async function makeMove(m) {
    const p = s().turn, human = !isCpu(p), dropped = !!drag?.live, count = picked; Online.did(g, g.ids[p], ['play', m.t, m.arm, m.f ? 1 : 0]); busy = true; const here = ++run; sel = -1; note = ''; picked = 0; if (human) remember();
    // Everything is settled and saved first, so closing the game partway through can't undo a move.
    const shown = s().line.length, r = D.play(s(), m); seen = seen && s().turn === p; if (r.won !== -1) record(r.won); save();
    said = `${nameOf(p)} ${count ? `picked up ${count} and ` : ''}${shown ? 'played' : 'started with'} the ${called(m.t)}.${ends(r)}`; refresh(); Table3D.setBones({ slots: [] });
    const v = views[m.t], to = poses()[m.t]; v.glow = 0; const rest = settle(380, [m.t]);
    await carry(m.t, to, dropped ? 160 : 520, dropped ? v.p[1] : HELD); if (here !== run) return; click(r.made ? 0.75 : 0.55, to.p[0]); await rest; if (here !== run) return;
    if (r.made && !calm.matches) { const last = lastEnds(); Table3D.animate(700, t => { for (const i of last) views[i].glow = 0.8 * Math.sin(t * Math.PI); }); }
    if (r.done) return finish(r, p); busy = false; await wait(human ? 0 : 120); if (here === run) onwards();
  }
  function lastEnds() { const out = []; for (const arm of [0, 1, 2, 3]) { const i = s().line.findLast(m => m.arm === arm); if (i) out.push(i.t); else if (arm < 2 && s().line.length) out.push((s().spin ? s().line[spinAt(s().line)] : s().line[0]).t); } return [...new Set(out)]; }
  let picked = 0; // how many this player has picked up since their last turn
  async function pickUp(t) {
    const p = s().turn, human = !isCpu(p); busy = true; const here = ++run; sel = -1; note = said = ''; if (human) remember(); t = D.draw(s(), t); Online.did(g, g.ids[p], ['draw', t]); delete g.slots[t]; picked++; save(); refresh();
    const to = poses()[t], rest = settle(300, [t]); await Promise.all([carry(t, to, human ? 440 : 360, 1.1), rest]); if (here !== run) return false; click(0.25, to.p[0]); busy = false;
    if (human) { said = `You picked up the ${called(t)}.`; if (!alone() && !D.moves(s()).length && !D.canDraw(s())) said += ' Still nothing that fits.'; refresh(); } return true;
  }
  async function noGo() {
    const p = s().turn, human = !isCpu(p); busy = true; const here = ++run; note = ''; if (human) remember(); Online.did(g, g.ids[p], ['pass']); const r = D.pass(s()); if (r.won !== -1) record(r.won); seen = false; save();
    said = `${nameOf(p)} ${picked ? `picked up ${picked}, but still can’t go` : 'can’t go'}, and knocks.`; picked = 0; refresh(); knock(seatOf(p) === 1 ? -5 : seatOf(p) === 3 ? 5 : 0); await wait(human ? 350 : 750); if (here !== run) return;
    if (r.done) return finish(r, -1); busy = false; onwards();
  }

  // ---- how it ends ----
  function record(won) {
    g.won = won; data.games.push({ date: Date.now(), ids: [...g.ids], game: s().game, scores: [...s().scores], winner: won, rounds: s().round, ...(s().pairs ? { pairs: 1 } : {}), ...(s().one ? { one: 1 } : {}), ...Hints.kept(g) }); data.current = null; delete g.past;
  }
  function howItWent(p) { // in words, for the end of a round
    const e = s().end; if (!e) return ''; const left = sides().map(k => e.left.reduce((a, x, i) => a + (sideOf(i) === k ? x : 0), 0));
    const start = p >= 0 ? `${nameOf(p)} is out!` : 'Nobody can go.'; if (rules().exact) return p >= 0 ? `${start} That’s a point.` : start;
    return e.side < 0 ? `${start} It’s a tie for the fewest spots left, so nobody scores.` : p >= 0 ? `${start} ${sideName(e.side)} ${s().pairs ? 'get' : 'gets'} ${many(e.got, 'point')}.` : `${start} ${sideName(e.side)} ${s().pairs ? 'have' : 'has'} the fewest spots left, ${left[e.side]}, and ${s().pairs ? 'get' : 'gets'} ${many(e.got, 'point')}.`;
  }
  async function finish(r, p) {
    const here = run; const last = said; if (r.won !== -1) over = true; picked = 0; said = r.out === false && p >= 0 ? last : `${r.made ? `The ends add up to ${r.ends}: ${many(r.made, 'point')}. ` : ''}${howItWent(r.out ? p : -1)}` || last; busy = true; seen = true; g.left = s().hands.map(h => h.reduce((a, t) => a + D.PIPS[t], 0)); if (!over) save(); refresh();
    await wait(450); if (here !== run) return; await settle(460); if (here !== run) return; click(0.35); await wait(r.won === -1 ? 0 : 900); if (here !== run) return; busy = false; refresh(); if (r.won === -1) return awaitDeal();
    const won = r.won, best = won === -2 ? [] : s().pairs ? [won, won + 2] : [won]; $('overTitle').textContent = won === -2 ? 'It’s a draw' : `${sideName(won)} ${s().pairs ? 'win' : 'wins'}`; $('overNote').textContent = s().end ? `${howItWent(r.out ? p : -1)}${s().one && rules().count ? ' The most points wins.' : ''}` : `That makes ${s().scores[won]}.`; $('overNote').textContent += Hints.note(data.games.at(-1), player);
    const order = sides().sort((a, b) => (b === won) - (a === won) || s().scores[b] - s().scores[a]), plain = s().one && !rules().count, spots = k => g.left.reduce((a, x, i) => a + (sideOf(i) === k ? x : 0), 0);
    $('overList').replaceChildren(...order.map(k => el('li', {}, counter(), el('span', { className: 'name', textContent: sideName(k) }), el('span', { className: 'flag plainFlag', textContent: plain ? `${many(spots(k), 'spot')} left` : many(s().scores[k], 'point') }))));
    Sound.win(); if (best.some(i => !isCpu(i)) || best.length && !people().length) confetti(220); $('overDialog').showModal(); refresh();
  }

  // ---- the computer's turn ----
  async function computerTurn() {
    const game = g, here = () => active && g === game && inRound() && isCpu(s().turn); let mine = run;
    const pause = async ms => { await wait(ms); while (mine === run && here() && (busy || document.querySelector('dialog[open]'))) await wait(80); return mine === run && here(); };
    if (!here()) return; if (g.net) return Online.turn(g, () => pause(0), { play: (t, arm, f) => { const m = D.moves(s()).find(m => m.t === t && m.arm === arm && !!m.f === !!f); return !!m && makeMove(m); }, draw: t => D.canDraw(s()) && s().yard.includes(t) && pickUp(t).then(ok => { if (ok) computerTurn(); }), pass: () => !D.moves(s()).length && !D.canDraw(s()) && noGo() });
    if (!await pause(picked ? 150 : 620)) return;
    const list = D.moves(s()); if (!list.length) { if (!D.canDraw(s(), list)) return noGo(); if (await pickUp()) computerTurn(); return; }
    const p = s().turn, thinking = D.ponder(D.view(s(), p), levelOf(player(g.ids[p])), 1200); if (!await pause(260)) return; const got = await thinking; if (await pause(0) && got) makeMove(got.move);
  }

  // ---- choosing one and putting it down ----
  // The places the one that's picked up can go: one for each end it fits, the way round it's being held if it fits both ways.
  function places(t = sel) {
    if (t < 0 || !canPlay()) return []; const all = D.options(s(), t), out = []; if (alone()) return (s().arms ? D.open(s()) : [-1]).map(arm => { const l = all.filter(m => m.arm === arm); return l.find(m => m.f === turned) || l[0] || { t, arm, f: false, bad: true }; });
    for (const arm of new Set(all.map(m => m.arm))) { const l = all.filter(m => m.arm === arm); out.push(l.find(m => m.f === turned) || l[0]); } return out;
  }
  const bothWays = t => D.options(s(), t).some((m, _, l) => l.some(o => o.arm === m.arm && o.f !== m.f));
  const spot = m => placed(Bones.line([...s().line, m], spinAt(s().line), rules().sevens, further()).at(-1), m.t), mine = () => g ? s().hands[g.near] : [];
  function whyNot(t) { return !s().line.length && s().first >= 0 ? `The ${called(s().first)} has to go first.` : `The ${called(t)} doesn’t fit anywhere.`; }
  function lift(t) { const to = poses()[t]; return { p: [to.p[0], to.p[1] + 0.34, to.p[2]], q: to.q }; }
  function putBack() { const t = sel; sel = -1; if (t >= 0 && g) { const to = poses()[t], far = Math.hypot(views[t].p[0] - to.p[0], views[t].p[2] - to.p[2]) > 0.4; carry(t, to, far ? 320 : 140, far ? HELD : undefined).then(() => click(0.2, to.p[0])); } }
  function putAt(m) { // it's been put down in one of the places. If it doesn't go there, it comes back
    if (!m.bad) return makeMove(m); note = !s().line.length && s().first >= 0 ? whyNot(m.t) : `The ${called(m.t)} doesn’t go there.`; putBack(); refresh();
  }
  const lookAgain = () => { putBack(); said = ''; note = 'Look again. You do have one that fits.'; refresh(); };
  function choose(t) { // a click on one of your own
    if (!canPlay()) return; note = said = '';
    if (t === sel) { if (bothWays(t) && !turned) { turned = true; note = 'Turned round. Click it once more to put it back.'; return refresh(); } putBack(); return refresh(); }
    const all = D.options(s(), t); if (!all.length && !alone()) { putBack(); note = whyNot(t); return refresh(); }
    putBack(); turned = false; if (all.length === 1 && !alone()) return makeMove(all[0]); sel = t; turned = !alone() && all[0].f && all.every(m => m.f); click(0.12, views[t].p[0]); carry(t, lift(t), 140); refresh();
  }
  const take = t => { if (!canPlay()) return; if (D.canDraw(s())) { putBack(); pickUp(t); } else if (alone() && spareLeft()) lookAgain(); };

  // ---- dragging ----
  function grab(e, t) { if (!e.button && !drag && canPlay() && mine().includes(t) && (alone() || D.options(s(), t).length)) drag = { id: e.pointerId, t, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false }; }
  const aimed = d => Table3D.fromScreen(d.x, d.y, 0.5);
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    if (!canPlay()) { drag = null; return; }
    if (sel >= 0 && sel !== drag.t) putBack(); if (sel !== drag.t) turned = false; sel = drag.t; note = said = ''; drag.live = true; views[sel].job = {}; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  function under(d) { const [x, z] = aimed(d), best = places(d.t).map(m => { const to = spot(m); return { m, to, far: Math.hypot(to.p[0] - x, to.p[2] - z) }; }).sort((a, b) => a.far - b.far)[0]; return best && best.far < (s().line.length ? 1.15 : 3) ? best : null; } // the place it would go in
  function follow(now, before, d) { // each frame, it catches up with the pointer, and is drawn towards an end it can go on
    if (drag !== d) return; const dt = Math.min(0.05, (now - before) / 1000), v = views[d.t], k = 1 - Math.exp(-dt * 24), at = under(d); let [x, z] = aimed(d), q = yaw(0); if (at) { x += (at.to.p[0] - x) * 0.6; z += (at.to.p[2] - z) * 0.6; q = at.to.q; }
    [x, z] = Table3D.onCloth([x, z]); v.p = [v.p[0] + (x - v.p[0]) * k, v.p[1] + (0.5 - v.p[1]) * k, v.p[2] + (z - v.p[2]) * k]; v.q = Q.slerp(v.q, q, k * 0.7);
    if (d.over !== (at ? at.m.arm : null)) { d.over = at ? at.m.arm : null; light(); } Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  let dropped = 0; // when a drag last ended, so the click that follows it is ignored
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return; const d = drag; document.body.classList.remove('dragging'); if (!d.live) { drag = null; return; }
    if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; } dropped = performance.now(); const at = cancelled || !canPlay() ? null : under(d); if (at && !at.m.bad) { makeMove(at.m); drag = null; return; }
    drag = null; if (at) return putAt(at.m); if (!cancelled && aimed(d)[1] < 3.4) note = alone() ? 'Let go of it at one of the ends.' : 'Let go of it over one of the lit places.'; putBack(); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));
  addEventListener('keydown', e => { if (active && e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (drag?.live) letGo(null, true); else if (sel >= 0) { putBack(); note = ''; refresh(); } } });

  // ---- an invisible button over every domino you can click, and every place one can go; and a name card by everyone's ----
  const button = (act, i, down) => {
    const b = el('button', { type: 'button', hidden: true, onclick: () => { if (performance.now() - dropped > 80) act(i); } }); if (down) b.addEventListener('pointerdown', e => grab(e, i));
    b.addEventListener('pointerenter', () => { hover = down ? i : -1; light(); }); b.addEventListener('pointerleave', () => { if (hover === i) { hover = -1; light(); } }); b.addEventListener('focus', () => light()); b.addEventListener('blur', () => light()); $('squares').append(b); return b;
  };
  const tiles = TILES.map((_, t) => button(t => mine().includes(t) ? choose(t) : take(t), t, true)), holes = [0, 1, 2, 3].map(i => button(i => { const m = places()[i]; if (m) putAt(m); }, i)), cards = [0, 1, 2, 3].map(() => { const c = el('span', { className: 'placeCard', hidden: true }); c.setAttribute('aria-hidden', 'true'); $('squares').append(c); return c; });
  const clue = Hints.of(app, { key: 'dominoClue', game: () => !g || over || s().end ? null : g, who: () => g.ids[s().turn], can: () => canPlay() && (alone() ? !!s().arms || !!mine().length : !!D.moves(s()).length), at: () => [s().round, s().turn, s().line.length, mine().length, s().yard.length].join('|'), clear: () => { note = ''; }, refresh,
    find: async () => {
      if (!D.moves(s()).length) return { t: -1, word: `None of yours will go. ${D.canDraw(s()) ? 'Take a spare one.' : 'You’ll have to knock.'}` }; // only when they're placing them themselves, as otherwise they've been told
      const got = await D.ponder(D.view(s(), s().turn), 9, 1500), m = got?.move; return m && { t: m.t, word: m.arm < 0 ? `Try starting with the ${called(m.t)}.` : `Try the ${called(m.t)}, at the ${['right-hand', 'left-hand', 'nearest', 'farthest'][m.arm]} end.` };
    } });
  function light() { // the one you're pointing at, the ones that can be played if those are being shown, and where the one you've picked up can go
    if (!active || !g || over) return; const on = canPlay(), can = on && set.dominoHint && !alone() && sel < 0 ? new Set(D.moves(s()).map(m => m.t)) : null, f = tiles.findIndex(b => b.matches(':focus-visible')), draws = on && (alone() ? spareLeft() : D.canDraw(s())); if (!busy) views.forEach((v, t) => { const own = on && mine().includes(t), yard = draws && s().yard.includes(t); v.glow = t === sel ? 0.5 : own || yard ? t === hover || t === f ? 0.65 : can?.has(t) || yard && !alone() && (set.dominoHint || !D.moves(s()).length) ? 0.32 : 0 : 0; }); const c = on && clue.now(); if (c && c.t >= 0 && !busy) views[c.t].glow = Math.max(views[c.t].glow, 1.8);
    Table3D.setBones({ slots: places().flatMap((m, i) => { const at = drag?.live ? drag.over === m.arm : holes[i].matches(':hover, :focus-visible'); if (alone() && !at) return []; const to = spot(m), up = Q.rot(to.q, [0, 0, 1]); return [{ x: to.p[0], z: to.p[2], turn: Math.atan2(up[0], up[2]), glow: at ? 1.6 : 0.7 }]; }) });
  }
  const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function cover(b, { p, q }, high, room = 0.02) { // lies a button over the face of a domino, with a little `room` round it
    const pts = CORNERS.map(([x, z]) => Table3D.toScreen(Q.rot(q, [x * (BONE.w / 2 + room), high, z * (BONE.l / 2 + room)]).map((v, i) => v + p[i])));
    shapeTo(b, pts);
  }
  function placeButtons() {
    const on = canPlay(), at = on ? poses() : [], draws = on && (alone() ? spareLeft() : D.canDraw(s())), list = places();
    tiles.forEach((b, t) => { const own = on && mine().includes(t), yard = draws && s().yard.includes(t); b.hidden = !own && !yard; if (b.hidden) return; cover(b, t === sel ? lift(t) : at[t], BONE.h / 2 * (yard ? -1 : 1)); b.style.zIndex = yard ? 100 : 110; b.setAttribute('aria-label', yard ? 'A spare domino, face down. Pick it up' : `Your ${called(t)}${t === sel ? ', picked up' : ''}`); });
    holes.forEach((b, i) => { b.hidden = !list[i]; if (b.hidden) return; cover(b, spot(list[i]), 0, alone() ? 0.16 : 0.02); b.style.zIndex = 105; b.setAttribute('aria-label', list[i].arm < 0 ? 'Start the line here' : `Put it on the ${['right-hand', 'left-hand', 'nearest', 'farthest'][list[i].arm]} end`); });
    cards.forEach((c, p) => { // at the end of each row
      c.hidden = !active || !g || p >= g.ids.length; if (c.hidden) return; const seat = seatOf(p), n = Math.max(s().hands[p].length, 1), end = Math.min(n, seat % 2 ? 11 : 21) * GAP / 2, [x, z] = [[-end - 0.25, 4.75], [-7.9 - out(), end + 0.28 + LOWER], [-end - 0.25, -4.45], [7.9 + out(), end + 0.28 + LOWER]][seat], [sx, sy] = Table3D.toScreen([x, TABLE_Y + 0.1, z]);
      c.textContent = nameOf(p); c.classList.toggle('now', inRound() && s().turn === p); c.style.left = sx + 'px'; c.style.top = sy + 'px'; c.style.transform = `translate(${['-100%', '-50%', '-100%', '-30%'][seat]}, ${seat % 2 ? '0' : '-50%'}) rotate(${[-2, 1.5, 1.2, -1.5][seat]}deg)`;
    });
  }

  // ---- the slip of paper, messages and buttons ----
  const hinted = (td, x) => { td.append(Hints.tag(x, player)); return td; };
  const counter = () => disc(LOOKS.bones[look.bones].hex);
  function svg(text) { const t = document.createElement('template'); t.innerHTML = text; return t.content.firstChild; }
  const pip = (x, y, n, r, c) => [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 1, 2, 6, 7, 8]][n].map(i => `<circle cx="${(x + (Math.floor(i / 3) - 1) * 0.27).toFixed(2)}" cy="${(y + (i % 3 - 1) * 0.27).toFixed(2)}" r="${r}" fill="${c}"/>`).join('');
  function disc(c) { const ink = c === LOOKS.bones[look.bones].hex ? LOOKS.spots[look.spots].hex : '#0007'; return svg(`<svg class="counter" viewBox="-.75 -1.25 1.5 2.5" aria-hidden="true"><rect x="-.5" y="-1" width="1" height="2" rx=".16" fill="${c}" stroke="#0008" stroke-width=".07"/><path d="M-.36 0h.72" stroke="${ink}" stroke-width=".07"/>${c === LOOKS.bones[look.bones].hex ? pip(0, -0.5, 2, 0.11, ink) + pip(0, 0.5, 3, 0.11, ink) : ''}</svg>`); }
  const DRAWN = { // a little picture of each game: the dominoes as [x, y, across?, first, second], and how much room they need
    draw: [[[-1, 0, 1, 2, 6], [0.5, 0, 0, 6, 6], [2, 0, 1, 6, 1], [-2.9, 0, 0, -1, -1], [-3.15, 0.15, 0, -1, -1]], 3.8], block: [[[-2, 0, 1, 3, 5], [0, 0, 1, 5, 4], [2, 0, 1, 4, 1]], 3.5], threes: [[[-1.55, 0, 0, 5, 5], [0, 0, 1, 5, 2], [1.55, 0, 0, 2, 2]], 2.7],
    fives: [[[0, 0, 0, 5, 5], [1.55, 0, 1, 5, 1], [-1.55, 0, 1, 4, 5], [0, 2.05, 0, 5, 0], [0, -2.05, 0, 5, 3]], 4.7], cross: [[[0, 0, 0, 6, 6], [1.55, 0, 1, 6, 2], [-1.55, 0, 1, 3, 6], [0, 2.05, 0, 6, 1], [0, -2.05, 0, 4, 6]], 4.7], matador: [[[-2, 0, 1, 6, 4], [0, 0, 1, 3, 1], [2, 0, 1, 6, 5]], 3.5],
  };
  function picture(k) {
    const [list, w] = DRAWN[k]; return svg(`<svg viewBox="${-w} ${-w / 1.45} ${w * 2} ${w * 2 / 1.45}" aria-hidden="true">${list.map(([x, y, across, a, b]) => `<rect x="${x - (across ? 1 : 0.5) + 0.03}" y="${y - (across ? 0.5 : 1) + 0.03}" width="${(across ? 2 : 1) - 0.06}" height="${(across ? 1 : 2) - 0.06}" rx=".16" class="${a < 0 ? 'back' : 'bone'}"/>${a < 0 ? '' : pip(x - (across ? 0.5 : 0), y - (across ? 0 : 0.5), a, 0.10, '#1d1a18') + pip(x + (across ? 0.5 : 0), y + (across ? 0 : 0.5), b, 0.10, '#1d1a18')}`).join('')}</svg>`);
  }
  const ABOUT = {
    draw: 'The usual game. Match the number at either end of the line. If you can’t, pick up until you can. Get rid of yours first and you score what the others have left.',
    block: 'The same as Draw, but with no picking up. If you can’t go, you knock and miss your turn.',
    threes: 'The British pub game. After each go, add up the two ends: you score if it divides by five or three. First to exactly 61.',
    fives: 'You score when the ends add up to five, ten, fifteen or more. You can play on all four sides of the first double.',
    cross: 'The same as Draw, but it starts with a double, and all four sides of that have to be covered first.',
    matador: 'Ends that touch have to add up to seven instead of matching. Four special dominoes, the matadors, go anywhere.',
  };
  const kind = () => GAMES[set.dominoGame] ? set.dominoGame : 'draw', paired = list => list.length === 4 && !!set.dominoPairs;
  // What the New game window offers besides the players: which game, how long it lasts, and what the dominoes are made of.
  function choices(made, then, list) {
    const tile = k => { const input = el('input', { type: 'radio', name: 'shape', value: k, checked: k === kind(), onchange: () => { set.dominoGame = k; save(); then(); } }); return el('label', { title: GAMES[k].name }, input, picture(k), el('span', { textContent: GAMES[k].name })); };
    const to = D.targetOf(kind(), Math.max(2, list.length), paired(list)), one = el('input', { type: 'checkbox', name: 'shape-one', value: 'on', checked: !!set.dominoOne, onchange: () => { set.dominoOne = one.checked; save(); then(); } }), mine_ = el('input', { type: 'checkbox', name: 'shape-own', value: 'on', checked: !!set.dominoOwn, onchange: () => { set.dominoOwn = mine_.checked; save(); then(); } }), two = el('input', { type: 'checkbox', name: 'shape-pairs', value: 'on', checked: !!set.dominoPairs, onchange: () => { set.dominoPairs = two.checked; save(); then(); } }), called_ = i => player(list[i]).name;
    return [el('legend', { textContent: 'Game' }), el('div', { className: 'looks shapes bones' }, ...Object.keys(GAMES).map(tile)), el('p', { className: 'note', textContent: ABOUT[kind()] }),
      el('label', { className: 'setting' }, one, el('span', {}, el('b', { textContent: 'Just one round' }), `A quick game. When off, you play round after round until someone reaches ${to}.`)),
      el('label', { className: 'setting' }, mine_, el('span', {}, el('b', { textContent: 'Place them yourself' }), 'More of a challenge. You choose where each one goes, and spot when you can’t. When off, you get some help.')),
      ...(list.length === 4 ? [el('label', { className: 'setting' }, two, el('span', {}, el('b', { textContent: 'Play in pairs' }), `Partners sit across the table from each other: ${called_(0)} and ${called_(2)} against ${called_(1)} and ${called_(3)}.`))] : []),
      ...[['bones', 'Dominoes'], ['spots', 'Spots']].map(([part, name]) => el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: name })), ...made(part)))];
  }
  const ask_ = n => `Click a name to choose who’s playing, from two to four. ${n > 1 ? 'Turns go in the order shown, round to the left.' : 'Then pick a game.'}`;
  function refresh() {
    if (!active) return;
    if (!g) $('sheet').replaceChildren();
    else {
      const ended = !!s().end || over, left = k => s().hands.reduce((a, h, p) => a + (sideOf(p) === k ? ended ? h.reduce((x, t) => x + D.PIPS[t], 0) : h.length : 0), 0), num = (v, k) => el('td', {}, Hand.number(v, k)), score = !s().one || !!rules().count, rows = sides();
      $('sheet').replaceChildren(el('table', { className: 'slip dominoSlip' },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, rules().name, el('small', { textContent: s().one ? 'One round' : `Round ${s().round}, to ${s().to}` })), el('th', { textContent: ended ? 'Spots' : 'Left', scope: 'col', title: ended ? 'Spots on the dominoes they had left' : 'Dominoes left' }), ...(score ? [el('th', { textContent: 'Score', scope: 'col' })] : []))),
        el('tbody', {}, ...rows.map(k => el('tr', { className: inRound() && sideOf(s().turn) === k ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, ...(s().pairs ? [] : [counter()]), el('span', { className: 'name', textContent: sideName(k) }))), num(left(k), `dl${k}${ended}${left(k)}`), ...(score ? [num(s().scores[k], `ds${k}_${s().scores[k]}`)] : []))))));
    }
    app.usePaper(); const done = !!g && over && !busy, me = canPlay(), list = me ? D.moves(s()) : [], pick = me && (alone() ? spareLeft() : D.canDraw(s(), list)), stuck = me && (alone() ? !!s().arms : !list.length), cover_ = active && inRound() && !busy && !isCpu(s().turn) && !open();
    $('domAgain').hidden = !!g && !done; $('domAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('dominoes', done);
    $('domNext').hidden = !g || over || !s().end || busy || !!g.net && !g.host; $('domShow').hidden = !cover_; if (cover_) $('domShow').textContent = `${nameOf(s().turn)}, show my dominoes`; $('domDraw').hidden = !pick; $('domKnock').hidden = !stuck || pick; $('domDraw').textContent = alone() ? 'Take a spare one' : 'Pick up a domino'; for (const b of ['domDraw', 'domKnock']) $(b).classList.toggle('quiet', alone());
    $('domUndo').hidden = !g || over || !g.past?.length; $('domUndo').disabled = busy || !!g && !s().end && isCpu(s().turn); $('domEnd').hidden = !g || over; $('domEnd').disabled = busy;
    $('domEffect').hidden = busy; clue.show(); $('status').textContent = message(list, pick); light(); if (!app.fits()) placeButtons();
  }
  function message(list, pick) {
    if (!g) return 'Choose who’s playing to start a game.'; const p = s().turn, add = x => [said, x].filter(Boolean).join(' ');
    if (over) return busy ? said : 'Game over.'; if (s().end) return (said || howItWent(s().end.out)) + (g.net && !g.host && !busy ? ` ${player(host()).name} deals the next round.` : '');
    if (busy) return said; if (isCpu(p)) return add(`${nameOf(p)} is thinking…`);
    if (!open()) return add(`${nameOf(p)}’s turn.`); if (note) return note; if (clue.word()) return clue.word();
    if (alone() && (drag?.live || sel >= 0)) return !s().line.length ? 'Put it in the middle of the table.' : bothWays(sel) && !drag?.live ? 'Put it at one of the ends, or click it again to turn it round.' : 'Put it at one of the ends.';
    if (drag?.live) return 'Let go over one of the lit places.'; if (sel >= 0) return bothWays(sel) ? 'Click where it should go, or click it again to turn it round.' : 'Now click where it should go.';
    if (!alone() || !s().line.length || set.dominoStuck) if (!list.length) return add(pick ? `${nameOf(p)}, you can’t go. Pick one up.` : `${nameOf(p)}, you can’t go.`); if (pick && !alone()) return add(`${nameOf(p)}, play a matador or pick one up.`);
    return add(`${nameOf(p)}, ${s().line.length ? 'your turn.' : s().first >= 0 ? `start with the ${called(s().first)}.` : 'you go first. Pick any domino.'}`);
  }

  $('domDraw').onclick = () => take(); $('domKnock').onclick = () => { if (!canPlay() || D.canDraw(s())) return; if (!D.moves(s()).length) { putBack(); noGo(); } else if (alone()) lookAgain(); };
  $('domNext').onclick = () => { if (g && !over && s().end && !busy) { const e = s().end; newRound(e.out < 0 ? e.side : e.out); } };
  $('domShow').onclick = async () => { if (!active || busy || open()) return; const here = ++run; seen = true; busy = true; refresh(); await settle(420); if (here !== run) return; click(0.25); busy = false; refresh(); };
  $('domUndo').onclick = async () => {
    if (busy || !g?.past?.length || over) return; const here = ++run; sel = -1; picked = 0; note = said = ''; Object.assign(g, JSON.parse(g.past.pop())); seen = true; busy = true; save(); refresh();
    const at = poses(); await Promise.all(at.map((to, t) => off(t, to) ? carry(t, to, 420, Math.hypot(to.p[0] - views[t].p[0], to.p[2] - views[t].p[2]) > 0.9 ? 1.0 : undefined) : 0)); if (here !== run) return; click(0.35); busy = false; refresh();
  };
  $('domEnd').onclick = async () => { if (!g || over || busy || !await ask('End this game?', 'It won’t count in the results.', 'End game') || !g || over) return; run++; g = data.current = null; over = false; save(); put(); refresh(); app.layout(); app.openPlayers(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids); };
  $('domAgain').onclick = again;

  // ---- starting ----
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('dominoes', ids)) return; 
    if (effect.on) { effect.off(); $('gameTitle').textContent = 'Dominoes'; active = true; views = []; } ids = [...ids].slice(0, 4); over = false; picked = 0; const game = kind(), pairs = paired(ids);
    g = data.current = { ids, near: 0, slots: {}, sheet: 1 + Math.floor(Math.random() * 1e6), s: D.fresh(game, ids.length, pairs, !!set.dominoOne), ...(set.dominoOwn ? { own: 1 } : {}) }; if (g.ids.some(Online.isFriend)) { D.deal(s(), -1); Online.begun('dominoes', g, { s: x => fair(x) && x.round === 1 && x.scores.join() === '0,0' }); } data.lineup = [...ids]; newRound(-1, !!g.net);
  }
  function show() { if (effect.on) return; active = true; run++; busy = false; drag = null; note = ''; hover = -1; seen = false; put(); refresh(); if (inRound()) onwards(); else awaitDeal(); }
  const effect = DominoEffect(app); $('domEffect').onclick = () => { if (!active || busy) return; const now = views.map(v => ({ ...v })); hide(); effect.enter(now, () => { seen = false; const at = poses(); return TILES.map((_, t) => ({ ...at[t], side: 'bones', tile: t, seed: t % 23 + 1 })); }, show); };
  function lie() { if (!active || !g) return; if (busy || drag?.live) return void setTimeout(lie, 150); if (sel >= 0) putBack(); settle(420).then(() => active && refresh()); placeButtons(); } // it's being seen from somewhere else
  function hide() { effect.off(); active = false; run++; drag = null; sel = -1; picked = 0; for (const b of [...tiles, ...holes, ...cards]) b.hidden = true; }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    erase(data, id, kept);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } else views = []; }
  }

  // ---- results ----
  const wonBy = (x, id) => x.winner >= 0 && x.ids.some((i, p) => i === id && (x.pairs ? p % 2 : p) === x.winner), played = id => data.games.filter(x => x.ids.includes(id));
  function summary(id) { const list = played(id); return tally(list.filter(x => wonBy(x, id)).length, list.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people = everyone().map(p => { const list = played(p.id), won = list.filter(x => wonBy(x, p.id)).length, fav = Object.keys(GAMES).map(k => [k, list.filter(x => x.game === k && wonBy(x, p.id)).length]).sort((a, b) => b[1] - a[1])[0]; return { p, n: list.length, won, drawn: list.filter(x => x.winner < 0).length, best: fav[1] ? GAMES[fav[0]].name : '–' }; }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const team = (x, k) => x.pairs ? [x.ids[k], x.ids[k + 2]] : [x.ids[k]], who = x => el('td', { className: 'l name several' }, ...x.scores.flatMap((n, k) => [k ? ', ' : '', el('span', { className: x.winner === k ? 'won' : '', textContent: `${team(x, k).map(i => player(i).name).join(' and ')}${x.one && !GAMES[x.game].count ? '' : ` ${n}`}` })]));
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Won'], ['Drawn'], ['Lost'], ['Won %'], ['Most wins at', 1]], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'dw' + x.p.id), 'pts'), ...[x.drawn, x.n - x.won - x.drawn, Math.round(x.won / x.n * 100)].map(v => cell(String(v))), cell(x.best, 'l')))),
      el('h3', { textContent: 'Latest games' }),
      table([['Game', 1], ['Players', 1], ['Rounds'], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, cell(GAMES[x.game].name, 'l'), hinted(who(x), x), cell(String(x.rounds)), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${GAMES[s().game].name}, ${g.ids.length === 2 ? `${nameOf(0)} and ${nameOf(1)}` : many(g.ids.length, 'player')}, round ${s().round}` : '2 to 4 players, 6 games';

  // What comes down when somebody wins: see bits.js.
  const bits = () => { const c = LOOKS.bones[look.bones].hex, ink = LOOKS.spots[look.spots].hex; return Array.from({ length: 14 }, () => { const [a, b] = TILES[Math.floor(Math.random() * TILES.length)]; return [Bits.block({ w: 0.72, h: 1.44, d: 0.24, colour: c, front: (x, w, h) => { Bits.spots(x, a, w / 2, h * 0.25, 0.19, 0.066, ink); Bits.spots(x, b, w / 2, h * 0.75, 0.19, 0.066, ink); x.fillRect(w * 0.12, h / 2 - 0.018, w * 0.76, 0.036); }, back: null })]; }); };

  return { lie, bits, name: 'Dominoes', get starts() { const w = GAMES[kind()].lead; return w === 'always' || w === 'double' ? 'Whoever has the highest double' : 'Leave it to chance'; }, startsNote: 'This is for the first round. After that it goes by the rules of the game.', proper: true, seats: 4, noun: 'dominoes', parts: ['bones', 'spots'], rim: 'bones', rules: 'dominoRules', get corner() { return !g ? [2.9, FLAT, -4.7] : g.ids.length > 2 && spares() < 10 ? [8.2, 1, -s().hands.reduce((a, h, p) => seatOf(p) === 3 ? Math.min(11, h.length) : a, 0) * GAP / 2 + LOWER] : spares() ? [7.35, FLAT, yardTop() - 0.7] : [5.9, FLAT, -3.6]; }, choices, about: ask_,
    data, start, again, show, hide, refresh, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get own() { return inPlay() ? alone() : !!set.dominoOwn; }, get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose, byHand };
};
