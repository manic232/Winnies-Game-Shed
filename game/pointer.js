// The mouse's pointer. In the shed it's a steel dart, with whichever flight you like, and the very tip of it is what points. At the
// table it's a plump cream arrow with no tail, which moves down onto its shadow while you're clicking or holding something. In the shed it's the dart whatever it's over, so it never gives a secret away.
const Pointer = (() => {
  const FLIGHTS = { ...LOOKS.klonback, ...Flags.LIST }, FIRST = 'unionjack'; let flight_ = FIRST; // the same ones as there are for the darts themselves
  const SIZE = 46, steel = (x, w, dark, light) => { const g = x.createLinearGradient(0, -w, 0, w); g.addColorStop(0, light); g.addColorStop(0.30, '#ffffff'); g.addColorStop(0.55, light); g.addColorStop(1, dark); return g; };
  function dart(k) { // k: how many dots there are to each of the screen's own, for sharp screens
    const c = document.createElement('canvas'); c.width = c.height = SIZE * k; const x = c.getContext('2d'); x.scale(k, k); x.translate(1, 1); x.rotate(Math.PI / 4); draw(x, FLIGHTS[flight_]); return c;
  }
  function draw(x, wing) { // it lies along to the right, with its tip at 0
    const flight = new Path2D('M39.500 0 L44.500 -7.200 Q46 -8.600 48 -8.600 L56.200 -8.600 Q58 -8.500 57.500 -6.800 L55.600 0 L57.500 6.800 Q58 8.500 56.200 8.600 L48 8.600 Q46 8.600 44.500 7.200 Z'), body = new Path2D('M0 0 L10.500 -0.750 L11.500 -1.500 L13.500 -2.500 L29 -2.500 L31 -1.500 L45 -1.100 L45 1.100 L31 1.500 L29 2.500 L13.500 2.500 L11.500 1.500 L10.500 0.750 Z');
    x.lineJoin = 'round'; x.strokeStyle = 'rgba(12, 12, 16, .85)'; x.lineWidth = 2; x.stroke(flight); x.stroke(body); // a dark edge all round, so that it shows up on anything
    x.save(); x.clip(flight); if (wing.draw) { x.translate(37.5, -10.500); x.scale(21 / 200 * 1.02, 0.210); wing.draw(x); } else { x.fillStyle = wing.hex; x.fillRect(37, -11, 23, 22); } x.restore(); x.save(); x.clip(flight); x.fillStyle = 'rgba(0, 0, 20, .20)'; x.fillRect(38, 0, 22, 10); x.restore(); // the far half's in the shade
    x.fillStyle = steel(x, 0.8, '#6d737b', '#cfd4da'); x.beginPath(); x.moveTo(0, 0); x.lineTo(11, -0.85); x.lineTo(11, 0.85); x.fill(); x.fillStyle = steel(x, 2.500, '#4d535b', '#b9bfc6'); x.fill(new Path2D('M11 -1.200 L13.500 -2.500 L29 -2.500 L31 -1.400 L31 1.400 L29 2.500 L13.500 2.500 L11 1.200 Z')); // the point and the barrel
    x.strokeStyle = 'rgba(30, 34, 40, .75)'; x.lineWidth = 0.55; for (let a = 15; a < 28.5; a += 1.5) { x.beginPath(); x.moveTo(a, -2.400); x.lineTo(a, 2.400); x.stroke(); } x.fillStyle = steel(x, 1.2, '#565c64', '#c4cad1'); x.fillRect(31, -1.100, 12, 2.200); // the grip, and the stem
  }
  const ARROW = 40, HEAD = 'M1.500 3.600 L7.200 22.200 Q8.400 25 10 22.400 L13.200 15.200 Q13.800 13.800 15.200 13.200 L22.400 10 Q25 8.400 22.200 7.200 L3.600 1.500 Q0.300 0.300 1.500 3.600 Z';
  function arrow(k, down) { // its tip's at 2, 2
    const c = document.createElement('canvas'), x = c.getContext('2d'), p = new Path2D(HEAD); c.width = c.height = ARROW * k; x.scale(k, k); x.translate(2.5, down ? 5 : 2.5); x.lineJoin = 'round'; x.lineWidth = 3.2; x.strokeStyle = '#0d0c0c';
    x.shadowColor = `rgba(0, 0, 0, ${down ? 0.45 : 0.40})`; x.shadowBlur = (down ? 1.2 : 3.5) * k; x.shadowOffsetX = (down ? 0.5 : 2) * k; x.shadowOffsetY = (down ? 0.7 : 3.2) * k; x.stroke(p); // the shadow's the edge's own, and the middle covers the rest
    x.shadowColor = 'transparent'; x.fillStyle = '#f6e7c1'; x.fill(p); return c;
  }
  // Any pointer that's more than 32 across is swapped for the computer's own one as soon as a bit of it would be off the screen. So near an edge it's one that's been cut short by just enough to fit,
  // which looks as if it's going off the edge. The browser takes the first in the list that fits, so they go from hardly cut at all to nearly gone, and one at the end that's small enough for the corners.
  const BIG = devicePixelRatio > 1.25 ? 2 : 1; let near = false; const kept = new Map(); // near: whether those have been made yet, which waits until the shed's open
  function cuts(draw, a, b) {
    const whole = draw(BIG), size = whole.width / BIG, out = [], cut = (l, t, w, h) => {
      const c = document.createElement('canvas'); c.width = w * BIG; c.height = h * BIG; c.getContext('2d').drawImage(whole, -l * BIG, -t * BIG); const s = atob(c.toDataURL().split(',')[1]), url = URL.createObjectURL(new Blob([Uint8Array.from(s, v => v.charCodeAt(0))], { type: 'image/png' })); out.push(`image-set(url(${url}) ${BIG}x) ${a - l} ${b - t}`);
    };
    for (let w = size - 3; w > a; w -= 3) cut(0, 0, w, size); for (let h = size - 3; h > b; h -= 3) cut(0, 0, size, h); for (let l = 3; l <= a; l += 3) cut(l, 0, size - l, size); for (let t = 3; t <= b; t += 3) cut(0, t, size, size - t); cut(0, 0, 32, 32); return out;
  }
  const at = (key, draw, [a, b]) => { [a, b] = [Math.round(a), Math.round(b)]; const v = kept.get(key) || {}; kept.set(key, v); v.whole ??= `image-set(url(${draw(1).toDataURL()}) 1x, url(${draw(2).toDataURL()}) 2x) ${a} ${b}`; if (near) v.cuts ??= cuts(draw, a, b); return [v.whole, ...(v.cuts || [])].join(', '); };
  const style = document.createElement('style'), shed = 'html:has(#homeDialog[open])';
  const use = () => { const up = at('up', k => arrow(k), [2, 2]), down = at('down', k => arrow(k, true), [2, 2]); // --fist is while something's being held
    style.textContent = `html { --point: ${up}, pointer; --open: ${up}, grab; --bye: ${up}, pointer; --fist: ${down}, grabbing; cursor: var(--point); } html:active { --point: ${down}, pointer; --open: ${down}, grab; --bye: ${down}, pointer; } ${shed}, ${shed} #homeDialog { cursor: ${at(flight_, dart, [1, 1])}, auto; }`; };
  use(); document.head.append(style); setTimeout(() => { near = true; use(); }, 2500);
  function picture(k, w, h) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.translate(w * 0.075, h * 0.80); x.rotate(-0.30); x.scale(w / 68, w / 68); draw(x, FLIGHTS[k]); return c; }
  const choose = k => { k = FLIGHTS[k] ? k : FIRST; if (k !== flight_) { flight_ = k; use(); } };
  return { FLIGHTS, FIRST, choose, picture, get flight() { return flight_; } };
})();
