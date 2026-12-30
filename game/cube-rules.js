// How a puzzle cube turns. It's made of 26 little cubes round a middle that you never see. Each is kept as which of the 24 ways round it's been turned from
// where it started, and that says where it is as well, since every turn goes about the middle. So a cube is 26 letters, a to x. Lengths are in little cubes.
const CubeRules = (() => {
  const times = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j])), on = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), key = m => m.flat().join(), clean = m => m.map(r => r.map(v => v + 0)); // clean: without any -0
  const QUARTER = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]], SELF = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; // a quarter turn about x, y and z, anticlockwise as you look back along it
  const WAYS = [SELF], ids = new Map([[key(SELF), 0]]); for (let i = 0; i < WAYS.length; i++) for (const t of QUARTER) { const m = clean(times(t, WAYS[i])); if (!ids.has(key(m))) { ids.set(key(m), WAYS.length); WAYS.push(m); } }
  const NEXT = QUARTER.map(t => WAYS.map(m => ids.get(key(clean(times(t, m)))))); // which way round each becomes after a quarter turn
  const HOMES = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) HOMES.push([x, y, z]);
  const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], sideOf = v => FACES.findIndex(f => f.every((a, i) => a === v[i])); // white, yellow, blue, green, orange and red
  const NEW = 'a'.repeat(26), wayAt = (at, i) => at.charCodeAt(i) - 97, placeOf = (at, i) => on(WAYS[wayAt(at, i)], HOMES[i]);
  // Turns a layer: `axis` is 0 to 2, `layer` -1 to 1 along it, and `n` how many quarter turns.
  function turn(at, [axis, layer, n]) { n = (n % 4 + 4) % 4; return [...at].map((c, i) => { if (placeOf(at, i)[axis] !== layer) return c; let w = c.charCodeAt(0) - 97; for (let k = 0; k < n; k++) w = NEXT[axis][w]; return String.fromCharCode(97 + w); }).join(''); }
  // Every sticker there is: which little cube it's on, which side of the whole cube it's facing, and its colour, which is the side it started on.
  const stickers = at => HOMES.flatMap((h, i) => FACES.flatMap((f, c) => f.some((v, k) => v && v === h[k]) ? [{ i, c, side: sideOf(clean([on(WAYS[wayAt(at, i)], f)])[0]), at: placeOf(at, i) }] : []));
  const solved = at => { const seen = []; return stickers(at).every(s => (seen[s.side] ??= s.c) === s.c); };
  const sound = at => typeof at === 'string' && /^[a-x]{26}$/.test(at) && new Set(HOMES.map((_, i) => placeOf(at, i).join())).size === 26;
  // Mixed up with real turns, so there's always a way back. The same layer's never turned twice running.
  function mix(count = 25) { const out = []; let last = ''; while (out.length < count) { const axis = Math.floor(Math.random() * 3), layer = Math.random() < 0.5 ? 1 : -1, k = `${axis}${layer}`; if (k === last) continue; last = k; out.push([axis, layer, Math.random() < 0.5 ? 1 : -1]); } return out; }
  const FOUND = [[0, 1, 1], [1, 1, -1], [2, -1, 1], [0, -1, -1], [2, 1, 1], [1, -1, 1], [0, 1, -1], [2, 1, -1], [1, 1, 1], [0, -1, 1], [2, -1, -1], [1, -1, -1]].reduce(turn, NEW); // how it is before anybody's touched it
  return { NEW, FOUND, WAYS, HOMES, FACES, on, turn, stickers, solved, sound, mix, wayAt, placeOf };
})();
