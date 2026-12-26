// The flags that a dart's flights can have on them. Each is drawn 200 across and 100 down, and they're kept side by side on one sheet for closeup.js and shed.js.
const Flags = (() => {
  const W = 256, H = 128, RED = '#c8102e', NAVY = '#012169', WHITE = '#f4f2ec';
  const bands = (x, colours, down) => colours.forEach((c, i) => { x.fillStyle = c; const n = colours.length; down ? x.fillRect(0, i * 100 / n, 200, 100 / n + 0.5) : x.fillRect(i * 200 / n, 0, 200 / n + 0.5, 100); });
  const line = (x, c, w, ...pts) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => i % 2 ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, cross = (x, c, w) => line(x, c, w, [100, 0], [100, 100], [0, 50], [200, 50]), saltire = (x, c, w) => line(x, c, w, [0, 0], [200, 100], [200, 0], [0, 100]);
  const star = (x, a, b, r, n = 5, in_ = 0.4) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const t = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * in_ : r; x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); };
  function union(x) { // the red diagonals are off to one side of the white ones, and change sides in the middle
    x.fillStyle = NAVY; x.fillRect(0, 0, 200, 100); saltire(x, WHITE, 20); x.strokeStyle = RED; x.lineWidth = 6.7; x.save(); x.beginPath(); for (const p of [[0, 0, 100, 50, 0, 50], [200, 0, 100, 50, 100, 0], [200, 100, 100, 50, 200, 50], [0, 100, 100, 50, 100, 100]]) { x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.lineTo(p[4], p[5]); x.closePath(); } x.clip(); saltire(x, RED, 13.4); x.restore(); cross(x, WHITE, 33.4); cross(x, RED, 20);
  }
  function dragon(x) { // walking towards the pole, with one claw up
    x.fillStyle = RED; const p = d => x.fill(new Path2D(d));
    p('M62 40 C58 33 51 31 45 33 L36 31 L40 35 L32 38 L41 41 L35 46 L46 45 C50 45 53 48 55 53 C58 61 66 64 74 63 C88 60 104 60 116 65 C124 69 134 67 138 60 C141 53 137 47 131 47 C140 41 150 46 149 57 C148 66 143 72 136 75 L140 84 L149 88 L135 90 L127 77 C120 78 112 76 106 74 L102 82 L108 89 L95 90 L93 78 C86 74 78 74 72 76 L68 86 L73 91 L60 91 L60 79 C54 73 50 66 48 58 L40 64 L42 71 L35 66 L28 70 L31 62 L25 58 L34 57 L44 49 Z'); // its body, head and legs
    p('M70 62 C70 44 78 24 98 11 C97 17 99 21 104 23 C99 25 98 29 101 34 C96 35 95 39 99 44 C94 45 93 50 97 56 C90 59 80 62 70 62 Z'); p('M88 60 C94 50 104 38 124 27 C120 33 121 37 126 40 C120 41 118 45 121 50 C115 51 113 55 116 61 C107 64 96 64 88 60 Z'); // its wings
    p('M134 50 C126 38 138 26 152 30 C164 34 168 26 162 19 L173 21 L170 12 L181 25 L170 30 C168 40 158 42 149 38 C142 35 138 40 142 47 Z'); p('M47 33 L45 24 L52 30 L56 23 L58 35 Z'); // its tail and ears
    x.fillStyle = WHITE; x.beginPath(); x.arc(46, 37.500, 1.500, 0, 7); x.fill(); x.strokeStyle = 'rgba(80, 0, 10, .55)'; x.lineWidth = 1.2; x.stroke(new Path2D('M76 58 C78 44 85 28 96 16 M80 60 C84 48 90 38 99 33 M94 60 C102 48 110 39 121 31 M99 62 C105 54 111 49 118 45'));
  }
  const LIST = {
    unionjack: { name: 'Union Jack', hex: '#c8102e', draw: union },
    england: { name: 'St George’s Cross', hex: '#c8102e', draw: x => { x.fillStyle = WHITE; x.fillRect(0, 0, 200, 100); cross(x, RED, 20); } },
    scotland: { name: 'St Andrew’s Cross', hex: '#005eb8', draw: x => { x.fillStyle = '#005eb8'; x.fillRect(0, 0, 200, 100); saltire(x, WHITE, 19); } },
    wales: { name: 'Welsh dragon', hex: '#00843d', draw: x => { bands(x, [WHITE, '#00843d'], true); dragon(x); } },
    ireland: { name: 'Ireland', hex: '#169b62', draw: x => bands(x, ['#169b62', WHITE, '#ff883e']) },
    netherlands: { name: 'Netherlands', hex: '#21468b', draw: x => bands(x, ['#ae1c28', WHITE, '#21468b'], true) },
    germany: { name: 'Germany', hex: '#ffce00', draw: x => bands(x, ['#141414', '#dd0000', '#ffce00'], true) },
    france: { name: 'France', hex: '#0b2a8a', draw: x => bands(x, ['#0b2a8a', WHITE, '#e1000f']) },
    usa: { name: 'United States', hex: '#b31942', draw: x => { bands(x, Array.from({ length: 13 }, (_, i) => i % 2 ? WHITE : '#b31942'), true); x.fillStyle = '#0a3161'; x.fillRect(0, 0, 80, 53.800); x.fillStyle = WHITE; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) star(x, 6.700 + c * 13.300 + (r % 2 ? 6.650 : 0), 5.400 + r * 5.400, 2.900); } },
    australia: { name: 'Australia', hex: '#012169', draw: x => { x.fillStyle = NAVY; x.fillRect(0, 0, 200, 100); x.save(); x.beginPath(); x.rect(0, 0, 100, 50); x.clip(); x.scale(0.5, 0.5); union(x); x.restore(); x.fillStyle = WHITE; star(x, 50, 75, 15, 7, 0.45); for (const [a, b, r] of [[150, 83, 7.500], [125, 44, 7.500], [150, 17, 7.500], [172, 37, 7.500]]) star(x, a, b, r, 7, 0.45); star(x, 160, 54, 4.200); } },
  };
  Object.values(LIST).forEach((f, i) => { f.flag = i; });
  let all = null; const on = (f, x, w, h) => { x.save(); x.scale(w / 200, h / 100); f.draw(x); x.restore(); };
  function sheet() { // all of them, side by side
    if (all) return all; const flags = Object.values(LIST); all = document.createElement('canvas'); all.width = W * flags.length; all.height = H; const x = all.getContext('2d'); flags.forEach((f, i) => { x.save(); x.translate(i * W, 0); x.beginPath(); x.rect(0, 0, W, H); x.clip(); on(f, x, W, H); x.restore(); }); return all;
  }
  const urls = {}, url = f => urls[f.flag] ??= (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 96; on(f, c.getContext('2d'), 96, 96); return c.toDataURL(); })(); // for little pictures
  return { LIST, COUNT: Object.keys(LIST).length, W, H, on, sheet, url };
})();
