// A pack of cards, and where they go on the card table in the shed: drawn here, for furnishings.js and closeup.js.
// A card is a number from 0 to 51: spades, hearts, diamonds and then clubs, each from ace to king. Places on the table are
// [across, towards the player] from its middle, in the table's own units, where it's a little under two units wide.
const Cards = (() => {
  const W = 0.190, H = 0.267, ROUND = 0.013, RED = '#b4161f', INK = '#17181c', FACE = '#f4eedf', EDGE = '#e9e2d2', TAU = Math.PI * 2;
  const rank = k => k % 13 + 1, suitOf = k => Math.floor(k / 13), red = k => suitOf(k) === 1 || suitOf(k) === 2;
  const NAMES = ['', 'ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king'], SUITS = ['spades', 'hearts', 'diamonds', 'clubs'], called = k => `${NAMES[rank(k)]} of ${SUITS[suitOf(k)]}`;

  // ---- where they go ----
  const X0 = -0.624, STEP = 0.208, TOP = -0.430, FIRST = -0.127, END = 0.760; // in the middle, and far enough down to leave the far corners for the mug and the Newton's cradle: the columns, the row along the back, the first card of each column, and how near the player one can reach
  const column = i => X0 + i * STEP, stock = [column(0), TOP], waste = [column(1), TOP], home = i => [column(i + 3), TOP], fan = 0.052;
  const THICK = 0.0012;
  // How far down its column each card of a pile goes. They close up when there are too many for the table.
  function spread(n, down) {
    let a = 0.036, b = 0.066; const room = END - FIRST - H / 2, up = Math.max(0, n - down - 1), want = () => Math.min(down, n - 1) * a + up * b;
    if (want() > room) { a = Math.max(0.020, a * room / want()); b = Math.min(b, (room - Math.min(down, n - 1) * a) / Math.max(1, up)); }
    return Array.from({ length: n }, (_, k) => FIRST + Math.min(k, down) * a + Math.max(0, k - down) * b);
  }

  // ---- drawing ---- Everything's drawn round the middle of the card, and the suits are shapes, so they don't depend on which fonts there are.
  const outline = (x, w = W, h = H, r = ROUND) => { x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); };
  function suit(x, s, px, py, k, up = 1) {
    x.save(); x.translate(px, py); x.scale(k, k * up); x.fillStyle = s === 1 || s === 2 ? RED : INK; x.beginPath();
    if (s === 2) { x.moveTo(0, -0.56); x.quadraticCurveTo(0.16, -0.22, 0.41, 0); x.quadraticCurveTo(0.16, 0.22, 0, 0.56); x.quadraticCurveTo(-0.16, 0.22, -0.41, 0); x.quadraticCurveTo(-0.16, -0.22, 0, -0.56); }
    else if (s === 1) { x.moveTo(0, 0.52); x.bezierCurveTo(-0.20, 0.22, -0.50, 0.06, -0.50, -0.20); x.bezierCurveTo(-0.50, -0.56, -0.08, -0.58, 0, -0.26); x.bezierCurveTo(0.08, -0.58, 0.50, -0.56, 0.50, -0.20); x.bezierCurveTo(0.50, 0.06, 0.20, 0.22, 0, 0.52); }
    else {
      if (s) for (const [a, b] of [[0, -0.28], [-0.26, 0.10], [0.26, 0.10]]) { x.moveTo(a + 0.245, b); x.arc(a, b, 0.245, 0, TAU); }
      else { x.moveTo(0, -0.55); x.bezierCurveTo(0.16, -0.24, 0.50, -0.08, 0.50, 0.16); x.bezierCurveTo(0.50, 0.44, 0.14, 0.46, 0.03, 0.22); x.lineTo(-0.03, 0.22); x.bezierCurveTo(-0.14, 0.46, -0.50, 0.44, -0.50, 0.16); x.bezierCurveTo(-0.50, -0.08, -0.16, -0.24, 0, -0.55); }
      x.moveTo(-0.17, 0.55); x.quadraticCurveTo(-0.03, 0.44, -0.025, 0.05); x.lineTo(0.025, 0.05); x.quadraticCurveTo(0.03, 0.44, 0.17, 0.55);
    }
    x.fill(); x.restore();
  }
  const PIPS = { 1: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]] };
  PIPS[5] = [...PIPS[4], [0, 0]]; PIPS[6] = [...PIPS[4], [-1, 0], [1, 0]]; PIPS[7] = [...PIPS[6], [0, -0.5]]; PIPS[8] = [...PIPS[7], [0, 0.5]]; PIPS[9] = [...PIPS[4], [-1, -0.34], [1, -0.34], [-1, 0.34], [1, 0.34], [0, 0]]; PIPS[10] = [...PIPS[9].slice(0, 8), [0, -0.67], [0, 0.67]];

  // Half of a jack, queen or king, drawn the right way up in a space 100 across and 92 tall, with the waist along the bottom.
  function court(x, n, s) {
    const warm = s === 1 || s === 2, A = warm ? '#b3242b' : '#27408b', B = warm ? '#27408b' : '#b3242b', GOLD = '#e2b23c', SKIN = '#f3d9bd', HAIR = [['#4a3222', '#b9822f', '#8a4b22', '#2e2622'][s], ['#3a2a20', '#c08a35', '#a5612a', '#33261f'][s], ['#5a5048', '#8d6a3a', '#b08c58', '#3b3431'][s]][n - 11], line = '#22201f';
    const draw = (fill, w, fn) => { x.beginPath(); fn(); if (fill) { x.fillStyle = fill; x.fill(); } if (w) { x.strokeStyle = line; x.lineWidth = w; x.stroke(); } }, dots = (c, r, list) => { for (const [a, b] of list) draw(c, 0, () => x.arc(a, b, r, 0, TAU)); };
    x.lineJoin = x.lineCap = 'round';
    // the robe, with a panel down the front and wide sleeves
    draw(A, 1.3, () => { x.moveTo(2, 92); x.lineTo(6, 66); x.quadraticCurveTo(14, 53, 36, 51); x.lineTo(64, 51); x.quadraticCurveTo(86, 53, 94, 66); x.lineTo(98, 92); });
    draw(B, 1.1, () => { x.moveTo(2, 92); x.lineTo(6, 66); x.quadraticCurveTo(9, 60, 17, 56.500); x.lineTo(29, 92); }); draw(B, 1.1, () => { x.moveTo(98, 92); x.lineTo(94, 66); x.quadraticCurveTo(91, 60, 83, 56.500); x.lineTo(71, 92); });
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) draw(null, 0, () => {}) || dots(GOLD, 1.9, [[50 + d * (37 + i * 1.500), 69 + i * 9]]);
    draw(GOLD, 1.1, () => { x.moveTo(41, 51); x.lineTo(59, 51); x.lineTo(63, 92); x.lineTo(37, 92); }); for (let i = 0; i < 4; i++) draw(i % 2 ? A : B, 0.6, () => { const y = 59 + i * 9.500; x.moveTo(50, y - 4.500); x.lineTo(56, y); x.lineTo(50, y + 4.500); x.lineTo(44, y); x.closePath(); });
    draw('#f7f2e4', 1.1, () => { x.moveTo(31, 52); x.quadraticCurveTo(50, 66, 69, 52); x.lineTo(64, 47); x.quadraticCurveTo(50, 56, 36, 47); x.closePath(); }); dots(line, 1.1, [[38, 53.500], [44, 56.500], [50, 57.500], [56, 56.500], [62, 53.500]]); // an ermine collar
    // the hair, then the face over it
    if (n === 12) draw(HAIR, 1.1, () => { x.moveTo(33, 20); x.bezierCurveTo(24, 30, 27, 44, 32, 51); x.quadraticCurveTo(38, 55, 41, 48); x.lineTo(59, 48); x.quadraticCurveTo(62, 55, 68, 51); x.bezierCurveTo(73, 44, 76, 30, 67, 20); x.closePath(); });
    else draw(HAIR, 1.1, () => { x.moveTo(34, 20); x.bezierCurveTo(29, 28, 30, 38, 28, 43); x.quadraticCurveTo(34, 47, 39, 42); x.lineTo(61, 42); x.quadraticCurveTo(66, 47, 72, 43); x.bezierCurveTo(70, 38, 71, 28, 66, 20); x.closePath(); });
    draw(SKIN, 1.1, () => { x.moveTo(37.500, 22); x.bezierCurveTo(36, 36, 41, 47, 50, 48.500); x.bezierCurveTo(59, 47, 64, 36, 62.500, 22); x.closePath(); });
    if (n === 13) { draw(HAIR, 1, () => { x.moveTo(37.500, 33); x.bezierCurveTo(39, 47, 44, 56, 50, 58); x.bezierCurveTo(56, 56, 61, 47, 62.500, 33); x.quadraticCurveTo(58, 40, 50, 37.500); x.quadraticCurveTo(42, 40, 37.500, 33); }); draw(SKIN, 0, () => x.ellipse(50, 41.500, 4.400, 2.100, 0, 0, TAU)); }
    draw(null, 1.2, () => { for (const d of [-1, 1]) { x.moveTo(50 + d * 8.500, 27); x.quadraticCurveTo(50 + d * 5.500, 25, 50 + d * 3, 27); } x.moveTo(50, 28.500); x.lineTo(48.600, 34.500); x.lineTo(51, 35); }); dots(line, 1.25, [[44.300, 29.600], [55.700, 29.600]]);
    draw(null, 0, () => {}); x.strokeStyle = '#a8322f'; x.lineWidth = 1.7; x.beginPath(); x.moveTo(46.400, n === 13 ? 41.300 : 40); x.quadraticCurveTo(50, n === 13 ? 42.300 : 41.800, 53.600, n === 13 ? 41.300 : 40); x.stroke();
    if (n === 12) dots('#e6a593', 2.1, [[42, 35.500], [58, 35.500]]);
    // what's on the head: a flat cap with a feather, a small crown, or a big one
    if (n === 11) { draw(B, 1.2, () => { x.moveTo(29, 22); x.quadraticCurveTo(28, 9, 45, 8); x.quadraticCurveTo(66, 6, 72, 17); x.quadraticCurveTo(72, 22, 66, 23); x.quadraticCurveTo(50, 18, 29, 22); }); draw(GOLD, 1, () => { x.moveTo(30, 23.500); x.quadraticCurveTo(50, 17.500, 68, 24); x.lineTo(67, 19.500); x.quadraticCurveTo(50, 13.500, 30, 19); x.closePath(); }); draw('#f7f2e4', 1, () => { x.moveTo(64, 14); x.quadraticCurveTo(74, 2, 88, 4); x.quadraticCurveTo(84, 14, 68, 18); x.closePath(); }); }
    else { const top = n === 13 ? 2 : 6; draw(GOLD, 1.2, () => { x.moveTo(34, 22); x.lineTo(30, top + 4); x.lineTo(40, 13); x.lineTo(50, top); x.lineTo(60, 13); x.lineTo(70, top + 4); x.lineTo(66, 22); x.quadraticCurveTo(50, 17, 34, 22); }); dots(A, 1.8, [[30.500, top + 3.500], [50, top], [69.500, top + 3.500]]); dots(B, 1.5, [[42, 17.500], [58, 17.500]]); dots('#f7f2e4', 1.7, [[50, 15.500]]); }
    // and what's held: a staff, a flower or a sword
    if (n === 11) { draw('#8a5c2c', 1, () => x.rect(82, 22, 3.400, 70)); draw(GOLD, 1, () => { x.moveTo(83.700, 10); x.lineTo(89, 22); x.lineTo(83.700, 27); x.lineTo(78.400, 22); x.closePath(); }); }
    else if (n === 12) { x.strokeStyle = '#2f6a38'; x.lineWidth = 2; x.beginPath(); x.moveTo(81, 76); x.quadraticCurveTo(86, 60, 84, 46); x.stroke(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; draw(i % 2 ? '#f7f2e4' : '#f0c9c4', 0.8, () => x.arc(84 + Math.cos(a) * 5, 40 + Math.sin(a) * 5, 4, 0, TAU)); } dots(GOLD, 2.4, [[84, 40]]); }
    else { draw('#d9dde2', 1.1, () => { x.moveTo(82, 60); x.lineTo(82, 10); x.lineTo(85, 4); x.lineTo(88, 10); x.lineTo(88, 60); x.closePath(); }); draw(GOLD, 1, () => x.rect(76, 60, 18, 4)); draw('#7a4b22', 1, () => x.rect(82.500, 64, 5, 10)); }
    draw(SKIN, 1, () => x.ellipse(n === 13 ? 85 : 83, n === 13 ? 69 : 76, 6.400, 4.600, -0.15, 0, TAU)); draw(GOLD, 1.1, () => { x.moveTo(0, 88); x.lineTo(100, 88); x.lineTo(100, 92); x.lineTo(0, 92); x.closePath(); });
  }
  // Years of games: the paper's yellowed, the edges are grubby and rubbed, and there's the odd crease, scratch and thumb mark. `i` is which card, and from 52 they're backs.
  function use(x, i) {
    let n = i * 7919 + 101; const rnd = (a = 0, b = 1) => { n = (n * 16807) % 2147483647; return a + n / 2147483647 * (b - a); }, side = () => rnd() < 0.5 ? -1 : 1, line = (c, w, fn) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); fn(); x.stroke(); }; for (let j = 0; j < 5; j++) rnd();
    x.save(); outline(x); x.clip(); x.lineCap = 'round'; x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgba(222, 196, 146, ${rnd(0.30, 0.55)})`; x.fillRect(-W, -H, W * 2, H * 2);
    for (let j = 1; j < 9; j++) { outline(x); x.strokeStyle = 'rgba(112, 82, 46, .085)'; x.lineWidth = 0.0032 * j; x.stroke(); }
    const smudge = (a, b, r, d) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(104, 78, 48, ${d})`); g.addColorStop(0.6, `rgba(104, 78, 48, ${d * 0.6})`); g.addColorStop(1, 'rgba(104, 78, 48, 0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
    for (let j = 0; j < 4; j++) smudge(side() * W / 2 * rnd(0.7, 1), side() * H / 2 * rnd(0.3, 1), rnd(0.022, 0.050), rnd(0.12, 0.28)); smudge(rnd(-0.06, 0.06), rnd(-0.09, 0.09), rnd(0.04, 0.08), rnd(0.04, 0.10)); for (let j = 0; j < 5; j++) smudge(rnd(-W / 2, W / 2), rnd(-H / 2, H / 2), rnd(0.0015, 0.004), rnd(0.2, 0.5));
    x.globalCompositeOperation = 'source-over';
    for (let j = 0; j < 9; j++) { const a = rnd(-W / 2, W / 2), b = rnd(-H / 2, H / 2), t = rnd(-0.5, 0.5) + (rnd() < 0.7 ? Math.PI / 2 : 0), l = rnd(0.02, 0.09); line(`rgba(250, 243, 224, ${rnd(0.18, 0.42)})`, rnd(0.0005, 0.0010), () => { x.moveTo(a, b); x.lineTo(a + Math.cos(t) * l, b + Math.sin(t) * l); }); }
    const crease = (a, b, c, d, k) => { line(`rgba(84, 62, 38, ${0.42 * k})`, 0.0013, () => { x.moveTo(a, b); x.lineTo(c, d); }); line(`rgba(255, 250, 236, ${0.75 * k})`, 0.0009, () => { x.moveTo(a + 0.0010, b + 0.0010); x.lineTo(c + 0.0010, d + 0.0010); }); };
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // its corners, one or two of them bent at some time
      const cx = sx * W / 2, cy = sy * H / 2; if (rnd() < 0.42) { const l = rnd(0.018, 0.046); crease(cx - sx * l, cy, cx, cy - sy * l * rnd(0.7, 1.3), rnd(0.6, 1)); } for (let j = 0; j < 7; j++) { const r = rnd(0.0012, 0.0036); x.fillStyle = `rgba(196, 180, 150, ${rnd(0.35, 0.8)})`; x.beginPath(); x.arc(cx - sx * rnd(0, 0.016) , cy - sy * rnd(0, 0.016), r, 0, TAU); x.fill(); }
    }
    if (rnd() < 0.3) { const b = rnd(-0.08, 0.08); crease(-W / 2, b, W / 2, b + rnd(-0.03, 0.03), 0.45); } // somebody's bent this one nearly in half
    for (let j = 0; j < 16; j++) { const v = rnd() < 0.4, a = v ? rnd(-W / 2, W / 2) : side() * W / 2, b = v ? side() * H / 2 : rnd(-H / 2, H / 2); x.fillStyle = `rgba(${rnd() < 0.5 ? '120, 96, 66' : '240, 232, 212'}, ${rnd(0.3, 0.7)})`; x.beginPath(); x.ellipse(a, b, v ? rnd(0.002, 0.007) : 0.0014, v ? 0.0014 : rnd(0.002, 0.007), 0, 0, TAU); x.fill(); } // nicks
    x.restore();
  }
  function front(x, k) {
    const n = rank(k), s = suitOf(k), text = ['', 'A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][n], left = -W / 2 + 0.0205;
    outline(x); x.fillStyle = FACE; x.fill();
    for (const r of [0, Math.PI]) { x.save(); x.rotate(r); x.save(); x.translate(left, -H / 2 + 0.047); x.scale(n === 10 ? 0.00074 : 0.00098, 0.001); x.fillStyle = red(k) ? RED : INK; x.font = '700 47px Georgia, serif'; x.textAlign = 'center'; x.fillText(text, 0, 0); x.restore(); suit(x, s, left, -H / 2 + 0.068, 0.027); x.restore(); }
    if (n < 11) { for (const [a, b] of PIPS[n]) suit(x, s, a * 0.0385, b * 0.0865, n === 1 ? 0.086 : 0.0425, b > 0 ? -1 : 1); return; }
    const w = 0.118, h = 0.207; x.save(); x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.fillStyle = '#fbf6ea'; x.fill(); x.clip();
    for (const r of [0, Math.PI]) { x.save(); x.rotate(r); x.translate(-w / 2, -h / 2); x.scale(w / 100, h / 2 / 92); court(x, n, s); x.restore(); }
    for (const r of [0, Math.PI]) { x.save(); x.rotate(r); suit(x, s, -w / 2 + 0.0165, -h / 2 + 0.020, 0.028); x.restore(); } x.restore();
    x.strokeStyle = '#2b3f80'; x.lineWidth = 0.0018; x.strokeRect(-w / 2, -h / 2, w, h);
  }
  const pale = hex => [1, 3, 5].reduce((a, i) => a + parseInt(hex.slice(i, i + 2), 16), 0) > 430;
  function back(x, hex = '#a3171f', w = W, h = H) {
    const ink = pale(hex) ? '#6d5a45' : EDGE; x.save(); outline(x, w, h); x.fillStyle = EDGE; x.fill(); outline(x, w - 0.022, h - 0.022, 0.006); x.fillStyle = hex; x.fill(); x.clip(); x.strokeStyle = ink; x.globalAlpha = 0.72; x.lineWidth = 0.0024;
    for (let i = -16; i < 17; i++) { x.beginPath(); x.moveTo(i * 0.022 - 0.2, -0.2); x.lineTo(i * 0.022 + 0.2, 0.2); x.moveTo(i * 0.022 + 0.2, -0.2); x.lineTo(i * 0.022 - 0.2, 0.2); x.stroke(); }
    x.globalAlpha = 1; outline(x, w - 0.032, h - 0.032, 0.004); x.lineWidth = 0.0022; x.stroke();
    x.fillStyle = ink; x.beginPath(); x.arc(0, 0, 0.041, 0, TAU); x.fill(); x.fillStyle = hex; x.beginPath(); x.arc(0, 0, 0.0365, 0, TAU); x.fill(); x.fillStyle = ink; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * TAU / 8); x.beginPath(); x.ellipse(0, -0.018, 0.0052, 0.0135, 0, 0, TAU); x.fill(); x.restore(); } x.beginPath(); x.arc(0, 0, 0.0055, 0, TAU); x.fill(); x.restore();
  }
  // The whole pack on one sheet, with the backs last, for drawing close up. `size` is how many dots there are to a unit.
  const COLS = 14, ROWS = 4, BACKS = 4, cell = i => i > 51 ? [13, i - 52] : [i % 13, Math.floor(i / 13)]; // four of the back, which are only different if they're worn
  function sheet(size, hex, worn) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), w = Math.ceil(W * size), h = Math.ceil(H * size); c.width = w * COLS; c.height = h * ROWS;
    for (let i = 0; i < 52 + BACKS; i++) { const [a, b] = cell(i); x.save(); x.translate((a + 0.5) * w, (b + 0.5) * h); x.scale(size, size); x.fillStyle = EDGE; x.fillRect(-W / 2, -H / 2, W, H); i < 52 ? front(x, i) : back(x, hex); if (worn) use(x, i); x.restore(); }
    return c;
  }
  const shuffled = () => { const a = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // How crooked each card lies: nobody puts them down perfectly straight. The same card on the same sheet is always the same.
  const lean = (k, seed = 1) => { const a = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453, r = a - Math.floor(a), b = Math.sin(k * 39.346 + seed * 11.135) * 24634.6345, q = b - Math.floor(b); const far = v => (v - 0.5) * (0.6 + 0.8 * Math.abs(v - 0.5) * 2); return [far(r) * 0.052, far(q) * 0.0115, far(r * 7 % 1) * 0.011]; }; // turn, across, down. Most are nearly straight, and a few aren't
  const backOf = (k, seed = 1) => { const a = Math.sin(k * 91.73 + seed * 47.11) * 9631.77; return 52 + Math.floor((a - Math.floor(a)) * BACKS); }; // which of the backs it has, so that they can't be told apart by it from one game to the next

  return { W, H, ROUND, THICK, COLS, ROWS, cell, rank, suitOf, red, called, NAMES, SUITS, column, stock, waste, home, fan, spread, outline, suit, front, back, sheet, use, shuffled, lean, backOf, EDGE };
})();
