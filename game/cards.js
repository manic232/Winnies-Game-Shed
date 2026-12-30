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
  const over = i => -0.70 + i * 0.20, down_ = across => (i, n, down) => spread(n, down).map(z => [across(i), z]), one = () => 0;
  const FREECELL = { column: over, pile: down_(over), stock: [0, TOP], waste: [0, TOP], home: i => [over(i + 4), TOP], free: i => [over(i), TOP], slid: one, half: 0.80, fan }, KLONDIKE = { column, pile: down_(column), stock, waste, home, free: () => [0, TOP], slid: one, half: 0.80, fan }; // FreeCell has eight columns, with its free cells and home piles along the back
  const ten = i => (i - 4.5) * 0.198, SPIDER = { column: ten, pile: down_(ten), stock: [ten(0), TOP], waste: [0, TOP], home: i => [-0.290 + i * 0.154, TOP], free: () => [0, TOP], slid: i => Math.min(4, Math.floor(i / 10)) * 0.024, half: 1, fan }; // slid: how far along each card of the pack is. Spider's is in tens, one for each row that's still to be dealt
  const inRow = i => { const r = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2); return [r, i - r * (r + 1) / 2]; }, heap = i => { const [r, n] = inRow(i); return [(n - r / 2) * 0.207, TOP + r * 0.158]; }, PYRAMID = { column: i => heap(i)[0], pile: i => [heap(i)], stock, waste, home: () => [-stock[0], TOP], free: () => [0, TOP], slid: one, half: 0.80, fan: 0.036 }; // each card has a place of its own
  const laid = game => game?.cells ? FREECELL : game?.game === 'spider' ? SPIDER : game?.game === 'pyramid' ? PYRAMID : KLONDIKE; // half: how far it all reaches to each side of the middle
  const face = (k, game) => game?.suits ? k % (13 * game.suits) : k; // which card it is. Spider has two packs, with the spades standing in for the rest, or the spades and the hearts, if it's played with fewer suits
  const THICK = 0.0012;
  // How far down its column each card of a pile goes. They close up when there are too many for the table.
  function spread(n, down) {
    let a = 0.036, b = 0.066; const room = END - FIRST - H / 2, up = Math.max(0, n - down - 1), want = () => Math.min(down, n - 1) * a + up * b;
    if (want() > room) { a = Math.max(0.020, a * room / want()); b = Math.min(b, (room - Math.min(down, n - 1) * a) / Math.max(1, up)); }
    return Array.from({ length: n }, (_, k) => FIRST + Math.min(k, down) * a + Math.max(0, k - down) * b);
  }

  let RED_ = RED, INK_ = INK; // what the suits are printed in
  // ---- drawing ---- Everything's drawn round the middle of the card, and the suits are shapes, so they don't depend on which fonts there are.
  const outline = (x, w = W, h = H, r = ROUND) => { x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, r); };
  function suit(x, s, px, py, k, up = 1) {
    x.save(); x.translate(px, py); x.scale(k, k * up); x.fillStyle = s === 1 || s === 2 ? RED_ : INK_; x.beginPath();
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

  // ---- the jacks, queens and kings ---- The old English pattern: half of one's drawn, and the other half's the same turned round. Places are in thousandths of a
  // unit from the middle of the card, so the frame goes from -59 to 59 across, and up to -103. Everything's flat colour with a dark line round it, as if it were printed.
  const FRAME = { w: 118, h: 207 }, C = { red: '#cf2027', blue: '#1f4c9c', gold: '#f0a028', ink: '#16161a', white: '#fbf7ee', line: '#27478f' };
  function court(x, n, s) {
    const paths = {}, P = d => paths[d] ??= new Path2D(d), f = (fill, d, w = 1, c = C.ink) => { if (fill) { x.fillStyle = fill; x.fill(P(d)); } if (w) { x.strokeStyle = c; x.lineWidth = w; x.stroke(P(d)); } }, l = (d, w = 0.8, c = C.line) => f(null, d, w, c);
    const inside = (d, fn) => { x.save(); x.clip(P(d)); fn(); x.restore(); }, dots = (c, r, ...list) => { x.fillStyle = c; for (const [a, b] of list) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } }, pip = (a, b, k, c, up = 1) => { x.save(); if (c) { const was = [RED_, INK_]; RED_ = INK_ = c; suit(x, s, a, b, k, up); [RED_, INK_] = was; } else suit(x, s, a, b, k, up); x.restore(); };
    const along = (d, fn, x0, y0, x1, y1, step) => inside(d, () => { const L = Math.hypot(x1 - x0, y1 - y0), t = Math.atan2(y1 - y0, x1 - x0); x.save(); x.translate(x0, y0); x.rotate(t); for (let i = 0; i * step <= L; i++) { x.save(); x.translate(i * step, 0); fn(i); x.restore(); } x.restore(); }); // a pattern along a strip
    const warm = s === 1 || s === 2, A = warm ? C.red : C.blue, B = warm ? C.blue : C.red; x.lineJoin = x.lineCap = 'round';
    const eye = (a, b, d, w = 3.4) => { f(C.white, `M${a - w} ${b}Q${a} ${b - 3} ${a + w} ${b}Q${a} ${b + 1.9} ${a - w} ${b}Z`, 0.75, C.ink); dots(C.ink, 1.15, [a + d, b - 0.3]); l(`M${a - w * 1.18} ${b - 3.4}Q${a - w * 0.2} ${b - 6} ${a + w * 1.18} ${b - 3.6}`, 1, C.ink); };
    // Every head's turned a little to one side, as they are on real ones. They're all drawn looking to our left: the face is over that way, with a few small curls showing past the far cheek, and on the near side the hair hangs down in front of the ear and rolls up at the bottom. The ones that look right are the same the other way round.
    const right_ = { 13: [0, 2], 12: [0, 2], 11: [1, 3] }[n].includes(s), head = fn => { x.save(); if (right_) { x.translate(8, 0); x.scale(-1, 1); } fn(); x.restore(); };
    const curls = (a, c, ink_) => { f(c, `M${a + 3} -86C${a - 4} -87 ${a - 7} -81 ${a - 2.5} -78.500C${a - 9} -79 ${a - 10} -71 ${a - 3} -70C${a - 10} -70 ${a - 11} -61.500 ${a - 3.5} -60.500C${a - 1.500} -60.300 ${a + 1} -61 ${a + 3} -63Z`, 1); l(`M${a} -83.500C${a - 3} -83.500 ${a - 3.500} -81 ${a - 1} -80.500M${a - 0.500} -76C${a - 5} -76 ${a - 6} -72.500 ${a - 2.500} -72.500M${a - 0.500} -67.500C${a - 6} -67.500 ${a - 6.500} -63 ${a - 3} -63`, 0.75, ink_); };
    const curtain = (a, w, c, ink_) => { // from a, and w wide
      const e = a + w, d = `M${a} -88L${e} -88C${e + 0.8} -78 ${e} -69 ${e + 2.500} -64C${e + 5.500} -60.500 ${e + 11} -61.500 ${e + 12} -56.500C${e + 12.500} -51 ${e + 6} -48.500 ${e} -48.500C${a + 3} -48.500 ${a - 0.500} -53 ${a} -60Z`; f(c, d, 1);
      inside(d, () => { for (let i = 1; i < 6; i++) { const u = a + w * i / 6; l(`M${u} -88C${u + 0.6} -78 ${u - 0.3} -70 ${u + 1.500} -${62 - i * 0.2}C${u + 4} -${57 - i * 0.7} ${u + 9} -${56 - i * 0.9} ${e + 13} -${52 + i * 1.500}`, 0.75, ink_); } }); f(null, d, 1);
      f(c, `M${a + 0.2} -58C${a + 0.500} -63 ${a + 8.500} -63 ${a + 8.500} -56C${a + 8.500} -49.500 ${a + 0.8} -48.500 ${a + 0.2} -54Z`, 0.9); l(`M${a + 2.4} -55.500C${a + 2.500} -59.500 ${a + 6.500} -59.500 ${a + 6.500} -56C${a + 6.500} -53 ${a + 3.800} -53 ${a + 4.200} -55.500`, 0.75, ink_); }; // the end of the roll
    const gem = (a, b, w, h, c) => f(c, `M${a} ${b - h}L${a + w} ${b}L${a} ${b + h}L${a - w} ${b}Z`, 0.7), rose = (a, b, r, c, mid = C.gold) => { for (let i = 0; i < 5; i++) { const t = i * TAU / 5 - 1.57; x.beginPath(); x.arc(a + Math.cos(t) * r, b + Math.sin(t) * r, r * 0.72, 0, TAU); x.fillStyle = c; x.fill(); x.strokeStyle = C.ink; x.lineWidth = 0.6; x.stroke(); } dots(mid, r * 0.55, [a, b]); };
    const hand = (a, b, k = 1) => { x.save(); x.translate(a, b); x.scale(k, 1); f(C.white, 'M-7 -5Q-1 -8 5 -6Q8 -4 7 -1Q8 1 6.500 3Q6 6 2 6.500L-6 6Z', 0.9); l('M0 -2.500L6.500 -1.500M0 0.800L6.600 1.200M-0.500 3.800L5 4.200', 0.7, C.ink); x.restore(); };
    if (n === 13) {
      // what's behind him: a sword, or the king of diamonds' axe
      if (s === 2) { f(C.gold, 'M44 -101L49 -101L49 0L44 0Z', 0.9); f(C.white, 'M44 -92C36 -98 30 -92 28 -84C27 -78 30 -70 36 -66C38 -72 41 -74 44 -74Z', 1); l('M41 -90C35 -92 32 -86 32 -80C32 -76 34 -73 36 -71', 0.8); }
      else { f(C.white, 'M41 -28L41 -92L46.500 -101L52 -92L52 -28Z', 1); l('M44.700 -30L44.700 -90M48.300 -30L48.300 -90', 0.8); f(C.gold, 'M35 -30L58 -30L58 -25L35 -25Z', 0.9); }
      // the robe: a side of each colour, with the front of it down the middle
      const left = 'M-59 -34C-52 -46 -38 -50 -18 -47L-4 -40L-14 4L-59 4Z', right = 'M59 -34C52 -46 40 -50 26 -47L12 -40L20 4L59 4Z', front_ = 'M-18 -47L4 -30L26 -47L24 4L-18 4Z';
      f(A, left); f(C.ink, right); inside(left, () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) pip(-54 + i * 11 + (j % 2) * 5.5, -40 + j * 12, 6.5, C.white); }); inside(right, () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) gem(20 + i * 10 + (j % 2) * 5, -42 + j * 10, 2.6, 4, j % 2 ? C.gold : B); });
      f(C.gold, front_); inside(front_, () => { for (let i = 0; i < 6; i++) f(i % 2 ? C.red : C.ink, `M-20 ${-42 + i * 9}L4 ${-26 + i * 9}L28 ${-42 + i * 9}L28 ${-38 + i * 9}L4 ${-22 + i * 9}L-20 ${-38 + i * 9}Z`, 0); }); f(null, front_);
      for (const d of [-1, 1]) { const m = (a, b) => `${4 + d * a} ${b}`, trim = `M${m(17, -50)}C${m(26, -36)} ${m(18, -18)} ${m(20, 4)}L${m(28, 4)}C${m(26, -18)} ${m(35, -34)} ${m(26, -50)}Z`; f(C.white, trim); for (const [a, b] of [[24.500, -42], [26.500, -33], [24, -24], [23.500, -14], [24, -5]]) { x.save(); x.translate(4 + d * a, b); x.fillStyle = C.ink; x.beginPath(); x.ellipse(0, 0, 1.2, 2.3, d * 0.3, 0, TAU); x.fill(); x.restore(); } } // ermine
      // his sleeves and hands
      const cuff = 'M-59 -26L-40 -17L-44 -1L-59 -4Z'; f(C.gold, cuff); along(cuff, i => f(i % 2 ? C.red : C.ink, 'M-1.500 -14L1.500 -14L1.500 14L-1.500 14Z', 0), -56, -14, -40, -8, 4.5); f(null, cuff); hand(-35, -8); const cuff2 = 'M59 -20L48 -16L48 0L59 2Z'; f(B, cuff2); f(C.gold, 'M50 -15L54 -16.500L54 1L50 0Z', 0.7); hand(44, -10, -1);
      // his hair, in curls, and then his face and his beard
      head(() => {
      curls(-10, C.white, C.line); curtain(10, 11, C.white, C.line);
      f(C.white, 'M-10.500 -88L10.500 -88L10.500 -60C6 -55 -4 -54 -8 -60C-9.600 -63.500 -10.200 -67 -10.300 -70.500C-10.400 -73 -11 -74.500 -11 -77C-11.200 -80.500 -11 -84 -10.500 -88Z', 1); eye(-6.900, -75.500, -0.3, 2.7); eye(3.100, -75.500, -0.4, 3.5); l('M-3.600 -78.500C-3.400 -74 -5 -70.500 -5.400 -68.400C-5.100 -66.900 -3 -66.600 -1.300 -67.400M-0.500 -70C0.600 -69.200 0.700 -67.700 -0.200 -67.100', 0.9, C.ink); l('M7.800 -72.500C8 -70 7 -68 5.800 -66.800', 0.6);
      x.save(); x.translate(-3.6, 0); x.scale(0.93, 1);
      f(C.white, 'M-0.500 -64C-3.500 -66.500 -6 -63.500 -9.500 -66C-11.500 -58 -9.500 -49 -5.500 -44.500C-4.500 -40.500 -1.500 -37 1 -34C5 -37 10 -40 11.500 -44C16.500 -48 18.500 -58 16.500 -67.500C11.500 -62.500 5 -67 -0.500 -64Z', 1); l('M-0.500 -64C-3 -65 -5.500 -60.500 -8.300 -61.500M-0.500 -64C5 -65 9.500 -59.500 14.500 -61M-6.500 -57C-6 -51 -4 -47 -2.500 -40.500M12.500 -57C11.500 -51 8.500 -46.500 5.500 -40M-3 -54C-2.500 -49 -1 -45 -0.300 -38M6.500 -54.500C5.500 -49 3.500 -44.500 2.500 -38', 0.8); l('M-3.800 -59.700Q-1.200 -57.700 3.200 -59.500', 1.5, C.red); x.restore();
      // his crown
      x.save(); x.translate(4.500, 0); x.scale(1.14, 1); x.translate(-4, 0);
      f(C.red, 'M-10 -87C-12 -93 -13 -97 -12 -100L20 -100C21 -97 20 -93 18 -87Z', 0.9); f(C.gold, 'M-11 -87L-17 -101L-9 -96L-5 -102L-0.500 -96L4 -102.500L8.500 -96L13 -102L17 -96L25 -101L19 -87Z', 1); dots(C.red, 1.2, [-10, -92.500], [18, -92.500]); dots(A === C.red ? C.blue : A, 1.5, [-4.800, -92.500], [1.300, -94], [8.600, -92.700]); f(C.ink, 'M-12 -89.500Q4 -85.500 20 -89.500L19.500 -84.500Q4 -80.500 -11.500 -84.500Z', 0.8); dots(C.gold, 1.1, [-8, -86.200], [-4, -85.200], [0, -84.600], [4, -84.300], [8, -84.600], [12, -85.200], [16, -86.200]); x.restore();
      });
    } else if (n === 12) {
      // her gown, and the bands across it
      const gown = 'M-59 -26C-46 -46 -24 -50 -14 -47L22 -47C36 -50 52 -44 59 -26L59 4L-59 4Z'; f(A, gown); inside(gown, () => { for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) dots(C.white, 0.9, [-57 + i * 10.500 + (j % 2) * 5.200, -42 + j * 9]); });
      for (const d of [-1, 1]) { const m = (a, b) => `${4 + d * a} ${b}`, sleeve = `M${m(18, -48)}C${m(40, -46)} ${m(52, -30)} ${m(46, 4)}L${m(33, 4)}C${m(38, -22)} ${m(30, -34)} ${m(12, -36)}Z`; f(C.gold, sleeve); inside(sleeve, () => { for (let i = 0; i < 15; i++) { const t = -1.5 + i * 0.17; x.strokeStyle = i % 2 ? C.ink : C.red; x.lineWidth = 2.4; x.beginPath(); x.moveTo(4 + d * (12 + Math.cos(t) * 18), 0 + Math.sin(t) * 30); x.lineTo(4 + d * (12 + Math.cos(t) * 46), 0 + Math.sin(t) * 56); x.stroke(); } }); f(null, sleeve); }
      const bib = 'M-14 -49L4 -28L22 -49L19 4L-11 4Z'; f(C.ink, bib); along(bib, i => { gem(0, 0, 3.4, 5.6, i % 2 ? C.gold : B); }, 4, -30, 4, 4, 9); inside(bib, () => { for (const d of [-1, 1]) for (let i = 0; i < 5; i++) dots(C.gold, 1.3, [4 + d * 9.500, -36 + i * 8.500]); }); f(null, bib);
      f(C.gold, 'M-19 -51L4 -26L27 -51L22 -54L4 -34L-14 -54Z', 1); for (let i = 1; i < 6; i++) for (const d of [-1, 1]) dots(i % 2 ? C.red : C.ink, 1.3, [4 + d * i * 3.7, -30 - i * 3.9]);
      // the veil, black on one side and her own colour on the other, and her hair
      head(() => {
      f(C.ink, 'M-11 -92C-19 -78 -17 -64 -29 -50L-13 -45.500C-8 -54 -9 -70 -7 -84Z', 1); f(B, 'M17 -92C28 -80 28 -62 45 -47.500L31 -43C20 -54 16 -70 12 -86Z', 1); l('M-12.500 -84C-16 -72 -15 -61 -23 -51', 1, C.gold); l('M20 -85C27 -73 28 -60 40 -48.500', 1.1, C.gold);
      f(C.white, 'M-3 -90C-10 -88 -11.500 -78 -11 -70C-10.800 -64 -12 -60 -11 -55L-6 -58Z', 1); l('M-6 -86C-9 -80 -9.200 -74 -9 -66', 0.7); // hardly any of her hair shows past the far cheek
      const locks = 'M2 -91C12 -91 15 -82 16.500 -73C18.500 -60 25 -52 33 -46L21 -43.500C13 -49 9.500 -56 9 -66Z'; f(C.white, locks, 1); inside(locks, () => { for (let i = 0; i < 13; i++) l(`M${6 + i * 0.9} ${-93 + i * 4}C${10 + i * 1.100} ${-88 + i * 4} ${14 + i * 1.500} ${-86 + i * 4} ${20 + i * 1.900} ${-84 + i * 4.300}`, 0.75); }); f(null, locks, 1); // on the near side it falls to her shoulder
      f(C.white, 'M-8.500 -86C-4 -92 7 -92 11 -85C12.500 -72 9.500 -59.500 0 -54C-4.500 -56 -8.800 -62 -9 -69C-9 -71.500 -9.700 -73 -9.700 -75.500C-9.900 -79.500 -9.400 -83 -8.500 -86Z', 1); eye(-5.700, -73.500, -0.3, 2.5); eye(3.900, -73.500, -0.4, 3.3); l('M-2.600 -76C-2.400 -72 -4 -68.500 -4.400 -66.500C-4.100 -65.100 -2.400 -64.900 -0.900 -65.600', 0.9, C.ink); f(C.red, 'M-5.600 -61Q-4.200 -62.600 -3.100 -61.700Q-1.500 -62.700 1.200 -60.900Q-2.400 -57.900 -5.600 -61Z', 0.5); l('M-4 -56.900Q-2.200 -55.700 0.200 -56.900', 0.7); l('M-1 -90C-1.500 -87 -4 -85 -7.500 -84.500M-0.500 -90C2 -86.500 6 -85 10 -84', 0.75);
      // her crown
      f(C.gold, 'M-10 -86L-15 -98L-7 -94L-2 -101L4 -94L10 -101L15 -94L23 -98L18 -86Q4 -92 -10 -86Z', 1); dots(C.red, 1.4, [-8, -91], [1.500, -92.500], [13.500, -91.300]); dots(C.blue, 1.2, [-3.600, -93], [7.500, -93]); f(B, 'M-10.500 -86.500Q4 -92.500 18.500 -86.500L17.500 -83Q4 -89 -9.500 -83Z', 0.8);
      });
      // and the flower she's holding
      l('M-41 -16C-46 -28 -40 -36 -44 -47', 1.5, '#2b7a3d'); f('#2b7a3d', 'M-43 -30C-50 -32 -52 -38 -50 -40C-45 -40 -43 -35 -43 -30Z', 0.6); rose(-44, -50, 4.6, s === 1 ? C.white : C.red); hand(-39, -14, -1); f(C.gold, 'M-32 -21L-26 -19L-30 -5L-36 -8Z', 0.9); f(C.ink, 'M-30.500 -18.500L-28.500 -17.800L-32 -7.500L-34 -8Z', 0);
    } else {
      // a pike behind him, or for hearts a leaf in his hand
      if (s !== 1) { f(C.gold, 'M45 -88L49.500 -88L49.500 4L45 4Z', 0.9); for (let i = 0; i < 9; i++) l(`M45 ${-82 + i * 10}L49.500 ${-78 + i * 10}`, 0.9, C.ink); f(C.white, 'M47.200 -102L53 -91L47.200 -84L41.500 -91Z', 1); l('M47.200 -99L47.200 -87', 0.7); }
      // his coat, in two halves with a sash across it
      const coat = 'M-59 -28C-50 -46 -30 -49 -16 -46L24 -46C38 -49 53 -44 59 -28L59 4L-59 4Z', half = 'M4 -52L59 -52L59 4L4 4Z'; f(A, coat); inside(coat, () => { f(B, half, 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const a = -56 + i * 10 + (j % 2) * 5, b = -44 + j * 8.500; if (a < 2) f(null, `M${a} ${b - 4}L${a + 3.6} ${b}L${a} ${b + 4}L${a - 3.6} ${b}Z`, 1, C.white); } for (let i = 0; i < 9; i++) f(C.gold, `M${8 + i * 7} -52L${10.500 + i * 7} -52L${10.500 + i * 7} 4L${8 + i * 7} 4Z`, 0.4); }); f(null, coat);
      const sash = 'M-34 -50L-20 -51L40 4L22 4Z'; f(C.gold, sash); along(sash, i => gem(0, 0, 2.6, 3.6, i % 2 ? C.red : C.ink), -27, -50, 31, 4, 8.5); f(null, sash);
      const collar = 'M-15 -52L4 -38L23 -52L19 -57L4 -46L-11 -57Z'; f(C.white, collar, 1); l('M-9 -53L-6 -50M-3 -49L-1 -46.500M4 -45L4 -40M9 -46.500L11 -49M14 -50L17 -53', 0.9);
      const cuff = 'M-59 -20L-42 -16L-44 0L-59 0Z'; f(C.gold, cuff); along(cuff, i => f(i % 2 ? C.ink : C.red, 'M-1.300 -12L1.300 -12L1.300 12L-1.300 12Z', 0), -57, -10, -42, -8, 4.2); f(null, cuff); hand(-37, -8); if (s === 1) { l('M-33 -10C-30 -20 -34 -28 -31 -36', 1.3, '#2b7a3d'); f('#2b7a3d', 'M-31 -34C-39 -38 -40 -46 -35 -52C-29 -48 -27 -40 -31 -34Z', 0.8); l('M-32 -36L-35 -49', 0.7, C.white); } else hand(44, -14, -1);
      // his hair, in long curls, and his face
      head(() => {
      curls(-7.500, C.gold, C.ink); curtain(12, 13, C.gold, C.ink);
      f(C.white, 'M-8 -89L12.500 -89L12.500 -64C10 -58.500 5 -55 -0.500 -53.500C-5 -56 -7.300 -62 -7.700 -68.500C-7.800 -71 -8.500 -72.500 -8.500 -75.500C-8.700 -80 -8.500 -85 -8 -89Z', 1); eye(-4.600, -75, -0.3, 2.6); eye(5.300, -75, -0.4, 3.500); l('M-1.300 -77.500C-1.100 -73 -2.900 -69.500 -3.400 -67.400C-3.100 -65.900 -1 -65.600 0.800 -66.400M1.500 -69C2.500 -68.300 2.500 -67 1.700 -66.400', 0.9, C.ink); l('M-4 -61.700Q-1.200 -60 3.200 -61.900', 1.6, C.red); l('M-2.400 -57.200Q-0.700 -56.200 1.700 -57.200', 0.7);
      // his cap
      x.save(); x.translate(6, 0); x.scale(1.12, 1); x.translate(-4, 0);
      f(C.red === B ? B : C.red, 'M-16 -88C-20 -96 -14 -102 -4 -101C6 -103 20 -103 26 -97C28 -92 26 -89 23 -87Z', 1); f(C.ink, 'M-16 -91Q4 -97 24 -91L24 -86Q4 -92 -16 -86Z', 0.9); f(C.gold, 'M-16 -86.500Q4 -92.500 24 -86.500L23 -83.500Q4 -89 -15 -83.500Z', 0.7); for (let i = 0; i < 6; i++) dots(C.gold, 1, [-12.500 + i * 6.600, -89 - Math.sin((i + 0.5) / 6 * Math.PI) * 2.8]); x.restore();
      });
    }
    // the band where the two halves meet
    f(C.ink, 'M-59 -4.500L59 -4.500L59 4.500L-59 4.500Z', 0); f(C.gold, 'M-59 -3L59 -3L59 3L-59 3Z', 0); for (let i = 0; i < 13; i++) gem(-54 + i * 9, 0, 3.4, 2.7, i % 2 ? C.red : C.blue);
  }
  // Years of games: the paper's yellowed, the edges are grubby and rubbed, and there's the odd crease, scratch and thumb mark. `i` is which card, and from 52 they're backs.
  function use(x, i) {
    let n = i * 7919 + 101; const rnd = (a = 0, b = 1) => { n = (n * 16807) % 2147483647; return a + n / 2147483647 * (b - a); }, side = () => rnd() < 0.5 ? -1 : 1, line = (c, w, fn) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); fn(); x.stroke(); }; for (let j = 0; j < 5; j++) rnd();
    x.save(); outline(x); x.clip(); x.lineCap = 'round'; x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgba(222, 196, 146, ${rnd(0.30, 0.55)})`; x.fillRect(-W, -H, W * 2, H * 2);
    const smudge = (a, b, r, d) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(104, 78, 48, ${d})`); g.addColorStop(0.6, `rgba(104, 78, 48, ${d * 0.6})`); g.addColorStop(1, 'rgba(104, 78, 48, 0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
    for (let j = 0; j < 9; j++) { const v = rnd() < 0.4; smudge(v ? rnd(-W / 2, W / 2) : side() * W / 2 * rnd(0.8, 1.1), v ? side() * H / 2 * rnd(0.85, 1.1) : rnd(-H / 2, H / 2), rnd(0.018, 0.060), rnd(0.05, 0.17)); } // where they've been held: in patches, as the same all the way round would look like a sloping edge
    smudge(rnd(-0.06, 0.06), rnd(-0.09, 0.09), rnd(0.04, 0.08), rnd(0.04, 0.10)); for (let j = 0; j < 5; j++) smudge(rnd(-W / 2, W / 2), rnd(-H / 2, H / 2), rnd(0.0015, 0.004), rnd(0.2, 0.5));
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
    for (const r of [0, Math.PI]) { x.save(); x.rotate(r); x.save(); x.translate(left, -H / 2 + 0.047); x.font = '700 50px "Times New Roman", Georgia, serif'; x.scale(Math.min(1, 28 / x.measureText(text).width) * 0.001, 0.001); x.fillStyle = red(k) ? RED : INK; x.textAlign = 'center'; x.fillText(text, 0, 0); x.restore(); suit(x, s, left, -H / 2 + 0.068, 0.027); x.restore(); }
    if (n < 11) { for (const [a, b] of PIPS[n]) suit(x, s, a * 0.0385, b * 0.0865, n === 1 ? 0.086 : 0.0425, b > 0 ? -1 : 1); return; }
    const { w, h } = FRAME; x.save(); x.scale(0.001, 0.001); x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.fillStyle = C.white; x.fill(); x.save(); x.clip();
    for (const r of [Math.PI, 0]) { x.save(); x.rotate(r); x.beginPath(); x.rect(-w / 2, -h / 2 - 2, w, h / 2 + 2); x.clip(); court(x, n, s); x.restore(); }
    for (const r of [0, Math.PI]) { x.save(); x.rotate(r); suit(x, s, -w / 2 + 16.5, -h / 2 + 19, 27); x.restore(); } x.restore();
    x.strokeStyle = C.line; x.lineWidth = 1.7; x.strokeRect(-w / 2, -h / 2, w, h); x.restore();
  }
  const pale = hex => [1, 3, 5].reduce((a, i) => a + parseInt(hex.slice(i, i + 2), 16), 0) > 430;
  function rosette(x, hex, ink, w = W, h = H) {
    x.save(); outline(x, w, h); x.fillStyle = EDGE; x.fill(); outline(x, w - 0.022, h - 0.022, 0.006); x.fillStyle = hex; x.fill(); x.clip(); x.strokeStyle = ink; x.globalAlpha = 0.72; x.lineWidth = 0.0024;
    for (let i = -16; i < 17; i++) { x.beginPath(); x.moveTo(i * 0.022 - 0.2, -0.2); x.lineTo(i * 0.022 + 0.2, 0.2); x.moveTo(i * 0.022 + 0.2, -0.2); x.lineTo(i * 0.022 - 0.2, 0.2); x.stroke(); }
    x.globalAlpha = 1; outline(x, w - 0.032, h - 0.032, 0.004); x.lineWidth = 0.0022; x.stroke();
    x.fillStyle = ink; x.beginPath(); x.arc(0, 0, 0.041, 0, TAU); x.fill(); x.fillStyle = hex; x.beginPath(); x.arc(0, 0, 0.0365, 0, TAU); x.fill(); x.fillStyle = ink; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * TAU / 8); x.beginPath(); x.ellipse(0, -0.018, 0.0052, 0.0135, 0, 0, TAU); x.fill(); x.restore(); } x.beginPath(); x.arc(0, 0, 0.0055, 0, TAU); x.fill(); x.restore();
  }
  // The other patterns, in thousandths of a unit, on a ground that goes from -79 to 79 across and -117 to 117 down.
  const gems = (x, a, b, w, h) => { for (const [i, j] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const p = a + i * w / 4, q = b + j * h / 4, k = 0.88; x.beginPath(); x.moveTo(p, q - h / 4 * k); x.lineTo(p + w / 4 * k, q); x.lineTo(p, q + h / 4 * k); x.lineTo(p - w / 4 * k, q); x.closePath(); x.fill(); } }; // four little diamonds that make a big one
  const box = (x, a, b, w) => { x.lineWidth = w; x.strokeRect(-a, -b, a * 2, b * 2); }, ring = (x, a, b, r, w) => { x.lineWidth = w; x.beginPath(); x.arc(a, b, r, 0, TAU); x.stroke(); };
  // The same thing all the way round, `size` apart or near it, and the right way up on each side. `a` and `b` are where the middle of it goes.
  const around = (x, a, b, size, fn) => { for (const [l, r, d] of [[a, b, 0], [b, a, 1], [a, b, 2], [b, a, 3]]) { const n = Math.round(l * 2 / size), s = l * 2 / n; x.save(); x.rotate(d * Math.PI / 2); for (let i = 0; i < n; i++) { x.save(); x.translate(-l + i * s, -r); fn(s); x.restore(); } x.restore(); } };
  const key = (x, a, b) => { x.lineWidth = 1.5; x.lineCap = 'butt'; x.lineJoin = 'miter'; around(x, a, b, 11, () => { x.beginPath(); x.moveTo(-4, 4.4); x.lineTo(-4, -4); x.lineTo(4, -4); x.lineTo(4, 3.200); x.lineTo(-0.600, 3.200); x.lineTo(-0.600, -0.400); x.lineTo(1.600, -0.400); x.stroke(); }); }; // a Greek key
  const lattice = (x, a, b, step, w) => { x.save(); x.beginPath(); x.rect(-a, -b, a * 2, b * 2); x.clip(); x.lineWidth = w; const far = a + b + step; x.beginPath(); for (let i = -Math.ceil(far / step); i * step <= far; i++) for (const s of [-1, 1]) { x.moveTo(i * step - b * s, -b); x.lineTo(i * step + b * s, b); } x.stroke(); x.restore(); };
  const compass = (x, a, b, r, w) => { ring(x, a, b, r, w); ring(x, a, b, r * 0.89, w); x.save(); x.translate(a, b); for (const [p, q] of [[1.34, 0.44], [1.16, 0.56]]) { x.beginPath(); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 - Math.PI / 2, u = t + Math.PI / 2, m = t + Math.PI / 4; if (!i) x.moveTo(Math.cos(t) * r * p, Math.sin(t) * r * p); x.quadraticCurveTo(Math.cos(m) * r * q, Math.sin(m) * r * q, Math.cos(u) * r * p, Math.sin(u) * r * p); } x.closePath(); x.stroke(); } x.restore(); }; // a star with hollow sides, over a ring
  const PATTERNS = {
    rosette: { name: 'Rosette' },
    diamonds: { name: 'Diamonds and dots', draw: x => { key(x, 73, 111); box(x, 63, 101, 1.8); for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) gems(x, -52.500 + c * 21, -88 + r * 22, 20, 21); for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) { x.beginPath(); x.arc(-42 + c * 21, -77 + r * 22, 4.6, 0, TAU); x.fill(); } } },
    argyle: { name: 'Argyle', draw: x => { box(x, 74, 112, 1.8); for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) gems(x, -56 + c * 28, -93 + r * 31, 27, 30); } },
    rings: { name: 'Five rings', draw: (x, hex) => { key(x, 73, 111); box(x, 64, 102, 1.8); lattice(x, 59, 97, 15, 4.6); x.fillStyle = hex; x.beginPath(); x.moveTo(0, -62); x.lineTo(60, 0); x.lineTo(0, 62); x.lineTo(-60, 0); x.closePath(); x.fill(); for (const [a, b] of [[0, 0], [0, -30], [0, 30], [30, 0], [-30, 0]]) { ring(x, a, b, 15.5, 1.8); ring(x, a, b, 11, 1.6); x.lineWidth = 1.1; for (const t of [0, Math.PI / 4]) { x.save(); x.translate(a, b); x.rotate(t); x.strokeRect(-9.400, -9.400, 18.800, 18.800); x.restore(); } } } },
    loops: { name: 'Loops', draw: x => { x.lineWidth = 1.2; around(x, 63, 101, 11, () => { x.beginPath(); x.ellipse(0, 0, 10.500, 13, 0, 0, TAU); x.stroke(); }); lattice(x, 47, 85, 13, 4.4); } },
    harlequin: { name: 'Harlequin', draw: x => { around(x, 70, 108, 17.5, s => gems(x, 0, 0, s * 0.94, 19)); box(x, 58, 96, 2.6); lattice(x, 57, 95, 13, 1.3); } },
    stars: { name: 'Three stars', draw: x => { around(x, 73, 111, 10, () => { x.beginPath(); x.arc(0, 0, 4.2, 0, TAU); x.fill(); }); box(x, 65, 103, 2.4); box(x, 61, 99, 1.2); compass(x, 0, 0, 39, 1.7); compass(x, 0, -38, 24, 1.4); compass(x, 0, 38, 24, 1.4); } },
    squares: { name: 'Squares', draw: x => { key(x, 73, 111); box(x, 65, 103, 2.4); box(x, 60.500, 98.500, 1.2); x.lineWidth = 1.4; x.beginPath(); for (let i = 0; i <= 14; i++) { x.moveTo(-56 + i * 8, -94); x.lineTo(-56 + i * 8, 94); } for (let i = 0; i <= 23; i++) { x.moveTo(-56, -94 + i * 188 / 23); x.lineTo(56, -94 + i * 188 / 23); } x.stroke(); } },
    compass: { name: 'Compass', draw: x => { key(x, 73, 111); compass(x, 0, 0, 45, 2.4); for (const a of [-1, 1]) for (const b of [-1, 1]) { x.save(); x.translate(a * 49, b * 87); x.rotate(Math.PI / 4); compass(x, 0, 0, 14, 1.2); x.restore(); } } },
  };
  let pattern = 'rosette'; // the one in use
  function back(x, hex = '#a3171f', w = W, h = H, which = pattern) {
    const ink = pale(hex) ? '#6d5a45' : EDGE, p = PATTERNS[which] || PATTERNS.rosette; if (!p.draw) return rosette(x, hex, ink, w, h);
    x.save(); x.scale(w / W * 0.001, h / H * 0.001); outline(x, W * 1000, H * 1000, ROUND * 1000); x.fillStyle = EDGE; x.fill(); outline(x, 176, 253, 9); x.fillStyle = hex; x.fill(); x.clip(); x.strokeStyle = x.fillStyle = ink; outline(x, 167, 244, 6); x.lineWidth = 1.8; x.stroke(); p.draw(x, hex); x.restore();
  }
  // The whole pack on one sheet, with the backs last, for drawing close up. `size` is how many dots there are to a unit.
  const COLS = 14, ROWS = 4, BACKS = 4, cell = i => i > 51 ? [13, i - 52] : [i % 13, Math.floor(i / 13)]; // four of the back, which are only different if they're worn
  function sheet(size, hex, worn) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), w = Math.ceil(W * size), h = Math.ceil(H * size); c.width = w * COLS; c.height = h * ROWS;
    for (let i = 0; i < 52 + BACKS; i++) { const [a, b] = cell(i); x.save(); x.translate((a + 0.5) * w, (b + 0.5) * h); x.scale(size, size); x.fillStyle = EDGE; x.fillRect(-W / 2, -H / 2, W, H); i < 52 ? front(x, i) : back(x, hex); if (worn) use(x, i); x.restore(); }
    return c;
  }
  const shuffled = (n = 52) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // How crooked each card lies: nobody puts them down perfectly straight. The same card on the same sheet is always the same.
  const lean = (k, seed = 1) => { const a = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453, r = a - Math.floor(a), b = Math.sin(k * 39.346 + seed * 11.135) * 24634.6345, q = b - Math.floor(b); const far = v => (v - 0.5) * (0.6 + 0.8 * Math.abs(v - 0.5) * 2); return [far(r) * 0.052, far(q) * 0.0115, far(r * 7 % 1) * 0.011]; }; // turn, across, down. Most are nearly straight, and a few aren't
  const backOf = (k, seed = 1) => { const a = Math.sin(k * 91.73 + seed * 47.11) * 9631.77; return 52 + Math.floor((a - Math.floor(a)) * BACKS); }; // which of the backs it has, so that they can't be told apart by it from one game to the next

  return { W, H, ROUND, THICK, COLS, ROWS, cell, rank, red, called, NAMES, SUITS, column, stock, waste, home, laid, face, inRow, fan, spread, outline, suit, front, back, PATTERNS, get pattern() { return pattern; }, set pattern(to) { pattern = PATTERNS[to] ? to : 'rosette'; }, sheet, use, shuffled, lean, backOf, EDGE };
})();
