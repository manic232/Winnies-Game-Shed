// The ten computer opponents, who play every game, and how they play Five Dice. They see only what a person would
// see: their own card and the dice. How they play the board games is in draughts-rules.js and the others like it.
//
// For any dice, the code works out what every possible choice is worth on average, by
// going through all the ways the remaining rolls could fall. The levels differ in how far
// ahead that looks, and in how often a player misjudges it.
const Computer = (() => {
  const OPPONENTS = [['Horace', 'orange'], ['Willy', 'blue'], ['Monty', 'purple'], ['Wally', 'red'], ['Dizzy', 'ivory'], ['Ted', 'teal'], ['Dan', 'pink'], ['Maroc', 'orange'], ['Luxor', 'purple'], ['Sentinel', 'black']]
    .map(([name, colour], i) => ({ id: 'cpu' + (i + 1), name, usual: name, colour, level: i + 1 }));
  // ahead: values the boxes a choice leaves open. slip: size of the misjudgements, in points. The last one plays
  // as well as anyone can, from a table of what every possible card is worth.
  const LEVELS = {
    1: { ahead: false, slip: 22 }, 2: { ahead: false, slip: 11 }, 3: { ahead: false, slip: 7 }, 4: { ahead: true, slip: 5.5 }, 5: { ahead: true, slip: 3.6 },
    6: { ahead: true, slip: 2.6 }, 7: { ahead: true, slip: 1.7 }, 8: { ahead: true, slip: 0.9 }, 9: { ahead: true, slip: 0 }, 10: { ahead: true, slip: 0, perfect: true },
  };
  const ENDGAME = 4; // with this many boxes left or fewer, level 9 works the rest of the game out exactly

  // ---- every set of up to five dice, as counts of each number ----
  const sets = [], find = new Map(), keyOf = c => c.reduce((k, n, i) => k + n * 6 ** i, 0);
  (function add(c, v) {
    if (v === 6) { find.set(keyOf(c), sets.length); sets.push({ c: [...c], n: c.reduce((a, b) => a + b, 0) }); return; }
    for (let k = 0, room = 5 - c.reduce((a, b) => a + b, 0); k <= room; k++) { c[v] = k; add(c, v + 1); }
    c[v] = 0;
  })([0, 0, 0, 0, 0, 0], 0);
  const order = sets.map((_, i) => i).sort((a, b) => sets[b].n - sets[a].n), full = order.filter(i => sets[i].n === 5);
  for (const s of sets) if (s.n < 5) s.next = s.c.map((_, v) => find.get(keyOf(s.c.map((n, i) => n + (i === v)))));
  for (const i of full) {
    const s = sets[i]; s.keeps = [];
    (function part(c, v) {
      if (v === 6) { s.keeps.push(find.get(keyOf(c))); return; }
      for (let k = 0; k <= s.c[v]; k++) { c[v] = k; part(c, v + 1); }
      c[v] = 0;
    })([0, 0, 0, 0, 0, 0], 0);
    const dice = s.c.flatMap((n, v) => Array(n).fill(v + 1)), blank = Rules.newCard();
    s.five = s.c.indexOf(5); s.points = Rules.ALL.map(c => Rules.score(blank, c, dice));
  }
  const EMPTY = find.get(0);

  // ---- a card boiled down: open boxes as bits, the upper total so far (63 is enough), 50 in Five Dice? ----
  const FIVE_DIVE = Rules.ALL.indexOf('fivedive'), JOKER = { [Rules.ALL.indexOf('full')]: 25, [Rules.ALL.indexOf('small')]: 30, [Rules.ALL.indexOf('large')]: 40 };
  const stateOf = card => ({
    open: Rules.ALL.reduce((m, c, i) => Rules.isOpen(card, c) ? m | 1 << i : m, 0),
    upper: Math.min(63, Rules.totals(card).upperSub), fifty: card.scores.fivedive === 50,
  });
  const bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };

  // Calls `fn(box, points, what is left)` for each box these dice may go in.
  function choices(st, s, fn) {
    const joker = s.five >= 0 && !(st.open & 1 << FIVE_DIVE);
    let allowed = st.open;
    if (joker) allowed = st.open & 1 << s.five || st.open & ~63 || st.open;
    for (let b = 0; b < 13; b++) {
      if (!(allowed & 1 << b)) continue;
      let pts = joker && JOKER[b] || s.points[b], upper = st.upper;
      if (b < 6) { upper = Math.min(63, upper + pts); if (upper === 63 && st.upper < 63) pts += 35; }
      if (joker && st.fifty) pts += 100;
      fn(b, pts, { open: st.open & ~(1 << b), upper, fifty: st.fifty || (b === FIVE_DIVE && pts === 50) });
    }
  }

  // ---- what the rest of the game is worth ----
  const USUAL = [2.1, 5.3, 8.6, 12.2, 15.7, 19.2, 21.7, 13.1, 22.6, 29.5, 32.7, 16.9, 22.0]; // average points a good player gets from each box
  function guess(st) {
    let worth = 0, mean = 0, spread = 0, most = 0;
    for (let b = 0; b < 13; b++) if (st.open & 1 << b) {
      worth += USUAL[b];
      if (b < 6) { mean += USUAL[b]; spread += (b + 1) ** 2 * 0.8; most += 5 * (b + 1); }
    }
    const need = 63 - st.upper;
    if (need > 0 && most >= need) worth += 35 / (1 + Math.exp(-1.7 * ((mean - need) / Math.sqrt(spread) + 0.45)));
    if (st.fifty) worth += 3.5 * bits(st.open);
    return worth;
  }
  const known = new Map();
  function exact(st) {
    if (!st.open) return 0;
    const key = (st.open * 64 + st.upper) * 2 + st.fifty;
    let v = known.get(key);
    if (v === undefined) { v = average(reroll(average(reroll(average(boxValues(st, exact)))))) [EMPTY]; known.set(key, v); }
    return v;
  }
  // The table for level 10: what every card is worth to a perfect player, filled in from the last box back to the first.
  // It takes several seconds, so a worker does it in the background. Self-contained, as its source is handed over.
  const solve = ({ sets, full, order, empty, fivedive, joker }) => {
    const N = sets.length, best = new Float32Array(1 << 20), reach = Array.from({ length: 64 }, () => new Uint8Array(64)), v = new Float64Array(N), w = new Float64Array(N);
    reach[0][0] = 1; // the upper totals you can have with these upper boxes filled in
    for (let m = 1; m < 64; m++) { const b = 31 - Math.clz32(m), from = reach[m ^ 1 << b]; for (let u = 0; u < 64; u++) if (from[u]) for (let k = 0; k < 6; k++) reach[m][Math.min(63, u + k * (b + 1))] = 1; }
    const part = order.filter(i => sets[i].n < 5), next = part.map(i => Int16Array.from(sets[i].next)), keeps = full.map(i => Int16Array.from(sets[i].keeps));
    const roll = a => { for (let i = 0; i < part.length; i++) { const x = next[i]; a[part[i]] = (a[x[0]] + a[x[1]] + a[x[2]] + a[x[3]] + a[x[4]] + a[x[5]]) / 6; } };
    const keep = (a, o) => { for (let i = 0; i < full.length; i++) { const x = keeps[i]; let m = -1; for (let k = 0; k < x.length; k++) if (a[x[k]] > m) m = a[x[k]]; o[full[i]] = m; } };
    for (let open = 1; open < 8192; open++) for (let upper = 0; upper < 64; upper++) {
      if (!reach[~open & 63][upper]) continue;
      const gone = !(open & 1 << fivedive);
      for (let fifty = 0; fifty <= (gone ? 1 : 0); fifty++) {
        for (const i of full) {
          const s = sets[i], j = gone && s.five >= 0, can = j ? open & 1 << s.five || open & ~63 || open : open; let top = -1;
          for (let b = 0; b < 13; b++) if (can & 1 << b) {
            let pts = j && joker[b] || s.points[b], u = upper; if (b < 6) { u = Math.min(63, u + pts); if (u === 63 && upper < 63) pts += 35; }
            if (j && fifty) pts += 100;
            const x = pts + best[((open ^ 1 << b) * 64 + u) * 2 + (fifty || b === fivedive && pts === 50 ? 1 : 0)]; if (x > top) top = x;
          }
          v[i] = top;
        }
        roll(v); keep(v, w); roll(w); keep(w, v); roll(v); best[(open * 64 + upper) * 2 + fifty] = v[empty];
      }
    }
    return best;
  };
  let table = null, making = null;
  // Resolves once this level is ready to play. Called early, so that it's usually ready before its turn.
  const ready = level => !LEVELS[level]?.perfect ? Promise.resolve() : making ??= new Promise(done => {
    const url = URL.createObjectURL(new Blob([`onmessage=m=>{const t=(${solve})(m.data);postMessage(t,[t.buffer]);}`], { type: 'text/javascript' })), w = new Worker(url);
    w.onmessage = m => { table = m.data; w.terminate(); done(); }; w.onerror = e => { console.warn('Playing without the table', e.message); done(); };
    w.postMessage({ sets: sets.map(s => ({ n: s.n, next: s.next, keeps: s.keeps, points: s.points, five: s.five })), full, order, empty: EMPTY, fivedive: FIVE_DIVE, joker: JOKER });
  }).catch(e => console.warn('Playing without the table', e));
  const futureFor = lv => !lv.ahead ? () => 0 : lv.perfect && table ? st => table[(st.open * 64 + st.upper) * 2 + st.fifty] : lv.slip ? guess : st => bits(st.open) <= ENDGAME ? exact(st) : guess(st);

  // ---- averages over the dice ----
  function boxValues(st, future) { // best box for each full roll
    const out = new Float64Array(sets.length), seen = new Map();
    const after = s => { const k = (s.open * 64 + s.upper) * 2 + s.fifty; let v = seen.get(k); if (v === undefined) seen.set(k, v = future(s)); return v; };
    for (const i of full) { let best = -1; choices(st, sets[i], (b, pts, rest) => { const v = pts + after(rest); if (v > best) best = v; }); out[i] = best; }
    return out;
  }
  function average(v) { // what each set of kept dice leads to, once the rest are rolled
    for (const i of order) { const s = sets[i]; if (s.n < 5) { let t = 0; for (const k of s.next) t += v[k]; v[i] = t / 6; } }
    return v;
  }
  function reroll(v) { // best dice to keep for each full roll
    const out = new Float64Array(sets.length);
    for (const i of full) { let best = -1; for (const k of sets[i].keeps) if (v[k] > best) best = v[k]; out[i] = best; }
    return out;
  }

  const slip = size => size ? size * (Math.random() + Math.random() + Math.random() - 1.5) * 2 : 0;
  const setOf = dice => find.get(keyOf([1, 2, 3, 4, 5, 6].map(v => dice.filter(d => d === v).length)));

  // Which dice to keep: true or false for each, with `left` rolls (1 or 2) still to come.
  function keep(card, dice, left, level) {
    const lv = LEVELS[level], st = stateOf(card);
    let v = average(boxValues(st, futureFor(lv)));
    if (left > 1) v = average(reroll(v));
    let best = -Infinity, pick = null;
    for (const k of sets[setOf(dice)].keeps) { const x = v[k] + slip(lv.slip); if (x > best) { best = x; pick = k; } }
    const want = [...sets[pick].c];
    return dice.map(d => want[d - 1]-- > 0);
  }
  function box(card, dice, level) {
    const lv = LEVELS[level], future = futureFor(lv);
    let best = -Infinity, pick = null;
    choices(stateOf(card), sets[setOf(dice)], (b, pts, rest) => { const x = pts + future(rest) + slip(lv.slip); if (x > best) { best = x; pick = b; } });
    return Rules.ALL[pick];
  }

  return { OPPONENTS, LEVELS, ready, keep, box, exact: card => exact(stateOf(card)), worth: card => { const s = stateOf(card); return table[(s.open * 64 + s.upper) * 2 + s.fifty]; } };
})();
