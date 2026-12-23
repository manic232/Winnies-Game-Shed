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
  return { BOARDS, start, moves, play, left };
})();
