// The Newton's cradle on the table. Table3D draws it, and this works out how it moves and lets you pick up any of the balls:
// drag one out to the side and let go, and whatever's beyond it comes too. It has nothing to do with the game, so it never
// starts by itself.
const Cradle = (() => {
  // ---- how it swings ----
  // Five steel balls on strings, worked out in very short steps: they swing, and where they touch they push each other apart,
  // very hard and very briefly. Everything else follows from that, just as it does on a real one: as many come out at the far
  // side as went in, the ones in the middle give a little at every knock, and after a while all five sway together.
  const { ball: R, drop: L } = Props.CRADLE, N = 5, STEP = 0.0001, // seconds
    PULL = 68, // how hard they swing back: a full swing takes about 0.78 seconds
    STIFF = 6e6, LOSS = 0.003, AIR = 0.08, RUB = 0.030, REACH = 1.05; // LOSS: how much of a knock is lost. AIR and RUB: what slows them down in between. REACH: as far as one can be pulled out
  function make() {
    const a = new Float64Array(N), w = new Float64Array(N), push = new Float64Array(N), touching = [], size = Array.from({ length: N }, () => R * (0.9994 - Math.random() * 0.0016)); // no two are quite alike, so there's a hair's breadth between them
    let hand = null, knock = 0; // hand: { i, to }, the ball that's being held and where the pointer wants it; knock: the hardest since it was last asked
    function step() {
      push.fill(0);
      for (let i = 0; i < N - 1; i++) {
        const s1 = Math.sin(a[i]), c1 = Math.cos(a[i]), s2 = Math.sin(a[i + 1]), c2 = Math.cos(a[i + 1]), x = 2 * R + L * (s2 - s1), y = L * (c1 - c2), d = Math.hypot(x, y), deep = size[i] + size[i + 1] - d; if (deep <= 0) { touching[i] = false; continue; }
        const nx = x / d, ny = y / d, t1 = nx * c1 + ny * s1, t2 = nx * c2 + ny * s2, closing = L * (w[i] * t1 - w[i + 1] * t2); // how each one's own way of moving lies along the line between them
        if (!touching[i]) { touching[i] = true; if (closing > knock) knock = closing; }
        const soft = hand && (i >= hand.i ? hand.to > 0 : hand.to < 0) ? 0.25 : LOSS, f = Math.max(0, STIFF * deep * Math.sqrt(deep) * (1 + soft * closing)); push[i] -= f * t1; push[i + 1] += f * t2; // fingers take the bounce out of the ones they're holding
      }
      for (let i = 0; i < N; i++) {
        if (hand?.i === i) { w[i] = Math.max(-6, Math.min(6, (hand.to - a[i]) * 24)); a[i] += w[i] * STEP; continue; }
        const slow = hand ? 2.5 : AIR; w[i] += (-PULL * Math.sin(a[i]) + push[i] / L - slow * w[i]) * STEP; const rub = RUB * STEP; w[i] = Math.abs(w[i]) > rub ? w[i] - Math.sign(w[i]) * rub : 0; a[i] += w[i] * STEP; if (Math.abs(a[i]) > REACH) { a[i] = Math.sign(a[i]) * REACH; w[i] = 0; } // however hard it's flung
      }
    }
    return {
      a, go(s) { for (let n = Math.round(s / STEP); n > 0; n--) step(); }, hit() { const k = knock; knock = 0; return k; }, get hand() { return hand; },
      hold(i, to) { hand = { i, to: Math.max(-REACH, Math.min(REACH, to)) }; }, drop() { if (hand) w[hand.i] = Math.max(-1.5, Math.min(1.5, w[hand.i])); hand = null; },
      still() { return !hand && a.every((v, i) => Math.abs(v) < 0.0035 && Math.abs(w[i]) < 0.03); }, stop() { a.fill(0); w.fill(0); }
    };
  }

  // ---- the balls on the table ----
  const FULL = 13.5, balls = [], NAMES = ['first', 'second', 'middle', 'fourth', 'last']; // FULL: how fast a loud knock is. loud: how hard the last few were
  let app, it = null, held = null, last = 0, loud = 0, since = 1; // app: { at(i, angle): where a ball is in the window at that angle, and how big, or null, moved(): they've swung, clack(how loud) }
  function run() {
    it ??= make(); last = 0; if (it.going) return; it.going = true;
    Table3D.swinging(() => {
      const now = performance.now(), s = last ? Math.min(0.04, (now - last) / 1000) : 0.004; last = now; it.go(s);
      const k = it.hit(); since += s; loud *= Math.exp(-s / 0.9); if (k > 0.12 && k > loud * 0.45 && since > 0.07) { app.clack(Math.min(1, k / FULL)); loud = Math.max(loud, k); since = 0; } // a knock goes through all five in a moment, and it's one click. Little taps straight after it can't be heard
      const done = it.still(); if (done) { it.stop(); it.going = false; } Table3D.setBalls(it.a); app.moved(); place(); return !done;
    });
  }
  function init(box, to) {
    app = to;
    for (let i = 0; i < N; i++) {
      const b = Object.assign(document.createElement('button'), { type: 'button' }); b.setAttribute('aria-label', `Newton’s cradle, the ${NAMES[i]} ball`); balls.push(b); box.append(b);
      b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); b.setPointerCapture(e.pointerId); held = { i, id: e.pointerId }; b.classList.add('held'); pull(e); });
      b.addEventListener('pointermove', e => { if (held?.id === e.pointerId) pull(e); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { if (held?.id !== e.pointerId) return; held = null; b.classList.remove('held'); it?.drop(); });
      b.addEventListener('click', e => { if (e.detail) return; run(); const side = i < 2 ? -1 : 1; it.hold(i, side * 0.75); setTimeout(() => { if (!held) it.drop(); }, 420); }); // from the keyboard
    }
  }
  function pull(e) { // to wherever brings the ball nearest to the pointer. It doesn't jump when it's first taken hold of
    let near = 0, least = Infinity; for (let k = -44; k <= 44; k++) { const a = k / 44 * REACH, p = app.at(held.i, a); if (!p) return; const d = (p[0] - e.clientX) ** 2 + (p[1] - e.clientY) ** 2; if (d < least) { least = d; near = a; } }
    run(); held.off ??= it.a[held.i] - near; it.hold(held.i, near + held.off);
  }
  function place() { // puts the buttons over the balls, wherever they've got to
    balls.forEach((b, i) => { const p = app.at(i, it ? it.a[i] : 0); b.hidden = !p || p[0] < 0 || p[1] < 0 || p[0] > innerWidth || p[1] > innerHeight; if (b.hidden) return; b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; b.style.width = b.style.height = Math.max(18, p[2] * 2.05) + 'px'; });
  }
  return { init, place, make };
})();
