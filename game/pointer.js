// The mouse's pointer. In the shed it's a steel dart with a Union Jack for its flight, and the very tip of it is what points. At the
// table it's a hand in a white cotton glove, pointing, and it closes round whatever you pick up.
(() => {
  const SIZE = 46, steel = (x, w, dark, light) => { const g = x.createLinearGradient(0, -w, 0, w); g.addColorStop(0, light); g.addColorStop(0.30, '#ffffff'); g.addColorStop(0.55, light); g.addColorStop(1, dark); return g; };
  function dart(k) { // k: how many dots there are to each of the screen's own, for sharp screens
    const c = document.createElement('canvas'); c.width = c.height = SIZE * k; const x = c.getContext('2d'); x.scale(k, k); x.translate(1, 1); x.rotate(Math.PI / 4); // from here on it lies along to the right, with its tip at 0
    const flight = new Path2D('M39.500 0 L44.500 -7.200 Q46 -8.600 48 -8.600 L56.200 -8.600 Q58 -8.500 57.500 -6.800 L55.600 0 L57.500 6.800 Q58 8.500 56.200 8.600 L48 8.600 Q46 8.600 44.500 7.200 Z'), body = new Path2D('M0 0 L10.500 -0.750 L11.500 -1.500 L13.500 -2.500 L29 -2.500 L31 -1.500 L45 -1.100 L45 1.100 L31 1.500 L29 2.500 L13.500 2.500 L11.500 1.500 L10.500 0.750 Z');
    x.lineJoin = 'round'; x.strokeStyle = 'rgba(12, 12, 16, .85)'; x.lineWidth = 2; x.stroke(flight); x.stroke(body); // a dark edge all round, so that it shows up on anything
    x.save(); x.clip(flight); x.translate(37.5, -10.500); x.scale(21 / 200 * 1.02, 0.210); Flags.LIST.unionjack.draw(x); x.restore(); x.save(); x.clip(flight); x.fillStyle = 'rgba(0, 0, 20, .20)'; x.fillRect(38, 0, 22, 10); x.restore(); // the far half's in the shade
    x.fillStyle = steel(x, 0.8, '#6d737b', '#cfd4da'); x.beginPath(); x.moveTo(0, 0); x.lineTo(11, -0.85); x.lineTo(11, 0.85); x.fill(); x.fillStyle = steel(x, 2.500, '#4d535b', '#b9bfc6'); x.fill(new Path2D('M11 -1.200 L13.500 -2.500 L29 -2.500 L31 -1.400 L31 1.400 L29 2.500 L13.500 2.500 L11 1.200 Z')); // the point and the barrel
    x.strokeStyle = 'rgba(30, 34, 40, .75)'; x.lineWidth = 0.55; for (let a = 15; a < 28.5; a += 1.5) { x.beginPath(); x.moveTo(a, -2.400); x.lineTo(a, 2.400); x.stroke(); } x.fillStyle = steel(x, 1.2, '#565c64', '#c4cad1'); x.fillRect(31, -1.100, 12, 2.200); // the grip, and the stem
    return c.toDataURL();
  }
  // The hand's made of fingers: each is a line with round ends, [from, to, how thick]. The thumb grows out of the side of the palm, and it's tucked away behind the fist. They're all drawn in the dark first, a bit thicker, so that there's an edge round the lot.
  const PALM = 'M10.500 20 Q11 17.500 14 17.500 L29 18.500 Q31.500 19 31.400 22 L31 27 Q30.600 31 28.200 34 L16.500 34 Q14.500 31 11.500 27 Z', THUMB = 'M16.500 34 C13.600 30.800 8.200 28.800 5.300 24.600 C3.200 21.500 3.700 18.700 6 18.200 C8.300 17.700 9.500 20.600 12.500 21.200 L20 22 L20 34 Z', HANDS = {
    point: { tip: [14, 1.500], fingers: [[14, 4.800, 14, 22, 6], [19.700, 16.600, 19.700, 22.500, 5.800], [25, 17.300, 25, 23, 5.400], [29.700, 19.200, 29.500, 24, 4.600]], thumb: THUMB, folds: [[16.900, 17, 16.900, 23.500], [22.400, 18, 22.400, 23.800], [27.400, 19.500, 27.300, 24]] },
    open: { tip: [20, 17], fingers: [[12.500, 6.500, 14.500, 21, 5.500], [19, 4.300, 19.200, 21, 5.700], [25.300, 5.800, 24.200, 21, 5.500], [31, 10, 28.700, 22, 4.700]], thumb: THUMB, folds: [[16.700, 15, 16.900, 21.500], [21.900, 15, 21.800, 21.500], [27, 16, 26.600, 21.800]] },
    fist: { tip: [20, 15], fingers: [[13.200, 14.500, 13.200, 21, 6], [18.800, 13.500, 18.800, 21, 6], [24.300, 13.900, 24.300, 21, 5.700], [29.300, 15.700, 29.300, 22, 5]], thumb: 'M10.200 20 C9.600 24.500 11.800 29.500 16.500 34 L22 34 L22 20 Z', folds: [[16, 14.500, 16, 20.500], [21.600, 14.500, 21.600, 21], [26.900, 15.700, 26.900, 21.500]] },
  };
  function hand({ fingers, thumb, folds }, k) {
    const c = document.createElement('canvas'); c.width = c.height = 42 * k; const x = c.getContext('2d'), palm = new Path2D(PALM), side = new Path2D(thumb), line = (a, b, c, d, w, s) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }, EDGE = 'rgba(22, 18, 16, .92)'; x.scale(k, k); x.lineCap = x.lineJoin = 'round';
    const cotton = x.createLinearGradient(8, 4, 32, 36); cotton.addColorStop(0, '#ffffff'); cotton.addColorStop(0.55, '#f6f2ea'); cotton.addColorStop(1, '#cfc7b8');
    x.fillStyle = EDGE; x.beginPath(); x.roundRect(14.200, 32.600, 16.600, 7.600, 2.400); x.fill(); x.strokeStyle = EDGE; x.lineWidth = 2.600; x.stroke(palm); x.stroke(side); for (const [a, b, c, d, w] of fingers) line(a, b, c, d, w + 2.600, EDGE);
    x.fillStyle = '#1f6b47'; x.beginPath(); x.roundRect(15.500, 33.900, 14, 5, 1.300); x.fill(); for (let i = 0; i < 6; i++) line(17.300 + i * 2.100, 35, 17.300 + i * 2.100, 37.900, 0.550, 'rgba(8, 34, 21, .65)'); // a knitted cuff
    x.fillStyle = cotton; x.fill(palm); x.fill(side); for (const [a, b, c, d, w] of fingers) line(a, b, c, d, w, cotton); for (const f of folds) line(...f, 0.900, 'rgba(60, 50, 44, .60)');
    return c.toDataURL();
  }
  const at = (draw, [a, b]) => `image-set(url(${draw(1)}) 1x, url(${draw(2)}) 2x) ${Math.round(a)} ${Math.round(b)}`, held = (k, or) => `${at(n => hand(HANDS[k], n), HANDS[k].tip)}, ${or}`, style = document.createElement('style'), shed = 'html:has(#homeDialog[open])';
  style.textContent = `html { --point: ${held('point', 'pointer')}; --fist: ${held('fist', 'grabbing')}; --open: ${held('open', 'grab')}; cursor: var(--point); } #squares button:not(.oche):active, #dice button:active, #tray button:active { cursor: var(--fist); } ${shed}, ${shed} #homeDialog { cursor: ${at(dart, [1, 1])}, auto; }`; document.head.append(style);
})();
