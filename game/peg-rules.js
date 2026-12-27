// The rules of Peg Solitaire and its fourteen boards.
//
// Each board is drawn with an o for every hole. On the square ones a peg can jump up, down, left and right. On the ones with
// `slant` each row sits half a hole along from the last, so there are six ways to jump. `start` is the hole that's empty to begin
// with, counting along each row from the top, and `end` is the one to finish in if the last peg has to be in the circled hole.
// Both are the exact middle of the board on most of them. European, marked `off`, is a well-known board where the last peg can never be
// in the middle, so it's the closest hole that's possible.
// Every board has been worked through beforehand, to be sure it can be solved from `start`, and with the last peg in `end`.
const PegRules = (() => {
  const steps = (...n) => n.map(k => ' '.repeat((Math.max(...n) - k) / 2) + 'o'.repeat(k));           // rows of these lengths
  const slants = (...n) => n.map(k => ' '.repeat(Math.max(...n) - k) + Array(k).fill('o').join(' '));  // the same, for boards with a slant
  const full = n => Array(n).fill('o').join('');
  const cross = (up, right, down, left) => Array.from({ length: up + 3 + down }, (_, r) => r >= up && r < up + 3 ? 'o'.repeat(left + 3 + right) : ' '.repeat(left) + 'ooo');
  const BOARDS = {
    classic: { name: 'Classic', rows: cross(2, 2, 2, 2), start: 16, end: 16 },
    star: { name: 'Star', slant: true, rows: ['    o       o', '     o     o', '      o o o', '     o o o o', 'o o o o o o o o o', '     o o o o', '      o o o', '     o     o', '    o       o'], start: 15, end: 15 },
    pyramid: { name: 'Pyramid', rows: steps(1, 3, 3, 5, 5, 7, 7), start: 9, end: 9 },
    trapezoid: { name: 'Trapezoid', slant: true, rows: slants(7, 8, 9, 10, 11), start: 19, end: 19 },
    square: { name: 'Square', rows: [full(7), 'o ooo o', full(7), full(7), full(7), 'o ooo o', full(7)], start: 22, end: 22 }, // a plain square can only be finished in the middle if it's 9 by 9, so this one has four places without a hole
    european: { name: 'European', rows: steps(3, 5, 7, 7, 7, 5, 3), start: 25, end: 11, off: true },
    cross: { name: 'Cross', rows: cross(3, 2, 3, 2), start: 19, end: 19 },
    asymmetric: { name: 'Asymmetric', rows: ['ooo', 'ooo', full(7), full(7), full(7), '    ooo', '    ooo'], start: 16, end: 16 },
    rhombus: { name: 'Rhombus', rows: steps(1, 5, 9, 13, 9, 5, 1), start: 21, end: 21 },
    german: { name: 'German', rows: cross(3, 3, 3, 3), start: 22, end: 22 },
    triangle: { name: 'Triangle', slant: true, rows: slants(1, 2, 3, 4, 5), start: 12, end: 4 },
    diamond: { name: 'Diamond', rows: steps(1, 3, 5, 5, 7, 5, 5, 3, 1), start: 17, end: 17 },
    snowflake: { name: 'Snowflake', slant: true, start: 18, end: 18, rows: [
      '    o       o', '     o o o o', '    o o   o o', '   o   o o   o', 'o o o o o o o o o', '   o   o o   o', '    o o   o o', '     o o o o', '    o       o'] },
    hexagon: { name: 'Hexagonal', slant: true, rows: slants(6, 7, 8, 9, 8, 7, 6), start: 25, end: 25 },
  };
  for (const b of Object.values(BOARDS)) {
    const at = [], id = new Map(), ways = b.slant ? [[2, 0], [1, 1], [-1, 1]] : [[1, 0], [0, 1]];
    b.rows.forEach((row, r) => [...row].forEach((c, x) => { if (c === 'o') { id.set(`${x},${r}`, at.length); at.push([x, r]); } }));
    const flat = at.map(([x, r]) => b.slant ? [x / 2, r * Math.sqrt(0.75)] : [x, r]), mid = k => (Math.min(...flat.map(p => p[k])) + Math.max(...flat.map(p => p[k]))) / 2, mx = mid(0), mz = mid(1);
    b.holes = flat.map(([x, z]) => [x - mx, z - mz]); // how many holes across and down from the middle of the board
    b.beside = []; b.jumps = [];                      // pairs of holes next to each other; and every [from, over, to]
    at.forEach(([x, r], i) => { for (const [a, d] of ways) for (const s of [1, -1]) {
      const over = id.get(`${x + a * s},${r + d * s}`), to = id.get(`${x + 2 * a * s},${r + 2 * d * s}`);
      if (over > i) b.beside.push([i, over]); if (to !== undefined && over !== undefined) b.jumps.push([i, over, to]);
    } });
    b.count = at.length;
  }
  // A position is a list with true for each hole that has a peg in it.
  const start = name => BOARDS[name].holes.map((_, i) => i !== BOARDS[name].start);
  const moves = (name, pegs) => BOARDS[name].jumps.filter(([f, o, t]) => pegs[f] && pegs[o] && !pegs[t]);
  const play = (pegs, [f, o, t]) => { const b = [...pegs]; b[f] = b[o] = false; b[t] = true; return b; };
  const left = pegs => pegs.filter(Boolean).length;
  // Looks for a way to finish from here, for a hint. It gives { move: the next jump }, { lost: true } if it's been through everything and there's no way, or null if it ran out of time.
  // The pegs are kept as the bits of two numbers, as the biggest board has 51 holes. This has to look after itself, because thinking.js also runs it in a worker.
  const solver = Thinking(function engine() {
    function think(jumps, pegs, end, ms) { // end: the hole the last peg has to be in, or -1
      const stop = performance.now() + ms, bit = i => i < 26 ? [1 << i, 0] : [0, 1 << i - 26], J = jumps.map(([f, o, t]) => { const [a, b] = bit(f), [c, d] = bit(o), [e, g] = bit(t); return [a | c, b | d, e, g]; }), N = J.length, key = (a, b) => b * 67108864 + a;
      const count = pegs.filter(Boolean).length, goal = end < 0 ? null : bit(end), done = (a, b) => !goal || a === goal[0] && b === goal[1]; let A = 0, B = 0; pegs.forEach((p, i) => { if (p) { const [a, b] = bit(i); A |= a; B |= b; } });
      const can = (j, a, b) => { const m = J[j]; return (a & m[0]) === m[0] && (b & m[1]) === m[1] && !(a & m[2]) && !(b & m[3]); };
      // Everything in turn, going back whenever it's stuck, and never looking at the same position twice.
      function all(until, most) {
        const seen = new Set(), dead = {}; let first = -1, n = 0;
        const go = (a, b, k) => { if (k === 1) return done(a, b); const id = key(a, b); if (seen.has(id)) return false; if (!(++n & 1023) && (performance.now() > until || seen.size > most)) throw dead; seen.add(id); for (let j = 0; j < N; j++) if (can(j, a, b)) { const m = J[j]; if (go(a & ~m[0] | m[2], b & ~m[1] | m[3], k - 1)) { if (k === count) first = j; return true; } } return false; };
        try { return go(A, B, count) ? { move: jumps[first] } : { lost: true }; } catch (e) { if (e !== dead) throw e; return null; }
      }
      // Or the likeliest positions after one jump, then after two, and so on. The likeliest have their pegs close together, with plenty of jumps to choose from.
      const near = pegs.map(() => new Set()); for (const [f, o, t] of jumps) { near[f].add(o); near[o].add(f); near[o].add(t); near[t].add(o); } const nearBits = near.map(s => [...s].reduce(([a, b], i) => { const [c, d] = bit(i); return [a | c, b | d]; }, [0, 0])), bits = pegs.map((_, i) => bit(i));
      const worth = (a, b, loose) => { let v = 0; for (let i = 0; i < bits.length; i++) if (a & bits[i][0] || b & bits[i][1]) { if (!(a & nearBits[i][0] || b & nearBits[i][1])) v -= 3; v -= (near[i].size < 3) * 0.8; } let n = 0; for (let j = 0; j < N; j++) if (can(j, a, b)) n++; return n ? v + Math.min(n, 12) * 0.25 + Math.random() * loose : -1e9; };
      function likely(width, loose) {
        let row = [{ a: A, b: B, first: -1 }]; for (let k = count; k > 1; k--) { const next = new Map(); for (const s of row) for (let j = 0; j < N; j++) if (can(j, s.a, s.b)) { const m = J[j], a = s.a & ~m[0] | m[2], b = s.b & ~m[1] | m[3], id = key(a, b); if (k === 2) { if (done(a, b)) return { move: jumps[s.first < 0 ? j : s.first] }; continue; } if (!next.has(id)) next.set(id, { a, b, first: s.first < 0 ? j : s.first, v: worth(a, b, loose) }); }
          if (performance.now() > stop) return null; row = [...next.values()].filter(s => s.v > -1e8 || k === 3).sort((p, q) => q.v - p.v).slice(0, width); if (!row.length) return null; } return null;
      }
      if (count < 2) return null; let got = all(performance.now() + ms * 0.25, 1.5e6); for (let w = 300; !got && performance.now() < stop; w = Math.min(w * 2, 20000)) got = likely(w, 1.5); return got;
    }
    return { think };
  }), solve = (name, pegs, middle, ms = 6000) => solver.ponder(BOARDS[name].jumps, pegs, middle ? BOARDS[name].end : -1, ms);
  return { BOARDS, start, moves, play, left, solve };
})();
