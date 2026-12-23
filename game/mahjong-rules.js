// The rules of Mahjong, the game for one, with its layouts. Places are [x, y, z]: across and down in half tiles, and the layer, with 0 on the board.
// Each tile has a number for the picture on it: 0 to 8 circles, 9 to 17 bamboos, 18 to 26 characters, 27 to 30 winds, 31 to 33 dragons, 34 to 37 flowers and 38 to 41 seasons.
const MahjongRules = (() => {
  const block = (z, x, y, across, down) => Array.from({ length: across * down }, (_, i) => [Math.round((x + i % across) * 2), Math.round((y + Math.floor(i / across)) * 2), z]);
  const less = (list, ...gone) => { const out = new Set(gone.flat().map(String)); return list.filter(p => !out.has(String(p))); };
  const row = (z, y, x, n) => block(z, x, y, n, 1);
  const LAYOUTS = {
    turtle: { name: 'Turtle', places: [...row(0, 0, 1, 12), ...row(0, 1, 3, 8), ...row(0, 2, 2, 10), ...row(0, 3, 1, 12), ...row(0, 4, 1, 12), ...row(0, 5, 2, 10), ...row(0, 6, 3, 8), ...row(0, 7, 1, 12), ...row(0, 3.5, 0, 1), ...row(0, 3.5, 13, 2), ...block(1, 4, 1, 6, 6), ...block(2, 5, 2, 4, 4), ...block(3, 6, 3, 2, 2), ...row(4, 3.5, 6.5, 1)] },
    fortress: { name: 'Fortress', places: [...less(block(0, 0, 0, 12, 8), block(0, 4, 3, 4, 2)), ...[[0, 0], [9, 0], [0, 5], [9, 5]].flatMap(([x, y]) => [...block(1, x, y, 3, 3), ...block(2, x + 0.5, y + 0.5, 2, 2), ...row(3, y + 1, x + 1, 1)])] },
    pyramid: { name: 'Pyramid', places: [...block(0, 0, 0, 10, 8), ...block(1, 1, 1.5, 8, 5), ...block(2, 2, 2.5, 6, 3), ...block(3, 3, 3.5, 4, 1), ...block(4, 4, 3.5, 2, 1)] },
    arena: { name: 'Arena', places: [...less(block(0, 0, 0, 14, 8), block(0, 3, 2, 8, 4)), ...block(1, 0, 0, 2, 8), ...block(1, 12, 0, 2, 8), ...row(1, 0, 3, 8), ...row(1, 7, 3, 8), ...block(2, 0, 0, 1, 8), ...block(2, 13, 0, 1, 8)] },
    winds: { name: 'Four winds', places: [[0, 0], [6, 0], [0, 4.5], [6, 4.5]].flatMap(([x, y]) => [...block(0, x, y, 5, 4), ...block(1, x + 0.5, y + 0.5, 4, 3), ...block(2, x + 1.5, y + 1, 2, 2)]) },
    hill: { name: 'Little hill', places: [...block(0, 0, 0, 8, 6), ...block(1, 1, 1.5, 6, 3), ...block(2, 2.5, 1.5, 3, 2)] },
  };
  for (const l of Object.values(LAYOUTS)) { // the middle of each, so it can be put in the middle of the board; the layers are in order, then rows, then along them
    l.places.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]); const xs = l.places.map(p => p[0]), ys = l.places.map(p => p[1]); l.mid = [(Math.min(...xs) + Math.max(...xs) + 2) / 4, (Math.min(...ys) + Math.max(...ys) + 2) / 4]; l.size = [(Math.max(...xs) - Math.min(...xs) + 2) / 2, (Math.max(...ys) - Math.min(...ys) + 2) / 2]; l.count = l.places.length;
    l.near = l.places.map(([x, y, z]) => { const find = test => l.places.map((p, i) => test(p) ? i : -1).filter(i => i >= 0); return { over: find(p => p[2] === z + 1 && Math.abs(p[0] - x) < 2 && Math.abs(p[1] - y) < 2), left: find(p => p[2] === z && p[0] === x - 2 && Math.abs(p[1] - y) < 2), right: find(p => p[2] === z && p[0] === x + 2 && Math.abs(p[1] - y) < 2) }; });
  }
  // What's stopping a tile from being taken: 'over' if there's one on top, 'sides' if it's shut in at both ends, or nothing. `there` says which tiles are left.
  const bar = (name, there, i) => { const n = LAYOUTS[name].near[i]; return n.over.some(k => there[k]) ? 'over' : n.left.some(k => there[k]) && n.right.some(k => there[k]) ? 'sides' : ''; };
  const free = (name, there) => there.map((t, i) => t && !bar(name, there, i) ? i : -1).filter(i => i >= 0);
  const group = k => k < 34 ? k : k < 38 ? 34 : 38, match = (a, b) => group(a) === group(b); // any flower goes with any other, and so does any season
  const pairs = (name, tiles, there) => { const f = free(name, there), out = []; for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (match(tiles[f[i]], tiles[f[j]])) out.push([f[i], f[j]]); return out; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Deals a set so that it can be finished: it takes the layout apart two at a time, and puts a pair in each two places it took together.
  function deal(name) {
    const L = LAYOUTS[name], all = shuffle([...Array.from({ length: 34 }, (_, k) => [[k, k], [k, k]]).flat(), ...[34, 38].flatMap(k => { const s = shuffle([k, k + 1, k + 2, k + 3]); return [[s[0], s[1]], [s[2], s[3]]]; })]).slice(0, L.count / 2);
    for (;;) {
      const there = L.places.map(() => true), tiles = new Array(L.count), order = []; let n = 0;
      while (n < all.length) { const f = shuffle(free(name, there)); if (f.length < 2) break; const high = i => L.near[i].over.length + L.places[i][2], [a, b] = Math.random() < 0.35 ? f.sort((i, j) => high(j) - high(i)) : f; there[a] = there[b] = false; const two = shuffle([...all[n++]]); tiles[a] = two[0]; tiles[b] = two[1]; order.push([a, b]); } // the taller heaps are brought down a little sooner, or one could be left standing by itself
      if (n === all.length) return { tiles, order };
    }
  }
  const SUITS = ['circles', 'bamboos', 'characters'], SINGLE = ['circle', 'bamboo', 'character'], WINDS = ['East wind', 'South wind', 'West wind', 'North wind'], DRAGONS = ['Red dragon', 'Green dragon', 'White dragon'], FLOWERS = ['Plum blossom', 'Orchid', 'Chrysanthemum', 'Bamboo flower'], SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const called = k => k < 27 ? `${k % 9 + 1} ${k % 9 ? SUITS[Math.floor(k / 9)] : SINGLE[Math.floor(k / 9)]}` : k < 31 ? WINDS[k - 27] : k < 34 ? DRAGONS[k - 31] : k < 38 ? `Flower, ${FLOWERS[k - 34].toLowerCase()}` : `Season, ${SEASONS[k - 38].toLowerCase()}`;
  return { LAYOUTS, bar, free, match, pairs, deal, called };
})();
