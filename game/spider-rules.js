// The rules of Spider, and a way of finding out whether a game can still be won. It's played by klondike.js, with two packs of the same cards, so everything here is called what it is in klondike-rules.js.
// A game is { game: 'spider', suits: 1, 2 or 4, piles: the ten columns, down: how many in each are face down, homes: the eight places for finished runs, stock }, with the last in every list on top.
// The cards are numbered from 0 to 103, and which one each is depends on how many suits there are: see face() in cards.js. Everything down to the end of engine() has to look after itself, because thinking.js also runs it in a worker.
const SpiderRules = (() => {
  function engine() {
    const TEN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], face = (k, suits) => k % (13 * suits), rank = f => f % 13 + 1, suit = f => Math.floor(f / 13);
    const ended = l => { if (l.length < 13 || rank(l.at(-1)) !== 1) return false; for (let i = 1; i < 13; i++) if (l.at(-1 - i) !== l.at(-1) + i) return false; return true; }; // whether a column ends in a whole suit, from king to ace
    // Tries everything there is to do from here, with every card known. 'lost' is only said when it's certain, and 'unsure' if there's too much to look through. A position is { piles, down, left: how many are still in the stock, done: how many runs }.
    function think(game, ms = 2500) {
      const end = performance.now() + ms, F = k => face(k, game.suits), stock = game.stock.map(F), first = { piles: game.piles.map(l => l.map(F)), down: [...game.down], left: stock.length, done: game.homes.filter(l => l.length).length }, seen = new Set(), stack = [first]; let tried = 0;
      const name = s => String.fromCharCode(s.left) + s.piles.map((l, i) => String.fromCharCode(100 + s.down[i], ...l)).sort().join('|'), copy = s => ({ ...s, piles: s.piles.slice(), down: s.down.slice() });
      const tidy = (s, i) => { if (s.piles[i].length - s.down[i] >= 13 && ended(s.piles[i])) { s.piles[i] = s.piles[i].slice(0, -13); s.done++; } turn(s, i); }, turn = (s, i) => { const n = s.piles[i].length; if (n && s.down[i] >= n) s.down[i] = n - 1; };
      while (stack.length) {
        const s = stack.pop(), id = name(s); if (seen.has(id)) continue; seen.add(id); if (s.done === 8) return 'won'; if (!(++tried & 127) && (performance.now() > end || seen.size > 300000)) return 'unsure';
        const next = [], bare = s.piles.findIndex(l => !l.length); if (s.left && bare < 0) { const to = copy(s); for (const i of TEN) to.piles[i] = [...to.piles[i], stock[--to.left]]; for (const i of TEN) tidy(to, i); next.push([-50, to]); }
        for (const i of TEN) { const l = s.piles[i]; for (let n = l.length - 1; n >= s.down[i]; n--) { if (n < l.length - 1 && l[n + 1] !== l[n] - 1 || n < l.length - 1 && !rank(l[n + 1])) break; if (n < l.length - 1 && suit(l[n]) !== suit(l[n + 1])) break;
          for (const j of TEN) { const on = s.piles[j]; if (j === i || (on.length ? rank(on.at(-1)) !== rank(l[n]) + 1 : j !== bare || !n)) continue; const to = copy(s); to.piles[j] = [...on, ...l.slice(n)]; to.piles[i] = l.slice(0, n); const own = on.length && suit(on.at(-1)) === suit(l[n]), broke = n > s.down[i] && l[n - 1] === l[n] + 1 && suit(l[n - 1]) === suit(l[n]); turn(to, i); tidy(to, j); next.push([(own ? 10 : on.length ? 0 : -8) - (broke ? 10 : 0) + (n && n === s.down[i] ? 9 : 0) + (to.done - s.done) * 40, to]); } } }
        next.sort((a, b) => a[0] - b[0]); for (const [, to] of next) stack.push(to);
      }
      return 'lost';
    }
    return { TEN, face, rank, suit, ended, think };
  }
  const E = Thinking(engine), { TEN, rank, suit, ended } = E, ALL = 104, faces = (g, l) => l.map(k => E.face(k, g.suits));

  function deal(suits) { const stock = Cards.shuffled(ALL), piles = TEN.map(i => stock.splice(0, i < 4 ? 6 : 5)); return { game: 'spider', suits, piles, down: piles.map(l => l.length - 1), homes: TEN.slice(0, 8).map(() => []), waste: [], stock }; }
  // A place to take from is { pile: i, n } for that card and everything on it, and a place to put them is { pile: i }.
  const cards = (g, from) => from.pile === undefined ? [] : g.piles[from.pile].slice(from.n);
  const mixed = (g, from) => faces(g, cards(g, from)).some((f, i, l) => i && (f !== l[i - 1] - 1 || suit(f) !== suit(l[i - 1]))); // what's on it isn't the rest of a run in one suit, so they can't go together
  function bar(g, from, to) { // why they can't go there, or '' if they can
    const [k] = faces(g, cards(g, from)); if (k === undefined || to.pile === undefined) return 'nothing'; if (from.n < g.down[from.pile]) return 'down'; if (mixed(g, from)) return 'mixed'; if (from.pile === to.pile) return 'same';
    const on = faces(g, g.piles[to.pile]).at(-1); return on === undefined ? '' : covered(g, to.pile) ? 'under' : rank(on) === rank(k) + 1 ? '' : 'order';
  }
  const flipped = (g, i, leave) => { const flip = !leave && covered(g, i); if (flip) g.down[i]--; return flip; };
  function move(g, from, to, leave) { const l = cards(g, from); g.piles[from.pile].splice(from.n); g.piles[to.pile].push(...l); return { from, to, n: l.length, flip: flipped(g, from.pile, leave) }; } // `leave` is for not turning over the card that's uncovered
  const covered = (g, i) => g.piles[i].length > 0 && g.down[i] === g.piles[i].length, uncover = (g, i) => { g.down[i]--; return { up: i }; };
  function tidy(g, m, leave) { // any whole suit goes home, as part of the move that finished it. What comes back is the cards that went
    const went = []; for (const i of TEN) { const l = g.piles[i]; if (l.length - g.down[i] < 13 || !ended(faces(g, l))) continue; const home = g.homes.findIndex(h => !h.length), run = l.splice(-13); g.homes[home].push(...run); (m.runs ??= []).push({ pile: i, home, flip: flipped(g, i, leave) }); went.push(...run); } return went;
  }
  const wait = g => { if (!g.stock.length) return 'There are no more cards to deal.'; if (g.piles.some(l => !l.length)) return 'Every column needs a card in it before you can deal.'; const i = TEN.find(i => covered(g, i)); return i === undefined ? '' : `Turn over the last card in column ${i + 1} first.`; }; // why there can't be another row just now
  function turn(g) { if (wait(g)) return null; for (const i of TEN) g.piles[i].push(g.stock.pop()); return { deal: 10 }; }
  function undo(g, m) {
    if (m.up !== undefined) { g.down[m.up]++; return; } for (const r of [...(m.runs || [])].reverse()) { if (r.flip) g.down[r.pile]++; g.piles[r.pile].push(...g.homes[r.home].splice(-13)); }
    if (m.deal) { for (const i of [...TEN].reverse()) g.stock.push(g.piles[i].pop()); return; } if (m.flip) g.down[m.from.pile]++; g.piles[m.from.pile].push(...g.piles[m.to.pile].splice(-m.n));
  }
  // A sensible next thing to do, for a hint, going only by what the player can see, in the same form as Klondike's.
  function hint(g) {
    const over = TEN.find(i => covered(g, i)); if (over !== undefined) return { over }; const empty = TEN.find(i => !g.piles[i].length); let best = null, most = 0, spare = null;
    for (const i of TEN) for (let n = g.piles[i].length - 1; n >= g.down[i]; n--) {
      const from = { pile: i, n }; if (mixed(g, from)) break; const l = faces(g, g.piles[i]), broke = n > g.down[i] && l[n - 1] === l[n] + 1 && suit(l[n - 1]) === suit(l[n]), shows = n > 0 && n === g.down[i]; if (n && !broke && (!spare || rank(l[n]) > spare.rank)) spare = { from, rank: rank(l[n]) };
      for (const j of TEN) { const to = { pile: j }; if (bar(g, from, to)) continue; const on = faces(g, g.piles[j]).at(-1), own = on !== undefined && suit(on) === suit(l[n]), good = (own ? 10 : 0) - (broke ? 10 : 0) + (shows ? 6 : 0) + (!n && on !== undefined ? 8 : 0) - (on === undefined ? 5 : 0) + rank(l[n]) / 100; if (good >= 1 && good > most) { most = good; best = { from, to }; } }
    }
    return best || (!g.stock.length ? null : empty === undefined ? { turn: true } : spare && { from: spare.from, to: { pile: empty } });
  }
  const home = g => g.homes.reduce((a, l) => a + l.length, 0);
  return { ALL, rank, suit, deal, cards, mixed, bar, move, covered, uncover, tidy, wait, turn, undo, home, hint, think: E.think, ponder: E.ponder };
})();
