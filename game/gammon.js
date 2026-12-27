// A game of Backgammon: the checkers, the dice and the doubling cube, whose turn it is, the score of the match and the results.
// The rules are in gammon-rules.js and the shapes in gammonboard.js. `app` holds what main.js shares with every game.
const Gammon = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, look, confetti, calm, diceTint, shapeTo, erase, noGames, tally } = app;
  const data = store.gammon, set = store.settings, R = GammonRules; // data: { games, lineup, current }
  const rand = (a, b) => a + Math.random() * (b - a), round = v => v.map(x => Math.round(x * 1e4) / 1e4), PART = ['gamfirst', 'gamsecond'], SIZE = GAMMON.die;

  // ids: who has the first checkers and who has the second; near: which of them sits nearest; to: how many points win the match;
  // doubles: whether there's a doubling cube; score; round: which game of the match it is; crawford: 1 in the game that has no doubling, 2 afterwards;
  // turn; phase: 'open' (about to roll for who starts), 'roll', 'move', 'offer' (a double's been offered) or 'end' (this game's over);
  // roll: the numbers thrown; left: the ones still to use; live: which dice they are, as [player, die]; rest: where each die lay after it was last thrown;
  // men: all 30 checkers, as { s: whose, at: their own number for the point (25 is the bar and 0 is off), slot: its place there, jx, jz, o, seed }; trail: this turn's moves.
  let g = data.current, over = false, busy = false, active = false;
  let views = [], dice = [], cubeView = null, sel = -1, drag = null, note = '', said = '', run = 0, hover = -1;

  const nameOf = s => player(g.ids[s]).name, isCpu = s => !!levelOf(player(g.ids[s])), other = s => 1 - s, isNear = s => s === g.near;
  const list = s => { const a = new Array(26).fill(0); for (const m of g.men) if (m.s === s) a[m.at]++; return a; };
  const canMove = () => active && g && !over && !busy && g.phase === 'move' && !isCpu(g.turn), steps = () => R.steps(list(g.turn), list(other(g.turn)), g.left);
  const inPlay = () => !!(g && !over && (g.phase !== 'open' || g.round > 1)), asked = () => g.phase === 'offer' ? other(g.turn) : g.turn;
  const canDouble = () => g.doubles && g.phase === 'roll' && !g.offered && g.crawford !== 1 && g.cube.n < 64 && (g.cube.owner < 0 || g.cube.owner === g.turn) && g.score[g.turn] + g.cube.n < g.to;
  const top = (s, at) => g.men.reduce((best, m, i) => m.s === s && m.at === at && (best < 0 || m.slot > g.men[best].slot) ? i : best, -1);

  // ---- where things go ----
  const place = m => { const p = GammonBoard.spot(m.at, m.slot, isNear(m.s)); return m.at ? round([p[0] + m.jx, p[1], p[2] + m.jz]) : p; };
  const LYING = a => Q.axis(0, 1, 0, a), facing = m => m.at ? LYING(m.o) : Q.mul(Q.axis(1, 0, 0, Math.PI / 2), LYING(m.o)), above = m => !m.at || m.at === 25 || m.slot > 4;
  const made = s => LOOKS[PART[s]][look[PART[s]]], lining = () => LOOKS.gamfield[look.gamfield].sound, click = (s, power, x, on = lining()) => Sound.piece(made(s).sound, on, power, x);
  const onto = m => m.at === 25 || !m.at ? LOOKS.gamrail[look.gamrail].sound : m.slot > 4 ? made(m.s).sound : lining();
  const tints = () => { const c = diceTint('gammon'); return [c.hex, c.pip, c.clear]; };
  const turnUp = (v, spin) => Q.mul(LYING(spin), CUBE_TURNS.find(q => Q.rot(q, FACE[v])[1] > 0.9)), idle = (s, k) => ({ p: GammonBoard.dieHome(k, isNear(s)), q: turnUp(k ? 3 : 5, (k ? 0.12 : -0.2) + s) });
  const cubeAt = () => ({ n: g.cube.n === 1 ? 64 : g.cube.n, p: GammonBoard.cubeHome(g.cube.owner < 0 ? 0 : isNear(g.cube.owner) ? 1 : -1), q: LYING(0.06) });
  // There's one pair of dice, which goes to whoever's turn it is. A die that's still to be used lies where it was thrown, and the rest wait in their tray. To see who starts, you have one each.
  function waiting() { const out = []; if (!['move'].includes(g.phase)) return out; if (g.roll[0] === g.roll[1]) return g.live.slice(0, Math.ceil(g.left.length / 2)); const left = [...g.left]; g.live.forEach((d, i) => { const k = left.indexOf(g.roll[i]); if (k >= 0) { left.splice(k, 1); out.push(d); } }); return out; }
  const diePose = i => { const d = g.live?.[i]; return d && waiting().includes(d) && g.rest[d[0]]?.[d[1]] || idle(g.phase === 'open' ? i : g.turn, i); };

  function lay() { // puts everything straight where it belongs. Until there's a game to play, it's set out ready for one
    if (!g) { g = { near: 0, turn: 0, phase: 'open', men: fresh(), live: [], rest: [null, null] }; lay(); g = null; return; }
    views = g ? g.men.map(m => ({ p: place(m), q: facing(m), side: PART[m.s], seed: m.seed, glow: 0, over: above(m) })) : []; sel = -1;
    dice = g ? [0, 1].map(i => ({ ...diePose(i), size: SIZE, tints: tints(), glow: 0 })) : []; cubeView = g && g.doubles ? cubeAt() : null;
    Table3D.setPieces(views); Table3D.setGammon({ dice, lit: [], cube: cubeView });
  }
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function carry(v, p, q, ms, lift = 0.8) { // up, across and down again. A later job for the same thing takes over
    const a = v.p, b = v.q, job = v.job = {}, far = Math.hypot(p[0] - a[0], p[2] - a[2]), rise = Math.max(a[1], p[1]) + lift * Math.min(1, 0.35 + far * 0.12);
    return Table3D.animate(calm.matches ? 1 : ms, t => { if (v.job !== job) return; const e = smooth(t), k = t * t * (3 - 2 * t); v.p = [a[0] + (p[0] - a[0]) * e, t < 0.5 ? a[1] + (rise - a[1]) * Math.sin(t * Math.PI) : p[1] + (rise - p[1]) * Math.sin(t * Math.PI), a[2] + (p[2] - a[2]) * e]; v.q = t < 1 ? Q.slerp(b, q, k) : q; });
  }
  async function bring(i, ms, power = 0.4) { // a checker to wherever it now belongs
    const m = g.men[i], v = views[i], p = place(m), far = Math.hypot(p[0] - v.p[0], p[2] - v.p[2]); v.over = true; v.glow = 0; const job = carry(v, p, facing(m), ms ?? 300 + far * 34), mine = v.job; await job; if (v.job !== mine) return; v.over = above(m); Table3D.redraw(); click(m.s, power, p[0], onto(m));
  }
  function putDice(ms = 260) { return Promise.all(dice.map((v, i) => { const to = diePose(i); return Math.hypot(v.p[0] - to.p[0], v.p[2] - to.p[2]) > 0.02 ? carry(v, to.p, to.q, ms, 0.6) : null; })); } // used ones go back to the tray
  function dyeDice() { if (!active || !dice.length) return; for (const d of dice) d.tints = tints(); Table3D.setGammon({ dice }); Table3D.redraw(); }

  // ---- dice ----
  async function toss(s, ks, values, here, one) { // player `s` throws dice `ks` into the half of the board on their right. one: they've only got one of them
    const mine = k => dice[one ? s : k];
    const hx = (GAMMON.half - GAMMON.bar) / 2 / SIZE, mid = (GAMMON.half + GAMMON.bar) / 2, way = isNear(s) ? 1 : -1, around = LYING(way > 0 ? 0 : Math.PI);
    const t = Physics.throwDice(values, 0, { x: 0, z: 0, hx, hz: 1.86, r: 0.35, soft: 0.66 }), at = f => ({ p: [way * (mid + f.p[0] * SIZE), f.p[1] * SIZE, GAMMON.z + way * f.p[2] * SIZE], q: way > 0 ? f.q : Q.mul(around, f.q) });
    const frames = t ? t.frames : [values.map((v, i) => ({ p: [i * 1.6 - 0.8, 0.5, 0.2 - i * 0.5], q: turnUp(v, rand(0, 6)) }))], lead = calm.matches || !t ? 1 : 260; g.rest[s] ??= [null, null]; ks.forEach((k, i) => { const e = at(frames.at(-1)[i]); g.rest[s][k] = { p: round(e.p), q: round(e.q) }; }); save();
    if (lead > 1) await Promise.all(ks.map((k, i) => { const e = at(frames[0][i]); return carry(mine(k), e.p, e.q, lead, 0.5); })); if (here !== run) return;
    if (t && !calm.matches) { Sound.roll(t.hits.filter(h => h.kind !== 'wood').map(h => ({ ...h, power: h.power * 0.8, x: way * (mid + h.x * SIZE) })), 0, ks.length); await Table3D.animate(t.duration * 1000, u => { if (here !== run) return; const n = Math.min(frames.length - 1, u * (frames.length - 1)), a = Math.floor(n), b = Math.min(frames.length - 1, a + 1); ks.forEach((k, i) => { const p = at(frames[a][i]), q = at(frames[b][i]), f = n - a, d = mine(k); d.job = null; d.p = p.p.map((x, j) => x + (q.p[j] - x) * f); d.q = Q.slerp(p.q, q.q, f); }); }); }
    if (here !== run) return; ks.forEach(k => { mine(k).p = [...g.rest[s][k].p]; mine(k).q = g.rest[s][k].q; }); Table3D.redraw();
  }
  const starts = () => g.net ? !!g.host : !(isCpu(0) && isCpu(1)), host = () => g.ids.find(id => Online.isFriend(id) !== !!g.host); // starts: whether it's up to someone here to roll for who goes first, or to start the next game. With a friend, it's whoever asked for the game
  async function open(got) { // one die each, and the higher goes first with both numbers
    if (busy || g.phase !== 'open') return; const here = ++run; busy = true; note = said = ''; refresh();
    for (;;) {
      let v = got || [Rules.rollDie(), Rules.rollDie()]; while (g.net && v[0] === v[1]) v = [Rules.rollDie(), Rules.rollDie()]; const first = v[0] > v[1] ? 0 : 1; if (v[0] !== v[1]) { Online.did(g, g.net && host(), ['open', ...v]); Object.assign(g, { turn: first, phase: 'move', roll: v, left: [...v], live: [[0, 0], [1, 0]], trail: [] }); save(); }
      await Promise.all([toss(0, [0], [v[0]], here, true), wait(140).then(() => here === run && toss(1, [0], [v[1]], here, true))]); if (here !== run) return;
      if (v[0] !== v[1]) { said = `${nameOf(first)} rolled the higher number, so ${isCpu(first) ? 'goes' : 'you go'} first and ${isCpu(first) ? 'uses' : 'use'} both.`; break; } said = `You both rolled ${v[0]}. Roll again.`; refresh(); await wait(900); if (here !== run) return; await putDice(); if (here !== run) return;
    }
    busy = false; refresh(); computerTurn();
  }
  async function roll(got) {
    if (busy || over || g.phase !== 'roll') return; const here = ++run, s = g.turn, v = got || [Rules.rollDie(), Rules.rollDie()]; Online.did(g, g.ids[s], ['roll', ...v]); busy = true; note = said = ''; Object.assign(g, { phase: 'move', roll: v, left: R.diceOf(...v), live: [[s, 0], [s, 1]], trail: [], offered: 0 }); save(); refresh();
    await toss(s, [0, 1], v, here); if (here !== run) return; busy = false; refresh(); computerTurn();
  }

  // ---- moving ----
  function shift(i, to) { const m = g.men[i]; m.slot = g.men.filter(x => x !== m && x.s === m.s && x.at === to).length; m.at = to; }
  async function play(route, from, pace = 1) { // one checker, by one or more of the numbers
    const here = ++run, s = g.turn; busy = true; note = said = ''; sel = -1; if (!isCpu(s)) refresh(); let at = from;
    for (const step of route) {
      const i = top(s, at), hit = step.to ? top(other(s), 25 - step.to) : -1; if (hit >= 0) shift(hit, 25); shift(i, step.to); Object.assign(g.men[i], step.to ? { jx: rand(-0.022, 0.022), jz: rand(-0.008, 0.008), o: rand(0, 6.28) } : { o: rand(0, 6.28) });
      Online.did(g, g.ids[s], ['play', at, step.die]); g.left.splice(g.left.indexOf(step.die), 1); g.trail.push({ i, from: at, to: step.to, die: step.die, hit }); at = step.to; const won = list(s)[0] === 15; if (won) win(s, R.worth(list(s), list(other(s)))); save();
      views[i].job = null; await Promise.all([bring(i, pace === 1 ? undefined : (300 + 150) * pace), hit >= 0 ? wait(190).then(() => here === run && bring(hit, 520, 0.5)) : null]); if (here !== run) return; if (won) return finish();
      if (g.phase === 'move') await putDice(220); if (here !== run) return;
    }
    busy = false; refresh();
  }
  async function takeBack(theirs) {
    if (!theirs && !canMove() || !g.trail.length) return; const here = ++run, t = g.trail.pop(), s = g.turn; Online.did(g, g.ids[s], ['back']); busy = true; note = said = ''; sel = -1; shift(t.i, t.from); if (t.hit >= 0) shift(t.hit, 25 - t.to); g.left.push(t.die); g.left.sort((a, b) => g.roll.indexOf(a) - g.roll.indexOf(b)); save(); refresh();
    await Promise.all([bring(t.i, undefined, 0.3), t.hit >= 0 ? wait(160).then(() => here === run && bring(t.hit, 420, 0.3)) : null, putDice()]); if (here !== run) return; busy = false; refresh();
  }
  async function endTurn() {
    if (busy || over || g.phase !== 'move' || steps().length) return; const here = ++run; Online.did(g, g.ids[g.turn], ['done']); busy = true; sel = -1; note = ''; Object.assign(g, { turn: other(g.turn), phase: 'roll', left: [], trail: [], offered: 0 }); save(); refresh(); await putDice(); if (here !== run) return; busy = false; refresh(); computerTurn();
  }

  // ---- doubling ----
  async function double() { if (busy || !canDouble()) return; const here = ++run; Online.did(g, g.ids[g.turn], ['double']); busy = true; note = said = ''; g.phase = 'offer'; save(); refresh(); const to = GammonBoard.cubeHome(0); await carry(cubeView, [0, GAMMON.top + GAMMON.cube / 2, to[2]], LYING(0.3), 420); if (here !== run) return; click(g.turn, 0.35, 0, LOOKS.gamrail[look.gamrail].sound); busy = false; refresh(); computerTurn(); } // it's put on the bar, between you
  async function take() {
    if (busy || g.phase !== 'offer') return; const here = ++run, s = other(g.turn); Online.did(g, g.ids[s], ['take']); busy = true; note = ''; Object.assign(g, { phase: 'roll', offered: 1, cube: { n: g.cube.n * 2, owner: s } }); said = `${nameOf(s)} ${isCpu(s) ? 'takes' : 'took'} the double. This game’s now worth ${g.cube.n} points.`; save(); refresh();
    const to = cubeAt(), half = [0, GAMMON.top + 1.1, GAMMON.z]; await carry(cubeView, half, Q.mul(Q.axis(1, 0, 0, 1.4), LYING(0.2)), 240); if (here !== run) return; cubeView.n = to.n; cubeView.q = Q.mul(Q.axis(1, 0, 0, -0.9), LYING(0.1)); await carry(cubeView, to.p, to.q, 420); if (here !== run) return; click(s, 0.3, to.p[0]); busy = false; refresh(); computerTurn();
  }
  function drop() { if (busy || g.phase !== 'offer') return; run++; const s = g.turn; Online.did(g, g.ids[other(s)], ['drop']); win(s, 1, true); save(); finish(); }

  // ---- how it ends ----
  function win(s, worth, gave) { // this game, and maybe the match
    const n = worth * g.cube.n; g.out = { s, worth, n, gave: gave ? 1 : 0 }; g.score[s] += n; g.phase = 'end'; g.left = []; if (worth > 1) g.big[s]++; if (g.score[s] >= g.to) record(s);
  }
  function record(s, resigned) { data.games.push({ date: Date.now(), ids: [...g.ids], winner: s, to: g.to, score: [...g.score], games: g.round, big: [...g.big], worth: g.out?.worth || 1, ...(resigned ? { resigned: 1 } : {}), ...Hints.kept(g) }); data.current = null; over = true; }
  const KIND = { 1: 'the game', 2: 'a gammon', 3: 'a backgammon' }, plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
  const WHY = { 2: s => `${nameOf(other(s))} hadn’t taken any off`, 3: s => `${nameOf(other(s))} hadn’t taken any off, and still had one on the bar or in ${nameOf(s)}’s home` };
  function howItWent() { const { s, worth, n, gave } = g.out; if (gave) return `${nameOf(other(s))} gave up the game, so ${nameOf(s)} gets ${plural(n, 'point')}.`; return worth > 1 ? `${nameOf(s)} wins ${KIND[worth]}, as ${WHY[worth](s)}.${g.to > 1 ? ` That’s ${plural(worth, 'point')}${g.cube.n > 1 ? `, and ${g.cube.n} on the cube makes it ${n}` : ''}.` : ''}` : `${nameOf(s)} got all 15 off first${g.to > 1 ? ` and gets ${plural(n, 'point')}` : ''}.`; }
  async function finish(resigned) {
    const here = run; note = said = ''; sel = -1; refresh(); if (!over) { busy = false; Sound.place(); refresh(); computerTurn(); return; } busy = true; refresh(); await wait(600); if (here !== run) return; busy = false; const w = resigned ? other(resigned.s) : g.out.s;
    $('overTitle').textContent = g.to > 1 ? `${nameOf(w)} wins the match` : `${nameOf(w)} wins`; $('overNote').textContent = resigned ? `${nameOf(resigned.s)} resigned.` : howItWent(); $('overNote').textContent += Hints.note(data.games.at(-1), player);
    $('overList').replaceChildren(...[w, other(w)].map(s => el('li', {}, counter(s ? -1 : 1), el('span', { className: 'name', textContent: nameOf(s) }), el('span', { className: 'flag plainFlag', textContent: g.to > 1 ? plural(g.score[s], 'point') : `${list(s)[0]} off` }))));
    Sound.win(); if (!isCpu(w) || isCpu(other(w))) confetti(220); $('overDialog').showModal(); refresh();
  }
  async function next() { // the next game of the match
    if (busy || !g || over || g.phase !== 'end') return; Online.did(g, g.net && host(), ['next']); const ahead = Math.max(...g.score) === g.to - 1; g.crawford = !g.crawford && ahead ? 1 : g.crawford ? 2 : 0; g.round++; await setUp();
  }

  // ---- the computer's turn ----
  async function friendsTurn() { // the same, for a friend at another computer
    const mine = run, game = g, here = () => active && mine === run && g === game && !over && (['open', 'end'].includes(g.phase) ? !g.host : isCpu(asked())), die = n => Number.isInteger(n) && n > 0 && n < 7; if (!here()) return;
    return Online.turn(g, async () => { while (here() && (busy || document.querySelector('dialog[open]'))) await wait(60); return here(); }, {
      open: (a, b) => g.phase === 'open' && die(a) && die(b) && a !== b && open([a, b]), roll: (a, b) => g.phase === 'roll' && die(a) && die(b) && roll([a, b]), next: () => g.phase === 'end' && next(),
      play: (from, d) => g.phase === 'move' && steps().some(x => x.from === from && x.die === d) && play([{ die: d, to: Math.max(0, from - d) }], from).then(computerTurn), back: () => g.phase === 'move' && !!g.trail.length && takeBack(true).then(computerTurn), done: () => g.phase === 'move' && !steps().length && endTurn(),
      double: () => canDouble() && double(), take: () => g.phase === 'offer' && take(), drop: () => g.phase === 'offer' && drop(), resign: () => resign(asked()),
    });
  }
  async function computerTurn() {
    if (g?.net) return friendsTurn(); const mine = run, game = g, here = () => active && mine === run && g === game && !over && g.phase !== 'end' && (g.phase === 'open' ? isCpu(0) && isCpu(1) : isCpu(asked())); if (!g || !here()) return;
    const pause = async ms => { await wait(ms); while (here() && (busy || document.querySelector('dialog[open]'))) await wait(70); return here(); };
    if (g.phase === 'open') { if (await pause(700)) open(); return; }
    const s = asked(), level = levelOf(player(g.ids[s])), t = g.turn, a = list(t), b = list(other(t)), away = [g.to - g.score[t], g.to - g.score[other(t)], g.cube.n];
    if (g.phase === 'offer') { const job = R.ponder('cube', a, b, level, ...away); if (!await pause(1300)) return; const got = await job; if (await pause(0)) got.take ? take() : drop(); return; }
    if (g.phase === 'roll') { if (canDouble()) { const job = R.ponder('cube', a, b, level, ...away); if (!await pause(650)) return; const got = await job; if (!await pause(0)) return; if (got.double) return double(); } else if (!await pause(650)) return; return roll(); }
    if (g.trail.length) { if (steps().length) { const left = steps()[0]; if (!await pause(300)) return; await play([left], left.from); return computerTurn(); } if (await pause(500)) endTurn(); return; } // it was closed halfway through
    const job = R.ponder('move', a, b, level, ...(g.roll)); if (!await pause(steps().length ? 800 : 2300)) return; const got = await job; if (!await pause(0)) return; let now = run;
    for (const x of got.steps) { const to = Math.max(0, x.from - x.die); await play([{ die: x.die, to }], x.from); if (!active || g !== game || over || g.phase !== 'move' || run !== now + 1) return; now = run; await wait(170); if (run !== now) return; }
    while (document.querySelector('dialog[open]')) await wait(70); if (run === now && active) endTurn();
  }

  // ---- what a checker can do, and why it can't ----
  function routes(from) { // everywhere one checker can get to, using one number or more: Map of point => the moves
    const out = new Map(), walk = (a, b, left, at, path, hits) => { for (const x of R.steps(a, b, left)) if (x.from === at) { const n = R.go(a, b, at, x.die), way = [...path, x], h = hits + (x.hit ? 1 : 0), was = out.get(x.to); if (!was || way.length < was.way.length || way.length === was.way.length && h < was.hits) out.set(x.to, { way, hits: h }); const rest = [...left]; rest.splice(rest.indexOf(x.die), 1); if (x.to && rest.length) walk(n.a, n.b, rest, x.to, way, h); } };
    walk(list(g.turn), list(other(g.turn)), g.left, from, [], 0); return out;
  }
  const spoken = () => { const u = [...new Set(g.left)]; return u.length === 2 ? `a ${u[0]} and a ${u[1]}` : g.left.length > 1 ? `${['', '', 'two', 'three', 'four'][g.left.length]} ${u[0]}s` : u[0] === 8 ? 'an 8' : `a ${u[0]}`; };
  const HOME = 'All 15 of your checkers have to be in your home, the last six points, before any can come off.', BOTH = 'You have to use as many of your numbers as you can, and that would leave one you couldn’t use.', HIGH = 'You can only use one of your numbers, so it has to be the higher one.';
  const rule = die => { const a = list(g.turn), b = list(other(g.turn)); return R.most(a, b, g.left) === 1 && g.left.length === 2 && die < Math.max(...g.left) ? HIGH : BOTH; };
  function whyStuck(from) { // nothing on this point can move
    const a = list(g.turn), b = list(other(g.turn)), why = [...new Set(g.left)].map(d => [d, R.bar(a, b, from, d)]);
    if (a[25] && from !== 25) return 'You have a checker on the bar. It has to come back in before anything else can move.';
    if (why.every(x => x[1] === 'blocked')) return from === 25 ? 'You can’t come in there: those points are blocked.' : `Everywhere that one could land is blocked. ${nameOf(other(g.turn))} has two or more there.`;
    const ok = why.find(x => !x[1]); if (ok) return rule(ok[0]); if (why.some(x => x[1] === 'further')) return 'That one can’t come off yet. You can only use a number that’s too big on the checker that’s furthest back.'; return why.some(x => x[1] === 'home') ? HOME : 'That one can’t move.';
  }
  function whyNot(from, to) {
    const a = list(g.turn), b = list(other(g.turn)), d = from - to, left = g.left;
    if (to === 25) return 'Checkers only go on the bar when they’re hit.'; if (to && d < 0) return 'Your checkers go the other way, round towards your home.';
    if (!to) { if (!R.home(a)) return HOME; const big = left.filter(n => n >= from); return !big.length ? `You’d need a ${from} or more to take that one off.` : big.includes(from) ? rule(from) : 'You can only use a number that’s too big on the checker that’s furthest back.'; }
    if (b[25 - to] > 1) return `That point’s blocked. ${nameOf(other(g.turn))} has ${b[25 - to]} checkers there, and you can only land where there’s one or none.`;
    if (left.includes(d)) return rule(d); const sums = new Set([0]); for (const n of left) for (const x of [...sums]) sums.add(x + n);
    if (sums.has(d)) return left.length > 1 && R.bar(a, b, from, left[0]) === 'blocked' && R.bar(a, b, from, left.at(-1)) === 'blocked' ? 'You can’t get there. Each number is a move of its own, and the points in between are blocked.' : a[25] > 1 ? 'Your other checker on the bar has to come in first.' : BOTH;
    return `That’s ${plural(d, 'point')} away, and you have ${spoken()} to use.`;
  }
  function whyNone() { const a = list(g.turn), s = g.turn, you = !isCpu(s), who = you ? 'You' : nameOf(s); return a[25] ? `${who} can’t get off the bar, because ${new Set(g.left).size > 1 ? 'both points are' : 'that point is'} blocked.` : `${who} can’t use ${g.trail.length ? 'the rest of that roll' : 'that roll'}. There’s nowhere to land.`; }

  // ---- clicking and dragging ----
  function pick(from) { sel = from; note = ''; const v = views[top(g.turn, from)], m = g.men[top(g.turn, from)], p = place(m); v.over = true; v.glow = 0.5; carry(v, [p[0], p[1] + 0.34, p[2]], LYING(m.o), 140, 0); refresh(); }
  function putDown() { if (sel < 0) return; const i = top(g.turn, sel); sel = -1; bring(i, 180, 0.2); }
  function choose(i) { // a point, counted from whoever's turn it is
    if (!canMove()) return; const mine = list(g.turn)[i] > 0; said = '';
    if (sel < 0) { if (!mine || !i) note = i && list(other(g.turn))[25 - i] ? `Those are ${nameOf(other(g.turn))}’s.` : 'Pick one of your own checkers first.'; else if (!steps().length) note = whyNone() + ' Press Done.'; else if (routes(i).size) return pick(i); else note = whyStuck(i); return refresh(); }
    if (i === sel) { putDown(); note = ''; return refresh(); } const way = routes(sel).get(i); if (way) return play(way.way, sel);
    if (mine && i && routes(i).size) { putDown(); return pick(i); } note = whyNot(sel, i); refresh();
  }
  let dropped = false; // swallows the click that comes after a drag
  function grab(e, i) { if (!e.button && !drag && canMove() && i && list(g.turn)[i]) drag = { i, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false }; }
  function pull(e) {
    if (!drag || e.pointerId !== drag.id) return; drag.x = e.clientX; drag.y = e.clientY; if (drag.live || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 6) return; // a shaky click isn't a drag
    if (!canMove()) { drag = null; return; } if (sel !== drag.i) { if (sel >= 0) putDown(); if (!routes(drag.i).size) { note = steps().length ? whyStuck(drag.i) : whyNone() + ' Press Done.'; drag = null; return refresh(); } pick(drag.i); }
    const v = views[top(g.turn, sel)], at = Table3D.fromScreen(drag.sx, drag.sy, v.p[1]); Object.assign(drag, { live: true, v, off: [v.p[0] - at[0], v.p[2] - at[1]] }); v.job = null; v.glow = 0; document.body.classList.add('dragging'); refresh(); requestAnimationFrame(t => follow(t, t - 16, drag));
  }
  const aimed = d => { const [x, z] = Table3D.fromScreen(d.x, d.y, 0.75); return Table3D.onCloth([x + d.off[0], z + d.off[1]]); };
  function follow(now, before, d) { // each frame, the checker catches up with the pointer
    if (drag !== d) return; const dt = Math.min(0.05, (now - before) / 1000), near = 1 - Math.exp(-dt * 30), [x, z] = aimed(d), v = d.v; v.p = [v.p[0] + (x - v.p[0]) * near, v.p[1] + (0.95 - v.p[1]) * (1 - Math.exp(-dt * 18)), v.p[2] + (z - v.p[2]) * near]; Table3D.redraw(); requestAnimationFrame(t => follow(t, now, d));
  }
  const mineOf = k => isNear(g.turn) ? k : 25 - k; // from a place on the board to whoever's turn it is, or back
  function under(x, z) { // the point there, for whoever's turn it is, or -1
    const dz = z - GAMMON.z, s = GAMMON; if (Math.abs(dz) > s.deep + 0.5) return -1; if (Math.abs(x) < s.bar) return 25; if (x > s.half + s.rail / 2) return 0; if (Math.abs(x) > s.half + s.rail) return -1; let best = -1, near = s.wide * 0.62;
    for (let k = 1; k < 25; k++) { const c = GammonBoard.column(k, true); if (c.way === (dz >= 0 ? 1 : -1) && Math.abs(c.x - x) < near) { near = Math.abs(c.x - x); best = k; } } return best < 0 ? -1 : mineOf(best);
  }
  function letGo(e, cancelled) {
    if (!drag || e && e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.live) return; document.body.classList.remove('dragging'); dropped = true; setTimeout(() => { dropped = false; }, 0); if (e && !cancelled) { d.x = e.clientX; d.y = e.clientY; }
    const to = cancelled || !canMove() ? -1 : under(...aimed(d)), from = sel, way = to >= 0 && to !== from && routes(from).get(to); if (way) return play(way.way, from, 0.5); note = to >= 0 && to !== from ? whyNot(from, to) : ''; putDown(); refresh();
  }
  addEventListener('pointermove', pull); addEventListener('pointerup', e => letGo(e)); addEventListener('pointercancel', e => letGo(e, true)); addEventListener('blur', () => letGo(null, true));

  // Invisible buttons: the 24 points, the bar, and the tray for checkers that have come off.
  const buttons = Array.from({ length: 26 }, (_, k) => {
    const mine = () => k === 0 ? 0 : k === 25 ? 25 : mineOf(k), b = el('button', { type: 'button', hidden: true, onclick: () => { if (!dropped) choose(mine()); } });
    b.addEventListener('pointerdown', e => grab(e, mine())); b.addEventListener('pointerenter', () => { hover = k; showHints(); }); b.addEventListener('pointerleave', () => { if (hover === k) hover = -1; showHints(); }); $('squares').append(b); return b;
  });
  const overDice = app.throwable(2, () => dice, $('gamRoll'));
  function placeButtons() {
    overDice();
    const on = canMove(), G = GAMMON, a = on && list(g.turn), b = on && list(other(g.turn)), box = (x0, x1, z0, z1, y = 0.15) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => Table3D.toScreen([x, y, z]));
    buttons.forEach((n, k) => {
      n.hidden = !on; if (n.hidden) return; const i = k === 0 ? 0 : k === 25 ? 25 : mineOf(k), w = isNear(g.turn) ? 1 : -1; let what;
      if (k === 0) { shapeTo(n, box(G.half + G.rail / 2, G.hx, ...(w > 0 ? [G.z, G.z + G.deep] : [G.z - G.deep, G.z])), 100); what = `Your tray, ${a[0]} off`; }
      else if (k === 25) { shapeTo(n, box(-G.bar, G.bar, G.z - G.deep, G.z + G.deep, 0.4), 100); what = `The bar, ${a[25] ? plural(a[25], 'checker') + ' of yours' : 'none of yours'}`; }
      else { const { x, way } = GammonBoard.column(k, true), e = G.z + way * G.deep, c = G.z + way * 0.12; shapeTo(n, box(x - G.wide / 2, x + G.wide / 2, Math.min(e, c), Math.max(e, c)), 100); what = `Point ${i}, ${a[i] ? plural(a[i], 'checker') + ' of yours' : b[25 - i] ? `${b[25 - i]} of ${nameOf(other(g.turn))}’s` : 'empty'}`; }
      n.setAttribute('aria-label', what); n.setAttribute('aria-pressed', sel === i);
    });
  }
  const before = () => { const at = g.men.map(m => m.at); for (const t of [...g.trail].reverse()) { at[t.i] = t.from; if (t.hit >= 0) at[t.hit] = 25 - t.to; } return at; }; // where everything stood when they rolled
  const clue = Hints.of(app, { key: 'gammonClue', game: () => over ? null : g, who: () => g.ids[g.phase === 'move' ? g.turn : asked()], can: () => canMove() && !!steps().length, at: () => [g.round, g.turn, g.roll, before()].join('|'), clear: () => { note = said = ''; }, refresh,
    find: async () => { const at = before(), count = s => { const l = new Array(26).fill(0); g.men.forEach((m, i) => { if (m.s === s) l[at[i]]++; }); return l; }, got = await R.ponder('move', count(g.turn), count(other(g.turn)), 9, ...g.roll); return got?.steps?.length ? { steps: got.steps } : null; } });
  // The hint is for the whole roll, and shows one move of it at a time.
  function clued() { const c = clue.now(); if (!c) return null; const todo = [...c.steps]; for (const t of g.trail) { const i = todo.findIndex(x => x.from === t.from && x.die === t.die); if (i < 0) return null; /* they've gone another way. Taking it back brings the hint back too */ todo.splice(i, 1); } const x = todo.find(x => steps().some(y => y.from === x.from && y.die === x.die)); if (!x) return null; const to = Math.max(0, x.from - x.die); return { from: x.from, to, word: `Try the checker that’s lit up. ${to ? `Move it ${x.die}, to the marked point.` : 'It can come off the board.'}` }; }
  const tip = () => clued()?.word || (clue.now() ? '' : clue.word());
  function showHints() {
    if (!active || !g) return; const on = canMove() && !drag?.live, ready = on && sel < 0, can = ready && set.gamHint ? new Set(steps().map(x => x.from)) : new Set(), at = hover < 0 ? -1 : hover === 0 ? 0 : hover === 25 ? 25 : mineOf(hover);
    if (!busy) g.men.forEach((m, i) => { const t = canMove() && m.s === g.turn && m.at > 0 && top(m.s, m.at) === i; views[i].glow = t && sel === m.at ? 0.5 : ready && t && (at === m.at && (!set.gamHint || can.has(m.at)) ? 1 : can.has(m.at)) ? at === m.at ? 1.6 : 0.8 : 0; });
    const lit = set.gamHint && canMove() && sel >= 0 ? [...routes(sel).keys()].map(i => i ? mineOf(i) : isNear(g.turn) ? 0 : 25) : []; const c = canMove() && clued(); if (c && c.from && (sel < 0 || sel === c.from)) { if (sel < 0 && !busy) views[top(g.turn, c.from)].glow = 1.2; lit.splice(0, lit.length, c.to ? mineOf(c.to) : isNear(g.turn) ? 0 : 25); } Table3D.setGammon({ lit, cube: cubeView });
  }

  // ---- the slip of paper, messages and buttons ----
  function disc(c) { const t = document.createElement('template'); t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.8" fill="${c}" stroke="#0008" stroke-width=".7"/><circle cx="10" cy="10" r="5.6" fill="none" stroke="#0004" stroke-width="1"/><circle cx="10" cy="10.5" r="5.6" fill="none" stroke="#fff5" stroke-width=".6"/><path d="M3 7.6a7.4 7.4 0 0 1 14 0" fill="none" stroke="#fff7" stroke-width=".9" stroke-linecap="round"/></svg>`; return t.content.firstChild; }
  const counter = side => disc(made(side === 1 ? 0 : 1).hex);
  function refresh() {
    if (!active) return;
    if (!g) $('sheet').replaceChildren();
    else { const num = (v, k) => el('td', {}, Hand.number(v, k)), match = g.to > 1; $('sheet').replaceChildren(el('table', { className: 'slip dominoSlip' },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, match ? `First to ${g.to} points` : 'Backgammon', el('small', { textContent: match ? `Game ${g.round}${g.crawford === 1 && g.doubles ? ', no doubling' : ''}${g.cube.n > 1 ? `, worth ${g.cube.n}` : ''}` : 'One game' })), el('th', { textContent: 'To go', scope: 'col', title: 'How many points all their checkers still have to move, added up' }), ...(match ? [el('th', { textContent: 'Score', scope: 'col' })] : []))),
      el('tbody', {}, ...[0, 1].map(s => { const n = R.pips(list(s)); return el('tr', { className: !over && g.phase !== 'open' && g.phase !== 'end' && s === asked() ? 'now' : '' }, el('th', { scope: 'row' }, el('span', {}, counter(s ? -1 : 1), el('span', { className: 'name', textContent: nameOf(s) }))), num(n, `gp${s}${n}`), ...(match ? [num(g.score[s], `gs${s}${g.score[s]}`)] : [])); })))); }
    app.usePaper(); const done = !!g && over && !busy, me = !!g && !over && !busy && !isCpu(asked()), mine = canMove(), stuck = mine && !steps().length;
    $('gamAgain').hidden = !!g && !done; $('gamAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('gammon', done); $('gamRoll').hidden = !g || over || busy || !(g.phase === 'open' ? starts() : g.phase === 'roll' && me);
    $('gamDouble').hidden = !me || !canDouble(); if (g) $('gamDouble').textContent = `Double to ${g.cube.n * 2}`; $('gamTake').hidden = $('gamDrop').hidden = !me || g.phase !== 'offer'; $('gamDone').hidden = !stuck; $('gamBack').hidden = !mine || !g.trail.length;
    $('gamNext').hidden = !g || over || busy || g.phase !== 'end' || !starts(); $('gamResign').hidden = !g || !!g.net && (g.phase === 'open' || g.phase === 'end') || over || g.phase === 'open' && g.round === 1 || isCpu(0) && isCpu(1); $('gamResign').disabled = busy || !!g && g.phase !== 'end' && isCpu(asked());
    clue.show(); $('status').textContent = message(stuck); showHints(); if (!app.fits()) placeButtons();
  }
  function message(stuck) {
    if (!g) return 'Choose who’s playing to start a game.'; const s = asked(), add = x => [said, x].filter(Boolean).join(' '); if (over) return busy ? '' : 'Game over.'; if (g.phase === 'end') return howItWent() + (g.net && !g.host ? ` ${player(host()).name} starts the next game.` : ''); if (busy) return said;
    if (g.phase === 'open') return starts() ? 'Roll one die each. The higher number goes first.' : `${player(host()).name} rolls one die for each of you. The higher number goes first.`; if (g.phase === 'offer') return isCpu(s) ? `${nameOf(g.turn)} doubled. ${nameOf(s)} is thinking…` : `${nameOf(g.turn)} wants to double. ${nameOf(s)}, take it and play on for ${g.cube.n * 2} points, or give up this game and lose ${g.cube.n}.`;
    if (isCpu(s)) return g.phase === 'move' && !steps().length && !g.trail.length ? `${nameOf(s)} rolled ${g.roll.join(' and ')}. ${whyNone()}` : add(`${nameOf(s)} is thinking…`); if (note) return note; if (tip()) return tip();
    if (g.phase === 'roll') return add(`${nameOf(s)}, roll the dice${canDouble() ? ', or double first' : ''}.`); if (stuck) return g.left.length ? `${g.trail.length ? '' : `You rolled ${g.roll.join(' and ')}. `}${whyNone()} Press Done.` : 'That’s all your numbers used. Press Done, or take it back.';
    if (sel >= 0) return drag?.live ? 'Let go over the point you want.' : 'Now click where it should go, or click it again to put it back.'; if (list(s)[25]) return add(`${nameOf(s)}, you have ${spoken()} to use. Bring your checker in from the bar first.`);
    if (g.trail.length) return `You still have ${spoken()} to use.`; return add(g.left.length === 4 ? `${nameOf(s)}, you rolled a double, so you have ${spoken()} to use.` : `${nameOf(s)}, you have ${spoken()} to use.`);
  }

  $('gamRoll').onclick = () => { if (g && !over && !busy) g.phase === 'open' ? starts() && open() : !isCpu(g.turn) && roll(); }; $('gamDone').onclick = () => { if (canMove()) endTurn(); }; $('gamBack').onclick = () => takeBack(); $('gamNext').onclick = () => next();
  $('gamDouble').onclick = () => { if (g && !over && !isCpu(g.turn)) double(); }; $('gamTake').onclick = () => { if (g && !over && g.phase === 'offer' && !isCpu(asked())) take(); }; $('gamDrop').onclick = () => { if (g && !over && g.phase === 'offer' && !isCpu(asked())) drop(); };
  function resign(s) { Online.did(g, g.ids[s], ['resign']); run++; sel = -1; g.out = null; record(other(s), true); save(); finish({ s }); }
  $('gamResign').onclick = async () => {
    if (!g || over || busy) return; const s = isCpu(0) ? 1 : isCpu(1) ? 0 : g.phase === 'end' ? other(g.out.s) : asked(), what = g.to > 1 ? 'match' : 'game'; if (!await ask(`Resign this ${what}?`, `${nameOf(other(s))} wins.`, 'Resign') || !g || over || busy) return;
    resign(s);
  };
  const again = () => { if (!g) app.openPlayers(); else if (over && !busy) start(g.ids); }; $('gamAgain').onclick = again;
  addEventListener('keydown', e => {
    if (!active || document.querySelector('dialog[open]')) return; if (e.key === 'Escape' && sel >= 0) { if (drag?.live) return letGo(null, true); putDown(); note = ''; refresh(); }
    if (e.key === ' ' && !e.repeat && !e.target.closest?.('button, input')) { e.preventDefault(); for (const b of ['gamRoll', 'gamDone', 'gamNext']) if (!$(b).hidden) return $(b).click(); }
  });

  // ---- starting ----
  const FIRST = R.start(), fresh = () => [0, 1].flatMap(s => FIRST.flatMap((n, at) => Array.from({ length: n }, (_, slot) => ({ s, at, slot, jx: rand(-0.022, 0.022), jz: rand(-0.008, 0.008), o: rand(0, 6.28), seed: Math.floor(rand(1, 18)) })))).map(m => ({ ...m, jx: Math.round(m.jx * 1e4) / 1e4, jz: Math.round(m.jz * 1e4) / 1e4, o: Math.round(m.o * 100) / 100 }));
  async function setUp(empty) { // the checkers go back to where a game begins
    const here = ++run, was = views.map(v => ({ p: v.p, q: v.q })); busy = true; note = said = ''; sel = -1; Object.assign(g, { phase: 'open', turn: 0, roll: [], left: [], live: [], trail: [], rest: [null, null], cube: { n: 1, owner: -1 }, offered: 0, out: null, men: fresh() }); save(); lay(); refresh(); app.layout();
    if (!calm.matches) {
      views.forEach((v, i) => { const m = g.men[i], from = !empty && was[i] || { p: GammonBoard.spot(0, i % 15, isNear(m.s)), q: facing({ ...m, at: 0 }) }; v.p = [...from.p]; v.q = from.q; v.over = true; }); Table3D.redraw();
      await Promise.all(views.map((v, i) => { const k = 14 - i % 15, far = Math.hypot(place(g.men[i])[0] - v.p[0], place(g.men[i])[2] - v.p[2]) > 0.06; return wait(k * 55 + (i > 14 ? 25 : 0)).then(() => here === run && (far ? bring(i, 420, rand(0.18, 0.32)) : carry(v, place(g.men[i]), facing(g.men[i]), 120, 0))); })); if (here !== run) return;
    }
    views.forEach((v, i) => { v.over = above(g.men[i]); }); busy = false; const first = g.round === 1 ? app.starter('gammon', g.ids) : -1; if (first >= 0) { Object.assign(g, { phase: 'roll', turn: first, offered: 1 }); said = `${nameOf(first)} goes first.`; save(); } refresh(); computerTurn(); // if you've picked who starts, there's no need to roll for it. Nobody doubles before anything's happened
  }
  async function start(ids) {
    if (Online.far(ids) && !await Online.agree('gammon', ids)) return; 
    ids = [...ids].slice(0, 2); const to = +set.gamTo || 1, laid = !g && views.length; over = false; g = data.current = { ids, near: levelOf(player(ids[0])) && !levelOf(player(ids[1])) ? 1 : 0, to, doubles: to > 1 && !!set.gamCube, score: [0, 0], big: [0, 0], round: 1, crawford: 0, sheet: 1 + Math.floor(Math.random() * 1e6), men: [], cube: { n: 1, owner: -1 }, rest: [null, null] }; Online.begun('gammon', g, { to: v => Number.isInteger(v) && v > 0 && v < 30, doubles: v => typeof v === 'boolean' }); data.lineup = [...ids]; return setUp(!laid);
  }
  function show() { active = true; run++; busy = false; drag = null; note = said = ''; hover = -1; lay(); refresh(); computerTurn(); }
  function hide() { active = false; run++; drag = null; sel = hover = -1; overDice(false); for (const b of buttons) b.hidden = true; Table3D.setGammon({ dice: [], lit: [], cube: null }); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    erase(data, id, kept);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } else views = []; }
  }

  // ---- what to choose before a game, as well as who has which checkers ----
  function extras() {
    const to = el('select', { name: 'gam-to', onchange: () => { set.gamTo = +to.value; save(); show_(); } }, ...[[1, 'One game'], [3, 'First to 3 points'], [5, 'First to 5 points'], [7, 'First to 7 points']].map(([v, t]) => el('option', { value: v, textContent: t }))); to.value = set.gamTo || 1;
    const cube = el('input', { type: 'checkbox', name: 'gam-cube', checked: !!set.gamCube, onchange: () => { set.gamCube = cube.checked; save(); } }), hint = el('input', { type: 'checkbox', name: 'gam-hint', checked: !!set.gamHint, onchange: () => { set.gamHint = hint.checked; save(); refresh(); } });
    const row = el('label', { className: 'setting' }, cube, el('span', {}, el('b', { textContent: 'Doubling cube' }), 'For when you know the game. Before rolling, you can offer to play for twice as many points. The other player has to agree or give up the game.')), show_ = () => { cube.disabled = +to.value < 2; row.classList.toggle('locked', cube.disabled); };
    show_(); return [el('label', { className: 'setting choice' }, el('span', {}, el('b', { textContent: 'Length' }), 'In a longer match, each game is worth 1, 2 or 3 points.'), to), row, el('label', { className: 'setting' }, hint, el('span', {}, el('b', { textContent: 'Show where you can move' }), 'Lights up the checkers that can move, and where they can go. Handy while you’re learning.'))];
  }

  // ---- results ----
  const played = id => data.games.filter(x => x.ids.includes(id)), wonBy = (x, id) => x.ids[x.winner] === id;
  function summary(id) { const l = played(id); return tally(l.filter(x => wonBy(x, id)).length, l.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames('No finished games yet. Results appear here at the end of each game or match.');
    const people = everyone().map(p => { const l = played(p.id), won = l.filter(x => wonBy(x, p.id)).length; return { p, n: l.length, won, big: l.reduce((a, x) => a + x.big[x.ids.indexOf(p.id)], 0) }; }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = (x, i) => el('td', { className: 'l name' }, el('span', { className: x.winner === i ? 'won' : '', textContent: player(x.ids[i]).name })), how = x => x.resigned ? `${player(x.ids[x.winner]).name} won (resigned)` : x.to > 1 ? `${player(x.ids[x.winner]).name} won ${Math.max(...x.score)}–${Math.min(...x.score)}` : `${player(x.ids[x.winner]).name} won${x.worth > 1 ? `, ${KIND[x.worth]}` : ''}`;
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Won'], ['Lost'], ['Won %'], ['Gammons']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'bw' + x.p.id), 'pts'), ...[x.n - x.won, Math.round(x.won / x.n * 100), x.big].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }),
      table([['Players', 1], ['', 1], ['Length', 1], ['Result', 1], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, who(x, 0), who(x, 1), cell(x.to > 1 ? `To ${x.to}` : 'One game', 'l'), cell(how(x) + Hints.tag(x, player), 'l'), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${nameOf(0)} and ${nameOf(1)}${g.to > 1 ? `, ${g.score.join('–')}` : ''}` : '2 players, people or computers';

  // What comes down when somebody wins: see bits.js.
  const bits = () => { const c = diceTint('gammon'), men = ['gamfirst', 'gamsecond'].map(p => [Bits.disc({ r: 0.55, d: 0.22, front: LOOKS[p][look[p]].hex, rings: [0.70] })]); return [...men, ...men, ...men, Bits.die(c.hex, c.pip, 0.66)]; };

  return { bits, name: 'Backgammon', starts: 'Roll a die each for it', startsNote: 'Whoever rolls higher goes first, and uses both numbers.', proper: true, noun: 'checkers', parts: PART, places: ['First', 'Second'], get sides() { return [0, 1].map(s => made(s).name); }, rim: 'gamrail', rules: 'gammonRules', get corner() { return [GAMMON.hx, GAMMON.top, GAMMON.z - GAMMON.deep]; }, extras,
    data, start, again, show, hide, refresh, dyeDice, placeButtons, forget, summary, results, inPlay, state, counter, disc,
    get game() { return g; }, get over() { return over; }, get busy() { return busy; }, get views() { return views; }, choose, steps: () => steps() };
};
