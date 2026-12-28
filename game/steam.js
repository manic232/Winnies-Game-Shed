// A little steam coming off the mug of coffee on the card table. shed.js draws the mug, and says where it is in the picture
// whenever it draws the shed. The steam's on a layer of its own, behind whatever's on the table, so a game that stands in front of
// the mug stands in front of this too.
const Steam = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), WISPS = 3, STEPS = 34, WIDE = 0.34; // STEPS: how many puffs make up a wisp, which is enough for them to run together; WIDE: how far to each side of the mug it's drawn, in the table's own size
  let canvas, x, path = null, box = null, evening = 0, gloom = 0, going = false, then = 0;
  const puff = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64; for (const [t, a] of [[0, 1], [0.3, 0.68], [0.6, 0.24], [0.82, 0.05], [1, 0]]) g.addColorStop(t, `rgba(255, 255, 255, ${a})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })(); // stamped out at every size

  function init(before) { canvas = document.createElement('canvas'); canvas.id = 'steam'; canvas.hidden = true; canvas.setAttribute('aria-hidden', 'true'); canvas.style.cssText = 'position: absolute; pointer-events: none'; before.before(canvas); x = canvas.getContext('2d'); document.addEventListener('visibilitychange', wake); }
  // `at` is the way up from the coffee: places in the page, each with how big one of the table's units is there. `eve` is how dark it is outside, and `sight` the part of the page that's in the picture.
  function place(at, eve, sight, dark = 0) {
    if (!at || at.some(p => p[2] <= 0)) return hide();
    const l = Math.max(sight[0], Math.floor(Math.min(...at.map(p => p[0] - WIDE * p[2])))), r = Math.min(sight[2], Math.ceil(Math.max(...at.map(p => p[0] + WIDE * p[2])))), t = Math.max(sight[1], Math.floor(Math.min(...at.map(p => p[1] - 0.15 * p[2])))), b = Math.min(sight[3], Math.ceil(Math.max(...at.map(p => p[1] + 0.1 * p[2])))); if (r - l < 2 || b - t < 2) return hide();
    path = at; evening = eve; gloom = dark; const k = Math.min(1.5, devicePixelRatio * Shed.zoom), w = Math.round((r - l) * k), h = Math.round((b - t) * k); box = { l, t, k: w / (r - l) }; // it's too soft to need any more dots than that
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } Object.assign(canvas.style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: b - t + 'px' }); canvas.hidden = false; draw(calm.matches ? 40 : performance.now() / 1000); wake(); // it goes with the mug as we walk about
  }
  function hide() { path = null; if (canvas) canvas.hidden = true; }
  const seen = () => path && !document.hidden && canvas.offsetWidth > 0;
  function wake() { if (going || calm.matches || !seen()) return; going = true; requestAnimationFrame(step); }
  function step(now) { if (!seen()) { going = false; return; } if (now - then > 30) { then = now; draw(now / 1000); } requestAnimationFrame(step); } // it's slow, so it doesn't need drawing any more often than that

  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function draw(t) { // Where it all is only depends on the time, so there's nothing to keep. Each wisp curls as it goes up, spreads out and fades, and they come and go.
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); x.setTransform(box.k, 0, 0, box.k, -box.l * box.k, -box.t * box.k);
    for (let i = 0; i < WISPS; i++) {
      const own = i * 2.4, strong = 0.45 + 0.55 * smooth(-0.5, 0.9, Math.sin(t * (0.23 + 0.05 * i) + own * 1.9)), from = 0.055 * Math.sin(own + t * 0.11);
      for (let j = 0; j < STEPS; j++) {
        const u = (j + 0.5) / STEPS, v = u * (path.length - 1), n = Math.min(path.length - 2, Math.floor(v)), [px, py, s] = path[n].map((p, m) => p + (path[n + 1][m] - p) * (v - n));
        const sway = Math.pow(u, 1.15) * (0.085 * Math.sin(u * 5.2 - t * 0.95 + own) + 0.035 * Math.sin(u * 11 - t * 1.6 + own * 2.3)) - 0.05 * u * u, thick = 0.62 + 0.38 * Math.sin(u * 7 - t * 1.25 + own * 3.1), r = (0.030 + 0.078 * u) * s;
        const a = THICK * strong * thick * smooth(0, 0.20, u) * Math.pow(1 - u, 1.5); if (a < 0.002) continue; x.globalAlpha = a; x.drawImage(puff, px + (from * (1 - 0.6 * u) + sway) * s - r, py - r, 2 * r, 2 * r);
      }
    }
    x.globalAlpha = 1; if (gloom > 0) { x.globalCompositeOperation = 'destination-in'; x.fillStyle = `rgba(0, 0, 0, ${1 - 0.85 * gloom})`; x.setTransform(1, 0, 0, 1, 0, 0); x.fillRect(0, 0, canvas.width, canvas.height); x.globalCompositeOperation = 'source-over'; } if (evening > 0) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(255, 214, 160, ${0.55 * evening})`; x.setTransform(1, 0, 0, 1, 0, 0); x.fillRect(0, 0, canvas.width, canvas.height); x.globalCompositeOperation = 'source-over'; } // the lamp's on
  }
  const THICK = 0.28; // how much of it there is: only a little
  return { init, place };
})();
