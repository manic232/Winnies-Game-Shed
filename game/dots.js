// A game of Dots and Boxes: the sheet of paper, whose turn it is, and the results. Everything on the sheet is drawn by the
// pencil in hand.js. The rules are in dots-rules.js. `app` holds what main.js shares with every game.
const Dots = app => {
  const { $, el, wait, store, save, everyone, player, levelOf, ask, confetti, calm, erase, noGames, tally } = app;
  const data = store.dots, set = store.settings; // data: { games, lineup, current }
  const { SIZES } = DotsRules, NS = 'http://www.w3.org/2000/svg', EDGE = 46;
  const svg = (tag, attrs = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; };

  // ids: who's playing, in order; size; first: which of them started; moves: the lines, in the order they were drawn. All the rest follows from those.
  let g = data.current, now = null, over = false, active = false, run = 0, note = '';
  let mouse = null; // where the mouse is, while it's over the sheet
  let pending = 0, chain = Promise.resolve(); // lines still to be drawn: you can choose the next one while the pencil catches up
  let hover = -1, thinking = 0, cursor = null;

  const size = () => SIZES[set.dotSize] ? set.dotSize : 'medium', plan = () => DotsRules.plan(g.size), nameOf = t => player(g.ids[t]).name, isCpu = t => !!levelOf(player(g.ids[t]));
  function read() { // where the game has got to
    const P = plan(), lines = DotsRules.start(g.size), owner = new Array(P.boxes).fill(-1), by = [], scores = g.ids.map(() => 0); let turn = g.first, got = [];
    for (const e of g.moves) { got = DotsRules.made(g.size, lines, e); lines[e] = 1; by.push(turn); for (const b of got) owner[b] = turn; scores[turn] += got.length; if (!got.length) turn = (turn + 1) % g.ids.length; }
    return { lines, owner, by, scores, turn, got: got.length };
  }
  if (g) now = read();
  const canPlay = () => active && g && !over && !isCpu(now.turn), inPlay = () => !!(g && !over && g.moves.length);
  const { random } = Paper;

  // ---- everyone's pencil, and the letters they put in their boxes ----
  const LEAD = '#3d4046', PENCILS = { red: '#c22a24', orange: '#d9640f', yellow: '#b98a00', green: '#1f7f3c', teal: '#0b7f83', blue: '#2257b5', purple: '#6f3aa5', pink: '#cf3f83', ivory: '#85552c', black: '#26272d' };
  const NAMES = { red: 'Red', orange: 'Orange', yellow: 'Gold', green: 'Green', teal: 'Teal', blue: 'Blue', purple: 'Purple', pink: 'Pink', ivory: 'Brown', black: 'Black' };
  const FIRST = ['red', 'blue', 'green', 'ivory'], wish = (id, t = 0) => PENCILS[set.dotPencils[id]] ? set.dotPencils[id] : FIRST[t] || 'red'; // the pencil they've picked, or the usual one for where they're sitting
  const { held, picks } = app.shareOut({ kinds: PENCILS, key: 'dotPencils', wish, name: k => NAMES[k], draw: k => mark(PENCILS[k], ''), taken: 'this one', whose: 'pencil', look: 'pencils', changed: () => refresh() });
  const ink = t => set.dotColours ? PENCILS[held(g.ids)[t]] : LEAD;
  const pencils = (...a) => set.dotColours ? picks(...a) : [el('p', { className: 'note', textContent: 'You’re all sharing an ordinary pencil. To pick colours, turn on Coloured pencils in Settings.' })];
  const plain = name => [...name.normalize('NFD').toUpperCase()].filter(Hand.can).join('');
  function letters() { // one each, or two for anyone whose first is the same as someone else's
    const names = g.ids.map((id, t) => plain(player(id).name) || String(t + 1));
    return names.map((n, t) => { const same = names.filter((x, i) => i !== t && x[0] === n[0]); if (!same.length) return n[0]; for (let i = 1; i < n.length; i++) if (same.every(x => x[i] !== n[i])) return n[0] + n[i]; return n[0] + (t + 1); });
  }
  const tiles = {};
  function grain(hex) { // pencil on rough paper: the colour, with specks of paper showing through
    if (tiles[hex]) return tiles[hex]; const c = document.createElement('canvas'), w = c.width = c.height = 96, x = c.getContext('2d'), im = x.createImageData(w, w), r = random(9), n = Float32Array.from({ length: w * w }, r), v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    for (let i = 0; i < w * w; i++) { const row = Math.floor(i / w) * w, soft = (n[i] * 2 + n[row + (i + 1) % w] + n[(i + w) % (w * w)]) / 4; im.data.set([...v, 255 * Math.max(0.12, Math.min(1, 2.35 - soft * 2.7))], i * 4); }
    x.putImageData(im, 0, 0); return tiles[hex] = c.toDataURL();
  }

  // ---- where the sheet lies ---- It's a real page, with buttons and drawing on it, slanted to lie on the table in the 3D picture. All its sizes are in hundredths of a box.
  const HEAD = 78, MARGIN = 15; let S = 0, flat_ = null, way = null, back = null, sized = 0; // S: how many dots of the screen a box takes up when it isn't slanted; flat_: where the sheet's drawing is on the page; way and back: from a place on the page to one on the screen, and the other way; sized: what S was for those
  const BIG = 1.2; // how big the pencils are, beside the paper
  function page() { // how big it is, on the page and on the table
    const P = plan(), w = P.C * 100 + EDGE * 2 + MARGIN * 2, h = P.R * 100 + EDGE * 2 + HEAD + MARGIN, k = Math.min(1.62, 13.4 / w * 100, 10.6 / h * 100) / 100; return { w, h, k, W: w * k, H: h * k, z: 0.45, turn: 0.022 };
  }
  function corner(x, y) { const p = page(), a = (x - 0.5) * p.W, b = (y - 0.5) * p.H, c = Math.cos(p.turn), s = Math.sin(p.turn); return [a * c + b * s, TABLE_Y + 0.02, p.z - a * s + b * c]; } // x and y from 0 to 1
  function placeButtons() { // slants the page to match the picture
    if (!active || !g || !sheet || !app.hasGL() || !S) return; const p = page(), [a, b, c, e] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(v => Table3D.toScreen(corner(...v))), X = p.w * S / 100, Y = p.h * S / 100;
    const sx = a[0] - b[0] + c[0] - e[0], sy = a[1] - b[1] + c[1] - e[1], x1 = b[0] - c[0], x2 = e[0] - c[0], y1 = b[1] - c[1], y2 = e[1] - c[1], n = x1 * y2 - x2 * y1, u = (sx * y2 - x2 * sy) / n, v = (x1 * sy - sx * y1) / n;
    const m = way = [(b[0] - a[0] + u * b[0]) / X, (e[0] - a[0] + v * e[0]) / Y, a[0], (b[1] - a[1] + u * b[1]) / X, (e[1] - a[1] + v * e[1]) / Y, a[1], u / X, v / Y, 1], cut = (i, j, k, l) => m[i] * m[l] - m[j] * m[k];
    const was = back, k = S / (sized || S); sized = S; back = [cut(4, 5, 7, 8), -cut(1, 2, 7, 8), cut(1, 2, 4, 5), -cut(3, 5, 6, 8), cut(0, 2, 6, 8), -cut(0, 2, 3, 5), cut(3, 4, 6, 7), -cut(0, 1, 6, 7), cut(0, 1, 3, 4)];
    $('page').style.transform = `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].map(q => q.toFixed(10)).join()})`; Hand.size(BIG * Math.max(0.42, Math.min(1.15, Math.hypot(b[0] - a[0], b[1] - a[1]) / p.w * 100 / 112)));
    if (was && !(mouse && canPlay() && !pending)) Hand.shift((x, y) => { const [a, b] = through(was, x, y); return through(way, a * k, b * k); }); // it's still over the same place on the sheet, unless it's following the mouse
  }
  const through = (m, x, y) => { const k = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / k, (m[3] * x + m[4] * y + m[5]) / k]; };
  const onto = { flat(n) { const s = $('page').style, was = s.transform; s.transform = 'none'; const m = n.getScreenCTM(); s.transform = was; return m; }, map: (x, y) => way ? through(way, x, y) : [x, y] }; // for the pencil
  const flat = () => flat_ ??= onto.flat(sheet.board);
  function dress() { // gives everything on the page its size
    const p = page(), q = $('page').style; flat_ = null; q.setProperty('--s', S + 'px'); q.setProperty('--k', S / 100); q.width = p.w * S / 100 + 'px'; q.height = p.h * S / 100 + 'px'; sheet.board.style.width = sheet.w * S / 100 + 'px'; sheet.board.style.setProperty('--w', (S * 0.024).toFixed(2) + 'px'); // see style.css
  }
  function size_() { // once the view has settled: about as many dots as it takes up on the screen, so that it's sharp
    if (!g || !sheet) return; const p = page(), [a, b] = [[0, 1], [1, 1]].map(v => Table3D.toScreen(corner(...v))), to = Math.max(60, Math.min(230, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / p.w * 10) * 10)); if (to !== S) { S = to; dress(); app.usePaper(); }
  }
  const paper = () => { if (!g) return { hx: 6.7, hz: 4.7, z: 0.45 }; const p = page(); return { hx: p.W / 2 + 0.2, hz: p.H / 2 + 0.15, z: p.z }; };

  // ---- the sheet ----
  let sheet = null; // { key, board, defs, layers… }
  const at = (x, y) => { const r = random(g.sheet * 31 + y * 97 + x * 7), j = () => (r() - 0.5) * 7; return [EDGE + x * 100 + j(), EDGE + y * 100 + j()]; }; // where a dot is: they're put there by hand
  const fill = t => `url(#dotInk${t})`;
  function lineOf(e, t) {
    const [[a, b], [c, d]] = plan().ends(e), r = random(g.sheet * 13 + e * 57 + 5), j = k => (r() - 0.5) * k; let p = at(a, b), q = at(c, d); if (r() < 0.2) [p, q] = [q, p];
    const dx = q[0] - p[0], dy = q[1] - p[1], on = k => `${(p[0] + dx * k + j(5)).toFixed(1)} ${(p[1] + dy * k + j(5)).toFixed(1)}`, start = -0.02 + j(0.05), end = 1.02 + j(0.06);
    return svg('g', { class: 'dotLine', 'data-line': e }, svg('path', { d: `M${on(start)} C${on(0.33)} ${on(0.66)} ${on(end)}`, stroke: fill(t) }));
  }
  function letterIn(b, t) {
    const C = plan().C, [x, y] = [EDGE + b % C * 100 + 50, EDGE + Math.floor(b / C) * 100 + 50], text = letters()[t], r = random(g.sheet * 17 + b * 41), k = text.length > 1 ? 0.40 : 0.54, wide = text.length * 62;
    return svg('g', { class: 'dotLetter' + (text.length > 1 ? ' two' : ''), 'data-box': b, stroke: fill(t), transform: `translate(${(x - wide * k / 2 + (r() - 0.5) * 12).toFixed(1)} ${(y - 50 * k + (r() - 0.5) * 12).toFixed(1)}) rotate(${((r() - 0.5) * 9).toFixed(1)} ${wide * k / 2} ${50 * k}) scale(${k})` }, ...Hand.letters(text, `${g.sheet}${b}`));
  }
  const tint = (b, t) => svg('rect', { class: 'dotTint', 'data-box': b, x: EDGE + b % plan().C * 100 + 4, y: EDGE + Math.floor(b / plan().C) * 100 + 4, width: 92, height: 92, fill: fill(t) });
  const keyOf = () => `${g.sheet} ${g.ids.map((_, t) => ink(t) + letters()[t]).join()}`;
  function lay() { // puts everything that's been drawn so far on a clean sheet
    const P = plan(), w = P.C * 100 + EDGE * 2, h = P.R * 100 + EDGE * 2, r = random(g.sheet + 3), dot = (x, y) => { const [a, b] = at(x, y); return svg('ellipse', { cx: a.toFixed(1), cy: b.toFixed(1), rx: (4.6 + r() * 1.4).toFixed(1), ry: (4.2 + r() * 1.2).toFixed(1), transform: `rotate(${Math.floor(r() * 180)} ${a.toFixed(1)} ${b.toFixed(1)})`, fill: 'url(#dotInkLead)' }); };
    const ink_ = (id, hex) => svg('pattern', { id, width: 96, height: 96, patternUnits: 'userSpaceOnUse' }, svg('image', { href: grain(hex), width: 96, height: 96 }));
    const hints = svg('g'), tints = svg('g'), ghost = svg('path', { class: 'dotGhost' }), lines = svg('g'), dots = svg('g'), last = svg('g');
    for (let y = 0; y <= P.R; y++) for (let x = 0; x <= P.C; x++) dots.append(dot(x, y));
    const board = svg('svg', { id: 'dotBoard', viewBox: `0 0 ${w} ${h}`, tabindex: 0, role: 'application', 'aria-label': 'The sheet. Use the arrow keys to choose a line, and Enter to draw it.' }, svg('defs', {}, ink_('dotInkLead', LEAD), ...g.ids.map((_, t) => ink_('dotInk' + t, ink(t)))), tints, hints, ghost, lines, dots, last);
    g.moves.forEach((e, i) => lines.append(lineOf(e, now.by[i]))); now.owner.forEach((t, b) => { if (t >= 0) { tints.append(tint(b, t)); lines.append(letterIn(b, t)); } });
    const heads = el('div', { className: 'dotHeads' }); sheet = { key: keyOf(), board, hints, tints, ghost, lines, dots, last, heads, w, h }; cursor = null; hover = -1;
    board.addEventListener('pointermove', e => { point(e.pointerType === 'touch' ? -1 : lineAt(e)); }); board.addEventListener('pointerleave', () => point(-1)); board.addEventListener('click', e => { cursor = null; choose(lineAt(e)); });
    board.addEventListener('keydown', keys); board.addEventListener('blur', () => { cursor = null; point(-1); }); board.addEventListener('focus', () => { if (board.matches(':focus-visible')) board.classList.add('keys'); });
    $('sheet').replaceChildren(heads, board); if (S) { dress(); placeButtons(); }
  }
  function fit(w, h) { // without the 3D picture: in the middle, as big as there's room for, but a small game has a small sheet
    if (!sheet || !g) return; const p = page(); S = Math.max(24, Math.min(g.size === 'small' ? 128 : g.size === 'medium' ? 122 : 116, (w - 40) / p.w * 100, (h - 24) / p.h * 100)); dress();
  }
  function heads(done) {
    const most = Math.max(...now.scores);
    sheet.heads.replaceChildren(...g.ids.map((id, t) => { const n = now.scores[t], s = Hand.number(n, `do${id}${n}`); s.style.setProperty('--graphite', ink(t)); if (n && sheet.shown?.[t] !== n) s.classList.add('appear');
      return el('span', { className: 'dotHead' + (!over && t === now.turn ? ' now' : '') + (done && n === most ? ' best' : ''), title: `${nameOf(t)} writes ${letters()[t]}` }, el('span', { className: 'name', textContent: nameOf(t) }), s); }));
    sheet.shown = [...now.scores];
  }

  // ---- the pencil in your hand ---- While you're choosing a line it's yours, and it follows the mouse. Then it's the next player's.
  const drawn = () => !!g && !!sheet && !calm.matches && set.dotPencil;
  function rest() { if (app.hasGL()) return Table3D.toScreen(corner(0.80, 0.84)); const r = sheet.board.getBoundingClientRect(); return [r.left + r.width * 0.80, r.top + r.height * 0.80]; } // where it's held if the mouse isn't over the sheet
  function middle(e) { const [[a, b], [c, d]] = plan().ends(e), p = at(a, b), q = at(c, d), m = flat(); return onto.map((p[0] + q[0]) / 2 * m.a + m.e, (p[1] + q[1]) / 2 * m.d + m.f); }
  function hold() {
    if (!active || pending || $('homeDialog').open) return; const mine = drawn() && canPlay(); bare(); if (!drawn() || over) return Hand.drop();
    Hand.ready(set.dotColours ? ink(now.turn) : '', rest(), mine ? mouse || cursor && middle(lineOn()) || null : null);
  }
  const bare = () => $('page').classList.toggle('held', active && drawn() && (!over || pending > 0)); // there's no arrow over the sheet while there's a pencil out, whoever's got it
  function follow(ev) { mouse = ev.pointerType === 'touch' ? null : [ev.clientX, ev.clientY]; if (mouse && drawn() && canPlay() && !pending) Hand.aim(...mouse); }
  $('page').addEventListener('pointermove', e => { if (active && sheet) follow(e); }); $('page').addEventListener('pointerleave', () => { if (active) mouse = null; });

  // ---- pointing at a line ----
  function lineAt(ev) { // the nearest line to the pointer
    const m = flat(), P = plan(), [X, Y] = back && app.hasGL() ? through(back, ev.clientX, ev.clientY) : [ev.clientX, ev.clientY], x = ((X - m.e) / m.a - EDGE) / 100, y = ((Y - m.f) / m.d - EDGE) / 100; if (x < -0.4 || y < -0.4 || x > P.C + 0.4 || y > P.R + 0.4) return -1;
    const c = Math.max(0, Math.min(P.C - 1, Math.floor(x))), r = Math.max(0, Math.min(P.R - 1, Math.floor(y))), all = [[Math.abs(y - r), P.sides[r * P.C + c][0]], [Math.abs(y - r - 1), P.sides[r * P.C + c][1]], [Math.abs(x - c), P.sides[r * P.C + c][2]], [Math.abs(x - c - 1), P.sides[r * P.C + c][3]]].sort((a, b) => a[0] - b[0]);
    return all[0][0] < 0.44 ? all[0][1] : -1;
  }
  function point(e) { hover = e; showGhost(); }
  function showGhost() {
    if (!sheet || !g) return; const on = hover >= 0 && canPlay() && !now.lines[hover]; sheet.board.classList.toggle('can', on); sheet.board.classList.toggle('keys', !!cursor); sheet.ghost.style.display = on || cursor && hover >= 0 && canPlay() ? '' : 'none'; if (hover < 0) return;
    const [[a, b], [c, d]] = plan().ends(hover), p = at(a, b), q = at(c, d); sheet.ghost.setAttribute('d', `M${p.join(' ')}L${q.join(' ')}`); sheet.ghost.setAttribute('stroke', g && !over ? ink(now.turn) : LEAD); sheet.ghost.classList.toggle('taken', !!now.lines[hover]);
  }
  const clue = Hints.of(app, { key: 'dotsClue', game: () => over ? null : g, who: () => g.ids[now.turn], can: () => canPlay() && !pending, at: () => g.moves.join(), clear: () => { note = ''; }, refresh,
    find: async () => { const got = await DotsRules.ponder(g.size, now.lines, 9, g.ids.length); return got?.moves?.length ? { e: got.moves[0], word: 'Try the line that’s marked.' } : null; } });
  function showHints() { // boxes with three sides, if you've asked for them to be pointed out
    if (!sheet || !g) return; const P = plan(); sheet.hints.replaceChildren(...(set.dotHint && canPlay() ? P.sides.map((s, b) => [b, s.filter(e => !now.lines[e]).length]).filter(x => x[1] === 1).map(([b]) => svg('rect', { class: 'dotHint', x: EDGE + b % P.C * 100 + 7, y: EDGE + Math.floor(b / P.C) * 100 + 7, width: 86, height: 86, rx: 8 })) : [])); const c = clue.now(); if (c) { const [a, b] = P.ends(c.e); sheet.hints.append(svg('path', { class: 'dotClue', d: `M${at(...a).join(' ')}L${at(...b).join(' ')}` })); }
  }
  function keys(ev) { // the arrows go from line to line. They're counted in halves of a box, so lines that go across have an odd x and an even y
    const P = plan(), move = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key], enter = ev.key === 'Enter' || ev.key === ' '; if (!move && !enter) return; ev.preventDefault();
    if (enter) { if (cursor && !ev.repeat) choose(lineOn()); return; }
    if (!cursor) cursor = [1, 0]; else { let [x, y] = cursor; x += move[0]; if (x < 0 || x > P.C * 2) x = cursor[0]; if (move[1] && y + move[1] >= 0 && y + move[1] <= P.R * 2) { y += move[1]; x = x % 2 ? x - 1 : Math.min(x + 1, P.C * 2 - 1); } cursor = [x, y]; }
    point(lineOn()); if (drawn() && canPlay() && !pending) { mouse = null; Hand.aim(...middle(lineOn())); } sheet.board.setAttribute('aria-label', `Line ${cursor[1] % 2 ? 'down' : 'across'}, row ${Math.floor(cursor[1] / 2) + 1}, number ${Math.floor(cursor[0] / 2) + 1}, ${now.lines[hover] ? 'already drawn' : 'empty'}`);
  }
  const lineOn = () => { const [x, y] = cursor, P = plan(); return y % 2 ? (P.R + 1) * P.C + (y - 1) / 2 * (P.C + 1) + x / 2 : y / 2 * P.C + (x - 1) / 2; };

  // ---- a turn ----
  function choose(e) {
    if (!canPlay() || e < 0) return; if (now.lines[e]) { note = 'That line’s already there. Choose an empty place.'; return refresh(); }
    play(e);
  }
  function play(e, quick = 0) {
    const here = run, t = now.turn, boxes = DotsRules.made(g.size, now.lines, e); Online.did(g, g.ids[t], ['line', e]); g.moves.push(e); now = read(); note = boxes.length ? `${nameOf(t)} finished ${boxes.length > 1 ? 'two boxes' : 'a box'}${g.moves.length < plan().n ? ' and goes again.' : '.'}` : '';
    if (g.moves.length === plan().n) { over = true; record(); } save(); pending++; hover = -1; refresh();
    return chain = chain.then(() => draw(e, t, boxes, here, quick)).then(() => { pending--; if (here !== run) return; if (!pending) { if (over) return finish(); refresh(); computerTurn(); } });
  }
  async function draw(e, t, boxes, here, quick) { // the line, and then the letter in each box it finished
    if (here !== run) return; const s = sheet, parts = [lineOf(e, t), ...boxes.map(b => letterIn(b, t))]; s.lines.append(...parts); if (calm.matches || !set.dotPencil) { // it just appears, and the computer's lines stand out for a moment so you can see where they went
      if (!calm.matches) parts.forEach(p => p.classList.add(isCpu(t) && p === parts[0] ? 'fresh' : 'appear')); boxes.forEach(b => s.tints.append(tint(b, t))); Sound.pencilDown(); Sound.pencilMove(0.8); await wait(90); Sound.pencilUp(); if (!calm.matches && (quick || isCpu(t))) await wait(quick ? 150 : 260); return;
    }
    await Hand.swap(set.dotColours ? ink(t) : ''); if (here !== run) return; const pace = Math.max(0.34, (pending > 1 ? 0.5 : 0.78) - quick * 0.05); parts.forEach(p => p.classList.add('inking')); await Hand.write(parts, { pace }); parts.forEach(p => p.classList.replace('inking', 'dry'));
    for (const b of boxes) { const r = tint(b, t); r.classList.add('appear'); s.tints.append(r); }
  }

  // ---- how it ends ----
  function record() { data.games.push({ date: Date.now(), ids: [...g.ids], size: g.size, scores: [...now.scores], ...Hints.kept(g) }); data.current = null; }
  const best = x => { const m = Math.max(...x.scores); return x.scores.map((n, t) => n === m ? t : -1).filter(t => t >= 0); };
  async function finish() {
    const here = run, won = best(now); pending++; refresh(); // the winner's score gets a ring round it
    const rings = [...sheet.heads.children].filter((_, t) => won.includes(t)).map(h => { const s = svg('svg', { class: 'dotRing', viewBox: '0 0 100 100', preserveAspectRatio: 'none' }, svg('path', { d: 'M78 14 C52 -6 12 8 5 44 C0 78 34 99 62 93 C94 86 103 46 84 22 C76 10 60 4 44 7' })); h.append(s); return s; });
    if (!calm.matches && set.dotPencil) { await Hand.swap(won.length === 1 && set.dotColours ? ink(won[0]) : ''); await Hand.write(rings, { pace: 1.6 }); } pending--; if (here !== run) return;
    const r = won.length === 1 ? won[0] : -1, n = now.scores; refresh();
    $('overTitle').textContent = r >= 0 ? `${nameOf(r)} wins` : 'It’s a draw'; $('overNote').textContent = r >= 0 ? `${n[r]} of the ${plan().boxes} boxes ${n[r] === 1 ? 'is' : 'are'} theirs.` : `${won.map(nameOf).join(' and ')} finished with the same number of boxes.`; $('overNote').textContent += Hints.note(data.games.at(-1), player);
    $('overList').replaceChildren(...g.ids.map((_, t) => t).sort((a, b) => n[b] - n[a]).map(t => el('li', {}, mark(ink(t), letters()[t]), el('span', { className: 'name', textContent: nameOf(t) }), el('span', { className: 'flag plainFlag', textContent: `${n[t]} box${n[t] === 1 ? '' : 'es'}` }))));
    Sound.win(); if (r >= 0) confetti(220, g.ids[r]); $('overDialog').showModal(); refresh();
  }

  // ---- the computer's turn ----
  async function computerTurn() {
    if (g?.net) { // it's a friend at another computer, who draws one line at a time
      if (over || !active || !isCpu(now.turn)) return; const mine = run, game = g, here = () => active && mine === run && g === game && !over && isCpu(now.turn);
      return Online.turn(g, async () => { while (here() && (pending || document.querySelector('dialog[open]'))) await wait(60); return here(); }, { line: e => Number.isInteger(e) && e >= 0 && e < plan().n && !now.lines[e] && play(e) });
    }
    if (thinking === run || !g || over || !active || !isCpu(now.turn)) return; const mine = thinking = run, game = g, here = () => active && mine === run && g === game && !over && isCpu(now.turn);
    const pause = async ms => { await wait(ms); while (here() && (pending || document.querySelector('dialog[open]'))) await wait(60); return here(); };
    while (here()) {
      const t = now.turn, plan_ = DotsRules.ponder(g.size, now.lines, levelOf(player(g.ids[t])), g.ids.length); if (!await pause(g.moves.length && now.by.at(-1) === t ? 160 : 720)) break;
      const got = await plan_; if (!await pause(0) || !got) break; let n = 0; for (const e of got.moves) { if (!here() || now.turn !== t) break; await play(e, got.moves.length > 1 ? Math.min(8, 1 + n++) : 0); if (!await pause(0)) break; }
    }
    if (thinking === mine) thinking = 0; if (mine === run && !pending && active && !over) refresh();
  }

  // ---- messages and buttons ----
  function mark(hex, text) { // a small box with someone's letter in it
    const t = document.createElement('template'), k = text.length > 1 ? 0.105 : 0.13; t.innerHTML = `<svg class="counter" viewBox="0 0 20 20" aria-hidden="true"><path d="M2.4 2.8 L17.8 2.2 L17.4 17.6 L2.2 17.9Z" fill="${hex}" fill-opacity=".14" stroke="${hex}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    const n = t.content.firstChild; if (text) n.append(svg('g', { transform: `translate(${10 - text.length * 31 * k} ${10 - 50 * k}) scale(${k})`, fill: 'none', stroke: hex, 'stroke-width': 13, 'stroke-linecap': 'round' }, ...Hand.letters(text, 'm'))); return n;
  }
  const hinted = (td, x) => { td.append(Hints.tag(x, player)); return td; };
  const counter = () => mark(LEAD, ''), disc = hex => mark(hex, '');
  let onSill = null; function refresh() {
    if (spare().join() !== onSill) { onSill = spare().join(); app.showShed(); } // the pencils on the windowsill are other colours now
    if (!active) return; if (!g) { sheet = null; $('sheet').replaceChildren(); } else { if (!sheet || !sheet.board.isConnected || !pending && sheet.key !== keyOf()) lay(); if (!(over && sheet.heads.querySelector('.dotRing'))) heads(over && !pending); showHints(); showGhost(); } if (app.hasGL()) { Table3D.setPaper(paper()); Table3D.redraw(); }
    app.usePaper(); const done = !!g && over && !pending; $('dotAgain').hidden = !!g && !done; $('dotAgain').textContent = g ? 'Play again' : 'Choose players'; app.whereNext('dots', done);
    $('dotUndo').hidden = !g || over || !set.undoDots || !!g.net || !now.by.some(t => !isCpu(t)); $('dotUndo').disabled = !!pending || !canPlay(); $('dotEnd').hidden = !g || over; clue.show(); $('status').textContent = message(); app.fits(); hold();
  }
  function message() {
    if (!g) return 'Choose who’s playing to start a game.'; if (over) return pending ? note : 'Game over.';
    if (isCpu(now.turn)) return note || `${nameOf(now.turn)} is thinking…`; return note || clue.word() || `${nameOf(now.turn)}, it’s your turn.${g.moves.length ? '' : ' Draw a line between two dots.'}`;
  }
  $('dotUndo').onclick = () => { // back to before the last line a person drew
    if (!canPlay() || pending) return; run++; let i = now.by.length - 1; while (i > 0 && isCpu(now.by[i])) i--; g.moves.length = i; now = read(); note = ''; save(); lay(); refresh(); app.layout(); computerTurn();
  };
  $('dotEnd').onclick = async () => { if (!g || over || !await ask('End this game?', 'It won’t count in the results.', 'End game') || !g || over) return; run++; chain = Promise.resolve(); pending = 0; Hand.drop(); g = data.current = null; save(); refresh(); app.layout(); app.openPlayers(); };
  const again = () => { if (!g) app.openPlayers(); else if (over && !pending) start(g.ids, (g.first + 1) % g.ids.length); };
  $('dotAgain').onclick = again;

  // ---- starting ----
  async function start(ids, first = 0) {
    if (Online.far(ids) && !await Online.agree('dots', ids)) return; 
    const here = ++run; ids = [...ids].slice(0, 4); over = false; note = ''; g = data.current = { ids, size: size(), first: first % ids.length, moves: [], sheet: 1 + Math.floor(Math.random() * 1e6) }; Online.begun('dots', g, { size: v => Object.hasOwn(SIZES, v), first: v => v === 0 || v === 1 }); data.lineup = [...ids]; now = read(); save(); lay(); refresh(); app.layout();
    if (!calm.matches && set.dotPencil) { // the dots go on first, along one row and back along the next
      const { C } = plan(), all = [...sheet.dots.children], order = all.map((_, i) => i).sort((a, b) => Math.floor(a / (C + 1)) - Math.floor(b / (C + 1)) || (Math.floor(a / (C + 1)) % 2 ? b - a : a - b)).map(i => all[i]);
      pending++; for (const d of order) d.style.visibility = 'hidden'; Hand.colour(''); const m = flat();
      if (m) await Hand.dab(order.map(d => onto.map(m.a * d.cx.baseVal.value + m.e, m.d * d.cy.baseVal.value + m.f)), Math.min(60, 1900 / order.length), i => { order[i].style.visibility = ''; }, () => here === run); for (const d of order) d.style.visibility = ''; if (here !== run) return; pending--;
    }
    refresh(); computerTurn();
  }
  function show() { active = true; run++; mouse = null; Hand.onto(onto); note = ''; if (g && !over) now = read(); sheet = null; refresh(); computerTurn(); }
  function hide() { active = false; run++; hover = -1; cursor = mouse = null; going = false; sheet = null; Hand.onto(null); $('page').classList.remove('held'); const q = $('page').style; q.transform = q.width = q.height = ''; q.removeProperty('--k'); }
  function forget(id, kept) { // a player has been removed, or a friend has left and the results are kept
    const { [id]: gone, ...rest } = set.dotPencils; set.dotPencils = rest;
    erase(data, id, kept);
    if (g?.ids.includes(id)) { g = data.current = null; over = false; if (active) { show(); app.layout(); } }
  }

  // ---- what to choose before a game ----
  function picture(k) { // a small sheet of the right shape
    const { across: C, down: R } = SIZES[k], dots = []; for (let y = 0; y <= R; y++) for (let x = 0; x <= C; x++) dots.push(svg('circle', { cx: x, cy: y, r: 0.13 }));
    return svg('svg', { viewBox: `${C / 2 - 6.6} ${R / 2 - 4.5} 13.2 9`, 'aria-hidden': 'true' }, svg('rect', { class: 'page', x: -0.8, y: -0.8, width: C + 1.6, height: R + 1.6 }), svg('path', { d: 'M0 0H1V1H0ZM1 1H2M2 1V2' }), ...dots);
  }
  function choices(made, then, ids) {
    const tile = k => { const s = SIZES[k], input = el('input', { type: 'radio', name: 'shape', value: k, checked: k === size(), onchange: () => { set.dotSize = k; save(); then(); } }); return el('label', { title: `${s.across * s.down} boxes` }, input, picture(k), el('span', { textContent: `${s.name}, ${s.across} by ${s.down}` })); };
    const s = SIZES[size()]; return [el('legend', { textContent: 'Playing area' }), el('div', { className: 'looks shapes sheets' }, ...Object.keys(SIZES).map(tile)), el('p', { className: 'note', textContent: `${s.across * s.down} boxes to finish.` }), ...(ids.length ? [el('h3', { textContent: 'Pencils and boxes' }), ...pencils(ids, 'pencil-', then)] : [])];
  }
  const about = n => `Click a name to choose who’s playing, from two to four. ${n > 1 ? 'Turns go in the order shown.' : 'Then pick a size.'}`;

  // ---- results ----
  const wonBy = (x, id) => { const b = best(x); return b.length === 1 && x.ids[b[0]] === id; }, played = id => data.games.filter(x => x.ids.includes(id));
  function summary(id) { const list = played(id); return tally(list.filter(x => wonBy(x, id)).length, list.length); }
  function results(table, cell, name, day) {
    if (!data.games.length) return noGames();
    const people = everyone().map(p => { const list = played(p.id), won = list.filter(x => wonBy(x, p.id)).length, drawn = list.filter(x => { const b = best(x); return b.length > 1 && b.some(t => x.ids[t] === p.id); }).length; return { p, n: list.length, won, drawn, boxes: list.reduce((a, x) => a + x.scores[x.ids.indexOf(p.id)], 0) }; }).filter(x => x.n).sort((a, b) => b.won / b.n - a.won / a.n || b.n - a.n);
    const who = x => el('td', { className: 'l name several' }, ...x.scores.flatMap((n, t) => [t ? ', ' : '', el('span', { className: best(x).length === 1 && best(x)[0] === t ? 'won' : '', textContent: `${player(x.ids[t]).name} ${n}` })]));
    return [
      el('h3', { textContent: 'Player records' }),
      table([['Player', 1], ['Won'], ['Drawn'], ['Lost'], ['Won %'], ['Boxes']], people.map(x => el('tr', {}, name(x.p), cell(Hand.number(x.won, 'ow' + x.p.id), 'pts'), ...[x.drawn, x.n - x.won - x.drawn, Math.round(x.won / x.n * 100), x.boxes].map(v => cell(String(v)))))),
      el('h3', { textContent: 'Latest games' }),
      table([['Size', 1], ['Players and boxes', 1], ['Date']], data.games.slice(-10).reverse().map(x => el('tr', {}, cell(SIZES[x.size].name, 'l'), hinted(who(x), x), cell(day(x.date))))),
    ];
  }
  const state = () => inPlay() ? `Carry on: ${g.ids.map(id => player(id).name).join(' and ')}, ${now.owner.filter(t => t >= 0).length} of ${plan().boxes} boxes done`.replace(/ and (?=.* and )/g, ', ') : '2 to 4 players, 3 sizes';

  // The sheet and everyone's pencils, lying on the table for when you're looking at it from the rest of the shed. table3d.js draws them. While you play, everyone's holding their own.
  const shapes = {}, sheetOf = (key, W, H) => shapes[key] ??= (() => { const m = Solid.shape(); Solid.slab(m, 24, W / 2, H / 2, 0, 0.025, 0.02, 0.004, 0.004); return m; })(), PALE = () => ({ id: 20, rgb: [0.88, 0.82, 0.66] });
  // A pencil just like the one that draws the lines (see index.html), lying with its point away from us: the same length and thickness, with six sides, a metal band and a rubber.
  const LONG = 4.1 * BIG, ONE = LONG / 307, FLAT = 10 * ONE, OUT = FLAT / Math.cos(Math.PI / 6), YELLOW = '#f2ae08';
  const pencil_ = () => shapes.pencil ??= (() => {
    const m = Solid.shape(), at = v => v * ONE - LONG / 2, tube = (rings, sides, soft) => { for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const [[z0, r0], [z1, r1]] = [rings[i], rings[i + 1]], A = [j, j + 1].map(k => (k + 0.5) / sides * Math.PI * 2), lean = (r0 - r1) / Math.hypot(z1 - z0, r1 - r0), up = Math.sqrt(1 - lean * lean), mid = (A[0] + A[1]) / 2, p = (a, z, r) => { const n = soft ? a : mid; return [Math.sin(a) * r, Math.cos(a) * r, z, Math.sin(n) * up, Math.cos(n) * up, lean]; }; Solid.face(m, 24, p(A[0], z0, r0), p(A[0], z1, r1), p(A[1], z1, r1), p(A[1], z0, r0)); } };
    tube([[at(0), 0.004], [at(44), OUT]], 6); tube([[at(44), OUT], [at(262), OUT]], 6); tube([[at(262), 10.5 * ONE], [at(284), 10.5 * ONE], [at(284), 9.6 * ONE], [at(301), 9.6 * ONE], [at(305), 7.5 * ONE], [at(307), 0.002]], 18, true); return m;
  })(), linear = v => [1, 3, 5].map(i => (parseInt(v.slice(i, i + 2), 16) / 255) ** 2.2);
  const mixed = (hex, k, to) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('');
  const painted = hex => ({ of: () => ({ id: 20, rgb: linear(hex ? mixed(hex, 0.12, 255) : YELLOW) }), print: () => ({ key: 'pencil' + hex, w: 80, h: 1228, top: -9, box: [-10.5 * ONE, -LONG / 2, 21 * ONE, LONG], draw: x => { // hex: the colour of its lead, or nothing for the ordinary yellow one
    x.scale(80 / 21, 4); x.translate(10.5, 0); const part = (c, a, b) => { x.fillStyle = c; x.fillRect(-11, a, 22, b - a); }; part('#e0b981', 0, 60); part(hex ? mixed(hex, 0.12, 255) : YELLOW, 44, 262);
    x.fillStyle = '#e0b981'; for (const s of [-1, 0, 1]) { x.beginPath(); x.ellipse(s * 6.7, 43, 3.4, 6, 0, 0, 7); x.fill(); } part(hex || '#33343a', 0, 13); // where it's been sharpened, the paint comes down in points between its sides
    part('#b9c0c2', 262, 284); x.fillStyle = '#6d787c'; for (const v of [266, 271, 276, 281]) x.fillRect(-11, v, 22, 1.3); part('#e8868b', 284, 308);
  } }) }), lead = t => set.dotColours ? PENCILS[held(g.ids)[t]] : '';
  // The four on the windowsill are the ones you're drawing with, or picked last, and then whatever's left over.
  const spare = () => { if (!set.dotColours) return ['', '', '', '']; const ids = g ? g.ids : data.lineup.length ? data.lineup : app.store.players.slice(0, 1).map(p => p.id); return [...new Set([...(ids.length ? held(ids) : []), ...FIRST, ...Object.keys(PENCILS)])].slice(0, 4).map(k => PENCILS[k]); }, lying = (i, half, far = 0) => { const s = i % 2 ? -1 : 1; return { p: [s * (half + 0.75 + (i > 1 ? 0.65 : 0)), TABLE_Y + FLAT + far * 3, 0.9 + i * 0.35 + far * 9], q: Q.axis(0, 1, 0, 0.16 * s + (i > 1 ? 0.12 : 0)), shape: pencil_(), seed: i + 3 }; }; // lying: beside the paper, which is `half` as wide as that
  const blank = () => { const { hx, hz, z } = paper(); return [{ p: [0, TABLE_Y, z], q: [0, 0, 0, 1], shape: sheetOf('blank', hx * 2 - 0.4, hz * 2 - 0.3), of: PALE, print: () => ({ key: 'dots blank', w: 16, h: 16, draw: x => { x.fillStyle = '#f7f1de'; x.fillRect(0, 0, 16, 16); }, box: [0.2 - hx, 0.15 - hz, hx * 2 - 0.4, hz * 2 - 0.3], top: 0.02 }), seed: 3, over: true }, ...(set.dotColours ? spare().slice(0, Math.max(2, data.lineup.length)) : ['']).map((c, i) => ({ ...lying(i, hx - 0.2), ...painted(c) }))]; }; // with nothing on it yet
  let moved = -1e9, going = false; // when the pencils were last picked up or put down, and which
  const setDown = () => { moved = performance.now(); going = false; Hand.drop(); }, pickUp = () => { moved = performance.now(); going = true; };
  function onTable(all) {
    if (!g) return blank(); const P = plan(), { w, h, k, W, H, z, turn } = page(), moves = [...g.moves], { by, owner, scores, turn: whose } = read(), inks = g.ids.map((_, t) => ink(t)), names = letters(), called = g.ids.map((_, t) => nameOf(t));
    const draw = x => {
      x.scale(2, 2); x.fillStyle = '#f7f1de'; x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round'; const each = (w - 60) / called.length; x.textBaseline = 'middle';
      called.forEach((n, t) => { const X = 30 + each * t, s = String(scores[t]); if (t === whose && !over) { x.fillStyle = '#ffe8739c'; x.fillRect(X + 4, 14, each - 8, 52); } x.fillStyle = LEAD; x.font = '600 27px "Segoe Print", "Ink Free", cursive'; const wide = Math.min(each - 70, x.measureText(n).width), l = X + (each - wide - 40) / 2; x.fillText(n, l, 40, wide); x.strokeStyle = inks[t]; x.lineWidth = 11; [...s].forEach((c, i) => { x.save(); x.translate(l + wide + 14 + i * 19, 24); x.scale(0.32, 0.32); for (const v of Hand.strokes(c)) x.stroke(new Path2D(v)); x.restore(); }); });
      x.translate(MARGIN, HEAD); x.lineWidth = 7;
      owner.forEach((t, b) => { if (t < 0) return; const X = EDGE + b % P.C * 100, Y = EDGE + Math.floor(b / P.C) * 100, s = names[t].length > 1 ? 0.40 : 0.54; x.fillStyle = x.strokeStyle = inks[t]; x.globalAlpha = 0.16; x.fillRect(X + 4, Y + 4, 92, 92); x.globalAlpha = 1; [...names[t]].forEach((c, i) => { x.save(); x.translate(X + 50 + (i * 62 - names[t].length * 31) * s, Y + 50 - 50 * s); x.scale(s, s); x.lineWidth = 11; for (const d of Hand.strokes(c)) x.stroke(new Path2D(d)); x.restore(); }); });
      moves.forEach((e, i) => { const [[a, b], [c, d]] = P.ends(e); x.strokeStyle = inks[by[i]]; x.beginPath(); x.moveTo(...at(a, b)); x.lineTo(...at(c, d)); x.stroke(); }); x.fillStyle = LEAD; for (let y = 0; y <= P.R; y++) for (let X = 0; X <= P.C; X++) { x.beginPath(); x.arc(...at(X, y), 7, 0, 7); x.fill(); }
    };
    const paper = sheetOf(g.size, W, H), t = Math.min(1, (performance.now() - moved) / 520), far = (going ? t : 1 - t) ** 2; // far: how much of the way to your hand
    const mine = set.dotColours ? inks.map((_, i) => [lead(i), i]) : [['', 0]];
    return [...(all ? [{ p: [0, TABLE_Y, z], q: Q.axis(0, 1, 0, turn), shape: paper, of: PALE, print: () => ({ key: 'dots' + g.sheet + moves.length + inks.join('') + names.join() + called.join(), w: w * 2, h: h * 2, draw, box: [-W / 2, -H / 2, W, H], top: 0.02 }), seed: 3, over: true }] : []),
      ...((all ? !(going && t === 1 && !over) : over && !pending) ? mine.map(([c, i]) => ({ ...lying(i, W / 2, far), ...painted(c) })) : [])];
  }

  // What comes down when somebody wins: see bits.js.
  const bits = () => { const list = g ? held(g.ids).map(k => PENCILS[k]) : ['#c22a24', '#2257b5']; return [...list, ...list].map(c => Bits.pencil(c)).concat(list.map((c, t) => [Bits.block({ w: 0.7, h: 0.7, d: 0.02, colour: '#f7f2e4', front: (x, w) => { x.strokeStyle = c; x.lineWidth = 0.05; x.strokeRect(0.09, 0.09, w - 0.18, w - 0.18); x.fillStyle = c; x.font = '700 0.42px "Segoe Print", "Comic Sans MS", cursive'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((g ? player(g.ids[t]).name : 'W')[0].toUpperCase(), w / 2, w * 0.54); }, back: null })])); };

  return { bits, name: 'Dots and Boxes', proper: true, seats: 4, noun: 'pencils', parts: [], rim: 'table', rules: 'dotRules', choices, about, data, start, again, show, hide, refresh, placeButtons, arrive: refresh, setDown, pickUp, settle: size_, get spare() { return spare(); }, forget, summary, results, inPlay, state, counter, disc, fit, onTable, sits: () => { const { hx, z } = paper(); return { foot: [0, TABLE_Y, z], half: hx - 0.2 }; }, pencils: then => pencils(g ? g.ids : data.lineup, 'stylePencil-', then),
    get game() { return g; }, get over() { return over; }, get busy() { return pending > 0; }, get views() { return []; }, get now() { return now; }, choose, play };
};
