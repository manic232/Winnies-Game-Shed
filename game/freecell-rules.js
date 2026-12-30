// The rules of FreeCell, and a way of finding out how a game can be won. It's played by klondike.js, with the same cards, so everything here is called what it is in klondike-rules.js.
// A game is { piles: the eight columns, cells: the four free cells and homes: the four home piles, each a list with the last on top }. The rest of what a game of Klondike has is there too, but there's nothing in it.
// Everything down to the end of engine() has to look after itself, because thinking.js also runs it in a worker.
const FreecellRules = (() => {
  function engine() {
    const rank = k => k % 13 + 1, suit = k => Math.floor(k / 13), red = k => suit(k) === 1 || suit(k) === 2, goes = (k, on) => red(k) !== red(on) && rank(on) === rank(k) + 1;
    // Looks for a way to win from here, trying whatever looks nearest to it first. The answer is { is: 'won', 'lost' or 'unsure', moves: how, as { from, to } }. 'lost' is only said when it's certain. If it's 'unsure', the moves get as far as it could.
    // A position is { piles, cells: a card or -1 in each, homes: how high each suit has got }.
    function think(game, ms = 2500) {
      const end = performance.now() + ms, homes = [0, 0, 0, 0], places = [0, 1, 2, 3]; game.homes.forEach((l, i) => { if (l.length) { homes[suit(l[0])] = l.length; places[i] = -1 - suit(l[0]); } });
      const pileOf = q => { const i = places.indexOf(-1 - q); if (i >= 0) return i; const free = places.findIndex(v => v >= 0); places[free] = -1 - q; return free; }; // which of the home piles a suit's on, or would go on
      const name = s => String.fromCharCode(...s.homes, ...[...s.cells].sort((a, b) => a - b).map(k => k + 1), 99) + s.piles.map(l => String.fromCharCode(100, ...l)).sort().join('');
      const far = s => { let n = 0; for (const l of s.piles) { let low = 99; for (const k of l) { const r = rank(k); if (r > low) n += 3; else low = r; } } for (const k of s.cells) if (k >= 0) n += 2; for (const h of s.homes) n += (13 - h) * 2; return n; }; // roughly how much there is still to do: a card that's on a lower one has to move out of its way
      const heap = [], push = (s, before, how) => { const f = far(s), at = { s, before, how, far: f, deep: before ? before.deep + 1 : 0 }, row = f * 4 + at.deep; (heap[row] ??= []).push(at); if (row < low_) low_ = row; if (!best || f < best.far) best = at; }; let low_ = 0, best = null;
      const pop = () => { while (low_ < heap.length) { const l = heap[low_]; if (l?.length) return l.pop(); low_++; } return null; }, seen = new Set(), all = n => { const out = []; for (; n.before; n = n.before) out.push(...[...n.how].reverse()); return out.reverse(); };
      push({ piles: game.piles.map(l => [...l]), cells: game.cells.map(l => l.length ? l[0] : -1), homes }, null, null); let tried = 0;
      for (let n; (n = pop());) {
        const s = n.s, id = name(s); if (seen.has(id)) continue; seen.add(id); if (s.homes.every(h => h === 13)) return { is: 'won', moves: settle(all(n)) }; if (!(++tried & 127) && (performance.now() > end || seen.size > 400000)) return { is: 'unsure', moves: settle(all(best)) };
        const copy = () => ({ piles: s.piles.slice(), cells: s.cells.slice(), homes: s.homes.slice() }), up = k => s.homes[suit(k)] === rank(k) - 1, least = k => Math.min(...(red(k) ? [s.homes[0], s.homes[3]] : [s.homes[1], s.homes[2]]));
        const ends = []; s.piles.forEach((l, i) => { if (l.length) ends.push([l.at(-1), { pile: i, n: l.length - 1 }]); }); s.cells.forEach((k, i) => { if (k >= 0) ends.push([k, { cell: i }]); });
        const take = (to, from) => { if (from.cell !== undefined) to.cells[from.cell] = -1; else to.piles[from.pile] = to.piles[from.pile].slice(0, from.n); }, home = (k, from) => { const to = copy(); take(to, from); to.homes[suit(k)]++; push(to, n, [{ from, suit: suit(k) }]); };
        const safe = ends.find(([k]) => up(k) && (rank(k) <= 2 || least(k) >= rank(k) - 1)); if (safe) { home(...safe); continue; } // nothing could ever need to go on it, so there's no point in trying anything else
        const cell = s.cells.indexOf(-1), free = s.cells.filter(k => k < 0).length, bare = s.piles.findIndex(l => !l.length), empty = s.piles.filter(l => !l.length).length;
        for (const [k, from] of ends) {
          if (up(k)) home(k, from); for (let j = 0; j < 8; j++) { const l = s.piles[j]; if (j === from.pile || !(l.length ? goes(k, l.at(-1)) : j === bare && from.n !== 0)) continue; const to = copy(); take(to, from); to.piles[j] = [...l, k]; push(to, n, [{ from, to: { pile: j } }]); }
          if (cell >= 0 && from.cell === undefined) { const to = copy(); take(to, from); to.cells[cell] = k; push(to, n, [{ from, to: { cell } }]); }
        }
        s.piles.forEach((l, i) => { for (let a = l.length - 2; a >= 0 && goes(l[a + 1], l[a]); a--) for (let j = 0; j < 8; j++) { // several at once
          const on = s.piles[j]; if (j === i || !(on.length ? goes(l[a], on.at(-1)) : j === bare && a) || l.length - a > (free + 1) * 2 ** (empty - (on.length ? 0 : 1))) continue; const to = copy(), from = { pile: i, n: a }; take(to, from); to.piles[j] = [...on, ...l.slice(a)]; push(to, n, [{ from, to: { pile: j } }]);
        } });
        for (let q = 0; q < 4; q++) if (s.homes[q] > 1) { const k = q * 13 + s.homes[q] - 1; for (let j = 0; j < 8; j++) if (s.piles[j].length && goes(k, s.piles[j].at(-1))) { const to = copy(); to.homes[q]--; to.piles[j] = [...s.piles[j], k]; push(to, n, [{ back: q, to: { pile: j } }]); } } // back from a home pile
      }
      return { is: 'lost', moves: [] };
      function settle(list) { return list.map(({ from, to, suit: q, back }) => ({ from: back !== undefined ? { home: pileOf(back) } : from, to: q !== undefined ? { home: pileOf(q) } : to })); } // and which home pile each goes to
    }
    return { rank, suit, red, goes, think };
  }
  const E = Thinking(engine), { rank, suit, red, goes } = E;

  function deal() { const pack = Cards.shuffled(), piles = [0, 1, 2, 3, 4, 5, 6, 7].map(i => pack.filter((_, k) => k % 8 === i)); return { piles, down: piles.map(() => 0), cells: [[], [], [], []], homes: [[], [], [], []], waste: [], stock: [], three: false }; }
  // A place to take from is { home: i }, { cell: i } or { pile: i, n } for that card and everything on it, and a place to put them is { home: i }, { cell: i } or { pile: i }.
  const listAt = (g, t) => t.home !== undefined ? g.homes[t.home] : t.cell !== undefined ? g.cells[t.cell] : g.piles[t.pile], cards = (g, from) => from.pile === undefined ? from.waste || from.stock ? [] : listAt(g, from).slice(-1) : g.piles[from.pile].slice(from.n);
  const mixed = (g, from) => from.pile !== undefined && cards(g, from).some((k, i, l) => i && !goes(k, l[i - 1])); // what's on it isn't in order, so they can't go together
  const room = (g, to) => (g.cells.filter(l => !l.length).length + 1) * 2 ** g.piles.filter((l, i) => !l.length && i !== to).length; // how many can go to that column at once. It's really one at a time, by way of the free cells and the empty columns
  function bar(g, from, to) { // why they can't go there, or '' if they can
    const l = cards(g, from), k = l[0]; if (k === undefined) return 'nothing'; if (mixed(g, from)) return 'mixed';
    if (to.cell !== undefined) return from.cell !== undefined ? 'same' : g.cells[to.cell].length ? 'full' : l.length > 1 ? 'each' : '';
    if (to.home !== undefined) { if (from.home !== undefined) return 'same'; const h = g.homes[to.home]; return l.length > 1 ? 'one' : !h.length ? rank(k) === 1 ? '' : 'ace' : suit(h[0]) !== suit(k) ? 'suit' : rank(k) === h.length + 1 ? '' : 'next'; }
    if (from.pile === to.pile) return 'same'; const p = g.piles[to.pile]; return p.length && !goes(k, p.at(-1)) ? 'order' : l.length > room(g, to.pile) ? 'room' : '';
  }
  function move(g, from, to) { const l = cards(g, from); listAt(g, from).splice(-l.length); listAt(g, to).push(...l); return { from, to, n: l.length }; }
  function undo(g, { from, to, n }) { listAt(g, from).push(...listAt(g, to).splice(-n)); }
  // The next thing to do, for a hint: { from, to }, or null if there's nothing. Once a way to win has been found it's kept to, or the next hint might be to take the last one back.
  let plan = new Map(); const table = g => JSON.stringify([g.piles, g.cells, g.homes]), known = g => ({ piles: g.piles, cells: g.cells, homes: g.homes });
  async function suggest(g) {
    const was = table(g); if (!plan.has(was)) { const { moves } = await E.ponder(known(g), 3000), G = structuredClone(known(g)); if (table(g) !== was) return null; plan = new Map(); for (const m of moves) { plan.set(table(G), m); move(G, m.from, m.to); } } return plan.get(was) || null;
  }
  const home = g => g.homes.reduce((a, l) => a + l.length, 0), covered = () => false;
  return { ALL: 52, rank, suit, red, goes, deal, cards, mixed, room, bar, move, covered, undo, home, suggest, think: E.think, ponder: async (g, ms) => (await E.ponder(known(g), ms)).is };
})();
