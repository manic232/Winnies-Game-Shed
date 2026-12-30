// Works out how to solve the puzzle cube, for the Solve it button. It goes in four stages, after Morwen Thistlethwaite: each one gets the cube to where fewer kinds of
// turn are needed, until half turns are enough. Each stage is looked for from both ends at once, so it only takes a moment. It's never more than about 45 turns.
const CubeSolver = (() => {
  const R = CubeRules, NAMES = 'RLUDFB', SLOTS = 'UF UR UB UL DF DR DB DL FR FL BR BL UFR URB UBL ULF DRF DFL DLB DBR'.split(' '); // the sides in the order of cube-rules.js, and the twelve edges and eight corners
  const FACES = 'UDFBLR', MOVED = [[0, 1, 2, 3, 0, 1, 2, 3], [4, 7, 6, 5, 4, 5, 6, 7], [0, 9, 4, 8, 0, 3, 5, 4], [2, 10, 6, 11, 2, 1, 7, 6], [3, 11, 7, 9, 3, 2, 6, 5], [1, 8, 5, 10, 1, 0, 4, 7]], ALLOWED = [0, 262143, 259263, 74943, 74898]; // which four edges and corners each side moves round, and which of the 18 turns each stage uses
  function apply(move, s) { // a turn is 3 times the side, and how many quarters clockwise less one
    const face = Math.floor(move / 3); for (let n = move % 3; n >= 0; n--) { const old = s; s = s.slice(); for (let i = 0; i < 8; i++) { const c = i > 3 ? 1 : 0, to = MOVED[face][i] + c * 12, from = MOVED[face][(i & 3) === 3 ? i - 3 : i + 1] + c * 12, twist = !c ? (face > 1 && face < 4 ? 1 : 0) : face < 2 ? 0 : 2 - (i & 1); s[to] = old[from]; s[to + 20] = (old[from + 20] + twist) % (2 + c); } } return s;
  }
  function mark(s, stage) { // what matters at each stage
    if (stage === 1) return s.slice(20, 32).join(''); if (stage === 2) { let e = 0; for (let i = 0; i < 12; i++) e |= (s[i] >> 3) << i; return s.slice(32, 40).join('') + e; }
    if (stage === 3) { let e = 0, c = 0, odd = 0; for (let i = 0; i < 12; i++) e |= (s[i] > 7 ? 2 : s[i] & 1) << 2 * i; for (let i = 0; i < 8; i++) c |= (s[i + 12] - 12 & 5) << 3 * i; for (let i = 12; i < 20; i++) for (let j = i + 1; j < 20; j++) odd ^= s[i] > s[j] ? 1 : 0; return `${e},${c},${odd}`; }
    return String.fromCharCode(...s.map(v => v + 65));
  }
  const undo = m => m - m % 3 + 2 - m % 3;
  function quickest(at) { // as turns for cube-rules.js
    const all = R.stickers(at), middle = []; for (const s of all) if (s.at.filter(Boolean).length === 1) middle[s.side] = NAMES[s.c]; // a side's name goes by its middle square, since the middles can have been turned as well
    const shows = Object.fromEntries(all.map(s => [`${s.at}${middle[s.side]}`, NAMES[s.c]])), way = n => R.FACES[middle.indexOf(n)], goal = [...Array(20).keys(), ...Array(20).fill(0)];
    let now = goal.slice(); SLOTS.forEach((slot, i) => { const p = [...slot].map(way).reduce((a, f) => a.map((v, k) => v + f[k])); let name = [...slot].map(n => shows[`${p}${n}`]).join(''), turned = 0; while (!SLOTS.includes(name)) { name = name.slice(1) + name[0]; turned++; } now[i] = SLOTS.indexOf(name); now[i + 20] = turned; });
    const out = []; for (let stage = 1; stage < 5; stage++) {
      const a = mark(now, stage), b = mark(goal, stage); if (a === b) continue; const seen = new Map([[a, { side: 1 }], [b, { side: 2 }]]); let list = [now, goal], met = null;
      while (!met) { const next = []; for (const s of list) { const from = mark(s, stage), here = seen.get(from).side; for (let m = 0; m < 18 && !met; m++) { if (!(ALLOWED[stage] >> m & 1)) continue; const t = apply(m, s), id = mark(t, stage), was = seen.get(id); if (!was) { seen.set(id, { side: here, from, m }); next.push(t); } else if (was.side !== here) met = here === 1 ? [from, m, id] : [id, undo(m), from]; } if (met) break; } list = next; }
      const steps = [met[1]]; for (let k = seen.get(met[0]); k.from !== undefined; k = seen.get(k.from)) steps.unshift(k.m); for (let k = seen.get(met[2]); k.from !== undefined; k = seen.get(k.from)) steps.push(undo(k.m)); for (const m of steps) { now = apply(m, now); out.push(m); }
    }
    const turns = []; for (const m of out) { const last = turns.at(-1), f = Math.floor(m / 3), n = m % 3 + 1; if (last?.f === f) { last.n = (last.n + n) % 4; if (!last.n) turns.pop(); } else turns.push({ f, n }); }
    return turns.map(({ f, n }) => { const v = way(FACES[f]), axis = v.findIndex(Boolean); return [axis, v[axis], (n === 3 ? 1 : -n) * v[axis]]; });
  }
  // The middle squares can finish up turned round, and you'd only see it on the one with the lettering. So if that would be sideways, it tries starting with some other turn.
  const WHITE = R.HOMES.findIndex(h => h[0] === 1 && !h[1] && !h[2]), BLUE = R.HOMES.findIndex(h => h[1] === 1 && !h[0] && !h[2]), upright = at => R.on(R.WAYS[R.wayAt(at, WHITE)], [0, 1, 0]).every((v, i) => v === R.placeOf(at, BLUE)[i]);
  async function solve(at) { // with a breath between tries, so that nothing stops moving meanwhile
    const breath = () => new Promise(done => setTimeout(done)); await breath();
    const first = quickest(at), good = l => upright(l.reduce(R.turn, at)); if (good(first)) return first;
    const starts = [1, -1, 2].flatMap(n => R.FACES.map(f => { const axis = f.findIndex(Boolean); return [axis, f[axis], n]; })), after = l => [...l, ...quickest(l.reduce(R.turn, at))]; for (const t of starts) { await breath(); const l = after([t]); if (good(l)) return l; }
    for (const t of starts) for (const u of starts) if (t[0] !== u[0]) { await breath(); const l = after([t, u]); if (good(l)) return l; } return first; // hardly ever gets this far
  }
  return { solve, upright };
})();
