// What makes the shed feel lived in: old tournament posters and notes about the games pinned to the walls, the rug, and the
// clock's face. It's all painted flat here, and shed.js puts it on the wall and the floor. Which ones are up, and where,
// changes every time the game starts. Sizes are in metres.
const Pinups = (() => {
  const any = (a, b) => a + Math.random() * (b - a), shuffled = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const TW = 512, TH = 724, COLS = 4, ROWS = 4, EDGE = 26; // each has a tile of one big picture, with a clear edge round it
  const PRINT = 'Bahnschrift, "Franklin Gothic Medium", "Segoe UI", sans-serif', HEAVY = '"Franklin Gothic Heavy", "Arial Black", Impact, sans-serif', OLD = 'Rockwell, "Bookman Old Style", Georgia, serif', HAND = '"Segoe Print", "Ink Free", "Bradley Hand ITC", "Comic Sans MS", cursive', INK = '#26305c', PENCIL = '#4a4a4e';
  let seed = 1; const rand = (a = 0, b = 1) => { seed = Math.imul(seed, 48271) % 2147483647; return a + (b - a) * Math.abs(seed) / 2147483647; }, pick = a => a[Math.floor(rand(0, a.length))];
  const who = i => Computer.OPPONENTS[i].name; // the regulars. If you've given them other names, so do these

  // ---- lettering ----
  // Words in the middle, made as big as they can be up to a given size.
  function say(x, text, y, size, font, colour, { wide = 440, weight = 700, at = 256, turn = 0, align = 'center' } = {}) {
    x.save(); x.translate(at, y); x.rotate(turn); x.font = `${weight} ${size}px ${font}`; const w = x.measureText(text).width; if (w > wide) x.font = `${weight} ${size * wide / w}px ${font}`;
    x.textAlign = align; x.textBaseline = 'alphabetic'; x.fillStyle = colour; x.fillText(text, 0, 0); x.restore();
  }
  const fill = (x, c) => { x.fillStyle = c; x.fillRect(0, 0, TW, TH); }, disc = (x, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const border = (x, c, d = 22, w = 5) => { x.strokeStyle = c; x.lineWidth = w; x.strokeRect(d, d, TW - 2 * d, TH - 2 * d); };
  function domino(x, a, b, turn, k, l, size = 1) {
    x.save(); x.translate(a, b); x.rotate(turn); x.scale(size, size); x.fillStyle = '#0006'; x.beginPath(); x.roundRect(-37, -73, 82, 158, 12); x.fill(); x.fillStyle = '#17181c'; x.beginPath(); x.roundRect(-41, -79, 82, 158, 12); x.fill(); x.fillStyle = '#efe6cf'; x.fillRect(-30, -1.5, 60, 3);
    const spots = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
    for (const [n, y] of [[k, -39], [l, 39]]) for (const [p, q] of spots[n]) disc(x, p * 20, y + q * 20, 7.5, '#efe6cf'); x.restore();
  }

  // ---- posters from years gone by ----
  const POSTERS = [
    x => { // draughts, 1987
      fill(x, '#ead9ae'); x.save(); x.beginPath(); x.rect(0, 238, TW, 268); x.clip(); x.translate(256, 380); x.transform(1, 0, -0.35, 0.62, 0, 0); x.rotate(0.5); for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) { x.fillStyle = (i + j) & 1 ? '#33221a' : '#cf4a2c'; x.fillRect(i * 74, j * 74, 74, 74); } x.restore();
      for (const [a, b, c, d] of [[172, 392, '#f0e2bc', '#c0a876'], [318, 346, '#1d1a1a', '#4a4240'], [366, 446, '#1d1a1a', '#4a4240']]) { x.fillStyle = d; x.beginPath(); x.ellipse(a, b + 15, 52, 31, 0, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.ellipse(a, b, 52, 31, 0, 0, 7); x.fill(); x.strokeStyle = d; x.lineWidth = 4; x.beginPath(); x.ellipse(a, b, 35, 20, 0, 0, 7); x.stroke(); }
      x.fillStyle = '#a92d1c'; x.fillRect(0, 0, TW, 238); x.fillRect(0, 506, TW, 8); say(x, 'GRAND', 88, 74, HEAVY, '#f3e4bb', { weight: 400 }); say(x, 'DRAUGHTS', 160, 90, HEAVY, '#f3e4bb', { weight: 400 }); say(x, 'TOURNAMENT', 218, 56, HEAVY, '#f7c65a', { weight: 400 });
      say(x, 'SATURDAY 14 MARCH 1987', 566, 40, PRINT, '#33221a'); say(x, 'Uffington Village Hall, 2 o’clock', 612, 34, PRINT, '#33221a', { weight: 600 }); say(x, 'Entry 50p. Tea and cake.', 654, 32, PRINT, '#a92d1c', { weight: 600 });
    },
    x => { // chess, 1992
      fill(x, '#1f3550'); x.fillStyle = '#e7dcc0'; x.beginPath(); x.moveTo(0, 480); x.lineTo(TW, 330); x.lineTo(TW, TH); x.lineTo(0, TH); x.fill();
      x.save(); x.font = '360px "Segoe UI Symbol", serif'; x.textAlign = 'center'; x.fillStyle = '#0005'; x.fillText('♞', 268, 512); x.fillStyle = '#d99a2b'; x.fillText('♞', 256, 502); x.restore();
      say(x, 'UFFINGTON', 58, 48, OLD, '#d99a2b'); say(x, 'CHESS', 160, 124, OLD, '#e7dcc0'); say(x, 'CHAMPIONSHIP', 207, 48, OLD, '#d99a2b'); say(x, '1992', 598, 92, OLD, '#1f3550'); say(x, 'Twelve players, one crown', 642, 32, OLD, '#1f3550', { weight: 600 }); say(x, 'Final: 6 June, in the shed', 680, 28, OLD, '#8a3a22', { weight: 600 });
    },
    x => { // dominoes
      fill(x, '#dfe3cf'); x.fillStyle = '#2f6a52'; x.fillRect(0, 214, TW, 318); domino(x, 150, 372, -0.42, 6, 6, 1.12); domino(x, 268, 366, 0.10, 5, 3, 1.12); domino(x, 384, 384, 0.56, 1, 4, 1.12);
      say(x, 'DOMINO', 112, 118, HEAVY, '#1e4a39', { weight: 400 }); say(x, 'NIGHT', 192, 84, HEAVY, '#c0432b', { weight: 400 }); say(x, 'EVERY FRIDAY, 7.30', 592, 46, PRINT, '#1e4a39'); say(x, 'Bring a friend and a biscuit', 638, 34, PRINT, '#1e4a39', { weight: 600 }); say(x, 'Winter season 1995', 684, 28, PRINT, '#c0432b', { weight: 600 });
    },
    x => { // backgammon, 1998
      fill(x, '#3b1d1f'); for (let i = 0; i < 8; i++) { const a = 30 + i * 56.5; for (const up of [0, 1]) { x.fillStyle = (i + up) & 1 ? '#d8b57a' : '#9c3a2c'; x.beginPath(); x.moveTo(a, up ? 566 : 206); x.lineTo(a + 56.5, up ? 566 : 206); x.lineTo(a + 28, up ? 420 : 352); x.fill(); } }
      for (const [a, b, c] of [[115, 540, '#efe3c6'], [115, 492, '#efe3c6'], [341, 232, '#1c1616'], [341, 280, '#1c1616'], [341, 328, '#1c1616']]) { disc(x, a + 2, b + 4, 25, '#0006'); disc(x, a, b, 25, c); x.strokeStyle = c === '#1c1616' ? '#4c3f3c' : '#b8a47c'; x.lineWidth = 3; x.beginPath(); x.arc(a, b, 16, 0, 7); x.stroke(); }
      border(x, '#d8b57a', 16, 4); say(x, 'Backgammon', 106, 82, OLD, '#efe3c6'); say(x, 'CUP FINAL 1998', 166, 48, PRINT, '#d8b57a'); say(x, `${who(2)} v ${who(4)}`, 630, 56, OLD, '#efe3c6'); say(x, 'Best of seven. Doors at six.', 678, 28, PRINT, '#d8b57a', { weight: 600 });
    },
    x => { // snakes and ladders, 2003
      fill(x, '#f1dfa4'); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { x.fillStyle = ['#e9b44c', '#8fb9a8', '#f7ecc9', '#d9775a'][(i * 3 + j * 5) % 4]; x.globalAlpha = 0.6; x.fillRect(28 + i * 76, 218 + j * 62, 74, 60); } x.globalAlpha = 1;
      x.strokeStyle = '#7a4c22'; x.lineWidth = 9; for (const d of [0, 46]) { x.beginPath(); x.moveTo(80 + d, 520); x.lineTo(196 + d, 226); x.stroke(); } x.lineWidth = 6; for (let i = 1; i < 9; i++) { const a = 80 + 116 * i / 9, b = 520 - 294 * i / 9; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 46, b); x.stroke(); }
      const body = new Path2D('M430 250 C330 230 300 300 360 340 S440 420 350 440 S270 500 330 520'); x.lineCap = 'round'; x.strokeStyle = '#1d5b33'; x.lineWidth = 40; x.stroke(body); x.strokeStyle = '#3f9a4d'; x.lineWidth = 29; x.stroke(body); x.setLineDash([3, 34]); x.strokeStyle = '#f2d24b'; x.lineWidth = 15; x.stroke(body); x.setLineDash([]); x.fillStyle = '#1d5b33'; x.beginPath(); x.ellipse(436, 252, 33, 25, 0.2, 0, 7); x.fill(); for (const d of [-9, 11]) { disc(x, 442, 249 + d, 6.5, '#fff'); disc(x, 444, 249 + d, 3.2, '#111'); }
      say(x, 'SNAKES', 98, 104, HEAVY, '#1d5b33', { weight: 400 }); say(x, '& LADDERS', 180, 84, HEAVY, '#b8402a', { weight: 400 }); say(x, 'GRAND FINAL', 592, 62, HEAVY, '#1d5b33', { weight: 400 }); say(x, 'Uffington Village Fête, 2003', 636, 34, PRINT, '#5c3a1a'); say(x, 'All ages. No pushing on the ladders.', 676, 28, PRINT, '#5c3a1a', { weight: 600 });
    },
    x => { // a whole weekend of it
      const g = x.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, '#f0a93c'); g.addColorStop(1, '#c84a2e'); fill(x, g); x.save(); x.translate(256, 400); x.fillStyle = '#ffe9b330'; for (let i = 0; i < 16; i++) { x.rotate(Math.PI / 8); x.beginPath(); x.moveTo(0, 0); x.lineTo(-70, -640); x.lineTo(70, -640); x.fill(); } x.restore();
      x.fillStyle = '#5a2a1a'; x.beginPath(); x.moveTo(96, 420); x.lineTo(256, 300); x.lineTo(416, 420); x.lineTo(392, 420); x.lineTo(392, 540); x.lineTo(120, 540); x.lineTo(120, 420); x.fill(); x.fillStyle = '#ffd978'; x.fillRect(160, 440, 66, 52); x.fillStyle = '#8a4526'; x.fillRect(278, 430, 72, 110); x.fillStyle = '#5a2a1a'; x.fillRect(191, 440, 5, 52); x.fillRect(160, 464, 66, 5);
      say(x, 'SUMMER', 104, 104, HEAVY, '#fff1cf', { weight: 400 }); say(x, 'GAMES WEEKEND', 170, 62, HEAVY, '#5a2a1a', { weight: 400 }); say(x, '17, 18 and 19 August 2007', 226, 36, PRINT, '#5a2a1a'); say(x, 'Three days, ten games,', 606, 42, PRINT, '#fff1cf'); say(x, 'one very full shed', 656, 42, PRINT, '#fff1cf');
    },
  ];

  // ---- notes ---- Each says how big it is, in dots of its own, and is stretched to fill its tile.
  const lines = (x, w, h, gap, c, from = gap * 1.6) => { x.strokeStyle = c; x.lineWidth = 1.6; for (let y = from; y < h; y += gap) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } };
  const tally = (x, a, y, n, c) => { x.strokeStyle = c; x.lineWidth = 5; x.lineCap = 'round'; for (let i = 0; i < n; i++) { const k = i % 5, l = a + Math.floor(i / 5) * 92; x.beginPath(); if (k < 4) { x.moveTo(l + k * 16, y - 34 + rand(-3, 3)); x.lineTo(l + k * 16 + rand(-4, 4), y + rand(-3, 3)); } else { x.moveTo(l - 12, y - 6); x.lineTo(l + 62, y - 28); } x.stroke(); } };
  const NOTES = [
    { w: 400, h: 440, paint(x) { x.fillStyle = '#f6ecb0'; x.fillRect(0, 0, 400, 440); const o = { at: 34, align: 'left', wide: 340, weight: 600 }; say(x, 'House rules', 66, 52, HAND, '#9c2a20', { ...o, weight: 700 }); ['1. No sulking', '2. Losers make', '    the tea', '3. No feet on', '    the table!'].forEach((t, i) => say(x, t, 138 + i * 62, 44, HAND, INK, o)); } },
    { w: 420, h: 420, paint(x) { x.fillStyle = '#f7f4ea'; x.fillRect(0, 0, 420, 420); lines(x, 420, 420, 50, '#a9bfd6', 92); say(x, 'Dominoes', 70, 56, HAND, INK, { at: 210, wide: 380 }); [[who(0), 12], [who(1), 9], [who(3), 14], [who(5), 3]].forEach(([n, k], i) => { say(x, n, 156 + i * 74, 40, HAND, INK, { at: 24, align: 'left', wide: 150, weight: 600 }); tally(x, 186, 156 + i * 74, k, PENCIL); }); } },
    { w: 380, h: 420, paint(x) { x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, 380, 420); x.strokeStyle = '#8fb4cf80'; x.lineWidth = 1.4; for (let i = 0; i < 420; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 420); x.moveTo(0, i); x.lineTo(420, i); x.stroke(); } say(x, 'Mate in two?', 56, 44, HAND, INK, { at: 190, wide: 340 }); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) & 1 ? '#8f8f95' : '#fbf8ef'; x.fillRect(58 + i * 44, 84 + j * 44, 44, 44); } x.strokeStyle = PENCIL; x.lineWidth = 4; x.strokeRect(58, 84, 264, 264); x.font = '42px "Segoe UI Symbol", serif'; x.textAlign = 'center'; x.fillStyle = '#17171c'; for (const [t, i, j] of [['♚', 5, 0], ['♟', 4, 1], ['♟', 5, 1], ['♕', 2, 2], ['♘', 3, 3], ['♔', 1, 5]]) x.fillText(t, 80 + i * 44, 120 + j * 44); say(x, `${who(8)} says yes`, 396, 34, HAND, '#9c2a20', { at: 190, wide: 330 }); } },
    { w: 460, h: 330, paint(x) { x.fillStyle = '#cfe3ea'; x.fillRect(0, 0, 460, 330); say(x, 'Borrowed a game?', 84, 52, HAND, INK, { at: 230, wide: 410 }); say(x, 'PLEASE PUT IT BACK!', 160, 50, HAND, '#9c2a20', { at: 230, wide: 410 }); say(x, `(${who(4)}, that means you)`, 236, 40, HAND, INK, { at: 230, wide: 400, weight: 600 }); x.strokeStyle = '#9c2a20'; x.lineWidth = 5; x.beginPath(); x.moveTo(50, 178); x.quadraticCurveTo(230, 190, 410, 174); x.stroke(); } },
    { w: 330, h: 440, paint(x) { x.fillStyle = '#f4efe0'; x.fillRect(0, 0, 330, 440); lines(x, 330, 440, 56, '#c2b9a0', 100); say(x, 'For the shed', 70, 42, HAND, INK, { at: 24, align: 'left', wide: 290 }); ['Tea', 'Milk', 'Biscuits', 'Pencils', 'More biscuits'].forEach((t, i) => { say(x, t, 148 + i * 58, 42, HAND, PENCIL, { at: 28, align: 'left', wide: 280, weight: 600 }); if (i < 2) { x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(22, 136 + i * 58); x.lineTo(130, 130 + i * 58); x.stroke(); } }); } },
    { w: 360, h: 480, clear: true, paint(x) { // a winner's rosette
      const c = [180, 170], red = '#a3232b'; for (const [d, t] of [[-34, 0.16], [34, -0.16]]) { x.save(); x.translate(c[0] + d, c[1] + 60); x.rotate(t); const g = x.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, '#6d141b'); g.addColorStop(0.5, red); g.addColorStop(1, '#7d1820'); x.fillStyle = g; x.beginPath(); x.moveTo(-34, 0); x.lineTo(34, 0); x.lineTo(34, 226); x.lineTo(0, 194); x.lineTo(-34, 226); x.fill(); x.restore(); }
      for (const [r, n, a, b] of [[150, 34, '#7d1820', '#c33b41'], [112, 28, '#cbb88c', '#f4ead0']]) for (let i = 0; i < n; i++) { const t = i / n * 6.2832, u = (i + 1.25) / n * 6.2832, g = x.createLinearGradient(c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[0] + Math.cos(u) * r, c[1] + Math.sin(u) * r); g.addColorStop(0, a); g.addColorStop(0.6, b); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); x.moveTo(...c); x.arc(...c, r, t, u); x.fill(); }
      disc(x, c[0] + 2, c[1] + 4, 74, '#0005'); disc(x, ...c, 72, '#f6efdc'); x.strokeStyle = red; x.lineWidth = 4; x.beginPath(); x.arc(...c, 63, 0, 7); x.stroke(); say(x, '1st', c[1] + 24, 74, OLD, red, { at: 180, wide: 110 }); } },
  ];

  // ---- years on a shed wall ----
  function age(x, w, h, tough) { // w by h dots. `tough` is for posters, which have been up the longest
    x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(178, 132, 62, ${tough ? 0.24 : 0.17})`; x.fillRect(0, 0, w, h);
    const g = x.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, h * 0.68); g.addColorStop(0, '#7a4a1a00'); g.addColorStop(1, '#6b3d146e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const a = rand(0, w), b = rand(0, h), r = rand(0.05, 0.24) * w, q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, i % 3 ? 'rgba(96, 58, 20, 0.18)' : 'rgba(255, 246, 220, 0.20)'); q.addColorStop(1, 'rgba(96, 58, 20, 0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }
    if (rand() < 0.5) { x.strokeStyle = 'rgba(84, 46, 16, 0.42)'; const a = rand(0.2, 0.8) * w, b = rand(0.3, 0.8) * h, r = w * 0.17; for (let i = 0; i < 26; i++) { const t = rand(0, 6.28); x.lineWidth = rand(1, 5); x.beginPath(); x.arc(a, b, r + rand(-2, 2), t, t + rand(0.2, 0.7)); x.stroke(); } } // somebody's mug
    const fold = (ax, ay, bx, by) => { const n = 26, at = i => [ax + (bx - ax) * i / n + (ax === bx ? rand(-1.6, 1.6) : 0), ay + (by - ay) * i / n + (ay === by ? rand(-1.6, 1.6) : 0)], p = Array.from({ length: n + 1 }, (_, i) => at(i)); for (const [o, c, l] of [[2.2, 'rgba(50, 28, 10, 0.34)', 3.4], [0, 'rgba(255, 248, 226, 0.60)', 2.2]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); p.forEach(([a, b]) => x.lineTo(a + o, b + o)); x.stroke(); } };
    if (tough) { fold(0, h / 2 + rand(-6, 6), w, h / 2 + rand(-6, 6)); fold(w / 2 + rand(-6, 6), 0, w / 2, h); } else if (rand() < 0.7) fold(0, h * rand(0.42, 0.58), w, h * rand(0.42, 0.58)); // it came folded
    for (let i = 0; i < (tough ? 34 : 12); i++) { x.strokeStyle = `rgba(250, 240, 214, ${rand(0.2, 0.5)})`; x.lineWidth = rand(1, 3); const a = rand(0, w), b = rand(0, h), t = rand(0, 6.3), l = rand(6, 40); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(t) * l, b + Math.sin(t) * l, a + Math.cos(t + 0.6) * l * 1.6, b + Math.sin(t + 0.6) * l * 1.6); x.stroke(); }
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; // the edges have gone in places, and there's a tear or two
    for (let i = 0; i < 9; i++) { const side = Math.floor(rand(0, 4)), t = rand(0.05, 0.95), a = side < 2 ? t * w : side === 2 ? 0 : w, b = side > 1 ? t * h : side ? h : 0, r = rand(3, 11); x.beginPath(); x.ellipse(a, b, r * rand(0.6, 1.6), r * rand(0.6, 1.6), rand(0, 3), 0, 7); x.fill(); }
    for (let i = 0; i < (tough ? 3 : 1); i++) { const low = rand() < 0.5, a = rand(0.15, 0.85) * (low ? w : h), l = rand(18, 62), q = rand(-14, 14), at = (u, v) => low ? [u, h - v] : [w - v, u]; x.beginPath(); x.moveTo(...at(a - 4, -2)); x.lineTo(...at(a + q * 0.5 + 1, l * 0.5)); x.lineTo(...at(a + q, l)); x.lineTo(...at(a + q * 0.5 + 4, l * 0.45)); x.lineTo(...at(a + 7, -2)); x.fill(); }
    const c = rand(34, 74), left = rand() < 0.5, X = u => left ? u : w - u; x.beginPath(); x.moveTo(X(-2), h - c); x.lineTo(X(c * 0.95), h + 2); x.lineTo(X(-2), h + 2); x.fill(); // and a bottom corner has curled up
    x.globalCompositeOperation = 'source-over'; const f = x.createLinearGradient(X(c * 0.28), h - c * 0.28, X(c * 0.8), h - c * 0.8); f.addColorStop(0, '#f3e6c4'); f.addColorStop(0.65, '#cdb98f'); f.addColorStop(1, '#8d774f'); x.shadowColor = '#0009'; x.shadowBlur = 12; x.fillStyle = f; x.beginPath(); x.moveTo(X(0), h - c); x.quadraticCurveTo(X(c * 0.70), h - c * 0.86, X(c * 0.95), h); x.closePath(); x.fill(); x.restore();
  }
  function pin(x, a, b, colour, k) { x.save(); x.shadowColor = '#000b'; x.shadowBlur = 7; x.shadowOffsetX = 3 * k; x.shadowOffsetY = 4 * k; disc(x, a, b, 10.5 * k, colour); x.restore(); disc(x, a, b, 6 * k, '#ffffff38'); disc(x, a - 3 * k, b - 3.5 * k, 2.6 * k, '#ffffffd0'); }
  function tape(x, a, b, turn, worn) { x.save(); x.translate(a, b); x.rotate(turn); x.fillStyle = worn ? '#c9a75fa8' : '#efe7c8b0'; x.fillRect(-42, -15, 84, 30); x.fillStyle = '#ffffff30'; x.fillRect(-42, -9, 84, 5); x.restore(); }

  // Which are up this time, the biggest first, and how carelessly each was put up.
  const PINS = ['#b8262b', '#2558a8', '#2f7d46', '#d9a420', '#e8e6df'];
  const one = tile => ({ tile, ...(tile < 6 ? { w: 0.385, h: 0.545, tilt: any(-0.035, 0.035) } : { w: NOTES[tile - 6].w * 0.00066, h: NOTES[tile - 6].h * 0.00066, tilt: any(-0.11, 0.11) }), first: 1 + Math.floor(any(0, 1e6)) });
  const drawn = [...shuffled(POSTERS.map((_, i) => i)).slice(0, 4), ...shuffled(NOTES.map((_, i) => 6 + i)).slice(0, 5)].map(one), spare = {}; let up = drawn; // drawn: the ones for this visit; up: those with any that are always there, which rearrange.js knows about
  function choose(kept) { // each that's kept takes the place of another, so there are as many as ever
    const has = tile => kept.some(k => k.tile === tile), list = drawn.filter(p => has(p.tile) || !kept.some(k => k.instead === p.tile)); for (const { tile } of kept) if (!list.some(p => p.tile === tile)) { if (list.length >= drawn.length) { const i = list.findLastIndex(p => !has(p.tile) && p.tile < 6 === tile < 6); if (i >= 0) list.splice(i, 1); } list.push(spare[tile] ??= one(tile)); }
    if (list.map(p => p.tile).join() !== up.map(p => p.tile).join()) { up = list; api.version++; }
  }

  // ---- this year's calendar ---- A game for every month. The days that have gone are crossed off, and today has a ring round it.
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], CAL = { tile: 12, w: 0.31, h: 0.495 };
  const chequers = (x, a, b, n, m, s, dark, pale) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { x.fillStyle = (i + j) & 1 ? dark : pale; x.fillRect(a + i * s, b + j * s, s + 0.5, s + 0.5); } };
  const counter = (x, a, b, r, c, edge) => { x.fillStyle = edge; x.beginPath(); x.ellipse(a, b + r * 0.28, r, r * 0.62, 0, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, r * 0.62, 0, 0, 7); x.fill(); x.strokeStyle = edge; x.lineWidth = r * 0.07; x.beginPath(); x.ellipse(a, b, r * 0.68, r * 0.42, 0, 0, 7); x.stroke(); };
  const die = (x, a, b, s, turn, c, spots) => { x.save(); x.translate(a, b); x.rotate(turn); x.shadowColor = '#0007'; x.shadowBlur = 16; x.shadowOffsetY = 8; x.fillStyle = c; x.beginPath(); x.roundRect(-s, -s, 2 * s, 2 * s, s * 0.32); x.fill(); x.shadowColor = '#0000'; for (const [p, q] of spots) disc(x, p * s * 0.52, q * s * 0.52, s * 0.17, '#fff8e8'); x.restore(); };
  const glyph = (x, t, a, b, size, c) => { x.save(); x.font = `${size}px "Segoe UI Symbol", serif`; x.textAlign = 'center'; x.fillStyle = '#0005'; x.fillText(t, a + 6, b + 8); x.fillStyle = c; x.fillText(t, a, b); x.restore(); };
  const playing_ = (x, a, b, turn, t, suit, red) => { x.save(); x.translate(a, b); x.rotate(turn); x.shadowColor = '#0008'; x.shadowBlur = 14; x.fillStyle = '#fbf8ee'; x.beginPath(); x.roundRect(-62, -88, 124, 176, 11); x.fill(); x.shadowColor = '#0000'; x.fillStyle = red ? '#c22a24' : '#1d1d22'; x.textAlign = 'center'; x.font = `700 40px ${OLD}`; x.fillText(t, -38, -48); x.font = '90px "Segoe UI Symbol", serif'; x.fillText(suit, 0, 44); x.restore(); };
  const PICTURES = [ // each fills 512 by 320
    x => { x.fillStyle = '#2b4a63'; x.fillRect(0, 0, 512, 320); chequers(x, 0, 224, 11, 3, 48, '#16293a', '#dfe6ea'); glyph(x, '♚', 170, 254, 220, '#14181d'); glyph(x, '♛', 346, 254, 200, '#f1eee2'); },
    x => { x.fillStyle = '#8f2238'; x.fillRect(0, 0, 512, 320); playing_(x, 142, 176, -0.30, 'Q', '♥', 1); playing_(x, 256, 158, 0, 'K', '♥', 1); playing_(x, 370, 176, 0.30, 'A', '♥', 1); },
    x => { x.fillStyle = '#3c7a5b'; x.fillRect(0, 0, 512, 320); domino(x, 120, 168, -0.5, 6, 4, 1.15); domino(x, 256, 160, 0.06, 5, 5, 1.15); domino(x, 392, 168, 0.55, 3, 2, 1.15); },
    x => { chequers(x, 0, 0, 8, 5, 64, '#7a2f22', '#ecd9ab'); counter(x, 160, 222, 56, '#efe2c0', '#a98f5f'); counter(x, 160, 196, 56, '#efe2c0', '#a98f5f'); counter(x, 350, 128, 56, '#221d1c', '#5a504a'); counter(x, 288, 262, 56, '#221d1c', '#5a504a'); },
    x => { const c = ['#f3d36b', '#8fc3d8', '#f2ead2', '#e59a7c', '#a9cf86']; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { x.fillStyle = c[(i * 2 + j * 3) % 5]; x.fillRect(i * 86, j * 80, 86, 80); say(x, String((3 - j) * 6 + (j & 1 ? i + 1 : 6 - i)), j * 80 + 26, 22, PRINT, '#3a2f28', { at: i * 86 + 20, wide: 40 }); } x.lineCap = 'round'; for (const [w, k] of [[30, '#1f5a2c'], [20, '#57a83c']]) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.moveTo(96, 62); x.bezierCurveTo(230, 40, 60, 190, 200, 180); x.bezierCurveTo(300, 172, 200, 280, 300, 278); x.stroke(); } disc(x, 92, 62, 23, '#57a83c'); disc(x, 86, 54, 4.5, '#111'); disc(x, 102, 54, 4.5, '#111'); x.strokeStyle = '#7a4a1e'; x.lineWidth = 9; for (const d of [0, 42]) { x.beginPath(); x.moveTo(362 + d, 292); x.lineTo(410 + d, 40); x.stroke(); } for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(362 + i * 6, 292 - i * 31.5); x.lineTo(404 + i * 6, 292 - i * 31.5); x.stroke(); } },
    x => { x.fillStyle = '#e8b13a'; x.fillRect(0, 0, 512, 320); const S = [[-1, -1], [1, 1], [-1, 1], [1, -1]]; die(x, 130, 190, 66, -0.25, '#c2322a', [...S, [0, 0]]); die(x, 270, 118, 58, 0.30, '#2a62a8', [[-1, -1], [1, 1], [0, 0]]); die(x, 392, 206, 66, 0.12, '#2f7d46', [...S, [-1, 0], [1, 0]]); },
    x => { x.fillStyle = '#d2783c'; x.fillRect(0, 0, 512, 320); for (const [r, a, b] of [[142, '#1b1b1d', '#e9dcb8'], [128, '#b9302a', '#2f7a48'], [118, '#1b1b1d', '#e9dcb8'], [78, '#b9302a', '#2f7a48'], [68, '#1b1b1d', '#e9dcb8']]) for (let i = 0; i < 20; i++) { x.fillStyle = i & 1 ? a : b; x.beginPath(); x.moveTo(256, 160); x.arc(256, 160, r, (i - 0.5) * Math.PI / 10, (i + 0.5) * Math.PI / 10); x.fill(); } disc(x, 256, 160, 16, '#2f7a48'); disc(x, 256, 160, 8, '#b9302a'); },
    x => { x.fillStyle = '#9fd0e6'; x.fillRect(0, 0, 512, 320); x.fillStyle = '#1f4fae'; x.beginPath(); x.roundRect(66, 22, 380, 276, 14); x.fill(); const m = ['.......', '...y...', '..ry...', '.yrry..', 'rryyr.y']; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) disc(x, 100 + i * 52, 52 + j * 54, 20, { r: '#d23229', y: '#f3c62f' }[m[j][i]] || '#9fd0e6'); },
    x => { x.fillStyle = '#4a2c1c'; x.fillRect(0, 0, 512, 320); x.fillStyle = '#2e5a43'; x.fillRect(16, 16, 480, 288); for (let i = 0; i < 8; i++) for (const u of [0, 1]) { x.fillStyle = (i + u) & 1 ? '#e6d2a2' : '#a63a2a'; x.beginPath(); x.moveTo(16 + i * 60, u ? 304 : 16); x.lineTo(76 + i * 60, u ? 304 : 16); x.lineTo(46 + i * 60, u ? 176 : 144); x.fill(); } for (const [i, u, n, c] of [[1, 0, 3, '#f0e4c4'], [5, 0, 2, '#1f1b1b'], [3, 1, 4, '#1f1b1b'], [6, 1, 2, '#f0e4c4']]) for (let k = 0; k < n; k++) { disc(x, 46 + i * 60, u ? 280 - k * 42 : 40 + k * 42, 22, '#0004'); disc(x, 46 + i * 60, u ? 278 - k * 42 : 38 + k * 42, 20, c); } },
    x => { x.fillStyle = '#1f6b46'; x.fillRect(0, 0, 512, 320); x.strokeStyle = '#0d3a25'; x.lineWidth = 4; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 320); x.moveTo(0, i * 64); x.lineTo(512, i * 64); x.stroke(); } for (const [i, j, c] of [[2, 1, 0], [3, 1, 1], [3, 2, 0], [4, 2, 1], [5, 2, 1], [4, 3, 0], [3, 3, 1], [2, 2, 1], [5, 1, 0], [6, 3, 0]]) { disc(x, i * 64 + 35, j * 64 + 37, 26, '#0006'); disc(x, i * 64 + 32, j * 64 + 32, 26, c ? '#f4f1e6' : '#17171a'); } },
    x => { x.fillStyle = '#5a3a5c'; x.fillRect(0, 0, 512, 320); [['中', '#b3261e'], ['發', '#24703c'], ['八', '#23315e'], ['東', '#23315e']].forEach(([t, c], i) => { const a = 34 + i * 114, b = 66 + (i & 1) * 34; x.fillStyle = '#2c7a56'; x.beginPath(); x.roundRect(a + 9, b + 12, 98, 158, 13); x.fill(); x.fillStyle = '#f6efda'; x.beginPath(); x.roundRect(a, b, 98, 154, 13); x.fill(); x.fillStyle = c; x.textAlign = 'center'; x.font = '700 72px "Microsoft YaHei", "Yu Gothic", serif'; x.fillText(t, a + 49, b + 102); }); },
    x => { x.fillStyle = '#17463a'; x.fillRect(0, 0, 512, 320); for (let i = 0; i < 40; i++) disc(x, (i * 137) % 512, (i * 89) % 320, 2 + i % 3, '#f4f7f6b0'); playing_(x, 150, 172, -0.24, 'A', '♠', 0); playing_(x, 262, 160, 0.02, '10', '♦', 1); playing_(x, 372, 174, 0.27, 'J', '♣', 0); },
  ];
  function calendar(worn) {
    const s = document.createElement('canvas'), x = s.getContext('2d'), now = Daylight.now(), d = now.getDate(), m = now.getMonth(), y = now.getFullYear(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), rows = Math.ceil((first + days) / 7); s.width = TW; s.height = TH; seed = y * 12 + m + 5; for (let i = 0; i < 5; i++) rand();
    fill(x, '#fbf7ea'); x.save(); x.beginPath(); x.rect(0, 26, TW, 294); x.clip(); PICTURES[m](x); x.restore(); x.fillStyle = '#c8bfa6'; x.fillRect(0, 0, TW, 26); for (let i = 0; i < 17; i++) { disc(x, 16 + i * 30, 15, 6, '#3a3128'); x.strokeStyle = '#8c8c90'; x.lineWidth = 4; x.beginPath(); x.moveTo(16 + i * 30, 15); x.lineTo(16 + i * 30, 0); x.stroke(); } // wire along the top
    say(x, `${MONTHS[m]} ${y}`, 374, 50, OLD, '#26305c'); const W = 66, X = i => 58 + i * W, H = Math.min(56, 278 / rows), Y = j => 440 + j * H + (H - 40) / 2; 'MTWTFSS'.split('').forEach((t, i) => say(x, t, 412, 28, PRINT, i > 4 ? '#b3352a' : '#6d6a60', { at: X(i), wide: 40 }));
    for (let n = 1; n <= days; n++) {
      const k = first + n - 1, a = X(k % 7), b = Y(Math.floor(k / 7)) + 14; say(x, String(n), b, 38, PRINT, k % 7 > 4 ? '#b3352a' : '#26282e', { at: a, wide: 56, weight: 600 });
      if (n < d) { x.strokeStyle = '#4a4a4ecc'; x.lineWidth = 4.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(a - 19 + rand(-3, 3), b + 3 + rand(-3, 3)); x.lineTo(a + 19 + rand(-3, 3), b - 30 + rand(-3, 3)); x.stroke(); }
      if (n === d) { x.strokeStyle = '#d0231c'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 30; i++) { const t = -1.1 + i / 30 * 6.9; x.lineTo(a + Math.cos(t) * (29 + i * 0.12), b - 13 + Math.sin(t) * (23 + i * 0.10)); } x.stroke(); }
    }
    if (worn) { const g = x.createRadialGradient(256, 362, 200, 256, 362, 470); g.addColorStop(0, '#7a4a1a08'); g.addColorStop(1, '#6b3d1440'); x.fillStyle = g; x.fillRect(0, 0, TW, TH); }
    return s;
  }

  // It hangs by a loop of wire from a hook screwed into the wall, so there's some bare wall above it in its tile.
  function hook(x, page, l, t) {
    const W = TW - 2 * EDGE, H = TH - 2 * EDGE, c = l + W / 2, top = t + LOOP, w = W * 0.94; x.save(); x.shadowColor = '#000a'; x.shadowBlur = 7; x.shadowOffsetX = 4; x.shadowOffsetY = 5; x.drawImage(page, c - w / 2, top, w, H - LOOP); x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = '#8f9096'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(c - 74, top + 8); x.lineTo(c - 6, t + 36); x.quadraticCurveTo(c, t + 31, c + 6, t + 36); x.lineTo(c + 74, top + 8); x.stroke();
    disc(x, c, t + 15, 13, '#5d4a2c'); x.shadowColor = '#0000'; disc(x, c - 2, t + 13, 10, '#a98b52'); disc(x, c - 4, t + 11, 4, '#e6cf98'); // the plate of the hook
    for (const [k, v] of [[9, '#5d4a2c'], [6, '#b89a5e'], [2, '#ead7a6']]) { x.strokeStyle = v; x.lineWidth = k; x.beginPath(); x.moveTo(c, t + 15); x.lineTo(c, t + 32); x.quadraticCurveTo(c, t + 45, c + 11, t + 43); x.quadraticCurveTo(c + 18, t + 41, c + 17, t + 30); x.stroke(); } x.restore();
  }
  const LOOP = 78;

  // ---- what's always there ---- A piece somebody cut out of the local paper, and the light switch, whose tile is followed by how it looks when it's off.
  const NEWS = 13, SWITCH = 14, OWN = { [NEWS]: { w: 0.28, h: 0.41 }, [SWITCH]: { w: 0.115, h: 0.115 } };
  function news(x, worn) { // 512 by 748
    const W = 512, H = 748, ink = '#2b2926'; seed = 1913; for (let i = 0; i < 9; i++) rand(); x.save(); x.beginPath(); for (const [a, b] of [[10, 16], [150, 9], [318, 14], [503, 5], [499, 240], [506, 470], [500, 738], [330, 742], [170, 734], [6, 741], [12, 520], [5, 260]]) x.lineTo(a, b); x.closePath(); x.clip(); x.fillStyle = '#e9e3d2'; x.fillRect(0, 0, W, H); // the scissors weren't very straight
    x.globalAlpha = 0.10; for (let i = 0; i < 40; i++) { x.fillStyle = '#4a463e'; x.fillRect(24 + rand(0, 440), 20 + i * 18, rand(40, 200), 6); } x.globalAlpha = 1; // the other side shows through
    say(x, 'The Uffington Post', 74, 58, '"Old English Text MT", "Palatino Linotype", Georgia, serif', ink, { weight: 400, wide: 440 }); x.fillStyle = ink; x.fillRect(32, 90, 448, 3); x.fillRect(32, 113, 448, 1.5); say(x, 'Friday 13 September 1996', 109, 15, 'Georgia, serif', ink, { at: 34, align: 'left', weight: 400 }); say(x, '25p', 109, 15, 'Georgia, serif', ink, { at: 478, align: 'right', weight: 400 });
    say(x, 'UFO SPOTTED BY', 172, 62, HEAVY, ink, { weight: 400, wide: 448 }); say(x, 'LOCAL FARMER', 232, 66, HEAVY, ink, { weight: 400, wide: 448 });
    { // the photograph: it was dark, it was a long way off, and he was running
      const [l, t, w, h] = [32, 252, 448, 236]; x.save(); x.beginPath(); x.rect(l, t, w, h); x.clip(); const g = x.createLinearGradient(0, t, 0, t + h); g.addColorStop(0, '#55534f'); g.addColorStop(0.7, '#8c8981'); g.addColorStop(1, '#6f6c66'); x.fillStyle = g; x.fillRect(l, t, w, h);
      x.filter = 'blur(5px)'; x.fillStyle = '#2f2d2b'; x.beginPath(); x.moveTo(l - 20, t + h + 20); x.lineTo(l - 20, t + 186); x.quadraticCurveTo(l + 150, t + 150, l + 290, t + 182); x.quadraticCurveTo(l + 380, t + 200, l + w + 20, t + 172); x.lineTo(l + w + 20, t + h + 20); x.fill(); for (const [a, b, r] of [[66, 160, 22], [92, 168, 17], [394, 172, 20]]) disc(x, l + a, t + b, r, '#2a2826'); // hills and trees
      x.save(); x.translate(l + 262, t + 82); x.rotate(-0.16); for (const [d, a] of [[-9, 0.35], [7, 0.35], [0, 0.8]]) { x.globalAlpha = a; x.fillStyle = '#2b2a28'; x.beginPath(); x.ellipse(d, 0, 66, 11, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(d, -9, 25, 14, 0, 0, 7); x.fill(); } x.globalAlpha = 0.9; for (const d of [-44, -22, 0, 22, 44]) disc(x, d, 3, 4.2, '#e8e5da'); x.restore(); // and there it is
      x.filter = 'none'; for (let i = 0; i < 5200; i++) { x.fillStyle = rand() < 0.5 ? '#00000026' : '#ffffff20'; x.fillRect(l + rand(0, w), t + rand(0, h), 2.4, 2.4); } x.restore(); x.strokeStyle = ink; x.lineWidth = 1.5; x.strokeRect(l, t, w, h);
    }
    x.fillStyle = '#5a564e'; const words = (a, y, w, k, last = 1) => { for (let u = 0; u < w * last - 4;) { const n = Math.min(rand(8, 34), w * last - u); x.fillRect(a + u, y, n, k); u += n + 5; } }; words(32, 497, 448, 5, 0.74); // the caption, and then what he had to say about it
    for (let c = 0; c < 3; c++) { const a = 32 + c * 153; for (let i = 0; i < 19; i++) { if (c === 1 && i > 7 && i < 11) continue; x.globalAlpha = rand(0.72, 0.95); words(a + (i % 7 ? 0 : 9), 518 + i * 11, 142 - (i % 7 ? 0 : 9), 5.4, i % 7 === 6 ? rand(0.35, 0.8) : 1); } x.globalAlpha = 1; if (c) { x.fillStyle = '#8f897b'; x.fillRect(a - 7, 516, 1, 206); x.fillStyle = '#5a564e'; } } say(x, '“It hummed”', 628, 25, 'Georgia, serif', ink, { at: 256, wide: 138 });
    if (worn) age(x, W, H, false); x.restore(); pin(x, 262, 26, '#b8262b', 1.1);
  }
  function rocker(x, worn, on) { // an old square one, 512 by 512: gone yellow, and grubby round the edges where hands have missed it in the dark
    seed = 404; for (let i = 0; i < 9; i++) rand(); const l = 44, w = 424, grad = (a, b, ...c) => { const g = x.createLinearGradient(0, a, 0, b); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
    x.save(); x.shadowColor = '#000c'; x.shadowBlur = 26; x.shadowOffsetX = 10; x.shadowOffsetY = 16; x.fillStyle = '#b9ae94'; x.beginPath(); x.roundRect(l, l, w, w, 44); x.fill(); x.restore(); x.fillStyle = grad(l, l + w, '#fffdf2', '#e3dcc8 '.trim(), '#a89d84'); x.beginPath(); x.roundRect(l, l, w, w, 44); x.fill(); x.fillStyle = grad(l + 14, l + w - 14, '#efe9d9', '#e6dfcd', '#dcd4bf'); x.beginPath(); x.roundRect(l + 13, l + 13, w - 26, w - 26, 34); x.fill();
    if (worn) { x.save(); x.beginPath(); x.roundRect(l, l, w, w, 44); x.clip(); const g = x.createRadialGradient(256, 256, 96, 256, 256, 310); g.addColorStop(0, '#6e4a1e00'); g.addColorStop(0.55, '#6e4a1e30'); g.addColorStop(1, '#5a3a16a8'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 150; i++) { const t = rand(0, 6.283), d = rand(150, 290), a = 256 + Math.cos(t) * d, b = 256 + Math.sin(t) * d, r = rand(5, 30), q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(74, 46, 16, ${rand(0.06, 0.24)})`); q.addColorStop(1, 'rgba(74, 46, 16, 0)'); x.fillStyle = q; x.fillRect(a - r, b - r, 2 * r, 2 * r); } x.restore(); }
    for (const a of [100, 412]) { disc(x, a + 1, 259, 20, '#00000050'); disc(x, a, 256, 17, '#4a443a'); disc(x, a - 2, 253, 13, '#6f675a'); x.save(); x.translate(a, 256); x.rotate(a < 200 ? 0.5 : -0.3); x.fillStyle = '#1f1b16'; x.fillRect(-14, -2.6, 28, 5.2); x.restore(); } // its two screws
    x.fillStyle = '#3a342a'; x.beginPath(); x.roundRect(207, 170, 98, 172, 12); x.fill(); const [a, b] = [213, 299], half = (y0, y1, c) => { x.fillStyle = c; x.fillRect(a, y0, b - a, y1 - y0); }; x.save(); x.beginPath(); x.roundRect(a, 176, b - a, 160, 8); x.clip(); // the rocker's pressed in at the bottom when it's on
    if (on) { half(176, 256, grad(176, 256, '#ffffff', '#fbf7ea', '#f1ead8')); half(256, 336, grad(256, 336, '#e4dcc8', '#c9bfa8', '#988e78')); half(176, 184, '#ffffff'); } else { half(176, 256, grad(176, 256, '#8f8571', '#b9af99', '#d6cdb8')); half(256, 336, grad(256, 336, '#f3ecdb', '#fffdf4', '#ffffff')); half(328, 336, '#cfc6b0'); } half(254, 257, '#00000018'); x.restore();
  }
  function papers(worn) {
    const c = document.createElement('canvas'), all = c.getContext('2d'); c.width = TW * COLS; c.height = TH * ROWS;
    for (const p of up) {
      const n = p.tile - 6, note = NOTES[n], w = note ? note.w : TW, h = note ? note.h : TH, s = document.createElement('canvas'), x = s.getContext('2d'), k = TW / w; s.width = TW; s.height = TW * h / w; x.scale(k, k); seed = p.first; for (let i = 0; i < 9; i++) rand();
      if (note) note.paint(x); else POSTERS[p.tile](x); if (!note && rand() < 0.75) { x.save(); x.translate(rand(226, 286), rand(474, 494)); x.rotate(rand(-0.13, -0.05)); x.shadowColor = '#0008'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.fillStyle = '#fbf7ea'; x.fillRect(-168, -36, 336, 68); x.shadowColor = '#0000'; say(x, `Won by ${who(Math.floor(rand(0, 10)))}!`, 15, 46, HAND, '#1c2f86', { at: 0, wide: 300 }); x.restore(); } // a slip stuck on afterwards
      if (worn && !note?.clear) age(x, w, h, !note); else if (worn) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#8a6a3c4c'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
      const m = w * 0.05, colour = pick(PINS); if (note?.clear) pin(x, 180, 60, colour, 0.9); else if (rand() < 0.65 || !note) { for (const [a, b] of note ? [[w / 2 + rand(-20, 20), m]] : [[m, m], [w - m, m], [m, h - m], [w - m, h - m]].slice(0, worn ? 2 : 4)) pin(x, a, b, colour, note ? 1.0 : 1.1); } else { tape(x, w * 0.10, h * 0.03, -0.7 + rand(-0.1, 0.1), worn); tape(x, w * 0.90, h * 0.03, 0.7 + rand(-0.1, 0.1), worn); }
      all.drawImage(s, (p.tile % COLS) * TW + EDGE, Math.floor(p.tile / COLS) * TH + EDGE, TW - 2 * EDGE, TH - 2 * EDGE);
    }
    for (const [tile, paint] of [[NEWS, news], [SWITCH, x => rocker(x, worn, true)], [SWITCH + 1, x => rocker(x, worn, false)]]) { const s = document.createElement('canvas'); s.width = TW; s.height = tile === NEWS ? 748 : TW; paint(s.getContext('2d'), worn); all.drawImage(s, (tile % COLS) * TW + EDGE, Math.floor(tile / COLS) * TH + EDGE, TW - 2 * EDGE, TH - 2 * EDGE); }
    hook(all, calendar(worn), (CAL.tile % COLS) * TW + EDGE, Math.floor(CAL.tile / COLS) * TH + EDGE); return c;
  }

  // Finds a place for as many of them as there's room for. `zones` are the bare parts of the walls, `avoid`
  // is what's in the way there, both as { side, l, t, r, b } (and how many a zone may have, if that matters), and `metre` is how long one is. side is 1 for the wall with the window in it.
  const start = 1 + Math.floor(any(0, 1e6));
  const NUDGES = Array.from({ length: 441 }, (_, i) => [(i % 21 - 10) / 20, (Math.floor(i / 21) - 10) / 20]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); // nowhere first, and then further and further from it
  let tried = 0; // how big the room was the last time we looked for places
  function hang(zones, avoid, metre, place, more, own = []) { // own: what's always there, and where; place: where the calendar goes; more: whether any that there wasn't room for before can go up now
    seed = start; for (let i = 0; i < 9; i++) rand(); const taken = [...avoid], out = [], kept = api.kept(); choose(kept);
    for (const k of kept) { const p = up.find(p => p.tile === k.tile), hw = p.w * metre / 2, hh = p.h * metre / 2, c = Math.abs(Math.cos(k.turn)), s = Math.abs(Math.sin(k.turn)), w = hw * k.wide * c + hh * k.high * s, h = hh * k.high * c + hw * k.wide * s; taken.push({ side: k.side, l: k.x - w, r: k.x + w, t: k.y - h, b: k.y + h }); out.push({ side: k.side, x: k.x, y: k.y, hw: hw * TW / (TW - 2 * EDGE), hh: hh * TH / (TH - 2 * EDGE), c: Math.cos(k.turn), s: Math.sin(k.turn), tile: k.tile }); }
    { const k = Math.min(1, (place.r - place.l) / (CAL.w * metre), (place.b - place.t) / (CAL.h * metre)), hw = CAL.w * metre * k / 2, hh = CAL.h * metre * k / 2, x = (place.l + place.r) / 2, y = place.t + hh; if (k > 0.45) { taken.push({ side: place.side, l: x - hw, r: x + hw, t: y - hh, b: y + hh }); out.push({ side: place.side, x, y, hw: hw * TW / (TW - 2 * EDGE), hh: hh * TH / (TH - 2 * EDGE), c: 1, s: 0, tile: CAL.tile }); } }
    for (const p of own) { const { w, h } = OWN[p.tile], hw = w * metre / 2, hh = h * metre / 2; taken.push({ side: p.side, l: p.x - hw, r: p.x + hw, t: p.y - hh, b: p.y + hh }); out.push({ side: p.side, x: p.x, y: p.y, hw: hw * TW / (TW - 2 * EDGE), hh: hh * TH / (TH - 2 * EDGE), c: Math.cos(p.tilt), s: Math.sin(p.tilt), tile: p.tile }); }
    // Each is given its place once, as [which part of the wall, how far across it, how far down it], and never hangs anywhere else while the shed's open. When the window's another shape and something's in the way, it's as near to there as it can be.
    const clear = (z, x, y, w, h, gap) => taken.every(o => o.side !== z.side || x + w + gap < o.l || x - w - gap > o.r || y + h + gap < o.t || y - h - gap > o.b);
    const at = (z, u, v, w, h, gap) => { const a = z.r - z.l - 2 * w, b = z.b - z.t - 2 * h, x = z.l + w + a * u, y = z.t + h + b * v; if (a < 0 || b < 0 || !clear(z, x, y, w, h, gap)) return; taken.push({ side: z.side, l: x - w, r: x + w, t: y - h, b: y + h }); if (z.most) z.most--; return { side: z.side, x, y }; };
    const put = (p, spot, gap) => { const hw = p.w * metre / 2, hh = p.h * metre / 2, s = Math.abs(Math.sin(p.tilt)), found = at(zones[spot[0]], spot[1], spot[2], hw + hh * s, hh + hw * s, gap * metre); if (found) out.push({ ...found, hw: hw * TW / (TW - 2 * EDGE), hh: hh * TH / (TH - 2 * EDGE), c: Math.cos(p.tilt), s: Math.sin(p.tilt), tile: p.tile }); return found; };
    const free = up.filter(p => !kept.some(k => k.tile === p.tile)); for (const p of free) if (p.place) NUDGES.some(([a, b]) => { const [n, u, v] = p.place, x = u + a, y = v + b; return x >= 0 && x <= 1 && y >= 0 && y <= 1 && put(p, [n, x, y], 0); });
    if (metre > tried * 1.02 && (more || !tried)) {
      tried = metre; for (const p of free) for (let i = 0; i < 60 && !p.place && out.length < ROOM; i++) { const spot = [Math.floor(rand(0, zones.length)), rand(), rand()]; if (zones[spot[0]].most !== 0 && put(p, spot, 0.045)) p.place = spot; }
    }
    return out.slice(0, MOST);
  }
  const ROOM = 12, MOST = 12; // the calendar, what's always there, and up to nine more

  // ---- the rug ---- Seventies waves in thick wool that never took the dye quite evenly, made one knot at a time.
  const KNOTS = [312, 214], EDGING = 12, RUG = { w: 1.82, h: 1.25, x: any(-0.10, 0.10), z: any(-0.04, 0.06), turn: any(-0.13, 0.13) };
  function rug(worn) {
    const [N, M] = KNOTS, c = document.createElement('canvas'), x = c.getContext('2d'), K = 5, F = EDGING; c.width = N * K + 2 * F; c.height = M * K + 2 * F; seed = 77;
    const GROUND = [76, 40, 34], BANDS = [[206, 158, 74], [190, 106, 60], [150, 74, 50], [122, 58, 44], [98, 48, 39]], WARP = [150, 126, 96];
    // Three waves run the length of it, each a band of five colours that doubles back on itself. b is how far across the band we are: it's measured from the middle of the bends on one side, and up to the bends on the other.
    const BEND = 26, REACH = 12, WIDE = 4.2, FROM = (BEND - 5 * WIDE) / 2, near_ = (v, odd) => { const q = ((v / BEND + odd) % 2 + 2) % 2; return Math.min(q, 2 - q) * BEND; };
    const knot = (i, j) => {
      if (Math.min(i, N - 1 - i, j, M - 1 - j) < 2) return GROUND; // bound round the edge
      const row = M / 3, v = j - row * (Math.floor(j / row) + 0.5), u = i - 9, b = v > -REACH ? Math.hypot(Math.max(v - REACH, 0), near_(u, 0)) : BEND - Math.hypot(v + REACH, near_(u, 1)), n = Math.floor((b - FROM) / WIDE); return BANDS[4 - n] || GROUND;
    };
    const G = 24, v = Array.from({ length: (G + 2) * (G + 2) }, () => rand()), soft = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, s = t => t * t * (3 - 2 * t), at = (p, q) => v[(q % G) * (G + 2) + p % G]; return (at(i, j) * (1 - s(f)) + at(i + 1, j) * s(f)) * (1 - s(g)) + (at(i, j + 1) * (1 - s(f)) + at(i + 1, j + 1) * s(f)) * s(g); };
    for (let j = 0; j < M; j++) { const row = 0.92 + 0.16 * soft(3.3, j / 9); for (let i = 0; i < N; i++) {
      const e = Math.min(i, N - 1 - i, j, M - 1 - j); if (worn && e < 3 && soft(i / 5 + 3, j / 5 + 3) > 0.62 + 0.12 * e) continue; // nibbled at the edges
      let k = knot(i, j).map(q => q * row * rand(0.88, 1.10)); if (worn) { const patch_ = 0.6 * soft(i / 34 + 2, j / 34 + 5) + 0.4 * soft(i / 9, j / 9 + 7), walk = Math.exp(-(((i - N * 0.46) / 84) ** 2) - ((j - M * 0.55) / 50) ** 2), fade = 0.20 + 0.20 * walk, grey = (k[0] * 0.4 + k[1] * 0.45 + k[2] * 0.15); k = k.map((q, n) => q + (grey * 0.55 + [92, 80, 62][n] * 0.5 - q) * fade); const bare = Math.max(0, Math.min(1, (patch_ + walk * 0.22 - 0.72) * 7)) * 0.75; k = k.map((q, n) => q + (WARP[n] * rand(0.72, 1) - q) * bare); const dirt = Math.max(0, Math.min(1, (soft(i / 26 + 11, j / 26 + 1) - 0.62) * 4)) * 0.42; k = k.map((q, n) => q * (1 - dirt) + [46, 31, 18][n] * dirt); }
      const css = f => `rgb(${k.map(q => Math.min(255, q * f)).join()})`, X = F + i * K, Y = F + j * K; x.fillStyle = css(0.72); x.fillRect(X, Y, K, K); x.fillStyle = css(1.10); x.fillRect(X + 0.4, Y + 0.3, K - 1.6, K - 1.8); x.fillStyle = css(1.26); x.fillRect(X + 1, Y + 0.6, 1.8, 1.8); } }
    x.lineCap = 'round'; if (worn) for (let i = 0; i < 70; i++) { x.strokeStyle = pick(['#c8903f90', '#5a2a1c90', '#b0623a80']); x.lineWidth = rand(1, 2.2); const a = rand(F, c.width - F), b = rand(0, c.height), t = rand(0, 6.3); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(t) * 14, b + Math.sin(t) * 14, a + Math.cos(t + 1) * 22, b + Math.sin(t + 1) * 22); x.stroke(); } // loose ends
    return c;
  }

  // ---- the clock ---- Only its face: the hands are drawn by the shader, as they move.
  function dial(worn) {
    const S = 512, c = document.createElement('canvas'), x = c.getContext('2d'), C = S / 2; c.width = c.height = S; seed = 5; x.fillStyle = worn ? '#e9dcb6' : '#f6f1e2'; x.fillRect(0, 0, S, S); x.save(); x.translate(C, C);
    for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * Math.PI / 30); x.fillStyle = '#1c1a18'; if (i % 5) x.fillRect(-1.5, -226, 3, 13); else x.fillRect(-4, -228, 8, 22); x.restore(); }
    x.strokeStyle = '#1c1a18'; x.lineWidth = 2; for (const r of [228, 212]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.fillStyle = '#1c1a18'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 62px ${OLD}`; for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; x.fillText(i, Math.sin(a) * 170, -Math.cos(a) * 170 + 3); }
    x.font = `italic 600 25px ${OLD}`; x.fillStyle = '#4a4038'; x.fillText('Winnie’s', 0, -76); x.restore();
    if (worn) { const g = x.createRadialGradient(C, C, 90, C, C, 250); g.addColorStop(0, '#8a5a1e00'); g.addColorStop(1, '#6e421480'); x.fillStyle = g; x.fillRect(0, 0, S, S); for (let i = 0; i < 90; i++) { const a = rand(0, S), b = rand(0, S), r = rand(1, 7); disc(x, a, b, r, `rgba(104, 62, 22, ${rand(0.06, 0.26)})`); } x.strokeStyle = '#5a3a1a3c'; x.lineWidth = 1.6; for (let i = 0; i < 5; i++) { x.beginPath(); let a = rand(60, 450), b = rand(60, 450); x.moveTo(a, b); for (let k = 0; k < 9; k++) x.lineTo(a += rand(-16, 22), b += rand(-20, 20)); x.stroke(); } } // yellowed, with fine cracks
    return c;
  }
  const api = { version: 0, visit: start, kept: () => [], NAMES: ['Draughts', 'Chess', 'Dominoes', 'Backgammon', 'Snakes and Ladders', 'Games weekend', 'House rules', 'Dominoes scores', 'Mate in two?', 'Borrowed a game?', 'Shopping list', 'Rosette'], papers, hang, rug, dial, RUG: { ...RUG, w: RUG.w * (1 + 2 * EDGING / (5 * KNOTS[0])), h: RUG.h * (1 + 2 * EDGING / (5 * KNOTS[1])) }, NEWS, SWITCH, MOST, COLS, ROWS }; // version goes up when different ones are hung
  return api;
})();
