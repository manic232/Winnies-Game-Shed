// The rules of Dots and Boxes and the computer players. `engine` is self-contained, like the one in draughts-rules.js.
//
// A sheet is `across` by `down` boxes. Its lines are numbered from 0: first the ones that go across, a row at a time from the
// top, and then the ones that go down. A game is a list with a 1 for each line that's been drawn.
const DotsRules = (() => {
  const engine = function () {
    const SIZES = { small: { name: 'Small', across: 5, down: 3 }, medium: { name: 'Medium', across: 7, down: 5 }, large: { name: 'Large', across: 11, down: 7 } }; // always an odd number of boxes, so two players can't draw
    const plans = {};
    function plan(size) { // the lines round each box, and the boxes beside each line
      if (plans[size]) return plans[size]; const { across: C, down: R } = SIZES[size], H = (R + 1) * C, n = H + R * (C + 1), sides = [], beside = Array.from({ length: n }, () => []);
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const b = r * C + c, s = [b, b + C, H + r * (C + 1) + c, H + r * (C + 1) + c + 1]; sides.push(s); for (const e of s) beside[e].push(b); }
      const ends = e => e < H ? [[e % C, Math.floor(e / C)], [e % C + 1, Math.floor(e / C)]] : [[(e - H) % (C + 1), Math.floor((e - H) / (C + 1))], [(e - H) % (C + 1), Math.floor((e - H) / (C + 1)) + 1]];
      return plans[size] = { C, R, n, boxes: C * R, sides, beside, ends };
    }
    const start = size => new Array(plan(size).n).fill(0);
    const made = (size, lines, e) => plan(size).beside[e].filter(b => plan(size).sides[b].every(x => x === e || lines[x])); // the boxes this line would finish

    // ---- computer players ----
    // While thinking, L says which lines are drawn and open how many are still missing round each box.
    let P, L, open;
    function load(size, lines) { P = plan(size); L = Uint8Array.from(lines); open = new Uint8Array(P.boxes); P.sides.forEach((s, b) => { for (const e of s) if (!L[e]) open[b]++; }); }
    const draw = e => { L[e] = 1; let got = 0; for (const b of P.beside[e]) if (!--open[b]) got++; return got; }, rub = e => { L[e] = 0; for (const b of P.beside[e]) open[b]++; };
    const gap = (b, not = -1) => { for (const e of P.sides[b]) if (!L[e] && e !== not) return e; return -1; }, over = (e, b) => { const x = P.beside[e]; return x.length < 2 ? -1 : x[0] === b ? x[1] : x[0]; };
    const safe = e => !L[e] && P.beside[e].every(b => open[b] > 2), safes = () => { const out = []; for (let e = 0; e < P.n; e++) if (safe(e)) out.push(e); return out; };

    // The run of boxes that can be taken one after another from box `b`, with the lines to draw. `shut` if it's closed at the far end too.
    function runFrom(b) {
      const boxes = [b], lines = []; let e = gap(b);
      for (;;) { lines.push(e); const n = over(e, boxes.at(-1)); if (n < 0 || open[n] > 2) return { boxes, lines }; if (open[n] === 1) { boxes.push(n); return { boxes, lines, shut: true }; } boxes.push(n); e = gap(n, e); }
    }
    function runs() { const out = [], seen = new Set(); for (let b = 0; b < P.boxes; b++) if (open[b] === 1 && !seen.has(b)) { const r = runFrom(b); r.boxes.forEach(x => seen.add(x)); out.push(r); } return out; }
    const worth = r => r.shut ? r.boxes.length >= 4 ? 4 : 0 : r.boxes.length >= 2 ? 2 : 0; // how many have to be left for the other player to keep control
    // Takes everything there is, leaving the best run to last. Gives back the lines, how many boxes, and the last run with the point where it begins.
    function takeAll() {
      const lines = []; let got = 0, last = null;
      for (let list; (list = runs()).length;) { list.sort((a, b) => (worth(a) ? 1 : 0) - (worth(b) ? 1 : 0) || a.boxes.length - b.boxes.length); last = { run: list[0], at: lines.length }; for (const e of list[0].lines) { got += draw(e); lines.push(e); } }
      return { lines, got, last };
    }

    // With no safe lines left, whoever has to draw one gives a whole chain away. The rest then splits up into chains and loops. Where
    // three or four chains meet, the shortest counts by itself and the others run into each other.
    function chains() {
      const seen = new Uint8Array(P.boxes), list = [], loops = [], meets = {};
      for (let b = 0; b < P.boxes; b++) {
        if (open[b] !== 2 || seen[b]) continue; seen[b] = 1; let n = 1, round = false; const ends = [];
        for (const first of P.sides[b]) { if (L[first] || round) continue; let e = first, at = b; for (;;) { const x = over(e, at); if (x < 0 || open[x] !== 2) { ends.push([x, e]); break; } if (x === b) { round = true; break; } seen[x] = 1; n++; at = x; e = gap(x, e); } }
        if (round) loops.push({ n, line: gap(b), loop: true }); else { const c = { n, line: (ends.find(x => x[0] < 0) || ends[0])[1], box: b, ends: ends.map(x => x[0]) }; list.push(c); for (const x of c.ends) if (x >= 0) (meets[x] ??= []).push(c); }
      }
      return { list, loops, meets };
    }
    function pieces() {
      const { list, loops, meets } = chains(), alive = new Set(list);
      for (const k in meets) { let arms = meets[k].map(c => c.into || c); const find = c => { while (c.into) c = c.into; return c; }; arms = [...new Set(arms.map(find))].sort((a, b) => a.n - b.n); while (arms.length > 2) arms.shift(); if (arms.length === 2) { arms[1].n += arms[0].n + 1; arms[0].into = arms[1]; alive.delete(arms[0]); } else if (arms.length) arms[0].n++; }
      const up = (a, b) => a - b; return { c: [...alive].map(x => x.n).sort(up), l: loops.map(x => x.n).sort(up) };
    }
    // How many boxes ahead the player who doesn't have to go first will finish, if both play well. They take a chain and go first themselves, or leave the last two and make the other go again.
    function control({ c, l }) {
      const memo = new Float64Array((c.length + 1) * (l.length + 1)).fill(NaN);
      const f = (i, j) => { const k = i * (l.length + 1) + j; if (memo[k] === memo[k]) return memo[k]; let v = i === c.length && j === l.length ? 0 : Infinity;
        if (i < c.length) { const r = f(i + 1, j), n = c[i]; v = Math.min(v, n > 2 ? Math.max(n - r, n - 4 + r) : n - r); } if (j < l.length) { const r = f(i, j + 1), n = l[j]; v = Math.min(v, Math.max(n - r, n - 8 + r)); } return memo[k] = v; };
      return f(0, 0);
    }
    const rnd = n => Math.floor(Math.random() * n);
    // What it's worth to have to draw a line here, with nothing to take: one try, with safe lines drawn anyhow until there are none.
    function tryOut() {
      const pool = safes(), done = []; let sign = 1; for (let n = pool.length; n;) { const i = rnd(n), e = pool[i]; pool[i] = pool[--n]; if (!safe(e)) continue; draw(e); done.push(e); sign = -sign; }
      const v = -sign * control(pieces()); while (done.length) rub(done.pop()); return v;
    }
    // The same, worked out exactly.
    let memo, nodes, stopAt, stopped, zob; const code = () => { let a = 0, b = 0; for (let e = 0; e < P.n; e++) if (L[e]) { a ^= zob[e * 2]; b ^= zob[e * 2 + 1]; } return (a >>> 0) * 2097152 + (b >>> 11); };
    function exact() {
      const k = code(), had = memo.get(k); if (had !== undefined) return had; if (!(++nodes & 63) && performance.now() > stopAt) stopped = true; if (stopped) return 0;
      const list = safes(); let v = -Infinity;
      if (!list.length) v = -control(pieces()); else {
        const gift = [...chains().list].sort((a, b) => a.n - b.n)[0]; // giving a little one away early can change who runs out of safe lines
        if (gift && gift.n < 4) v = give(gift);
        for (const e of list) { draw(e); const x = -exact(); rub(e); if (x > v) v = x; if (stopped) return 0; }
      }
      memo.set(k, v); return v;
    }
    function give(c, value = exact) { // what drawing this chain's line comes to, if it's answered well
      const keep = [L.slice(), open.slice()]; draw(c.line); const { got } = takeAll(), rest = value(), leave = c.loop ? 4 : c.n > 2 ? 2 : 0; [L, open] = keep;
      return -Math.max(got + rest, leave ? got - leave * 2 - rest : -Infinity);
    }

    // `slip` is how often a level draws any old line, `miss` how often it doesn't see a box it could take, `care` how often it checks that a line's safe,
    // `deal` whether it knows to leave two boxes, `exact` how few safe lines there have to be for it to work everything out, and `tries` how many games it imagines for each line.
    const LEVELS = {
      1: { slip: 0.30, miss: 0.30, care: 0.45 }, 2: { slip: 0.12, miss: 0.16, care: 0.72 }, 3: { slip: 0.04, miss: 0.06, care: 0.88 }, 4: { miss: 0.02, care: 0.97, any: 0.5 }, 5: { care: 1 },
      6: { care: 1, deal: 0.5 }, 7: { care: 1, deal: 1 }, 8: { care: 1, deal: 1, exact: 6, tries: 40, ms: 700 }, 9: { care: 1, deal: 1, exact: 10, tries: 300, ms: 1500 }, 10: { care: 1, deal: 1, exact: 17, tries: 4000, ms: 3500 },
    };
    // The lines to draw now, in order. Once they're all drawn it may have to be asked again, as finishing a box means another go.
    function think(size, lines, level, players = 2, ms) {
      load(size, lines); const S = LEVELS[level], two = players === 2, left = []; for (let e = 0; e < P.n; e++) if (!L[e]) left.push(e); if (!left.length) return null;
      const any = l => l[rnd(l.length)], limit = ms || S.ms || 0, begun = performance.now(); memo = new Map(); nodes = 0; stopped = false; stopAt = begun + limit * 0.6; zob ??= Int32Array.from({ length: 800 }, () => Math.random() * 4294967296 | 0);
      const there = e => P.beside[e].some(b => open[b] === 1), settle = () => { // what it's worth to be the one who has to go next
        const n = safes().length; if (!n) return -control(pieces()); if (S.exact && n <= S.exact) { const v = exact(); if (!stopped) return v; stopped = false; stopAt = begun + limit; }
        let sum = 0; const tries = S.tries ? 200 : 0; if (!tries) return 0; for (let i = 0; i < tries; i++) sum += tryOut(); return sum / tries; };
      const can = left.filter(there);
      if (S.slip && Math.random() < S.slip) return { moves: [any(left)] };
      if (can.length && !(S.miss && Math.random() < S.miss)) {
        if (level < 4) return { moves: [any(can)] };
        const all = takeAll(), leave = all.last ? worth(all.last.run) : 0;
        if (two && leave && S.deal && Math.random() < S.deal && open.some(n => n)) {
          if (settle() < -leave) { const { run, at } = all.last, r = run.lines, out = all.lines.slice(0, at); // leaves the last two of a chain, or the last four of a loop
            if (run.shut) out.push(...r.slice(0, run.boxes.length - 4), r[run.boxes.length - 3]); else out.push(...r.slice(0, run.boxes.length - 2), r[run.boxes.length - 1]); return { moves: out, dealt: true }; }
        }
        return { moves: all.lines };
      }
      const ok = left.filter(safe); if (S.care < 1 && Math.random() > S.care) return { moves: [any(left.filter(e => !there(e)).length ? left.filter(e => !there(e)) : left)] };
      if (ok.length) {
        if (!S.tries || !two) return { moves: [any(ok)] };
        if (ok.length <= S.exact) { // everything from here to the end
          let best = -Infinity, pick = []; for (const e of ok) { draw(e); const v = -exact(); rub(e); if (stopped) break; if (v > best) { best = v; pick = []; } if (v === best) pick.push(e); }
          if (!stopped) { const c = [...chains().list].sort((a, b) => a.n - b.n)[0]; if (c && c.n < 4) { const v = give(c); if (!stopped && v > best) return { moves: [opening(c)], score: v, exact: true }; } if (!stopped) return { moves: [any(pick)], score: best, exact: true }; }
          stopped = false;
        }
        let list = ok.map(e => ({ e, n: 0, sum: 0 })), end = begun + limit; // the best half are tried again and again
        for (let each = Math.max(4, Math.ceil(S.tries / 16)); list.length > 1; each *= 2) { for (const x of list) { draw(x.e); for (let i = 0; i < each; i++) { x.sum -= tryOut(); x.n++; } rub(x.e); if (performance.now() > end) break; } list = list.filter(x => x.n).sort((a, b) => b.sum / b.n - a.sum / a.n).slice(0, Math.ceil(list.length / 2)); if (performance.now() > end) break; }
        return { moves: [list[0].e], score: list[0].sum / list[0].n };
      }
      const { list, loops } = chains(), all = [...list, ...loops].sort((a, b) => a.n - b.n); if (!all.length) return { moves: [any(left)] };
      if (S.any && Math.random() < S.any) return { moves: [any(left)] };
      if (!S.deal || !two) return { moves: [opening(all[0])] };
      let best = null, most = -Infinity; const tried = new Set(); for (const c of all) { const k = `${c.n}${c.loop ? 'o' : c.ends.some(x => x >= 0) ? 'm' + c.box : ''}`; if (tried.has(k)) continue; tried.add(k); const v = give(c, () => safes().length ? exact() : -control(pieces())); if (v > most) { most = v; best = c; } }
      return { moves: [opening(best)], score: most };
    }
    const opening = c => c.n === 2 && !c.loop ? P.sides[c.box].find(e => !L[e] && P.beside[e].every(b => open[b] === 2) && P.beside[e].length === 2) ?? c.line : c.line; // the middle of two, so they can't be handed back
    return { SIZES, plan, start, made, think, LEVELS };
  };
  return Thinking(engine);
})();
