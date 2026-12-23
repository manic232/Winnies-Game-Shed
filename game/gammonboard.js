// The Backgammon board: its sizes, where everything on it goes, and its shapes for table3d.js to draw. Units are the same as the
// dice in Five Dice, and the checkers are the same counters as Draughts. The playing surface is at height 0.
//
// Each side has six points and then six more across the bar. At each end there's a tray: the one on the right is for checkers
// that have been taken off, and the one on the left is where the dice and the doubling cube wait.
const GAMMON = (() => {
  const wide = 0.87, bar = 0.52, half = bar + wide * 6, rail = 0.22, tray = 0.96, rim = 0.36, z = 0.35, hz = 5.12, top = 0.34; // `half` and `hz` are from the middle of the board to the edge of the playing surface
  return { wide, bar, half, rail, tray, rim, z, hz, top, long: 4.1, side: half + rail + tray / 2, hx: half + rail + tray + rim, deep: hz + rim, die: 0.56, cube: 0.66 };
})();

const GammonBoard = (() => {
  const R = PIECE.r, H = PIECE.h, { wide, bar, half, rail, tray, rim, z, hz, top, long, side, hx, deep } = GAMMON;
  // Where point `i` is for someone, across and which edge it's on: 1 near them. `near` is whether they're on the near side.
  function column(i, near) { const k = near ? i : 25 - i, low = k < 13, n = low ? k : 25 - k, x = n < 7 ? half - wide * (n - 0.5) : -bar - wide * (n - 6.5); return { x, way: low ? 1 : -1, k }; }
  // Where the checker in place `slot` goes on a point, the bar (25) or in the tray (0). Five lie side by side, and the rest go on top of them.
  function spot(i, slot, near) {
    if (i === 0) return [side, R + 0.01, z + (near ? 1 : -1) * (hz - H - 0.06 - slot * H * 2.04)]; // standing on their edges in a row
    let layer = 0, n = slot; for (let room = 5; n >= room; room--) { n -= room; layer++; } if (i === 25) return [0, top + H * (1 + 2 * Math.floor(slot / 4)), z + (near ? 1 : -1) * (0.62 + slot % 4 * R * 2.03)];
    const { x, way } = column(i, near); return [x, H * (1 + layer * 2), z + way * (hz - R - 0.015 - (n + layer * 0.5) * R * 2.02)];
  }
  const dieHome = (i, near) => [-side, GAMMON.die / 2, z + (near ? 1 : -1) * (hz - 0.62 - i * 0.86)], cubeHome = owner => [-side, GAMMON.cube / 2, z + owner * 1.35]; // owner: 1 near, -1 far, 0 nobody yet

  const shape = () => ({ v: [], idx: [] });
  function face(m, kind, ...pts) { const s = m.v.length / 9; for (const p of pts) m.v.push(p[0], p[1], p[2], p[3], p[4], p[5], kind, p[6] ?? 0, p[7] ?? 1); for (let i = 1; i < pts.length - 1; i++) m.idx.push(s, s + i, s + i + 1); }
  const flat = (m, kind, y, ...pts) => face(m, kind, ...pts.map(([x, z0]) => [x, y, z0, 0, 1, 0]));

  // The wooden part: a rail all the way round, the bar, and what divides off the trays.
  function body() {
    const m = shape(), b = (x0, z0, x1, z1, t = top, round = 0.06) => Rack.block(m, 24, [x0, TABLE_Y, z0], [x1, t, z1], round);
    b(-hx, z - deep, hx, z - hz, top, 0.09); b(-hx, z + hz, hx, z + deep, top, 0.09); for (const s of [-1, 1]) { const a = s * (hx - rim), c = s * hx, d = s * half, e = s * (half + rail); b(Math.min(a, c), z - hz - 0.05, Math.max(a, c), z + hz + 0.05, top, 0.09); b(Math.min(d, e), z - hz - 0.05, Math.max(d, e), z + hz + 0.05); }
    b(-bar, z - hz - 0.05, bar, z + hz + 0.05); b(half + rail - 0.05, z - 0.11, hx - rim + 0.05, z + 0.11); return m;
  }
  // The lining: both halves of the playing surface and the bottoms of the trays.
  function field() { const m = shape(); for (const [a, b] of [[-half, -bar], [bar, half], [-hx + rim, -half - rail]]) flat(m, 27, 0, [a, z - hz], [a, z + hz], [b, z + hz], [b, z - hz]); return m; }
  function well(s) { const m = shape(), a = half + rail, b = hx - rim, lo = s > 0 ? z : z - hz; flat(m, 27, 0, [a, lo], [a, lo + hz], [b, lo + hz], [b, lo]); return m; } // the tray one player's checkers go into
  function point() { const m = shape(), w = wide * 0.46; flat(m, 27, 0.006, [-w, 0], [w, 0], [0.012, -long], [-0.012, -long]); return m; } // pointing away from you, from the near edge

  // The doubling cube, with its number cut into each face and painted.
  const DIGITS = { 1: [[[26, 24], [40, 12], [40, 88]]], 2: [[[16, 30], [20, 17], [32, 11], [44, 14], [50, 25], [47, 38], [14, 88], [52, 88]]], 3: [[[16, 16], [32, 11], [47, 18], [48, 33], [38, 45], [28, 47]], [[28, 47], [42, 50], [52, 64], [48, 80], [34, 89], [15, 83]]], 4: [[[42, 88], [42, 12], [12, 66], [56, 66]]], 6: [[[46, 14], [28, 28], [16, 52], [15, 72], [26, 87], [42, 87], [52, 74], [49, 58], [36, 50], [22, 55], [16, 68]]], 8: [[[33, 46], [18, 37], [17, 21], [33, 11], [49, 21], [48, 37], [33, 46], [15, 60], [15, 78], [33, 89], [51, 78], [51, 60], [33, 46]]] };
  function cube(n) {
    const m = shape(), h = GAMMON.cube / 2, text = String(n), k = text.length > 1 ? 0.0034 : 0.0046, W = 8, off = text.length * 33; Rack.block(m, 24, [-h, -h, -h], [h, h, h], 0.075);
    const sides = [[[1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]], [[0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 0, -1]]]; // which way is right and which is down on each one
    for (const [r, d] of sides) {
      const out = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], at = (x, y) => [0, 1, 2].map(i => r[i] * (x - off) * k + d[i] * (y - 50) * k + out[i] * (h + 0.003)), put = pts => face(m, 25.2, ...pts.map(([x, y]) => [...at(x, y), ...out]));
      [...text].forEach((c, i) => { for (const line of DIGITS[c]) { line.forEach(([x, y], j) => { const X = x + i * 66; put(Array.from({ length: 10 }, (_, a) => [X + Math.cos(-a * Math.PI / 5) * W, y + Math.sin(-a * Math.PI / 5) * W])); if (!j) return; const [px, py] = line[j - 1], l = Math.hypot(x - px, y - py), nx = (y - py) / l * W, ny = -(x - px) / l * W, P = px + i * 66; put([[P + nx, py + ny], [P - nx, py - ny], [X - nx, y - ny], [X + nx, y + ny]]); }); } });
    }
    return m;
  }
  return { column, spot, dieHome, cubeHome, body, field, well, point, cube };
})();
