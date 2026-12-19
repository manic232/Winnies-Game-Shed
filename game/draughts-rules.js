// The rules of English draughts and the computer players.
// `engine` is self-contained: its source is also handed to a worker, so that a computer can
// think without holding up the animation.
//
// Only the 32 dark squares count, numbered 0 to 31. Dark starts on 1 to 12 and moves
// first, towards 32. A board is 32 numbers: 1 dark man, 2 dark king, -1 light man, -2 light king.
const DraughtsRules = (() => {
  const engine = function () {
    const DARK = 1, LIGHT = -1;
    const rowOf = s => s >> 2, colOf = s => 2 * (s & 3) + (rowOf(s) % 2 ? 0 : 1);
    const at = (r, c) => r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 4 + (c >> 1);
    const WAYS = [[-1, -1], [-1, 1], [1, -1], [1, 1]]; // the first two are forwards for light, the others for dark
    const NEXT = new Int8Array(128), OVER = new Int8Array(128);
    for (let s = 0; s < 32; s++) WAYS.forEach(([r, c], d) => { NEXT[s * 4 + d] = at(rowOf(s) + r, colOf(s) + c); OVER[s * 4 + d] = at(rowOf(s) + 2 * r, colOf(s) + 2 * c); });
    const start = () => Array.from({ length: 32 }, (_, s) => s < 12 ? 1 : s > 19 ? -1 : 0);
    const crowned = (s, side) => side === DARK ? s > 27 : s < 4; // the far row

    // Every legal move: { from, path: [squares landed on], took: [squares jumped] }. If anything can be
    // taken, those are the only legal moves, but any of them will do.
    function moves(b, side) {
      const list = [];
      for (let s = 0; s < 32; s++) if (b[s] * side > 0) {
        const man = b[s], king = man === 2 * side, lo = king || side === LIGHT ? 0 : 2, hi = king || side === DARK ? 4 : 2, path = [], took = [];
        b[s] = 0;
        (function jump(q) {
          let more = false;
          if (!path.length || king || !crowned(q, side)) for (let d = lo; d < hi; d++) { // a man that reaches the far row stops there
            const n = NEXT[q * 4 + d], o = OVER[q * 4 + d];
            if (o < 0 || b[o] || b[n] * side >= 0) continue;
            const was = b[n]; more = true;
            b[n] = 0; path.push(o); took.push(n); jump(o); path.pop(); took.pop(); b[n] = was;
          }
          if (!more && path.length) list.push({ from: s, path: [...path], took: [...took] });
        })(s);
        b[s] = man;
      }
      if (list.length) return list;
      for (let s = 0; s < 32; s++) if (b[s] * side > 0) {
        const king = b[s] === 2 * side, lo = king || side === LIGHT ? 0 : 2, hi = king || side === DARK ? 4 : 2;
        for (let d = lo; d < hi; d++) { const n = NEXT[s * 4 + d]; if (n >= 0 && !b[n]) list.push({ from: s, path: [n], took: [] }); }
      }
      return list;
    }
    function play(b, m) { // returns a new board
      const o = [...b], end = m.path[m.path.length - 1], side = Math.sign(b[m.from]);
      o[m.from] = 0; m.took.forEach(s => { o[s] = 0; });
      o[end] = crowned(end, side) ? 2 * side : b[m.from];
      return o;
    }
    const keyOf = (b, side) => b.map(v => v + 2).join('') + (side === DARK ? 'd' : 'l');

    // ---- computer players ----
    // Looks ahead through the moves and replies, always finishing any run of captures.
    let seed = 99; const rnd32 = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return seed ^ (seed >>> 13); };
    const ZA = new Int32Array(160).map(rnd32), ZB = new Int32Array(160).map(rnd32), TURN_A = rnd32(), TURN_B = rnd32();
    const BITS = 19, SIZE = 1 << BITS, tKey = new Int32Array(SIZE), tVal = new Int16Array(SIZE), tInfo = new Int16Array(SIZE), tMove = new Int16Array(SIZE);
    const WIN = 10000;
    let ha = 0, hb = 0, nodes = 0, stopAt = 0, stopped = false, trail = [], quiet = new Int32Array(1024);
    const flip = (s, v) => { const i = s * 5 + v + 2; ha ^= ZA[i]; hb ^= ZB[i]; };
    function hashOf(b, side) { ha = hb = 0; for (let s = 0; s < 32; s++) if (b[s]) flip(s, b[s]); if (side === LIGHT) { ha ^= TURN_A; hb ^= TURN_B; } }

    const CENTRE = Array.from({ length: 32 }, (_, s) => 3.5 - Math.max(Math.abs(rowOf(s) - 3.5), Math.abs(colOf(s) - 3.5)));
    function judge(b, side) { // how good the position is for `side`; a man is worth 100
      let dm = 0, dk = 0, lm = 0, lk = 0, v = 0;
      for (let s = 0; s < 32; s++) {
        const p = b[s]; if (!p) continue;
        const r = s >> 2;
        if (p === 1) { dm++; v += r * 2 + (r === 6 ? 14 : r === 5 ? 6 : 0) + CENTRE[s] * 2; }
        else if (p === -1) { lm++; v -= (7 - r) * 2 + (r === 1 ? 14 : r === 2 ? 6 : 0) + CENTRE[s] * 2; }
        else if (p === 2) { dk++; v += CENTRE[s] * 5; } else { lk++; v -= CENTRE[s] * 5; }
      }
      // Men left at home stop the other side getting kings.
      if (lm) v += (b[0] === 1 ? 5 : 0) + (b[2] === 1 ? 9 : 0) + (b[1] === 1 ? 4 : 0);
      if (dm) v -= (b[31] === -1 ? 5 : 0) + (b[29] === -1 ? 9 : 0) + (b[30] === -1 ? 4 : 0);
      const d = dm * 100 + dk * 145, l = lm * 100 + lk * 145, all = dm + dk + lm + lk;
      v += d - l;
      if (d !== l) v += (d > l ? 1 : -1) * (24 - all) * 4; // when ahead, swapping off helps
      if (all <= 8 && d !== l && dk && lk) { // close in on a side that's losing
        const up = d > l ? 1 : -1; let far = 0, n = 0;
        for (let s = 0; s < 32; s++) if (b[s] === 2 * up) for (let t = 0; t < 32; t++) if (b[t] * up < 0) { far += Math.max(Math.abs(rowOf(s) - rowOf(t)), Math.abs(colOf(s) - colOf(t))); n++; }
        v -= up * far / n * 4;
      }
      return Math.round(v * side);
    }

    const tag = m => m.from * 32 + m.path[m.path.length - 1];
    function make(b, m, side) {
      const man = b[m.from], end = m.path[m.path.length - 1], gone = m.took.map(s => b[s]), now = crowned(end, side) ? 2 * side : man;
      flip(m.from, man); b[m.from] = 0;
      for (const s of m.took) { flip(s, b[s]); b[s] = 0; }
      b[end] = now; flip(end, now); ha ^= TURN_A; hb ^= TURN_B;
      return { man, end, gone };
    }
    function unmake(b, m, u) { b[u.end] = 0; b[m.from] = u.man; m.took.forEach((s, i) => { b[s] = u.gone[i]; }); }

    function search(b, side, depth, alpha, beta, ply) {
      if ((++nodes & 1023) === 0 && performance.now() > stopAt) stopped = true;
      if (stopped) return 0;
      if (trail.includes(ha)) return 0; // seen before: heading for a draw
      const slot = ha & (SIZE - 1), known = tKey[slot] === hb && tInfo[slot];
      if (known && (tInfo[slot] >> 2) >= depth && depth > 0) {
        const v = tVal[slot], kind = tInfo[slot] & 3;
        if (kind === 3 || (kind === 1 && v >= beta) || (kind === 2 && v <= alpha)) return v;
      }
      const list = moves(b, side);
      if (!list.length) return ply - WIN;
      const taking = list[0].took.length > 0;
      if (depth <= 0 && !taking || ply > 60) return judge(b, side);
      if (list.length > 1) {
        const first = known ? tMove[slot] : -1;
        for (const m of list) m.rank = tag(m) === first ? 1e9 : m.took.length * 1e6 + quiet[tag(m)];
        list.sort((x, y) => y.rank - x.rank);
      }
      const a0 = alpha, sa = ha, sb = hb; let best = -WIN * 2, pick = null;
      const next = list.length === 1 && ply < 40 ? depth : depth - 1; // a forced reply costs nothing to follow
      trail.push(sa); let tried = 0;
      for (const m of list) {
        const u = make(b, m, side);
        let v;
        if (pick && depth > 1) { // later moves are rarely best, so they get a quicker look first
          const brief = !taking && depth > 3 && ++tried > 3 ? next - 1 - (tried > 7 ? 1 : 0) : next;
          v = -search(b, -side, brief, -alpha - 1, -alpha, ply + 1); if (v > alpha && brief < next) v = -search(b, -side, next, -alpha - 1, -alpha, ply + 1);
          if (v > alpha && v < beta) v = -search(b, -side, next, -beta, -alpha, ply + 1);
        } else v = -search(b, -side, next, -beta, -alpha, ply + 1);
        unmake(b, m, u); ha = sa; hb = sb;
        if (stopped) break;
        if (v > best) { best = v; pick = m; }
        if (v > alpha) alpha = v;
        if (alpha >= beta) { if (!taking) quiet[tag(m)] += depth * depth; break; }
      }
      trail.pop();
      if (!stopped && depth > 0 && Math.abs(best) < WIN - 200) { tKey[slot] = hb; tVal[slot] = best; tMove[slot] = tag(pick); tInfo[slot] = Math.min(depth, 200) << 2 | (best >= beta ? 1 : best <= a0 ? 2 : 3); }
      return best;
    }

    // `slack` is how far, in hundredths of a man, a level can misjudge a move; `slip` how often it doesn't look at all.
    const LEVELS = { 1: { depth: 1, slack: 90, slip: 0.22 }, 2: { depth: 2, slack: 45, slip: 0.05 }, 3: { depth: 4, slack: 18 }, 4: { depth: 6, slack: 8 }, 5: { depth: 40, slack: 2, ms: 1300 } };
    // `seen` lists earlier positions as [board, side], so that a computer that's ahead doesn't go round in circles.
    function think(board, side, level, seen = [], ms) {
      const b = [...board], list = moves(b, side), L = LEVELS[level];
      if (!list.length) return null;
      const any = () => list[Math.floor(Math.random() * list.length)];
      if (L.slip && Math.random() < L.slip) return { move: any(), score: 0, depth: 0 };
      tInfo.fill(0); quiet.fill(0); nodes = 0; stopped = false; stopAt = performance.now() + (ms || L.ms || 4000);
      trail = seen.map(([p, s]) => { hashOf(p, s); return ha; });
      hashOf(b, side); const sa = ha, sb = hb;
      trail = trail.filter(h => h !== sa); trail.push(sa);
      let order = list.map(m => ({ m, v: 0 })), depth = 0;
      for (let d = 1; d <= L.depth; d++) {
        let alpha = -WIN * 2; const now = [];
        for (const { m } of order) {
          const u = make(b, m, side), low = alpha - L.slack * 2 - 1; // exact for anything near the best
          let v = now.length ? -search(b, -side, d - 1, -low - 1, -low, 1) : low + 1;
          if (v > low) v = -search(b, -side, d - 1, -WIN * 2, -low, 1);
          unmake(b, m, u); ha = sa; hb = sb;
          if (stopped) break;
          now.push({ m, v }); alpha = Math.max(alpha, v);
        }
        if (stopped && now.length < order.length) { if (now.length && now[0].v > -WIN + 200 && now[0].v >= order[0].v - 30) order = [...now.sort((x, y) => y.v - x.v), ...order.filter(o => !now.some(n => n.m === o.m))]; break; }
        order = now.sort((x, y) => y.v - x.v); depth = d;
        if (Math.abs(order[0].v) > WIN - 200 || (list.length === 1 && d > 5)) break;
      }
      const best = order[0].v, sure = Math.abs(best) > WIN - 200;
      let choice = order[0], top = -Infinity;
      if (!sure) for (const o of order) { if (o.v < best - L.slack * 2) continue; const v = o.v + (Math.random() - 0.5) * 2 * L.slack; if (v > top) { top = v; choice = o; } }
      return { move: choice.m, score: best, depth, nodes };
    }
    return { DARK, LIGHT, rowOf, colOf, start, crowned, moves, play, keyOf, judge, think, LEVELS };
  };

  // ---- thinking in the background ----
  const here = engine();
  let worker = null, asked = 0; const waiting = new Map();
  function open() {
    if (worker !== null) return worker;
    try { // a page opened from a folder can't load a worker file, but it can run one made on the spot
      const code = `const e=(${engine.toString()})();onmessage=m=>{const{id,a}=m.data;postMessage({id,out:e.think(...a)});};`;
      worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      worker.onmessage = m => { const w = waiting.get(m.data.id); waiting.delete(m.data.id); w?.done(m.data.out); };
      worker.onerror = e => { console.warn('Thinking on the page instead', e.message); worker = false; for (const w of waiting.values()) w.done(here.think(...w.a)); waiting.clear(); };
    } catch (e) { console.warn('Thinking on the page instead', e); worker = false; }
    return worker;
  }
  const ponder = (...a) => new Promise(done => {
    const w = open(); if (!w) return done(here.think(...a));
    waiting.set(++asked, { done, a }); w.postMessage({ id: asked, a });
  });
  return { ...here, ponder };
})();
