// The rules of Snakes and Ladders, and how a new board is laid out. It's different every game.
// Squares are numbered from 1, bottom left, to 100, top left, going back and forth. Places on the board are in squares, from its bottom left corner.
const SnakesRules = (() => {
  const LAST = 100, rand = (a, b) => a + Math.random() * (b - a), pick = (a, b) => Math.floor(rand(a, b + 1));
  const at = n => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return [(r % 2 ? 9 - c : c) + 0.5, r + 0.5]; }; // the middle of a square
  const numberAt = (c, r) => r * 10 + (r % 2 ? 9 - c : c) + 1;

  // How wide each is, from its middle, and how many rows they climb or drop. A couple are long, and most are short. The first snake can be any length, because it's the one that waits just before the end.
  const WIDE = { snake: 0.15, ladder: 0.24 }, DROPS = [[1, 8], [5, 7], [3, 5], [3, 4], [2, 3], [2, 3], [1, 2], [1, 2]], CLIMBS = [[6, 7], [4, 5], [3, 4], [2, 4], [2, 3], [1, 2], [1, 2], [1, 1]];

  // The line down the middle of a snake, from its head to its tail, or of a ladder, from its foot to its top.
  function spine({ from, to, bend, start }) {
    const a = at(from), b = at(to), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (!bend) return [a, b];
    const n = Math.max(12, Math.round(l * 12)), turns = Math.max(1, Math.round(l / 1.9)), out = [];
    for (let i = 0; i <= n; i++) { const t = i / n, side = Math.sin(t * turns * Math.PI * 2 * 0.5 + start) * bend * Math.sin(Math.PI * Math.min(1, Math.min(t, 1 - t) * l / 0.9 * 0.5)); out.push([a[0] + dx * t - dy / l * side, a[1] + dy * t + dx / l * side]); }
    return out;
  }
  function toLine(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
  const toSpine = (p, s) => { let d = 99; for (let i = 1; i < s.length; i++) d = Math.min(d, toLine(p, s[i - 1], s[i])); return d; };
  const dense = s => s.length > 2 ? s : Array.from({ length: 2 + Math.ceil(Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) * 4) }, (_, i, a) => { const t = i / (Math.ceil(Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) * 4) + 1); return [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t]; });

  // None of them cross, so that they can all lie flat, and no square has two ends in it.
  function make() {
    for (;;) {
      const all = [], used = new Set([1, LAST]), order = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => [['snake', DROPS[i], i], ['ladder', CLIMBS[i], i]]); let stuck = false;
      for (const [kind, [lo, hi], i] of order) {
        let done = false;
        for (let n = 0; n < 260 && !done; n++) {
          const rows = pick(lo, hi), low = pick(kind === 'ladder' && i > 4 ? 0 : 0, 9 - rows), top = low + rows, c = pick(0, 9), near = kind === 'snake' && i === 0, d = near ? pick(1, 3) : Math.max(0, Math.min(9, c + pick(-Math.min(4, rows + 1), Math.min(4, rows + 1))));
          if (near && (top !== 9 || Math.abs(c - d) > Math.min(4, rows + 1))) continue; // there's always one on 97, 98 or 99
          const foot = numberAt(c, low), head = numberAt(d, top); if (used.has(foot) || used.has(head)) continue;
          const x = kind === 'snake' ? { kind, from: head, to: foot, bend: Math.round(rand(0.20, 0.34) * 100) / 100 * (Math.random() < 0.5 ? -1 : 1), start: Math.round(rand(-0.5, 0.5) * 100) / 100 } : { kind, from: foot, to: head }, s = spine(x), pts = dense(s);
          if (pts.some(p => p[0] < 0.22 || p[1] < 0.22 || p[0] > 9.78 || p[1] > 9.78)) continue;
          if (all.some(o => { const room = WIDE[kind] + WIDE[o.x.kind] + 0.10; return pts.some(p => toSpine(p, o.s) < room); })) continue;
          all.push({ x, s }); used.add(foot).add(head); done = true;
        }
        if (!done && i < 6) { stuck = true; break; } // the last few short ones don't matter
      }
      if (!stuck) return all.map(o => o.x);
    }
  }

  // Where a throw takes you. `finish`: 'exact' means you wait for the right number, 'bounce' that you go back by what's left over, and 'any' that more will do.
  function land(from, n, finish) { const to = from + n; return to <= LAST ? to : finish === 'bounce' ? LAST * 2 - to : finish === 'any' ? LAST : from; }
  function path(from, n, finish) { const out = [], to = from + n; for (let k = from + 1; k <= to; k++) { if (k > LAST && finish !== 'bounce') break; out.push(k > LAST ? LAST * 2 - k : k); } return land(from, n, finish) === from && finish !== 'bounce' ? [] : out; }
  return { LAST, WIDE, at, numberAt, spine, toSpine, make, land, path };
})();
