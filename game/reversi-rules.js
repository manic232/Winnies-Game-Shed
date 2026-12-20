// The rules of Reversi and the computer players. `engine` is self-contained, like the one in draughts-rules.js.
//
// The squares are numbered 0 to 63, a row at a time. A board is 64 numbers: 1 dark, -1 light, 0 empty. Dark goes first.
const ReversiRules = (() => {
  const engine = function () {
    const DARK = 1, LIGHT = -1;
    const rowOf = s => s >> 3, colOf = s => s & 7;
    const start = () => { const b = new Array(64).fill(0); b[27] = b[36] = LIGHT; b[28] = b[35] = DARK; return b; };

    // Thinking is done on a 10 by 10 board, with a border round the edge to stop at.
    const WAYS = [-11, -10, -9, -1, 1, 9, 10, 11], IN = s => (s >> 3) * 10 + (s & 7) + 11, OUT = q => (Math.floor(q / 10) - 1) * 8 + q % 10 - 1;
    const padded = b => { const o = new Int8Array(100).fill(9); for (let s = 0; s < 64; s++) o[IN(s)] = b[s]; return o; };
    // Every legal move: { sq, turns: [squares whose discs turn over, nearest first] }.
    function moves(board, side) {
      const b = padded(board), list = [];
      for (let s = 0; s < 64; s++) {
        const at = IN(s), turns = []; if (b[at]) continue;
        for (const d of WAYS) { let q = at + d, n = 0; while (b[q] === -side) { q += d; n++; } if (n && b[q] === side) while (n) turns.push([n, OUT(at + d * n--)]); }
        if (turns.length) list.push({ sq: s, turns: turns.sort((x, y) => x[0] - y[0]).map(t => t[1]) });
      }
      return list;
    }
    const play = (b, m, side) => { const o = [...b]; o[m.sq] = side; for (const s of m.turns) o[s] = side; return o; };
    const count = b => [b.filter(v => v > 0).length, b.filter(v => v < 0).length];

    // ---- computer players ----
    let seed = 41; const rnd32 = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return seed ^ (seed >>> 13); };
    const ZA = new Int32Array(200).map(rnd32), ZB = new Int32Array(200).map(rnd32), TURN_A = rnd32(), TURN_B = rnd32();
    const SIZE = 1 << 20, tKey = new Int32Array(SIZE), tVal = new Int16Array(SIZE), tInfo = new Int16Array(SIZE), tMove = new Int8Array(SIZE);
    const WIN = 10000, SQUARES = Array.from({ length: 64 }, (_, s) => IN(s)), gone = new Uint8Array(4096); // discs turned over, to turn back
    let b, ha = 0, hb = 0, top = 0, nodes = 0, stopAt = 0, stopped = false, liked = new Int32Array(200);
    // How good a square is to hold: corners can't be turned back, and the squares beside an empty corner give it away.
    const WORTH = [[90, -16, 8, 4], [-16, -32, -3, -2], [8, -3, 4, 1], [4, -2, 1, 1]], worth = new Int8Array(100);
    for (let s = 0; s < 64; s++) worth[IN(s)] = WORTH[Math.min(s >> 3, 7 - (s >> 3))][Math.min(s & 7, 7 - (s & 7))];
    const CORNERS = [[11, 1, 10], [18, -1, 10], [81, 1, -10], [88, -1, -10]];

    function fits(at, side) { for (let i = 0; i < 8; i++) { const d = WAYS[i]; let q = at + d; if (b[q] !== -side) continue; do q += d; while (b[q] === -side); if (b[q] === side) return true; } return false; }
    function make(at, side) {
      const from = top, k = side > 0 ? 100 : 0, o = 100 - k;
      for (let i = 0; i < 8; i++) { const d = WAYS[i]; let q = at + d; if (b[q] !== -side) continue; do q += d; while (b[q] === -side); if (b[q] === side) for (q -= d; q !== at; q -= d) { b[q] = side; gone[top++] = q; ha ^= ZA[q + k] ^ ZA[q + o]; hb ^= ZB[q + k] ^ ZB[q + o]; } }
      if (top === from) return false;
      b[at] = side; ha ^= ZA[at + k] ^ TURN_A; hb ^= ZB[at + k] ^ TURN_B; return true;
    }
    function unmake(at, side, from) { b[at] = 0; while (top > from) b[gone[--top]] = -side; }

    function judge(side) { // how good the position is for `side`, where a disc is worth very little until the end
      let mine = 0, yours = 0, open = 0, v = 0, empty = 0, discs = 0;
      for (const at of SQUARES) {
        const p = b[at];
        if (!p) { empty++; if (fits(at, side)) mine++; if (fits(at, -side)) yours++; continue; }
        discs += p === side ? 1 : -1;
        let edge = 0; for (let i = 0; i < 8; i++) if (b[at + WAYS[i]] === 0) edge++;
        open += p === side ? -edge : edge; v += p === side ? worth[at] : -worth[at];
      }
      for (const [at, x, y] of CORNERS) { // once a corner's taken, what's next to it is safe, and so is the edge running out from it
        const p = b[at]; if (!p) continue; let safe = 0;
        for (const q of [at + x, at + y, at + x + y]) if (b[q] !== 0 && b[q] !== 9) v -= (b[q] === side ? 1 : -1) * worth[q];
        for (const d of [x, y]) for (let q = at + d; b[q] === p; q += d) safe++;
        v += (p === side ? 1 : -1) * safe * 9;
      }
      const early = empty / 60;
      return Math.round(v * 1.5 + (mine - yours) * (9 + 5 * early) + open * (1.2 + 1.6 * early) + (!mine ? -25 : 0) + (!yours ? 25 : 0) + discs * (empty < 14 ? 3 : -0.6 * early));
    }
    function final(side) { let d = 0, e = 0; for (const at of SQUARES) { d += b[at]; if (!b[at]) e++; } d *= side; return d ? Math.sign(d) * (WIN + (Math.abs(d) + e) * 10) : 0; } // empty squares go to the winner

    function search(side, depth, alpha, beta, passed) {
      if ((++nodes & 511) === 0 && performance.now() > stopAt) stopped = true;
      if (stopped) return 0;
      if (depth <= 0 && !passed) return judge(side);
      const slot = ha & (SIZE - 1), known = tKey[slot] === hb && tInfo[slot];
      if (known && (tInfo[slot] >> 2) >= depth) { const v = tVal[slot], kind = tInfo[slot] & 3; if (kind === 3 || kind === 1 && v >= beta || kind === 2 && v <= alpha) return v; }
      const list = [], first = known ? tMove[slot] : -1, sa = ha, sb = hb, from = top;
      for (const at of SQUARES) if (!b[at] && fits(at, side)) list.push({ at, rank: at === first ? 1e9 : worth[at] * 40 + liked[at + (side > 0 ? 100 : 0)] });
      if (!list.length) {
        if (passed) return final(side);
        ha ^= TURN_A; hb ^= TURN_B; const v = -search(-side, depth, -beta, -alpha, true); ha = sa; hb = sb; return v;
      }
      if (depth > 2) for (const m of list) if (m.at !== first) { make(m.at, side); let n = 0; for (const q of SQUARES) if (!b[q] && fits(q, -side)) n++; unmake(m.at, side, from); ha = sa; hb = sb; m.rank -= n * 300; } // leave the other side little to do
      list.sort((x, y) => y.rank - x.rank);
      const a0 = alpha; let best = -WIN * 3, pick = list[0].at;
      for (let i = 0; i < list.length; i++) {
        const { at } = list[i]; make(at, side);
        let v = i ? -search(-side, depth - 1, -alpha - 1, -alpha, false) : -search(-side, depth - 1, -beta, -alpha, false);
        if (i && v > alpha && v < beta) v = -search(-side, depth - 1, -beta, -alpha, false);
        unmake(at, side, from); ha = sa; hb = sb; if (stopped) return 0;
        if (v > best) { best = v; pick = at; }
        if (v > alpha) alpha = v;
        if (alpha >= beta) { liked[at + (side > 0 ? 100 : 0)] += depth * depth; break; }
      }
      tKey[slot] = hb; tVal[slot] = best; tMove[slot] = pick; tInfo[slot] = Math.min(depth, 200) << 2 | (best >= beta ? 1 : best <= a0 ? 2 : 3);
      return best;
    }

    // `slack` is how far a level can misjudge a move, `slip` how often it doesn't look at all, and `end` how many empty
    // squares there are when it starts to play the rest out to the last disc. The first level just likes turning over a lot.
    const LEVELS = {
      1: { greedy: true, slip: 0.60 }, 2: { depth: 1, slack: 170, slip: 0.42 }, 3: { depth: 1, slack: 95, slip: 0.18, end: 1 }, 4: { depth: 1, slack: 45, slip: 0.06, end: 2 }, 5: { depth: 2, slack: 34, slip: 0.02, end: 4 },
      6: { depth: 3, slack: 20, end: 7 }, 7: { depth: 4, slack: 12, end: 9 }, 8: { depth: 6, slack: 7, end: 12 }, 9: { depth: 8, slack: 4, end: 14 }, 10: { depth: 60, slack: 1, ms: 6000, end: 60 },
    };
    function think(board, side, level, ms) {
      const list = moves(board, side), L = LEVELS[level], begun = performance.now(), limit = ms || L.ms || 4000, empty = board.filter(v => !v).length;
      if (!list.length) return null;
      const any = l => l[Math.floor(Math.random() * l.length)];
      if (L.slip && Math.random() < L.slip) return { move: any(list), score: 0, depth: 0 };
      if (L.greedy) { const most = Math.max(...list.map(m => m.turns.length)); return { move: any(list.filter(m => m.turns.length >= most - 1)), score: 0, depth: 0 }; }
      b = padded(board); top = 0; ha = hb = 0; for (const at of SQUARES) if (b[at]) { const i = at + (b[at] > 0 ? 100 : 0); ha ^= ZA[i]; hb ^= ZB[i]; } if (side === LIGHT) { ha ^= TURN_A; hb ^= TURN_B; }
      tInfo.fill(0); liked.fill(0); nodes = 0; stopped = false; stopAt = begun + limit;
      const sa = ha, sb = hb, deepest = empty <= L.end ? empty : Math.min(L.depth, empty); let order = list.map(m => ({ m, v: worth[IN(m.sq)] })).sort((x, y) => y.v - x.v), depth = 0;
      for (let d = deepest < 5 ? deepest : 1; d <= deepest; d++) {
        let alpha = -WIN * 3; const now = [];
        for (const { m } of order) {
          const low = alpha - L.slack * 2 - 1; make(IN(m.sq), side); // exact for anything near the best
          let v = now.length ? -search(-side, d - 1, -low - 1, -low, false) : low + 1;
          if (v > low) v = -search(-side, d - 1, -WIN * 3, -low, false);
          unmake(IN(m.sq), side, 0); ha = sa; hb = sb; if (stopped) break;
          now.push({ m, v }); alpha = Math.max(alpha, v);
        }
        if (stopped) { if (now.length && now.length < order.length) order = [...now.sort((x, y) => y.v - x.v), ...order.filter(o => !now.some(n => n.m === o.m)).map(o => ({ m: o.m, v: -WIN * 3 }))]; break; }
        order = now.sort((x, y) => y.v - x.v); depth = d; if (list.length === 1 && d > 5 || performance.now() - begun > limit * 0.6) break;
      }
      const best = order[0].v, sure = depth >= empty;
      let choice = order[0], most = -Infinity;
      if (!sure) for (const o of order) { if (o.v < best - L.slack * 2) continue; const v = o.v + (Math.random() - 0.5) * 2 * L.slack; if (v > most) { most = v; choice = o; } }
      return { move: choice.m, score: best, depth, nodes };
    }
    return { DARK, LIGHT, rowOf, colOf, start, moves, play, count, think, LEVELS };
  };
  return Thinking(engine);
})();
