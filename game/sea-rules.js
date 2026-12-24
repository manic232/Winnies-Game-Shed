// The rules of Battle at Sea, and where its computer players decide to fire. Places are numbered 0 to 99, along each row from A1 to J10.
// A fleet is a list of { at: the place nearest the top left, down: 1 if it lies up and down, back: 1 if its bow is at the other end }, in the same order as FLEET.
// A computer only knows what a person would: where it's fired, whether each was a hit, and which ship it was told it had sunk.
const SeaRules = Thinking(() => {
  const FLEET = [{ name: 'Aircraft carrier', size: 5 }, { name: 'Dreadnought', size: 4 }, { name: 'Cruiser', size: 3 }, { name: 'Submarine', size: 3 }, { name: 'Destroyer', size: 2 }], N = 10;
  const cells = (size, at, down) => { const c = at % N, r = Math.floor(at / N); return (down ? r : c) + size > N || at < 0 || at >= N * N ? null : Array.from({ length: size }, (_, i) => at + i * (down ? N : 1)); };
  const cellsOf = (s, i) => s ? cells(FLEET[i].size, s.at, s.down) : [];
  const fits = (fleet, i, at, down) => { const mine = cells(FLEET[i].size, at, down); return !!mine && !fleet.some((s, k) => k !== i && cellsOf(s, k).some(c => mine.includes(c))); };
  function anywhere() { const fleet = FLEET.map(() => null); FLEET.forEach((_, i) => { let at, down; do { at = Math.floor(Math.random() * N * N); down = Math.random() < 0.5 ? 1 : 0; } while (!fits(fleet, i, at, down)); fleet[i] = { at, down, back: Math.random() < 0.5 ? 1 : 0 }; }); return fleet; }
  const shipAt = (fleet, c) => fleet.findIndex((s, i) => cellsOf(s, i).includes(c));
  function fire(fleet, shots, c) { // what happens: which ship it hits and whether that sinks it
    const i = shipAt(fleet, c), had = new Set(shots.map(s => s.c)); return { c, hit: i >= 0 ? 1 : 0, sunk: i >= 0 && cellsOf(fleet[i], i).every(x => x === c || had.has(x)) ? i : -1 };
  }
  const afloat = shots => FLEET.map((_, i) => i).filter(i => !shots.some(s => s.sunk === i)); // ships that haven't been sunk by these

  // ---- the computer players ----
  // follow: how often it notices a hit it could follow up; line: works out which way a ship lies; chequer: how often it only tries every other square, as
  // no ship is shorter than two; count: works out how many ways the ships that are left could lie across each square; drift: how often it fires without counting.
  const LEVELS = {
    1: { follow: 0.30 }, 2: { follow: 0.60 }, 3: { follow: 0.85 }, 4: { follow: 1, line: 1 }, 5: { follow: 1, line: 1, chequer: 0.7 }, 6: { follow: 1, line: 1, chequer: 1 },
    7: { count: 1, drift: 0.65 }, 8: { count: 1, drift: 0.4 }, 9: { count: 1, drift: 0.12 }, 10: { count: 1, drift: 0 },
  };
  const ALL = FLEET.map(f => [0, 1].flatMap(down => Array.from({ length: N * N }, (_, at) => cells(f.size, at, down)).filter(Boolean)));
  const any = list => list[Math.floor(Math.random() * list.length)], beside = c => [[c % N - 1, Math.floor(c / N)], [c % N + 1, Math.floor(c / N)], [c % N, Math.floor(c / N) - 1], [c % N, Math.floor(c / N) + 1]].filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N).map(([x, y]) => y * N + x);
  function know(shots) { // where things stand: 0 not fired at, 1 a miss, 2 a hit, 3 part of a ship that's been sunk
    const b = new Uint8Array(N * N), sunk = []; for (const s of shots) b[s.c] = s.hit ? 2 : 1;
    const seen = new Uint8Array(N * N); for (const s of shots) { seen[s.c] = s.hit ? 1 : 0; if (s.sunk >= 0) sunk.push({ i: s.sunk, ways: ALL[s.sunk].filter(w => w.includes(s.c) && w.every(c => seen[c])) }); }
    for (let again = true; again;) { again = false; for (const k of sunk) { if (k.done) continue; k.ways = k.ways.filter(w => w.every(c => b[c] === 2)); if (k.ways.length === 1) { k.done = true; for (const c of k.ways[0]) b[c] = 3; again = true; } } }
    return { b, sunk: sunk.filter(k => !k.done && k.ways.length), left: afloat(shots) };
  }
  function counting({ b, sunk, left }) { // how many ways the ships that are left could lie across each place, and far more for those that explain a hit
    if (sunk.length) { b = b.slice(); for (const k of sunk) { const w = k.ways.find(w => w.every(c => b[c] === 2)) || k.ways[0]; for (const c of w) b[c] = 3; } }
    const v = new Float64Array(N * N), open = b.some(x => x === 2); for (const i of left) for (const w of ALL[i]) { let hits = 0, ok = true; for (const c of w) { if (b[c] === 1 || b[c] === 3) { ok = false; break; } if (b[c] === 2) hits++; } if (!ok) continue; const worth = open ? hits ? 40 ** Math.min(3, hits) : 0.02 : 1; for (const c of w) if (!b[c]) v[c] += worth; }
    return v;
  }
  function best(v, b) { let top = -1, list = []; for (let c = 0; c < N * N; c++) if (!b[c]) { if (v[c] > top + 1e-9) { top = v[c]; list = [c]; } else if (v[c] > top - 1e-9) list.push(c); } return any(list); }
  function think(shots, level) {
    const lv = LEVELS[level], k = know(shots), { b } = k, empty = [...b.keys()].filter(c => !b[c]), open = [...b.keys()].filter(c => b[c] === 2); if (empty.length === N * N) return any(empty);
    const odd = c => (c + Math.floor(c / N)) % 2, chequer = () => { const dark = shots.reduce((a, s) => a + (odd(s.c) ? 1 : -1), 0) > 0 ? 1 : 0, l = empty.filter(c => odd(c) === dark); return l.length ? l : empty; }; // keeps to the colour it's used most
    if (lv.count) { if (!open.length && Math.random() < lv.drift) return any(chequer()); const v = counting(k); if (!open.length) for (const c of chequer()) v[c] *= 1.2; return best(v, b); }
    if (open.length && Math.random() < lv.follow) { if (lv.line) return best(counting(k), b); const near = [...new Set(open.flatMap(beside))].filter(c => !b[c]); if (near.length) return any(near); }
    return any(Math.random() < (lv.chequer || 0) ? chequer() : empty);
  }
  const name = c => 'ABCDEFGHIJ'[Math.floor(c / N)] + (c % N + 1);
  return { FLEET, N, cells, cellsOf, fits, anywhere, shipAt, fire, afloat, think, name };
});
