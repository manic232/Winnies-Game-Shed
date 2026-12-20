// The Game Shed itself, with its players, settings and saved scores, and the game of Five Dice.
// Draughts is in draughts.js, Reversi in reversi.js, Chess in chess.js, 4 In Line in four.js, Peg Solitaire in peg.js and Dominoes in dominoes.js.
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
  const MAX_PLAYERS = 6, VERSION = 'v0.2 Beta';

  // ---- saved data ----
  const KEY = 'fivedive.v1';
  const store = { players: [], games: [], lineup: [], current: null, dice: {}, playing: 'fivedive', draughts: { games: [], lineup: [], current: null }, reversi: { games: [], lineup: [], current: null }, chess: { games: [], lineup: [], current: null }, four: { games: [], lineup: [], current: null }, peg: { games: [], lineup: [], current: null }, dominoes: { games: [], lineup: [], current: null }, settings: { view: 'medium', hints: false, moves: false, draughtsOwn: false, undoMove: false, swap: true, showSquares: false, countDiscs: true, swapDiscs: true, undoDisc: false, chessMoves: false, chessLetters: true, swapChess: true, undoChess: false, fourHint: false, fourTurns: true, undoFour: false, pegMoves: false, undoPeg: false, pegBoard: 'classic', pegMiddle: false, dominoGame: 'draw', dominoOne: false, dominoPairs: false, dominoOwn: false, dominoHint: false, dominoHide: true, undoDomino: false, totals: true, volume: 0.8, undo: false, confirmExit: true, wear: true, arachnophobia: false, evening: 'on', back: true, backVolumes: {}, fullscreen: false, look: {} } };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) Object.assign(store, saved, { settings: { ...store.settings, ...saved.settings } });
  } catch (e) { console.warn('Saved data could not be read', e); }
  // Saves from v0.1 had computer players you added yourself, at one of five levels. Any that have played are kept.
  store.players = store.players.filter(p => {
    if (!p.cpu) return true;
    const sat = x => x.games.some(g => g.ids?.includes(p.id) || g.results?.some(r => r.id === p.id)) || x.current?.ids.includes(p.id);
    p.level = [2, 4, 6, 7, 9][p.cpu - 1]; delete p.cpu; return [store, store.draughts, store.reversi, store.chess, store.four].some(sat);
  });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { console.warn('Could not save', e); } }

  // ---- state on screen ----
  let game = store.current;   // { ids, cards, turn, rolls, dice, held, sheet }; `sheet` picks the marks on the paper
  let over = false;           // the sheet shows a finished game
  let busy = false;           // dice are rolling or the pencil is writing
  let picked = null;          // box chosen but not written yet
  let moves = [];             // dice being moved to or from the keep tray
  let playing = 'fivedive';    // the game that's out on the table
  let boards = {};            // the games for two, played on a board: { draughts, reversi, chess, four }, peg, which is for one, and dominoes, which is for up to four
  const rival = () => boards[playing], anyBoard = fn => Object.values(boards).some(fn); // the one that's out, if it is one of those

  const everyone = () => [...store.players, ...Computer.OPPONENTS]; // the people who play, then the computer opponents
  const player = id => everyone().find(p => p.id === id) || { id, name: '?', colour: 'red' };
  const nowId = () => game.ids[game.turn % game.ids.length];
  const nowCard = () => game.cards[nowId()];
  const canWrite = () => game && !over && !busy && game.rolls > 0;
  const levelOf = p => p.level;                           // 1 to 10 for a computer, and undefined for people
  const cpuTurn = () => !!(game && !over && levelOf(player(nowId())));
  const canClick = () => canWrite() && !cpuTurn();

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
  function setOut() { // put the dice where a saved turn left them
    dice.forEach((d, i) => {
      d.show = !!game && !over && game.rolls > 0; d.glow = 0;
      if (!d.show) return;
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
  const colourDice = () => { const c = COLOURS[game && !over ? player(nowId()).colour : 'red']; Table3D.setColour(c.hex, c.pip, c.clear); };

  function toggleHold(i) {
    if (!canWrite() || dice[i].moving) return;
    const d = dice[i];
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

  async function roll() {
    if (!game || over || busy || game.rolls >= 3) return;
    const loose = [0, 1, 2, 3, 4].filter(i => game.held[i] < 0);
    if (!loose.length) return;
    busy = true; picked = null; delete game.undo;
    // The result is fixed and saved first, so closing the game can't undo a bad roll.
    loose.forEach(i => { game.dice[i] = Rules.rollDie(); });
    const first = game.rolls === 0;
    const tally = store.dice[nowId()] ??= { faces: [0, 0, 0, 0, 0, 0], escaped: 0 }; // for Statistics
    loose.forEach(i => { tally.faces[game.dice[i] - 1]++; });
    game.rolls++; save();
    refreshSheet(); refreshControls(); placeButtons();
    await Promise.all(moves);

    const wild = Math.random() < Physics.strayChance ? (loose.length > 1 && Math.random() < 0.25 ? 2 : 1) : 0;
    const sim = Physics.throwDice(loose.map(i => game.dice[i]), wild);
    const pickUp = first ? 0 : 260, shake = loose.length > 1 ? 420 : 160, lead = pickUp + shake;
    if (sim) { Sound.roll(sim.hits, lead / 1000, loose.length); tally.escaped += sim.strays.length; save(); }
    if (!first) await Promise.all(loose.map((i, k) => glide(i, [(k - 2) * 0.9, 5, TRAY.z + TRAY.hz + 8.5], Q.random(), pickUp, 0)));
    loose.forEach(i => { dice[i].show = false; dice[i].home = null; });
    Table3D.redraw(); watchStrays([]);
    await Table3D.animate(shake, () => {});
    if (sim) {
      loose.forEach(i => { dice[i].show = true; });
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
    const cat = picked, id = nowId(), g = game, before = g.cards[id];
    picked = null;
    const card = g.cards[id] = Rules.apply(before, cat, g.dice);
    const bonus = card.bonus > before.bonus, fivedive = bonus || (cat === 'fivedive' && card.scores.fivedive === 50);
    const ended = g.ids.every(x => Rules.isDone(g.cards[x]));
    if (store.settings.undo && !ended && !levelOf(player(id))) g.undo = { id, card: before, dice: [...g.dice], rolls: g.rolls, held: [...g.held] };
    g.turn++; g.rolls = 0; g.held = [-1, -1, -1, -1, -1];
    if (ended) record(g);
    store.current = ended ? null : g;
    save();

    refreshControls(); placeButtons();
    const svgs = [];
    const cell = box(id, cat), num = Hand.number(card.scores[cat], id + cat);
    cell.replaceChildren(num); svgs.push(num);
    if (bonus) { const b = Hand.number(card.bonus * 100, id + 'yb'); box(id, 'fivediveBonus').replaceChildren(b); svgs.push(b); }
    const sweep = Promise.all(dice.map((d, i) => glide(i, [d.p[0] * 0.5, 5, TRAY.z + TRAY.hz + 9], Q.random(), 420, 0).then(() => { d.show = false; })));
    await Hand.write(svgs);
    if (fivedive) { Sound.fivedive(); confetti(120); }
    await sweep; watchStrays([]);
    if (ended) return finish(g);
    if (store.settings.totals) refreshSheet(id); // the last player's totals fade in
    await wait(fivedive ? 1100 : g.ids.length > 1 ? 350 : 120);
    busy = false;
    colourDice(); refreshSheet(); refreshControls(); computerTurn();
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
      turnNo++; over = true; picked = null; delete g.undo; store.current = null; save();
      refreshSheet(); refreshControls(); colourDice(); placeButtons(); watchStrays([]);
      await Promise.all(dice.map((d, i) => d.show && glide(i, [d.p[0] * 0.5, 5, TRAY.z + TRAY.hz + 9], Q.random(), 420, 0).then(() => { if (over && game === g) d.show = false; })));
      Table3D.redraw();
    });
  }

  function record(g) {
    store.games.push({ date: Date.now(), results: g.ids.map(id => ({ id, score: Rules.totals(g.cards[id]).grand, fivedives: (g.cards[id].scores.fivedive === 50 ? 1 : 0) + g.cards[id].bonus, boxes: g.cards[id].scores })) });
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
    $('overNote').textContent = '';
    $('overTitle').textContent = g.ids.length === 1 ? `${names} scored ${top}` : winners.length > 1 ? `${names} tie on ${top}` : `${names} wins with ${top}`;
    $('overList').replaceChildren(...[...results].sort((a, b) => b.score - a.score).map(r => {
      const past = earlier.flatMap(x => x.results).filter(x => x.id === r.id).map(x => x.score);
      const flag = !past.length ? 'First score on the board' : r.score > Math.max(...past) ? 'New personal best' : '';
      const p = player(r.id);
      return el('li', {}, chip(p.colour), el('span', { className: 'name', textContent: p.name }), el('span', { className: 'flag', textContent: flag }), Hand.number(r.score, 'over' + r.id));
    }));
    Sound.win(); confetti(220);
    busy = false; game = g;
    colourDice(); refreshControls();
    $('overDialog').showModal();
  }

  function startGame(ids) {
    over = false; picked = null; busy = false;
    game = store.current = { ids: [...ids], cards: Object.fromEntries(ids.map(id => [id, Rules.newCard()])), turn: 0, rolls: 0, dice: [1, 1, 1, 1, 1], held: [-1, -1, -1, -1, -1], sheet: 1 + Math.floor(Math.random() * 1e6) };
    store.lineup = [...ids]; save();
    showGame();
  }
  function showGame() { setOut(); colourDice(); refreshSheet(); refreshControls(); layout(); computerTurn(); }

  // ---- score sheet ----
  const PIPS = { 1: [[5, 5]], 2: [[2.6, 2.6], [7.4, 7.4]], 3: [[2.6, 2.6], [5, 5], [7.4, 7.4]], 4: [[2.6, 2.6], [7.4, 2.6], [2.6, 7.4], [7.4, 7.4]], 5: [[2.6, 2.6], [7.4, 2.6], [5, 5], [2.6, 7.4], [7.4, 7.4]], 6: [[2.6, 2.4], [7.4, 2.4], [2.6, 5], [7.4, 5], [2.6, 7.6], [7.4, 7.6]] };
  function face(n, cls, fill, dot, edge) {
    const t = document.createElement('template');
    t.innerHTML = `<svg class="${cls}" viewBox="0 0 10 10" aria-hidden="true"><rect x=".4" y=".4" width="9.2" height="9.2" rx="2" fill="${fill}" stroke="${edge}" stroke-width=".7"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".95" fill="${dot}"/>`).join('')}</svg>`;
    return t.content.firstChild;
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
      th.style.setProperty('--c', p.colour === 'ivory' ? '#b9ad90' : COLOURS[p.colour].hex);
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
          const b = el('button', { type: 'button', className: picked === r.cat ? 'picked' : '', disabled: cpuTurn(), onclick: () => pick(r.cat) });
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
  function refreshControls() {
    if (playing !== 'fivedive') return;
    const r = $('roll'), w = $('write'), root = document.documentElement.style;
    const c = COLOURS[game && !over ? player(nowId()).colour : 'red'];
    root.setProperty('--die', c.hex); root.setProperty('--die-ink', c.pip);
    w.hidden = !picked || cpuTurn();
    $('undo').hidden = !game || over || busy || !game.undo;
    $('endGame').hidden = !inPlay(); $('endGame').disabled = busy; whereNext('fivedive', game && over);
    if (picked) w.textContent = `Write in ${Rules.NAMES[picked]}`;
    $('rollsLeft').hidden = !game || over;
    if (!game || over) {
      r.disabled = false; $('rollText').textContent = game ? 'Play again' : 'Choose players';
      $('status').textContent = game ? (game.ids.every(id => Rules.isDone(game.cards[id])) ? 'Game over.' : 'Game ended early, so it doesn’t count.') : 'Choose who’s playing to start a game.';
      return;
    }
    [...$('rollsLeft').children].forEach((d, i) => d.classList.toggle('used', i < game.rolls));
    $('rollText').textContent = 'Roll';
    r.disabled = busy || cpuTurn() || game.rolls >= 3 || game.held.every(h => h >= 0);
    r.setAttribute('aria-label', `Roll, ${3 - game.rolls} left`);
    if (busy) { $('status').textContent = ''; return; }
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
    const out = strays().length;
    if (out) msg = (out === 1 ? 'One got away! It still counts. ' : 'Two got away! They still count. ') + msg;
    $('status').textContent = msg;
  }

  // Invisible buttons sit over the dice, for the mouse and the keyboard alike.
  const diceButtons = dice.map((d, i) => {
    const b = el('button', { type: 'button', onclick: () => toggleHold(i) });
    const glow = v => { d.glow = v; Table3D.redraw(); };
    b.addEventListener('pointerenter', () => glow(1)); b.addEventListener('pointerleave', () => glow(0));
    $('diceButtons').append(b); return b;
  });
  function placeButtons() {
    if (rival()) return rival().placeButtons();
    diceButtons.forEach((b, i) => {
      const d = dice[i];
      b.hidden = !canClick() || !d.show || !!d.moving;
      if (b.hidden) { d.glow = 0; return; }
      const [x, y] = Table3D.toScreen(d.p), [x2] = Table3D.toScreen([d.p[0] + 1.3, d.p[1], d.p[2]]);
      b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = Math.abs(x2 - x) + 'px';
      b.setAttribute('aria-label', `Die showing ${game.dice[i]}, ${game.held[i] >= 0 ? 'kept' : 'not kept'}`);
      b.setAttribute('aria-pressed', game.held[i] >= 0);
    });
    Table3D.redraw();
  }

  // ---- layout ----
  let hasGL = false, room = 0; // room: the height left for the message and buttons
  // Lays the table out again if the message and buttons have outgrown their space. True if it did.
  function fits() { if ($('controls').offsetHeight <= room) return false; layout(); return true; }
  function layout() {
    const narrow = innerWidth <= 860, s = $('sheet').getBoundingClientRect();
    const slip = playing !== 'fivedive', w = slip || narrow || !s.width ? innerWidth : Math.max(260, s.left);
    $('bar').style.width = $('controls').style.width = w + 'px';
    $('bar').style.paddingRight = slip && s.width ? innerWidth - s.left + 10 + 'px' : '';
    const bottom = room = $('controls').offsetHeight, h = narrow && !slip ? innerHeight * 0.58 : innerHeight; let top = $('bar').offsetHeight;
    if (hasGL && slip) { // the slip of paper lies in the corner, unless the board would reach under it
      Table3D.frame(innerWidth, innerHeight, { x: 0, y: top, w, h: Math.max(120, h - top - bottom) });
      const [x, y] = Table3D.toScreen(rival().corner || [BOARD.hx + RIM, 0.3, BOARD.z - BOARD.hz - RIM]); if (s.width && x > s.left - 14 && y < s.bottom + 10) top = Math.max(top, s.bottom);
    }
    if (hasGL) { Table3D.frame(innerWidth, innerHeight, { x: 0, y: top, w, h: Math.max(120, h - top - bottom) }); placeButtons(); }
  }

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
    lineup = (rival() ? rival().data.lineup : store.lineup).filter(id => everyone().some(p => p.id === id));
    if (rival()?.solo && !lineup.length) lineup = (store.lineup.find(id => store.players.some(p => p.id === id)) || store.players[0]?.id || '').split(' ').filter(Boolean); // whoever usually plays
    adding = !store.players.length; showing = ''; editPlayer(null); drawRoster(); remember('playersDialog'); $('playersDialog').showModal();
    if (!store.players.length) $('playerName').focus();
  }
  function drawRoster() {
    const two = rival(), solo = !!two?.solo, more = seats() > 2; $('diceColour').hidden = !!two; $('opponents').hidden = $('opponentsTitle').hidden = solo;
    $('playersNote').textContent = solo ? (store.players.length ? 'This one’s for one player. Click a name to choose who’s playing, then pick a board.' : 'This one’s for one player. Add yourself, then pick a board.') + (two.inPlay() ? ' Starting a new game abandons the one in progress, and it won’t count.' : '') : two ? (!store.players.length ? `${two.name} needs ${more ? 'at least ' : ''}two players. Add yourself, then choose a friend or one of the computer opponents.`
      : more ? two.about(lineup.length) : `Click a name to choose the two players, then pick who has which ${two.noun}.${two.beside ? '' : ' You sit nearest when you play a computer.'}`) + (two.inPlay() ? ' Starting a new game abandons the one in progress, and it won’t count.' : '')
      : !store.players.length ? 'Add everyone who plays, and choose some computer opponents if you like. Best scores are kept for next time.'
      : 'Click a name to switch between playing and sitting out. You can play on your own or with others. Turns go in the order shown.'
        + (store.current ? ' Starting a new game abandons the one in progress, and its scores won’t count.' : '');
    const row = p => {
      const at = lineup.indexOf(p.id), best = Math.max(...scoresOf(p.id).map(r => r.score));
      const b = el('button', { type: 'button', className: 'pick', onclick: () => {
        const foe = two && !more && levelOf(p) ? lineup.findIndex(id => levelOf(player(id))) : -1; // a new opponent takes the old one's place
        if (solo) lineup = at < 0 ? [p.id] : []; else if (at >= 0) lineup.splice(at, 1); else if (lineup.length < seats()) lineup.push(p.id); else if (two) lineup[more ? seats() - 1 : foe < 0 ? 1 : foe] = p.id;
        drawRoster();
      } }, el('span', { className: 'order', textContent: at >= 0 ? at + 1 : '' }), ...(two ? [] : [chip(p.colour)]),
        el('span', { className: 'about' }, el('span', { className: 'name', textContent: p.name }), el('span', { className: 'best' }, ...(levelOf(p) ? [el('span', { textContent: `Level ${levelOf(p)} ·` }), ' '] : []), el('span', { textContent: two ? two.summary(p.id) : isFinite(best) ? `Best ${best}` : 'No scores yet' }))),
        el('span', { className: 'state' }, ...(two && !solo && !more && at >= 0 ? [two.counter(at ? -1 : 1)] : []), at < 0 ? 'Sitting out' : !two || solo || more ? 'Playing' : `${(two.sides || SIDES)[at]} ${two.noun}`));
      b.setAttribute('aria-pressed', at >= 0); if (Computer.OPPONENTS.includes(p)) return el('li', {}, b);
      const edit = el('button', { type: 'button', className: 'small', textContent: 'Edit', onclick: () => { editPlayer(p); $('playerName').select(); } });
      const del = el('button', { type: 'button', className: 'small', textContent: 'Remove', onclick: () => removePlayer(p) });
      edit.setAttribute('aria-label', 'Edit ' + p.name); del.setAttribute('aria-label', 'Remove ' + p.name);
      return el('li', {}, b, edit, del);
    };
    const back = $('opponents').contains(document.activeElement) && [...$('opponents').children].findIndex(x => x.contains(document.activeElement));
    $('roster').replaceChildren(...store.players.map(row)); $('opponents').replaceChildren(...Computer.OPPONENTS.map(row));
    if (back !== false) $('opponents').children[back].firstChild.focus({ preventScroll: true });
    drawSides(two);
    $('swapSides').hidden = !two || solo || more || lineup.length < 2; $('startGame').disabled = two && !solo ? lineup.length < 2 : !lineup.length;
    $('startGame').textContent = two && (!more || lineup.length < 3) ? 'Start game' : lineup.length > 1 ? `Start game with ${lineup.length} players` : lineup.length ? `Start game with just ${player(lineup[0]).name}` : 'Start game';
  }
  // Games for two: who has the dark pieces and who has the light ones, and what they look like. Whoever goes first comes first.
  const SIDES = ['Dark', 'Light'];
  let showing = ''; // whose choice of material is open
  function drawSides(two) {
    $('sides').hidden = !two; if ($('sides').hidden) return;
    const focus = document.activeElement?.closest?.('#sides') && document.activeElement, back = focus && [focus.name, focus.value];
    const sides = two.places || SIDES; if (two.choices) $('sides').replaceChildren(...two.choices(part => madeOf(two, part, 'The'), drawRoster, lineup)); else $('sides').replaceChildren(el('legend', { textContent: two.noun[0].toUpperCase() + two.noun.slice(1) }), ...two.parts.map((part, i) => {
      const other = 1 - i, who = el('select', { name: 'who-' + part, onchange: () => {
        const was = lineup[i], id = who.value; if (lineup[other] === id) lineup[other] = was;
        lineup[i] = id; lineup[other] ??= everyone().find(p => p.id !== id).id; drawRoster();
      } }, ...(lineup[i] ? [] : [el('option', { value: '', textContent: 'Choose…' })]), ...[['People', store.players], ['Computer opponents', Computer.OPPONENTS]].filter(([, list]) => list.length).map(([label, list]) => el('optgroup', { label }, ...list.map(p => el('option', { value: p.id, textContent: levelOf(p) ? `${p.name} (level ${levelOf(p)})` : p.name })))));
      who.value = lineup[i] || ''; who.setAttribute('aria-label', `Who has the ${sides[i].toLowerCase()} ${two.noun}`);
      return el('div', { className: 'side' }, el('span', { className: 'which' }, el('b', { textContent: sides[i] }), i || two.places ? '' : 'Goes first'), who, ...madeOf(two, part, sides[i]));
    }), ...(two.extras?.() || []));
    if (back) document.querySelector(`#sides [name="${back[0]}"]${/^(disc|shape)/.test(back[0]) ? `[value="${back[1]}"]` : ''}`)?.focus();
  }
  function madeOf(two, part, whose) { // what they're made of: a button that opens the same pictures as Table style
    const now = LOOKS[part][look[part]], made = el('button', { type: 'button', className: 'made', name: 'made-' + part, onclick: () => { showing = showing === part ? '' : part; drawRoster(); } }, two.disc(now.hex), el('span', { textContent: now.name }));
    made.setAttribute('aria-expanded', showing === part); made.setAttribute('aria-label', `${whose} ${two.noun}: ${now.name}. Change`);
    return [made, ...(showing === part ? [el('div', { className: 'looks' }, ...lookTiles([part], 'disc-', drawRoster)[part])] : [])];
  }
  function editPlayer(p) {
    editing = p;
    $('formTitle').textContent = p ? `Edit ${p.name}` : 'Add a player';
    $('playerSave').textContent = p ? 'Save' : 'Add player';
    $('playerForm').hidden = !p && !adding; $('addPlayer').hidden = !$('playerForm').hidden;
    $('playerCancel').hidden = !p && !store.players.length; $('playerError').textContent = '';
    $('playerName').value = p ? p.name : ''; 
    const free = Object.keys(COLOURS).find(c => !store.players.some(x => x.colour === c)) || 'red';
    const want = p ? p.colour : free;
    $('colours').replaceChildren(...Object.entries(COLOURS).map(([k, c]) => {
      const i = el('input', { type: 'radio', name: 'colour', value: k, checked: k === want });
      i.setAttribute('aria-label', c.name);
      return el('label', { title: c.name }, i, chip(k));
    }));
  }
  let adding = false; // the form stays open while you add people
  $('addPlayer').onclick = () => { adding = true; editPlayer(null); $('playerName').focus(); };
  $('playerForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('playerName').value.trim().replace(/\s+/g, ' '), colour = document.querySelector('[name=colour]:checked').value;
    if (!name) { $('playerError').textContent = 'Type a name first.'; return; }
    if (everyone().some(p => p !== editing && p.name.toLowerCase() === name.toLowerCase())) { $('playerError').textContent = `There’s already a player called ${name}.`; return; }
    if (editing) Object.assign(editing, { name, colour });
    else {
      const p = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), name, colour };
      store.players.push(p); if (lineup.length < seats()) lineup.push(p.id);
    }
    save(); editPlayer(null); drawRoster(); $(adding ? 'playerName' : 'addPlayer').focus();
    if (rival()) rival().show(); else if (game) { picked = null; refreshSheet(); refreshControls(); placeButtons(); colourDice(); computerTurn(); }
  });
  $('playerCancel').onclick = () => { if (!editing) adding = false; editPlayer(null); };
  async function removePlayer(p) {
    const n = scoresOf(p.id).length + Object.values(boards).reduce((a, b) => a + b.data.games.filter(g => g.ids.includes(p.id)).length, 0), sat = game && !over && game.ids.includes(p.id) || anyBoard(b => b.game && !b.over && b.game.ids.includes(p.id));
    const text = (n ? `This also deletes ${n === 1 ? 'the result of their 1 saved game' : `the results of their ${n} saved games`}.` : 'They have no saved scores.') + (sat ? ' It ends the game in progress too.' : '') + ' You can’t undo this.';
    if (!await ask(`Remove ${p.name}?`, text, 'Remove player')) return;
    store.players = store.players.filter(x => x !== p);
    store.games = store.games.map(g => ({ ...g, results: g.results.filter(r => r.id !== p.id) })).filter(g => g.results.length);
    delete store.dice[p.id];
    lineup = lineup.filter(id => id !== p.id); store.lineup = store.lineup.filter(id => id !== p.id);
    if (game && game.ids.includes(p.id)) { game = store.current = null; over = false; picked = null; if (playing === 'fivedive') showGame(); }
    for (const b of Object.values(boards)) b.forget(p.id);
    save(); editPlayer(null); drawRoster();
  }
  $('startGame').onclick = () => { delete before.playersDialog; $('playersDialog').close(); if (rival()) rival().start(lineup); else startGame(lineup); };
  $('swapSides').onclick = () => { lineup.reverse(); drawRoster(); };

  // High scores
  function openScores() {
    const all = store.games.flatMap(g => g.results.map(r => ({ ...r, date: g.date }))).filter(r => !levelOf(player(r.id))).sort((a, b) => b.score - a.score || a.date - b.date);
    const day = d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    const cell = (v, cls = '') => el('td', { className: cls }, v);
    const name = p => cell(el('span', {}, ...(playing === 'fivedive' ? [chip(p.colour)] : []), p.name, levelOf(p) ? el('small', { textContent: `Level ${levelOf(p)} computer` }) : ''), 'l name');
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
        table([['', 1], ['Player', 1], ['Score'], ['Date']], all.slice(0, 10).map((r, i) => el('tr', {}, cell(String(i + 1), 'l'), name(player(r.id)), cell(Hand.number(r.score, 'hs' + i), 'pts'), cell(day(r.date))))),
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
  $('setHints').onchange = e => { store.settings.hints = e.target.checked; save(); if (!busy) refreshSheet(); };
  $('setTotals').onchange = e => { store.settings.totals = e.target.checked; save(); if (!busy) refreshSheet(); };
  $('setView').onchange = e => { store.settings.view = e.target.value; save(); Table3D.setView(store.settings.view); layout(); };
  $('setEvening').onchange = e => { store.settings.evening = e.target.value; save(); useLight(); drawEvening(); };
  $('setVolume').oninput = e => { store.settings.volume = +e.target.value; Sound.setVolume(store.settings.volume); save(); useBack(); };
  $('setVolume').onchange = () => Sound.place();

  $('setDraughtsOwn').onchange = e => { store.settings.draughtsOwn = e.target.checked; save(); hintRows(); boards.draughts.refresh(); };
  $('setMoves').onchange = e => { store.settings.moves = e.target.checked; save(); boards.draughts.refresh(); };
  $('setSquares').onchange = e => { store.settings.showSquares = e.target.checked; save(); boards.reversi.refresh(); };
  $('setCount').onchange = e => { store.settings.countDiscs = e.target.checked; save(); boards.reversi.refresh(); };
  $('setSwapDiscs').onchange = e => { store.settings.swapDiscs = e.target.checked; save(); };
  $('setUndoDisc').onchange = e => { store.settings.undoDisc = e.target.checked; save(); };
  $('setChessMoves').onchange = e => { store.settings.chessMoves = e.target.checked; save(); boards.chess.refresh(); };
  $('setLetters').onchange = e => { store.settings.chessLetters = e.target.checked; save(); boards.chess.refresh(); };
  $('setSwapChess').onchange = e => { store.settings.swapChess = e.target.checked; save(); };
  $('setUndoChess').onchange = e => { store.settings.undoChess = e.target.checked; save(); };
  $('setFourHint').onchange = e => { store.settings.fourHint = e.target.checked; save(); boards.four.refresh(); };
  $('setFourTurns').onchange = e => { store.settings.fourTurns = e.target.checked; save(); };
  $('setUndoFour').onchange = e => { store.settings.undoFour = e.target.checked; save(); };
  $('setPegMoves').onchange = e => { store.settings.pegMoves = e.target.checked; save(); boards.peg.refresh(); };
  $('setUndoPeg').onchange = e => { store.settings.undoPeg = e.target.checked; save(); };
  $('setDominoOwn').onchange = e => { store.settings.dominoOwn = e.target.checked; save(); hintRows(); };
  $('setDominoHint').onchange = e => { store.settings.dominoHint = e.target.checked; save(); boards.dominoes.refresh(); };
  $('setDominoHide').onchange = e => { store.settings.dominoHide = e.target.checked; save(); if (playing === 'dominoes') boards.dominoes.show(); };
  $('setUndoDomino').onchange = e => { store.settings.undoDomino = e.target.checked; save(); };
  $('setSwap').onchange = e => { store.settings.swap = e.target.checked; save(); };
  $('setUndoMove').onchange = e => { store.settings.undoMove = e.target.checked; save(); };
  $('setUndo').onchange = e => { store.settings.undo = e.target.checked; save(); };
  $('setExit').onchange = e => { store.settings.confirmExit = e.target.checked; save(); };

  // Background sound. Recordings vary a lot in loudness, so each has its own volume.
  const backVolume = () => store.settings.backVolumes[Backdrop.name] ?? 0.4;
  const useBack = () => Backdrop.set({ on: store.settings.back, volume: backVolume(), master: store.settings.volume });
  async function findBack() { // looked for again whenever Settings opens, so a new file is noticed
    const table = LOOKS.table[look.table].name;
    await Backdrop.use(table); useBack();
    if (table !== LOOKS.table[look.table].name) return;
    $('backState').textContent = Backdrop.name ? `${table} table: using ${Backdrop.name}` : `${table} table: no recording yet`;
    $('backExample').textContent = `${table}.mp3`;
    $('backVolumeRow').hidden = !Backdrop.name; $('setBackVolume').value = backVolume();
  }
  $('setBack').onchange = e => { store.settings.back = e.target.checked; save(); useBack(); };
  $('setBackVolume').oninput = e => { store.settings.backVolumes[Backdrop.name] = +e.target.value; save(); useBack(); };
  // Not a link: the game's own browser forgets sign-ins, and the save waits until its windows are all closed.
  $('copyFreesound').onclick = async e => {
    const b = e.target;
    try { await navigator.clipboard.writeText('https://freesound.org/'); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => { b.textContent = 'Copy address'; }, 2000);
  };

  const root = document.documentElement;

  // Table style
  const look = store.settings.look = Object.fromEntries(Object.entries(LOOKS).map(([part, all]) => {
    const want = store.settings.look[part]; return [part, all[want] ? want : FIRST_LOOK[part]];
  }));
  function useLook() {
    Table3D.setLook(look); Sound.setSurfaces(rival() ? LOOKS[rival().rim][look[rival().rim]].sound : LOOKS.tray[look.tray].sound, LOOKS.table[look.table].sound); useLight(); findBack();
  }
  // Evening light: 'off', 'on', or 'auto' to follow the sun outside. The score sheet and windows are lit by
  // the same lamp as the table, so their colours change with it. `eve` runs from 0, full day, to 1.
  if (typeof store.settings.evening === 'boolean') store.settings.evening = store.settings.evening ? 'on' : 'off'; // saves from before 'auto'
  const PAPERS = { '--paper': ['#f9f5e8', '#f3e8cd'], '--paper-2': ['#efe8d3', '#e0cfa6'], '--paper-lit': ['#fffdf4', '#faf0d8'] };
  const blend = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  let eve = null, fade = 0;
  function setEve(v) {
    eve = v; Table3D.setEvening(v); Shed.setEvening(v);
    for (const [k, [day, dark]] of Object.entries(PAPERS)) root.style.setProperty(k, blend(day, dark, v));
    usePaper();
  }
  function useLight() {
    const { evening } = store.settings, to = evening === 'auto' ? Daylight.evening() : evening === 'on' ? 1 : 0, from = eve, mine = ++fade;
    if (from === null || calm.matches || Math.abs(to - from) < 0.04) { if (to !== from) setEve(to); return; } // following the sun, each step is too small to see
    Table3D.animate(2500 * Math.abs(to - from) + 300, t => { if (mine === fade) setEve(t < 1 ? from + (to - from) * t * t * (3 - 2 * t) : to); });
  }
  setInterval(useLight, 20000);
  function drawEvening() {
    const t = store.settings.evening === 'auto' && Daylight.tonight(), at = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    $('eveningNote').textContent = !t ? '' : t === 'day' ? 'It stays light all evening today.' : t === 'night' ? 'It’s dark all day today.'
      : t.to ? `Today it comes on gradually from ${at(t.from)} to ${at(t.to)}.` : `Today it starts to come on at ${at(t.from)}.`;
  }
  function drawLooks() {
    const parts = PARTS[playing];
    for (const part of Object.keys(LOOKS)) { const f = $('look-' + part).parentElement; f.hidden = !parts.includes(part); }
    const focus = document.activeElement?.closest?.('.looks') && document.activeElement, back = focus && [focus.name, focus.value];
    for (const [part, tiles] of Object.entries(lookTiles(parts, 'look-', drawLooks))) $('look-' + part).replaceChildren(...tiles);
    if (back) document.querySelector(`[name="${back[0]}"][value="${back[1]}"]`)?.focus();
  }
  // A picture with a name for everything these parts of the table can be made of. `then` draws them again after one is picked.
  function lookTiles(parts, prefix, then) {
    const clash = { dark: 'light', light: 'dark', darkside: 'lightside', lightside: 'darkside', darkmen: 'lightmen', lightmen: 'darkmen', ones: 'twos', twos: 'ones', bones: 'spots', spots: 'bones' };
    const items = parts.flatMap(part => Object.keys(LOOKS[part]).map(k => ({ part, k })));
    const pics = hasGL ? Table3D.previews(items.map(({ part, k }) => ({ ...look, [part]: k })), 168, 99) : items.map(() => document.createElement('canvas'));
    return Object.fromEntries(parts.map(part => [part, items.map((x, i) => [x, pics[i]]).filter(([x]) => x.part === part).map(([x, pic]) => {
      const input = el('input', { type: 'radio', name: prefix + part, value: x.k, checked: look[part] === x.k, disabled: look[clash[part]] === x.k, onchange: () => { look[part] = x.k; save(); useLook(); rival()?.refresh(); then(); } }); // both sides can't be red, nor a domino's spots the same as the rest of it
      return el('label', {}, input, pic, el('span', { textContent: LOOKS[part][x.k].name }));
    })]));
  }
  $('openStyle').onclick = () => whenStill(() => { remember('styleDialog'); $('styleDialog').showModal(); drawLooks(); });

  // Changes show straight away, so you can see them. Cancel, or Esc, puts everything back as it was when the window opened.
  const before = {}; // for each window that's open
  const remember = id => { before[id] = JSON.stringify(store.settings); };
  function putBack(id) {
    const was = before[id], then = was && was !== JSON.stringify(store.settings) && JSON.parse(was); delete before[id]; if (!then) return;
    const full = store.settings.fullscreen !== then.fullscreen;
    Object.assign(look, then.look); Object.assign(store.settings, then, { look }); save();
    Sound.setVolume(then.volume); Table3D.setView(then.view); layout(); Table3D.setWear(then.wear); Shed.setWear(then.wear); Spider.show(!then.arachnophobia); useLook(); useBack(); usePaper();
    if (!busy) refreshSheet(); for (const b of Object.values(boards)) b.refresh(); if (full) setFull(then.fullscreen);
  }
  for (const id of ['settingsDialog', 'styleDialog', 'playersDialog']) {
    const d = $(id); d.addEventListener('click', e => { if (e.target.closest('[data-keep]')) { delete before[id]; d.close(); } else if (e.target.closest('[data-cancel]')) { putBack(id); d.close(); } });
    d.addEventListener('close', () => { if (!d.open) putBack(id); });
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
  $('openRules').onclick = () => { const d = $(rival()?.rules || 'rulesDialog'); d.showModal(); d.scrollTop = 0; };
  $('openAbout').onclick = () => {
    $('aboutDialog').showModal(); $('aboutDice').hidden = !hasGL;
    if (hasGL) Table3D.showcase($('aboutDice'), ['blue', 'ivory', 'red', 'purple', 'teal'].map(k => [COLOURS[k].hex, COLOURS[k].pip, COLOURS[k].clear]), () => $('aboutDialog').open);
  };

  // Full screen. A browser only allows it in answer to a click or a key, so with the setting
  // on, the first one does it. While it's on, Esc goes to the game (hold it to leave).
  let asked = 0; // when the browser last asked about closing, which also ends full screen
  function setFull(on) {
    store.settings.fullscreen = $('setFull').checked = on; save();
    if (on) goFull(); else if (document.fullscreenElement) document.exitFullscreen();
  }
  function goFull() {
    if (!store.settings.fullscreen || document.fullscreenElement) return;
    root.requestFullscreen({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.(['Escape'])).catch(e => console.warn('Full screen was refused', e));
  }
  addEventListener('click', e => { if (!e.target.closest?.('#setFull, #exit, #askYes')) goFull(); }, { capture: true });
  addEventListener('keydown', e => {
    if (e.key === 'F11') { e.preventDefault(); if (!e.repeat) setFull(!document.fullscreenElement); }
    else if (e.key !== 'Escape') goFull();
  }, { capture: true });
  document.addEventListener('fullscreenchange', () => { // left some other way: respect that
    if (!document.fullscreenElement && !leaving && Date.now() - asked > 1000) { store.settings.fullscreen = $('setFull').checked = false; save(); }
  });
  $('setFull').onchange = e => setFull(e.target.checked);
  $('setWear').onchange = e => { store.settings.wear = e.target.checked; save(); Table3D.setWear(store.settings.wear); Shed.setWear(store.settings.wear); usePaper(); };

  $('setArachnophobia').onchange = e => { store.settings.arachnophobia = e.target.checked; save(); Spider.show(!e.target.checked); };

  // The list of games, which is also the first thing you see.
  document.title = `Winnie’s Game Shed – ${VERSION}`;
  document.querySelectorAll('[data-version]').forEach(n => { n.textContent = VERSION; });
  const andList = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  function openHome() {
    $('fivediveState').textContent = inPlay() ? `Carry on: ${andList(game.ids.map(id => player(id).name))}, round ${Math.floor(game.turn / game.ids.length) + 1} of 13` : '1 to 6 players, people or computers';
    for (const [k, b] of Object.entries(boards)) $(k + 'State').textContent = b.state();
    for (const k of Object.keys(GAMES)) $(k + 'Picture').hidden = !hasGL;
    $('homeDialog').showModal(); Shed.redraw();
    if (hasGL) { Table3D.boardPortrait($('draughtsPicture')); Table3D.discPortrait($('reversiPicture')); Table3D.chessPortrait($('chessPicture')); Table3D.fourPortrait($('fourPicture')); Table3D.pegPortrait($('pegPicture')); Table3D.dominoPortrait($('dominoesPicture')); }
    if (hasGL) Table3D.portrait($('fivedivePicture'), ['red', 'ivory', 'blue', 'orange', 'teal'].map(k => [COLOURS[k].hex, COLOURS[k].pip, COLOURS[k].clear]));
  }
  $('openHome').onclick = () => whenStill(openHome);
  // Puts a game out on the table.
  const GAMES = { fivedive: 'Five Dice', draughts: 'Draughts', reversi: 'Reversi', chess: 'Chess', four: '4 In Line', peg: 'Peg Solitaire', dominoes: 'Dominoes' };
  function enter(name) {
    playing = store.playing = name; save(); turnNo++;
    root.dataset.game = name; $('gameTitle').textContent = GAMES[name]; $('openScores').textContent = rival() ? 'Results' : 'High scores';
    $('openStats').hidden = $('diceButtons').hidden = name !== 'fivedive';
    for (const b of Object.values(boards)) b.hide(); Table3D.setPieces([]); Table3D.setStage(name); useLook();
    if (rival()) { layout(); rival().show(); layout(); } else showGame(); // once for the camera, and again when the slip and the buttons are there
  }
  const choose = name => { if (playing !== name) enter(name); $('homeDialog').close(); };
  $('playFiveDive').onclick = () => choose('fivedive');
  $('playDraughts').onclick = () => choose('draughts');
  $('playReversi').onclick = () => choose('reversi');
  $('playChess').onclick = () => choose('chess');
  $('playFour').onclick = () => choose('four');
  $('playPeg').onclick = () => choose('peg');
  $('playDominoes').onclick = () => choose('dominoes');
  $('homeDialog').addEventListener('cancel', e => e.preventDefault());
  $('homeDialog').addEventListener('close', () => { if (!(rival() ? rival().game : game) && !leaving) openPlayers(); });
  $('homeExit').onclick = () => $('exit').click();

  $('openStats').onclick = () => Stats.open({ store, everyone, player, levelOf, chip, face, colours: COLOURS });
  $('gameTitle').ondblclick = () => { Table3D.peek(placeButtons); if (playing === 'dominoes') rival().refresh(); }; // a closer look at what's on the table

  // Leaving
  let leaving = false;
  const inPlay = () => game && !over && (game.turn > 0 || game.rolls > 0);
  $('exit').onclick = async () => {
    if (store.settings.confirmExit && !await ask('Exit the Game Shed?', inPlay() || anyBoard(b => b.inPlay()) ? 'Your game is saved, so you can carry on next time.' : 'Your players and scores are saved.', 'Exit')) return;
    leaving = true; save(); window.close();
    // A normal browser tab may refuse to close itself.
    setTimeout(() => { leaving = false; $('status').textContent = 'Everything is saved. You can close this window now.'; }, 600);
  };
  // The window's own close button: the browser shows its standard question.
  addEventListener('beforeunload', e => { asked = Date.now(); if (store.settings.confirmExit && !leaving) { e.preventDefault(); e.returnValue = ''; } });

  $('openPlayers').onclick = () => whenStill(openPlayers);
  $('openScores').onclick = openScores;
  // Settings: each game has its own, and the ones every game shares are on the first screen.
  $('openSettings').onclick = () => openSettings(playing);
  $('homeSettings').onclick = () => openSettings('shared');
  $('fivediveSettings').onclick = () => openSettings('fivedive');
  $('draughtsSettings').onclick = () => openSettings('draughts');
  $('reversiSettings').onclick = () => openSettings('reversi');
  $('chessSettings').onclick = () => openSettings('chess');
  $('fourSettings').onclick = () => openSettings('four');
  $('pegSettings').onclick = () => openSettings('peg');
  $('dominoSettings').onclick = () => openSettings('dominoes');
  function hintRows() { // there are no hints when you've asked to think for yourself
    for (const [own, hint, row, note, why] of [['setDraughtsOwn', 'setMoves', 'hintMoveRow', 'hintMoveNote', 'Not used when you spot captures yourself.'], ['setDominoOwn', 'setDominoHint', 'hintDominoRow', 'hintDominoNote', 'Not used when you place them yourself.']]) {
      const off = $(own).checked; $(hint).disabled = off; $(row).classList.toggle('locked', off); $(note).textContent = off ? why : '';
    }
  }
  function openSettings(part) {
    $('settingsTitle').textContent = `${GAMES[part] || 'General'} settings`; $('settingsNote').hidden = part === 'shared' || $('homeDialog').open;
    for (const s of $('settingsDialog').querySelectorAll('section')) s.hidden = s.dataset.for !== part;
    $('setSwap').checked = store.settings.swap; $('setMoves').checked = store.settings.moves; $('setUndoMove').checked = store.settings.undoMove;
    $('setSquares').checked = store.settings.showSquares; $('setCount').checked = store.settings.countDiscs; $('setSwapDiscs').checked = store.settings.swapDiscs; $('setUndoDisc').checked = store.settings.undoDisc;
    $('setChessMoves').checked = store.settings.chessMoves; $('setLetters').checked = store.settings.chessLetters; $('setSwapChess').checked = store.settings.swapChess; $('setUndoChess').checked = store.settings.undoChess;
    $('setFourHint').checked = store.settings.fourHint; $('setFourTurns').checked = store.settings.fourTurns; $('setUndoFour').checked = store.settings.undoFour; $('setPegMoves').checked = store.settings.pegMoves; $('setUndoPeg').checked = store.settings.undoPeg;
    $('setDominoOwn').checked = boards.dominoes.own; $('setDraughtsOwn').checked = boards.draughts.own; hintRows(); $('setDominoHint').checked = store.settings.dominoHint; $('setDominoHide').checked = store.settings.dominoHide; $('setUndoDomino').checked = store.settings.undoDomino;
    for (const [b, row, box, note] of [[boards.draughts, 'ownMoveRow', 'setDraughtsOwn', 'ownMoveNote'], [boards.draughts, 'undoMoveRow', 'setUndoMove', 'undoMoveNote'], [boards.reversi, 'undoDiscRow', 'setUndoDisc', 'undoDiscNote'], [boards.chess, 'undoChessRow', 'setUndoChess', 'undoChessNote'], [boards.four, 'undoFourRow', 'setUndoFour', 'undoFourNote'], [boards.peg, 'undoPegRow', 'setUndoPeg', 'undoPegNote'], [boards.dominoes, 'undoDominoRow', 'setUndoDomino', 'undoDominoNote'], [boards.dominoes, 'ownDominoRow', 'setDominoOwn', 'ownDominoNote']]) {
      $(box).disabled = b.inPlay(); $(row).classList.toggle('locked', b.inPlay());
      $(note).textContent = !b.inPlay() ? '' : box === 'setDominoOwn' ? 'Locked while a game is being played. You can choose it under New game.' : b === boards.dominoes ? 'Locked while a game is being played. You can change it when this one’s over.' : 'Locked while a game is being played. You can change it before the first move of a new game.';
    }
    $('setHints').checked = store.settings.hints; $('setTotals').checked = store.settings.totals; $('setVolume').value = store.settings.volume;
    $('setExit').checked = store.settings.confirmExit; $('setUndo').checked = store.settings.undo;
    $('setView').value = store.settings.view; $('setEvening').value = store.settings.evening; drawEvening();
    $('setBack').checked = store.settings.back; findBack();
    $('setWear').checked = store.settings.wear; $('setArachnophobia').checked = store.settings.arachnophobia; $('setFull').checked = !!document.fullscreenElement;
    const locked = !!inPlay();
    $('setUndo').disabled = locked; $('undoRow').classList.toggle('locked', locked);
    $('undoNote').textContent = locked ? 'Locked while a game is being played. You can change it before the first roll of a new game.' : '';
    remember('settingsDialog'); $('settingsDialog').showModal(); $('settingsDialog').scrollTop = 0;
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

  // ---- confetti ----
  function confetti(count) {
    if (calm.matches) return;
    const c = $('confetti'), x = c.getContext('2d'), w = c.width = innerWidth, h = c.height = innerHeight;
    const hues = Object.values(COLOURS).map(v => v.hex);
    const bits = Array.from({ length: count }, () => ({ x: Math.random() * w, y: -20 - Math.random() * h * 0.5, vx: (Math.random() - 0.5) * 90, vy: 170 + Math.random() * 190, r: Math.random() * 6, s: 2 + Math.random() * 6, a: 7 + Math.random() * 7, c: hues[Math.floor(Math.random() * 6)] }));
    let t0, prev;
    const step = now => {
      t0 ??= now; const dt = Math.min(0.05, (now - (prev ?? now)) / 1000); prev = now;
      x.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.x += (b.vx + Math.sin(now / 300 + b.r) * 40) * dt; b.y += b.vy * dt; b.r += b.s * dt;
        x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.scale(1, Math.cos(b.r * 1.7)); x.fillStyle = b.c; x.fillRect(-b.a / 2, -b.a / 3, b.a, b.a * 0.66); x.restore();
      }
      if (now - t0 < 6000 && bits.some(b => b.y < h + 20)) requestAnimationFrame(step); else x.clearRect(0, 0, w, h);
    };
    requestAnimationFrame(step);
  }

  // ---- go ----
  Sound.setVolume(store.settings.volume);
  Spider.init($('spider')); Spider.show(!store.settings.arachnophobia); Shed.init($('shed')); Shed.setWear(store.settings.wear); // first, so it's getting ready while the table is
  hasGL = Table3D.init($('table'));
  Paper.init({ under: $('pageUnder'), over: $('pageOver'), ear: $('pageEar') });
  $('noWebGL').hidden = hasGL;
  const app = { $, el, wait, calm, store, save, everyone, player, levelOf, ask, look, confetti, usePaper, layout, fits, openPlayers, whereNext };
  boards = { draughts: Draughts(app), reversi: Reversi(app), chess: Chess(app), four: Four(app), peg: Pegs(app), dominoes: Dominoes(app) };
  Table3D.setView(store.settings.view); Table3D.setWear(store.settings.wear); Table3D.onClack(Sound.clack);
  enter(GAMES[store.playing] ? store.playing : 'fivedive');
  new ResizeObserver(layout).observe($('sheet'));
  new ResizeObserver(layout).observe($('bar'));
  addEventListener('resize', layout);
  openHome();
})();
