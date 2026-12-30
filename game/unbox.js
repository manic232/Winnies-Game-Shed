// Taking a game out of its box. Choosing one that isn't on the table yet brings its box over from the shelf and the lid comes off. Inside,
// everything's as somebody left it: boards that are too big are folded up or in parts, and the pieces are in a heap. The board's set down and
// put together, and then the pieces go to their places, wherever the game had got to. The ones that live on the windowsill come from there instead.
// table3d.js does the drawing: this has the box's shape, the picture on its lid and how it all moves.
const Unbox = (() => {
  // Each game's box is as big as it needs to be: half its width, and how high it is with the lid on. `heap` is where the loose pieces lie in it, as [x, z, half of each] from the box's middle.
  const BOXES = {
    fivedive: { half: 5.65, tall: 1.75, heap: [0, -1.3, 4.2, 2.2] }, draughts: { half: 5.10, tall: 1.75, heap: [0, 0, 3.9, 3.9] }, chess: { half: 5.10, tall: 2.35, heap: [0, 0, 4.0, 4.0] }, reversi: { half: 5.10, tall: 1.55, heap: [0, 0, 4.0, 4.0] },
    snakes: { half: 5.75, tall: 1.75, heap: [1.6, 0.8, 3.0, 3.6] }, four: { half: 4.70, tall: 2.35, heap: [0, 0, 3.4, 2.9] }, sea: { half: 4.60, tall: 2.85, heap: [0, 0, 3.7, 3.6] }, gammon: { half: 6.00, tall: 2.00, heap: [-0.5, 0, 2.5, 4.7] },
    letters: { half: 5.35, tall: 2.55, heap: [0, 0, 4.2, 4.2] }, mahjong: { half: 6.75, tall: 2.35, heap: [0, 0, 5.7, 4.5] }, peg: { half: 4.05, tall: 1.75, heap: [0, 0, 2.3, 2.3] }, dominoes: { half: 3.60, tall: 1.55, heap: [0, 0, 3.1, 3.1] },
  };
  const MID = 0.35, SKIRT = 0.80, INSIDE = 0.12; // where on the table the box goes, how far the lid comes down, and how thick its bottom is
  const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, part = (t, a, b) => ease((t - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t, mixed = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), any = (a, b) => a + Math.random() * (b - a);
  const STILL = [0, 0, 0, 1], UPRIGHT = Q.axis(1, 0, 0, Math.PI / 2), about = (x, y, z, a) => Q.axis(x, y, z, a), add = (a, b) => a.map((v, i) => v + b[i]), back = q => [-q[0], -q[1], -q[2], q[3]];
  let now = null; // the box that's being opened: { name, box, side, art, key }

  // ---- the box ----
  const base = ({ half, tall }) => () => { const m = Solid.shape(), H = half - 0.09; Solid.block(m, 21, [-H, 0, -H], [H, 0.10, H], 0.03); walls(m, H, 0, tall - 0.22, 0.10); return m; }, lid = ({ half, tall }) => () => { const m = Solid.shape(); Solid.block(m, 22, [-half, tall - 0.10, -half], [half, tall, half], 0.04); walls(m, half, tall - SKIRT, tall, 0.08); return m; };
  function walls(m, h, y0, y1, w) { for (const s of [-1, 1]) { const a = s > 0 ? h - w : -h, b = s > 0 ? h : -h + w; Solid.block(m, 22, [a, y0, -h], [b, y1, h], 0.03); Solid.block(m, 22, [-h, y0, a], [h, y1, b], 0.03); } }
  const paint = css => (css.match(/[\d.]+/g) || [90, 60, 40]).slice(0, 3).map(v => (v / 255) ** 2.2);

  // The front of the box on the shelf, words and all, as a picture for the lid. The words are part of the page, so they're drawn by putting a copy of them in a picture of its own.
  async function front(card) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), n = 1024, w = card.offsetWidth || 160, k = n / w; c.width = c.height = n; x.fillStyle = getComputedStyle(card).backgroundColor; x.fillRect(0, 0, n, n);
    const shot = card.querySelector('canvas'); try { x.drawImage(shot, 0, 0, shot.offsetWidth * k || n, shot.offsetHeight * k || n * 0.78); } catch (e) { console.warn('No picture for the lid', e); }
    const copy = (from, to) => { const s = getComputedStyle(from); to.removeAttribute('id'); to.removeAttribute('class'); to.style.cssText = [...s].map(p => `${p}:${s.getPropertyValue(p)}`).join(';'); to.style.visibility = 'visible'; /* the box may not be on the shelf */ if (from.closest('.facts')) to.style.fontSize = parseFloat(s.fontSize) * 0.85 + 'px'; /* letters are a little wider at this size */ [...from.children].forEach((f, i) => copy(f, to.children[i])); return to; };
    try {
      const words = [...card.children].filter(e => e.tagName !== 'CANVAS').map(e => new XMLSerializer().serializeToString(copy(e, e.cloneNode(true)))).join('');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 ${w} ${w}"><foreignObject width="${w}" height="${w}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${w}px;height:${w}px;overflow:hidden">${words}</div></foreignObject></svg>`;
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await Promise.race([img.decode(), new Promise((_, no) => setTimeout(no, 400, 'too slow'))]); x.drawImage(img, 0, 0, n, n);
    } catch (e) { console.warn('No words for the lid', e); }
    const holes = card.querySelector('.holes'); if (holes) x.drawImage(holes, 0, 0, n, n); return c;
  }
  const put = (rack, p, q, size, ink, extra) => ({ p: [p[0], TABLE_Y + p[1], p[2]], q, size, rack: `${now.name} ${now.box.half} ${rack}`, ink, seed: 3, over: true, half: now.box.half, high: now.box.tall, ...extra });
  function pieces(under, top) { // each is [place, turn, size], or nothing if it's gone
    const { half: h, tall } = now.box, darker = now.side.map(v => v * 0.8 + 0.004), print = () => ({ key: now.key, w: 1024, h: 1024, box: [-h, -h, h * 2, h * 2], top: tall - 0.02, draw: x => x.drawImage(now.art, 0, 0) });
    return [...(under ? [put('base', ...under, darker)] : []), ...(top ? [put('lid', ...top, now.side, { print })] : [])];
  }

  // ---- boards that fold ---- Each half is a shape of its own: `clip` cuts one off, on the side of a line that `keep` is positive.
  function clip(shape, axis, at, keep, cap) { // cap: [lowest, highest, from, to], the new end, if you'd see into it
    const out = Solid.shape(), n = 9, far = i => (shape.v[i * n + axis] - at) * keep, copy = i => { const s = out.v.length / n; for (let k = 0; k < n; k++) out.v.push(shape.v[i * n + k]); return s; }, cut = (i, j) => { const a = far(i), b = far(j), t = a / (a - b), s = out.v.length / n; for (let k = 0; k < n; k++) out.v.push(mix(shape.v[i * n + k], shape.v[j * n + k], t)); return s; }, had = new Map(), same = i => { if (!had.has(i)) had.set(i, copy(i)); return had.get(i); };
    for (let t = 0; t < shape.idx.length; t += 3) {
      const c = [shape.idx[t], shape.idx[t + 1], shape.idx[t + 2]], ring = []; if (c.every(i => far(i) <= 0)) continue;
      c.forEach((i, k) => { const j = c[(k + 1) % 3], a = far(i) >= 0, b = far(j) >= 0; if (a) ring.push(same(i)); if (a !== b) ring.push(cut(i, j)); }); for (let k = 1; k < ring.length - 1; k++) out.idx.push(ring[0], ring[k], ring[k + 1]);
    }
    if (cap) { const [y0, y1, a, b] = cap, o = [0, 0, 0]; o[axis] = -keep; const round = [[y0, a], [y1, a], [y1, b], [y0, b]].map(([y, w]) => axis ? [w, y, at, ...o] : [at, y, w, ...o]), [p, q, r] = round, e = [1, 2, 0].map((u, k) => { const v = [2, 0, 1][k]; return (q[u] - p[u]) * (r[v] - p[v]) - (q[v] - p[v]) * (r[u] - p[u]); }); Solid.face(out, 24, ...(e[axis] * -keep > 0 ? round : round.reverse())); }
    return out;
  }
  const halves = (name, shape, axis, at, cap) => ({ [`${name} +`]: () => clip(shape(), axis, at, 1, cap), [`${name} -`]: () => clip(shape(), axis, at, -1, cap) });
  const turnedAt = (at, q, to = at) => ({ q, p: add(to, Q.rot(q, at.map(v => -v))) }); // turned by q about the place `at`, which ends up at `to`

  // How each board that doesn't go in its box as it is comes out of it: the shapes it's in, how thick it is folded up, and where each part is, by how far it's been unfolded: from 0 to 1. `of` says which part each of the first few things on the table belongs to.
  const FOLDS = {
    gammon: () => { // shut like a case, with the checkers inside
      const { hx, deep, z, top } = GAMMON, cap = [TABLE_Y, top, z - deep, z + deep];
      const body = () => { const m = GammonBoard.body(), n = Solid.shape(); n.v = [...m.v]; n.idx = [...m.idx]; Solid.block(n, 24, [-hx + 0.05, TABLE_Y, z - deep + 0.05], [hx - 0.05, TABLE_Y + 0.12, z + deep - 0.05], 0.03); return n; }; // with a bottom, as you see it from outside while it's shut
      const move = t => -hx / 2 * (1 - part(t, 0, 0.7)); return { slide: move, shapes: { ...halves('gammon body', body, 0, 0, cap), ...halves('gammon field', GammonBoard.field, 0, 0) }, floor: 0, inside: 1, still: 28,
        at: t => { const e = ease(t), x = move(t), right = { p: [x, 0, 0], q: STILL }, q = about(0, 0, 1, -Math.PI * (1 - e)), left = turnedAt([0, top, 0], q, [x, top + 0.012 * (1 - e), 0]); return i => i === 0 ? [{ rack: 'gammon body +', ...right }, { rack: 'gammon body -', ...left }] : i === 1 ? [{ rack: 'gammon field +', ...right }, { rack: 'gammon field -', ...left }] : i < 4 ? right : GammonBoard.column(i - 3, true).x > 0 ? right : left; } };
    },
    sea: () => { // the upright part folds down on your side of it, and then the other player's comes over the top
      const [flat, wall] = SeaBoard.leaves(), z = SeaBoard.MID, cap = [TABLE_Y, 0.10, -SeaBoard.size.hx, SeaBoard.size.hx], long = SeaBoard.size.hz;
      return { shapes: { ...halves('sea flat', () => flat, 2, z, cap), 'sea wall': () => wall, ...Object.fromEntries([0, 1, 2].map(k => ['sea hinge ' + k, () => SeaBoard.hinges(k)])) }, floor: 1.22, still: 6,
        at: t => {
          const move = -long / 2 * (1 - part(t, 0, 0.9)), far = part(t, 0, 0.75), up = part(t, 0.30, 1), near = { p: [0, 0, move], q: STILL }, stand = turnedAt([0, 0.24, z], about(1, 0, 0, Math.PI / 2 * (1 - up)), [0, 0.24 + 0.20 * (1 - up), z + move]), over = turnedAt([0, TABLE_Y, z], about(1, 0, 0, Math.PI * (1 - far)), [0, TABLE_Y + 1.52 * (1 - part(t, 0.10, 0.75)), z + move]);
          return i => i === 0 ? [{ rack: 'sea flat +', ...near }, { rack: 'sea flat -', ...over }, { rack: 'sea wall', ...stand }] : i === 5 ? [near, over, stand].map((m, k) => ({ rack: 'sea hinge ' + k, ...m })) : [near, over, stand, stand][i - 1];
        } };
    },
    four: () => { // the grid's lying on its two ends, which stand up for it to slot into
      const { hx, post, under, top, foot } = FOUR, mid = [0, (under + top) / 2, 0], end = s => [s * (hx + post / 2), 3.0, 0], LOW = TABLE_Y + 0.27;
      return { shapes: halves('four stand', Rack.stand, 0, 0), floor: 0.80, still: 3,
        at: t => {
          const u = part(t, 0, 0.55), stand = s => turnedAt(end(s), about(0, 0, 1, -s * Math.PI / 2 * (1 - u)), mixed([0, LOW, MID + s * (foot + 0.06)], end(s), u).map((v, i) => i === 1 ? v + 0.4 * Math.sin(Math.PI * u) : v)), r = part(t, 0.10, 0.62), d = part(t, 0.66, 1), high = mid[1] + 2.6, grid = turnedAt(mid, about(1, 0, 0, Math.PI / 2 * (1 - r)), [0, d > 0 ? mix(high, mid[1], d) : mix(LOW + 0.55, high, r), MID * (1 - r)]);
          return i => i === 1 ? [{ rack: 'four stand +', ...stand(1) }, { rack: 'four stand -', ...stand(-1) }] : grid;
        } };
    },
  };

  // ---- what's in it ----
  // Drops the loose pieces in, one after another, wherever there's room, and says where each one ends up. The biggest go in first.
  const CELL = 0.15; function heaped(list, [cx, cz, hx, hz], floor, limit) {
    const nx = Math.ceil(hx * 2 / CELL) + 1, nz = Math.ceil(hz * 2 / CELL) + 1, high = new Float32Array(nx * nz).fill(floor), out = [];
    const big = d => { const s = [0, 1, 2].map(k => (d.box[1][k] - d.box[0][k]) / 2 * d.size); return { s, order: [0, 1, 2].sort((a, b) => s[a] - s[b]) }; };
    for (const { d, i } of list.map((d, i) => ({ d, i, r: Math.max(...big(d).s) + Math.random() * 0.02 })).sort((a, b) => b.r - a.r)) {
      const { s, order: [low, mid_, long] } = big(d), c = [0, 1, 2].map(k => (d.box[1][k] + d.box[0][k]) / 2 * d.size), fair = s[long] < 0.75, h = s[low], a = s[mid_], b = s[long], round = Math.abs(a - b) < b * 0.04; // fair: it may land either way up
      const lay = low === 1 ? STILL : low === 0 ? about(0, 0, 1, Math.PI / 2) : UPRIGHT, along = Q.rot(lay, [0, 1, 2].map(k => k === long ? 1 : 0)), first = Math.atan2(along[2], along[0]); let best = null;
      for (let n = b > 1.2 ? 24 : 7; n > 0; n--) {
        const yaw = b > 1.2 ? Math.round(any(0, 3)) * Math.PI / 2 + any(-0.12, 0.12) : any(0, 6.28), way = first - yaw, C = Math.abs(Math.cos(way)), S = Math.abs(Math.sin(way)), rx = Math.min(hx, round ? b : C * b + S * a), rz = Math.min(hz, round ? b : S * b + C * a), x = any(rx - hx, hx - rx), z = any(rz - hz, hz - rz), cells = []; let top = floor;
        for (let p = Math.max(0, Math.ceil((x - rx + hx) / CELL)); p <= Math.min(nx - 1, Math.floor((x + rx + hx) / CELL)); p++) for (let r = Math.max(0, Math.ceil((z - rz + hz) / CELL)); r <= Math.min(nz - 1, Math.floor((z + rz + hz) / CELL)); r++) {
          const u = p * CELL - hx - x, v = r * CELL - hz - z, l = u * Math.cos(way) + v * Math.sin(way), w = v * Math.cos(way) - u * Math.sin(way); if (round ? u * u + v * v > b * b : Math.abs(l) > b || Math.abs(w) > a) continue; cells.push(r * nx + p); top = Math.max(top, high[r * nx + p]);
        }
        if (!best || top < best.top - 0.02) best = { top, x, z, yaw, cells }; if (best.top <= floor && Math.random() < 0.5) break;
      }
      for (const k of best.cells) high[k] = best.top + h * 2; const lean = best.top > floor + 0.02 ? 0.10 : 0.02, q = Q.mul(Q.mul(about(1, 0, 0, any(-lean, lean)), about(0, 1, 0, best.yaw)), Q.mul(fair && Math.random() < 0.5 ? UPSIDE : STILL, lay)), at = [cx + best.x, Math.min(best.top + h, limit), cz + best.z];
      out[i] = { q, p: add(at, Q.rot(q, c).map(v => -v)), top: best.top + h * 2 };
    }
    return out;
  }
  const UPSIDE = Q.axis(1, 0, 0, Math.PI), moved = (home, { p, q }) => { const w = Q.mul(q, back(home.q)); return { q: w, p: add(p, Q.rot(w, home.p).map(v => -v)) }; }; // how to get from where something lives to somewhere else
  const lifted = (m, up) => up ? { ...m, p: [m.p[0], m.p[1] + up, m.p[2]] } : m;

  function pack() { // works out how it's all been put away, and when each thing goes where
    const { name, box } = now, { men, dice } = Table3D.parts(), fold = FOLDS[name]?.(), loose = [], fixed = [], tray = new Set(), depth = { letters: 0.65 }[name] || 0; let floor = (fold?.floor ?? { fivedive: 0, chess: 0, draughts: 0, reversi: 0, dominoes: 0, peg: PEG.top }[name] ?? 0.02);
    men.forEach((d, i) => { const board = fold ? i < fold.still : name === 'peg' ? d.own : d.own && d.over && !d.p[0] && !d.p[2] && Math.abs(d.q[3]) > 0.99; if (board) { fixed.push(i); if (!fold && d.box[0][0] > 5.4) tray.add(i); } else loose.push(i); }); if (name === 'dominoes') floor = TABLE_Y;
    const all = [...loose.map(i => men[i]), ...dice], heap = heaped(all, [box.heap[0], MID + box.heap[1], box.heap[2], box.heap[3]], floor, fold?.inside ? 0.52 : TABLE_Y + box.tall - 0.45);
    // The ones that are going to a place on something that's still folded up wait beside it for a moment.
    const first = all.map((d, k) => ({ k, y: d.p[1], from: heap[k].top })).sort((a, b) => name === 'mahjong' || name === 'four' ? a.y - b.y || b.from - a.from : b.from - a.from), order = []; first.forEach(({ k }, n) => { order[k] = n / Math.max(1, all.length - 1); });
    all.forEach((d, k) => { const w = all[k - 1]; if (w && d.own && w.own && Math.hypot(...d.p.map((v, i) => v - w.p[i])) < 1e-6) { heap[k] = heap[k - 1]; order[k] = order[k - 1]; } }); // the bag and its string go together
    const on = d => fold && !fold.inside && (name === 'sea' ? Math.abs(d.p[0]) < SeaBoard.size.hx : Math.abs(d.p[0]) < 3.6 && d.p[1] > 0.5), waits = all.map((d, k) => on(d) ? { q: heap[k].q, p: [(k % 2 ? 1 : -1) * any(5.3, 8.2), TABLE_Y + 0.25 + any(0, 0.1), MID + any(-2.5, 4.5)] } : null);
    return { name, fold, men, dice, all, loose, fixed, tray, heap, waits, order, depth, any: waits.some(Boolean) };
  }

  // Where everything is: up, how far it's all been lifted; open, how far it's unfolded; go, how far through going to their places the pieces are; and last, the same for the ones that had to wait.
  function carrying(s, { up, open, go, last }) {
    const { fold, men, dice, all, loose, fixed, tray, heap, waits, order, depth, name } = s, at = fold?.at(open), out = new Array(men.length), late = new Set(), flat = { q: STILL, p: [0, up, depth * (1 - open)] };
    for (const i of fixed) { const m = tray.has(i) ? { q: STILL, p: [-10.6 * (1 - open), up + 0.42 * (1 - open) + Math.sin(Math.PI * open) * 0.9, -6.1 * (1 - open)] } : at ? at(i) : flat; out[i] = Array.isArray(m) ? m.map(b => lifted(b, up)) : at && !tray.has(i) ? lifted(m, up) : m; }
    const slide = fold?.slide ? fold.slide(open) - fold.slide(0) : 0; // what's inside goes along with it
    const SPAN = 0.42, spot = k => { // the place of one of the loose ones
      const home = all[k], a = heap[k], w = waits[k], fly = (from, to, t, rise) => { const e = ease(t), far = Math.hypot(to.p[0] - from.p[0], to.p[2] - from.p[2]), p = mixed(from.p, to.p, e); p[1] += Math.sin(Math.PI * Math.min(1, t)) * (rise + far * 0.10); return { p, q: t >= 1 ? to.q : Q.slerp(from.q, to.q, e) }; }, u = Math.max(0, Math.min(1, (go - order[k] * (1 - SPAN)) / SPAN));
      const start = { q: a.q, p: [a.p[0] + slide, a.p[1] + up, a.p[2]] }; if (!w) { if (u < 1) late.add(k); return u >= 1 ? null : moved(home, fly(start, home, u, name === 'dominoes' ? 2.0 : 0.7)); }
      const v = Math.max(0, Math.min(1, (last - order[k] * (1 - SPAN)) / SPAN)); if (v < 1) late.add(k); return v >= 1 ? null : moved(home, v > 0 ? fly(w, home, v, name === 'four' ? 7 : 1.2) : fly(start, w, u, 0.9));
    }, n = loose.length, gone = new Set(); loose.forEach((i, k) => { out[i] = spot(k); if (late.has(k)) gone.add(i); });
    return { stage: at ? null : flat, men: out, dice: dice.map((_, k) => spot(n + k)), late: gone, away: Math.min(1, up * 2 + (fold && open < 1 ? 1 : 0)) };
  }

  // Brings the box over from the shelf, in the time it takes to walk to the table. from: where its front is on the shelf, and half its width
  let count = 0; async function ready(name, card) { now = { name, box: BOXES[name], side: paint(getComputedStyle(card).backgroundColor), art: await front(card), key: 'lid' + ++count }; }
  const shapes = () => ({ [`${now.name} ${now.box.half} base`]: base(now.box), [`${now.name} ${now.box.half} lid`]: lid(now.box) });
  function bring(from) {
    if (now.name === 'peg') now.box = { ...now.box, half: Math.max(now.box.half, ...Table3D.parts().men.filter(d => d.own).map(d => Math.max(d.box[1][0], d.box[1][2] - MID) + 0.35)) }; // the boards aren't all the same size
    const { half, tall } = now.box, size = from ? from.half / half : 1, start = from ? [from.p[0], from.p[1] - TABLE_Y, from.p[2] - tall * size] : [0, 9, MID], made = shapes();
    return Table3D.animate(from ? 1000 : 1, t => {
      if (!now) return; const e = part(t, 0.02, 0.92), p = start.map((v, i) => mix(v, [0, 0, MID][i], e)); p[1] += Math.sin(Math.PI * e) * 1.6; const q = Q.slerp(from ? UPRIGHT : STILL, STILL, part(t, 0.15, 0.85)), at = [p, q, mix(size, 1, e)];
      Table3D.setCarry({ gone: true }, pieces(at, at), made); if (t >= 0.9 && !now.down) { now.down = true; Sound.box(0); }
    });
  }
  async function open() {
    const s = pack(), { tall } = now.box, bare = now.name === 'dominoes', clear = tall + 0.30, made = { ...shapes(), ...s.fold?.shapes }, shut = s.fold && !s.fold.inside; // shut: the pieces are on top of it, so they've got to go before it can be unfolded
    // When each thing happens, in milliseconds.
    const down = bare ? 520 : 1080, unfold = s.fold || s.tray.size ? 620 : 0, flight = bare ? 760 : Math.min(1100, 520 + s.all.length * 14), goes = bare ? 330 : shut ? down - 60 : down + unfold * 0.72, folds = shut ? goes + flight * 0.62 : down - 40, lasts = folds + unfold * 0.92, end = Math.max(goes + flight, folds + unfold, s.any ? lasts + flight * 0.8 : 0), heard = new Set(), once = (k, on, fn) => { if (on && !heard.has(k)) { heard.add(k); fn(); } }; Sound.box(1);
    const LAND = 9, taps = Array.from({ length: LAND }, (_, i) => goes + flight * (0.40 + 0.60 * (i + Math.random() * 0.6) / LAND));
    await Table3D.animate(end, t0 => {
      if (!now) return; const t = t0 * end, l = part(t, 0, 420), g = part(t, 260, 620), b = part(t, bare ? 700 : 600, bare ? 1120 : 1020), d = part(t, down - 240, down), lid = l < 1 ? [[-19 * l * l, tall - 1.4 + 5.2 * Math.sin(Math.min(1, l * 1.6) * Math.PI / 2) - (tall - 1.4) * (1 - l), MID - 2 * l], about(0, 0, 1, l * 0.55), 1] : null, under = b < 1 ? [[0, 0, MID + 20 * b * b], STILL, 1] : null;
      once('out', t > 600, () => Sound.box(2)); if (!bare) once('down', t > down - 30, () => Sound.box(0)); if (s.fold) once('open', t > folds + unfold * 0.94, () => Sound.box(0)); taps.forEach((at, i) => { if (s.all.length > 1) once(i, t > at, () => Sound.box(3)); });
      Table3D.setCarry(t0 < 1 ? carrying(s, { up: bare ? INSIDE : mix(mix(INSIDE, clear, g), 0, d), open: unfold ? Math.max(0, Math.min(1, (t - folds) / unfold)) : part(t, 300, down), go: (t - goes) / flight, last: (t - lasts) / (flight * 0.8) }) : null, t0 < 1 ? pieces(under, lid) : [], made);
    }); now = null;
  }

  // The ones that haven't got a box come from the windowsill, in the time it takes to walk to the table. from: where it is there, which way round and how big, or nothing if it can't be seen
  function fetch(from, middle, flat) { // middle: where its foot is on the table. flat: it's a sheet of paper, which goes on ahead of you and stays low, or you'd have looked down at the table by the time it came over the edge, and it'd be out of sight on the way
    const there = flat ? 0.55 : 0.96, high = flat ? 0.35 : 1.4;
    if (from) { const [a, b, c] = from.axes, w = Math.sqrt(Math.max(0, 1 + a[0] + b[1] + c[2])) / 2; from.q = w > 0.05 ? [(b[2] - c[1]) / (4 * w), (c[0] - a[2]) / (4 * w), (a[1] - b[0]) / (4 * w), w] : STILL; } // axes: which ways its own go there
    let down = false; return Table3D.animate(1000, t => {
      const e = part(t, flat ? 0 : 0.04, there), size = from ? mix(from.size, 1, e) : 1, q = Q.slerp(from ? from.q : STILL, STILL, part(t, 0.04, there - 0.10)), to = from ? mixed(from.p, middle, e) : [middle[0], middle[1] + 6 * (1 - e), middle[2]]; if (from) to[1] += Math.sin(Math.PI * e) * high;
      if (t > there - 0.03 && !down) { down = true; Sound.box(3); } const by = { q, size, p: add(to, Q.rot(q, middle.map(v => -v * size))) }; Table3D.setCarry(t < 1 ? { stage: by, men: Table3D.parts().men.map(() => by), away: 1, around: [-7, 7].flatMap(x => [0, 4].flatMap(y => [-5, 5].map(z => add(by.p, Q.rot(q, [(middle[0] + x) * size, (middle[1] + y) * size, (middle[2] + z) * size]))))) } : null);
    });
  }
  const stop = () => { now = null; Table3D.setCarry(null); };
  return { ready, bring, open, fetch, stop, front, get art() { return now?.art; } };
})();
