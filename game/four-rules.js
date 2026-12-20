// The rules of 4 In Line and the computer players. `engine` is self-contained, like the one in draughts-rules.js.
//
// The grid is 7 columns by 6 rows. A board is 42 numbers, a row at a time from the bottom: 1 for whoever has the first
// colour, -1 for the other, 0 empty. A move is just the number of a column, 0 to 6.
const FourRules = (() => {
  const engine = function () {
    const COLS = 7, ROWS = 6;
    const colOf = s => s % COLS, rowOf = s => Math.floor(s / COLS);
    const start = () => new Array(COLS * ROWS).fill(0);
    const moves = b => [0, 1, 2, 3, 4, 5, 6].filter(c => !b[(ROWS - 1) * COLS + c]);
    const landing = (b, c) => { for (let r = 0; r < ROWS; r++) if (!b[r * COLS + c]) return r * COLS + c; return -1; }; // where a disc dropped in this column ends up
    const play = (b, c, side) => { const o = [...b]; o[landing(b, c)] = side; return o; };
    const LINES = [];                // every run of four
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [x, y] of [[1, 0], [0, 1], [1, 1], [-1, 1]])
      if (c + 3 * x >= 0 && c + 3 * x < COLS && r + 3 * y < ROWS) LINES.push([0, 1, 2, 3].map(k => (r + k * y) * COLS + c + k * x));
    const four = b => { // the squares of whatever's been made, or null: one disc can finish more than one line
      const made = LINES.filter(l => b[l[0]] && l.every(s => b[s] === b[l[0]])); return made.length ? { side: b[made[0][0]], squares: [...new Set(made.flat())], lines: made } : null;
    };

    // ---- computer players ----
    // Thinking is done with one bit for each place, 7 to a column with the top one always empty, so that moving all the bits
    // along at once finds every line. There are 49 of them, which won't go in one number: columns 0 to 3 are in the first
    // (`l`) and 4 to 6 in the second (`h`).
    const M = (1 << 28) - 1, N = (1 << 21) - 1, FOOT_L = 1 | 1 << 7 | 1 << 14 | 1 << 21, FOOT_H = 1 | 1 << 7 | 1 << 14, ALL_L = FOOT_L * 63, ALL_H = FOOT_H * 63;
    const ODD_L = FOOT_L * 21, ODD_H = FOOT_H * 21; // rows 1, 3 and 5, counting from 1
    const ones = v => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return Math.imul(v + (v >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
    let wl = 0, wh = 0;
    // Finds every empty place that would finish a line for these discs, and leaves them in wl and wh.
    function spots(l, h, ml, mh) {
      let a = l << 1 & l << 2 & l << 3 & M, b = h << 1 & h << 2 & h << 3 & N; // straight up
      for (let k = 6; k < 9; k++) {
        const k2 = k * 2, k3 = k * 3;
        const ul = l << k & M, uh = (h << k | l >>> 28 - k) & N, dl = (l >>> k | h << 28 - k) & M, dh = h >>> k;
        const u2l = ul & l << k2, u2h = uh & (h << k2 | l >>> 28 - k2), d2l = dl & (l >>> k2 | h << 28 - k2), d2h = dh & h >>> k2;
        a |= u2l & (l << k3 | dl) | d2l & (ul | l >>> k3 | h << 28 - k3);
        b |= u2h & (h << k3 | l >>> 28 - k3 | dh) | d2h & (uh | h >>> k3);
      }
      wl = a & (ALL_L ^ ml); wh = b & (ALL_H ^ mh);
    }

    const SIZE = 1 << 22, tLow = new Int32Array(SIZE), tHigh = new Int32Array(SIZE), tVal = new Int16Array(SIZE), tInfo = new Int16Array(SIZE); // info: how deep * 32 + best column * 4 + kind
    const WIN = 10000, SURE = WIN - 100, INWARDS = [3, 2, 4, 1, 5, 0, 6];
    let nodes = 0, stopAt = 0, stopped = false;
    const rank = new Int32Array(7 * 50), order = new Int8Array(7 * 50); // lists of moves, 7 for each depth

    // How good it looks for whoever's turn it is. What matters is places that would finish a line. Once the rest of the grid
    // has filled up, the first player gets the ones in odd rows and the second the ones in even rows, if nothing's in the way.
    function judge(pl, ph, ol, oh, ml, mh, n) {
      spots(pl, ph, ml, mh); let al = wl, ah = wh; spots(ol, oh, ml, mh); let bl = wl, bh = wh;
      const first = !(n & 1), mineL = first ? ODD_L : ~ODD_L, mineH = first ? ODD_H : ~ODD_H;
      let v = 0;
      // a place above one the other side is waiting for is no use
      const a2l = al & ~(bl << 1), a2h = ah & ~(bh << 1), b2l = bl & ~(al << 1), b2h = bh & ~(ah << 1);
      const ga = ones(a2l & mineL) + ones(a2h & mineH), gb = ones(b2l & ~mineL) + ones(b2h & ~mineH);
      v += ga * 34 - gb * 34 + (ones(a2l) + ones(a2h) - ga) * 12 - (ones(b2l) + ones(b2h) - gb) * 12;
      if (ga && !gb) v += 22; if (gb && !ga) v -= 22;
      v += (ones(pl >>> 21) - ones(ol >>> 21)) * 6 + (ones(pl >>> 14 & 127) + ones(ph & 127) - ones(ol >>> 14 & 127) - ones(oh & 127)) * 4 + (ones(pl >>> 7 & 127) + ones(ph >>> 7 & 127) - ones(ol >>> 7 & 127) - ones(oh >>> 7 & 127)) * 2;
      return v;
    }

    // p: the discs of whoever's turn it is; m: everybody's; n: how many there are.
    function search(pl, ph, ml, mh, n, depth, alpha, beta) {
      if ((++nodes & 2047) === 0 && performance.now() > stopAt) stopped = true;
      if (stopped || n === 42) return 0;
      const ol = pl ^ ml, oh = ph ^ mh; let cl = ml + FOOT_L & ALL_L, ch = mh + FOOT_H & ALL_H; // where a disc can land
      spots(pl, ph, ml, mh); if (wl & cl | wh & ch) return WIN - n - 1;
      spots(ol, oh, ml, mh); const fl = wl & cl, fh = wh & ch;
      if (fl | fh) { if (fl & fl - 1 || fh & fh - 1 || fl && fh) return n + 2 - WIN; cl = fl; ch = fh; } // has to stop that one, and can't stop two
      cl &= ~(wl >>> 1); ch &= ~(wh >>> 1); if (!(cl | ch)) return n + 2 - WIN;                             // and can't go under another
      if (depth <= 0) return judge(pl, ph, ol, oh, ml, mh, n);
      const left = 42 - n; if (depth > left) depth = left;
      if (beta > WIN - n - 3) { beta = WIN - n - 3; if (alpha >= beta) return beta; }
      if (alpha < n + 4 - WIN) { alpha = n + 4 - WIN; if (alpha >= beta) return alpha; }
      const kl = pl + ml, kh = ph + mh, slot = (Math.imul(kl, 0x9e3779b1) ^ Math.imul(kh, 0x85ebca6b)) >>> 10;
      let first = -1;
      if (tLow[slot] === kl && tHigh[slot] === kh && tInfo[slot]) {
        const i = tInfo[slot], v = tVal[slot], kind = i & 3; first = i >> 2 & 7;
        if (i >> 5 >= depth || v > SURE && kind !== 2 || v < -SURE && kind !== 1) if (kind === 3 || kind === 1 && v >= beta || kind === 2 && v <= alpha) return v;
      }
      const at = n * 7; let count = 0;
      for (let i = 0; i < 7; i++) {
        const c = INWARDS[i], low = c < 4, bit = low ? cl & 127 << c * 7 : ch & 127 << (c - 4) * 7; if (!bit) continue;
        let r = 1000 - i; if (c === first) r = 100000; else { if (low) spots(pl | bit, ph, ml | bit, mh); else spots(pl, ph | bit, ml, mh | bit); r += (ones(wl) + ones(wh)) * 100; }
        let j = at + count++; while (j > at && rank[j - 1] < r) { rank[j] = rank[j - 1]; order[j] = order[j - 1]; j--; } rank[j] = r; order[j] = c;
      }
      const a0 = alpha; let best = -WIN * 2, pick = order[at];
      for (let i = 0; i < count; i++) {
        const c = order[at + i], low = c < 4, bit = low ? cl & 127 << c * 7 : ch & 127 << (c - 4) * 7, nl = low ? ml | bit : ml, nh = low ? mh : mh | bit;
        let v = i ? -search(ol, oh, nl, nh, n + 1, depth - 1, -alpha - 1, -alpha) : -search(ol, oh, nl, nh, n + 1, depth - 1, -beta, -alpha);
        if (i && v > alpha && v < beta) v = -search(ol, oh, nl, nh, n + 1, depth - 1, -beta, -alpha);
        if (stopped) return 0;
        if (v > best) { best = v; pick = c; }
        if (v > alpha) alpha = v;
        if (alpha >= beta) break;
      }
      tLow[slot] = kl; tHigh[slot] = kh; tVal[slot] = best; tInfo[slot] = depth << 5 | pick << 2 | (best >= beta ? 1 : best <= a0 ? 2 : 3);
      return best;
    }

    // How whoever starts can be sure of winning, whatever the other side does. Each one is the columns played so far and then
    // the best reply. They were worked out beforehand, by following every game to its end. Mirror images aren't listed.
    const BOOK = '3 303 311 325 333 30304 30313 30323 30333 30343 30353 30362 31101 31113 31121 31133 31143 31153 31163 32503 32513 32525 32533 32544 32556 32565 33304 33313 33323 33333 3030400 3030415 3030423 3030432 3030442 3030452 3030462 3031303 3031313 3031323 3031334 3031343 3031353 3031363 3032303 3032323 3032333 3033304 3033315 3033323 3033334 3033343 3033355 3033363 3034303 3034323 3034332 3034343 3034363 3035303 3035323 3035332 3035343 3035353 3036204 3036212 3036224 3036234 3036243 3036252 3110104 3110114 3110133 3110141 3110151 3110161 3111304 3111316 3111321 3111334 3111343 3111351 3111362 3112101 3112112 3112121 3112133 3112143 3112151 3112161 3113305 3113313 3113323 3113331 3113343 3113353 3113363 3114303 3114323 3114333 3114343 3115303 3115325 3115333 3115345 3115353 3116303 3116323 3116333 3116343 3116353 3116364 3250304 3250323 3250335 3250343 3250353 3250363 3251303 3251314 3251323 3251332 3251343 3251353 3251363 3252505 3252515 3252522 3252535 3252543 3252553 3252562 3253303 3253313 3253325 3253336 3253343 3253352 3253363 3254402 3254413 3254424 3254433 3254442 3254454 3254463 3255604 3255614 3255624 3255634 3255644 3255654 3255664 3256503 3256515 3256535 3256545 3256553 3256565 3330402 3330415 3330423 3330432 3330442 3330453 3330462 3331302 3331313 3331323 3331331 3331343 3331351 3331363 3332302 3332323 3332332 3332341 3332362 3333302 3333311 3333322 3333332';
    let book = null;
    function known(board) {
      if (!book) { book = new Map(); for (const line of BOOK.split(' ')) for (const turn of [c => +c, c => 6 - c]) { const played = [...line].map(turn), reply = played.pop(); let b = start(); played.forEach((c, i) => { b = play(b, c, i % 2 ? -1 : 1); }); const k = b.map(Math.abs).join('') + b.join(''); if (!book.has(k)) book.set(k, reply); } }
      const k = b => b.map(Math.abs).join('') + b.join(''), other = board.map(v => -v || 0); return book.get(k(board)) ?? book.get(k(other)); // either colour can have started
    }

    // `slack` is how far a level can misjudge a move, and `slip` how often it doesn't look at all.
    const LEVELS = {
      1: { depth: 0, slack: 60, slip: 0.50 }, 2: { depth: 1, slack: 45, slip: 0.32 }, 3: { depth: 1, slack: 30, slip: 0.16 }, 4: { depth: 2, slack: 24, slip: 0.09 }, 5: { depth: 3, slack: 18, slip: 0.04 },
      6: { depth: 4, slack: 14, slip: 0.01 }, 7: { depth: 6, slack: 10 }, 8: { depth: 9, slack: 6 }, 9: { depth: 13, slack: 3 }, 10: { depth: 42, slack: 0, ms: 6000, book: true },
    };
    function think(board, side, level, ms) {
      const list = moves(board), L = LEVELS[level], begun = performance.now(), limit = ms || L.ms || 4000, n = board.filter(v => v).length;
      if (!list.length) return null;
      const any = l => l[Math.floor(Math.random() * l.length)];
      if (L.slip && Math.random() < L.slip) return { move: any(list), score: 0, depth: 0 };
      let pl = 0, ph = 0, ml = 0, mh = 0;
      board.forEach((v, s) => { if (!v) return; const c = colOf(s), bit = 1 << (c % 4) * 7 + rowOf(s); if (c < 4) { ml |= bit; if (v === side) pl |= bit; } else { mh |= bit; if (v === side) ph |= bit; } });
      const reply = L.book && n % 2 === 0 ? known(board) : undefined; if (reply !== undefined) return { move: reply, score: 0, depth: 42, book: true };
      tInfo.fill(0); nodes = 0; stopped = false; stopAt = begun + limit;
      const ol = pl ^ ml, oh = ph ^ mh, left = 42 - n, deepest = Math.min(L.depth, left - 1);
      const after = (c, d, low, high) => { // what playing column c is worth, looking d moves further
        const b = play(board, c, side); if (four(b)) return WIN - n - 1;
        const bit = c < 4 ? (ml + FOOT_L & 127 << c * 7) : (mh + FOOT_H & 127 << (c - 4) * 7); return -search(ol, oh, c < 4 ? ml | bit : ml, c < 4 ? mh : mh | bit, n + 1, d, -high, -low);
      };
      let sorted = INWARDS.filter(c => list.includes(c)).map(c => ({ c, v: 0 })), depth = 0;
      for (let d = deepest < 5 ? deepest : 1; d <= deepest; d++) {
        let alpha = -WIN * 2; const now = [];
        for (const { c } of sorted) {
          const low = alpha - L.slack * 2 - 1; // exact for anything near the best
          let v = now.length ? after(c, d, low, low + 1) : low + 1; if (v > low) v = after(c, d, low, WIN * 2);
          if (stopped) break; now.push({ c, v }); alpha = Math.max(alpha, v);
        }
        if (stopped) { if (now.length) sorted = [...now.sort((x, y) => y.v - x.v), ...sorted.filter(o => !now.some(x => x.c === o.c)).map(o => ({ c: o.c, v: -WIN * 2 }))]; break; }
        sorted = now.sort((x, y) => y.v - x.v); depth = d;
        if (list.length === 1 || sorted[0].v > SURE || sorted[0].v < -SURE || performance.now() - begun > limit * 0.6) break; // it's settled, or there isn't time to look further
      }
      const best = sorted[0].v; let choice = sorted[0], most = -Infinity;
      if (best < SURE) for (const o of sorted) { if (o.v < best - L.slack * 2) continue; const v = o.v + (Math.random() - 0.5) * 2 * L.slack; if (v > most) { most = v; choice = o; } }
      return { move: choice.c, score: best, depth, nodes, all: sorted };
    }
    return { COLS, ROWS, LINES, colOf, rowOf, start, moves, landing, play, four, think, LEVELS };
  };
  return Thinking(engine);
})();
