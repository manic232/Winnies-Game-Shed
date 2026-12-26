// The Newton's cradle on the table. Table3D draws it, and this works out how it moves and lets you pick up any of the balls:
// drag one out to the side and let go, and whatever's beyond it comes too. It has nothing to do with the game, so it never
// starts by itself.
const Cradle = (() => {
  // ---- how it swings ----
  // Matched to films of Michael's own cradle, one frame at a time, with one, two and three balls let go. Between knocks each
  // ball swings on its own string. A knock is passed along the row one ball at a time, so as many come out at the far side as
  // went in, and each knock loses a little: hardly anything from a hard one, and nearly all of a gentle one, so gentle ones
  // stick together. The balls hang very slightly too close and lean on each other, which slowly sets the middle ones swaying.
  // After about 25 seconds all five are swaying together, and they go on doing that for a good while.
  const L = 1.85, N = 5, STEP = 0.0005, // seconds
    // L: how long the strings are, in the units that the knocks were measured in
    PULL = 73.4, // how hard they swing back: a full swing takes about three quarters of a second
    AIR = 0.0567, DRAG = 0.0095, STICK = 0.75, LEAN = 0.0022, SPREAD = 0.034, REACH = 1.05; // AIR and DRAG: what slows them down in between. STICK: a knock gentler than this doesn't bounce. LEAN: how far each one is pushed from where it would hang by itself. SPREAD: how much a hard knock opens up the ones that stay together. REACH: as far as one can be pulled out
  function make() {
    const a = new Float64Array(N), w = new Float64Array(N), hang = Float64Array.from({ length: N }, (_, i) => (2 - i) * LEAN);
    let hand = null, knock = 0, wait = 0; // hand: { i, to }, the ball that's being held and where the pointer wants it; knock: the hardest since it was last asked
    const free = i => hand?.i === i ? 0 : 1, pulled = i => hand && (hand.to > 0 ? i >= hand.i : i <= hand.i); // one that's in your fingers can't be knocked out of them, and neither do the ones it's carrying bounce
    function step() {
      let big = 0; for (let i = 0; i < N; i++) big = Math.max(big, Math.abs(a[i]), Math.abs(w[i]) / 8.6);
      const slow = big < 0.04 ? 0.18 : AIR; // the last little sway fades a bit sooner than a real one's, which goes on for minutes
      for (let i = 0; i < N; i++) {
        w[i] = hand?.i === i ? Math.max(-6, Math.min(6, (hand.to - a[i]) * 24)) : w[i] - (PULL * Math.sin(a[i] - hang[i]) + (pulled(i) ? 2.5 : slow) * w[i] + DRAG * w[i] * Math.abs(w[i])) * STEP;
        a[i] += w[i] * STEP; if (Math.abs(a[i]) > REACH) { a[i] = Math.sign(a[i]) * REACH; w[i] = 0; } // however hard it's flung
      }
      let hard = 0; for (let pass = 0, hit = true; hit && pass < 12; pass++) { // along the row and back again, until nothing's pushing into anything
        hit = false;
        for (let j = 0; j < N - 1; j++) {
          const i = pass & 1 ? N - 2 - j : j, into = w[i] - w[i + 1]; if (a[i] < a[i + 1] - 1e-9 || into <= 1e-6) continue;
          const v = into * L, back = pulled(i) && pulled(i + 1) ? 0 : Math.sqrt(Math.max(0, 1 - (STICK / v) ** 2.5)), f = free(i), g = free(i + 1), give = (1 + back) * into / (f + g);
          if (v > hard) hard = v; w[i] -= f * give; w[i + 1] += g * give; hit = true;
        }
      }
      if (hard > knock) knock = hard; wait -= STEP;
      if (hard > 1 && wait <= 0 && !hand) { // the ones left touching each other come apart by a hair, evenly either way from their middle
        wait = 0.12; for (let i = 0, j; i < N; i = j + 1) { for (j = i; j < N - 1 && a[j + 1] - a[j] < 0.004 && Math.abs(w[j + 1] - w[j]) < hard * 0.1; j++); for (let k = i; k <= j; k++) w[k] += SPREAD * hard / L * (k - (i + j) / 2); }
      }
      for (let pass = hand ? 4 : 1; pass > 0; pass--) for (let i = 0; i < N - 1; i++) if (a[i] > a[i + 1]) { const f = free(i), g = free(i + 1), over = (a[i] - a[i + 1]) / (f + g); a[i] -= f * over; a[i + 1] += g * over; } // never inside each other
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
