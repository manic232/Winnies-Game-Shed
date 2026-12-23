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
        let c = ez < ex ? push(B.side, Math.sign(z), ez) : null; if (!c || c.k2 < 0.08) c = push(B.out, Math.sign(x) || 1, ex); if (c.k2 > 1e-5) mine.push(c); // never by way of its ends: in a tight row they touch right at the top, and would hold each other up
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
        if (Math.abs(b.lean) > FLOOR) { b.lean = Math.sign(b.lean) * FLOOR; if (Math.abs(b.spin) > 3) knock(Math.min(1, Math.abs(b.spin) / 30) * 0.8, b.x, true); b.spin *= Math.abs(b.spin) > 3 ? -0.12 : 0; }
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
  let on = false, list = [], state = 'build', hand = null, over = -1, back = null, spoke = '', loop = 0; // state: 'build', 'fall' while they're going over, or 'done'

  const pose = b => { const { up, out, side, mid } = Topple.solid(b), m = [side, out, up]; // as a turn of the domino, which is made lying down
    const t = m[0][0] + m[1][1] + m[2][2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4]; }
    else { const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(Math.max(0, 1 + m[i][i] - m[j][j] - m[k][k])) * 2; q = [0, 0, 0, (m[j][k] - m[k][j]) / s]; q[i] = s / 4; q[j] = (m[i][j] + m[j][i]) / s; q[k] = (m[i][k] + m[k][i]) / s; }
    return { p: [mid[0], TABLE_Y + mid[1] + (b.up || 0), mid[2]], q }; };
  const draw = () => Table3D.setPieces(list.map((b, i) => Object.assign(b.view, pose(b), { glow: state === 'build' ? i === over ? 0.35 : i === 0 ? 1.1 : 0 : 0 })));
  const click = (power, x) => Sound.piece(LOOKS.bones[look.bones].sound, LOOKS.table[look.table].sound, power, x);
  let made = 0; const add = (x, z, turn) => { const b = Topple.stand(x, z, turn); if (list.length >= MOST || !fits(b)) return null; b.id = ++made; b.view = { side: 'bones', tile: (made * 11) % 28, seed: made % 23 + 1, over: true }; list.push(b); click(0.28, x); return b; };
  const fits = (b, but) => Math.abs(b.x) < 8.5 && b.z > -4.8 && b.z < 4.6 && !list.some(o => o !== but && Topple.overlap(o, b));

  function tell() {
    const n = list.length, fell = list.filter(Topple.down).length;
    $('status').textContent = spoke || (state === 'fall' ? 'There they go…' : state === 'done' ? fell === n ? n > 1 ? `All ${n} fell!` : 'Down it goes. Try it with a few more.' : `${fell} of ${n} fell. Stand them up again and close the gap.`
      : !n ? 'Drag across the table to stand dominoes in a line, or click to put down one at a time.' : `${n} ${n === 1 ? 'domino' : 'dominoes'}. Drag one to move it, turn it with the mouse wheel, or right-click to take it away.`);
    $('fxTopple').hidden = state !== 'build'; $('fxTopple').disabled = !n; $('fxStand').hidden = state !== 'done'; $('fxClear').disabled = !n || state === 'fall'; app.fits();
  }

  // ---- putting them out ----
  const spot = e => Table3D.fromScreen(e.clientX, e.clientY, TABLE_Y);
  function under(e) { // the one you're pointing at: the first that a line from the eye goes through
    for (let y = BONE.l; y >= 0; y -= 0.08) { const [x, z] = Table3D.fromScreen(e.clientX, e.clientY, TABLE_Y + y), i = list.findIndex(b => { const s = Math.sin(b.turn), c = Math.cos(b.turn), dx = x - b.x, dz = z - b.z; return Math.abs(dx * s + dz * c) < BONE.h / 2 + 0.05 && Math.abs(dx * c - dz * s) < BONE.w / 2 + 0.04; }); if (i >= 0) return i; } return -1;
  }
  function point(i) { if (over !== i) { over = i; table.style.cursor = i >= 0 ? 'grab' : ''; draw(); } }
  table.addEventListener('pointerdown', e => {
    if (!on || state !== 'build' || e.button) return; const i = under(e), [x, z] = spot(e); table.setPointerCapture(e.pointerId); spoke = '';
    hand = i >= 0 ? { b: list[i], dx: list[i].x - x, dz: list[i].z - z } : { from: [x, z], last: null };
  });
  table.addEventListener('pointermove', e => {
    if (!on || state !== 'build') return; if (!hand) return point(under(e)); const [x, z] = spot(e);
    if (hand.b) { const b = hand.b, to = { ...b, x: x + hand.dx, z: z + hand.dz }; if (!hand.moved && Math.hypot(to.x - b.x, to.z - b.z) < 0.08) return; hand.moved = true; b.up = 0.12; if (fits(to, b)) { b.x = to.x; b.z = to.z; } return draw(); }
    for (let n = 0; n < 40; n++) { // another each time you've gone far enough, all facing along the line
      const [a, c] = hand.from, d = Math.hypot(x - a, z - c); if (d < SPACE) break; const turn = Math.atan2(x - a, z - c), next = [a + (x - a) / d * SPACE, c + (z - c) / d * SPACE];
      if (!hand.line) { hand.line = true; hand.last = add(a, c, turn); }
      else if (hand.last) { const off = Math.atan2(Math.sin(turn - hand.last.turn), Math.cos(turn - hand.last.turn)), was = hand.last.turn; hand.last.turn += off / 2; if (!fits(hand.last, hand.last)) hand.last.turn = was; } // the one at a bend faces halfway
      hand.last = add(...next, turn); hand.from = next;
    }
    if (list.length >= MOST) spoke = 'That’s all the dominoes there are!'; draw(); tell();
  });
  function drop(e) {
    if (!hand) return; const h = hand; hand = null; if (h.b) { h.b.up = 0; if (h.moved) click(0.3, h.b.x); }
    else if (!h.line && e) { const near = list.at(-1), far = near && Math.hypot(h.from[0] - near.x, h.from[1] - near.z); add(...h.from, near && far < 2.5 ? Math.atan2(h.from[0] - near.x, h.from[1] - near.z) : Math.PI / 2); }
    draw(); tell();
  }
  table.addEventListener('pointerup', drop); table.addEventListener('pointercancel', () => drop()); table.addEventListener('pointerleave', () => { if (on && !hand) point(-1); });
  table.addEventListener('wheel', e => { if (!on || state !== 'build') return; const b = hand?.b || list[under(e)]; if (!b) return; const to = { ...b, turn: b.turn + Math.sign(e.deltaY) * 0.15 }; if (fits(to, b)) { b.turn = to.turn; draw(); } }, { passive: true });
  table.addEventListener('contextmenu', e => { if (!on) return; e.preventDefault(); if (state !== 'build') return; const i = under(e); if (i >= 0) { hand = null; over = -1; click(0.2, list[i].x); list.splice(i, 1); draw(); tell(); } });

  // ---- and knocking them down ----
  function topple() {
    if (state !== 'build' || !list.length) return; state = 'fall'; over = -1; table.style.cursor = ''; spoke = ''; tell(); const [a, b] = list, mine = ++loop; for (const d of list) { d.lean = d.spin = 0; d.up = 0; }
    const way = b && Math.sin(a.turn) * (b.x - a.x) + Math.cos(a.turn) * (b.z - a.z) < 0 ? -1 : 1; let heard = 0, then = performance.now(), owed = 0;
    const game = Topple.run(list, way, (power, x, floor) => { const now = performance.now(); if (now - heard < 14) return; heard = now; click((floor ? 0.12 : 0.16) + 0.5 * power, x); });
    const frame = now => {
      if (mine !== loop) return; owed += Math.min(0.05, (now - then) / 1000) * SPEED; then = now; let done = false; if (document.querySelector('dialog[open]')) owed = 0;
      const until = now + 14; while (owed > game.DT && !done) { done = game.step(); owed -= game.DT; if (performance.now() > until) owed = 0; } // a slow PC sees it in slow motion
      draw(); if (!done) return requestAnimationFrame(frame); state = 'done'; tell(); if (list.length >= 28 && list.every(Topple.down)) { Sound.win(); confetti(160); }
    }; requestAnimationFrame(frame);
  }
  async function standUp() {
    if (state !== 'done') return; const mine = ++loop, from = list.map(b => b.lean), n = list.length; state = 'up'; tell(); $('fxStand').hidden = true;
    await Table3D.animate(calm.matches ? 60 : 900, t => { if (mine !== loop) return; list.forEach((b, i) => { const u = Math.max(0, Math.min(1, t * 1.8 - (1 - i / n) * 0.8)); b.spin = 0; b.lean = from[i] * (1 - u * u * (3 - 2 * u)); }); draw(); });
    if (mine !== loop) return; for (const b of list) b.lean = 0; state = 'build'; click(0.3, 0); draw(); tell();
  }
  $('fxTopple').onclick = topple; $('fxStand').onclick = standUp; $('fxBack').onclick = () => leave();
  $('fxClear').onclick = () => { loop++; list = []; state = 'build'; spoke = ''; over = -1; draw(); tell(); };
  addEventListener('keydown', e => { if (on && e.key === 'Escape' && !document.querySelector('dialog[open]')) leave(); });

  function enter(then) {
    on = true; back = then; root.dataset.effect = 'on'; $('gameTitle').textContent = 'The Domino effect'; wide = Table3D.wide; Table3D.setWide(false); loop++; hand = null; if (state !== 'build') { state = 'build'; for (const b of list) b.lean = b.spin = 0; }
    Table3D.setBones({ wide: 8.65, slots: [] }); spoke = ''; tell(); app.layout(); draw();
  }
  let wide = false; // whether the game was being seen from further back
  function off() { if (!on) return; on = false; Table3D.setWide(wide); loop++; hand = null; table.style.cursor = ''; delete root.dataset.effect; } // whatever comes next puts its own things out
  function leave() { const then = back; off(); $('gameTitle').textContent = 'Dominoes'; then(); app.layout(); }
  return { enter, off, get on() { return on; }, get list() { return list; }, get state() { return state; } };
};
