// What's been blown and trodden in over the shed floor: a few dead leaves, muddy boot prints, crumbs of soil and bits
// of twig. It's painted flat, as if from above, and shed.js lays it on the boards. It falls differently each time the
// game starts. Everything is measured in units, as in shed.js.
const Litter = (() => {
  const WIDE = 14, DEEP = 11, SCALE = 110, TAU = Math.PI * 2; // how much floor the picture covers, and dots to a unit
  let seed = 1; const rand = (a = 0, b = 1) => { seed = Math.imul(seed, 48271) % 2147483647; return a + (b - a) * Math.abs(seed) / 2147483647; };
  const first = 1 + Math.floor(Math.random() * 1e6), pick = a => a[Math.floor(rand(0, a.length))];
  const LEAVES = [['#8c4f24', '#552d13'], ['#a36a30', '#6a3f1b'], ['#8d3a20', '#552011'], ['#a8843a', '#6d5022'], ['#6d4c2e', '#432d18']];

  function leaf(x, at, size, turn) { // a beech or a lobed oak leaf, about 9 cm long
    const [pale, dark] = pick(LEAVES), oak = rand() < 0.5, wide = oak ? 0.30 : 0.27, bend = rand(-0.10, 0.10), side = [], N = 40;
    for (let i = 0; i <= N; i++) { const t = i / N, lobes = oak ? 1 - 0.30 * Math.pow(Math.abs(Math.sin(t * TAU * 2.2)), 0.8) : 1 - 0.05 * Math.abs(Math.sin(t * 34)); side.push([t - 0.5, wide * Math.pow(Math.sin(Math.PI * Math.pow(t, oak ? 0.78 : 1.12)), 0.8) * lobes]); }
    const mid = t => bend * (1 - 4 * t * t), nick = rand(0.2, 0.8);
    const path = () => { x.beginPath(); side.forEach(([a, w], i) => x.lineTo(a, mid(a) - w * (Math.abs(i / N - nick) < 0.04 ? 0.7 : 1))); [...side].reverse().forEach(([a, w]) => x.lineTo(a, mid(a) + w)); x.closePath(); };
    x.save(); x.translate(...at); x.rotate(turn); x.scale(size, size * rand(0.75, 1));
    x.save(); x.shadowColor = 'rgba(10,6,3,0.75)'; x.shadowBlur = 0.07 * SCALE; x.shadowOffsetX = -0.07 * SCALE; x.shadowOffsetY = -0.05 * SCALE; x.fillStyle = dark; path(); x.fill(); x.restore(); // it's curled, so it stands off the floor a little
    const g = x.createLinearGradient(0, -wide, 0, wide); g.addColorStop(0, dark); g.addColorStop(0.35, pale); g.addColorStop(0.5, dark); g.addColorStop(0.62, pale); g.addColorStop(1, dark);
    path(); x.fillStyle = g; x.fill(); x.save(); path(); x.clip();
    for (let i = 0; i < 14; i++) { x.globalAlpha = 0.25; x.fillStyle = i % 2 ? '#2c170a' : '#d09a58'; x.beginPath(); x.ellipse(rand(-0.5, 0.5), rand(-wide, wide), rand(0.02, 0.08), rand(0.01, 0.04), rand(0, 3), 0, TAU); x.fill(); }
    x.globalAlpha = 0.45; x.strokeStyle = '#a8814f'; x.lineWidth = 0.010;
    for (let i = 1; i < 8; i++) { const a = -0.46 + i * 0.12; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(a, mid(a)); x.lineTo(a + 0.13, mid(a) + s * wide); x.stroke(); } }
    x.restore(); x.globalAlpha = 0.9; x.strokeStyle = '#a07a4a'; x.lineWidth = 0.018; x.beginPath(); for (let a = -0.68; a <= 0.46; a += 0.06) x.lineTo(a, mid(a)); x.stroke();
    x.restore();
  }

  function print(x, at, turn, left, mud) { // the sole of a boot, 30 cm long, in mud that didn't all come off
    const c = document.createElement('canvas'), w = c.width = Math.ceil(0.95 * SCALE), h = c.height = Math.ceil(2.05 * SCALE), p = c.getContext('2d'); p.scale(SCALE, SCALE); p.translate(0.475, 1.025);
    const sole = () => { p.beginPath(); p.moveTo(-0.05, -0.92); p.bezierCurveTo(0.26, -0.94, 0.36, -0.60, 0.31, -0.25); p.bezierCurveTo(0.27, 0.02, 0.20, 0.10, 0.22, 0.30); p.bezierCurveTo(0.30, 0.62, 0.22, 0.90, 0, 0.90); p.bezierCurveTo(-0.22, 0.90, -0.29, 0.62, -0.21, 0.30); p.bezierCurveTo(-0.20, 0.10, -0.34, -0.10, -0.35, -0.40); p.bezierCurveTo(-0.34, -0.74, -0.24, -0.90, -0.05, -0.92); p.closePath(); };
    if (left) p.scale(-1, 1);
    p.save(); sole(); p.clip(); p.fillStyle = '#4a321d'; p.globalAlpha = 0.45 * mud; p.fillRect(-1, -2, 2, 4);
    p.globalAlpha = 0.95; p.strokeStyle = '#3a2513'; p.lineWidth = 0.085; p.lineJoin = 'miter';
    for (let y = -1.0; y < 1.1; y += 0.165) if (y < 0.02 || y > 0.36) { p.beginPath(); p.moveTo(-0.42, y + 0.10); p.lineTo(-0.02, y); p.lineTo(0.38, y + 0.10); p.stroke(); }
    p.globalCompositeOperation = 'destination-out'; p.fillStyle = '#000'; p.globalAlpha = 1; p.fillRect(-0.028, -1, 0.04, 1.02); p.fillRect(-0.5, 0.07, 1, 0.055); p.fillRect(-0.5, 0.31, 1, 0.045);
    p.restore(); p.globalCompositeOperation = 'source-over'; sole(); p.strokeStyle = '#3a2513'; p.globalAlpha = 0.75; p.lineWidth = 0.035; p.stroke();
    p.globalCompositeOperation = 'destination-out'; // where it didn't take
    for (let i = 0; i < 260; i++) { p.globalAlpha = rand(0.2, 0.9) * (1.35 - mud); const r = rand(0.008, 0.055); p.beginPath(); p.ellipse(rand(-0.4, 0.4), rand(-1, 1), r, r * rand(0.5, 1), rand(0, 3), 0, TAU); p.fill(); }
    x.save(); x.translate(...at); x.rotate(turn); x.drawImage(c, -w / 2 / SCALE, -h / 2 / SCALE, w / SCALE, h / SCALE);
    for (let i = 0; i < 46; i++) { const a = rand(0, TAU), r = rand(0.35, 1.15); crumb(x, [Math.cos(a) * r * 0.62, Math.sin(a) * r], rand(0.010, 0.032)); }
    x.restore();
  }
  function crumb(x, at, r) { x.globalAlpha = 0.9; x.fillStyle = '#160d06'; x.beginPath(); x.arc(at[0] - r * 0.5, at[1] - r * 0.4, r, 0, TAU); x.fill(); x.fillStyle = pick(['#4a321d', '#5a3f26', '#3b2614']); x.beginPath(); x.ellipse(...at, r, r * rand(0.6, 1), rand(0, 3), 0, TAU); x.fill(); x.globalAlpha = 1; }
  function twig(x, at, l, turn) {
    x.save(); x.translate(...at); x.rotate(turn); x.lineCap = 'round'; const bend = rand(-0.08, 0.08);
    for (const [c, o, w] of [['#120a05', -0.02, 0.034], ['#6d4c2d', 0, 0.024]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-l / 2, o); x.quadraticCurveTo(0, bend + o, l / 2, o); x.moveTo(l * 0.1, bend * 0.5 + o); x.lineTo(l * 0.28, o + 0.10); x.stroke(); }
    x.restore();
  }

  // `floor` gives the place on the floor seen at some spot in the picture: across, from 0 to 1, and down, from 0 at the
  // wall to 1 at the bottom. Places are [along from the left of what's painted, out from the wall].
  function paint(floor) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = WIDE * SCALE; c.height = DEEP * SCALE; x.scale(SCALE, SCALE); seed = first; for (let i = 0; i < 9; i++) rand();
    for (let i = 0; i < 150; i++) crumb(x, [WIDE - Math.pow(rand(), 2) * 10, Math.pow(rand(), 2) * 2.4], rand(0.006, 0.020)); // swept up against the walls
    const way = rand(-0.5, 0.5), stride = floor(rand(0.40, 0.50), 0.74), next = floor(rand(0.70, 0.76), 1.0);
    print(x, stride, way, false, 1); print(x, next, way + rand(-0.2, 0.2), true, 0.8);
    const [few, more] = { autumn: [6, 11], winter: [3, 7] }[Village.season()] || [2, 5]; // more when they're falling
    for (let i = Math.floor(rand(few, more)); i > 0; i--) { const u = rand(...(i % 3 ? [0.50, 0.73] : [0.28, 0.86])), v = rand(0.08, i % 3 ? 0.95 : 1.05); leaf(x, floor(u, v), rand(0.50, 0.72), rand(0, TAU)); }
    twig(x, floor(rand(0.58, 0.70), rand(0.4, 0.8)), rand(0.35, 0.6), rand(0, 3)); twig(x, floor(rand(0.35, 0.50), rand(0.7, 1)), rand(0.25, 0.5), rand(0, 3));
    x.clearRect(0, 0, WIDE, 0.03); x.clearRect(0, DEEP - 0.03, WIDE, 0.03); x.clearRect(0, 0, 0.03, DEEP); x.clearRect(WIDE - 0.03, 0, 0.03, DEEP); // nothing touches the edge, or it would be smeared across the rest of the floor
    return c;
  }
  return { paint, WIDE, DEEP };
})();
