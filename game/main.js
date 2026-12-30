// The Game Shed itself, with its players, settings and saved scores, and the game of Five Dice.
// Draughts is in draughts.js, Reversi in reversi.js, Chess in chess.js, 4 In Line in four.js, Peg Solitaire in peg.js, Dominoes in dominoes.js, Dots and Boxes in dots.js, Backgammon in gammon.js, Snakes and Ladders in snakes.js, Battle at Sea in sea.js, Mahjong in mahjong.js and Letter Grid in letters.js. Darts in darts.js and Klondike in klondike.js are played on the dartboard and the card table in the shed. Tower of Hanoi, from the windowsill, is in hanoi.js.
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let unpaused = null; // while the game is paused, a promise that it will carry on
  const wait = ms => new Promise(r => setTimeout(r, ms)).then(() => unpaused);

  const COLOURS = {
    red: { name: 'Red', hex: '#c8101e', pip: '#ffffff', clear: 0.6 },
    blue: { name: 'Blue', hex: '#1449d2', pip: '#ffffff', clear: 0.6 },
    orange: { name: 'Orange', hex: '#f47b00', pip: '#ffffff', clear: 0.5 },
    teal: { name: 'Teal', hex: '#00a59b', pip: '#ffffff', clear: 0.5 },
    purple: { name: 'Purple', hex: '#7c25d0', pip: '#ffffff', clear: 0.6 },
    pink: { name: 'Pink', hex: '#ee3d8f', pip: '#ffffff', clear: 0.5 },
    ivory: { name: 'Ivory', hex: '#f1e8d2', pip: '#17171b', clear: 0.12 },
    black: { name: 'Black', hex: '#191a20', pip: '#ffffff', clear: 0.3 },
  };
  const MAX_PLAYERS = 6, VERSION = 'v1.5';

  // ---- saved data ----
  const KEY = 'fivedive.v1';
  const store = { players: [], games: [], lineup: [], current: null, dice: {}, playing: 'fivedive', table: '', at: '', names: {}, online: { uid: '', me: '', friends: [], games: {} }, settings: { diceOf: {}, view: 'medium', zoom: 'middle', ownViews: true, views: {}, volume: 0.8, gameVolume: 0.5, cradleVolume: 0.4, confirmExit: true, wear: true, goFirst: {}, quality: 'high', sharpMoves: false, arachnophobia: false, pointer: 'unionjack', evening: 'auto', weather: '', back: true, backVolumes: {}, fullscreen: true, keepWindow: false, updates: true, look: {} } };
  for (const g of Games.all) { if (g.make) store[g.name] = { games: [], lineup: [], current: null }; for (const [k, v] of Object.entries(g.defaults)) { if (k in store.settings) throw new Error(`Two games have a setting called ${k}`); store.settings[k] = v; } }
  const AT_FIRST = structuredClone(store); // how everything is before anything's been changed or played
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) Object.assign(store, saved, { settings: { ...store.settings, ...saved.settings } });
    // Up to v0.2 Beta some games did things for you unless you turned that off. Now they're all played as you would for real until you ask for help, so those are changed over once.
    if (saved && !saved.real) for (const [k, to] of Object.entries({ klonTurn: false, draughtsOwn: true, dominoOwn: true })) store.settings[k] = to;
    if (saved && !(saved.real > 1) && store.settings.evening === 'on') store.settings.evening = 'auto'; // it used to be evening all day unless you'd changed it
    // In v0.2 Beta and before, the card table in the shed had a cloth of its own, and every other game was on an endless top. Now they share one. If you'd picked something for the others it's that, and if not it's the cloth
    const was = store.settings.look; if (was?.klonfelt) { if (!was.table || was.table === 'oak' || was.table === 'grass') was.table = was.klonfelt; was.tablewood = was.klonwood; delete was.klonfelt; delete was.klonwood; }
    // After v1.1 some games look different to start with, so that they're less alike. Anything you'd changed yourself stays as you had it, and both sides of a game change together or not at all.
    if (saved && was && !(saved.real > 2)) for (const group of [{ tray: ['mahogany', 'pine'] }, { mat: ['green', 'maple'] }, { gampoints: ['brown', 'pine'] }, { gamfirst: ['black', 'ebony'], gamsecond: ['ivory', 'maple'] }, { snakeboard: ['maple', 'pine'] }, { snakeframe: ['mahogany', 'pine'] }, { serpents: ['green', 'mixed'] }, { ladders: ['pine', 'mixed'] }, { seaframe: ['walnut', 'pine'] }, { mahfield: ['green', 'black'] }]) if (Object.entries(group).every(([part, [old]]) => was[part] === old)) for (const [part, [, now]] of Object.entries(group)) was[part] = now;
    if (saved && was && !(saved.real > 3) && was.letframe === 'walnut') was.letframe = 'pine'; // and after v1.2, one more
    if (saved && !(saved.real > 4)) store.settings.back = true; // the Game Shed didn't come with any recordings until after v1.2, so background sound was off to start with
    if (saved && !(saved.real > 5) && store.settings.gameVolume === 1) store.settings.gameVolume = 0.5; // after v1.3 the games are half as loud to start with
    store.real = 6;
  } catch (e) { console.warn('Saved data could not be read', e); }
  // Saves from v0.1 had computer players you added yourself, at one of five levels. Any that have played are kept.
  store.players = store.players.filter(p => {
    if (!p.cpu) return true;
    const sat = x => x.games.some(g => g.ids?.includes(p.id) || g.results?.some(r => r.id === p.id)) || x.current?.ids.includes(p.id);
    p.level = [2, 4, 6, 7, 9][p.cpu - 1]; delete p.cpu; return [store, store.draughts, store.reversi, store.chess, store.four].some(sat);
  });
  for (const p of Computer.OPPONENTS) p.name = store.names[p.id] || p.usual; // you can call them something else. Their results go by `id`, so they stay theirs
  let wiped = false; // everything's just been reset, so nothing more is saved
  // Where you are, so that the game can open there next time: the name of the game you're at, 'window' if you're looking out of it, or nothing in the middle of the shed. Until we've got back to where you were, it's kept as it is.
  let there = false; const whereabouts = () => !there ? store.at : !$('homeDialog').open ? playing : Shed.near === 'window' ? 'window' : '';
  function write() { if (wiped) return; store.at = whereabouts(); try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { console.warn('Could not save', e); } }
  function save() { if (playing !== 'darts' && (rival() ? rival().game : game)) store.table = playing; write(); Online.check(); }

  // ---- state on screen ----
  let game = store.current;   // { ids, cards, turn, rolls, dice, held, sheet }; `sheet` picks the marks on the paper
  let over = false;           // the sheet shows a finished game
  let busy = false;           // dice are rolling or the pencil is writing
  let picked = null;          // box chosen but not written yet
  let moves = [];             // dice being moved to or from the keep tray
  let playing = 'fivedive';    // the game that's out on the table
  let boards = {};            // the games for two, played on a board: { draughts, reversi, chess, four, gammon, sea }, peg, mahjong and hanoi, which are for one, dominoes, dots and letters, which are for up to four, and snakes, for up to six. Darts, for up to four, and klondike have a `place` in the shed
  const rival = () => boards[playing], anyBoard = fn => Object.values(boards).some(fn); // the one that's out, if it is one of those

  const everyone = () => [...store.players, ...store.online.friends, ...Computer.OPPONENTS]; // the people who play, then friends at other computers, then the computer opponents
  const player = id => everyone().find(p => p.id === id) || { id, name: '?', colour: 'red' };
  const nowId = () => game.ids[game.turn % game.ids.length];
  const nowCard = () => game.cards[nowId()];
  const canWrite = () => game && !over && !busy && game.rolls > 0;
  const levelOf = p => p.level;                           // 1 to 10 for a computer, 'online' for a friend at another computer, and undefined for people
  const cpuTurn = () => !!(game && !over && levelOf(player(nowId())));
  const canClick = () => canWrite() && !cpuTurn(), canThrow = () => !!(game && !over && !busy && !game.rolls && !cpuTurn());

  // ---- dice on the table ----
  const { dice } = Table3D;
  // Kept dice go into the tray by hand, so each lies a little off line and off square, but never touches its neighbours.
  // `game.lay` remembers how each one was put down: [x, z, turn].
  const keptSpot = i => [KEEP.x + game.lay[i][0], 0.5, KEEP.z + game.lay[i][1]], keptTurn = (i, q) => Q.mul(Q.axis(0, 1, 0, game.lay[i][2]), q);
  function apart(a, b) { // true if two dice, seen from above, have a sliver of space between them
    const dx = b[0] - a[0], dz = b[1] - a[1], r = 0.5 * (Math.abs(Math.cos(a[2] - b[2])) + Math.abs(Math.sin(a[2] - b[2]))) + 0.53;
    return [a[2], b[2]].some(t => Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) > r || Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) > r);
  }
  function putDown(i) {
    const lay = game.lay ??= [], s = game.held[i], near = [0, 1, 2, 3, 4].filter(k => k !== i && game.held[k] >= 0 && lay[k]).map(k => lay[k]);
    const bend = () => Math.random() + Math.random() + Math.random() - 1.5; // mostly small, now and then more
    for (let n = 0; n < 60; n++) {
      const ease = 1 - n / 75, turn = bend() * 0.30 * ease, room = KEEP.hz - 0.07 - 0.5 * (Math.cos(turn) + Math.abs(Math.sin(turn)));
      const at = [(s - 2) * 1.3 + Math.max(-0.12, Math.min(0.12, bend() * 0.14 * ease)), Math.max(-room, Math.min(room, bend() * 0.16)), turn].map(v => Math.round(v * 1e3) / 1e3);
      if (near.every(o => apart(at, o))) { lay[i] = at; return; }
    }
    const side = d => near.map(o => o[0]).filter(x => (x - (s - 2) * 1.3) * d > 0.5 && Math.abs(x - (s - 2) * 1.3) < 1.9), l = side(-1)[0], r = side(1)[0];
    lay[i] = [l !== undefined && r !== undefined ? (l + r) / 2 : (s - 2) * 1.3, 0, 0];
  }
  const ease = t => 1 - Math.pow(1 - t, 3);
  function uprightTurn(value, near) { // flat and square to the tray, showing `value`
    const ok = CUBE_TURNS.filter(t => Q.rot(t, FACE[value])[1] > 0.9);
    return near ? ok.reduce((a, b) => Math.abs(Q.dot(b, near)) > Math.abs(Q.dot(a, near)) ? b : a) : ok[0];
  }
  function glide(i, to, q, ms, lift) {
    const d = dice[i], p0 = [...d.p], q0 = d.q;
    return Table3D.animate(ms, t => {
      const e = ease(t);
      d.p = [0, 1, 2].map(k => p0[k] + (to[k] - p0[k]) * e);
      d.p[1] += Math.sin(Math.PI * e) * lift;
      d.q = Q.slerp(q0, q, e);
    });
  }
  function freeSpot(i) {
    const others = dice.filter((d, k) => k !== i && game.held[k] < 0);
    const clear = p => others.every(d => Math.hypot(d.p[0] - p[0], d.p[2] - p[2]) > 1.5);
    const home = dice[i].home;
    if (home && clear(home)) return home;
    for (let z = 1.9; z >= -1.9; z -= 0.95) for (let x = 0; x <= 3.8; x += 0.95) for (const s of [1, -1]) {
      const p = [x * s, 0.5, TRAY.z + z]; if (clear(p)) return p;
    }
    return [0, 0.5, TRAY.z];
  }
  // Between turns they lie side by side at the near edge of the tray, waiting for the next player to pick them up.
  const RACKED = [3, 1, 6, 2, 5], rackSpot = i => [(i - 2) * 1.12 + [0.03, -0.02, 0.01, 0.02, -0.03][i], 0.5, TRAY.z + TRAY.hz - 1.05 + [0.04, -0.05, 0.02, -0.03, 0.05][i]], rackTurn = (i, q) => Q.mul(Q.axis(0, 1, 0, [0.05, -0.04, 0.03, 0.06, -0.05][i]), q);
  const rack = () => Promise.all(dice.map((d, i) => { d.home = null; d.glow = 0; return glide(i, rackSpot(i), rackTurn(i, uprightTurn(game.dice[i], d.q)), 460, 0.9 + i * 0.12); }));
  function setOut() { // put the dice where a saved turn left them
    dice.forEach((d, i) => {
      d.show = true; d.glow = 0;
      if (!game || over || !game.rolls) { d.home = null; d.p = rackSpot(i); d.q = rackTurn(i, uprightTurn(game?.dice[i] || RACKED[i])); return; }
      const s = game.held[i];
      d.home = [(i - 2) * 1.6, 0.5, TRAY.z + (i % 2 ? 0.5 : -0.4)];
      if (s >= 0 && !game.lay?.[i]) putDown(i); // saved before they were remembered
      d.p = s >= 0 ? keptSpot(i) : d.home;
      const q = uprightTurn(game.dice[i]);
      d.q = s >= 0 ? keptTurn(i, q) : Q.mul(Q.axis(0, 1, 0, (i - 2) * 0.35), q);
    });
    Table3D.redraw(); watchStrays();
  }
  // Dice lying outside the tray. The camera pulls back to keep them in view.
  const strays = () => game && !over && game.rolls > 0 ? dice.filter((d, i) => d.show && game.held[i] < 0 && d.home && Physics.escaped(d.home)) : [];
  const watchStrays = (spots = strays().map(d => d.home)) => Table3D.include(spots, placeButtons);
  const diceTint = name => COLOURS[store.settings.diceOf[name]] || COLOURS.ivory; // everyone shares the one set
  const colourDice = () => { const c = diceTint('fivedive'); Table3D.setColour(c.hex, c.pip, c.clear); };

  function toggleHold(i) {
    if (!canWrite() || dice[i].moving) return;
    const d = dice[i]; Online.did(game, nowId(), ['hold', i]);
    if (game.held[i] >= 0) {
      game.held[i] = -1;
      const spot = freeSpot(i);
      d.moving = glide(i, spot, Q.mul(Q.axis(0, 1, 0, Math.random() - 0.5), uprightTurn(game.dice[i])), 300, 1.1);
    } else {
      const s = [0, 1, 2, 3, 4].find(k => !game.held.includes(k));
      game.held[i] = s; d.home = [...d.p]; putDown(i);
      d.moving = glide(i, keptSpot(i), keptTurn(i, uprightTurn(game.dice[i], d.q)), 300, 1.1);
    }
    save();
    const m = d.moving.then(() => { d.moving = null; Sound.place(d.p[0]); placeButtons(); });
    moves.push(m); m.then(() => { moves = moves.filter(x => x !== m); });
    refreshControls(); placeButtons(); watchStrays();
  }

  // How a die gets from your hand to `a`, where the tumbling starts, so that it arrives at the speed it's going from there. `b` is where it is a 120th of a second later.
  function flight(from, a, b, secs) {
    const v = a.p.map((x, i) => (b.p[i] - x) * 120 * secs), set = a.p.map((x, i) => (x - from[i]) * 1.1), turn_ = Q.mul(b.q, [-a.q[0], -a.q[1], -a.q[2], a.q[3]]), s = turn_[3] < 0 ? -1 : 1, l = Math.hypot(...turn_.slice(0, 3)) || 1, spin = 2 * Math.atan2(l, s * turn_[3]) * 120 * secs, axis = turn_.slice(0, 3).map(x => s * x / l);
    return t => { const u = t * t, w = u * t; return [from.map((x, i) => x * (2 * w - 3 * u + 1) + set[i] * (w - 2 * u + t) + a.p[i] * (3 * u - 2 * w) + v[i] * (w - u)), Q.mul(Q.axis(...axis, spin * (t - 1)), a.q)]; };
  }
  function handAt() { let z = 8.5; while (z < 16 && Table3D.toScreen([0, 5, TRAY.z + TRAY.hz + z])[1] < innerHeight * 1.12) z += 0.5; return z; } // how far this side of the tray your hands are: just out of sight
  async function roll(got) { // got: what a friend threw, at their computer
    if (!game || over || busy || game.rolls >= 3) return;
    const loose = [0, 1, 2, 3, 4].filter(i => game.held[i] < 0);
    if (!loose.length) return;
    busy = true; picked = null; delete game.undo;
    // The result is fixed and saved first, so closing the game can't undo a bad roll.
    loose.forEach((i, k) => { game.dice[i] = got ? got[k] : Rules.rollDie(); }); Online.did(game, nowId(), ['roll', ...loose.map(i => game.dice[i])]);
    const tally = store.dice[nowId()] ??= { faces: [0, 0, 0, 0, 0, 0], escaped: 0 }; // for Statistics
    loose.forEach(i => { tally.faces[game.dice[i] - 1]++; });
    game.rolls++; save();
    refreshSheet(); refreshControls(); placeButtons();
    await Promise.all(moves);

    const wild = Math.random() < Physics.strayChance ? (loose.length > 1 && Math.random() < 0.25 ? 2 : 1) : 0;
    const sim = Physics.throwDice(loose.map(i => game.dice[i]), wild);
    const pickUp = 260, shake = loose.length > 1 ? 420 : 160, near = handAt(), reach = 330 + (near - 8.5) * 24, lead = pickUp + shake + (sim ? reach : 0); // into your hands, a shake, and then they're thrown from there
    if (sim) { Sound.roll(sim.hits, lead / 1000, loose.length); tally.escaped += sim.strays.length; save(); }
    const hand = k => [(k - (loose.length - 1) / 2) * 0.9, 5, TRAY.z + TRAY.hz + near]; await Promise.all(loose.map((i, k) => glide(i, hand(k), Q.random(), pickUp, 0)));
    loose.forEach(i => { dice[i].show = false; dice[i].home = null; });
    Table3D.redraw(); watchStrays([]);
    await Table3D.animate(shake, () => {});
    if (sim) {
      loose.forEach(i => { dice[i].show = true; });
      const ways = loose.map((i, k) => flight(hand(k), sim.frames[0][k], sim.frames[1][k], reach / 1000)); await Table3D.animate(reach, t => loose.forEach((i, k) => { [dice[i].p, dice[i].q] = ways[k](t); }));
      const last = sim.frames.length - 1, landed = sim.strays.map(k => sim.frames[last][k].p);
      let followed = !landed.length;
      await Table3D.animate(sim.duration * 1000, t => {
        if (!followed && t * sim.duration >= sim.escapeAt) { followed = true; watchStrays(landed); }
        const f = t * last, a = Math.min(last, Math.floor(f)), b = Math.min(last, a + 1), u = f - a;
        loose.forEach((i, k) => {
          const A = sim.frames[a][k], B = sim.frames[b][k];
          dice[i].p = A.p.map((x, n) => x + (B.p[n] - x) * u);
          dice[i].q = Q.slerp(A.q, B.q, u);
        });
      });
      loose.forEach(i => { dice[i].home = [...dice[i].p]; });
    } else setOut();
    busy = false;
    refreshSheet(); refreshControls(); placeButtons();
  }

  // ---- filling in a box ----
  function pick(cat) {
    if (!canWrite() || !Rules.legal(nowCard(), game.dice).includes(cat)) return;
    if (picked === cat) return writeBox();
    picked = cat;
    refreshSheet(); refreshControls();
    document.querySelector(`[data-cat="${cat}"]`)?.focus({ preventScroll: true });
  }

  async function writeBox() {
    if (!canWrite() || !picked) return;
    busy = true;
    const cat = picked, id = nowId(), g = game, before = g.cards[id]; Online.did(g, id, ['write', Rules.ALL.indexOf(cat)]);
    picked = null;
    const card = g.cards[id] = Rules.apply(before, cat, g.dice);
    const bonus = card.bonus > before.bonus, fivedive = bonus || (cat === 'fivedive' && card.scores.fivedive === 50);
    const ended = g.ids.every(x => Rules.isDone(g.cards[x]));
    if (store.settings.undo && !g.net && !ended && !levelOf(player(id))) g.undo = { id, card: before, dice: [...g.dice], rolls: g.rolls, held: [...g.held] };
    g.turn++; g.rolls = 0; g.held = [-1, -1, -1, -1, -1];
    if (ended) record(g);
    store.current = ended ? null : g;
    save();

    refreshControls(); placeButtons();
    const svgs = [];
    const cell = box(id, cat), num = Hand.number(card.scores[cat], id + cat);
    cell.replaceChildren(num); svgs.push(num);
    if (bonus) { const b = Hand.number(card.bonus * 100, id + 'yb'); box(id, 'fivediveBonus').replaceChildren(b); svgs.push(b); }
    const sweep = rack();
    await Hand.write(svgs);
    if (fivedive) { Sound.fivedive(); confetti(120, id); }
    await sweep; watchStrays([]);
    if (ended) return finish(g);
    if (store.settings.totals) refreshSheet(id); // the last player's totals fade in
    await wait(fivedive ? 1100 : g.ids.length > 1 ? 350 : 120);
    busy = false;
    colourDice(); refreshSheet(); refreshControls(); placeButtons(); computerTurn();
  }

  // ---- computer players ----
  let turnNo = 0; // goes up whenever a computer's turn is started afresh, which stops the old one
  async function computerTurn() {
    const run = ++turnNo, g = game; if (!g) return;
    if (!over) for (const id of g.ids) Computer.ready(levelOf(player(id))); // the best player needs a while to prepare
    const mine = () => run === turnNo && playing === 'fivedive' && game === g && cpuTurn();
    const pause = async ms => { // also waits for any open window to be closed
      await wait(ms);
      while (mine() && (busy || document.querySelector('dialog[open]'))) await wait(80);
      return mine();
    };
    if (g.net) return Online.turn(g, () => pause(0), { // a friend, at another computer
      roll: (...v) => g.rolls < 3 && v.length > 0 && v.length === g.held.filter(h => h < 0).length && v.every(n => Number.isInteger(n) && n > 0 && n < 7) && roll(v).then(computerTurn),
      hold: i => { if (![0, 1, 2, 3, 4].includes(i) || !g.rolls) return false; Promise.resolve(dice[i].moving).then(() => { toggleHold(i); computerTurn(); }); },
      write: n => { const cat = Rules.ALL[n]; if (!g.rolls || !Rules.legal(nowCard(), g.dice).includes(cat)) return false; picked = cat; refreshSheet(); refreshControls(); pause(700).then(ok => { if (ok) writeBox(); }); },
    });
    if (!await pause(g.undo ? 3500 : 600)) return; // long enough to reach for Undo
    const turn = g.turn, level = levelOf(player(nowId())), card = nowCard();
    await Computer.ready(level); if (!await pause(0)) return;
    while (g.rolls < 3) {
      if (g.rolls) {
        const keep = Computer.keep(card, g.dice, 3 - g.rolls, level);
        if (keep.every(k => k)) break;
        for (let i = 0; i < 5; i++) if (keep[i] !== g.held[i] >= 0) { toggleHold(i); if (!await pause(260)) return; }
      }
      await roll();
      if (!await pause(750)) return;
    }
    if (g.turn !== turn) return;
    picked = Computer.box(card, g.dice, level);
    refreshSheet(); refreshControls();
    if (await pause(900)) writeBox();
  }

  function undo() { // back to just before the last box was filled in
    if (!game || over || busy || !game.undo) return;
    const u = game.undo;
    game.cards[u.id] = u.card; game.turn--;
    Object.assign(game, { dice: u.dice, rolls: u.rolls, held: u.held });
    delete game.undo; picked = null; save();
    setOut(); colourDice(); refreshSheet(); refreshControls(); placeButtons();
  }

  // Stops a game partway through. The sheet stays on the table to look at, but nothing goes in the scores.
  function endGame() {
    whenStill(async () => {
      const g = game; if (!g || over) return;
      if (!await ask('End this game?', 'It won’t count towards anyone’s scores or wins. You can’t undo this.', 'End game')) return;
      while (busy) await wait(30);
      if (game !== g || over) return;
      turnNo++; over = true; picked = null; delete g.undo; Online.quit(g); store.current = null; save();
      refreshSheet(); refreshControls(); colourDice(); placeButtons(); watchStrays([]);
      await rack(); Table3D.redraw();
    });
  }

  function record(g) {
    store.games.push({ date: Date.now(), ...Hints.kept(g), results: g.ids.map(id => ({ id, score: Rules.totals(g.cards[id]).grand, fivedives: (g.cards[id].scores.fivedive === 50 ? 1 : 0) + g.cards[id].bonus, boxes: g.cards[id].scores })) });
  }

  async function finish(g) {
    over = true;
    refreshSheet();
    // The pencil adds up the grand totals.
    const sums = g.ids.map(id => box(id, 'grand').querySelector('.hand'));
    await Hand.write(sums);
    const results = store.games[store.games.length - 1].results;
    const top = Math.max(...results.map(r => r.score)), winners = results.filter(r => r.score === top);
    const earlier = store.games.slice(0, -1);
    const names = winners.map(r => player(r.id).name).join(' and ');
    $('overNote').textContent = Hints.note(store.games.at(-1), player).trim();
    $('overTitle').textContent = g.ids.length === 1 ? `${names} scored ${top}` : winners.length > 1 ? `${names} tie on ${top}` : `${names} wins with ${top}`;
    $('overList').replaceChildren(...[...results].sort((a, b) => b.score - a.score).map(r => {
      const past = earlier.flatMap(x => x.results).filter(x => x.id === r.id).map(x => x.score);
      const flag = !past.length ? 'First score on the board' : r.score > Math.max(...past) ? 'New personal best' : '';
      const p = player(r.id);
      return el('li', {}, el('span', { className: 'name', textContent: p.name }), el('span', { className: 'flag', textContent: flag }), Hand.number(r.score, 'over' + r.id));
    }));
    Sound.win(); confetti(220, ...winners.map(r => r.id));
    busy = false; game = g;
    colourDice(); refreshControls();
    $('overDialog').showModal();
  }

  async function startGame(ids) {
    if (Online.far(ids) && !await Online.agree('fivedive', ids)) return;
    over = false; picked = null; busy = false;
    game = store.current = { ids: [...ids], cards: Object.fromEntries(ids.map(id => [id, Rules.newCard()])), turn: 0, rolls: 0, dice: [...RACKED], held: [-1, -1, -1, -1, -1], sheet: 1 + Math.floor(Math.random() * 1e6) };
    Online.begun('fivedive', game); store.lineup = [...ids]; save();
    showGame();
  }
  function showGame() { setOut(); colourDice(); refreshSheet(); refreshControls(); layout(); computerTurn(); }

  // ---- score sheet ----
  const PIPS = { 1: [[5, 5]], 2: [[2.6, 2.6], [7.4, 7.4]], 3: [[2.6, 2.6], [5, 5], [7.4, 7.4]], 4: [[2.6, 2.6], [7.4, 2.6], [2.6, 7.4], [7.4, 7.4]], 5: [[2.6, 2.6], [7.4, 2.6], [5, 5], [2.6, 7.4], [7.4, 7.4]], 6: [[2.6, 2.4], [7.4, 2.4], [2.6, 5], [7.4, 5], [2.6, 7.6], [7.4, 7.6]] };
  function face(n, cls, fill, dot, edge) {
    return svgOf(`<svg class="${cls}" viewBox="0 0 10 10" aria-hidden="true"><rect x=".4" y=".4" width="9.2" height="9.2" rx="2" fill="${fill}" stroke="${edge}" stroke-width=".7"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".95" fill="${dot}"/>`).join('')}</svg>`);
  }
  const chip = colour => { const c = COLOURS[colour] || COLOURS.red; return face(5, 'chip', c.hex, c.pip, colour === 'ivory' ? '#b9ad90' : c.hex); };
  const box = (id, row) => document.querySelector(`td[data-id="${id}"][data-row="${row}"]`);

  const ROWS = [
    ...Rules.UPPER.map(c => ({ cat: c })),
    { sum: 'upperSub', label: 'Total score', how: '' },
    { sum: 'upperBonus', label: 'Bonus', how: '63 or more: 35' },
    { sum: 'upper', label: 'Upper total', how: '' },
    { band: 'Lower section' },
    ...Rules.LOWER.map(c => ({ cat: c })),
    { sum: 'fivediveBonus', label: 'Five Dice bonus', how: '100 each' },
    { sum: 'lower', label: 'Lower total', how: '' },
    { sum: 'grand', label: 'Grand total', how: '', grand: true },
  ];

  const usePaper = () => Paper.set({ wear: store.settings.wear, cup: playing === 'fivedive', seed: (rival() ? rival().game : game)?.sheet || 1, color: getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() });
  function refreshSheet(fadeId) {
    if (playing !== 'fivedive') return;
    const sheet = $('sheet');
    if (!game) { sheet.replaceChildren(); return; }
    const n = game.ids.length, many = n > 4, live = canWrite();
    sheet.style.setProperty('--col', n <= 2 ? '104px' : n <= 4 ? '86px' : '74px');
    const current = over || fadeId ? fadeId : nowId();
    const allowed = live ? Rules.legal(nowCard(), game.dice) : [];
    const head = el('tr', {}, el('th', { textContent: 'Upper section', scope: 'col' }));
    if (!many) head.append(el('th', { className: 'howHead', textContent: 'How to score', scope: 'col' }));
    game.ids.forEach(id => {
      const p = player(id), th = el('th', { className: 'who' + (id === current ? ' now' : ''), textContent: p.name, title: p.name, scope: 'col' });
      if (p.name.length > 7) th.style.fontSize = `${Math.max(0.62, 0.95 * 7.5 / p.name.length * (n <= 2 ? 1.2 : 1))}em`;
      head.append(th);
    });
    const body = el('tbody');
    for (const r of ROWS) {
      if (r.band) { body.append(el('tr', { className: 'band' }, el('th', { colSpan: 2 + n - (many ? 1 : 0), textContent: r.band }))); continue; }
      const tr = el('tr', { className: r.sum ? (r.grand ? 'grand' : 'sum') : '' });
      const label = el('span'), u = Rules.UPPER.indexOf(r.cat);
      if (u >= 0) label.append(face(u + 1, 'face', '#fffdf6', '#1c2750', '#1c2750'));
      label.append(r.cat ? Rules.NAMES[r.cat] : r.label);
      tr.append(el('th', { scope: 'row' }, label));
      if (!many) tr.append(el('td', { className: 'how', textContent: r.cat ? Rules.HOW[r.cat] : r.how }));
      for (const id of game.ids) {
        const card = game.cards[id], td = el('td', { className: 'box' + (id === current ? ' now' : '') });
        td.dataset.id = id; td.dataset.row = r.cat || r.sum;
        if (r.cat && !Rules.isOpen(card, r.cat)) td.append(Hand.number(card.scores[r.cat], id + r.cat));
        else if (r.cat && live && id === current && allowed.includes(r.cat)) {
          const b = el('button', { type: 'button', className: picked === r.cat ? 'picked' : clue.now()?.box === r.cat ? 'clued' : '', disabled: cpuTurn(), onclick: () => pick(r.cat) });
          b.dataset.cat = r.cat;
          b.setAttribute('aria-label', Rules.NAMES[r.cat] + (picked === r.cat ? ', chosen' : ''));
          if (store.settings.hints && !cpuTurn()) {
            const v = Rules.score(card, r.cat, game.dice), h = Hand.number(v, id + r.cat);
            h.classList.add('faint'); b.append(h); b.setAttribute('aria-label', `${Rules.NAMES[r.cat]}, would score ${v}`);
          }
          td.append(b);
        } else if (r.sum) {
          // The Five Dice bonus is written by the player, so it always shows once earned.
          const t = Rules.totals(card), show = r.sum === 'fivediveBonus' ? card.bonus > 0 || over : over || (store.settings.totals && Rules.filled(card) > 0);
          const early = r.sum === 'upperBonus' && !t.upperBonus && !over && Rules.UPPER.some(c => Rules.isOpen(card, c)); // could still be earned
          if (show && !early) { const h = Hand.number(t[r.sum], id + r.sum); if (id === fadeId || over) h.classList.add('appear'); td.append(h); }
        }
        tr.append(td);
      }
      body.append(tr);
    }
    const keep = document.activeElement?.dataset?.cat;
    sheet.replaceChildren(el('table', {}, el('thead', {}, head), body));
    usePaper();
    if (keep) document.querySelector(`[data-cat="${keep}"]`)?.focus({ preventScroll: true });
  }

  // ---- buttons and messages ----
  const clue = Hints.of({ $, store, save }, { key: 'diceClue', game: () => over ? null : game, who: nowId, can: canClick, at: () => [game.turn, game.rolls, game.dice].join('|'), refresh: () => { refreshSheet(); refreshControls(); }, find: async () => {
    const card = nowCard(), dice = [...game.dice], rolls = game.rolls; await Computer.ready(9); if (rolls < 3) { const keep = Computer.keep(card, dice, 3 - rolls, 9), l = dice.filter((_, i) => keep[i]).sort(); if (l.length < 5) return { keep, word: l.length ? `Try keeping ${[...new Set(l)].map(v => { const n = l.filter(d => d === v).length; return n > 1 ? `the ${['two', 'three', 'four'][n - 2]} ${v}s` : `the ${v}`; }).join(', ').replace(/, ([^,]*)$/, ' and $1')}, and rolling the rest.` : 'Try rolling all five again.' }; }
    const cat = Computer.box(card, dice, 9); return { box: cat, word: `Try writing it in ${Rules.NAMES[cat]}.` };
  } });
  const clued = i => clue.now()?.keep?.[i] ? 0.8 : 0; let litDice = false; function lightDice() { const on = !!clue.now()?.keep; if (on || litDice) { dice.forEach((d, i) => { d.glow = clued(i); }); Table3D.redraw(); } litDice = on; }
  function refreshControls() {
    if (playing !== 'fivedive') return;
    const r = $('roll'), w = $('write'), root = document.documentElement.style;
    const c = diceTint('fivedive');
    root.setProperty('--die', c.hex); root.setProperty('--die-ink', c.pip);
    w.hidden = !picked || cpuTurn();
    $('undo').hidden = !game || over || busy || !game.undo;
    $('endGame').hidden = !inPlay(); $('endGame').disabled = busy; whereNext('fivedive', game && over);
    if (picked) w.textContent = `Write in ${Rules.NAMES[picked]}`;
    $('rollsLeft').hidden = !game || over;
    if (!game || over) {
      clue.show(); r.disabled = false; $('rollText').textContent = game ? 'Play again' : 'Choose players';
      $('status').textContent = game ? (game.ids.every(id => Rules.isDone(game.cards[id])) ? 'Game over.' : 'Game ended early, so it doesn’t count.') : 'Choose who’s playing to start a game.';
      return;
    }
    [...$('rollsLeft').children].forEach((d, i) => d.classList.toggle('used', i < game.rolls));
    $('rollText').textContent = 'Roll';
    r.disabled = busy || cpuTurn() || game.rolls >= 3 || game.held.every(h => h >= 0);
    r.setAttribute('aria-label', `Roll, ${3 - game.rolls} left`);
    clue.show(); lightDice(); if (busy) { $('status').textContent = ''; return; }
    const name = player(nowId()).name;
    let msg;
    if (cpuTurn()) msg = picked ? `${name} takes ${Rules.NAMES[picked]}.` : game.undo ? `${name} is up next.` : `${name} is thinking…`;
    else if (!game.rolls) msg = game.ids.length > 1 ? `${name}, it’s your turn.` : `Ready when you are, ${name}.`;
    else if (Rules.isJoker(nowCard(), game.dice) && game.rolls === 3 || Rules.isJoker(nowCard(), game.dice) && game.held.every(h => h >= 0)) {
      const ok = Rules.legal(nowCard(), game.dice), extra = Rules.earnsBonus(nowCard(), game.dice) ? '100 bonus points! ' : '';
      msg = `Another five of a kind! ${extra}` + (ok.length === 1 ? `It has to go in ${Rules.NAMES[ok[0]]}.` : Rules.LOWER.includes(ok[0]) ? 'Use it in any open lower box for full marks.' : 'Choose an open upper box.');
    }
    else if (game.rolls < 3 && game.held.every(h => h >= 0)) msg = 'Choose a box, or click a die to put it back.';
    else if (game.rolls === 3) msg = 'Choose a box on the score sheet.';
    else msg = 'Click the dice you want to keep, then roll again or choose a box.';
    if (clue.word()) msg = clue.word();
    const out = strays().length;
    if (out) msg = (out === 1 ? 'One got away! It still counts. ' : 'Two got away! They still count. ') + msg;
    $('status').textContent = msg;
  }

  // Invisible buttons sit over the dice, for the mouse and the keyboard alike. At the start of your turn a click on any of them throws them all, and after that it keeps the one you clicked.
  // The same for the games that have a Roll button only while there's something to roll: a click on their dice presses it. `dice` gives the ones on the table, up to `many` of them.
  function throwable(many, dice, button) {
    const glow = v => { for (const d of dice()) d.glow = v; Table3D.redraw(); }, over = Array.from({ length: many }, () => { const b = el('button', { type: 'button', hidden: true, tabIndex: -1, onclick: () => { if (!button.hidden) button.click(); } }); b.setAttribute('aria-hidden', 'true'); b.addEventListener('pointerenter', () => glow(1)); b.addEventListener('pointerleave', () => glow(0)); $('squares').append(b); return b; });
    return (on = !button.hidden) => { const ds = dice(); over.forEach((b, i) => { const d = ds[i], was = b.hidden; b.hidden = !on || !d; if (b.hidden) { if (!was && d) d.glow = 0; return; } const [x, y] = Table3D.toScreen(d.p), [x2] = Table3D.toScreen([d.p[0] + d.size * 1.3, d.p[1], d.p[2]]), w = Math.max(24, Math.abs(x2 - x)); Object.assign(b.style, { left: x - w / 2 + 'px', top: y - w / 2 + 'px', width: w + 'px', height: w + 'px', borderRadius: '18%', zIndex: 102 }); }); };
  }
  const diceButtons = dice.map((d, i) => {
    const b = el('button', { type: 'button', onclick: () => canThrow() ? roll() : toggleHold(i) });
    const glow = v => { for (const x of canThrow() ? dice : [d]) x.glow = v || clued(dice.indexOf(x)); Table3D.redraw(); };
    b.addEventListener('pointerenter', () => glow(1)); b.addEventListener('pointerleave', () => glow(0));
    $('diceButtons').append(b); return b;
  });
  function placeButtons() {
    Cradle.place(); if (rival()) return rival().placeButtons();
    diceButtons.forEach((b, i) => {
      const d = dice[i];
      const all = canThrow(); b.hidden = !(all || canClick()) || !d.show || !!d.moving; b.tabIndex = all && i ? -1 : 0;
      if (b.hidden) { d.glow = 0; return; }
      const [x, y] = Table3D.toScreen(d.p), [x2] = Table3D.toScreen([d.p[0] + 1.3, d.p[1], d.p[2]]);
      b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = Math.abs(x2 - x) + 'px';
      b.setAttribute('aria-label', all ? 'Roll the dice' : `Die showing ${game.dice[i]}, ${game.held[i] >= 0 ? 'kept' : 'not kept'}`);
      if (all) b.removeAttribute('aria-pressed'); else b.setAttribute('aria-pressed', game.held[i] >= 0);
    });
    Table3D.redraw();
  }

  // ---- layout ----
  let hasGL = false, room = 0; // room: the height left for the message and buttons
  // Lays the table out again if the message and buttons have outgrown their space. True if it did.
  function fits() { if ($('controls').offsetHeight <= room) return false; layout(); return true; }
  function layout() {
    if (rival()?.place) return nearby(); const whole = !!rival()?.fit && !hasGL, area = $('sheetArea').style; area.top = area.bottom = ''; // a game that's all on paper has its sheet in the middle, if it can't be on the table
    $('sheetArea').classList.toggle('lone', whole);
    if (whole) {
      $('bar').style.width = $('controls').style.width = innerWidth + 'px'; $('bar').style.paddingRight = ''; const up = $('bar').offsetHeight, down = room = $('controls').offsetHeight, h = Math.max(120, innerHeight - up - down);
      area.top = up + 'px'; area.bottom = down + 'px'; rival().fit(innerWidth, h); return;
    }
    if (rival()?.settle) { // or it lies on the table, and there's nothing in the corner
      $('bar').style.width = $('controls').style.width = innerWidth + 'px'; $('bar').style.paddingRight = ''; const up = $('bar').offsetHeight, down = room = $('controls').offsetHeight;
      Table3D.frame(innerWidth, innerHeight, { x: 0, y: up, w: innerWidth, h: Math.max(120, innerHeight - up - down) }); rival().settle(); return placeButtons();
    }
    const narrow = innerWidth <= 860, s = $('sheet').getBoundingClientRect();
    const slip = playing !== 'fivedive', w = slip || narrow || !s.width ? innerWidth : Math.max(260, s.left);
    $('bar').style.width = $('controls').style.width = w + 'px';
    $('bar').style.paddingRight = slip && s.width && !root.dataset.effect ? innerWidth - s.left + 10 + 'px' : '';
    const bottom = room = $('controls').offsetHeight, h = narrow && !slip ? innerHeight * 0.58 : innerHeight; let top = $('bar').offsetHeight, across = w;
    if (hasGL && slip) { // the slip of paper lies in the corner, unless the board would reach under it
      Table3D.frame(innerWidth, innerHeight, { x: 0, y: top, w, h: Math.max(120, h - top - bottom) });
      const [x, y] = Table3D.toScreen(rival().corner || [BOARD.hx + RIM, 0.3, BOARD.z - BOARD.hz - RIM]); const over = x - s.left + 14; if (s.width && over > 0 && y < s.bottom + 10) { if (over < w * 0.04) across = w - over * 2; else top = Math.max(top, s.bottom); } // a nudge to the left will do if it's only just under it
    }
    if (hasGL) { Table3D.frame(innerWidth, innerHeight, { x: 0, y: top, w: across, h: Math.max(120, h - top - bottom) }); placeButtons(); }
  }

  // Darts and Klondike: the view of the shed goes in what's left round the buttons, and beside the slip of paper if there's one.
  const inShed = () => !!rival()?.place;
  function nearRegion() {
    $('bar').style.paddingRight = ''; $('bar').style.width = $('controls').style.width = innerWidth + 'px'; const s = $('sheet').getBoundingClientRect(), slip = s.width > 40; if (slip) $('bar').style.width = s.left - 4 + 'px';
    const down = room = $('controls').offsetHeight, up = $('bar').offsetHeight, beside = slip && innerWidth - s.left < innerWidth * 0.24, top = slip && !beside ? Math.max(up, s.bottom) : up, x = beside ? (innerWidth - s.left) * 0.72 : 0; return { x, y: top, w: innerWidth - x * 2, h: Math.max(120, innerHeight - top - down), across: innerWidth, down: innerHeight };
  }
  function nearby() { if (!hasGL) return; Shed.frame(rival().place, nearRegion(), angle(), wide, () => { rival().placeButtons(); Shed.swung(); Cradle.place(); }); rival().placeButtons(); Cradle.place(); }

  // ---- dialogs ----
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) d.close();
  }));
  // Clicking beside a window is the same as its Cancel, or its Done if that's all it has. The press has to start out there too, so dragging out of a box of text doesn't count.
  const beside = (d, e) => { const r = d.getBoundingClientRect(); return e.target === d && d.id !== 'homeDialog' && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let pressed = null;
  addEventListener('pointerdown', e => { pressed = e.button === 0 && e.target.matches?.('dialog') && beside(e.target, e) ? e.target : null; }, { capture: true });
  addEventListener('click', e => { const d = pressed; pressed = null; if (d?.open && beside(d, e)) (d.querySelector('[data-cancel]') || { click: () => d.close() }).click(); });
  function ask(title, text, yes) {
    const d = $('askDialog');
    $('askTitle').textContent = title; $('askText').textContent = text; $('askYes').textContent = yes;
    d.showModal(); $('askNo').focus();
    return new Promise(done => {
      let answer = false;
      $('askYes').onclick = () => { answer = true; d.close(); };
      $('askNo').onclick = () => d.close();
      d.onclose = () => done(answer);
    });
  }

  // Players
  let lineup = [], editing = null;
  const scoresOf = id => store.games.flatMap(g => g.results.filter(r => r.id === id));
  // Runs `fn` as soon as the dice and the pencil are still.
  let queued = null;
  // Once a game's over, the table offers somewhere to go next.
  const whereNext = (name, show) => { for (const b of document.querySelectorAll(`.actions[data-for=${name}] [data-go]`)) b.hidden = !show; };
  async function whenStill(fn) {
    if (queued) return;
    queued = fn; while (busy || anyBoard(b => b.busy)) await wait(30);
    queued = null; if (!document.querySelector('dialog[open]')) fn();
  }
  const seats = () => rival()?.solo ? 1 : rival() ? rival().seats || 2 : MAX_PLAYERS;
  function openPlayers() {
    lineup = (rival() ? rival().data.lineup : store.lineup).filter(id => everyone().some(p => p.id === id) && (!Online.isFriend(id) || Online.linked(id)));
    if (rival()?.solo && !lineup.length) lineup = (store.lineup.find(id => store.players.some(p => p.id === id)) || store.players[0]?.id || '').split(' ').filter(Boolean); // whoever usually plays
    adding = !store.players.length; showing = ''; editPlayer(null); coming = {}; drawRoster(); remember('playersDialog'); $('playersDialog').showModal(); widen($('playersDialog'), $('playersParts')); $('playersDialog').scrollTop = 0;
    if (!store.players.length) $('playerName').focus();
  }
  function drawRoster() {
    const two = rival(), solo = !!two?.solo, more = seats() > 2, pals = store.online.friends; $('friendsTitle').hidden = $('friends').hidden = $('openOnline').hidden = solo; drawDice(); $('opponents').hidden = $('opponentsTitle').hidden = solo; const choice = two?.picks || 'a board';
    $('playersNote').textContent = solo ? (store.players.length ? 'This one’s for one player. Click a name to choose who’s playing, then pick ' : 'This one’s for one player. Add yourself, then pick ') + choice + '.' + (two.inPlay() ? ' Starting a new game abandons the one in progress, and it won’t count.' : '') : two ? (!store.players.length ? `${two.name} needs ${more ? 'at least ' : ''}two players. Add yourself, then choose a friend or one of the computer opponents.`
      : two.about ? two.about(lineup.length) : `Click a name to choose the two players, then pick who has which ${two.noun}.${two.beside ? '' : ' You sit nearest when you play a computer.'}`) + (two.inPlay() ? ' Starting a new game abandons the one in progress, and it won’t count.' : '')
      : !store.players.length ? 'Add everyone who plays, and choose some computer opponents if you like. Best scores are kept for next time.'
      : 'Click a name to switch between playing and sitting out. You can play on your own or with others. Turns go in the order shown.'
        + (store.current ? ' Starting a new game abandons the one in progress, and its scores won’t count.' : '');
    const row = p => {
      const at = lineup.indexOf(p.id), best = Math.max(...scoresOf(p.id).map(r => r.score));
      const b = el('button', { type: 'button', className: 'pick', onclick: () => {
        const pal = Online.isFriend(p.id), with_ = lineup.some(Online.isFriend); if (pal && !Online.linked(p.id)) return Online.show();
        if (at < 0 && (pal || with_)) { // it's only ever the two of you
          const own = lineup.find(id => !levelOf(player(id))) || store.players[0]?.id; lineup = (pal ? [own, p.id] : levelOf(p) ? [own, p.id] : lineup.map(id => Online.isFriend(id) ? id : p.id)).filter(Boolean); if (!lineup.includes(p.id)) lineup.unshift(p.id); return drawRoster();
        }
        const foe = two && !more && levelOf(p) ? lineup.findIndex(id => levelOf(player(id))) : -1; // a new opponent takes the old one's place
        if (solo) lineup = at < 0 ? [p.id] : []; else if (at >= 0) lineup.splice(at, 1); else if (lineup.length < seats()) lineup.push(p.id); else if (two) lineup[more ? seats() - 1 : foe < 0 ? 1 : foe] = p.id;
        drawRoster();
      } }, el('span', { className: 'order', textContent: at >= 0 ? at + 1 : '' }),
        el('span', { className: 'about' }, el('span', { className: 'name', textContent: p.name }), el('span', { className: 'best' }, ...(Online.isFriend(p.id) ? [el('span', { textContent: Online.linked(p.id) ? 'Online now ·' : 'Not connected ·' }), ' '] : levelOf(p) && !two?.luck ? [el('span', { textContent: `Level ${levelOf(p)} ·` }), ' '] : []), el('span', { textContent: two ? two.summary(p.id) : isFinite(best) ? `Best ${best}` : 'No scores yet' }))),
        el('span', { className: 'state' }, ...(two && !solo && !more && at >= 0 ? [two.counter(at ? -1 : 1)] : []), el('span', { className: 'words', textContent: at < 0 ? Online.isFriend(p.id) ? Online.linked(p.id) ? 'Play them' : 'Connect' : 'Sitting out' : !two || solo || more ? 'Playing' : two.label ? two.label(at) : `${(two.sides || SIDES)[at]} ${two.noun}` })));
      b.setAttribute('aria-pressed', at >= 0); const theirs = Computer.OPPONENTS.includes(p), edit = el('button', { type: 'button', className: 'small', textContent: 'Edit', onclick: () => { editPlayer(p); $('playerName').select(); } });
      const del = el('button', { type: 'button', className: 'small', textContent: 'Remove', onclick: () => removePlayer(p) });
      edit.setAttribute('aria-label', (theirs ? 'Rename ' : 'Edit ') + p.name); if (theirs) { edit.textContent = 'Rename'; return el('li', {}, b, edit); } if (Online.isFriend(p.id)) { del.setAttribute('aria-label', 'Remove ' + p.name); return el('li', {}, b, del); } del.setAttribute('aria-label', 'Remove ' + p.name);
      return el('li', {}, b, edit, del);
    };
    const back = $('opponents').contains(document.activeElement) && [...$('opponents').children].findIndex(x => x.contains(document.activeElement));
    $('roster').replaceChildren(...store.players.map(row)); $('friends').replaceChildren(...pals.map(row)); $('friendsTitle').hidden = solo || !pals.length; $('opponents').replaceChildren(...Computer.OPPONENTS.map(row));
    if (back !== false) $('opponents').children[back].firstChild.focus({ preventScroll: true });
    drawFirst(two); drawSides(two); drawNext();
    $('swapSides').hidden = !two || solo || more || lineup.length < 2; $('startGame').disabled = two && !solo ? lineup.length < 2 : !lineup.length; const pal = lineup.find(Online.isFriend); if (pal && lineup.length !== 2) $('startGame').disabled = true;
    $('startGame').textContent = pal ? `Ask ${player(pal).name} to play` : two && (!more || lineup.length < 3) ? 'Start game' : lineup.length > 1 ? `Start game with ${lineup.length} players` : lineup.length ? `Start game with just ${player(lineup[0]).name}` : 'Start game';
  }
  // Who goes first: whoever comes first in the order, unless you leave it to chance. Some games have a way of their own of deciding it, which is what they do until you say otherwise: `starts` is what that's called.
  const goFirst = store.settings.goFirst;
  function drawFirst(two) {
    const own = two?.starts, off = !!two?.solo || lineup.length < 2 || !!own && lineup.some(Online.isFriend); $('firstGo').hidden = off; if (off) return;
    const names = lineup.map(id => [id, player(id).name]), was = goFirst[playing]; $('firstPick').replaceChildren(...(own ? [['', own], ...names] : [...names, ['chance', 'Leave it to chance']]).map(([value, textContent]) => el('option', { value, textContent })));
    $('firstPick').value = own ? lineup.includes(was) ? was : '' : was === 'chance' ? was : lineup[0]; $('firstNote').textContent = own ? two.startsNote || '' : was === 'chance' ? 'Somebody’s picked at random when you press Start.' : '';
    $('firstPick').onchange = () => { const to = $('firstPick').value; if (own || to === 'chance') { if (to) goFirst[playing] = to; else delete goFirst[playing]; } else { delete goFirst[playing]; while (lineup[0] !== to) lineup.push(lineup.shift()); } save(); drawRoster(); };
  }
  function starter(name, ids) { return Online.far(ids) ? -1 : ids.indexOf(goFirst[name]); } // for the games with a way of their own: which player you've said goes first, or -1
  function inTurn(ids) { ids = [...ids]; if (goFirst[playing] === 'chance' && !rival()?.starts) for (let n = Math.floor(Math.random() * ids.length); n > 0; n--) ids.push(ids.shift()); return ids; }
  // Games for two: who has the dark pieces and who has the light ones, and what they look like. Whoever goes first comes first.
  const SIDES = ['Dark', 'Light'];
  let showing = ''; // whose choice of material is open
  function drawSides(two) {
    $('sides').hidden = !two; if ($('sides').hidden) return;
    const focus = document.activeElement?.closest?.('#sides') && document.activeElement, back = focus && [focus.name, focus.value];
    const sides = two.places || two.sides || SIDES; if (two.choices) $('sides').replaceChildren(...two.choices((part, called) => madeOf(two, part, 'The', called), drawRoster, lineup)); else $('sides').replaceChildren(el('legend', { textContent: two.noun[0].toUpperCase() + two.noun.slice(1) }), ...two.parts.map((part, i) => {
      const other = 1 - i, who = el('select', { name: 'who-' + part, onchange: () => {
        const was = lineup[i], id = who.value; if (lineup[other] === id) lineup[other] = was;
        lineup[i] = id; lineup[other] ??= everyone().find(p => p.id !== id).id; if (lineup.some(Online.isFriend) && lineup.every(x => levelOf(player(x)))) lineup[other] = store.players[0].id; drawRoster(); // a friend plays a person
      } }, ...(lineup[i] ? [] : [el('option', { value: '', textContent: 'Choose…' })]), ...[['People', store.players], ['Friends online', store.online.friends.filter(p => Online.linked(p.id))], ['Computer opponents', Computer.OPPONENTS]].filter(([, list]) => list.length).map(([label, list]) => el('optgroup', { label }, ...list.map(p => el('option', { value: p.id, textContent: levelOf(p) > 0 ? `${p.name} (level ${levelOf(p)})` : p.name })))));
      who.value = lineup[i] || ''; who.setAttribute('aria-label', `Who has the ${sides[i].toLowerCase()} ${two.noun}`);
      return el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: sides[i] }), i || two.places ? '' : 'Goes first'), who, ...madeOf(two, part, sides[i]));
    }));
    if (back) document.querySelector(`#sides [name="${back[0]}"]${/^(disc|shape|pencil)/.test(back[0]) ? `[value="${back[1]}"]` : ''}`)?.focus();
  }
  function madeOf(two, part, whose, called) { // what they're made of: a button that opens the same pictures as Table style
    const now = LOOKS[part][look[part]], made = el('button', { type: 'button', className: 'made', name: 'made-' + part, onclick: () => { showing = showing === part ? '' : part; drawRoster(); } }, two.disc(now.hex, part), el('span', { textContent: now.name }));
    made.setAttribute('aria-expanded', showing === part); made.setAttribute('aria-label', `${called || `${whose} ${two.noun}`}: ${now.name}. Change`);
    return [made, ...(showing === part ? [...(['table', 'tablewood'].includes(part) ? [el('p', { className: 'note', textContent: $('tableNote').textContent })] : []), el('div', { className: 'looks' }, ...lookTiles([part], 'disc-', drawRoster)[part])] : [])];
  }
  function editPlayer(p) {
    editing = p;
    const theirs = Computer.OPPONENTS.includes(p); $('formTitle').textContent = p ? `${theirs ? 'Rename' : 'Edit'} ${p.name}` : 'Add a player';
    $('playerUsual').hidden = !theirs || p.name === p.usual; if (theirs) $('playerUsual').textContent = `Back to ${p.usual}`;
    $('playerSave').textContent = p ? 'Save' : 'Add player';
    $('playerForm').hidden = !p && !adding; $('addPlayer').hidden = !$('playerForm').hidden;
    $('playerCancel').hidden = !p && !store.players.length; $('playerError').textContent = '';
    $('playerName').value = p ? p.name : ''; 
  }
  // The games with dice come with one set of them, which everybody uses. You can choose what colour it is.
  function applyDice() { colourDice(); refreshControls(); for (const b of Object.values(boards)) b.dyeDice?.(); }
  const drawDice = () => drawDyes($('diceColour'), $('colours')); // in Who's playing? and in Table style, so it can be changed during a game too
  function drawDyes(field, box) {
    const name = playing, has = name === 'fivedive' || !!rival()?.dyeDice; field.hidden = !has; if (!has) return; const now = COLOURS[store.settings.diceOf[name]] ? store.settings.diceOf[name] : 'ivory', back = box.contains(document.activeElement);
    box.replaceChildren(...Object.entries(COLOURS).map(([k, c]) => {
      const i = el('input', { type: 'radio', name: box.id || 'dye', value: k, checked: k === now, onchange: () => { store.settings.diceOf = { ...store.settings.diceOf, [name]: k }; save(); applyDice(); } });
      i.setAttribute('aria-label', c.name);
      return el('label', { title: c.name }, i, chip(k));
    })); if (back) box.querySelector(':checked').focus();
  }
  let adding = false; // the form stays open while you add people
  $('addPlayer').onclick = () => { adding = true; editPlayer(null); $('playerName').focus(); };
  $('playerForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('playerName').value.trim().replace(/\s+/g, ' ');
    if (!name) { $('playerError').textContent = 'Type a name first.'; return; }
    if (everyone().some(p => p !== editing && p.name.toLowerCase() === name.toLowerCase())) { $('playerError').textContent = `There’s already a player called ${name}.`; return; }
    if (Computer.OPPONENTS.includes(editing)) { editing.name = name; if (name === editing.usual) delete store.names[editing.id]; else store.names[editing.id] = name; }
    else if (editing) editing.name = name;
    else { // their colour's a start for the games where everyone has a counter
      const colour = Object.keys(COLOURS).find(c => !store.players.some(x => x.colour === c)) || 'red', p = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), name, colour };
      store.players.push(p); if (lineup.length < seats()) lineup.push(p.id);
    }
    save(); editPlayer(null); drawRoster(); $(adding ? 'playerName' : 'addPlayer').focus();
    if (rival()) rival().show(); else if (game) { picked = null; refreshSheet(); refreshControls(); placeButtons(); colourDice(); computerTurn(); }
  });
  $('playerUsual').onclick = () => { $('playerName').value = editing.usual; $('playerForm').requestSubmit(); };
  $('playerCancel').onclick = () => { if (!editing) adding = false; editPlayer(null); };
  async function removePlayer(p) {
    const n = scoresOf(p.id).length + Object.values(boards).reduce((a, b) => a + b.data.games.filter(g => g.ids.includes(p.id)).length, 0), sat = game && !over && game.ids.includes(p.id) || anyBoard(b => b.game && !b.over && b.game.ids.includes(p.id));
    const text = (n ? `This also deletes ${n === 1 ? 'the result of their 1 saved game' : `the results of their ${n} saved games`}.` : 'They have no saved scores.') + (sat ? ' It ends the game in progress too.' : '') + ' You can’t undo this.';
    if (!await ask(`Remove ${p.name}?`, text, 'Remove player')) return;
    store.players = store.players.filter(x => x !== p); if (Online.isFriend(p.id)) Online.forget(p);
    store.games = store.games.map(g => ({ ...g, results: g.results.filter(r => r.id !== p.id) })).filter(g => g.results.length);
    delete store.dice[p.id];
    lineup = lineup.filter(id => id !== p.id); store.lineup = store.lineup.filter(id => id !== p.id);
    if (game && game.ids.includes(p.id)) { game = store.current = null; over = false; picked = null; if (playing === 'fivedive') showGame(); }
    for (const b of Object.values(boards)) b.forget(p.id);
    save(); editPlayer(null); if ($('playersDialog').open) drawRoster();
  }
  let fromShed = false; // if you change your mind you go back to where you came from
  $('playersDialog').addEventListener('close', () => { if (fromShed && !$('playersDialog').open) { fromShed = false; openHome(); } });
  // The settings of the game you're about to start, which this window has a button for. The ones that a game goes by all the way through, such as hints and undo, are only saved when you start it, so an unfinished one keeps what it had.
  let coming = {};
  function drawNext() {
    const g = Games.by[playing], far = lineup.some(Online.isFriend), on = key => coming[key] ?? store.settings[key], [undo_, hints_] = [g.undo, g.ownHint || g.hint && [g.hint]].map(k => k ? !far && !!on(k[0]) : null), said_ = [undo_ === null ? '' : `Undo is ${undo_ ? 'on' : 'off'}`, hints_ === null ? '' : `hints are ${hints_ ? 'on' : 'off'}`].filter(Boolean).join(' and ');
    $('nextNote').textContent = `The rules, the help you get and everything else you can choose. ${far ? 'There’s no undo with a friend online, and there are no hints.' : said_ && said_ + '.'}`;
  }
  $('nextSettings').onclick = () => openSettings(playing, true);
  $('startGame').onclick = () => { fromShed = false; delete before.playersDialog; Object.assign(store.settings, coming); coming = {}; save(); $('playersDialog').close(); const ids = inTurn(lineup); if (rival()) rival().start(ids); else startGame(ids); };
  $('swapSides').onclick = () => { lineup.reverse(); drawRoster(); };

  // High scores
  function openScores() {
    const all = store.games.flatMap(g => g.results.map(r => ({ ...r, date: g.date, hints: g.hints?.[r.id] }))).filter(r => !levelOf(player(r.id))).sort((a, b) => b.score - a.score || a.date - b.date);
    const day = d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    const cell = (v, cls = '') => el('td', { className: cls }, v);
    const name = p => cell(el('span', {}, p.name, levelOf(p) ? el('small', { textContent: Online.isFriend(p.id) ? 'Online' : rival()?.luck ? 'Computer' : `Level ${levelOf(p)} computer` }) : ''), 'l name');
    const hinted = (td, n) => { if (n) td.firstChild.append(el('small', { textContent: Hints.many(n) })); return td; };
    const table = (heads, rows) => el('div', { className: 'wide' }, el('table', { className: 'scores' }, el('thead', {}, el('tr', {}, ...heads.map(([t, l]) => el('th', { textContent: t, className: l ? 'l' : '', scope: 'col' })))), el('tbody', {}, ...rows)));
    const two = rival(), count = two ? two.data.games.length : store.games.length;
    $('scoresTitle').textContent = two ? `${two.name} results` : 'High scores'; $('resetScores').textContent = two ? 'Reset results…' : 'Reset scores…'; $('resetScores').disabled = !count;
    if (two) $('scoresBody').replaceChildren(...two.results(table, cell, name, day));
    else if (!store.games.length) $('scoresBody').replaceChildren(el('p', { className: 'note', textContent: 'No finished games yet. Scores appear here at the end of each game.' }));
    else {
      const people = everyone().map(p => {
        const s = scoresOf(p.id), pts = s.map(r => r.score);
        // A win needs at least one opponent.
        const wins = store.games.filter(g => g.results.length > 1 && g.results.some(r => r.id === p.id && r.score === Math.max(...g.results.map(x => x.score)))).length;
        return { p, games: s.length, best: Math.max(...pts), avg: Math.round(pts.reduce((a, b) => a + b, 0) / pts.length), wins, y: s.reduce((a, r) => a + r.fivedives, 0) };
      }).filter(x => x.games).sort((a, b) => b.best - a.best);
      $('scoresBody').replaceChildren(
        el('h3', { textContent: 'Best games' }),
        table([['', 1], ['Player', 1], ['Score'], ['Date']], all.slice(0, 10).map((r, i) => el('tr', {}, cell(String(i + 1), 'l'), hinted(name(player(r.id)), r.hints), cell(Hand.number(r.score, 'hs' + i), 'pts'), cell(day(r.date))))),
        el('h3', { textContent: 'Player records' }),
        table([['Player', 1], ['Best'], ['Average'], ['Games'], ['Wins'], ['Five of a kind']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.best, 'pr' + x.p.id), 'pts'), ...[x.avg, x.games, x.wins, x.y].map(v => cell(String(v)))))));
    }
    if (!$('scoresDialog').open) $('scoresDialog').showModal();
  }
  $('resetScores').onclick = async () => {
    const two = rival(); if (two) {
      const n = two.data.games.length, name = two.proper ? two.name : two.name.toLowerCase();
      if (!await ask(`Reset ${name} results?`, `This deletes the results of ${n === 1 ? 'the 1 finished game' : `all ${n} finished games`} of ${name}, for every player. Players, the other games’ scores and any game in progress are kept. You can’t undo this.`, 'Reset results')) return;
      two.data.games.length = 0; save(); return openScores();
    }
    const n = store.games.length;
    if (!await ask('Reset all scores?', `This deletes the scores and statistics from ${n === 1 ? 'the 1 finished game' : `all ${n} finished games`} of Five Dice, for every player. Players, the other games’ results and any game in progress are kept. You can’t undo this.`, 'Reset scores')) return;
    store.games = []; store.dice = {}; save(); openScores();
  };

  // Settings
  $('setTotals').onchange = e => { store.settings.totals = e.target.checked; save(); if (!busy) refreshSheet(); };
  // How the game that's out is seen: the same as all the others or, if each game remembers its own, however it was last time. One that hasn't been changed yet goes by the settings.
  const sees = key => store.settings.ownViews && store.settings.views[playing]?.[key] || store.settings[key];
  const seen = (key, v) => { if (store.settings.ownViews) store.settings.views = { ...store.settings.views, [playing]: { ...store.settings.views[playing], [key]: v } }; else if (key === 'view') store.settings.view = v; save(); };
  const looking = () => { const v = sees('view'); return v === 'top' && !Games.by[playing]?.above ? 'medium' : v; }, angle = () => ({ low: 1, medium: 0, top: -1 })[looking()] ?? 0; // from straight above only suits some of them
  const setAngle = () => { Table3D.setView(angle()); rival()?.lie?.(); }; // what's standing up in your hand has to lie down to be seen from above
  const useView = () => { wide = FAR[sees('zoom')] ?? 1; setAngle(); Table3D.setWide(wide); drawView(); };
  $('setView').onchange = e => { store.settings.view = e.target.value; save(); drawView(); look_(setAngle); };
  $('setOwnViews').onchange = e => { store.settings.ownViews = e.target.checked; save(); viewRows(); look_(useView); };
  function viewRows() { // with a view for each game, there's nothing to choose for all of them
    const on = store.settings.ownViews; for (const k of ['View', 'Zoom']) { $('set' + k).disabled = on; $('set' + k).closest('.setting').classList.toggle('locked', on); }
  }
  // The button for it, in play. There's nothing to see from lower down in darts, or in Dots and Boxes, which is all on paper.
  function drawView() { $('openStyle').textContent = $('styleTitle').textContent = playing === 'darts' ? 'Board style' : 'Table style'; $('changeView').textContent = { medium: 'Higher view', low: 'Lower view', top: 'Top down view' }[nextView()]; $('changeZoom').textContent = wide ? 'Zoom in' : 'Zoom out'; /* in, in again, and then all the way back out */ $('changeZoom').hidden = $('changeView').hidden = !hasGL || playing === 'darts'; }
  function nextView() { const v = looking(); return v === 'low' ? 'medium' : v === 'medium' && Games.by[playing].above ? 'top' : 'low'; } // up, up again if it goes that far, and then back down
  $('changeView').onclick = () => { seen('view', nextView()); drawView(); look_(setAngle); };
  // How much of the table there is to see. Every game starts with the one from the settings, unless it remembers its own.
  const FAR = { in: 0, middle: 0.5, out: 1 }; let wide = 0, zoomed = 0; const setZoom = to => { wide = FAR[to]; drawView(); look_(() => Table3D.setWide(wide)); if (playing === 'dominoes') rival().refresh(); };
  const zoomTo = to => { const name = Object.keys(FAR).find(k => FAR[k] === to); if (!name) return; seen('zoom', name); setZoom(name); }; $('changeZoom').onclick = () => zoomTo(wide ? wide - 0.5 : 1);
  // The mouse wheel does it too, a step at a time however fast it's turned: forwards to go closer, and back to see more. Not when it's turning a piece you've picked up (sea.js and effect.js say so first), or over something that scrolls.
  addEventListener('wheel', e => {
    if (e.turning || e.ctrlKey || !e.deltaY || wide === (e.deltaY > 0 ? 1 : 0) || e.timeStamp - zoomed < 300 || Shed.moving || $('changeZoom').hidden || document.querySelector('dialog[open]')) return;
    for (let n = e.target; n instanceof Element; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(n).overflowY)) return; zoomed = e.timeStamp; zoomTo(wide + (e.deltaY > 0 ? 0.5 : -0.5));
  }, { passive: true });
  // If the mouse has buttons at the side, they change the angle: forward for a higher view and back for a lower one, stopping at each end. They'd go forward and back a page if we let them, and the games mustn't see them, or they'd take them for a click.
  { const ANGLES = ['low', 'medium', 'top'], side = e => e.button === 3 || e.button === 4; let ours = false;
    const lean = up => { if (Shed.moving || $('changeView').hidden || document.querySelector('dialog[open]')) return; const to = ANGLES[ANGLES.indexOf(looking()) + (up ? 1 : -1)]; if (!to || to === 'top' && !Games.by[playing].above) return; seen('view', to); drawView(); look_(setAngle); };
    addEventListener('pointerdown', e => { if (ours = side(e)) e.stopImmediatePropagation(); }, { capture: true }); addEventListener('pointerup', e => { if (ours && side(e)) e.stopImmediatePropagation(); }, { capture: true });
    addEventListener('mousedown', e => { if (!side(e)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!(e.buttons & 7)) lean(e.button === 4); }, { capture: true }); // not while you're holding something
    for (const k of ['mouseup', 'auxclick']) addEventListener(k, e => { if (side(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true }); }
  $('setZoom').onchange = e => { store.settings.zoom = e.target.value; save(); setZoom(store.settings.zoom); };
  // The view moves to its new place, instead of jumping there.
  function look_(change) { if (inShed() || !hasGL || $('homeDialog').open) { change(); layout(); } else Table3D.glide(() => { change(); layout(); }, placeButtons).then(() => { if (playing === 'dots') { rival().settle(); placeButtons(); } }); }
  $('setEvening').onchange = e => { store.settings.evening = e.target.value; save(); useLight(); drawEvening(); };
  $('setVolume').oninput = e => { store.settings.volume = +e.target.value; Sound.setVolume(store.settings.volume); save(); useBack(); };
  $('setVolume').onchange = () => Sound.place();
  $('setGameVolume').oninput = e => { store.settings.gameVolume = +e.target.value; Sound.setGames(store.settings.gameVolume); save(); };
  $('setGameVolume').onchange = () => Sound.place();
  $('setCradleVolume').oninput = e => { store.settings.cradleVolume = +e.target.value; save(); };
  $('setCradleVolume').onchange = () => cradleSound(0.8);
  const cradleSound = v => Sound.clack(v * store.settings.cradleVolume * ($('homeDialog').open && !$('settingsDialog').open ? 0.6 : 1)); // it's quieter from across the shed
  // Each slider says how far along it is, or that it's off.
  const howFar = () => { for (const s of document.querySelectorAll('.setting.slider input')) { s.parentElement.querySelector('output').textContent = +s.value ? Math.round(s.value * 100) + '%' : 'Off'; } };
  $('settingsDialog').addEventListener('input', howFar);

  // The games' own settings, as their page files give them.
  const isOn = n => n.type === 'checkbox' ? n.checked : n.value, turn = (n, to) => { if (n.type === 'checkbox') n.checked = to; else n.value = to; };
  let forNext = false; // whether the settings are being chosen from Who's playing?, for a game that hasn't started
  for (const g of Games.all) for (const o of g.options) $(o.id).onchange = e => {
    const to = o.number ? +isOn(e.target) : isOn(e.target); if (forNext && o.live) { coming[o.key] = to; return; } store.settings[o.key] = to; save(); hintRows(); const b = boards[g.name], out = playing === g.name; if (!b) { if (out) { refreshSheet(); refreshControls(); } return; }
    if (typeof o.then === 'function') o.then(b, out); else if (o.then === 'refresh' || o.then === 'refreshIfOut' && out) b.refresh(); else if (o.then === 'showIfOut' && out) b.show();
  };
  $('setExit').onchange = e => { store.settings.confirmExit = e.target.checked; save(); };

  // Background sound. Recordings vary a lot in loudness, so each has its own volume.
  const useBack = () => Backdrop.set({ on: store.settings.back, volumes: store.settings.backVolumes, master: store.settings.volume, raining: () => Weather.rain });
  const MIX = [['warm', 'spring-summer', 'Spring and summer'], ['cold', 'autumn-winter', 'Autumn and winter'], ['rain', Backdrop.RAIN, 'Rain']], volumeSlider = id => $(`set${id[0].toUpperCase() + id.slice(1)}Volume`);
  async function findBack() { // looked for again whenever Settings opens, so a new file is noticed. What's playing carries on if it's still the right one
    const now = Village.season(); await Backdrop.look(now); useBack(); if (now !== Village.season()) return;
    $('backState').textContent = MIX.map(([, base, name]) => `${name}: ${Backdrop.fileOf(base) || 'no recording yet'}.`).join(' ');
    for (const [id, base] of MIX) { const file = Backdrop.fileOf(base); $(id + 'VolumeRow').hidden = !file; volumeSlider(id).value = Backdrop.volumeOf(file); $(id + 'When').textContent = [Backdrop.SEASONS[now], Backdrop.RAIN].includes(base) ? '' : 'Not playing at this time of year.'; }
    howFar(); if ($('settingsDialog').open && widest?.d === $('settingsDialog')) widen(widest.d, widest.box, true); // there may be more sliders than when it was measured
  }
  addEventListener('weatherchange', useBack);
  $('setWeather').onchange = e => { store.settings.weather = e.target.value; save(); Weather.choose(store.settings.weather); };
  $('setBack').onchange = e => { store.settings.back = e.target.checked; save(); useBack(); };
  for (const [id, base] of MIX) volumeSlider(id).oninput = e => { store.settings.backVolumes[Backdrop.fileOf(base)] = +e.target.value; save(); useBack(); Backdrop.sample(base); }; // you hear it while you're setting it, even when it's dry outside or after dark, but not at the wrong time of year
  // Not a link: the game's own browser forgets sign-ins, and the save waits until its windows are all closed.
  $('copyFreesound').onclick = async e => {
    const b = e.target;
    try { await navigator.clipboard.writeText('https://freesound.org/'); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => { b.textContent = 'Copy address'; }, 2000);
  };

  const root = document.documentElement;

  // Table style
  const clash = { dark: 'light', light: 'dark', darkside: 'lightside', lightside: 'darkside', darkmen: 'lightmen', lightmen: 'darkmen', ones: 'twos', twos: 'ones', bones: 'spots', spots: 'bones', gamfirst: 'gamsecond', gamsecond: 'gamfirst', hitpegs: 'misspegs', misspegs: 'hitpegs', mahtiles: 'mahbacks', mahbacks: 'mahtiles' }; // the two sides of a game, which can't be made of the same thing
  const gone = new Set(); // a part that was made of something there isn't any more goes back to how it started, unless the other side's like that
  const look = store.settings.look = Object.fromEntries(Object.entries(LOOKS).map(([part, all]) => {
    const want = store.settings.look[part]; if (!all[want]) gone.add(part); return [part, all[want] ? want : FIRST_LOOK[part]];
  }));
  for (const part of gone) if (clash[part] && look[part] === look[clash[part]]) look[part] = look[clash[part]] === FIRST_LOOK[clash[part]] ? Object.keys(LOOKS[part]).find(k => k !== look[part]) : FIRST_LOOK[clash[part]];
  function useLook() {
    Table3D.setLook(look); showShed(); Sound.setSurfaces(rival() ? LOOKS[rival().rim][look[rival().rim]].sound : LOOKS.tray[look.tray].sound, LOOKS.table[look.table].sound); useLight();
  }
  // Which game is set out on the table in the shed: the last one that was played there. Until there's been one, it's the cards.
  // One that's been put away in Customise your shed isn't left out on the table either, unless a friend's asked you to play it.
  const stowed = name => typeof Rearrange !== 'undefined' && Rearrange.hides(name) && !(name === playing && (rival() ? rival().game : game)?.net);
  const onTable = () => { if (playing !== 'darts' && (rival() ? rival().game : game)) store.table = playing; return GAMES[store.table] && store.table !== 'darts' && !stowed(store.table) ? store.table : ''; }; // which game's out on the table, or none before you've played anything
  Table3D.setSheet(all => boards.dots.onTable(all));
  const showShed = (out = ['out', 'klondike'].includes(Shed.near) ? playing : onTable()) => { /* at the table it's the game in front of you, even before anyone's started it */ const of = (part, k) => LOOKS[part][look[part]] && look[part]; Cards.pattern = look.klonpattern; Shed.show({ barrels: look.dartbarrels, frame: look.dartframe, out, table: look.table, tablewood: look.tablewood, back: look.klonback, pencils: boards.dots?.spare || [], tower: ['hanoidiscs', 'hanoiothers', 'hanoibase'].map(k => look[k]), posts: boards.hanoi?.standing() || null, cube: boards.cube?.onSill() || null, darts: boards.darts?.stuck || null, chalk: boards.darts?.slate || null, game: boards.klondike?.game || null }); Closeup.show({ barrels: look.dartbarrels, back: look.klonback }); };
  // Evening light: 'off', 'on', or 'auto' to follow the sun outside. The score sheet and windows are lit by
  // the same lamp as the table, so their colours change with it. `eve` runs from 0, full day, to 1.
  if (typeof store.settings.evening === 'boolean') store.settings.evening = store.settings.evening ? 'on' : 'off'; // saves from before 'auto'
  const PAPERS = { '--paper': ['#f9f5e8', '#f3e8cd'], '--paper-2': ['#efe8d3', '#e0cfa6'], '--paper-lit': ['#fffdf4', '#faf0d8'] };
  const blend = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  let eve = null, fade = 0;
  function setEve(v) {
    eve = v; Table3D.setEvening(v); Shed.setEvening(v); haunt();
    for (const [k, [day, dark]] of Object.entries(PAPERS)) root.style.setProperty(k, blend(day, dark, v));
    usePaper();
  }
  const haunt = () => Festive.haunt($('shed').parentElement, eve > 0.6);
  function useLight() {
    const { evening } = store.settings, to = Daylight.light(evening), from = eve, mine = ++fade;
    if (from === null || calm.matches || Math.abs(to - from) < 0.04) { if (to !== from) setEve(to); return; } // following the sun, each step is too small to see
    Table3D.animate(2500 * Math.abs(to - from) + 300, t => { if (mine === fade) setEve(t < 1 ? from + (to - from) * t * t * (3 - 2 * t) : to); });
  }
  const today = () => Village.season() + Daylight.special() + Daylight.now().toDateString(); let day = today();
  function newDay() { day = today(); useLight(); findBack(); Shed.redraw(); haunt(); } // the season or the date has changed, so the shed looks and sounds different
  setInterval(() => { if (day === today()) useLight(); else newDay(); midnight(); }, 20000); addEventListener('daychange', () => { newDay(); midnight(); });
  let toll = null; function midnight() { clearTimeout(toll); const left = -Daylight.newYear(); if (left > 0 && left <= 45) toll = setTimeout(newDay, left * 1000); } // on New Year's Eve it's a new day on the stroke of twelve, for the fireworks
  function drawEvening() {
    const t = store.settings.evening === 'auto' && Daylight.tonight(), at = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    $('eveningNote').textContent = !t ? '' : t === 'day' ? 'It stays light all evening today.' : t === 'night' ? 'It’s dark all day today.'
      : t.to ? `Today it comes on gradually from ${at(t.from)} to ${at(t.to)}.` : `Today it starts to come on at ${at(t.from)}.`;
  }
  function drawLooks() {
    const parts = PARTS[playing];
    for (const part of Object.keys(LOOKS)) { const f = $('look-' + part).parentElement; f.hidden = !parts.includes(part); }
    const focus = document.activeElement?.closest?.('.looks, .pencils') && document.activeElement, back = focus && [focus.name, focus.value];
    for (const [part, tiles] of Object.entries(lookTiles(parts, 'look-', drawLooks))) $('look-' + part).replaceChildren(...tiles);
    const pens = rival()?.pencils?.(drawLooks) || []; $('dotPencils').firstElementChild.textContent = playing === 'dots' ? 'Pencils and boxes' : playing === 'darts' ? 'Flights' : 'Counters'; $('dotPencils').hidden = !pens.length; $('dotPencils').lastElementChild.replaceChildren(...pens);
    drawDyes($('styleDice'), $('styleDice').lastElementChild);
    if (back) document.querySelector(`[name="${back[0]}"][value="${back[1]}"]`)?.focus();
  }
  // A picture with a name for everything these parts of the table can be made of. `then` draws them again after one is picked.
  const viewOf = x => ['table', 'tablewood'].includes(x.part) ? 'corner' : ['snaketray', 'serpents', 'ladders', 'dartframe', 'dartbarrels'].includes(x.part) ? x.part : ['klonback', 'klonpattern'].includes(x.part) ? 'back' : ''; // the table has a picture of its corner, as there's hardly any of it to see round some boards
  function lookTiles(parts, prefix, then) {
    const items = parts.flatMap(part => Object.keys(LOOKS[part]).map(k => ({ part, k })));
    const pics_ = {}; if (hasGL) for (const view of new Set(items.map(viewOf))) pics_[view] = Table3D.previews(items.filter(x => viewOf(x) === view).map(({ part, k }) => ({ ...look, [part]: k })), 168, 99, view);
    const pics = hasGL ? items.map(x => pics_[viewOf(x)].shift()) : items.map(() => document.createElement('canvas'));
    return Object.fromEntries(parts.map(part => [part, items.map((x, i) => [x, pics[i]]).filter(([x]) => x.part === part).map(([x, pic]) => {
      const input = el('input', { type: 'radio', name: prefix + part, value: x.k, checked: look[part] === x.k, disabled: look[clash[part]] === x.k, onchange: () => { look[part] = x.k; save(); useLook(); rival()?.refresh(); then(); } }); // both sides can't be red, nor a domino's spots the same as the rest of it, and so on
      return el('label', {}, input, pic, el('span', { textContent: LOOKS[part][x.k].name }));
    })]));
  }
  // The table's the same one whatever's being played, so it can be chosen in the shed's settings too.
  function drawPointers() {
    const { FLIGHTS, flight, picture, choose } = Pointer; $('genPointer').textContent = FLIGHTS[flight].name; if ($('gen-pointer').childElementCount) { for (const i of $('gen-pointer').querySelectorAll('input')) i.checked = i.value === flight; return; }
    $('gen-pointer').replaceChildren(...Object.keys(FLIGHTS).map(k => el('label', {}, el('input', { type: 'radio', name: 'gen-pointer', value: k, checked: k === flight, onchange: () => { store.settings.pointer = k; save(); choose(k); drawPointers(); } }), picture(k, 168, 99), el('span', { textContent: FLIGHTS[k].name }))));
  }
  function drawTables() {
    const ids = { table: 'genTop', tablewood: 'genEdge' }, on = document.activeElement?.closest?.('#gen-table, #gen-tablewood') && [document.activeElement.name, document.activeElement.value];
    for (const [part, tiles] of Object.entries(lookTiles(Object.keys(ids), 'gen-', drawTables))) { $('gen-' + part).replaceChildren(...tiles); $(ids[part]).textContent = LOOKS[part][look[part]].name; }
    if (on) document.querySelector(`[name="${on[0]}"][value="${on[1]}"]`)?.focus();
  }
  $('openStyle').onclick = () => whenStill(() => { remember('styleDialog'); $('styleDialog').showModal(); drawLooks(); widen($('styleDialog'), $('styleParts')); $('styleDialog').scrollTop = 0; });

  // Changes show straight away, so you can see them. Cancel, or Esc, puts everything back as it was when the window opened.
  const before = {}; // for each window that's open
  const remember = id => { before[id] = JSON.stringify(store.settings); wasFull = full; }; let wasFull = false;
  function putSettings(then) { // changes to these ones, straight away
    const { zoom, ownViews } = store.settings;
    Object.assign(look, then.look); Object.assign(store.settings, then, { look }); save(); nameWindow();
    Sound.setVolume(then.volume); Sound.setGames(then.gameVolume); if (then.zoom !== zoom || then.ownViews !== ownViews) useView(); else setAngle(); drawView(); layout(); Table3D.setWear(then.wear); Shed.setWear(then.wear); Spider.show(!then.arachnophobia); Pointer.choose(then.pointer); Weather.choose(then.weather); useQuality(); useLook(); useBack(); usePaper();
    if (!busy) refreshSheet(); for (const b of Object.values(boards)) b.refresh(); applyDice();
  }
  function putBack(id) {
    const was = before[id], then = was && was !== JSON.stringify(store.settings) && JSON.parse(was); delete before[id]; if (was && id === 'settingsDialog') { if (full !== wasFull) setFull(wasFull); coming = came; } if (id === 'playersDialog') coming = {}; if (then) putSettings(then);
  }
  for (const id of ['settingsDialog', 'styleDialog', 'playersDialog']) {
    const d = $(id); d.addEventListener('click', e => { if (e.target.closest('[data-keep]')) { delete before[id]; d.close(); } else if (e.target.closest('[data-cancel]')) { putBack(id); d.close(); } });
    d.addEventListener('close', () => { if (d.open) return; putBack(id); if (id === 'settingsDialog') { Backdrop.sample(''); if (forNext) { forNext = false; if ($('playersDialog').open) { drawRoster(); $('nextSettings').focus({ preventScroll: true }); } } } });
  }

  // Pausing stops everything exactly where it is: pieces in the air, the pencil, the sounds and the computer.
  let resume = null;
  function pause(on) {
    if (on === !!unpaused) return;
    if (on) unpaused = new Promise(r => { resume = r; }); else { unpaused = null; resume(); }
    Table3D.hold(on); Hand.hold(on); Sound.hold(on); Backdrop.set({ held: on });
    if (on) $('pauseDialog').showModal(); else $('pauseDialog').close();
  }
  $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false);
  $('pauseDialog').addEventListener('close', () => pause(false));
  $('pauseShed').onclick = () => { pause(false); whenStill(openHome); };
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'p' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.body.classList.contains('dragging')) return;
    if (unpaused) pause(false); else if (!document.querySelector('dialog[open]')) pause(true);
  });

  // Rules and About
  document.querySelectorAll('[data-dice]').forEach((n, i) => {
    const score = n.textContent.trim();
    n.replaceChildren(...[...n.dataset.dice].map(v => face(+v, 'die', '#fffdf6', '#1c2750', '#1c2750')));
    if (score) n.append(Hand.number(score, 'rule' + i));
  });
  // The rules, the settings and Table style are as wide as they need to be, in as many columns, for all of it to be seen without scrolling.
  // If the window's too small for that, they take what there is and scroll.
  let widest = null; const GAP = 34, EDGES = 52;
  // The shed's own settings are in tabs instead, one for each group. The window's as high as they need, up to a limit, so nothing moves as you go from one to another. Anything longer than that scrolls.
  let tabs = null, tabNow = 0;
  function tabTo(i, focus) {
    tabNow = (i + tabs.length) % tabs.length; tabs.forEach(([b, g], k) => { const on = k === tabNow; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; b.autofocus = on; g.hidden = !on; });
    const [b, g] = tabs[tabNow]; g.parentElement.scrollTop = 0; if (focus) b.focus();
  }
  function makeTabs(box) { // before the window's first opened
    if (!tabs) {
      const bar = el('div', { className: 'tabs', role: 'tablist' }), panes = el('div', { className: 'panes' });
      tabs = [...box.querySelectorAll('.group')].map((g, i) => {
        const b = el('button', { type: 'button', id: 'tab' + i, role: 'tab', textContent: g.querySelector('h3').textContent, onclick: () => tabTo(i) }); g.id ||= 'groupTab' + i; g.setAttribute('role', 'tabpanel'); g.setAttribute('aria-labelledby', b.id); b.setAttribute('aria-controls', g.id); bar.append(b); panes.append(g); return [b, g];
      });
      bar.onkeydown = e => { const to = { ArrowLeft: tabNow - 1, ArrowRight: tabNow + 1, Home: 0, End: -1 }[e.key]; if (to !== undefined) { e.preventDefault(); tabTo(to, true); } }; box.append(bar, panes); tabTo(0);
    }
  }
  function tabbed() {
    const panes = tabs[0][1].parentElement, d = $('settingsDialog'); d.classList.add('measuring'); let high = 0; const was = tabs.map(([, g]) => g.hidden), { paddingTop, paddingBottom } = getComputedStyle(panes); panes.style.height = '0px'; for (const [, g] of tabs) { for (const [, o] of tabs) o.hidden = o !== g; high = Math.max(high, panes.scrollHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) + 1); } tabs.forEach(([, g], i) => { g.hidden = was[i]; }); /* each one by itself, with everything that would have to be scrolled to */ panes.style.height = Math.min(high, Math.max(480, innerHeight * 0.92 - 200)) + 'px'; /* as much as there's room for */ d.classList.remove('measuring');
  }
  function widen(d, box, keep) { // keep: only ever add more
    d.classList.toggle('tabbed', box.dataset.for === 'shared'); if (box.dataset.for === 'shared') { widest = { d, box }; d.style.width = ''; d.classList.remove('whole', 'snug'); return tabbed(); }
    for (const b of box.querySelectorAll('.beside')) b.classList.toggle('big', (b.querySelector('figure :is(svg, canvas)')?.getBoundingClientRect().width || 0) > 240); // too big a picture to have words beside it in a column
    widest = { d, box }; const COLUMN = { settingsDialog: 390, styleDialog: 306 }[d.id] || 420, WIDE = d.id === 'playersDialog' && [0, 0, 1218, 1540], most = WIDE ? innerWidth - 24 >= WIDE[3] ? 3 : innerWidth - 24 >= WIDE[2] ? 2 : 1 : Math.max(1, Math.floor((innerWidth - 24 - EDGES + GAP) / (COLUMN + GAP))), groups = box.querySelectorAll('.group'), from = keep ? +box.dataset.columns || 1 : 1; d.classList.add('measuring'); d.classList.remove('snug'); for (const g of groups) g.style.breakBefore = ''; // it's measured with everything folded up, so that unfolding something never changes the width: it scrolls instead
    for (let n = Math.min(from, most); n <= most; n++) { box.dataset.columns = n; box.style.columnCount = n > 1 ? n : ''; d.style.width = n > 1 ? `min(${WIDE ? WIDE[n] : n * COLUMN + (n - 1) * GAP + EDGES}px, calc(100vw - 24px))` : ''; d.classList.remove('whole'); if (d.scrollHeight <= d.clientHeight + 1) { d.classList.add('whole'); break; } if (n === most && (WIDE || groups.length)) { d.classList.add('snug'); if (d.scrollHeight > d.clientHeight + 1) d.classList.remove('snug'); else d.classList.add('whole'); } } { let x = null; for (const g of [...groups].map(g => [g, g.offsetLeft])) { if (x !== null && g[1] > x + 9) g[0].style.breakBefore = 'column'; x = g[1]; } } d.classList.remove('measuring'); // each group stays in the column it's in. // with all of it in sight, there's nothing to jump to
  }
  addEventListener('resize', () => { if (widest?.d.open) widen(widest.d, widest.box); });
  addEventListener('contextmenu', e => { if (!e.target.closest?.('#chatText, #chatLog, #playerName, #onlineName, #onlineTyped, #onlineCode')) e.preventDefault(); }); // the browser's own menu is only any use where there's something to copy or paste
  $('settingsDialog').addEventListener('toggle', e => { if (e.target.matches('details[open]')) e.target.scrollIntoView({ block: 'nearest' }); }, true);
  new MutationObserver(() => { if ($('playersDialog').open) widen($('playersDialog'), $('playersParts'), true); }).observe($('playersParts'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); // choosing somebody can add a few more things to choose
  $('openRules').onclick = () => { const d = $(rival()?.rules || 'rulesDialog'); RulePics.open(d); d.showModal(); widen(d, d.querySelector('.bits')); d.scrollTop = 0; };
  const help = () => { const d = $('helpRules'); d.showModal(); widen(d, d.querySelector('.bits')); d.scrollTop = 0; }; $('openHelp').onclick = help;
  $('aboutCopy').onclick = async () => { const b = $('aboutCopy'); try { await navigator.clipboard.writeText('https://github.com/manic232/Winnies-Game-Shed'); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; } setTimeout(() => { b.textContent = 'Copy address'; }, 2000); };
  $('openAbout').onclick = () => {
    $('aboutDialog').showModal(); $('aboutDialog').scrollTop = 0; $('aboutDice').hidden = !hasGL;
    if (hasGL) Table3D.showcase($('aboutDice'), ['blue', 'ivory', 'red', 'purple', 'teal'].map(k => [COLOURS[k].hex, COLOURS[k].pip, COLOURS[k].clear]), () => $('aboutDialog').open);
  };

  // Full screen. The launcher lets the game go straight there when it starts. Any other browser only allows it in answer to a click
  // or a key, so there the first one does it. While it's on, Esc goes to the game (hold it to leave).
  let asked = 0, full = false; // asked: when the browser last asked about closing, which also ends full screen; full: whether we should be in full screen now
  function setFull(on) { full = $('setFull').checked = on; if (on) goFull(); else if (document.fullscreenElement) document.exitFullscreen(); }
  const keepEsc = () => navigator.keyboard?.lock?.(['Escape'])?.catch(() => {});
  function goFull() {
    if (full && !document.fullscreenElement) root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); // if it's refused, it'll be asked for again with the next click
  }
  addEventListener('click', e => { if (!e.target.closest?.('#setFull, #exit, #askYes')) goFull(); }, { capture: true });
  addEventListener('keydown', e => {
    if (e.key === 'F11') { e.preventDefault(); if (!e.repeat) setFull(!document.fullscreenElement); }
    else if (e.key !== 'Escape') goFull();
  }, { capture: true });
  // Ctrl+S would have Edge ask where to save the page, which takes it out of full screen as well. The same goes for printing, finding, opening a file and making a bookmark, which are no use here.
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && ['s', 'p', 'f', 'g', 'o', 'd', 'u'].includes(e.key.toLowerCase())) e.preventDefault(); }, { capture: true });
  // Whether you're finding your way round with the keyboard, which is when the button you're on has an outline.
  addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) root.classList.add('tabbing'); }, { capture: true }); addEventListener('pointerdown', () => root.classList.remove('tabbing'), { capture: true });
  // F1 is for Help, in the shed and at a table, and puts it away again. Not on top of another window, though, or while you're on the way somewhere or have something in your hand.
  addEventListener('keydown', e => {
    if (e.key !== 'F1' || e.ctrlKey || e.altKey || e.metaKey) return; const d = $('helpRules'), taken = e.defaultPrevented; /* it's just put the page from the boxes back */ e.preventDefault(); if (e.repeat || taken) return; if (d.open) return d.close();
    if (!root.classList.contains('loading') && !walking && !Shed.moving && !document.body.classList.contains('dragging') && !document.querySelector('dialog[open]:not(#homeDialog, #pauseDialog)')) help();
  }, { capture: true });
  // In the window that the .exe opens, the F keys and the like would set off things of Edge's own: help, searching, its tools for programmers and so on. F11 is ours, and Alt+F4 still closes it. In an ordinary browser they're left alone.
  if (location.hash === '#exe') addEventListener('keydown', e => { const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey; if (/^f\d+$/.test(k) && k !== 'f11' && !e.altKey || ctrl && !e.altKey && (['r', 'h', 'j'].includes(k) || e.shiftKey && ['i', 'c', 'b', 'delete'].includes(k))) e.preventDefault(); }, { capture: true });
  document.addEventListener('fullscreenchange', () => { // left some other way: respect that
    $('setFull').checked = !!document.fullscreenElement; if (document.fullscreenElement) keepEsc(); else { $('unfull').hidden = true; if (!leaving && Date.now() - asked > 1000) full = false; }
  });
  $('setFull').onchange = e => setFull(e.target.checked);
  // The program that starts the game keeps the window's size and place. It can't see the settings, so a space with no width on the end of the window's name tells it not to.
  let clearing = false; const nameWindow = () => { document.title = `Winnie’s Game Shed – ${VERSION}${clearing ? '\u200C' : ''}${store.settings.keepWindow ? '' : '\u200B'}`; }; // the .exe reads these two, which can't be seen
  $('setUpdates').onchange = e => { store.settings.updates = e.target.checked; save(); };
  $('cacheRow').hidden = location.hash !== '#exe'; $('clearCache').onclick = e => { clearing = true; nameWindow(); e.target.disabled = true; e.target.textContent = 'Clears when you close'; }; // only the .exe can do it, once Edge has finished with the files
  $('setKeepWindow').onchange = e => { store.settings.keepWindow = e.target.checked; save(); nameWindow(); };
  // In full screen there's a button in the middle of the very top of the screen for going back to a window, when the mouse is up there. Browsers have one of their own, which the program that starts the game keeps out of the way.
  const TOP_ = location.hash === '#exe'; addEventListener('pointermove', e => {
    const b = $('unfull'), on = TOP_ && !!document.fullscreenElement && e.pointerType !== 'touch' && (e.clientY < 10 || !b.hidden && e.clientY < 56 && Math.abs(e.clientX - innerWidth / 2) < 60); if (b.hidden !== on) return;
    if (on) (document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('dialog[open]') || document.body).append(b); b.hidden = !on; // it goes in whichever window's in front, the shed included, or it couldn't be clicked
  });
  $('unfull').onclick = e => { e.stopPropagation(); setFull(false); $('unfull').hidden = true; };
  $('setStartFull').onchange = e => { store.settings.fullscreen = e.target.checked; save(); };
  const useQuality = () => { Quality.full = store.settings.sharpMoves; const was = Quality.k; Quality.set(store.settings.quality); if (Quality.k === was) return; layout(); Table3D.redraw(); Shed.redraw(); };
  $('setSharp').onchange = e => { store.settings.sharpMoves = e.target.checked; save(); useQuality(); };
  $('setQuality').onchange = e => { store.settings.quality = e.target.value; save(); useQuality(); };
  $('setWear').onchange = e => { store.settings.wear = e.target.checked; save(); Table3D.setWear(store.settings.wear); Shed.setWear(store.settings.wear); usePaper(); };

  $('setArachnophobia').onchange = e => { store.settings.arachnophobia = e.target.checked; save(); Spider.show(!e.target.checked); };

  // The list of games, which is also the first thing you see.
  nameWindow();
  document.querySelectorAll('[data-version]').forEach(n => { n.textContent = VERSION; });
  const andList = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  let started = false; // whether we've been in the shed since the game was opened
  function setTable(out) { $('playKlondike').hidden = !out; $('playKlondike').setAttribute('aria-label', out === 'klondike' ? 'The card table' : `The table, with ${GAMES[out]} on it`); }
  addEventListener('shelfchange', () => { if (Shed.near || walking || !$('homeDialog').open) return; const out = onTable(); setTable(out); showShed(out); }); // a game's been put away, or got out again
  function openHome() {
    const back = Shed.near, out = onTable(); if (back) $('homeDialog').showModal(); if (back === 'out') rival()?.setDown?.();
    if (out && playing !== out && out !== 'klondike') enter(out); setTable(out);
    $('fivediveState').textContent = inPlay() ? `Carry on: ${andList(game.ids.map(id => player(id).name))}, round ${Math.floor(game.turn / game.ids.length) + 1} of 13` : '1 to 6 players, people or computers';
    for (const [k, b] of Object.entries(boards)) if ($(k + 'State')) $(k + 'State').textContent = b.state();
    for (const k of Object.keys(GAMES)) if ($(k + 'Picture')) $(k + 'Picture').hidden = !hasGL;
    const ivory = [COLOURS.ivory.hex, COLOURS.ivory.pip, COLOURS.ivory.clear], covers = !hasGL ? [] : Games.all.filter(g => g.facts).map(g => () => { const c = $(g.name + 'Picture'); if (g.cover) g.cover(c, ivory); else Table3D.scenePortrait(c, g.name); if (g.name === onTable()) Shed.relid(); });
    const pictures = () => covers.forEach(paint => paint()), oneByOne = async () => { await wait(350); for (const paint of covers) { while (Shed.near === 'window') await wait(400); if (Shed.near || walking) return; paint(); await wait(40); } }; // the boxes were painted when the shed opened, so there's no hurry with them on the way back
    showShed(out); Table3D.rest(true); started = true; save(); if (!back) { $('homeDialog').showModal(); $('homeDialog').focus(); $('homeDialog').scrollTop = 0; Shed.redraw(); pictures(); } else Shed.leave($('homeDialog')).then(oneByOne);
  }
  $('openHome').onclick = () => whenStill(openHome);
  // Clicking away from the game, on the room or on the bare table round it, does the same as Leave table. It has to be a proper click, and not the end of a drag, or meant for something that's in your hand. A game can say for itself what counts as being on it. While the mouse is somewhere like that, the words Leave table go about under the arrow.
  { const bare = e => !walking && !document.querySelector('dialog[open]') && !document.body.classList.contains('dragging') && !rival()?.holding && e.target.matches?.('html, body, #near, #near *, #table, #squares, #bar, #controls, #controls .actions') && Shed.offTable(e, rival()?.around); let from = null, tip = false;
    const words = el('div', { id: 'leaving', textContent: 'Leave table' }), show = on => { if (on !== tip) root.classList.toggle('offTable', tip = on); }; words.setAttribute('aria-hidden', 'true'); document.body.append(words);
    addEventListener('pointerdown', e => { from = !e.button && e.isPrimary && bare(e) ? [e.clientX, e.clientY] : null; }, { capture: true });
    addEventListener('click', e => { const was = from; from = null; if (was && Math.hypot(e.clientX - was[0], e.clientY - was[1]) < 6 && bare(e)) { show(false); whenStill(openHome); } });
    addEventListener('pointermove', e => { const on = !e.buttons && e.pointerType !== 'touch' && bare(e); if (on) { const x = e.clientX, y = e.clientY, w = words.offsetWidth, h = words.offsetHeight; words.style.translate = `${x + 11 + w > innerWidth - 4 ? x - w - 5 : x + 9}px ${y + 27 + h > innerHeight - 4 ? y - h - 3 : y + 27}px`; } show(on); }); // on the arrow's other side, if there's no room for them
    for (const what of ['keydown', 'wheel', 'blur']) addEventListener(what, () => show(false), { capture: true, passive: true }); root.addEventListener('pointerleave', () => show(false)); } // something else might be under the mouse now, or nothing
  // Puts a game out on the table.
  const GAMES = Games.each(g => g.title);
  function enter(name) {
    playing = store.playing = name; save(); turnNo++;
    root.dataset.game = name; for (const n of document.querySelectorAll('#controls .actions')) n.classList.toggle('on', n.dataset.for === name); $('gameTitle').textContent = GAMES[name]; for (const n of document.querySelectorAll('.spotName')) n.textContent = Games.by[name]?.place || 'table'; $('openScores').textContent = rival() ? 'Results' : 'High scores';
    $('openStats').hidden = $('diceButtons').hidden = name !== 'fivedive'; $('openPlayers').hidden = $('openScores').hidden = !!rival()?.toy; // there's nobody to choose for a toy, and nothing to win
    for (const b of Object.values(boards)) b.hide(); Table3D.setPieces([]); Table3D.setStage(name); Table3D.rest(true); useView(); useLook();
    drawNet(); if (rival()) { layout(); rival().show(); layout(); } else showGame(); // once for the camera, and again when the slip and the buttons are there
  }
  // The ones without a box are on the windowsill, so they come from there.
  function fromSill(name) {
    const from = Shed.sill({ klondike: 'sill', dots: 'pad', hanoi: 'tower', cube: 'cube' }[name]), { K, cloth, z } = CARDTABLE; if (name === 'klondike') { const p = from?.at(0, from.thing.hh, from.thing.hd); return rival().fetch(p && [p[0] / K, (p[1] - TABLE_Y) / K, (p[2] - z) / K]); }
    if (rival().toy) return rival().fetch(from);
    const { foot, half } = rival().sits(), [x, y, o] = from ? from.ways : []; if (name === 'dots') return Unbox.fetch(from && { p: from.at(0, from.thing.hh, from.thing.hd * 2), axes: [x, o, y.map(v => -v)], size: from.thing.hw * from.unit / half }, foot, true); // the paper's leaning there
    return Unbox.fetch(from && { p: from.at(0, 0, from.thing.hd), axes: [x, y, o], size: from.thing.hw * from.unit / half }, foot);
  }
  // Walks up to it, wherever in the shed it is. The boxes on the shelf go out on the card table first.
  let walking = false; async function choose(name, quick) { // quick: we're just there, without the walk or the unpacking
    if (Shed.near && Shed.near !== 'window' || Shed.moving || walking) return; if (!hasGL) { if (playing !== name) enter(name); return $('homeDialog').close(); }
    walking = true; let flight = null; const fresh = !quick && onTable() !== name && !calm.matches && name !== 'darts', card = fresh && $(`play${name[0].toUpperCase() + name.slice(1)}`), boxed = card && Games.by[name].facts; if (boxed) await Unbox.ready(name, card); if (playing !== name) enter(name); else rival()?.show(); showShed(name === 'darts' ? onTable() : name); /* the game on the table stays there while you're at the dartboard, and its box stays on the floor */ const own = inShed(); layout(); if (boxed) { Unbox.bring(Shed.shelf(card)); Shed.take(card, Unbox.art); } else if (fresh) flight = fromSill(name); else flight = rival()?.pickUp?.(quick); await Shed.go(own ? name : 'out', own ? nearRegion() : Table3D.outlook(), angle(), wide, $('near'), quick);
    if (!own) Table3D.rest(false); if (boxed) { root.classList.add('unboxing'); await Unbox.open(); } else await flight; await Shed.take(null); /* the box is put down by the wall */ walking = false; $('homeDialog').close(); save(); root.classList.remove('unboxing'); rival()?.arrive?.(); layout(); if (own) Closeup.redraw();
  }
  // Back to where you were when the game was last closed, before the loading screen goes. A game that's been put away since then isn't there to go to.
  async function comeBack() {
    const at = store.at; try { if (at === 'window') await Shed.lookOut(true); else if (at && Object.hasOwn(GAMES, at) && !stowed(at)) await choose(at, true); } catch (e) { console.warn('Could not go back to where you were', e); } there = true; save();
  }
  addEventListener('lookout', save); // to the window, or back from it
  for (const g of Games.all) { Games.doorOf(g).onclick = () => choose(g.name); if (g.facts) $(g.name + 'Settings').onclick = () => openSettings(g.name); }
  $('playKlondike').onclick = $('playOut').onclick = () => choose(onTable()); // the card table, whatever's on it
  $('homeDialog').addEventListener('cancel', e => e.preventDefault());
  $('homeDialog').addEventListener('close', () => { if (!(rival() ? rival().game : game) && !leaving && !joining) { fromShed = true; openPlayers(); } });
  $('homeExit').onclick = () => $('exit').click();
  // The size and place that the window has the first time it's opened. An ordinary browser window can't be moved, and doesn't mind being asked.
  const still = ms => new Promise(r => setTimeout(r, ms));
  async function middle() {
    if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} await still(400); }
    const { availWidth: W, availHeight: H, availLeft: x = 0, availTop: y = 0 } = screen, w = Math.min(1440, W), h = Math.min(900, H); resizeTo(w, h); moveTo(x + Math.round((W - w) / 2), y + Math.round((H - h) / 2)); await still(150);
  }
  // The three resets, in the shed's settings, under General. For everything, loading the page again is the surest way of forgetting how things were. That takes it out of full screen, and Edge won't have it back for five seconds without a click, so then it waits for that behind the loading screen (see the end of this file).
  async function restart(ready) { leaving = wiped = true;
    const wait_ = el('p', { id: 'loading', textContent: 'Please wait . . .' }); wait_.setAttribute('role', 'status'); wait_.popover = 'manual'; root.classList.add('loading'); document.body.append(wait_); wait_.showPopover(); // the loading screen goes up now, over everything, or you'd see the shed come apart as the page goes
    Backdrop.set({ held: true }); await Promise.all([ready, still(900)]); location.reload(); } // the birds fade away first, as being cut off sounds like a knock
  // The ones with nothing to do are greyed out. A choice that's the same as if it had never been made doesn't count, and nor do the views that are only remembered when you've asked for that.
  const bare = v => v === null || v === '' || typeof v === 'object' && Object.values(v).every(bare), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const altered = k => {
    const now = store.settings[k];
    if (k === 'look') return Object.keys(LOOKS).some(part => look[part] !== FIRST_LOOK[part]);
    if (k === 'views') return store.settings.ownViews && !bare(now);
    if (k === 'diceOf') return Object.values(now).some(v => v !== 'ivory');
    if (k === 'backVolumes') return Object.entries(now).some(([file, v]) => v !== Backdrop.usual(file));
    return !same(now, AT_FIRST.settings[k]);
  };
  function resettable() {
    const stuck = new Set(Games.all.flatMap(g => g.options.filter(o => o.lock && fixed(g, o.live)).map(o => o.key))), changed = Object.keys(AT_FIRST.settings).filter(altered), { me, friends, games } = store.online;
    $('resetShed').disabled = !Rearrange.changed; $('resetSettings').disabled = changed.every(k => stuck.has(k)); // it leaves those as they are
    $('resetAll').disabled = !changed.length && !Holes.count && bare({ me, friends, games }) && ['players', 'games', 'lineup', 'current', 'dice', 'names', ...Games.all.filter(g => g.make).map(g => g.name)].every(k => bare(store[k]));
  }
  for (const kind of ['input', 'change']) $('settingsDialog').addEventListener(kind, resettable); // each setting has been saved by the time it gets here
  $('resetSettings').onclick = async () => {
    if (!await ask('Reset all settings?', 'This puts all the general and game settings back to how they were at the start, including how the table and the games look. Scores, results and players are kept, and so is any game in progress, with the Setup Options it was started with. You can’t undo this.', 'Reset settings')) return;
    const kept = {}; for (const g of Games.all) for (const o of g.options) if (o.lock && fixed(g, o.live)) kept[o.key] = store.settings[o.key]; // or the rules would change halfway through a game
    for (const k of Object.keys(store.settings)) if (!(k in AT_FIRST.settings)) delete store.settings[k]; putSettings({ ...structuredClone(AT_FIRST.settings), look: { ...FIRST_LOOK }, ...kept }); coming = {}; openSettings('shared'); // the window's still open, so this shows how everything is now, and Cancel has nothing to put back
  };
  $('resetShed').onclick = async () => {
    if (!await ask('Reset the shed?', `This puts everything you’ve moved, resized, turned or put away in Customise your shed back to how it was at the start${Holes.count ? ', and fills in the holes the darts have left' : ''}. You can’t undo this.`, 'Reset the shed')) return;
    Rearrange.reset(); resettable();
  };
  $('resetAll').onclick = async () => {
    if (!await ask('Reset the Game Shed?', `This ends every game, clears all the scores, results and players, and puts every setting back to how it was at the start. ${Holes.count ? 'It fills in the holes the darts have left, too. ' : ''}It can’t be undone. If you’ve changed the shed itself with Customise your shed, that stays as it is. It has its own reset.`, 'Reset everything')) return;
    try { if (document.fullscreenElement && location.hash === '#exe') sessionStorage.setItem('full', 1); } catch { /* it'll take a click, then */ } Holes.clear(); try { localStorage.removeItem(KEY); } catch (e) { console.warn('Could not reset', e); } restart(middle());
  };

  // ---- playing online ---- What online.js needs to know about the shed, and the windows that ask things on a friend's behalf. They wait for each other.
  let joining = false, line = Promise.resolve(); const TITLE = name => Games.by[name].title;
  function sayTo(title, text, yes, no) { return line = line.then(() => new Promise(done => {
    const d = $('friendDialog'); let answer = false; $('friendTitle').textContent = title; $('friendText').textContent = text; $('friendYes').textContent = yes; $('friendNo').textContent = no || ''; $('friendNo').hidden = !no;
    $('friendYes').onclick = () => { answer = true; d.close(); }; $('friendNo').onclick = () => d.close(); d.onclose = () => { if (!d.open) done(answer); }; d.showModal(); $(no ? 'friendNo' : 'friendYes').focus();
  })); }
  // Goes to a game's table from wherever you are, and starts it.
  async function playWith(name, ids) {
    joining = true; try {
      for (const d of document.querySelectorAll('dialog[open]')) if (d.id !== 'homeDialog') { delete before[d.id]; fromShed = false; d.close(); } if (unpaused) pause(false);
      const until = Date.now() + 9000, still = async test => { while (test() && Date.now() < until) await wait(60); }; await still(() => walking || Shed.moving); await Shed.lookBack();
      if (playing !== name || $('homeDialog').open) { if (!$('homeDialog').open) { await still(() => busy || anyBoard(b => b.busy)); openHome(); await still(() => Shed.near || Shed.moving); } await choose(name); await still(() => $('homeDialog').open || Shed.moving); }
      await (rival() ? rival().start(ids) : startGame(ids));
    } finally { joining = false; }
  }
  function drawNet() { // a word about it at the table, when you've lost touch
    const g = rival() ? rival().game : game, going = !!g?.net && !!(rival() ? rival().data : store).current, id = going && g.ids.find(Online.isFriend), f = id && player(id), off = !!f && !Online.linked(id), looking = off && Online.mode === 'seeking' && Online.friend === f; $('netNote').hidden = !off;
    if (off) { $('netText').textContent = looking ? `You’ve lost touch with ${f.name}. Looking for them… ` : `You and ${f.name} aren’t connected. Your game’s kept. `; $('netAgain').hidden = looking; $('netAgain').onclick = () => Online.seek(f); } fits();
  }
  const onlineApp = {
    $, el, save, write, net: store.online, people: () => store.players, player, colours: Object.keys(COLOURS), title: TITLE, tell: (title, text) => sayTo(title, text, 'OK'), ask: (title, text, yes) => sayTo(title, text, yes, 'No, play on'), play: playWith, remove: p => removePlayer(p),
    rules: () => { let h = 7; const { quarter, worth } = LettersRules.SET; for (const c of JSON.stringify([quarter, worth, WordData.length])) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { letters: h }; }, // Letters can have a different board from one copy to another
    personCalled: name => { let p = store.players.find(x => x.name.toLowerCase() === name.toLowerCase()); if (!p) { p = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), name, colour: Object.keys(COLOURS).find(c => !store.players.some(x => x.colour === c)) || 'red' }; store.players.push(p); if ($('playersDialog').open) drawRoster(); } return p; },
    can: name => typeof name === 'string' && (name === 'fivedive' || Object.hasOwn(boards, name) && !boards[name].solo), game: name => name === 'fivedive' ? game : boards[name]?.game, going: name => !!(name === 'fivedive' ? store : store[name]).current,
    drop: (name, id) => { if (name !== 'fivedive') return boards[name].forget(id, true); turnNo++; game = store.current = null; over = busy = false; picked = null; if (playing === 'fivedive') showGame(); },
    invited: (f, name, seat) => { const g = name === 'fivedive' ? game && !over && inPlay() : boards[name].inPlay(); return sayTo(`${f.name} would like a game of ${TITLE(name)}`, `${['draughts', 'reversi', 'chess', 'four', 'sea'].includes(name) ? seat ? `${f.name} goes first. ` : 'You’d go first. ' : ''}${g ? `You have a game of ${TITLE(name)} in progress, and it would end without counting.` : 'Shall we play?'}`, 'Play', 'Not now'); },
    waitFor: (f, name, stop) => { const d = $('waitDialog'); if (!f) { d.onclose = null; return d.close(); } $('waitText').textContent = `You’ve asked ${f.name} for a game of ${TITLE(name)}.`; d.onclose = () => { if (!d.open) stop(); }; d.showModal(); },
    changed: names => { if (hasGL !== undefined) drawNet(); if ($('playersDialog').open) { lineup = lineup.filter(id => !Online.isFriend(id) || Online.linked(id)); drawRoster(); } if (names) { if (rival()) rival().refresh(); else if (!busy) { refreshSheet(); refreshControls(); } } },
  };
  $('homeOnline').onclick = $('openOnline').onclick = () => Online.show();

  $('openStats').onclick = () => Stats.open({ store, everyone, player, levelOf, face, colours: COLOURS });

  // Leaving
  let leaving = false;
  const inPlay = () => game && !over && (game.turn > 0 || game.rolls > 0);
  $('exit').onclick = async () => {
    if (store.settings.confirmExit && !await ask('Exit the Game Shed?', inPlay() || anyBoard(b => b.inPlay()) ? 'Your game is saved, so you can carry on next time.' : 'Your players and scores are saved.', 'Exit')) return;
    leaving = true; save(); window.close();
    // A normal browser tab may refuse to close itself.
    setTimeout(() => { leaving = false; $('status').textContent = 'Everything is saved. You can close this window now.'; }, 600);
  };
  // The window's own close button. The browser has a question of its own that can't be changed, and it holds everything up
  // until it's answered. The .exe says no to it straight away, much faster than anybody could, and then this one is asked instead.
  addEventListener('beforeunload', e => {
    asked = Date.now(); if (!store.settings.confirmExit || leaving) return; e.preventDefault(); e.returnValue = '';
    const at = performance.now(); setTimeout(() => { if (performance.now() - at < 700 && !leaving && !$('askDialog').open) $('exit').click(); });
  });

  $('openPlayers').onclick = () => whenStill(openPlayers);
  $('openScores').onclick = openScores;
  // Settings: each game has its own, and the ones every game shares are on the first screen.
  $('openSettings').onclick = () => openSettings(playing);
  $('homeSettings').onclick = () => openSettings('shared');
  function hintRows() { // the ones that are no use with another as it is: nothing's lit up for you when you've asked to think for yourself
    for (const g of Games.all) for (const { id, lock, live, needs } of g.options) if (needs && !fixed(g, live)) { const off = String(store.settings[needs[0]]) === String(needs[1]); $(id).disabled = off; $(lock[0]).classList.toggle('locked', off); $(lock[1]).textContent = off ? needs[2] : ''; }
  }
  const fixed = (g, live) => { const b = boards[g.name]; return !forNext && (live ? b ? b.inPlay() : inPlay() : b ? !!b.game && !b.over : !!game && !over); }; // whether it's too late to change what's settled before a game starts. live: it's only settled by the first move
  let came = {}; // what had been chosen for the next game, when the window was opened
  function openSettings(part, next = false) {
    forNext = next; came = { ...coming };
    $('settingsTitle').textContent = GAMES[part] ? `${Games.by[part].both || GAMES[part]} settings` : 'Settings'; $('settingsNote').hidden = part === 'shared' || next || $('homeDialog').open;
    for (const s of $('settingsDialog').querySelectorAll('section')) s.hidden = s.dataset.for !== part;
    for (const g of Games.all) { let any = false; for (const o of g.options) {
      const n = $(o.id), b = boards[g.name]; turn(n, next && o.live ? coming[o.key] ?? store.settings[o.key] : store.settings[o.key]); if (!o.lock) continue; const [row, note] = o.lock, far = next && g.help.includes(o.key) && lineup.some(Online.isFriend), locked = far || fixed(g, o.live);
      n.disabled = locked; $(row).classList.toggle('locked', locked); $(note).textContent = far ? 'Not with a friend online.' : ''; any ||= locked && !far;
    } $('settingsDialog').querySelector(`section[data-for="${g.name}"] .fixed`).hidden = !any; } // said once, over all of them
    hintRows();
    $('setTotals').checked = store.settings.totals; $('setVolume').value = store.settings.volume; $('setGameVolume').value = store.settings.gameVolume; $('setCradleVolume').value = store.settings.cradleVolume; howFar();
    $('setExit').checked = store.settings.confirmExit;
    $('setView').value = store.settings.view; $('setZoom').value = store.settings.zoom; $('setOwnViews').checked = store.settings.ownViews; viewRows(); $('setEvening').value = store.settings.evening; drawEvening();
    $('setBack').checked = store.settings.back; $('setWeather').value = store.settings.weather; findBack();
    $('setWear').checked = store.settings.wear; $('setQuality').value = store.settings.quality in Quality.LEVELS ? store.settings.quality : 'high'; $('setSharp').checked = !!store.settings.sharpMoves; $('setArachnophobia').checked = store.settings.arachnophobia; $('setFull').checked = !!document.fullscreenElement; $('setStartFull').checked = store.settings.fullscreen; $('setKeepWindow').checked = store.settings.keepWindow; $('setUpdates').checked = store.settings.updates;
    if (part === 'shared') { drawTables(); drawPointers(); resettable(); makeTabs($('settingsDialog').querySelector('section[data-for=shared]')); } remember('settingsDialog'); $('settingsDialog').showModal(); widen($('settingsDialog'), $('settingsDialog').querySelector(`section[data-for="${part}"]`)); $('settingsDialog').scrollTop = 0;
  }
  $('overScores').onclick = () => { $('overDialog').close(); openScores(); };
  for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => { $('overDialog').close(); whenStill(b.dataset.go === 'shed' ? openHome : openPlayers); };
  $('overAgain').onclick = () => { $('overDialog').close(); if (rival()) rival().again(); else startGame(game.ids); };
  $('roll').onclick = () => { if (!game) openPlayers(); else if (over) startGame(game.ids); else roll(); };
  $('write').onclick = writeBox;
  $('undo').onclick = undo;
  $('endGame').onclick = endGame;
  addEventListener('keydown', e => {
    if (playing !== 'fivedive' || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && picked && !busy && !cpuTurn()) { picked = null; refreshSheet(); refreshControls(); }
    if (e.key === ' ' && !e.repeat && !e.target.closest?.('button, input')) { e.preventDefault(); if (game && !over && !cpuTurn()) roll(); }
  });

  // ---- somebody's won ---- A shower of tiny pieces from whichever game it is.
  const diceBits = () => { const c = diceTint('fivedive'); return [Bits.die(c.hex, c.pip)]; };
  // Only for people, here or at the other end of an online game, and never for a computer player. `ids` is who's won, if it might not be one.
  const confetti = (count, ...ids) => { if (ids.length && !ids.some(id => !levelOf(player(id)) || levelOf(player(id)) === 'online')) return; if (!calm.matches) Bits.shower($('confetti'), (rival()?.bits || diceBits)(), Math.round(count * 0.75)); };

  // ---- go ----
  if (store.settings.fullscreen) { setFull(true); if (document.fullscreenElement) keepEsc(); } // index.html has already asked for it
  let until = 0; try { if (sessionStorage.getItem('full')) until = performance.now() + 7500; sessionStorage.removeItem('full'); } catch { /* nothing's been reset */ } // it was in full screen until a moment ago, when everything was reset, so it keeps asking until it's let back in
  const waiting = () => until > performance.now() && full && !document.fullscreenElement; if (until) { const again = setInterval(() => { if (waiting()) goFull(); else clearInterval(again); }, 250); }
  Sound.setVolume(store.settings.volume); Sound.setGames(store.settings.gameVolume);
  Quality.set(store.settings.quality); Quality.full = store.settings.sharpMoves; Spider.init($('spider')); Spider.show(!store.settings.arachnophobia); Pointer.choose(store.settings.pointer); Weather.choose(['dry', 'wet'].includes(store.settings.weather) ? store.settings.weather : ''); Shed.init($('shed')); Shed.setWear(store.settings.wear); // first, so it's getting ready while the table is
  hasGL = Table3D.init($('table'));
  Paper.init({ under: $('pageUnder'), over: $('pageOver'), ear: $('pageEar') });
  $('noWebGL').hidden = hasGL;
  { const look = () => { if (!waiting() && (!hasGL || document.querySelector('.room.painted'))) setTimeout(() => Shed.drawn().then(comeBack).then(Shed.drawn).then(loaded)); else requestAnimationFrame(look); }; look(); } // the loading screen goes once the shed has been drawn and has faded in, and we're where you left off
  // ---- what several games need ----
  function shapeTo(n, pts, z) { // lays a button over a shape on the screen
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), l = Math.min(...xs), t = Math.min(...ys); if (z !== undefined) n.style.zIndex = z;
    Object.assign(n.style, { left: l + 'px', top: t + 'px', width: Math.max(...xs) - l + 'px', height: Math.max(...ys) - t + 'px', clipPath: `polygon(${pts.map(p => `${(p[0] - l).toFixed(1)}px ${(p[1] - t).toFixed(1)}px`).join()})` });
  }
  function svgOf(text) { const t = document.createElement('template'); t.innerHTML = text; return t.content.firstChild; } // a small picture, ready to put on the page
  const tokenOf = parts => svgOf(`<svg class="counter" viewBox="0 0 20 20" aria-hidden="true">${parts}</svg>`); // and one of a player's piece or colour, 20 by 20, as every game has
  // Pencils, counters or flights, which nobody shares: those who've picked one have it, and the rest make do. `key` is the setting that keeps who picked what, and `wish` is the one a player would like, sitting in that place.
  function shareOut({ kinds, key, wish, name, draw, taken, whose, look = 'pencils counters', changed }) {
    const set = store.settings, held = ids => { const out = [], gone = []; for (const first of [true, false]) ids.forEach((id, t) => { if (!!set[key][id] !== first) return; const k = wish(id, t); gone.push(out[t] = !gone.includes(k) ? k : Object.keys(kinds).find(x => !gone.includes(x) && !ids.some((i, u) => wish(i, u) === x))); }); return out; };
    function swap(ids, t, k) { const now = held(ids), o = now.indexOf(k), to = { ...set[key], [ids[t]]: k }; if (o >= 0 && o !== t) to[ids[o]] = now[t]; set[key] = to; save(); changed(); } // if someone else has it, they get yours
    const picks = (ids, prefix, then) => { const has = held(ids); return ids.map((id, t) => { // a row to pick from for each player
      const row = el('div', { className: look, role: 'radiogroup' }, el('span', { className: 'name', textContent: player(id).name }), ...Object.keys(kinds).map(k => {
        const i = el('input', { type: 'radio', name: prefix + id, value: k, checked: k === has[t], onchange: () => { swap(ids, t, k); then(); } }), o = has.indexOf(k); i.setAttribute('aria-label', name(k));
        return el('label', { title: name(k) + (o >= 0 && o !== t ? `. ${player(ids[o]).name} has ${taken}, so you’d swap` : '') }, i, draw(k)); })); row.setAttribute('aria-label', `${player(id).name}’s ${whose}`); return row; }); };
    return { held, picks };
  }
  function erase(data, id, kept) { if (!kept) data.games = data.games.filter(x => !x.ids.includes(id)); data.lineup = data.lineup.filter(x => x !== id); } // takes a player out of a game's results and line-up, unless the results are kept
  const tally = (n, of, did = 'Won') => of ? `${did} ${n} of ${of}` : 'No games yet'; // for the list of players
  const noGames = (text = 'No finished games yet. Results appear here at the end of each game.') => [el('p', { className: 'note', textContent: text })];
  const app = { showShed: () => showShed(), throwable, above: () => angle() < 0, hasGL: () => hasGL, $, el, wait, calm, store, save, everyone, player, levelOf, ask, look, confetti, usePaper, layout, fits, openPlayers, starter, whereNext, diceTint, shapeTo, erase, tally, noGames, svgOf, tokenOf, shareOut };
  for (const g of [...Games.all]) if (g.make) Games.safely(g, () => { boards[g.name] = g.make(app); }); for (const k of Object.keys(GAMES)) if (!Games.by[k]) delete GAMES[k];
  Table3D.setWear(store.settings.wear); Table3D.onView(Shed.follow);
  Cradle.init($('cradle'), { // where a ball is in the window, and how big. There's no cradle by the dartboard
    at: (i, a) => { if (!hasGL || playing === 'darts') return null; const cards = inShed(); if (cards && (!Shed.near || Shed.moving)) return null; const p = Table3D.ballAt(i, a), r = Props.CRADLE.ball * Props.CRADLE.size * CARDTABLE.K / CARDTABLE.BASE; if (cards) { const [x, y, k] = Shed.screen(p); return [x, y, k * r]; } const [x, y] = Table3D.toScreen(p), [x2] = Table3D.toScreen([p[0] + r, p[1], p[2]]); return [x, y, Math.abs(x2 - x)]; },
    moved: Shed.swung, clack: cradleSound,
  });
  Online.init(onlineApp); enter(GAMES[store.playing] ? store.playing : 'fivedive'); findBack();
  Updates.init({ version: VERSION, auto: () => store.settings.updates, home: () => $('homeDialog').open && !Shed.near && !Shed.moving, told: v => { if (v) { store.told = v; save(); } return store.told; } });
  Graphics.init({ home: () => $('homeDialog').open && !Shed.near && !Shed.moving, quiet: v => { if (v) { store.settings.noCard = true; save(); } return !!store.settings.noCard; }, isLow: () => store.settings.quality === 'low', low: () => { store.settings.quality = 'low'; save(); useQuality(); } });
  new ResizeObserver(layout).observe($('sheet'));
  new ResizeObserver(layout).observe($('bar'));
  addEventListener('resize', layout);
  openHome();
})();
