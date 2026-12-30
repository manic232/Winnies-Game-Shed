// Standing dominoes up in lines and knocking them over. Each one is a block that can only tip about its bottom edge, forwards or
// backwards, so all there is to work out is how far it's leaning and how fast. They push each other where they touch.
const Topple = (() => {
  const { w: W, l: L, h: H } = BONE, INERTIA = (L * L + H * H) / 3, G = 262, DT = 1 / 960, FLOOR = Math.PI / 2; // gravity, as it is for real dominoes 48 mm long
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // at: [x, z] on the table; turn: which way it faces; lean: 0 standing up, to a quarter turn either way; spin: how fast that's changing
  const stand = (x, z, turn) => ({ x, z, turn, lean: 0, spin: 0 });
  function solid(b) { // where it is now: the directions across it, through it and up it, the edge it's tipping on and its middle
    const n = [Math.sin(b.turn), 0, Math.cos(b.turn)], c = Math.cos(b.lean), s = Math.sin(b.lean), way = (b.lean || b.spin) < 0 ? -1 : 1, up = [n[0] * s, c, n[2] * s], out = [n[0] * c, -s, n[2] * c], side = [-n[2], 0, n[0]];
    const edge = [b.x + n[0] * way * H / 2, 0, b.z + n[2] * way * H / 2]; return { up, out, side, way, edge, mid: edge.map((v, i) => v + up[i] * L / 2 - out[i] * way * H / 2) };
  }
  function overlap(a, b, room = 0.05) { // whether two would be standing in the same place
    const axes = [a, b].flatMap(o => [[Math.sin(o.turn), Math.cos(o.turn), H], [Math.cos(o.turn), -Math.sin(o.turn), W]]), dx = b.x - a.x, dz = b.z - a.z;
    return axes.every(([x, z], k) => Math.abs(dx * x + dz * z) < axes.reduce((t, [u, v, size]) => t + Math.abs(u * x + v * z) * size / 2, room));
  }
  const PUSH = 1.35 * Math.sqrt(G * (Math.hypot(L, H) - L) / INERTIA); // as fast as a finger has to tip one for it to go over

  // `most` is how far it can go each way, backwards and then forwards, if there's something for it to land on before it gets to the table.
  // Everything that happens once the first is pushed over, `way` being 1 for forwards or -1. `knock(power, x)` is called whenever one hits something.
  function run(list, way, knock) {
    const pairs = []; list.forEach((a, i) => list.forEach((b, j) => { if (i !== j && Math.hypot(a.x - b.x, a.z - b.z) < 2 * L + H) pairs.push([a, b]); }));
    let still = 0, time = 0, last = 0; // last: when one last hit another
    const met = new Set(), shape = new Map();
    // Where the edges of `a` have got into `b`: along its top and down its two long sides, on both faces.
    const EDGES = []; for (const d of [-H / 2, H / 2]) { for (let k = -2; k < 3; k++) EDGES.push([k * W / 4, L / 2, d]); for (const s of [-W / 2, W / 2]) for (let k = 0; k < 6; k++) EDGES.push([s, L * (k / 6 - 0.42), d]); }
    const apart = (r, A, B) => Math.abs(dot(r, B.out)) > H / 2 + H / 2 * Math.abs(dot(A.out, B.out)) + L / 2 * Math.abs(dot(A.up, B.out)) + W / 2 * Math.abs(dot(A.side, B.out)) || Math.abs(dot(r, B.side)) > W / 2 + H / 2 * Math.abs(dot(A.out, B.side)) + L / 2 * Math.abs(dot(A.up, B.side)) + W / 2 * Math.abs(dot(A.side, B.side)) || Math.abs(dot(r, B.up)) > L / 2 + H / 2 * Math.abs(dot(A.out, B.up)) + L / 2 * Math.abs(dot(A.up, B.up)) + W / 2 * Math.abs(dot(A.side, B.up));
    function touching(a, b, out) {
      const A = shape.get(a), B = shape.get(b), gap = [A.mid[0] - B.mid[0], A.mid[1] - B.mid[1], A.mid[2] - B.mid[2]]; if (apart(gap, A, B) || apart(gap, B, A)) return; const mine = [];
      for (const [s, u, d] of EDGES) {
        const r = [0, 1, 2].map(i => gap[i] + A.side[i] * s + A.up[i] * u + A.out[i] * d), x = dot(r, B.out), y = dot(r, B.up), z = dot(r, B.side), ex = H / 2 - Math.abs(x), ey = L / 2 - Math.abs(y), ez = W / 2 - Math.abs(z);
        if (ex < 0 || ey < 0 || ez < 0) continue; const p = r.map((v, i) => v + B.mid[i]);
        const push = (axis, way, deep) => { // how hard it is for them to get out of each other's way like this, as they can only tip
          const n = axis.map(v => v * way), turns = S => { const q = p.map((v, i) => v - S.edge[i]), up = dot(q, S.up), o = dot(q, S.out); return dot(S.out, n) * up - dot(S.up, n) * o; }, ja = turns(A), jb = -turns(B); return { a, b, ja, jb, k2: (ja * ja + jb * jb) / INERTIA, deep, sum: 0 };
        };
        // One always pushes the other on its face, as that's the only way they tip. Pushing on its narrow side, where they catch at a bend, would hold them both up, and pushing
        // by way of its ends would too: in a tight row they touch right at the top.
        const c = push(B.out, Math.sign(x) || 1, ex); if (c.k2 > 1e-5) mine.push(c);
      }
      if (mine.length > 5) mine.sort((c, d) => d.deep - c.deep).length = 5; out.push(...mine);
    }
    function step() {
      const first = list[0], finger = () => { if (time < 1.5 && first.lean * way < 0.45) first.spin = way * Math.max(PUSH, first.spin * way); }; finger(); // it stays on the first one until that's well on its way, however close together they are
      for (const b of list) { // gravity holds it up until its middle is past the edge, and then pulls it over
        if (b.lean || b.spin) { const side = (b.lean || b.spin) < 0 ? -1 : 1, s = Math.abs(b.lean); b.spin += side * G * (L / 2 * Math.sin(s) - H / 2 * Math.cos(s)) / INERTIA * DT; b.spin *= 1 - 0.5 * DT; }
        shape.set(b, solid(b));
      }
      const all = [], held = new Set(); for (const [a, b] of pairs) if (a.spin || b.spin || a.lean || b.lean) touching(a, b, all);
      for (const c of all) { const v = -(c.ja * c.a.spin + c.jb * c.b.spin), key = c.a.id * 1000 + c.b.id; if (v > 1.2 && !met.has(key)) { met.add(key); last = time; knock(Math.min(1, v / 26), c.b.x); } }
      for (const c of all) { held.add(c.a); held.add(c.b); }
      for (let i = 0; i < 12; i++) for (const c of all) { const want = Math.min(6, Math.max(0, c.deep - 0.004) * 60), was = c.sum; c.sum = Math.max(0, was + (want - c.ja * c.a.spin - c.jb * c.b.spin) / c.k2); const by = (c.sum - was) / INERTIA; c.a.spin += c.ja * by; c.b.spin += c.jb * by; }
      finger(); let quick = 0;
      for (const b of list) {
        if (held.has(b) && time > last + (Math.abs(b.spin) < 1.5 ? 0.15 : 0.6)) b.spin *= 0.9; // leaning on each other, they soon come to rest
        const was = b.lean; b.lean += b.spin * DT; if (was * b.lean < 0 || !was && Math.abs(b.spin) < 0.25) { b.lean = 0; b.spin = Math.abs(b.spin) < 0.6 ? 0 : b.spin * -0.2; } // rocked back onto its foot
        const most = b.most?.[b.lean > 0 ? 1 : 0] ?? FLOOR; if (Math.abs(b.lean) > most) { b.lean = Math.sign(b.lean) * most; if (Math.abs(b.spin) > 3) knock(Math.min(1, Math.abs(b.spin) / 30) * 0.8, b.x, true); b.spin *= Math.abs(b.spin) > 3 ? -0.12 : 0; }
        quick = Math.max(quick, Math.abs(b.spin));
      }
      time += DT; still = quick < 0.35 ? still + DT : 0; return still > 0.12 || time > last + 2.5 && quick < 4 || time > 30;
    }
    return { step, DT };
  }
  return { stand, solid, overlap, run, down: b => Math.abs(b.lean) > 0.35 };
})();

