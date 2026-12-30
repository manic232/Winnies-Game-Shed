// The rules of Klondike, and a way of finding out whether a game can still be won.
// Cards are numbered as in cards.js. A game is { piles: the seven columns, down: how many in each are face down, homes: the four home piles, waste, stock, three },
// with the last in every list on top. Everything down to the end of engine() has to look after itself, because thinking.js also runs it in a worker.
const KlondikeRules = (() => {
  function engine() {
    const rank = k => k % 13 + 1, suit = k => Math.floor(k / 13), red = k => suit(k) === 1 || suit(k) === 2, goes = (k, on) => red(k) !== red(on) && rank(on) === rank(k) + 1;
    // Tries everything there is to do from here, with every card known. 'lost' is only said when it's certain, and 'unsure' if there's too much to look through.
    // A position is { piles, down, homes: how high each suit has got, pack: the waste and then the stock, at: how many of those are in the waste }.
    function think(game, ms = 2500) {
      const end = performance.now() + ms, three = game.three, homes = [0, 0, 0, 0]; for (const l of game.homes) if (l.length) homes[suit(l[0])] = l.length;
      const first = { piles: game.piles.map(l => [...l]), down: [...game.down], homes, pack: [...game.waste, ...[...game.stock].reverse()], at: game.waste.length }, seen = new Set(), stack = [first];
      const name = s => String.fromCharCode(...s.homes, 99, ...s.pack, 99, three ? s.at : 0) + s.piles.map((l, i) => String.fromCharCode(100 + s.down[i], ...l)).sort().join('|');
      const copy = s => ({ piles: s.piles.slice(), down: s.down.slice(), homes: s.homes.slice(), pack: s.pack, at: s.at }), lose = (s, i, n) => { s.piles[i] = s.piles[i].slice(0, n); if (n && s.down[i] >= n) s.down[i] = n - 1; }; // and the one underneath is turned over
      let tried = 0;
      while (stack.length) {
        const s = stack.pop(), id = name(s); if (seen.has(id)) continue; seen.add(id); if (!(++tried & 255) && (performance.now() > end || seen.size > 900000)) return 'unsure'; if (s.homes.every(n => n === 13) || s.down.every(n => !n) && !s.pack.length) return 'won';
        const next = [], up = k => s.homes[suit(k)] === rank(k) - 1, low = k => Math.min(...(red(k) ? [s.homes[0], s.homes[3]] : [s.homes[1], s.homes[2]])); let safe = false;
        for (let i = 0; i < 7 && !safe; i++) { const l = s.piles[i], k = l.at(-1); if (l.length && up(k)) { const to = copy(s); lose(to, i, l.length - 1); to.homes[suit(k)]++; if (rank(k) <= 2 || low(k) >= rank(k) - 1) { next.length = 0; safe = true; } next.push(to); } } if (safe) { stack.push(next.at(-1)); continue; } // nothing could ever need to go on it, so there's no point in trying anything else
        for (let i = 0; i < 7; i++) for (let n = s.down[i]; n < s.piles[i].length; n++) { const k = s.piles[i][n]; let bare = false; for (let j = 0; j < 7; j++) { const l = s.piles[j]; if (j === i || (l.length ? !goes(k, l.at(-1)) : rank(k) !== 13 || !n || bare)) continue; if (!l.length) bare = true; const to = copy(s); to.piles[j] = [...l, ...s.piles[i].slice(n)]; lose(to, i, n); next.push(to); } } // from one column to another
        for (let q = 0; q < 4; q++) if (s.homes[q] > 1) { const k = q * 13 + s.homes[q] - 1; for (let j = 0; j < 7; j++) if (s.piles[j].length && goes(k, s.piles[j].at(-1))) { const to = copy(s); to.homes[q]--; to.piles[j] = [...s.piles[j], k]; next.push(to); } } // back from a home pile
        const N = s.pack.length, can = new Set(); if (three) { for (let a = s.at; a < N; a = Math.min(N, a + 3)) if (a) can.add(a); for (let a = 3; a < N; a += 3) can.add(a); if (N) can.add(N); } else for (let a = 1; a <= N; a++) can.add(a); // how many can be in the waste, sooner or later
        for (const a of can) { const k = s.pack[a - 1], took = () => { const to = copy(s); to.pack = [...s.pack.slice(0, a - 1), ...s.pack.slice(a)]; to.at = a - 1; return to; }; if (up(k)) { const to = took(); to.homes[suit(k)]++; next.push(to); } let bare = false; for (let j = 0; j < 7; j++) { const l = s.piles[j]; if (l.length ? !goes(k, l.at(-1)) : rank(k) !== 13 || bare) continue; if (!l.length) bare = true; const to = took(); to.piles[j] = [...l, k]; next.push(to); } }
        const worth = p => p.homes.reduce((a, b) => a + b, 0) * 2 - p.down.reduce((a, b) => a + b, 0) * 5 - p.pack.length; next.sort((a, b) => worth(a) - worth(b)); for (const p of next) stack.push(p);
      }
      return 'lost';
    }
    return { rank, suit, red, goes, think };
  }
  const E = Thinking(engine), { rank, suit, red, goes } = E;

  function deal(three) { const stock = Cards.shuffled(), piles = [0, 1, 2, 3, 4, 5, 6].map(i => stock.splice(0, i + 1)); return { piles, down: piles.map((_, i) => i), homes: [[], [], [], []], waste: [], stock, three }; }
  // A place to take from is { waste: true }, { home: i } or { pile: i, n } for that card and everything on it, and a place to put them is { home: i } or { pile: i }.
  const cards = (g, from) => from.waste ? g.waste.slice(-1) : from.home !== undefined ? g.homes[from.home].slice(-1) : g.piles[from.pile].slice(from.n);
  function bar(g, from, to) { // why they can't go there, or '' if they can
    const l = cards(g, from), k = l[0]; if (k === undefined) return 'nothing'; if (from.pile !== undefined && from.n < g.down[from.pile]) return 'down';
    if (to.home !== undefined) { if (from.home !== undefined) return 'same'; const h = g.homes[to.home]; return l.length > 1 ? 'one' : !h.length ? rank(k) === 1 ? '' : 'ace' : suit(h[0]) !== suit(k) ? 'suit' : rank(k) === h.length + 1 ? '' : 'next'; }
    if (from.pile === to.pile) return 'same'; const p = g.piles[to.pile]; return !p.length ? rank(k) === 13 ? '' : 'king' : g.down[to.pile] === p.length ? 'under' : goes(k, p.at(-1)) ? '' : 'order';
  }
  function move(g, from, to, leave) { // what was done, so that it can be undone. `leave` is for not turning over the card that's uncovered
    const l = cards(g, from); if (from.waste) g.waste.pop(); else if (from.home !== undefined) g.homes[from.home].pop(); else g.piles[from.pile].splice(from.n); (to.home !== undefined ? g.homes[to.home] : g.piles[to.pile]).push(...l);
    const i = from.pile, flip = !leave && i !== undefined && g.piles[i].length > 0 && g.down[i] === g.piles[i].length; if (flip) g.down[i]--; return { from, to, n: l.length, flip };
  }
  // A sensible next thing to do, for a hint, going only by what the player can see: { from, to }, { over: a column whose last card wants turning over }, { turn: true } for the pack, or null.
  function hint(g) {
    const i7 = [0, 1, 2, 3, 4, 5, 6], homes = [0, 1, 2, 3].map(h => ({ home: h })), piles = i7.map(i => ({ pile: i })), high = q => g.homes.find(l => l.length && suit(l[0]) === q)?.length || 0, over = i7.find(i => covered(g, i)); if (over !== undefined) return { over };
    const home = from => { const to = homes.find(t => !bar(g, from, t)); return to && { from, to }; }, k_ = from => cards(g, from)[0], safe = k => rank(k) <= 2 || Math.min(...(red(k) ? [0, 3] : [1, 2]).map(high)) >= rank(k) - 1; // safe: nothing could need it any more
    const lasts = i7.filter(i => g.piles[i].length).map(i => ({ pile: i, n: g.piles[i].length - 1 })), waste = g.waste.length ? [{ waste: true }] : [], ends = [...lasts, ...waste]; for (const f of ends) if (safe(k_(f))) { const m = home(f); if (m) return m; }
    const king = [...waste, ...i7.filter(i => g.piles[i].length > g.down[i] && g.down[i]).map(i => ({ pile: i, n: g.down[i] }))].some(f => rank(k_(f)) === 13), runs = i7.filter(i => g.piles[i].length > g.down[i] && (g.down[i] || king && rank(g.piles[i][0]) !== 13)).sort((a, b) => g.down[b] - g.down[a]).map(i => ({ pile: i, n: g.down[i] })); // whole runs, where that uncovers something or makes room for a king
    for (const from of runs) { const to = piles.find(t => !bar(g, from, t)); if (to) return { from, to }; } for (const f of lasts) if (f.n === g.down[f.pile] && f.n) { const m = home(f); if (m) return m; }
    for (const f of waste) { const to = piles.find(t => !bar(g, f, t)); if (to) return { from: f, to }; } for (const f of ends) { const m = home(f); if (m) return m; }
    for (const i of i7) for (let n = g.down[i] + 1; n < g.piles[i].length; n++) { const up = g.piles[i][n - 1], from = { pile: i, n }; if (rank(up) === high(suit(up)) + 1) { const to = piles.find(t => !bar(g, from, t)); if (to) return { from, to }; } } // part of a run, if that lets the card above it go home
    if (g.stock.length || g.waste.length) { // the pack's worth going through if there's anything in it to use. Until it's been through once, nobody knows
      if (g.stock.length && !g.moves?.some(m => m.again)) return { turn: true };
      const all = [...g.waste, ...[...g.stock].reverse()], N = all.length, at = new Set(); if (g.three) { for (let a = g.waste.length; a < N; a = Math.min(N, a + 3)) if (a) at.add(a); for (let a = 3; a < N; a += 3) at.add(a); at.add(N); } else for (let a = 1; a <= N; a++) at.add(a);
      for (const a of at) { const G = { ...g, waste: [all[a - 1]] }; if ([...homes, ...piles].some(t => !bar(G, { waste: true }, t))) return { turn: true }; }
    }
    return null;
  }
  const covered = (g, i) => g.piles[i].length > 0 && g.down[i] === g.piles[i].length, uncover = (g, i) => { g.down[i]--; return { up: i }; }; // a column with nothing face up, and turning its last card over
  function turn(g) { // the next card or three from the stock, or if there are none left, the whole of the waste goes back
    if (g.stock.length) { const n = Math.min(g.three ? 3 : 1, g.stock.length); for (let i = 0; i < n; i++) g.waste.push(g.stock.pop()); return { turn: n }; } if (!g.waste.length) return null; g.stock = g.waste.reverse(); g.waste = []; return { again: true };
  }
  function undo(g, m) {
    if (m.up !== undefined) { g.down[m.up]++; return; }
    if (m.again) { g.waste = g.stock.reverse(); g.stock = []; return; } if (m.turn) { for (let i = 0; i < m.turn; i++) g.stock.push(g.waste.pop()); return; }
    const { from, to } = m; if (m.flip) g.down[from.pile]++; const l = (to.home !== undefined ? g.homes[to.home] : g.piles[to.pile]).splice(-m.n); (from.waste ? g.waste : from.home !== undefined ? g.homes[from.home] : g.piles[from.pile]).push(...l);
  }
  const home = g => g.homes.reduce((a, l) => a + l.length, 0);
  return { ALL: 52, rank, suit, red, goes, deal, cards, bar, move, covered, uncover, turn, undo, home, hint, think: E.think, ponder: E.ponder };
})();
