// Rain or snow outside the shed window. Most of the time it's dry. Now and then a shower comes over, gets going, and
// clears up again, whether or not anybody's looking. In winter it's snow. shed.js says where the glass is in the picture, and
// is told when the sky clouds over, so that it can dull the view and the sunshine.
const Weather = (() => {
  const any = (a, b) => a + Math.random() * (b - a), MINUTE = 60000, calm = matchMedia('(prefers-reduced-motion: reduce)');
  let canvas, x, tell, glass = null, evening = 0, kind = '', level = 0, want = 0, hard = 1, wind = 0, timer = null, going = false, then = 0;
  let beads = [], runs = [], fresh = 0; // drops on the glass, and the ones running down it

  function init(c, changed) { canvas = c; x = c.getContext('2d'); tell = changed; if (Math.random() < 0.16) start(any(1, 6)); else timer = setTimeout(start, any(6, 35) * MINUTE); }
  function start(minutes = any(2, 9)) {
    clearTimeout(timer); timer = setTimeout(stop, minutes * MINUTE);
    const snow = Village.season() === 'winter' ? 'snow' : 'rain'; if (snow !== kind) beads = [], runs = [];
    kind = snow; hard = any(0.3, 1); wind = any(-0.22, 0.22); want = 1; tell(kind === 'snow' ? -1 : 1); wake();
  }
  function stop() { clearTimeout(timer); timer = setTimeout(start, any(12, 45) * MINUTE); want = 0; tell(0); wake(); }

  // `panes` are two outlines, [x, y] in page pixels: the glass, and the frame we're seeing it through.
  function place(panes) {
    if (!panes) { glass = null; canvas.hidden = true; return; }
    const [xs, ys] = [0, 1].map(i => panes[0].map(p => p[i])), l = Math.floor(Math.min(...xs)), t = Math.floor(Math.min(...ys)), w = Math.ceil(Math.max(...xs)) - l, h = Math.ceil(Math.max(...ys)) - t, k = devicePixelRatio;
    glass = { w, h, panes: panes.map(p => p.map(([a, b]) => [a - l, b - t])) }; canvas.hidden = false;
    if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
    Object.assign(canvas.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' }); wake();
  }
  const seen = () => glass && !document.hidden && canvas.offsetWidth > 0;
  function wake() { if (going || !seen()) return; going = true; then = performance.now(); requestAnimationFrame(step); }
  function step(now) {
    const dt = Math.min(0.1, (now - then) / 1000); then = now; if (!seen()) { going = false; return; }
    level += Math.max(-dt / 9, Math.min(dt / 9, want - level)); // it comes on, and eases off, over several seconds
    if (calm.matches) level = want; else if (kind === 'rain') wet(dt);
    draw(now / 1000); going = !calm.matches && (level > 0 || beads.length > 0); if (going) requestAnimationFrame(step);
  }

  // Drops land on the glass and sit there, until one gets too heavy and runs down, taking others with it.
  function wet(dt) {
    const { w, h } = glass, size = h / 330;
    for (fresh += dt * level * hard * 9; fresh > 1; fresh--) if (beads.length < 110) beads.push({ x: any(0, w), y: any(0, h), r: any(0.6, 2.1) * size, a: 1 });
    if (Math.random() < dt * level * hard * 0.5 && beads.length > 25) { const [b] = beads.splice(Math.floor(Math.random() * beads.length), 1); runs.push({ ...b, r: Math.max(b.r, 1.5 * size), v: 0, go: 0, from: b.y, sway: any(0, 6) }); }
    for (const r of runs) { // it runs, sticks, and runs on
      r.go -= dt; if (r.go < 0) { r.go = any(0.1, 0.7); r.to = Math.random() < 0.35 ? 4 : any(30, 130); } r.v += (r.to * size - r.v) * Math.min(1, dt * 7);
      r.y += r.v * dt; r.x += Math.sin(r.y * 0.07 / size + r.sway) * r.v * dt * 0.16; beads = beads.filter(b => Math.hypot(b.x - r.x, b.y - r.y) > r.r + b.r);
    }
    runs = runs.filter(r => r.y < h + 6); if (!want) for (const b of beads) b.a -= dt / any(15, 40); beads = beads.filter(b => b.a > 0); // and it dries when the rain's over
  }

  const part = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; // the same for each drop every time
  function draw(t) {
    const { w, h, panes } = glass, k = devicePixelRatio, size = h / 330, dim = 1 - 0.45 * evening;
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); if (!level && !beads.length) return; x.save();
    for (const p of panes) { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); }
    if (kind === 'rain') {
      x.lineCap = 'round';
      for (const [n, long, speed, thick, a] of [[170, 11, 1.5, 0.6, 0.20], [70, 22, 2.1, 0.9, 0.26], [22, 44, 2.9, 1.3, 0.20]]) { // far off, nearer, and just outside
        x.strokeStyle = evening > 0.5 ? `rgba(176, 190, 214, ${a * dim * 1.2})` : `rgba(226, 234, 242, ${a * 1.5})`; x.lineWidth = thick * size; x.beginPath();
        for (let i = 0, m = n * level * (0.35 + 0.65 * hard) * w / 360; i < m; i++) { const y = ((part(i, n) + t * speed * (0.85 + 0.3 * part(i, n + 1))) % 1.15 - 0.1) * h, l = long * size * (0.7 + 0.6 * part(i, n + 2)), at = (part(i + Math.floor(part(i, n) + t * speed * (0.85 + 0.3 * part(i, n + 1)) / 1.15) * 7, n + 3) * 1.3 - 0.15) * w + wind * y; x.moveTo(at, y); x.lineTo(at + wind * l, y + l); }
        x.stroke();
      }
      const bead = (b, a) => { // upside down, as a drop of water shows things: dark above, bright below
        x.globalAlpha = a * dim; x.fillStyle = 'rgba(38, 48, 52, 0.50)'; x.beginPath(); x.ellipse(b.x, b.y, b.r, b.r * 1.15, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(240, 246, 250, 0.75)'; x.beginPath(); x.ellipse(b.x, b.y + b.r * 0.38, b.r * 0.68, b.r * 0.55, 0, 0, 7); x.fill();
      };
      for (const b of beads) bead(b, 0.8 * b.a);
      for (const r of runs) { const g = x.createLinearGradient(0, Math.max(r.from, r.y - 90 * size), 0, r.y); g.addColorStop(0, 'rgba(230, 238, 244, 0)'); g.addColorStop(1, 'rgba(230, 238, 244, 0.30)'); x.globalAlpha = dim; x.strokeStyle = g; x.lineWidth = r.r * 1.1; x.beginPath(); for (let y = Math.max(r.from, r.y - 90 * size); y <= r.y; y += 5) x.lineTo(r.x + Math.sin(y * 0.07 / size + r.sway) * 0.9, y); x.stroke(); bead(r, 1); }
    } else {
      x.fillStyle = evening > 0.5 ? '#b9c4da' : '#ffffff';
      for (const [n, r, speed, a] of [[190, 0.75, 0.10, 0.65], [90, 1.35, 0.155, 0.80], [30, 2.3, 0.23, 0.85]]) {
        x.globalAlpha = a * dim; x.beginPath();
        for (let i = 0, m = n * level * (0.35 + 0.65 * hard) * w / 360; i < m; i++) { const f = part(i, n) + t * speed * (0.75 + 0.5 * part(i, n + 1)), y = (f % 1.06 - 0.03) * h, at = ((part(i + Math.floor(f / 1.06) * 7, n + 2) + wind * 1.4 * (f % 1.06) + Math.sin(t * (0.5 + part(i, n + 3)) + i) * 0.018 + 2) % 1) * w, s = r * size * (0.7 + 0.6 * part(i, n + 4)); x.moveTo(at + s, y); x.arc(at, y, s, 0, 7); }
        x.fill();
      }
    }
    x.restore();
  }

  return { init, start, stop, place, setEvening(v) { evening = v; wake(); }, get kind() { return want ? kind : ''; } };
})();
