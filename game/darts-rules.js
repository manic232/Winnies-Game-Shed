// The rules of darts, 501 and 301, and how the computer players choose what to aim at.
// Places on the board are [across, up] from its middle, in the same units as furnishings.js, where the edge of the board is 0.95 away.
// Everything down to the end of engine() has to look after itself, because thinking.js also runs it in a worker.
const DartsRules = (() => {
  function engine() {
    const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], BULL = 0.028, RING = 0.066, TREBLE = [0.415, 0.455], DOUBLE = [0.68, 0.72], EDGE = 0.95;
    function hit([x, y]) { // what's there: { n: the number, m: how many times it counts }
      const r = Math.hypot(x, y); if (r > DOUBLE[1]) return { n: 0, m: 1 }; if (r <= BULL) return { n: 25, m: 2 }; if (r <= RING) return { n: 25, m: 1 };
      const n = ORDER[Math.round(Math.atan2(x, y) / (Math.PI / 10) + 20) % 20]; return { n, m: r >= DOUBLE[0] ? 2 : r >= TREBLE[0] && r <= TREBLE[1] ? 3 : 1 };
    }
    // How far it is to the nearest wire. A dart that lands right on one doesn't always go in: about one in twenty-five of them bounce out, or one in two hundred or so of all the darts thrown. That's worked out from where
    // it was going, and not by chance, so that it's the same on both computers when a friend's playing online.
    function wire([x, y]) { const r = Math.hypot(x, y); if (r > DOUBLE[1] + 0.02) return 9; const a = Math.atan2(x, y) / (Math.PI / 10) + 0.5, d = Math.min(...[BULL, RING, ...TREBLE, ...DOUBLE].map(w => Math.abs(r - w))); return r > RING ? Math.min(d, Math.abs(a - Math.round(a)) * Math.PI / 10 * r) : d; }
    const bounces = (p, to) => wire(p) < 0.0034 && Math.floor(Math.abs(to[0]) * 1e8) % 25 === 0;
    function spot(n, m) { // the middle of a number's bed
      if (n === 25) return m === 2 ? [0, 0] : [0, 0.048]; const a = ORDER.indexOf(n) * Math.PI / 10, r = m === 3 ? 0.435 : m === 2 ? 0.70 : 0.57; return [Math.sin(a) * r, Math.cos(a) * r];
    }
    // ---- where to aim ----
    // For a thrower who's usually this far out (`spread`), what each aim is likely to hit, as [score, is it a double, how likely].
    const AIMS = [spot(25, 2)]; for (const n of ORDER) for (const m of [1, 2, 3]) AIMS.push(spot(n, m)); for (let i = 0; i < 12; i++) for (const r of [0.12, 0.26]) AIMS.push([Math.sin(i * Math.PI / 6) * r, Math.cos(i * Math.PI / 6) * r]); // and between them, for those who aren't so accurate
    const DISC = []; for (let i = 0; i < 16; i++) for (let j = 0; j < 24; j++) { const r = Math.sqrt(-2 * Math.log(1 - (i + 0.5) / 16)), a = (j + (i % 2) / 2 + 0.13) * Math.PI / 12; DISC.push([Math.cos(a) * r, Math.sin(a) * r]); } // evenly likely places round the aim
    const known = {};
    function chances(spread) { return AIMS.map(a => { const by = new Map(); for (const d of DISC) { const h = hit([a[0] + d[0] * spread, a[1] + d[1] * spread]), k = h.n * h.m * 2 + (h.m === 2 ? 1 : 0); by.set(k, (by.get(k) || 0) + 1 / DISC.length); } return [...by].map(([k, p]) => [k >> 1, k & 1, p]); }); }
    // How many more turns it takes from each score, and the best aim, worked up from the lowest. Going bust puts the score back to what it was at the start of the turn.
    const REACH = 170;
    function table(spread, out) {
      const key = spread.toFixed(4) + out; if (known[key]) return known[key]; const odds = chances(spread), mean = odds.map(l => l.reduce((a, [s, , p]) => a + s * p, 0)), most = mean.indexOf(Math.max(...mean)), V = new Float64Array(REACH + 1), first = new Int16Array(REACH + 1), pace = Math.max(...mean) * 3;
      const lowest = out ? 2 : 1, best = (from, left, darts, guess, memo) => { // expected turns after this one, with this many darts still to throw
        if (!darts) return [left === from ? guess : V[left], 0]; const id = left * 4 + darts, had = memo.get(id); if (had) return had; let low = 1e9, at = 0;
        for (let i = 0; i < odds.length; i++) { let v = 0; for (const [s, d, p] of odds[i]) { const to = left - s; v += p * (to === 0 && (d || !out) ? 0 : to < lowest ? guess : best(from, to, darts - 1, guess, memo)[0]); if (v > low) break; } if (v < low) { low = v; at = i; } }
        const r = [low, at]; memo.set(id, r); return r;
      };
      for (let s = lowest; s <= REACH; s++) { let g = s > lowest ? V[s - 1] + 1 : 12; for (let k = 0; k < 7; k++) { const [v, i] = best(s, s, 3, g, new Map()), next = 1 + v; first[s] = i; if (Math.abs(next - g) < 0.01) { g = next; break; } const down = best(s, s, 3, g + 1, new Map())[0], slope = Math.min(0.995, down - v); g = (1 + v - slope * g) / (1 - slope); } V[s] = g; }
      return known[key] = { odds, V, best, most, pace };
    }
    // Where to aim with `left` to go and this many darts, having started the turn on `from`. `open` is whether they've started scoring.
    function think(left, darts, from, open, out, spread) {
      const t = table(spread, out); if (!open) { let i = 0, b = -1; t.odds.forEach((l, k) => { const v = l.reduce((a, [s, d, p]) => a + (d ? p * (20 + s) : 0), 0); if (v > b) { b = v; i = k; } }); return AIMS[i]; }
      if (left > REACH) return AIMS[t.most]; const s = Math.min(REACH, from); return AIMS[t.best(s, left, darts, t.V[s], new Map())[1]];
    }
    return { ORDER, EDGE, RING, BULL, hit, spot, wire, bounces, think };
  }
  const E = Thinking(engine), { hit, spot } = E, value = h => h.n * h.m;

  // ---- a turn ---- What a throw does to a score: { left, open, bust, won }.
  function take({ left, open }, h, out, into) {
    if (!open && into && h.m !== 2) return { left, open, bust: false, won: false }; const to = left - value(h); if (to === 0 && (h.m === 2 || !out)) return { left: 0, open: true, bust: false, won: true };
    return to < (out ? 2 : 1) ? { left, open: true, bust: true, won: false } : { left: to, open: true, bust: false, won: false };
  }
  // How far out each of the computer players usually is. The best is about as good as a professional.
  const SPREAD = [0, 0.210, 0.175, 0.148, 0.125, 0.105, 0.088, 0.073, 0.060, 0.048, 0.038];
  const bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())), around = ([x, y], spread) => { const r = bell() * spread, a = Math.random() * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; };

  // ---- ways to finish ----
  const named = h => h.n === 25 ? h.m === 2 ? 'the bull' : 'the 25' : `${h.m === 3 ? 'treble ' : h.m === 2 ? 'double ' : ''}${h.n}`, short = h => !h.n ? '0' : h.n === 25 ? h.m === 2 ? '50' : '25' : 'SDT'[h.m - 1].replace('S', '') + h.n;
  const LIKED = [20, 16, 18, 12, 10, 8, 14, 4, 6, 2, 17, 19, 15, 13, 11, 9, 7, 5, 3, 1], all = []; for (const m of [1, 3, 2]) { for (const n of LIKED) all.push({ n, m }); if (m < 3) all.push({ n: 25, m }); }
  function way(left, darts, out) { // the usual sort of route, with as few darts as will do it. Nothing if there isn't one
    const worth = (h, last) => last ? (h.m === 2 ? (h.n === 25 ? 14 : LIKED.indexOf(h.n)) : h.m === 1 ? 0 : 9) : h.m === 1 ? (h.n === 25 ? 5 : 1) : h.m === 3 ? 4 + (20 - h.n) * 0.6 : 12 + (20 - h.n) * 0.3;
    for (let n = 1; n <= darts; n++) { let best = null, low = 1e9; (function go(to, k, cost, list) { if (cost >= low) return; if (k === 1) { for (const h of all) if (value(h) === to && (h.m === 2 || !out)) { const c = cost + worth(h, true); if (c < low) { low = c; best = [...list, h]; } } return; } for (const h of all) if (value(h) < to && (k !== 2 || to - value(h) <= (out ? 50 : 60))) go(to - value(h), k - 1, cost + worth(h, false) + (list.length && value(list.at(-1)) < value(h) ? 0.5 : 0), [...list, h]); })(left, n, 0, []); if (best) return best; }
    return null;
  }
  return { ORDER: E.ORDER, EDGE: E.EDGE, hit, spot, wire: E.wire, bounces: E.bounces, value, take, SPREAD, around, bell, named, short, way, think: E.think, ponder: E.ponder };
})();
