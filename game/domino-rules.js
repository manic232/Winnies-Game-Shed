// The rules of Dominoes, in six versions, and the computer players. `engine` is self-contained, like the one in draughts-rules.js.
//
// A domino is a number from 0 to 27, for its place in TILES. The line of dominoes on the table has up to four arms: 0 goes right,
// 1 left, 2 towards us and 3 away. A move is { t: which domino, arm: where it goes (-1 for the first one), f: true if it's its
// second number that touches }. Everything about a round and the score is in one plain object, made by fresh() and deal().
const DominoRules = (() => {
  const engine = function () {
    const TILES = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) TILES.push([a, b]);
    const PIPS = TILES.map(([a, b]) => a + b), DOUBLE = TILES.map(([a, b]) => a === b), KILLS = TILES.map(([a, b]) => a + b === 7 || a + b === 0); // the last are the matadors
    // hand: how many each, for 2, 3 and 4 players and for pairs; draw: whether you pick up when you can't go, and how many are left behind;
    // lead: who starts; spin: the first double can be played on from all four sides; count: the ends are added up for points;
    // to: what a game's played to, for two players or pairs, and for more.
    const GAMES = {
      draw: { name: 'Draw', hand: [7, 7, 6, 6], draw: true, leave: 2, lead: 'double', to: [100, 61] },
      block: { name: 'Block', hand: [7, 5, 5, 7], lead: 'double', to: [100, 61] },
      threes: { name: 'Fives and Threes', hand: [7, 5, 5, 6], lead: 'lot', count: 'threes', to: [61, 61], exact: true, both: true },
      fives: { name: 'All Fives', hand: [7, 7, 5, 5], draw: true, leave: 0, lead: 'winner', count: 'fives', spin: true, to: [250, 200] },
      cross: { name: 'Cross', hand: [7, 5, 4, 5], draw: true, leave: 0, lead: 'always', spin: true, cross: true, to: [100, 61] },
      matador: { name: 'Matador', hand: [7, 7, 6, 6], draw: true, leave: 2, lead: 'lot', sevens: true, to: [100, 61] },
    };
    const teamOf = (s, p) => s.pairs ? p % 2 : p, targetOf = (game, n, pairs) => GAMES[game].to[n === 2 || pairs ? 0 : 1];
    const sum = (list) => { let n = 0; for (const t of list) n += PIPS[t]; return n; };

    // ---- a round ----
    // `one` is for playing a single round. scores: one for each player, or each pair; lacks: numbers each player is known not to have, as bits.
    function fresh(game, n, pairs, one) {
      return { game, n, pairs: !!pairs, one: !!one, to: targetOf(game, n, pairs), scores: new Array(pairs ? 2 : n).fill(0), round: 0, lead: -1, hands: [], yard: [], line: [], arms: null, spin: null, turn: 0, first: -1, passed: 0, lacks: new Array(n).fill(0) };
    }
    const shuffled = rnd => { const a = TILES.map((_, i) => i); for (let i = 27; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function deal(s, winner = -1, rnd = Math.random, chosen = -1) { // winner: who won the last round, or -1; chosen: who's to start the first round, if you've picked somebody
      const g = GAMES[s.game], each = g.hand[s.pairs ? 3 : s.n - 2], named = !s.round && chosen >= 0, doubled = g.lead === 'always' || g.lead === 'double' && !s.round && !named; let top = -1;
      do {
        const a = shuffled(rnd); s.hands = Array.from({ length: s.n }, (_, p) => a.slice(p * each, p * each + each)); s.yard = a.slice(s.n * each);
        top = -1; if (doubled) for (const t of named ? s.hands[chosen] : s.hands.flat()) if (DOUBLE[t] && (top < 0 || PIPS[t] > PIPS[top])) top = t;
      } while (doubled && top < 0); // nobody has a double, so they're mixed up again
      Object.assign(s, { line: [], arms: null, spin: null, passed: 0, first: top, lacks: new Array(s.n).fill(0) });
      s.lead = doubled ? s.hands.findIndex(h => h.includes(top)) : named ? chosen : s.round && g.lead === 'winner' && winner >= 0 ? winner : s.round && g.lead !== 'winner' ? (s.lead + 1) % s.n : Math.floor(rnd() * s.n);
      s.turn = s.lead; s.round++; return s;
    }
    const clone = s => ({ ...s, scores: [...s.scores], hands: s.hands.map(h => [...h]), yard: [...s.yard], line: [...s.line], arms: s.arms && s.arms.map(a => a && { ...a }), spin: s.spin && { ...s.spin }, lacks: [...s.lacks] });

    function open(s) { // the arms that can be played on
      const a = s.arms; if (!a) return [];
      if (GAMES[s.game].cross) { const bare = [0, 1, 2, 3].filter(k => !a[k].n); return bare.length ? bare : [0, 1, 2, 3]; } // all four sides of the double first
      return s.spin && (s.spin.arm < 0 ? a[0].n && a[1].n : a[s.spin.arm].n > s.spin.at) ? [0, 1, 2, 3] : [0, 1]; // the double's sides come before its ends
    }
    const worth = a => a.d ? 2 * a.v : a.v;
    function total(s) { // the ends added up, with both halves of a double that's across the end
      const a = s.arms; if (!a) return 0; if (s.line.length === 1) return PIPS[s.line[0].t];
      return worth(a[0]) + worth(a[1]) + (a[2] && a[2].n ? worth(a[2]) : 0) + (a[3] && a[3].n ? worth(a[3]) : 0);
    }
    function points(s, n) { const c = GAMES[s.game].count; return !c || !n ? 0 : c === 'fives' ? n % 5 ? 0 : n : (n % 5 ? 0 : n / 5) + (n % 3 ? 0 : n / 3); }
    function options(s, t, arms = open(s)) {
      if (!s.arms) return s.first < 0 || s.first === t ? [{ t, arm: -1, f: false }] : [];
      const [a, b] = TILES[t], out = [], sevens = GAMES[s.game].sevens;
      for (const arm of arms) { const v = s.arms[arm].v;
        if (sevens ? KILLS[t] || v && a + v === 7 : a === v) out.push({ t, arm, f: false });
        if (a !== b && (sevens ? KILLS[t] || v && b + v === 7 : b === v)) out.push({ t, arm, f: true });
      }
      return out;
    }
    const moves = (s, p = s.turn) => { const arms = open(s), out = []; for (const t of s.hands[p]) for (const m of options(s, t, arms)) out.push(m); return out; };
    // You pick one up when you can't go. Nobody has to play a matador, so if that's all you could play you can pick one up instead.
    const canDraw = (s, list = moves(s)) => !!GAMES[s.game].draw && !!s.arms && s.yard.length > GAMES[s.game].leave && list.every(m => GAMES[s.game].sevens && KILLS[m.t]);

    function totalAfter(s, m) { // the same as total(), if this were played
      if (!s.arms) return PIPS[m.t];
      const [a, b] = TILES[m.t], v = m.f ? a : b, x = s.arms; let n = DOUBLE[m.t] ? 2 * v : v;
      for (let k = 0; k < 4; k++) if (k !== m.arm && x[k] && (k < 2 || x[k].n)) n += worth(x[k]);
      return n;
    }
    function onwards(s) { do s.turn = (s.turn + 1) % s.n; while (!s.hands[s.turn].length); } // in pairs, one of you can be out while the other carries on
    // These change `s`. Each says what happened: points for the ends, whether that's the end of the round, and which side has won the game, if one has.
    function play(s, m) {
      const g = GAMES[s.game], p = s.turn, hand = s.hands[p], [a, b] = TILES[m.t], d = DOUBLE[m.t], side = teamOf(s, p);
      hand.splice(hand.indexOf(m.t), 1); s.passed = 0; s.line.push({ t: m.t, arm: m.arm, f: !!m.f });
      if (m.arm < 0) s.arms = [{ v: b, d, n: 0 }, { v: a, d, n: 0 }, null, null]; else { const x = s.arms[m.arm]; x.v = m.f ? a : b; x.d = d; x.n++; }
      if (g.spin && d && !s.spin) { s.spin = { arm: m.arm, at: m.arm < 0 ? 0 : s.arms[m.arm].n }; s.arms[2] = { v: a, d: false, n: 0 }; s.arms[3] = { v: a, d: false, n: 0 }; }
      const out = !hand.length, done = out && (!g.both || !s.pairs || !s.hands[(p + 2) % 4].length), ends = total(s); let got = points(s, ends); const made = got;
      if (g.exact && done) got++; // a point for going out
      const over = g.exact && !s.one && s.scores[side] + got > s.to; if (over) got = 0;
      s.scores[side] += got; const won = !s.one && g.count && s.scores[side] >= s.to ? side : -1;
      if (done || won >= 0) return { p, ends, made, got, over, done: true, out: done, won: won >= 0 ? won : finish(s, p) };
      onwards(s); return { p, ends, made, got, over, done: false, out, won: -1 };
    }
    function draw(s, t) { // picks up this one, or whichever's last
      const p = s.turn, i = t === undefined ? s.yard.length - 1 : s.yard.indexOf(t), got = s.yard.splice(i, 1)[0]; let bits = 0; for (const k of open(s)) bits |= need(s, s.arms[k].v); s.lacks[p] = bits; s.hands[p].push(got); return got;
    }
    const need = (s, v) => 1 << (GAMES[s.game].sevens ? 7 - v || 7 : v); // what would have fitted there
    function pass(s) {
      for (const k of open(s)) s.lacks[s.turn] |= need(s, s.arms[k].v); s.passed++;
      if (s.passed >= s.hands.filter(h => h.length).length) return { done: true, out: false, won: finish(s, -1) };
      onwards(s); return { done: false, won: -1 };
    }
    // Adds up a round. `s.end` says who won it (a side, or -1 if it's a tie), what they got for it, and what everyone had left.
    function finish(s, p) {
      const g = GAMES[s.game], left = s.hands.map(sum), sides = s.scores.map((_, k) => left.reduce((a, x, i) => a + (teamOf(s, i) === k ? x : 0), 0)), low = Math.min(...sides);
      const side = p >= 0 ? teamOf(s, p) : sides.filter(x => x === low).length > 1 ? -1 : sides.indexOf(low), rest = side < 0 ? 0 : sides.reduce((a, x, k) => a + (k === side ? 0 : x), 0);
      const got = side < 0 || g.exact ? 0 : g.count ? Math.round(rest / 5) * 5 : p >= 0 ? rest : Math.max(0, rest - low); if (side >= 0) s.scores[side] += got;
      s.end = { side, got, left, out: p };
      if (s.one) { const top = Math.max(...s.scores); return g.exact || g.count ? s.scores.filter(x => x === top).length > 1 ? -2 : s.scores.indexOf(top) : side < 0 ? -2 : side; } // -2: a draw
      return g.exact ? -1 : side >= 0 && s.scores[side] >= s.to ? side : -1;
    }

    // ---- computer players ----
    // What a player can see: their own dominoes, how many everyone else has, and what's on the table.
    const view = (s, p) => ({ ...clone(s), me: p, hands: s.hands.map((h, i) => i === p ? [...h] : h.map(() => -1)), yard: s.yard.map(() => -1) });
    // tries: how many ways of dealing out the ones it can't see each move is tried against; wits: how carefully everyone plays in those;
    // notes: remembers who couldn't go on what; slip: how often it plays the first thing it sees; ms: the longest it thinks.
    const LEVELS = {
      1: { slip: 0.85 }, 2: { slip: 0.50 }, 3: { slip: 0.22 }, 4: { slip: 0 }, 5: { tries: 8 }, 6: { tries: 14, wits: true }, 7: { tries: 28, notes: true, wits: true }, 8: { tries: 60, notes: true, wits: true }, 9: { tries: 200, notes: true, wits: true }, 10: { tries: 700, notes: true, wits: true },
    };
    const fits = (t, bits) => bits >> TILES[t][0] & 1 || bits >> TILES[t][1] & 1;
    // A quick opinion of a move: points now, getting rid of heavy ones and doubles, and keeping something that fits next time.
    function rate(s, p, m, wits) {
      const [a, b] = TILES[m.t], v = m.f ? a : b; let r = 0.16 * (a + b) + (a === b ? 1.1 : 0);
      if (GAMES[s.game].count) r += points(s, totalAfter(s, m)) * (GAMES[s.game].exact ? 1.5 : 0.4);
      if (s.hands[p].length === 1) r += 50;
      if (wits) {
        const ends = s.arms ? [0, 1].filter(k => k !== m.arm).map(k => s.arms[k].v) : [a]; ends.push(v); if (s.arms && m.arm < 2 && m.arm >= 0) ends.length = 2;
        const want = GAMES[s.game].sevens ? ends.map(x => 7 - x) : ends; let bits = 0; for (const x of want) bits |= 1 << x;
        let keep = 0; for (const t of s.hands[p]) if (t !== m.t && fits(t, bits)) keep++; r += Math.min(3, keep) * 0.55;
        const next = (p + 1) % s.n; if ((s.lacks[next] & bits) === bits && teamOf(s, next) !== teamOf(s, p)) r += 1.6;
      }
      return r;
    }
    function quick(s, p, list, wits) { let best = list[0], top = -1e9; for (const m of list) { const r = rate(s, p, m, wits) + (list.length > 1 ? Math.random() * 0.9 : 0); if (r > top) { top = r; best = m; } } return best; }
    function dealUnseen(s, me, pool, notes) { // gives everyone else, and the pile, dominoes it can't see
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), x = pool[i]; pool[i] = pool[j]; pool[j] = x; }
      const left = [...pool]; s.hands = s.hands.map((h, p) => {
        if (p === me) return [...h]; const out = [];
        for (let k = 0; k < h.length; k++) { let i = notes && s.lacks[p] ? left.findIndex(t => !fits(t, s.lacks[p])) : 0; if (i < 0) i = 0; out.push(left[i]); left.splice(i, 1); }
        return out;
      }); s.yard = left; return s;
    }
    function playOut(s, me, wits) { // plays to the end of the round, and says how well it went
      const was = [...s.scores], mine = teamOf(s, me), value = won => { let v = s.scores[mine] - was[mine], worst = -1e9; s.scores.forEach((x, k) => { if (k !== mine) worst = Math.max(worst, x - was[k]); }); const fives = GAMES[s.game].exact ? 3 : 1; return (v - worst) * fives + (won === mine ? 45 : won >= 0 ? -45 : 0); };
      return {
        value, run(r) {
          for (let n = 0; n < 200 && !(r && r.done); n++) {
            const list = moves(s); r = list.length ? play(s, list.length > 1 ? quick(s, s.turn, list, wits) : list[0]) : canDraw(s, list) ? (draw(s), null) : pass(s);
          }
          return value(r ? r.won : -1);
        },
      };
    }
    // `s` is a view(). Gives back a move; the page deals with picking up and knocking, as there's nothing to decide.
    function think(s, level, limit) {
      const me = s.me, list = moves(s, me), L = LEVELS[level]; if (!list.length) return null;
      if (list.length === 1) return { move: list[0] };
      if (L.slip && Math.random() < L.slip) return { move: list[Math.floor(Math.random() * list.length)] };
      if (!L.tries) return { move: quick(s, me, list, level > 3) };
      const gone = new Set([...s.hands[me], ...s.line.map(x => x.t)]), pool = TILES.map((_, i) => i).filter(t => !gone.has(t)), sums = list.map(() => 0), end = Date.now() + (limit || 1500); let n = 0;
      while (n < L.tries && (n < 4 || Date.now() < end)) { // every move gets the same deal, so they're compared fairly
        const base = dealUnseen(clone(s), me, pool, L.notes);
        list.forEach((m, i) => { const t = clone(base), go = playOut(t, me, L.wits); sums[i] += go.run(play(t, m)); }); n++;
      }
      const i = sums.indexOf(Math.max(...sums)); return { move: list[i], n };
    }
    return { TILES, PIPS, DOUBLE, KILLS, GAMES, LEVELS, teamOf, targetOf, fresh, deal, clone, open, total, points, options, moves, canDraw, totalAfter, play, draw, pass, view, think };
  };
  return Thinking(engine);
})();
