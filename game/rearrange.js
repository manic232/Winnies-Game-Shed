// Customise your shed: a button in Settings. Then everything in the shed can be dragged about, resized and turned,
// but not through anything solid. Whatever's been changed stays exactly where it was put, and is kept apart from the rest of the
// saved data. Everything else is left lying about a little differently each time the game starts, as always, but clear of what's
// been moved. With nothing changed, none of this does anything.
const Rearrange = (() => {
  const KEY = 'shed.layout.v1', $$ = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const home = document.getElementById('homeDialog'), room = document.querySelector('.room'), at0 = structuredClone(Shed.left), PI = Math.PI; // at0: how things were left this time
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v), layoutIn = text => { const s = JSON.parse(text); return plain(s) && plain(s.things) ? Object.fromEntries(Object.entries(s.things).filter(([k, v]) => /^[a-z]+\d*$/.test(k) && plain(v))) : null; };
  function read() { try { return layoutIn(localStorage.getItem(KEY)) || {}; } catch (e) { console.warn('The layout could not be read', e); } return {}; }
  let layout = read(), base = {}, spot, look, usual, shifted = {}, blocked = [], settled = false; // layout: what's been changed, as { mug: { x, z, turn, size } }; base: how each thing would be if it hadn't been; usual: the shed as it would be; shifted: what's made way for something that's been moved, this time; blocked: papers there's no room for

  // ---- what can be changed ----
  // get() reads how a thing is now, and put() changes it. Places along the walls and floor are in the room's own units, and those on the table or the windowsill in theirs.
  // `up` is a height above the floor, and `size` is beside the usual one. Something with `two` can be stretched as well: they're what its two ways are called, and v.wide and v.deep are how much further it goes each way than its size makes it. A size on its own changes its height too. `on` is what it's dragged along, if it can be, and box() its corners in the room. put() always starts from how things usually are, so it can be done over and over.
  const left = Shed.left, metre = () => spot.metre, corners = (xs, ys, zs, f = (...p) => p) => xs.flatMap(x => ys.flatMap(y => zs.map(z => f(x, y, z)))), both = (v, r) => [v - r, v + r], up = y => look.floor - y;
  const onTable = (x, y, z) => Shed.onTable([x, y, z]);
  const cm = k => v => `${Math.round(v * k() / metre() * 100)} cm`, room_ = cm(() => 1), corner = v => `${Math.round((look.corner - v) / metre() * 100)} cm`, table_ = cm(() => spot.s), sill_ = cm(() => spot.size);
  const percent = v => `${Math.round(v * 100)}%`, part = v => [v.wide ?? 1, v.deep ?? 1], long = (id, v) => { spot.long = { ...spot.long, [id]: part(v) }; }, its = id => spot.long?.[id] || [1, 1], oval = (r, [a, b], turn) => [r * Math.hypot(a * Math.cos(turn), b * Math.sin(turn)), r * Math.hypot(a * Math.sin(turn), b * Math.cos(turn))], FLOOR = ['Width', 'Depth'], WALL = ['Width', 'Height'], size = (lo, hi, usual_ = () => 1) => ['size', 'Size', () => lo, () => hi, v => `${Math.round(v / usual_() * 100)}%`], turn = (most = PI) => ['turn', 'Turned', () => -most, () => most, v => `${Math.round(v * 180 / PI)}°`];
  const wallX = ['x', 'Along the wall', () => wallFrom(), () => look.corner - 0.3, corner], sideZ = ['z', 'Along the wall', () => 0.6, () => sideTo(), room_], height = ['up', 'Off the floor', () => 0.5, () => 11, room_], outZ = (lo, hi) => ['z', 'Out from the wall', () => lo * metre(), () => hi * metre(), room_];
  const wallFrom = () => look.c[0] + look.c[2] * Math.tan(look.yaw - Math.atan(look.W / 2 / look.f)), sideTo = () => ray(look.W, look.H / 2, 0, look.corner)[2];
  const leaning = (id, name, key, sizes) => ({ id, name, two: sizes && WALL, on: 'sill', h: 'x',
    get: () => { const p = left[key]; return { x: p.at[0], turn: Math.atan2(-p.across[2], p.across[0]), size: 1 }; },
    put: v => { const p = at0[key], b = p.out[1], a = Math.sqrt(1 - b * b), c = Math.cos(v.turn), s = Math.sin(v.turn), k = v.size, [a_, b_] = part(v); left[key] = { ...p, at: [v.x, p.at[1], p.at[2]], hw: p.hw * k * a_, hh: p.hh * k * b_, hd: p.hd * k, across: [c, 0, -s], up: [-b * s, a, -b * c], out: [a * s, b, a * c] }; },
    box: () => { const p = left[key]; return corners([-p.hw, p.hw], [0, 2 * p.hh], [0, 2 * p.hd], (x, y, z) => Shed.inside.onSill(p, x, y, z)); },
    rows: [['x', 'Along the windowsill', () => -sillEnd(0.11), () => sillEnd(0.11), sill_], turn(0.8), ...(sizes ? [size(...sizes)] : [])] });
  const sillEnd = gap => 0.87 * its('window')[0] - gap, sillY = () => spot.win[1] + (0.464 + 0.47 * (its('window')[1] - 1)) * spot.size; // how far things can go along the sill, and how far down it is
  const stool = (id, name, lo, hi) => ({ id, name, two: FLOOR, on: 'stool', h: 'x',
    get: () => ({ x: left[id][0], z: left[id][1], turn: left[id][2], tall: left.big.tall[id], size: 1 }), put: v => { left[id] = [v.x, v.z, v.turn]; left.big[id] = v.size; left.big.tall[id] = v.tall; long(id, v); },
    box: () => { const [x, z] = Shed.inside.seat(id), k = left.big[id], [a, b] = oval(0.37 * k, its(id), left[id][2]); return corners(both(x, a), [-spot.high, 0.85 * k * left.big.tall[id] - spot.high], both(z, b), onTable); }, round: true,
    rows: [['x', 'Across the table', () => -0.75, () => 0.75, table_], ['z', 'From the table’s middle', () => lo, () => hi, table_], turn(), ['tall', 'Height', () => 0.6, () => 1.8, v => table_(0.85 * left.big[id] * v)], size(0.7, 1.3)] });
  const bx = () => spot.broad * its('table')[0], bz = () => spot.broad * its('table')[1], more = () => CARDTABLE.hx * (bx() - 1), further = () => CARDTABLE.hz * (bz() - 1), HX = () => CARDTABLE.hx * bx() + CARDTABLE.half, HZ = () => CARDTABLE.hz * bz() + CARDTABLE.half; // half the table's breadth, each way
  function clearView() { // nothing tall can stand or hang between us and the game on the table
    const top = onTable(0, 0.05, 0)[1], pts = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]].map(([x, z]) => onTable(x, 0, z)).map(p => [p[0], p[2]]), way = prism(rim([...pts, [look.c[0], look.c[2]]]), 1, Math.min(look.c[1], top - 1.05 * spot.s), top); return [{ ...way, only: 'lamp' }, { ...way, only: 'tree' }];
  }
  const THINGS = [
    { id: 'mug', name: 'Mug of coffee', two: FLOOR, on: 'table', h: 'x', get: () => ({ x: left.mug[0], z: left.mug[1], turn: left.mug[2], size: 1 }), put: v => { left.mug = [v.x, v.z, v.turn]; left.big.mug = v.size; long('mug', v); },
      box: () => { const [x, z] = left.mug, k = left.big.mug, [a, b] = oval(0.13 * k, its('mug'), left.mug[2]); return corners(both(x, a), [0.034, 0.034 + 0.29 * k], both(z, b), onTable); }, rows: [['x', 'Across the table', () => -0.95 - more(), () => 0.95 + more(), table_], ['z', 'Towards you', () => -0.80 - further(), () => -0.60, table_], turn(), size(0.6, 1.3)], round: true }, // it keeps to the far end, out of the way of the games
    { id: 'cradle', name: 'Newton’s cradle', on: 'table', h: 'x', get: () => ({ x: left.cradle[0], z: left.cradle[1], turn: left.cradle[2] }), put: v => { left.cradle = [v.x, v.z, v.turn]; },
      box: () => { const [x, z] = left.cradle; return corners(both(x, 0.24), [0.034, 0.40], both(z, 0.15), onTable); }, rows: [['x', 'Across the table', () => -0.82 - more(), () => 0.82 + more(), table_], ['z', 'Towards you', () => -0.76 - further(), () => -0.62, table_], turn(0.6)],
      solid: () => { const [x, z, t] = left.cradle, c = Math.cos(t), s = Math.sin(t); return [slab(corners([-0.19, 0.19], [0.034, 0.40], [-0.125, 0.125], (a, y, b) => onTable(x + a * c - b * s, y, z + a * s + b * c)), 1)]; } },
    stool('stool', 'Your stool', 0.65, 1.55), stool('stool2', 'The other stool', -1.55, -0.65),
    { id: 'table', name: 'Table', two: FLOOR, on: 'top', h: 'z', get: () => ({ z: spot.z, up: spot.high, size: spot.broad }), put: v => { spot.z = v.z; spot.high = v.up; spot.broad = v.size; long('table', v); spot.back = usual.back + CARDTABLE.hx * (bx() - usual.broad); }, // as far off the wall as ever, however broad. What's on it stays the size it is
      box: () => corners(both(0, HX()), [-spot.high, 0.046], both(0, HZ()), onTable), carries: ['stool', 'stool2', 'mug', 'cradle'], rows: [['z', 'Along the wall', () => 0.9 * spot.s, () => sideTo(), room_], ['up', 'Height', () => 1.15, () => 1.85, table_], size(0.95, 1.35, () => usual.broad)],
      solid: () => [slab(corners(both(0, HX()), [-0.19, 0.046], both(0, HZ()), onTable), 1), ...[-1, 1].flatMap(a => [-1, 1].map(b => slab(corners(both(a * (HX() - 0.18), 0.045), [-spot.high, -0.10], both(b * (HZ() - 0.18), 0.045), onTable), 1))), ...clearView(), ...['stool', 'stool2'].map(only => ({ ...block(-60, look.corner + 20, -20, onTable(0, 0.03, 0)[1], -20, 60), only }))] }, // the top, the legs, and our view of the game. No stool's taller than the table
    { id: 'window', name: 'Window', two: WALL, on: 'side', h: 'z', get: () => ({ z: spot.win[0], up: up(spot.win[1]), size: 1 }), put: v => { spot.win = [v.z, look.floor - v.up]; spot.size = usual.size * v.size; long('window', v); for (const o of onSill_()) o.put(within(o, now(o.id))); }, carries: ['pack', 'pad', 'tower', 'cube'],
      solid: () => { const [z, y] = spot.win, k = spot.size, [a, b] = its('window').map((v, i) => [0.87, 0.47][i] * v); return [slab(corners([look.corner - 0.06 * k, look.corner], [y - (b + 0.15) * k, y + (b + 0.03) * k], both(z, (a + 0.16) * k)), 0), slab(corners([look.corner - 0.145 * k, look.corner], [y + (b - 0.01) * k, y + (b + 0.15) * k], both(z, (a + 0.15) * k)), 0)]; }, // the frame, and its sill
      box: () => { const [a, b] = its('window'); return corners([look.corner], both(spot.win[1], (0.47 * b + 0.05) * spot.size), both(spot.win[0], (0.87 * a + 0.13) * spot.size)); }, rows: [sideZ, height, size(0.7, 1.25)] },
    leaning('pack', 'Pack of cards', 'sill', [0.6, 1.5]), leaning('pad', 'Dots and Boxes pad', 'pad', [0.6, 1.4]), leaning('tower', 'Tower of Hanoi', 'tower'),
    { id: 'cube', name: 'Puzzle cube and draughts', two: FLOOR, on: 'sill', h: 'x', there: () => document.querySelector('.later')?.matches('.alone') && Daylight.special() !== 'valentine', get: () => ({ x: left.ledge, turn: left.cube[2], size: 1 }), put: v => { left.ledge = v.x; left.cube = [left.cube[0], left.cube[1], v.turn]; left.big.cube = v.size; long('cube', v); },
      box: () => { const k = 0.19 * left.big.cube, { win, size: g } = spot, [a, b] = its('cube'); return corners([-0.6 * a, 0.62 * a].map((x, i) => i ? x : x - 0.55), [0, 0.55], [0.40 - 0.28 * b, 0.40 + 0.26 * b], (x, y, z) => [look.corner - (z * k - 0.115) * g, sillY() - y * k * g, win[0] + (left.ledge + (x + 0.215) * k) * g]); }, rows: [['x', 'Along the windowsill', () => -sillEnd(0.13), () => sillEnd(0.13), sill_], ['turn', 'Cube turned', () => -PI, () => PI, turn()[4]], size(0.6, 1.5)] },
    { id: 'village', name: 'Village outside', get: () => ({ size: at0.big.village, near: at0.big.near }), put: v => { left.big.village = v.size; left.big.near = v.near; }, // how far it's zoomed in, or out. Any further out than this and it'd run out of village at the sides
      box: () => { const { win, size: k } = spot; const [a, b] = its('window'); return corners([look.corner + 0.15 * k], both(win[1], (0.47 * b - 0.06) * k), both(win[0], (0.87 * a - 0.06) * k)); }, rows: [['size', 'Zoom from the shed', () => 0.7, () => 2.5, v => percent(v / at0.big.village)], ['near', 'Zoom looking out of the window', () => 0.72, () => 1.6, v => percent(v / at0.big.near)]] },
    { id: 'clock', name: 'Clock', two: WALL, on: 'side', h: 'z', get: () => ({ z: spot.clock.z, up: up(spot.clock.y), size: 1 }), put: v => { spot.clock = { z: v.z, y: look.floor - v.up, r: usual.clock.r * v.size }; long('clock', v); }, round: true,
      box: () => corners([look.corner - 0.1], both(spot.clock.y, spot.clock.r * its('clock')[1]), both(spot.clock.z, spot.clock.r * its('clock')[0])), rows: [sideZ, height, size(0.6, 1.6)] },
    { id: 'lamp', name: 'Lamp', two: FLOOR, on: 'lamp', h: 'z', get: () => ({ x: spot.lamp.at[0], z: spot.lamp.out, up: up(spot.lamp.at[1]), size: 1 }),
      put: v => { const l = usual.lamp, x = v.x, q = Shed.inside.seen(x, 0, v.z); spot.lamp = { size: l.size * v.size, out: v.z, x: q[0], at: [x, look.floor - v.up], half: l.size * v.size * look.f / q[2] }; long('lamp', v); },
      box: () => { const { at, out, size: k } = spot.lamp; const [a, b] = its('lamp'); return corners(both(at[0], k * a), [at[1] - 0.8 * k, at[1] + 0.05 * k], both(out, k * b)); }, rows: [sideZ, ['x', 'Out from the wall', () => look.corner - 2.6 * metre(), () => look.corner - 0.3, corner], height, size(0.6, 1.5)] },
    { id: 'darts', name: 'Dartboard', on: 'wall', h: 'x', get: () => ({ x: spot.darts[0], up: up(spot.darts[1]) }), put: v => { spot.darts = [v.x, look.floor - v.up, usual.darts[2]]; },
      solid: () => { const [x, y, k] = spot.darts, a = ring(12).map(([c, s]) => [x + 0.97 * k * c, y + 0.97 * k * s]); return [prism(a, 2, 0, 0.2 * k), slab(corners([x - 2.62 * k, x - 1.08 * k], both(y, 1.02 * k), [0, 0.08 * k]), 2)]; }, // and its slate
      box: () => { const [x, y, k] = spot.darts; return corners(both(x, 0.97 * k), both(y, 0.97 * k), [0.1]); }, rows: [wallX, height] },
    { id: 'heater', name: 'Heater', two: FLOOR, on: 'floor', h: 'x', get: () => ({ x: spot.fire, z: spot.off * spot.wide_, size: 1 }), put: v => { spot.fire = v.x; spot.wide_ = usual.wide_ * v.size; spot.off = v.z / spot.wide_; long('heater', v); },
      box: () => { const w = spot.wide_, z = spot.off * w, [a, b] = its('heater'); return corners([spot.fire - 0.62 * w * a, spot.fire + 0.62 * w * a], [look.floor - 0.92 * w, look.floor], both(z, 0.16 * w * b)); }, rows: [wallX, outZ(0.18, 0.75), size(0.7, 1.4)] },
    { id: 'tree', two: FLOOR, name: () => Shed.standing === 'halloween' ? 'Pumpkin' : spot.xmas ? 'Christmas tree' : 'Plant', on: 'floor', h: 'x', get: () => ({ x: spot.tree[0], z: spot.tree[1], size: spot.grown / spot.metre }), put: v => { spot.tree = [v.x, v.z]; spot.grown = spot.metre * v.size; long('tree', v); }, burns: true, round: true,
      box: () => { const [x, z] = spot.tree, m = spot.grown, h = Shed.standing === 'halloween', [a, b] = its('tree'); return corners(both(x, (h ? 0.30 : 0.34) * m * a), [look.floor - (h ? 0.90 : 1.55) * m, look.floor], both(h ? 0.8 * z : z, 0.25 * m * b)); }, rows: [wallX, outZ(0.25, 1.6), size(0.5, 1.6, () => usual.grown / spot.metre)] },
    { id: 'bin', name: 'Waste-paper basket', two: FLOOR, on: 'floor', h: 'x', burns: true, round: true, there: () => !!spot.bin, get: () => ({ x: spot.bin.x, z: spot.bin.z * spot.bin.h, turn: left.bin[2], size: 1 }), put: v => { const h = usual.bin.h * v.size; spot.bin = { ...usual.bin, x: v.x, h, z: v.z / h }; left.bin = at0.bin.with(2, v.turn); long('bin', v); },
      box: () => { const { x, z, h } = spot.bin, [a, b] = oval(0.40 * h, its('bin'), left.bin[2]); return corners(both(x, a), [look.floor - 1.1 * h, look.floor], both(z * h, b)); }, rows: [wallX, outZ(0.14, 1.6), ['turn', 'Turned', () => -PI, () => 2 * PI, turn()[4]], size(0.6, 1.6)] },
    { id: 'rug', name: 'Rug', two: FLOOR, burns: true, flat: true, on: 'floor', h: 'x', get: () => ({ x: spot.rug.x, z: spot.rug.z, turn: spot.rug.turn, size: 1 }), put: v => { const { w, h } = usual.rug; spot.rug = { x: v.x, z: v.z, turn: v.turn, w: w * v.size * part(v)[0], h: h * v.size * part(v)[1] }; },
      box: () => { const { x, z, w, h, turn: t } = spot.rug, c = Math.cos(t), s = Math.sin(t); return corners([-w, w], [0], [-h, h], (a, _, b) => [x + a * c - b * s, look.floor, z + a * s + b * c]); }, rows: [wallX, outZ(0.4, 2.4), turn(PI / 2), size(0.5, 1.6)] },
    { id: 'crate', name: 'Box leaning on the wall', on: 'floor', h: 'x', burns: true, there: () => !!spot.crate, seen: () => !!Shed.inside.leaning(), get: () => ({ x: spot.crate.x, turn: spot.crate.turn, lean: spot.crate.lean }), put: v => { spot.crate = { x: v.x, turn: v.turn, lean: v.lean, half: usual.crate.half }; },
      box: () => { const { crateAt, onCrate } = Shed.inside, t = crateAt(); return corners([-1, 1], [0, 2], [0, 2 * t.deep], (x, y, z) => onCrate(t, x, y, z)); }, rows: [wallX, turn(0.6), ['lean', 'Leaning', () => 0.08, () => 0.5, turn()[4]]] },
    { id: 'cartons', name: 'Cardboard boxes', two: FLOOR, on: 'floor', h: 'x', burns: true, get: () => ({ x: spot.pile.x, z: spot.pile.z, size: spot.pile.k / spot.metre * 2 }), put: v => { spot.pile = { x: v.x, z: v.z, k: spot.metre / 2 * v.size }; long('cartons', v); },
      solid: () => cartons().map((pts, i) => slab(pts, i < 5 ? 1 : undefined)), box: () => cartons().flat(), rows: [['x', 'Out from the wall', () => look.corner - 2 * metre(), () => look.corner, corner], sideZ, size(0.6, 1.3, () => usual.pile.k / spot.metre * 2)] },
    { id: 'web', name: 'Cobweb', two: WALL, get: () => ({ size: 1 }), put: v => { left.big.web = v.size; long('web', v); }, box: () => { const [x, y] = look.web, [k, l] = its('web').map(v => 1.45 * left.big.web * v); return [[x, y, 0], [x - k, y, 0], [x - 0.8 * k, y + 0.8 * l, 0], [x, y + l, 0]]; }, rows: [size(0.4, 2.2)] }, // it stays in its corner
    { id: 'spider', name: 'Spider', two: ['Width', 'Length'], there: () => { const c = document.getElementById('spider'); return !c.hidden; }, get: () => ({ size: 1 }), put: v => { left.big.spider = v.size; long('spider', v); }, box: () => { const k = Math.max(...its('spider')) * left.big.spider, [a, b] = Spider.home().map(q => q * left.big.spider * its('spider')[1] / Shed.inside.UNIT); return corners(both(look.web[0] - a, 0.24 * k), both(look.web[1] + b, 0.24 * k), [0]); }, rows: [size(0.5, 4)] },
  ];
  const cartons = () => Furnishings.pile(left.pile, [...its('cartons')].reverse()).map(([[x, y, z, a], [w, h, d]]) => { const { x: X, z: Z, k } = spot.pile, c = Math.cos(a), s = Math.sin(a); return corners([-w, w], [-h, h], [-d, d], (p, q, r) => [X - (z - p * s + r * c) * k, look.floor - (y + q) * k, Z + (x + p * c + r * s) * k]); }); // the corners of each of them
  // The papers on the walls are different each time, so what's kept is where each of them goes whenever it's up.
  const paper = p => { const id = 'paper' + p.tile, side = layout[id]?.side ?? p.side, on = side ? 'side' : 'wall', it = () => spot.hung.find(q => q.tile === p.tile); return { id, name: titled(p.tile), two: WALL, on, h: 'x', there: () => !!it(),
    get: () => { const q = it(); return { x: q.x, up: up(q.y), turn: Math.atan2(q.s, q.c), size: 1, side: q.side }; }, put: v => { const q = it(), u = usual.hung.find(o => o.tile === p.tile); if (v.side !== undefined) q.side = v.side; q.x = v.x; q.y = look.floor - v.up; q.c = Math.cos(v.turn); q.s = Math.sin(v.turn); q.hw = u.hw * v.size * part(v)[0]; q.hh = u.hh * v.size * part(v)[1]; },
    box: () => { const q = it(); return corners([-q.hw, q.hw], [-q.hh, q.hh], [0], (a, b) => { const x = q.x + a * q.c - b * q.s, y = q.y + a * q.s + b * q.c; return q.side ? [look.corner, y, x] : [x, y, 0]; }); },
    solid: p.tile === Pinups.SWITCH && side ? () => { const q = it(), m = spot.metre; return [slab(corners([look.corner - 0.07 * m, look.corner], [q.y - q.hh - 0.12 * m, q.y + q.hh], both(q.x, Math.min(q.hw, 0.038 * m))), 0)]; } : undefined, // the switch is thick enough to be stopped by the window, as it'd be hidden behind the frame, or under the sill
    rows: [side ? ['x', ...sideZ.slice(1)] : wallX, height, turn(PI / 4), size(0.5, 1.8)] }; };
  // Some things needn't be there at all. Which ones is kept in the layout too, under `gone`, as { bin: 1 }. The rest are how you get to a game, or hold one up, or are what lights it.
  const EXTRAS = { mug: 'Mug of coffee', cube: 'Puzzle cube and draughts', clock: 'Clock', heater: 'Heater', tree: '', bin: 'Waste-paper basket', rug: 'Rug', cartons: 'Cardboard boxes', web: 'Cobweb', spider: 'Spider', papers: 'All the posters and notes' }, tileOf = id => /^paper\d+$/.test(id) ? +id.slice(5) : null, extra = id => id in EXTRAS || tileOf(id) !== null && tileOf(id) !== Pinups.SWITCH, gone = id => !!layout.gone?.[id] && extra(id), away = id => gone(id) || tileOf(id) !== null && tileOf(id) < 12 && gone('papers'); // from 12 on they're always there: the calendar, the piece out of the paper and the light switch
  const papers = () => spot.hung.map(paper), all = () => [...THINGS, ...papers()].filter(t => !away(t.id) && (!t.there || t.there())), shows = t => !t.seen || t.seen(), named = t => typeof t.name === 'function' ? t.name() : t.name, find = id => all().find(t => t.id === id), titled = tile => tile > 11 ? ['Calendar', 'Newspaper cutting', 'Light switch'][tile - 12] : tile < 6 ? `Poster: ${Pinups.NAMES[tile]}` : `Note: ${Pinups.NAMES[tile]}`, onSill_ = () => all().filter(t => RESTS[t.id] === 'window');
  // Which posters and notes are up is different each time, but any of them can be kept where it is for good. These are the ones that have been: see hang() in pinups.js. `instead` is what one of them took the place of, which stays down for the rest of this visit.
  Pinups.kept = () => Object.entries(layout).filter(([id, v]) => v.keep && tileOf(id) !== null && !gone(id)).map(([id, v]) => { const { look } = Shed.inside, [a, b] = part(v); return { tile: tileOf(id), side: v.side || 0, x: v.x, y: look.floor - v.up, turn: v.turn || 0, wide: (v.size || 1) * a, high: (v.size || 1) * b, instead: v.visit === Pinups.visit ? v.instead : undefined }; });
  const within = (t, v) => { const out = { ...v }; for (const [k, , lo, hi] of t.rows) out[k] = Math.max(lo(), Math.min(hi(), Number.isFinite(v[k]) ? v[k] : base[t.id][k])); if (t.two) { const [, , lo, hi] = t.rows.find(r => r[0] === 'size'); for (const k of ['wide', 'deep']) out[k] = Math.max(lo(), Math.min(hi(), out.size * (Number.isFinite(v[k]) ? v[k] : 1))) / out.size; } for (const k in out) if (!Number.isFinite(out[k])) delete out[k]; return out; };

  // ---- what's solid ----
  // Everything's a flat shape with some thickness: `poly` is the shape, looking along `axis`, and lo and hi are the corners of the block it fits in. Anything with no axis is just the block.
  const rim = Shed.inside.outlineOf, ring = n => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * PI), Math.sin(i / n * 2 * PI)]), span = (pts, i) => [Math.min(...pts.map(p => p[i])), Math.max(...pts.map(p => p[i]))], others = axis => [0, 1, 2].filter(i => i !== axis);
  function slab(pts, axis) { const [x, y, z] = [0, 1, 2].map(i => span(pts, i)), [a, b] = axis === undefined ? [0, 1] : others(axis); return { lo: [x[0], y[0], z[0]], hi: [x[1], y[1], z[1]], axis, poly: axis === undefined ? null : rim(pts.map(p => [p[a], p[b]])) }; }
  function prism(poly, axis, from, to) { const [a, b] = others(axis), lo = [], hi = []; [lo[a], hi[a]] = span(poly, 0); [lo[b], hi[b]] = span(poly, 1); lo[axis] = from; hi[axis] = to; return { lo, hi, axis, poly }; }
  const block = (x0, x1, y0, y1, z0, z1) => ({ lo: [x0, y0, z0], hi: [x1, y1, z1] });
  function solids(t) {
    if (!t.on) return []; if (t.solid) return t.solid(); const pts = t.box(), axis = t.on === 'wall' ? 2 : t.on === 'side' ? 0 : 1; if (axis !== 1) { const thick = pts.map(p => p.with(axis, axis ? 0.06 : look.corner - 0.06)); pts.push(...thick); } // even paper's a little thick
    const s = slab(pts, axis); if (t.round) { const [a, b] = others(axis), m = [a, b].map(i => (s.lo[i] + s.hi[i]) / 2), r = [a, b].map(i => (s.hi[i] - s.lo[i]) / 2); s.poly = ring(12).map(([c, n]) => [m[0] + r[0] * c, m[1] + r[1] * n]); } return [s];
  }
  function room_s() { // the walls, the floor, the corner post, and what's on the wall that can't be moved
    const { deep, corner, floor } = look, { spot: s } = Shed.inside, post = Shed.inside.POST, list = [block(corner, corner + 20, -20, 40, -20, 60), block(-60, corner + 20, -20, 40, -20, 0), block(-60, corner + 20, floor, floor + 20, -20, 60), block(corner - post, corner, -20, 40, 0, post)];
    for (const [x, y, w, h] of s.cells) list.push(block(x - w, x + w, y - h, y + h + 0.75, 0, deep)); for (const [x, y, w, h] of s.rows) list.push(block(x - w, x + w, y - h, y + h, 0, deep)); // the boxes with their labels, and the shelves
    for (const [x, y, w, h] of [s.sign, ...s.plaques]) list.push(block(x - w, x + w, y - h, y + h, 0, 0.10)); return list;
  }
  const rect = (s, axis) => { const [a, b] = others(axis); return [[s.lo[a], s.lo[b]], [s.hi[a], s.lo[b]], [s.hi[a], s.hi[b]], [s.lo[a], s.hi[b]]]; };
  function flatDepth(P, Q) { // how far two shapes overlap, at the least
    let least = Infinity; for (const R of [P, Q]) for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-6) continue; const n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l], on = S => { let a = Infinity, b = -Infinity; for (const v of S) { const d = v[0] * n[0] + v[1] * n[1]; if (d < a) a = d; if (d > b) b = d; } return [a, b]; }, [a, b] = on(P), [c, d] = on(Q); least = Math.min(least, b - c, d - a); if (least <= 0) return 0; } return least;
  }
  function depth(a, b, gap = 0) {
    let d = Infinity; for (let i = 0; i < 3; i++) { d = Math.min(d, a.hi[i] - b.lo[i] + gap, b.hi[i] - a.lo[i] + gap); if (d <= 0) return 0; } if (gap) return d;
    for (const axis of new Set([a.axis, b.axis])) if (axis !== undefined) { d = Math.min(d, flatDepth(a.axis === axis ? a.poly : rect(a, axis), b.axis === axis ? b.poly : rect(b, axis))); if (d <= 0) return 0; } return d;
  }
  const RESTS = { mug: 'table', cradle: 'table', pack: 'window', pad: 'window', tower: 'window', cube: 'window' }; // these stand on it, so they're not in its way
  const passes = (a, b) => RESTS[a.id] === b.id || RESTS[b.id] === a.id || a.flat && b.id !== 'heater' || b.flat && a.id !== 'heater'; // and anything can stand on the rug
  const heat = (a, b) => (a.burns && b.id === 'heater' || b.burns && a.id === 'heater') && !a.flat && !b.flat ? 0.08 * metre() : 0; // nothing that burns goes right up to the fire
  // What's in the way of a thing where it is now, and how far into it each of them is.
  function clash(t, list = all()) {
    const moving = [t, ...list.filter(o => t.carries?.includes(o.id))], rest = list.filter(o => !moving.some(m => m.id === o.id)).map(o => [o, solids(o)]), fixed = room_s(), hits = {}, hit = (key, a, b, gap) => { if (a.only && a.only !== key.split(' ')[1] || b.only && b.only !== key.split(' ')[0]) return; const d = depth(a, b, gap); if (d > 0.01) hits[key] = Math.max(hits[key] || 0, d); };
    for (const m of moving) {
      const own = solids(m); for (const a of own) { fixed.forEach((b, i) => { if (m.flat ? i < 4 : i || RESTS[m.id] !== 'window') hit(`${m.id} room${i}`, a, b, 0); }); for (const [o, theirs] of rest) if (!passes(m, o)) for (const b of theirs) hit(`${m.id} ${o.id}`, a, b, heat(m, o)); }
      if (t.id === 'window') for (const o of moving.slice(1)) if (m !== t && o.id > m.id) for (const a of own) for (const b of solids(o)) hit(`${m.id} ${o.id}`, a, b, 0); // a narrower one brings what's on its sill closer together
      if (m === t) for (const o of moving.slice(1)) if (!passes(t, o)) for (const a of own) for (const b of solids(o)) hit(`${t.id} ${o.id}`, a, b, 0);
    }
    return hits;
  }
  const clear = (hits, had) => Object.entries(hits).every(([k, d]) => d <= Math.max((had[k] || 0) + 1e-6, 0.014)); // whatever was already touching something isn't stuck there, but can't go any further in, however many times it's pushed
  // How far something can go towards where it's wanted: all the way if there's room for it there, and otherwise until it's stopped, sliding along whatever's in the way.
  function towards(t, from, to) {
    const list = all().filter(shows); t.put(from); const had = clash(t, list), fits = v => { t.put(v); return clear(clash(t, list), had); }; if (fits(to)) return to; const keys = Object.keys(to).filter(k => to[k] !== from[k]), N = 24; let v = from;
    for (let i = 0; i < N; i++) { const step = keys.map(k => [k, v[k] + (to[k] - v[k]) / (N - i)]), next = { ...v, ...Object.fromEntries(step) }; if (fits(next)) { v = next; continue; } if (keys.length > 1) for (const [k, n] of step) { const one = { ...v, [k]: n }; if (fits(one)) v = one; } }
    t.put(v); return v;
  }
  // Whatever hasn't been moved makes way for what has, just the once: the papers aren't put up if there's something there, and the rest go to the nearest place that's clear.
  function settle(only) {
    if (!only) { shifted = {}; blocked = []; } settled = true; if (!Object.keys(layout).length) return;
    for (let pass = 0, more = true; more && pass < 8; pass++) { more = false; for (const t of all()) { // if there's no room for something, the others move up for it, and then have to be looked at again
      if (!t.on || layout[t.id] || blocked.includes(t.id) || only && !pass && t.id !== only) continue; const ours = hits => Object.keys(hits).some(k => { const o = k.split(' ')[1]; return layout[o] || shifted[o]; }), hits = clash(t); if (!ours(hits)) continue;
      if (t.id.startsWith('paper') && tileOf(t.id) < 13) { blocked.push(t.id); continue; }
      const was_ = base[t.id], had = Object.fromEntries(Object.entries(hits).filter(([k]) => { const o = k.split(' ')[1]; return !layout[o] && !shifted[o]; })), row = k => t.rows.find(r => r[0] === k), along = [row(t.h), t.on === 'floor' || t.on === 'table' || t.on === 'stool' ? row(t.h === 'z' ? 'x' : 'z') : ['side', 'wall'].includes(t.on) ? row('up') : null].filter(Boolean), places = (r, n) => { const lo = r[2](), hi = r[3](); return [was_[r[0]], ...Array.from({ length: n + 1 }, (_, i) => lo + (hi - lo) * i / n)]; };
      const tries = places(along[0], 60).flatMap(a => (along[1] ? places(along[1], 6) : [0]).map(b => ({ ...was_, [along[0][0]]: a, ...(along[1] ? { [along[1][0]]: b } : {}) }))).map(v => [v, along.reduce((s, r) => s + Math.abs(v[r[0]] - was_[r[0]]), 0)]).sort((a, b) => a[1] - b[1]);
      const fits = test => tries.find(([v]) => { t.put(v); return test(clash(t)); })?.[0], fixed_ = hits => Object.fromEntries(Object.entries(hits).filter(([k]) => { const o = k.split(' ')[1]; return layout[o] || o.startsWith('room'); })), found = fits(h => clear(h, had)) || (pass < 5 && fits(h => clear(fixed_(h), had) && !Object.keys(h).some(k => shifted[k.split(' ')[1]] && pass < 2))) || fits(h => clear(fixed_(h), had)); t.put(found || now(t.id)); if (found) { shifted[t.id] = found; more = true; }
    } }
  }

  function order() { // so shed.js knows what's in front of what: see inTurn() there
    const blocks = id => { const t = find(id); return t ? [...solids(t).filter(s => !s.only)] : []; }, over = list => list.length ? [0, 2].flatMap(i => [Math.min(...list.map(s => s.lo[i])), Math.max(...list.map(s => s.hi[i]))]) : null, eight = s => corners([s.lo[0], s.hi[0]], [s.lo[1], s.hi[1]], [s.lo[2], s.hi[2]]);
    spot.plan = {}; spot.outlines = {}; const seats = [...blocks('stool'), ...blocks('stool2')]; for (const id of ['darts', 'table', 'heater', 'crate', 'bin', 'tree', 'cartons', 'lamp']) { const list = blocks(id); if (list.length) { spot.plan[id] = over(list); spot.outlines[id] = (id === 'table' ? [...list, ...seats, ...blocks('mug')] : list).map(eight); } }
    spot.plan.under = over([...blocks('table'), ...seats]); spot.covers = ['table', 'tree', 'cartons', 'lamp'].flatMap(k => spot.outlines[k] || []); // and what might be in front of the window, where there's no rain
  }
  function putAway() { // shed.js goes without these. It's done last, so that everything's been measured first
    spot.gone = new Set(Object.keys(EXTRAS).filter(gone)); const has = id => spot.gone.has(id); if (has('clock')) spot.clock = null; if (has('tree')) spot.tree = null; if (has('bin')) spot.bin = null; if (has('rug')) spot.rug = { ...spot.rug, x: -99 }; if (has('mug')) left.mug = [99, 99, 0]; if (has('web')) left.big.web = 1e-4;
    if (spot.hung.some(p => away('paper' + p.tile))) spot.hung = spot.hung.filter(p => !away('paper' + p.tile)); if (spot.plan && has('heater') && spot.xmas && spot.tree) { const { fire: x, wide_: w } = spot; spot.plan.heater = [x - 1.32 * w, x - 0.62 * w, 0, 0.12 * w]; spot.outlines.heater = [corners([x - 1.32 * w, x - 0.62 * w], [look.floor - 0.55 * w, look.floor], [0, 0.12 * w])]; } // the tree's lights still need their socket
  }
  const ball = b => { const { x, h } = spot.bin, z = left.bin[4] * h; return { id: 'ball', on: 'floor', burns: true, round: true, rows: [], box: () => corners(both(x + b * h, 0.15 * h), [look.floor - 0.30 * h, look.floor], both(z, 0.15 * h)) }; };
  function missed() { // the ball of paper that missed the basket goes wherever it's moved to, but not into anything: it's on whichever side there's room
    const was_ = spot.bin.ball, far = Math.abs(was_), bad = b => Object.values(clash(ball(b))).reduce((a, d) => a + d, 0);
    const tries = [was_, -was_, ...[0.62, 0.8, 1.0, 1.25].flatMap(k => [Math.sign(was_) * k, -Math.sign(was_) * k])].filter(b => Math.abs(b) <= Math.max(far, 1.25)), had = []; let to = null; for (const b of tries) { const d = bad(b); if (!d) { to = b; break; } had.push([b, d]); } // this is done every time the shed is, so it stops at the first with room
    spot.bin = { ...spot.bin, ball: to ?? had.sort((a, b) => a[1] - b[1])[0][0] };
  }

  // shed.js calls this before it works out where everything goes, and again once it has.
  function change(_, now_) {
    if (!now_) { for (const k in at0) left[k] = structuredClone(at0[k]); return; }
    ({ look } = Shed.inside); spot = now_; usual = { ...spot, hung: spot.hung.map(p => ({ ...p })) }; base = {}; { const moved = [...Object.keys(layout), ...Object.keys(shifted)].filter(k => !['village', 'gone', 'web', 'spider'].includes(k)), WITH = { stool: 'table', stool2: 'table', mug: 'table', pack: 'window', pad: 'window', tower: 'window', cube: 'window', tree: 'pumpkin' }, lights = moved.some(k => ['lamp', 'window'].includes(k)), own = new Set(moved.map(k => WITH[k] || k)); spot.roomy = name => lights || own.has(name) ? 0.5 : 0; } // the shadow of anything that's been moved can reach further than usual, and so can they all if it was the light. It takes longer to draw, so it's only done for those
    if (look.wide) { const list = all(); for (const t of list) base[t.id] = t.get(); for (const t of list) if (layout[t.id] || shifted[t.id]) t.put(within(t, now(t.id))); if (!settled) settle(); } // they're all read before any are changed
    if (look.wide) { if (spot.bin) missed(); order(); }
    if (blocked.length) spot.hung = spot.hung.filter(p => !blocked.includes('paper' + p.tile)); { const [a, b] = its('spider'); Spider.setSize(left.big.spider * b, left.big.spider * a); } Spider.setWeb(!gone('web'), its('web').map(v => v * left.big.web)); Spider.putAway(gone('spider')); { const tick = document.getElementById('setArachnophobia'), off = gone('spider'), row = tick.closest('.setting'); tick.disabled = off; row.classList.toggle('locked', off); row.title = off ? 'The spider’s been put away already, in Customise your shed.' : ''; } putAway();
  }

  // ---- finding things in the picture ----
  const dir = (X, Y) => { const a = (X - look.m[0]) / look.f, b = (Y - look.m[1]) / look.f; return look.ahead.map((v, i) => v + look.right[i] * a + look.down[i] * b); };
  function ray(X, Y, axis, at) { const d = dir(X, Y), t = (at - look.c[axis]) / d[axis]; return look.c.map((v, i) => v + d[i] * t); } // where that spot in the picture meets a wall or the floor
  const inTable = p => ({ x: spot.back - (look.corner - p[0]) / spot.s, z: (p[2] - spot.z) / spot.s });
  const PLANES = {
    wall: (X, Y) => { const p = ray(X, Y, 2, 0); return { x: p[0], up: up(p[1]) }; }, side: (X, Y) => { const p = ray(X, Y, 0, look.corner); return { z: p[2], x: p[2], up: up(p[1]) }; }, // along the side wall is x for a paper, and z for the rest
    lamp: (X, Y) => { const p = ray(X, Y, 0, spot.lamp.at[0]); return { z: p[2], up: up(p[1]) }; }, floor: (X, Y) => { const p = ray(X, Y, 1, look.floor); return { x: p[0], z: p[2] }; },
    top: (X, Y) => ({ z: ray(X, Y, 1, look.floor - spot.high * spot.s)[2] }), table: (X, Y) => inTable(ray(X, Y, 1, look.floor - spot.high * spot.s)), stool: (X, Y) => { const p = inTable(ray(X, Y, 1, look.floor)); return { x: p.x, z: p.z - Math.sign(p.z) * 1.01 * (bz() - 1) }; }, // as in shed.js's seat()
    sill: (X, Y) => ({ x: (ray(X, Y, 0, look.corner)[2] - spot.win[0]) / spot.size }),
  };
  const FEET = { wall: v => [v.x, look.floor - v.up, 0], side: v => [look.corner, look.floor - v.up, v.z ?? v.x], lamp: v => [spot.lamp.at[0], look.floor - v.up, v.z], floor: v => [v.x, look.floor, v.z ?? 0.3], top: v => [look.corner - spot.back * spot.s, look.floor - spot.high * spot.s, v.z], table: v => onTable(v.x, 0, v.z), stool: v => onTable(v.x, -spot.high, v.z + Math.sign(v.z) * 1.01 * (bz() - 1)), sill: v => [look.corner, sillY(), spot.win[0] + v.x * spot.size] };
  const foot = (t, v) => Shed.inside.seen(...FEET[t.on](v)); // where in the picture it stands or hangs. That's what follows the mouse, wherever you've got hold of it: the floor behind the top of a plant is a long way off
  const ONE_WAY = new Set(['table', 'crate', 'pack', 'pad', 'tower', 'cube']); // these only slide along
  function nearest(t, X, Y) { // the place along its way that's nearest to there in the picture
    const v = now(t.id), row = t.rows.find(r => r[0] === t.h), off = k => { const q = foot(t, { ...v, [t.h]: k }); return Math.hypot(q[0] - X, q[1] - Y); }; let lo = row[2](), hi = row[3]();
    for (let i = 0; i < 6; i++) { const step = (hi - lo) / 20; let best = lo; for (let j = 0; j <= 20; j++) if (off(lo + j * step) < off(best)) best = lo + j * step; [lo, hi] = [Math.max(lo, best - step), Math.min(hi, best + step)]; } return { [t.h]: (lo + hi) / 2 };
  }
  function scale() { const r = room.getBoundingClientRect(); return [r.left, r.top, r.width / room.offsetWidth * Shed.inside.UNIT]; }
  const place = e => { const [l, t, k] = scale(); return [(e.clientX - l) / k, (e.clientY - t) / k]; };
  function outline(t) { // round all its corners
    return rim(t.box().map(p => Shed.inside.seen(...p)).filter(p => p[2] > 0.1));
  }
  const area = h => Math.abs(h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const inside = (h, x, y) => { let on = false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) if (h[i][1] > y !== h[j][1] > y && x < (h[j][0] - h[i][0]) * (y - h[i][1]) / (h[j][1] - h[i][1]) + h[i][0]) on = !on; return on; };
  const under = e => { const [x, y] = place(e); return all().filter(t => shows(t) && (t.id !== 'village' || chosen === t.id)).map(t => [t, outline(t)]).filter(([, h]) => inside(h, x, y)).sort((a, b) => area(a[1]) - area(b[1]))[0]?.[0] || null; }; // the smallest, so the mug comes before the table

  // ---- editing ----
  let open = false, chosen = null, over = null, drag = null, was = '', undo = [], redo = [], due = false, wheel = 0, last = '';
  const now = id => ({ ...base[id], ...shifted[id], ...layout[id] }), copy = () => JSON.stringify([layout, shifted, blocked]), back = text => { [layout, shifted, blocked] = JSON.parse(text); };
  function look_(to) { // the village is only a picture, so nothing has to make way for it. While you change how it looks from the window, that's where you are
    const t = find('village'), v = within(t, { ...now('village'), ...to }); for (const k in v) v[k] = Math.round(v[k] * 1e4) / 1e4; layout = { ...layout, village: v }; t.put(v); peep('near' in to); Shed.redraw(); rows();
  }
  function peep(on) { Shed.peep(on); svg.style.display = on ? 'none' : ''; }
  function set(id, to) { if (id === 'village') return look_(to); const t = find(id); if (!t) return; const from = within(t, now(id)), v = towards(t, from, within(t, { ...from, ...to })); if (Object.keys(v).every(k => v[k] === from[k]) && !due) return rows(); for (const k in v) v[k] = Math.round(v[k] * 1e4) / 1e4; layout = { ...layout, [id]: v }; if (!due) { due = true; requestAnimationFrame(() => { due = false; show(); }); } }
  function show() { peep(false); Shed.again(); Shed.sight(); draw(); rows(); } // everything's worked out again, and drawn
  function done() { const c = copy(); if (c !== last) { undo.push(last); if (undo.length > 200) undo.shift(); redo = []; last = c; } buttons(); } // the end of one change
  function step(from, to) { if (!from.length) return; to.push(last); last = from.pop(); back(last); show(); again(); }
  function bring(id, on) { // puts one of the EXTRAS away, or gets it out again
    const { gone: had = {}, ...rest } = layout, { [id]: _, ...others } = had, next = on ? others : { ...others, [id]: 1 }; layout = Object.keys(next).length ? { ...rest, gone: next } : rest; delete shifted[id];
    if (on) { // if something's been moved to where it was, it goes to the nearest place there's room
      Shed.again(); Shed.sight(); const t = find(id); if (id === 'papers') settled = false; else if (t) { if (layout[id] && Object.entries(clash(t)).some(([k, d]) => { const o = k.split(' ')[1]; return d > 0.014 && (layout[o] || shifted[o]); })) { const { [id]: _, ...without } = layout; layout = without; Shed.again(); Shed.sight(); } settle(id); }
    }
    show(); again(); done();
  }
  function again() { options(); if (chosen && ![...list.options].some(o => o.value === chosen)) return pick(null); list.value = chosen || ''; sliders(); buttons(); draw(); } // what there is to choose from may have changed
  function pick(id) { peep(false); chosen = id; list.value = id || ''; sliders(); draw(); buttons(); }

  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), marks = [0, 1].map(i => { const p = document.createElementNS(NS, 'polygon'); p.setAttribute('class', i ? 'chosen' : 'over'); svg.append(p); return p; }), tip = $$('span', { className: 'tip', hidden: true });
  const list = $$('select', { ariaLabel: 'What to change', onchange: () => pick(list.value) }), box = $$('div', { className: 'rows' }), head = $$('h2', { textContent: 'Customise your shed' });
  const button = (textContent, onclick, className = 'plain') => $$('button', { type: 'button', textContent, onclick, className });
  const undo_ = button('Undo', () => step(undo, redo)), redo_ = button('Redo', () => step(redo, undo)), one = button('Put this one back', () => { const id = chosen, { [id]: _, ...rest } = layout; layout = rest; if (gone(id)) return bring(id, true); delete shifted[id]; Shed.again(); Shed.sight(); settle(id); show(); sliders(); done(); }), every = button('Reset to defaults', () => { layout = {}; shifted = {}; blocked = []; show(); again(); done(); }), say = (b, text) => { const own = b.dataset.own ??= b.textContent; b.textContent = text; clearTimeout(b.timer); b.timer = setTimeout(() => { b.textContent = own; }, 2500); };
  const copy_ = button('Copy layout', async () => { try { await navigator.clipboard.writeText(JSON.stringify({ v: 1, things: layout })); say(copy_, 'Copied'); } catch { say(copy_, 'Couldn’t copy'); } }), paste_ = button('Paste layout', async () => { try { paste(await navigator.clipboard.readText()); } catch { say(paste_, 'Press Ctrl+V'); } });
  function paste(text) { let to = null; try { to = layoutIn(text); } catch {} if (!to) return say(paste_, 'No layout copied'); layout = to; settled = false; show(); options(); pick(null); done(); say(paste_, 'Pasted'); }
  addEventListener('paste', e => { if (open && !document.querySelector('dialog[open]:not(#homeDialog)')) { e.preventDefault(); paste(e.clipboardData.getData('text')); } });
  undo_.title = 'Ctrl+Z'; redo_.title = 'Ctrl+Y'; every.title = 'Puts everything back to how the shed was made'; copy_.title = 'To keep somewhere, or send to someone else with the Game Shed'; paste_.title = 'Lays the shed out as it was when the layout was copied';
  const panel = $$('div', { className: 'panel' }, head, $$('p', { textContent: 'Drag anything in the shed to move it. Turn the mouse wheel to make most things bigger or smaller.' }), list, box, $$('div', { className: 'pair' }, undo_, redo_), $$('div', { className: 'pair' }, one, every), $$('div', { className: 'pair' }, copy_, paste_), $$('footer', {}, button('Cancel', () => close(false)), button('Done', () => close(true), 'main')));
  const layer = $$('div', { id: 'rearrange' }, svg, tip, panel);
  document.head.append($$('style', { textContent: `
#rearrange { position: fixed; inset: 0; z-index: 50; touch-action: none; user-select: none; } #rearrange.can { cursor: var(--open, grab); } #rearrange.moving { cursor: var(--fist, grabbing); }
#rearrange svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } #rearrange polygon { fill: none; stroke-linejoin: round; } #rearrange .over { stroke: #fff9; stroke-width: 1.5; stroke-dasharray: 5 4; } #rearrange .chosen { stroke: #ffd257; stroke-width: 2.5; }
#rearrange .tip { position: absolute; padding: 3px 9px; border-radius: 6px; background: #1c110ae0; color: #fbf3df; pointer-events: none; white-space: nowrap; }
#rearrange .panel { position: absolute; left: clamp(8px, 30vw, calc(100vw - 356px)); top: clamp(8px, 25vh, calc(100dvh - 780px)); width: 340px; max-width: calc(100vw - 32px); max-height: calc(100dvh - 32px); overflow: auto; box-sizing: border-box; padding: 14px 18px 16px; border-radius: 4px; color: var(--ink); background: var(--fibre), var(--paper); box-shadow: 0 12px 44px #000b; cursor: default; font-size: 15px; }
#rearrange h2 { margin: 0 0 6px; font-size: 21px; cursor: move; touch-action: none; } #rearrange p { margin: 0 0 10px; color: var(--ink-soft); }
#rearrange select { width: 100%; height: 38px; padding: 0 8px; border: 1.5px solid var(--rule); border-radius: 8px; background: #fffefa; color: var(--ink); font: inherit; }
#rearrange label { display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; margin-top: 9px; } #rearrange output { font-weight: 600; font-variant-numeric: tabular-nums; } #rearrange input { grid-column: 1 / -1; width: 100%; margin: 0; accent-color: var(--ink); } #rearrange label.tick { grid-template-columns: auto 1fr; align-items: center; } #rearrange label.choose { grid-template-columns: auto 1fr; align-items: center; } #rearrange .rows p { margin: 6px 0 0; font-size: 13.5px; } #rearrange .tick input { grid-column: auto; width: 18px; height: 18px; }
#rearrange .pair, #rearrange footer { display: flex; gap: 8px; margin-top: 10px; } #rearrange .pair + .pair { margin-top: 8px; } #rearrange footer { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--rule); } #rearrange button { flex: 1 1 auto; min-height: 36px; padding: 0 10px; border-radius: 8px; font-size: 14px; font-weight: 600; white-space: nowrap; } #rearrange button:disabled { opacity: .45; cursor: default; }
@media (prefers-reduced-motion: no-preference) { #rearrange { transition: opacity .2s; } @starting-style { #rearrange { opacity: 0; } } }` }));

  let inputs = [];
  function options() { const put = Object.keys(layout.gone || {}).filter(id => gone(id) && id !== 'papers').map(id => [id, `${EXTRAS[id] || (id === 'tree' ? named(THINGS.find(t => t.id === id)) : titled(tileOf(id)))} (put away)`]), things = [...all().filter(t => shows(t)).map(t => [t.id, named(t)]), ...put, ['papers', EXTRAS.papers + (gone('papers') ? ' (put away)' : '')]].sort((a, b) => a[1].localeCompare(b[1])); list.replaceChildren($$('option', { value: '', textContent: 'Choose something, or click it' }), ...things.map(([value, textContent]) => $$('option', { value, textContent }))); }
  // Something with a width and a depth has a slider for each. They go together, height and all, unless you'd rather stretch it: then each is on its own, and its height stays as it is.
  let together = true; const least = (t, v) => { const [, , lo, hi] = t.rows.find(r => r[0] === 'size'), [a, b] = t.two ? part(v) : [1, 1]; return [lo() / Math.min(a, b), hi() / Math.max(a, b)]; }, scaled = (t, v, to) => { const [lo, hi] = least(t, v); return Math.max(lo, Math.min(hi, to)); }; // how small and how big it can go without changing its shape
  function sliders() {
    const t = chosen && find(chosen), slider = (name, a, b, read, write, words) => { const out = $$('output'), input = $$('input', { type: 'range', min: a, max: b, step: (b - a) / 1000, oninput: () => set(t.id, write(+input.value)), onchange: done }); return { input, out, read, words, label: $$('label', {}, name, out, input) }; }, ticked = (text, checked, onchange) => $$('label', { className: 'tick' }, $$('input', { type: 'checkbox', checked, onchange }), text);
    inputs = !t ? [] : t.rows.flatMap(([key, name, lo, hi, words]) => key === 'size' && t.two ? t.two.map((name_, i) => { const own = ['wide', 'deep'][i]; return slider(name_, lo(), hi(), v => v.size * (v[own] ?? 1), n => { const v = now(t.id); return together ? { size: scaled(t, v, n / (v[own] ?? 1)) } : { [own]: n / v.size }; }, words); }) : [slider(name, lo(), hi(), v => v[key], n => ({ [key]: n }), words)]);
    const tick = chosen && extra(chosen) ? [ticked('Show in the shed', !gone(chosen), e => { bring(chosen, e.target.checked); box.querySelector('.tick input')?.focus(); })] : [], choose = (label, list, value, onchange) => $$('label', { className: 'choose' }, label, $$('select', { onchange: e => onchange(e.target.value) }, ...list.map(([value_, textContent]) => $$('option', { value: value_, textContent, selected: value_ === value })))), more_ = [], tile = t ? tileOf(t.id) : null;
    if (t?.id === 'tree') more_.push(choose('See it as', [['plant', 'Plant'], ['christmas', 'Christmas tree'], ['halloween', 'Pumpkin']], ['christmas', 'halloween'].includes(Shed.standing) ? Shed.standing : 'plant', v => { Shed.dress(v); show(); again(); box.querySelector('.choose select')?.focus(); }), $$('p', { textContent: 'That’s only while you’re customising. They take turns through the year, all in the same place.' }));
    if (tile !== null && tile < 12) more_.push(choose(tile < 6 ? 'Which poster' : 'Which note', Pinups.NAMES.map((name, i) => [String(i), name]).filter(([i]) => i < 6 === tile < 6), String(tile), v => hangUp(t.id, +v)), ticked('Always hang this one here', !!layout[t.id]?.keep, e => { if (e.target.checked) hangUp(t.id, tile); else { const { keep, instead, visit, ...rest } = layout[t.id]; layout = { ...layout, [t.id]: rest }; show(); again(); done(); } }));
    box.replaceChildren(...tick, ...more_, ...inputs.map(i => i.label), ...(t?.two ? [ticked('Keep its shape', together, e => { together = e.target.checked; })] : [])); rows(); if (panel.style.top) panel.style.top = Math.max(0, Math.min(parseFloat(panel.style.top), innerHeight - panel.offsetHeight - 8)) + 'px'; // it's not the same height for everything, and Done has to stay in reach
  }
  function hangUp(id, tile) { // puts that poster or note where this one is, for good
    const to = 'paper' + tile, { [id]: _, gone: had, ...rest } = layout, { keep, instead, visit, ...at } = within(find(id), now(id)), { [to]: __, ...others } = had || {}; layout = { ...rest, ...(Object.keys(others).length ? { gone: others } : {}), [to]: { ...at, keep: 1, ...(to === id ? instead === undefined ? {} : { instead, visit } : { instead: tileOf(id), visit: Pinups.visit }) } };
    delete shifted[id]; delete shifted[to]; blocked = blocked.filter(b => b !== to); chosen = to; show(); again(); done(); box.querySelector('.choose select')?.focus();
  }
  function rows() { if (!chosen || !find(chosen)) return; const v = now(chosen); for (const { input, out, read, words } of inputs) { const n = read(v); if (document.activeElement !== input || drag || Math.abs(input.value - n) > 3 * input.step) input.value = n; out.textContent = words(n); } }
  function buttons() { undo_.disabled = !undo.length; redo_.disabled = !redo.length; one.disabled = !chosen || !layout[chosen] && !gone(chosen); every.disabled = !Object.keys(layout).length; }
  function draw() {
    if (!open) return; const [l, t, k] = scale(); [over !== chosen && over, chosen].forEach((id, i) => { const it = id && find(id); marks[i].setAttribute('points', it && shows(it) ? outline(it).map(p => `${(l + p[0] * k).toFixed(1)},${(t + p[1] * k).toFixed(1)}`).join(' ') : ''); });
  }

  layer.addEventListener('pointerdown', e => {
    if (e.button || panel.contains(e.target)) return; e.preventDefault(); if (Shed.near) return peep(false); document.activeElement?.blur(); home.focus({ preventScroll: true }); const t = under(e); if (!t) return; if (chosen !== t.id) pick(t.id);
    if (!t.on) return; layer.setPointerCapture(e.pointerId); layer.classList.add('moving'); tip.hidden = true; drag = { t, foot: foot(t, now(t.id)), from: place(e), v: now(t.id), x: e.clientX, y: e.clientY, going: false };
  });
  layer.addEventListener('pointermove', e => {
    if (drag) {
      if (!drag.going && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return; drag.going = true;
      const { t, foot: [X, Y], from } = drag, [x, y] = place(e), low = ['floor', 'stool', 'table', 'top'].includes(t.on), to_ = [X + x - from[0], low ? Math.max(look.m[1] + 0.5, Y + y - from[1]) : Y + y - from[1]], p = ONE_WAY.has(t.id) ? nearest(t, ...to_) : PLANES[t.on](...to_), to = {}; for (const [key] of t.rows) if (key in p && Number.isFinite(p[key])) to[key] = p[key]; set(t.id, to); return; // the floor's never above the horizon
    }
    if (panel.contains(e.target)) { over = null; tip.hidden = true; layer.classList.remove('can'); return draw(); }
    const t = Shed.near ? null : under(e); layer.classList.toggle('can', !!t?.on); tip.hidden = !t; if (t) { tip.textContent = named(t); tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.min(e.clientY + 18, innerHeight - 34) + 'px'; } if (over !== (t?.id || null)) { over = t?.id || null; draw(); }
  });
  const drop = () => { if (!drag) return; const { going } = drag; drag = null; layer.classList.remove('moving'); if (going) { if (due) show(); done(); } }; layer.addEventListener('pointerup', drop); layer.addEventListener('pointercancel', drop); layer.addEventListener('lostpointercapture', drop);
  layer.addEventListener('wheel', e => { if (panel.contains(e.target)) return; e.preventDefault(); if (drag) return; if (Shed.near) { set(chosen, { near: now(chosen).near * Math.exp(-Math.sign(e.deltaY) * 0.03) }); clearTimeout(wheel); wheel = setTimeout(() => { wheel = 0; done(); }, 450); return; } const t = under(e); if (t && chosen !== t.id && !wheel) pick(t.id); const it = chosen && find(chosen); if (!it?.rows.some(r => r[0] === 'size')) return; set(chosen, { size: scaled(it, now(chosen), now(chosen).size * Math.exp(-Math.sign(e.deltaY) * 0.03)) }); clearTimeout(wheel); wheel = setTimeout(() => { wheel = 0; done(); }, 450); }, { passive: false });
  { let from = null; head.addEventListener('pointerdown', e => { const r = panel.getBoundingClientRect(); from = [e.clientX - r.left, e.clientY - r.top]; head.setPointerCapture(e.pointerId); }); head.addEventListener('pointermove', e => { if (!from) return; Object.assign(panel.style, { left: Math.max(0, Math.min(innerWidth - panel.offsetWidth, e.clientX - from[0])) + 'px', top: Math.max(0, Math.min(innerHeight - 60, e.clientY - from[1])) + 'px' }); }); head.addEventListener('lostpointercapture', () => { from = null; }); }
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  addEventListener('keydown', e => {
    if (!open || document.querySelector('dialog[open]:not(#homeDialog)')) return; const k = e.key.toLowerCase(); if (e.ctrlKey && (k === 'z' || k === 'y')) { e.preventDefault(); e.stopPropagation(); return k === 'y' || e.shiftKey ? step(redo, undo) : step(undo, redo); }
    if (k === 'escape') { e.preventDefault(); e.stopPropagation(); return pick(null); } const way = ARROWS[e.key], t = chosen && find(chosen); if (!way || !t?.on || e.target.matches?.('input, select')) return; e.preventDefault(); e.stopPropagation();
    const v = now(chosen), step_ = (e.shiftKey ? 0.10 : 0.01) * metre() / ({ table: spot.s, stool: spot.s, sill: spot.size }[t.on] || 1), has = key => t.rows.some(r => r[0] === key), key = way[0] ? t.h : has('up') ? 'up' : t.h === 'z' ? null : 'z'; if (!key || !has(key)) return; set(chosen, { [key]: v[key] + step_ * (way[0] || (key === 'up' ? -way[1] : way[1])) });
  }, true);
  addEventListener('keyup', e => { if (open && ARROWS[e.key]) done(); }, true); addEventListener('resize', () => { if (open) requestAnimationFrame(draw); });

  function start() {
    Spider.recall();
    if (open || Shed.near || Shed.moving || !home.open) return; Shed.sight(); open = true; Weather.hold(true); Shed.still(); /* the weather waits until you've finished */ chosen = over = null; was = last = copy(); undo = []; redo = []; home.append(layer); options(); pick(null); layer.classList.remove('can', 'moving'); tip.hidden = true;
  }
  function close(keep) {
    if (!open) return; peep(false); if (due) show(); if (wheel) { clearTimeout(wheel); wheel = 0; }
    if (keep) { for (const t of all()) if (!shows(t)) { delete shifted[t.id]; settle(t.id); } // it's not here just now, but there has to be room for it when it is
      try { if (Object.keys(layout).length) localStorage.setItem(KEY, JSON.stringify({ v: 1, things: layout })); else localStorage.removeItem(KEY); } catch (e) { console.warn('Could not save the layout', e); } }
    else back(was); Shed.dress(''); open = false; layer.remove(); show(); Weather.hold(false); home.focus({ preventScroll: true });
  }

  { const dialog = document.getElementById('settingsDialog'), row = $$('div', { className: 'setting choice' }), about = $$('span'); about.append($$('b', { textContent: 'Customise your shed' }), 'Moves, resizes, stretches and turns the things in the shed, and puts away any you’d rather do without. What you change is kept, and you can put it all back at any time.'); row.append(about, button('Customise', () => { dialog.querySelector('footer [data-keep]').click(); setTimeout(start, 60); })); document.getElementById('setArachnophobia').closest('.setting').before(row); }
  Shed.rearrange(change);
  const eightOf = s => s.poly ? s.poly.flatMap(([a, b]) => [s.lo[s.axis], s.hi[s.axis]].map(v => { const p = [a, b]; p.splice(s.axis, 0, v); return p; })) : corners([s.lo[0], s.hi[0]], [s.lo[1], s.hi[1]], [s.lo[2], s.hi[2]]), solid = ids => ids.flatMap(id => { const t = find(id); return t && shows(t) ? solids(t).filter(s => !s.only).map(eightOf) : []; }); // the corners of whatever blocks those take up
  // The same as Reset to defaults, but from Settings, so it's kept straight away.
  function reset() { layout = {}; shifted = {}; blocked = []; Shed.again(); Shed.sight(); try { localStorage.removeItem(KEY); } catch (e) { console.warn('Could not reset the layout', e); } }
  return { solid, start, close, reset, get changed() { return Object.keys(layout).length > 0; }, get ready() { return !!spot; }, get layout() { return layout; }, get open() { return open; } };
})();
