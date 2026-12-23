// The rules of the letter tile game: the board, the letters, what a move scores, which words count, and how the computers think.
// Nothing here draws anything. The game itself is in letters.js, the look of it in lettersboard.js and the words in words.js.
const LettersRules = (() => {
  // ---- the set ---- A quarter of the board is enough, as it's the same all four ways round. T and D are triple and double word, t and d are triple and double letter.
  const SET = {
    quarter: ['D..T...d', '.t...D..', '..d...t.', 'T...d..D', '...dt...', '.D...d..', '..t...d.', 'd..D...D'],
    worth: { a: 1, b: 4, c: 3, d: 2, e: 1, f: 4, g: 3, h: 3, i: 1, j: 9, k: 6, l: 2, m: 3, n: 1, o: 1, p: 3, q: 11, r: 1, s: 1, t: 1, u: 2, v: 5, w: 4, x: 9, y: 4, z: 11 },
    colours: { T: '#6d3f8f', D: '#e6a23c', t: '#2f7d4a', d: '#b4d6a4' }, names: { T: 'purple', D: 'orange', t: 'dark green', d: 'light green' },
    polite: true, // whether the computers keep off the rude words
  };
  const COUNTS = { a: 9, b: 2, c: 2, d: 4, e: 12, f: 2, g: 3, h: 2, i: 9, j: 1, k: 1, l: 4, m: 2, n: 6, o: 8, p: 2, q: 1, r: 6, s: 4, t: 6, u: 4, v: 2, w: 2, x: 1, y: 2, z: 1 }, BLANKS = 2, HAND = 7, ALL = 50; // ALL is the bonus for using all seven
  const N = 15, CELLS = N * N, MID = 112, ABC = 'abcdefghijklmnopqrstuvwxyz', code = c => c.charCodeAt(0) - 96, char = n => n ? ABC[n - 1] : '';
  const BONUS = Array.from({ length: CELLS }, (_, i) => { const r = Math.floor(i / N), c = i % N; return SET.quarter[Math.min(r, 14 - r)][Math.min(c, 14 - c)]; });
  const WORTH = [0, ...[...ABC].map(c => SET.worth[c])], TILES = [...[...ABC].flatMap(c => Array(COUNTS[c]).fill(code(c))), ...Array(BLANKS).fill(0)]; // every tile by number, and its letter. The last two are the blanks
  const letterOf = (s, id) => TILES[id] || s.as[id] || 0, worthOf = id => WORTH[TILES[id]];

  // ---- the words ----
  let steps = null;
  const words = () => steps ??= (() => { const b = atob(WordData), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return new Uint32Array(u.buffer); })();
  function step(group, letter) { const W = words(); if (group) for (let i = group; ; i++) { const e = W[i]; if ((e & 31) === letter) return e; if (e >> 8 & 1) return 0; } return 0; }
  function rank(list) { // how common a word is, from its letters by number: 0 means it isn't one
    let g = 1, e = 0; for (const l of list) { e = step(g, l); if (!e) return 0; g = e >>> 9; } return e >> 5 & 7;
  }
  let slurs = null; const barred = w => { slurs ??= new Set([...atob(WordsBarred)].reverse().join('').split(' ')); w = w.toLowerCase(); return slurs.has(w) || /^nigg(er|a)/.test(w); };
  const isWord = w => rank([...w.toLowerCase()].map(code)) > 0;

  // ---- starting ----
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function fresh(n) { // everyone draws one to see who starts: the nearest to A, and a blank beats them all
    const bag = shuffle(TILES.map((_, i) => i)); let still = Array.from({ length: n }, (_, i) => i), at = 0; const draws = [];
    while (still.length > 1) { const got = still.map(p => [p, bag[at++]]); draws.push(got); const low = Math.min(...got.map(g => TILES[g[1]])); still = got.filter(g => TILES[g[1]] === low).map(g => g[0]); }
    shuffle(bag); return { n, board: Array(CELLS).fill(-1), as: {}, racks: Array.from({ length: n }, () => bag.splice(0, HAND)), bag, scores: Array(n).fill(0), best: Array(n).fill(null), turn: still[0], first: still[0], draws, moves: 0, passes: 0, last: null, out: -1, end: null };
  }
  const empty = s => s.board.every(id => id < 0);

  // ---- a move ---- `cells` are the tiles being put down: { at, id, as }, where `as` is the letter a blank stands for.
  function judge(s, cells) { // whether they can go there, and what they'd score
    const put = new Map(cells.map(c => [c.at, c])), has = i => put.has(i) || s.board[i] >= 0, bad = why => ({ ok: false, why }); if (!cells.length) return bad('none');
    const rows = new Set(cells.map(c => Math.floor(c.at / N))), cols = new Set(cells.map(c => c.at % N)); if (rows.size > 1 && cols.size > 1) return bad('line');
    const letter = i => { const c = put.get(i); return c ? TILES[c.id] || c.as || 0 : letterOf(s, s.board[i]); }, value = i => worthOf(put.has(i) ? put.get(i).id : s.board[i]);
    const run = (i, d) => { const inside = (j, k) => k >= 0 && k < CELLS && (d === N || Math.floor(k / N) === Math.floor(j / N)); let a = i; while (inside(a, a - d) && has(a - d)) a -= d; const l = [a]; while (inside(a, a + d) && has(a + d)) l.push(a += d); return l; };
    const across = rows.size === 1 && (cols.size > 1 || run(cells[0].at, 1).length > 1), d = across ? 1 : N, main = run(cells[0].at, d); if (cells.some(c => !main.includes(c.at))) return bad('gap');
    if (empty(s)) { if (!put.has(MID)) return bad('middle'); if (cells.length < 2) return bad('two'); } else if (main.length === cells.length && cells.every(c => run(c.at, across ? N : 1).length === 1)) return bad('touch');
    const lists = [main, ...cells.map(c => run(c.at, across ? N : 1))].filter(l => l.length > 1), all = cells.length === HAND;
    const made = lists.map(l => { let sum = 0, times = 1; for (const i of l) { const b = put.has(i) ? BONUS[i] : '.'; sum += value(i) * (b === 't' ? 3 : b === 'd' ? 2 : 1); times *= b === 'T' ? 3 : b === 'D' ? 2 : 1; } const code_ = l.map(letter); return { cells: l, text: code_.map(char).join('').toUpperCase(), score: sum * times, plain: sum, times, real: rank(code_) > 0 }; });
    if (made.some(w => barred(w.text))) return bad('barred');
    return { ok: true, words: made, all, score: made.reduce((a, w) => a + w.score, 0) + (all ? ALL : 0), real: made.every(w => w.real) };
  }
  const nextTurn = s => { s.turn = (s.turn + 1) % s.n; };
  function draw(s, p) { const got = []; while (s.racks[p].length < HAND && s.bag.length) { const id = s.bag.pop(); s.racks[p].push(id); got.push(id); } return got; }
  function play(s, cells) { // it's put down, scored and the rack's filled up again. It can still be challenged until settle() or the next move
    const p = s.turn, r = judge(s, cells), before = [...s.racks[p]]; for (const c of cells) { s.board[c.at] = c.id; if (!TILES[c.id]) s.as[c.id] = c.as; s.racks[p].splice(s.racks[p].indexOf(c.id), 1); }
    s.scores[p] += r.score; const drew = draw(s, p); s.last = { p, cells: cells.map(c => ({ ...c })), score: r.score, words: r.words.map(w => ({ text: w.text, cells: w.cells, score: w.score, real: w.real })), all: r.all, drew, before, best: s.best[p], open: true };
    if (!s.best[p] || r.score > s.best[p].score) s.best[p] = { score: r.score, word: r.words[0].text }; s.moves++; s.begun = true; s.passes = 0; if (!s.racks[p].length && !s.bag.length) s.out = p; nextTurn(s); return { ...r, drew };
  }
  function challenge(s, free) { // by whoever's turn it is now. If a word's wrong, the tiles come back up; if they're all right, the challenger misses this turn
    const l = s.last, wrong = l.words.filter(w => !w.real); l.open = false; if (!wrong.length) { if (!free && s.out < 0) nextTurn(s); return { right: false, wrong }; }
    for (const c of l.cells) { s.board[c.at] = -1; delete s.as[c.id]; } s.racks[l.p] = [...l.before]; s.bag.push(...l.drew); shuffle(s.bag); s.scores[l.p] -= l.score; s.best[l.p] = l.best; s.out = -1; s.moves--; s.last = null; return { right: true, wrong, taken: l };
  }
  const settle = s => { if (s.last) s.last.open = false; };
  function swap(s, ids) { // the new ones are drawn before the old ones go back in the bag
    const p = s.turn, r = s.racks[p]; settle(s); for (const id of ids) r.splice(r.indexOf(id), 1); const drew = draw(s, p); s.bag.push(...ids); shuffle(s.bag); s.passes = 0; s.last = null; s.begun = true; nextTurn(s); return drew;
  }
  function pass(s) { settle(s); s.last = null; s.begun = true; s.passes++; nextTurn(s); }
  const canSwap = s => s.bag.length >= HAND, ready = s => !s.end && (s.out >= 0 && !s.last?.open || s.passes >= s.n * 2); // over once somebody has gone out, or everybody has passed twice running
  function finish(s) { // everyone loses what's left on their rack, and whoever went out gains the lot
    const before = [...s.scores], left = s.racks.map(r => r.reduce((a, id) => a + worthOf(id), 0)); left.forEach((v, p) => { s.scores[p] -= v; if (s.out >= 0) s.scores[s.out] += v; });
    const top = Math.max(...s.scores); let won = s.scores.flatMap((v, p) => v === top ? [p] : []); if (won.length > 1) { const most = Math.max(...won.map(p => before[p])); won = won.filter(p => before[p] === most); } s.end = { left, before, won: won.length > 1 ? -2 : won[0] }; return s.end;
  }

  // ---- finding moves ----
  // Every move there is with these letters, using words no rarer than `most`. It stops for breath, so the picture never sticks.
  async function find(s, rack, most = 5, polite = true, breathe = null) {
    const W = words(), out = [], have = new Uint8Array(27), known = e => { const k = e >> 5 & 7; return k && (k <= most || k === 5 && !polite); }; for (const id of rack) have[TILES[id]]++; const total = rack.length, first = empty(s);
    const L = s.board.map(id => id < 0 ? 0 : letterOf(s, id)), V = s.board.map(id => id < 0 ? 0 : worthOf(id)); let since = performance.now(); const began = since;
    for (const down of [false, true]) {
      const at = (line, i) => down ? i * N + line : line * N + i, g = (r, c) => r < 0 || c < 0 || r >= N || c >= N ? 0 : L[at(r, c)];
      const fits = [], extra = []; // for each empty square: which letters make a word the other way, and what the letters already there are worth
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = r * N + c; fits[k] = -1; extra[k] = -1; if (g(r, c) || !g(r - 1, c) && !g(r + 1, c)) continue; let a = r, b = r, sum = 0; while (g(a - 1, c)) a--; while (g(b + 1, c)) b++; for (let j = a; j <= b; j++) if (j !== r) sum += V[at(j, c)]; let mask = 0; for (let l = 1; l <= 26; l++) { const w = []; for (let j = a; j <= b; j++) w.push(j === r ? l : g(j, c)); const k_ = rank(w); if (k_ && (k_ <= most || k_ === 5 && !polite)) mask |= 1 << l; } fits[k] = mask; extra[k] = sum; }
      for (let r = 0; r < N; r++) {
        const hook = Array.from({ length: N }, (_, c) => !g(r, c) && (first ? at(r, c) === MID : !!(g(r, c - 1) || g(r, c + 1) || g(r - 1, c) || g(r + 1, c)))); if (!hook.some(Boolean)) continue; const put = [];
        const walk = (c, group, used, touched, sum, times, side) => {
          if (c >= N || !group) return; const here = g(r, c), k = r * N + c;
          if (here) { const e = step(group, here); if (!e) return; const v = sum + V[at(r, c)]; if (used && touched && known(e) && (c === N - 1 || !g(r, c + 1))) keep(v, times, side); return walk(c + 1, e >>> 9, used, touched, v, times, side); }
          if (used === total) return; const b = BONUS[at(r, c)], lt = b === 't' ? 3 : b === 'd' ? 2 : 1, wt = b === 'T' ? 3 : b === 'D' ? 2 : 1, near = touched || hook[c], end = c === N - 1 || !g(r, c + 1);
          for (let i = group; ; i++) { const e = W[i], l = e & 31; if (fits[k] & 1 << l) for (const blank of [0, 1]) { const t = blank ? 0 : l; if (!have[t]) continue; have[t]--; put.push([at(r, c), t, l]); const v = blank ? 0 : WORTH[l] * lt, sd = side + (extra[k] >= 0 ? (extra[k] + v) * wt : 0); if (near && known(e) && end && !(first && used === 0)) keep(sum + v, times * wt, sd); walk(c + 1, e >>> 9, used + 1, near, sum + v, times * wt, sd); put.pop(); have[t]++; } if (e >> 8 & 1) break; }
        };
        const keep = (sum, times, side) => { if (put.length === 1 && down && extra[Math.floor(put[0][0] / N) + (put[0][0] % N) * N] >= 0 && sameAcross(put[0][0])) return; out.push({ score: sum * times + side + (put.length === HAND ? ALL : 0), put: put.map(p => [...p]) }); };
        const sameAcross = i => { const a = Math.floor(i / N), b = i % N; return b > 0 && L[i - 1] || b < 14 && L[i + 1]; }; // one tile that makes a word both ways is found both ways
        for (let c = 0; c < N; c++) { if (c && g(r, c - 1)) continue; let gap = 0, j = c; while (j < N && !hook[j]) { if (!g(r, j)) gap++; j++; } if (j >= N || gap >= total) continue; walk(c, 1, 0, false, 0, 1, 0); if (breathe && performance.now() - since > 6) { await breathe(); since = performance.now(); if (since - began > 6000 && out.length) return out; } }
      }
    }
    return out;
  }
  const cellsOf = (rack, m) => { const l = [...rack]; return m.put.map(([at, t, as]) => { const id = l.splice(l.findIndex(x => TILES[x] === t), 1)[0]; return { at, id, ...(t ? {} : { as }) }; }); };

  // ---- the computers ---- From 1 to 10: the rarest words they know, the longest they'll spot, how near to their best score they come, how good they are at spotting a wrong word, and whether they think about what they'll be left with.
  const LEVELS = [null, [1, 4, 0.35, 0.15, 0], [1, 5, 0.45, 0.25, 0], [2, 5, 0.55, 0.35, 0], [2, 6, 0.65, 0.45, 0], [2, 7, 0.75, 0.55, 0], [3, 8, 0.84, 0.65, 0], [3, 15, 0.92, 0.75, 0.3], [4, 15, 0.96, 0.85, 0.6], [4, 15, 1, 0.95, 0.9], [4, 15, 1, 1, 1]];
  const KEEP = { s: 7.5, x: 3, z: 2, e: 1.5, r: 1, a: 0.5, n: 0.5, t: 0.5, h: 0.5, c: 0.5, m: 0.5, d: 0, l: 0, i: -0.8, p: 0, y: -0.3, k: -1, o: -1.5, b: -1.5, g: -2, f: -1.5, j: -1.5, w: -3, u: -3, v: -5, q: -7 };
  function keeping(tiles) { // how useful these would be next time, in points
    const n = {}; let v = 0, vowels = 0, rest = 0; for (const t of tiles) { const c = char(t); n[c] = (n[c] || 0) + 1; if (!t) { v += 24; continue; } v += KEEP[c]; if (n[c] > 1) v -= c === 's' ? 4 : 'eai'.includes(c) ? 2 : 3; 'aeiou'.includes(c) ? vowels++ : rest++; } if (n.q && n.u) v += 8; return v - Math.max(0, Math.abs(vowels - rest) - 1) * 2;
  }
  const leftOver = (rack, m) => { const l = rack.map(id => TILES[id]); for (const [, t] of m.put) l.splice(l.indexOf(t), 1); return l; };
  const longest = (s, m) => { const cells = m.put.map(([at, , as]) => ({ at, as })), across = cells.length < 2 || Math.floor(cells[0].at / N) === Math.floor(cells[1].at / N), d = across ? 1 : N, has = i => s.board[i] >= 0 || cells.some(c => c.at === i); let n = 1, i = cells[0].at; while ((across ? i % N : i >= N) && has(i - d)) { i -= d; n++; } i = cells[0].at; while ((across ? i % N < 14 : i < CELLS - N) && has(i + d)) { i += d; n++; } return n; };
  const jobs = () => new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); done(); }; c.port2.postMessage(0); });
  async function think(s, level) { // looks only at the board, its own rack and how many are left in the bag. Gives { cells }, { swap } or { pass }
    const [most, long, near, , wise] = LEVELS[level] || LEVELS[5], rack = s.racks[s.turn]; let all = await find(s, rack, most, SET.polite, jobs); if (long < 15) { const short = all.filter(m => longest(s, m) <= long); if (short.length) all = short; }
    const last = !s.bag.length, after = m => { const l = leftOver(rack, m); return last ? l.length ? -l.reduce((a, t) => a + WORTH[t], 0) - 5 : 12 : keeping(l); }; for (const m of all) m.value = m.score + (wise ? wise * after(m) : 0); all.sort((a, b) => b.value - a.value);
    if (canSwap(s) && (!all.length || wise)) { let best = null; for (let bits = 0; bits < 1 << rack.length; bits++) { const kept = rack.filter((_, i) => bits >> i & 1), v = keeping(kept.map(id => TILES[id])); if (kept.length < rack.length && (!best || v > best.v)) best = { v, ids: rack.filter((_, i) => !(bits >> i & 1)) }; } if (!all.length || best.v * wise > all[0].value + 2) return { swap: best.ids }; }
    if (!all.length) return { pass: true }; if (near >= 1) return { cells: cellsOf(rack, all[0]) };
    const top = all[0].value, aim = top * Math.min(1, near + (Math.random() - 0.5) * 0.24), close = all.slice().sort((a, b) => Math.abs(a.value - aim) - Math.abs(b.value - aim)).slice(0, 4); return { cells: cellsOf(rack, close[Math.floor(Math.random() * close.length)]) };
  }
  // It only ever challenges a word that's wrong, but it may not notice one.
  const doubts = (s, level) => !!s.last?.open && s.last.words.some(w => !w.real && Math.random() < LEVELS[level][3]);

  return { N, CELLS, MID, HAND, ALL, SET, COUNTS, BONUS, WORTH, TILES, ABC, code, char, letterOf, worthOf, isWord, barred, rank, fresh, judge, play, challenge, settle, swap, pass, canSwap, ready, finish, find, cellsOf, think, doubts, empty, keeping };
})();