const DominoEffect = app => {
  const { $, look, calm, confetti } = app, SPACE = 0.62, MOST = 160, SPEED = 0.55, root = document.documentElement, table = $('table'); // SPEED: a little slower than real life, or it'd be over too soon
  let on = false, list = [], first = null, end = null, just = null, state = 'build', hand = null, held = null, facing = Math.PI / 2, over = -1, back = null, spoke = '', loop = 0; // just: the last one you put down, while you're still near it; first: the one at the start of the line; end: the last one, while you're pointing at its button; state: 'build', 'fall' while they're going over, 'done', or 'swap' while they're coming or going

  const pose = b => { const { up, out, side, mid } = Topple.solid(b), m = [side, out, up]; // as a turn of the domino, which is made lying down
    const t = m[0][0] + m[1][1] + m[2][2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4]; }
    else { const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(Math.max(0, 1 + m[i][i] - m[j][j] - m[k][k])) * 2; q = [0, 0, 0, (m[j][k] - m[k][j]) / s]; q[i] = s / 4; q[j] = (m[i][j] + m[j][i]) / s; q[k] = (m[i][k] + m[k][i]) / s; }
    return { p: [mid[0], TABLE_Y + mid[1] + (b.up || 0), mid[2]], q }; };
  // held: the next one, in your hand over wherever you're pointing, facing the way it'll be put down. It's higher up over the mug, the cradle and the edge of the table, but it stays where it is among the other dominoes.
  const look_ = n => ({ side: 'bones', tile: (n * 11) % 28, seed: n % 23 + 1, over: true });
  const draw = () => { const l = list.map((b, i) => Object.assign(b.view, pose(b), { glow: state === 'build' ? i === over ? 0.35 : b === (end ?? first) ? 1.1 : 0 : 0 })); if (held && state === 'build') l.push({ ...look_(made + 1), ...pose({ ...Topple.stand(held.x, held.z, held.turn), up: held.up }), glow: 0 }); Table3D.setPieces(l); };
  function hold(x, z, turn = facing) { const b = Topple.stand(x, z, turn); held = list.length < MOST && Shed.clothAt(x, z) !== 'edge' ? { x, z, turn, up: foot(b).every(([x, z]) => !Shed.clothAt(x, z)) ? 0.22 : 0.95 } : null; }
  const click = (power, x) => Sound.piece(LOOKS.bones[look.bones].sound, LOOKS.table[look.table].sound, power, x);
  let made = 0; const add = (x, z, turn) => { const b = Topple.stand(x, z, turn); if (list.length >= MOST || !fits(b)) return null; b.id = b.seq = ++made; b.view = look_(made); facing = turn; list.push(b); just = b; first ??= b; click(0.28, x); return b; };
  const foot = b => { const s = Math.sin(b.turn), c = Math.cos(b.turn); return [-1, 0, 1].flatMap(i => [-1, 1].map(j => [b.x + c * i * (BONE.w / 2 + 0.04) + s * j * (BONE.h / 2 + 0.04), b.z - s * i * (BONE.w / 2 + 0.04) + c * j * (BONE.h / 2 + 0.04)])); };
  function stops(b) { // how far over it can go each way before it lands on the table's edging, or against the mug or the cradle
    const s = Math.sin(b.turn), c = Math.cos(b.turn), LIP = (CARDTABLE.rim - CARDTABLE.cloth) * CARDTABLE.K; return [-1, 1].map(way => { let most = Math.PI / 2; for (const i of [-0.45, 0, 0.45]) for (let d = 0.05; d < BONE.l; d += 0.05) { const e = way * (BONE.h / 2 + d), on_ = Shed.clothAt(b.x + s * e + c * i * BONE.w, b.z + c * e - s * i * BONE.w); if (on_) { most = Math.min(most, on_ === 'edge' ? Math.PI / 2 - Math.atan(LIP / d) : Math.asin(d / BONE.l)); break; } } return most; });
  }
  const fits = (b, but) => foot(b).every(([x, z]) => !Shed.clothAt(x, z)) && !list.some(o => o !== but && Topple.overlap(o, b));

  // ---- which one's at the start ---- `seq` is the order they're in. One put down in front of the first comes before it.
  const REACHES = BONE.l * 1.05, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function lineOf(from, all = list) { // everything that `from` is in a line with, as the shortest way of joining them up: who's next to whom
    const next = new Map([[from, []]]), left = new Map(all.filter(b => b !== from).map(b => [b, [far(from, b), from]]));
    while (left.size) { let b = null, d = REACHES; for (const [o, [e]] of left) if (e < d) { b = o; d = e; } if (!b) break; const to = left.get(b)[1]; next.get(to).push(b); next.set(b, [to]); left.delete(b); for (const [o, was] of left) { const e = far(b, o); if (e < was[0]) left.set(o, [e, b]); } }
    return next;
  }
  function startOf(next) { // the end that most of them follow on from. A ring starts with whichever went down first
    const all = [...next.keys()], oldest = all.reduce((a, b) => b.seq < a.seq ? b : a), tips = all.filter(b => next.get(b).length === 1); if (tips.length < 2 || tips.length === 2 && all.length > 4 && far(...tips) < REACHES) return oldest;
    const follows = tip => { let n = 0; const go = [[tip, null]]; while (go.length) { const [b, from] = go.pop(); for (const o of next.get(b)) if (o !== from) { n += o.seq > b.seq ? 1 : -1; go.push([o, b]); } } return n; };
    return tips.map(b => [follows(b), b]).sort((a, b) => b[0] - a[0] || a[1].seq - b[1].seq)[0][1];
  }
  function lastOf() { // the other end from the first, along the line. A ring's last is whichever went down last
    const next = lineOf(first), far_ = [], go = [[first, null, 0]]; while (go.length) { const [b, from, n] = go.pop(); far_.push([b, n]); for (const o of next.get(b)) if (o !== from) go.push([o, b, n + 1]); }
    const newest = far_.reduce((a, b) => b[0].seq > a[0].seq ? b : a)[0], tips = far_.filter(([b, n]) => n && next.get(b).length === 1); return tips.length ? tips.reduce((a, b) => b[1] > a[1] ? b : a)[0] : newest;
  }
  const leftOf = (a, b) => b.x - a.x > Math.abs(b.z - a.z); // with only two to go by, a line starts on the left
  function inFront(b) { // it's been put down by itself: does it go before the others?
    const rest = list.filter(o => o !== b), near = rest.reduce((a, o) => !a || far(o, b) < far(a, b) ? o : a, null); if (!near || far(near, b) > REACHES) return; const next = lineOf(near, rest), start = startOf(next), second = next.get(start)[0];
    if (near !== start || !second || far(b, second) < far(b, start) || far(b, second) < far(start, second)) return; const least = () => Math.min(...list.map(o => o.seq)) - 1;
    if (next.size === 2 && leftOf(second, start)) { second.seq = least(); b.seq = ++made; } // the second one was in front of the first, and this goes on from there
    else b.seq = least();
  }
  function sortOut() { if (!list.length) { first = null; return; } const next = lineOf(list.reduce((a, b) => b.seq < a.seq ? b : a)); first = startOf(next); if (next.size === 2) { const o = next.get(first)[0]; if (leftOf(o, first)) first = o; } }

  function tell() {
    const n = list.length, fell = list.filter(Topple.down).length;
    $('status').textContent = spoke || (state === 'fall' ? 'There they go…' : state === 'done' ? fell === n ? n > 1 ? `All ${n} fell!` : 'Down it goes. Try it with a few more.' : `${fell} of ${n} fell. Stand them up again and close the gap.`
      : !n ? 'Click to stand a domino up, or drag to lay a line of them. The mouse wheel turns the one in your hand.' : `${n} ${n === 1 ? 'domino' : 'dominoes'}. The mouse wheel turns the one in your hand, or one you point at. Drag one to move it, or right-click to take it away.`);
    $('fxTopple').hidden = state !== 'build'; $('fxTopple').disabled = !n; $('fxLast').hidden = state !== 'build'; $('fxLast').disabled = n < 2; $('fxStand').hidden = state !== 'done'; $('fxClear').disabled = !n || state === 'fall' || state === 'swap'; $('fxBack').disabled = state === 'swap'; app.fits();
  }

  // ---- putting them out ----
  const spot = e => Table3D.fromScreen(e.clientX, e.clientY, TABLE_Y);
  // Going on from the one you've just put down, the next one's place may be behind it, so only its foot counts then, or the one in your hand would vanish and turn up again further on. That's until you've been well away from it.
  const goingOn = e => { if (!just) return false; if (e.pointerType === 'touch' || !list.includes(just)) { just = null; return false; } const [x, z] = spot(e); if (Math.hypot(x - just.x, z - just.z) > 2) just = null; return !!just; };
  function under(e, all = !goingOn(e)) { // the one you're pointing at: the first that a line from the eye goes through
    for (let y = all ? BONE.l : 0; y >= 0; y -= 0.08) { const [x, z] = Table3D.fromScreen(e.clientX, e.clientY, TABLE_Y + y), i = list.findIndex(b => { const s = Math.sin(b.turn), c = Math.cos(b.turn), dx = x - b.x, dz = z - b.z; return Math.abs(dx * s + dz * c) < BONE.h / 2 + 0.05 && Math.abs(dx * c - dz * s) < BONE.w / 2 + 0.04; }); if (i >= 0) return i; } return -1;
  }
  function point(i, at) { const had = held; held = null; if (i < 0 && at) hold(...at); if (over !== i) { over = i; table.style.cursor = ''; } else if (!had && !held) return; draw(); } // at: where you're pointing on the table
  table.addEventListener('pointerdown', e => {
    if (!on || state !== 'build' || e.button) return; const i = under(e), [x, z] = spot(e); table.setPointerCapture(e.pointerId); spoke = ''; if (i >= 0) held = null; else hold(x, z);
    hand = i >= 0 ? { b: list[i], dx: list[i].x - x, dz: list[i].z - z } : { from: [x, z], last: null };
  });
  table.addEventListener('pointermove', e => {
    if (!on || state !== 'build') return; if (!hand) return point(under(e), e.pointerType !== 'touch' && spot(e)); const [x, z] = spot(e);
    if (hand.b) { const b = hand.b, to = { ...b, x: x + hand.dx, z: z + hand.dz }; if (!hand.moved && Math.hypot(to.x - b.x, to.z - b.z) < 0.08) return; hand.moved = true; b.up = 0.12; if (fits(to, b)) { b.x = to.x; b.z = to.z; } return draw(); }
    for (let n = 0; n < 40; n++) { // another each time you've gone far enough, all facing along the line
      const [a, c] = hand.from, d = Math.hypot(x - a, z - c); if (d < SPACE) break; const turn = Math.atan2(x - a, z - c), next = [a + (x - a) / d * SPACE, c + (z - c) / d * SPACE];
      if (!hand.line) { hand.line = true; hand.last = add(a, c, turn); }
      else if (hand.last) { const off = Math.atan2(Math.sin(turn - hand.last.turn), Math.cos(turn - hand.last.turn)), was = hand.last.turn; hand.last.turn += off / 2; if (!fits(hand.last, hand.last)) hand.last.turn = was; } // the one at a bend faces halfway
      hand.last = add(...next, turn); hand.from = next;
    }
    const last = hand.last; if (!hand.line) hold(x, z); else { hold(x, z, last && Math.hypot(x - last.x, z - last.z) > 0.1 ? Math.atan2(x - last.x, z - last.z) : facing); if (held && !fits(Topple.stand(held.x, held.z, held.turn))) held = null; } // the next one in the line, once there's room for it
    if (list.length >= MOST) spoke = 'That’s all the dominoes there are!'; sortOut(); draw(); tell();
  });
  function drop(e) {
    if (!hand) return; const h = hand; hand = null; if (h.b) { h.b.up = 0; if (h.moved) { click(0.3, h.b.x); if (list.length > 1) { h.b.seq = ++made; inFront(h.b); } } }
    else if (!h.line && e) { const b = add(...h.from, facing); if (b) { inFront(b); b.up = 0.22; const mine = b.set = {}; Table3D.animate(calm.matches ? 1 : 90, t => { if (!on || b.set !== mine || hand?.b === b || state !== 'build') return; b.up = 0.22 * (1 - t * t); draw(); }); } }
    held = null; if (e && e.pointerType !== 'touch') { over = under(e); if (over < 0) hold(...spot(e)); } sortOut(); draw(); tell();
  }
  table.addEventListener('pointerup', drop); table.addEventListener('pointercancel', () => drop()); table.addEventListener('pointerleave', () => { if (on && !hand) point(-1); });
  table.addEventListener('wheel', e => { if (!on || state !== 'build') return; e.turning = true; /* so it doesn't zoom as well */ const b = hand?.b || !hand && list[under(e)]; if (!b) { if (held && !hand?.line) { facing = held.turn + Math.sign(e.deltaY) * 0.15; hold(held.x, held.z); draw(); } return; } const to = { ...b, turn: b.turn + Math.sign(e.deltaY) * 0.15 }; if (fits(to, b)) { b.turn = facing = to.turn; draw(); } }, { passive: true });
  table.addEventListener('contextmenu', e => { if (!on) return; e.preventDefault(); if (state !== 'build') return; const i = under(e, true); if (i >= 0) { hand = null; over = -1; click(0.2, list[i].x); list.splice(i, 1); hold(...spot(e)); sortOut(); draw(); tell(); } });

  // ---- and knocking them down ----
  function topple(from = first) { // from: the one that's pushed, at either end of the line
    if (state !== 'build' || !list.length) return; state = 'fall'; end = null; over = -1; held = null; table.style.cursor = ''; spoke = ''; tell(); const a = from, b = lineOf(a).get(a)[0], mine = ++loop; for (const d of list) { d.lean = d.spin = 0; d.up = 0; d.most = stops(d); }
    const way = b && Math.sin(a.turn) * (b.x - a.x) + Math.cos(a.turn) * (b.z - a.z) < 0 ? -1 : 1; let heard = 0, then = performance.now(), owed = 0;
    const game = Topple.run([a, ...list.filter(d => d !== a)], way, (power, x, floor) => { const now = performance.now(); if (now - heard < 14) return; heard = now; click((floor ? 0.12 : 0.16) + 0.5 * power, x); });
    const frame = now => {
      if (mine !== loop) return; owed += Math.min(0.05, (now - then) / 1000) * SPEED; then = now; let done = false; if (document.querySelector('dialog[open]')) owed = 0;
      const until = now + 14; while (owed > game.DT && !done) { done = game.step(); owed -= game.DT; if (performance.now() > until) owed = 0; } // a slow PC sees it in slow motion
      draw(); if (!done) return requestAnimationFrame(frame); state = 'done'; tell(); if (list.length >= 28 && list.every(Topple.down)) { Sound.win(); confetti(160); }
    }; requestAnimationFrame(frame);
  }
  async function standUp() {
    if (state !== 'done') return; const mine = ++loop; list.sort((a, b) => a.seq - b.seq); const from = list.map(b => b.lean), n = list.length; state = 'up'; tell(); $('fxStand').hidden = true;
    await Table3D.animate(calm.matches ? 60 : 900, t => { if (mine !== loop) return; list.forEach((b, i) => { const u = Math.max(0, Math.min(1, t * 1.8 - (1 - i / n) * 0.8)); b.spin = 0; b.lean = from[i] * (1 - u * u * (3 - 2 * u)); }); draw(); });
    if (mine !== loop) return; for (const b of list) b.lean = 0; state = 'build'; click(0.3, 0); draw(); tell();
  }
  $('fxTopple').onclick = () => topple(); $('fxLast').onclick = () => { if (first) topple(lastOf()); };
  const show = yes => { const was = end; end = yes && on && state === 'build' && list.length > 1 ? lastOf() : null; if (end !== was && on && state === 'build') draw(); }; // it lights up, so you know which one it means
  for (const [e, yes] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) $('fxLast').addEventListener(e, () => show(yes));
  $('fxStand').onclick = standUp; $('fxBack').onclick = () => leave();
  $('fxClear').onclick = () => { loop++; list = []; first = held = null; facing = Math.PI / 2; state = 'build'; spoke = ''; over = -1; draw(); tell(); };
  addEventListener('keydown', e => { if (on && state !== 'swap' && e.key === 'Escape' && !document.querySelector('dialog[open]')) leave(); });

  // ---- to and from the game ---- Both use the same dominoes: those that are wanted go straight to their new places, and the rest are gathered up by whoever's playing.
  const aside = (v, i) => { const p = [v.p[0] * 0.7, 3 + i % 5 * 0.3, 10]; while (p[2] < 40 && Table3D.toScreen([p[0], p[1], p[2] - 2])[1] < innerHeight) p[2] += 1; return { p, q: v.q }; }; // just out of sight, on our side of the table
  async function swap(from, to) { // both are lists of dominoes, with where they are
    const mine = ++loop; state = 'swap'; hand = held = null; over = -1; table.style.cursor = ''; tell(); const left = [...from], going = to.map((b, i) => { const k = left.findIndex(a => a.tile === b.tile); return { ...b, glow: 0, a: k >= 0 ? left.splice(k, 1)[0] : aside(b, i), b, hop: k >= 0 ? 0.9 : 0 }; }); left.forEach((a, i) => going.push({ ...a, glow: 0, a, b: aside(a, i), hop: 0 }));
    const order = going.map((g, i) => [g, i * 7 % going.length / Math.max(1, going.length)]), ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }; let clicks = 0;
    if (order.length) await Table3D.animate(calm.matches ? 60 : 720, t => { if (mine !== loop) return; for (const [g, late] of order) { const u = ease(t * 1.45 - late * 0.45); g.p = g.a.p.map((v, k) => v + (g.b.p[k] - v) * u + (k === 1 ? Math.sin(u * Math.PI) * g.hop : 0)); g.q = Q.slerp(g.a.q, g.b.q, u); } if (to.length && t > 0.55 + clicks * 0.09 && clicks < 4) { clicks++; click(0.12 + Math.random() * 0.12, (Math.random() - 0.5) * 8); } Table3D.setPieces(going); });
    return mine === loop;
  }
  // now: the game's dominoes as they are; then: puts the game back; back to: where they'll all be then.
  async function enter(now, to, then) {
    on = true; back = { to, then }; root.dataset.effect = 'on'; $('gameTitle').textContent = 'The Domino effect'; list = list.filter(b => { b.lean = b.spin = b.up = 0; return fits(b, b); }); Table3D.setBones({ slots: [] }); spoke = ''; app.layout();
    if (await swap(now, list.map(b => ({ ...b.view, ...pose(b) })))) { state = 'build'; sortOut(); draw(); tell(); }
  }
  function off() { if (!on) return; on = false; loop++; hand = held = null; state = 'build'; for (const b of list) b.lean = b.spin = b.up = 0; table.style.cursor = ''; delete root.dataset.effect; } // whatever comes next puts its own things out
  async function leave() { if (state === 'swap') return; const { to, then } = back; if (await swap(list.map(b => ({ ...b.view, ...pose(b) })), to())) { off(); $('gameTitle').textContent = 'Dominoes'; then(); app.layout(); } }
  return { enter, off, get on() { return on; }, get list() { return list; }, get held() { return held; }, get state() { return state; } };
};
