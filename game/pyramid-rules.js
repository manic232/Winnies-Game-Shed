// The rules of Pyramid, and a way of finding out whether a game can still be won. It's played by klondike.js, with the same cards, so everything here is called what it is in klondike-rules.js.
// A game is { game: 'pyramid', piles: the 28 places in the pyramid, from the top down and left to right, each a list of one card or none, homes: a list of one, for the cards that have gone, waste, stock, left: how many more times the pack can be gone through, once: whether that was only ever once }.
// Everything down to the end of engine() has to look after itself, because thinking.js also runs it in a worker.
const PyramidRules = (() => {
  function engine() {
    const rank = k => k % 13 + 1, PLACES = 28, row = i => Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), under = i => i > 20 ? [] : [i + row(i) + 1, i + row(i) + 2]; // under: the two cards that lie on top of that one
    // Tries everything there is to do from here, with every card known. 'lost' is only said when it's certain, and 'unsure' if there's too much to look through.
    // A position is { here: which places still have a card and gone: which of the pack have been used, both as bits, at: how much of the pack has been turned over, left }.
    function think(game, ms = 2500) {
      const end = performance.now() + ms, P = game.piles.map(l => l.length ? rank(l[0]) : 0), pack = [...game.waste, ...[...game.stock].reverse()].map(rank), N = pack.length, seen = new Set(), stack = [{ here: P.reduce((a, r, i) => r ? a | 1 << i : a, 0), gone: 0, at: game.waste.length, left: game.left }];
      const hides = P.map((_, i) => { let all = 0; const down = j => { for (const k of under(j)) { all |= 1 << k; down(k); } }; down(i); return all; }); let tried = 0; // hides: every place that has to be empty before that one's free
      while (stack.length) {
        const s = stack.pop(); if (!s.here) return 'won'; const id = ((s.left * 32 + s.at) * 2 ** 28 + s.here) + ':' + s.gone; if (seen.has(id)) continue; seen.add(id); if (!(++tried & 255) && (performance.now() > end || seen.size > 900000)) return 'unsure';
        const has = i => s.here >> i & 1, open = [], packs = Array(14).fill(0); for (let j = 0; j < N; j++) if (!(s.gone >> j & 1)) packs[pack[j]]++;
        let no = false; for (let i = 0; i < PLACES && !no; i++) if (has(i)) { if (!(s.here & hides[i])) open.push(i); if (P[i] === 13 || packs[13 - P[i]]) continue; no = true; for (let j = 0; j < PLACES; j++) if (has(j) && P[j] === 13 - P[i] && !(hides[j] >> i & 1) && !(hides[i] >> j & 1)) { no = false; break; } } if (no) continue; // there's nothing left that one could ever go with
        const king = open.find(i => P[i] === 13); if (king !== undefined) { stack.push({ ...s, here: s.here & ~(1 << king) }); continue; } let top = s.at - 1; while (top >= 0 && s.gone >> top & 1) top--; if (top >= 0 && pack[top] === 13) { stack.push({ ...s, gone: s.gone | 1 << top }); continue; } // it's never wrong to take a king
        let next = s.at; while (next < N && s.gone >> next & 1) next++; if (next < N) stack.push({ ...s, at: next + 1 }); else if (s.left && top >= 0) stack.push({ ...s, at: 0, left: s.left - 1 });
        if (top >= 0) for (const i of open) if (P[i] + pack[top] === 13) stack.push({ ...s, here: s.here & ~(1 << i), gone: s.gone | 1 << top }); for (const [a, i] of open.entries()) for (const j of open.slice(a + 1)) if (P[i] + P[j] === 13) stack.push({ ...s, here: s.here & ~(1 << i | 1 << j) });
      }
      return 'lost';
    }
    return { PLACES, rank, row, under, think };
  }
  const E = Thinking(engine), { PLACES, rank, row, under } = E, all = Array.from({ length: PLACES }, (_, i) => i);

  function deal(once) { const stock = Cards.shuffled(), piles = all.map(() => stock.splice(0, 1)); return { game: 'pyramid', piles, down: piles.map(() => 0), homes: [[]], waste: [], stock, left: once ? 0 : 2, once: !!once }; }
  // A place to take from is { waste: true } or { pile: i }. A place to put it is either of those, for a card that makes 13 with it, or { home: 0 } for a king.
  const listAt = (g, t) => t.home !== undefined ? g.homes[t.home] : t.waste ? g.waste : t.pile !== undefined ? g.piles[t.pile] : [], cards = (g, from) => from.home !== undefined ? [] : listAt(g, from).slice(-1);
  const buried = (g, i) => under(i).some(j => g.piles[j].length), mixed = (g, from) => from.pile !== undefined && buried(g, from.pile), alone = (g, from) => cards(g, from).some(k => rank(k) === 13) && !mixed(g, from);
  function bar(g, from, to) { // why they can't go together, or '' if they can
    const [k] = cards(g, from); if (k === undefined) return 'nothing'; if (mixed(g, from)) return 'mixed'; if (to.home !== undefined) return rank(k) === 13 ? '' : 'alone'; const [on] = cards(g, to); if (on === undefined) return 'nothing'; if (on === k) return 'same';
    return mixed(g, to) ? 'mixed' : rank(k) === 13 ? 'itself' : rank(k) + rank(on) === 13 ? '' : 'sum';
  }
  function move(g, from, to) { const l = [from, ...(to.home === undefined ? [to] : [])]; for (const t of l) g.homes[0].push(listAt(g, t).pop()); return { from, to, n: l.length }; }
  function turn(g) { if (g.stock.length) { g.waste.push(g.stock.pop()); return { turn: 1 }; } if (!g.waste.length || !g.left) return null; g.left--; g.stock = g.waste.reverse(); g.waste = []; return { again: true }; }
  const wait = g => g.stock.length || g.waste.length && g.left ? '' : g.waste.length ? `You’ve been through the pack ${g.once ? 'once, and that’s all you get' : 'three times, and that’s all you get'}.` : 'There are no cards left in the pack.';
  function undo(g, m) { if (m.again) { g.left++; g.waste = g.stock.reverse(); g.stock = []; return; } if (m.turn) { g.stock.push(g.waste.pop()); return; } for (const t of m.to.home === undefined ? [m.to, m.from] : [m.from]) listAt(g, t).push(g.homes[0].pop()); }
  // A sensible next thing to do, for a hint, going only by what the player can see: { from, to }, { turn: true } for the pack, or null.
  function hint(g) {
    const open = all.filter(i => g.piles[i].length && !buried(g, i)).map(i => ({ pile: i })), waste = g.waste.length ? [{ waste: true }] : [], king = [...open, ...waste].find(f => alone(g, f)); if (king) return { from: king, to: { home: 0 } };
    const frees = t => t.pile === undefined ? 0 : all.filter(i => g.piles[i].length && under(i).includes(t.pile) && under(i).every(j => j === t.pile || !g.piles[j].length)).length; let best = null, most = -1; // frees: how many that would uncover by itself
    for (const [a, from] of open.entries()) for (const to of [...open.slice(a + 1), ...waste]) if (!bar(g, from, to)) { const good = frees(from) + frees(to) + (to.waste ? 0 : 1.5) + (from.pile === to.pile + 1 || to.pile === from.pile + 1 ? 1 : 0); if (good > most) { most = good; best = { from, to }; } }
    if (best) return best; if (wait(g)) return null; if (g.stock.length && !g.moves?.some(m => m.again)) return { turn: true }; const left = [...g.stock, ...g.waste.slice(0, -1)]; return left.some(k => rank(k) === 13 || open.some(t => rank(g.piles[t.pile][0]) + rank(k) === 13)) ? { turn: true } : null; // once you've been through the pack, you know what's in it
  }
  const home = g => PLACES - g.piles.filter(l => l.length).length, covered = () => false; // how much of the pyramid has gone
  return { ALL: PLACES, pairs: true, rank, row, deal, cards, mixed, alone, bar, move, covered, wait, turn, undo, home, hint, think: E.think, ponder: E.ponder };
})();
