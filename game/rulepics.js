// The pictures in the Rules windows. Each one is a <figure data-pic="..."> in index.html that says what's in it, and is drawn the
// first time its window opens. They're plain and flat on purpose, in the same
// colours whatever the table looks like, so they're easy to read.
//
// Boards are written a row at a time from the top, with / between rows and . for an empty square. Squares are named like the ones in chess:
// a letter for the column and a number for the row, from the bottom left of the picture. data-marks can have
//   *c3 somewhere it can go    xc3 something it can take    !c3 a square to notice    c1-c3 an arrow (or c1-c3-e5, with a bend)
//   hc3 a hit and wc3 a miss, on the sea
const RulePics = (() => {
  const S = 20, WOOD = '#74381f', PALE = '#e6cf9f', DEEP = '#8a5a35', CLOTH = '#1c6b4c', GOLD = '#ffd257', LIGHT = '#f4e8cc', DARK = '#29272b';
  const svg = (w, h, inside, wide) => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 ${+w.toFixed(1)} ${+h.toFixed(1)}" style="width: ${Math.round(wide)}px" aria-hidden="true">${inside}</svg>`; return t.content.firstChild; };
  const words = s => (s || '').split(/\s+/).filter(Boolean);

  // ---- boards with squares ----
  const MEN = { // chess pieces, in a space 40 by 40
    p: '<circle cx="20" cy="13" r="5.200"/><path d="M14.500 18.500h11l-2 2.500q.5 6 4.500 9H12q4-3 4.500-9z"/>',
    r: '<path d="M11 8h4.500v3h2.500V8h4v3h2.500V8H29v7l-3 2.500 1.500 12.500h-15L14 17.500 11 15z"/>',
    n: '<path d="M12 30q0-6.500 6-10.500-3 .3-5.500 3.500L8.500 20.500Q9.500 13 16 9.500L16.500 5l4 3.500Q30 10 30 22q0 4.500-1 8z"/><circle cx="16.500" cy="13.700" r="1.100" class="cut"/>',
    b: '<circle cx="20" cy="6" r="2.300"/><path d="M20 8.500q7.500 5.500 6.500 11-.6 3-3.500 4.500l2.500 6h-11l2.500-6q-2.900-1.500-3.500-4.500-1-5.500 6.500-11z"/><path d="M20.500 12.500l3 4.500" class="line"/>',
    q: '<path d="M12 25L8 11.500l6 5.500 1.500-9.500L20 16l4.500-8.500L26 17l6-5.500L28 25l1 5H11z"/><circle cx="8" cy="10.500" r="1.800"/><circle cx="15.300" cy="6.500" r="1.800"/><circle cx="24.700" cy="6.500" r="1.800"/><circle cx="32" cy="10.500" r="1.800"/>',
    k: '<path d="M18.600 2.500h2.800v3h3v2.800h-3v4h-2.800v-4h-3V5.500h3z"/><path d="M20 14q2-3.500 6.500-3 5.500 1 5 6.500-.7 4-4 6.500l1 6h-17l1-6q-3.300-2.500-4-6.500-.5-5.500 5-6.500 4.500-.5 6.500 3z"/>',
  };
  const man = c => { const own = c !== c.toLowerCase(), fill = own ? LIGHT : DARK, line = own ? '#3a2a1c' : '#e8dcc0'; return `<g transform="scale(${S / 40})" fill="${fill}" stroke="${own ? '#3a2a1c' : '#0a0a0b'}" stroke-width="1.300" stroke-linejoin="round" class="man" style="--cut: ${line}">${MEN[c.toLowerCase()]}<path d="M9.500 36v-2.500q0-3 3-3h15q3 0 3 3V36z"/></g>`; };
  const disc = (fill, line, king) => `<circle cx="10" cy="10.700" r="7.600" fill="#0005"/><circle cx="10" cy="10" r="7.600" fill="${fill}" stroke="${line}" stroke-width=".8"/>${king ? `<path d="M5.600 13.500L4.600 7l3 2.400L10 5.600l2.400 3.800 3-2.400-1 6.500z" fill="${GOLD}" stroke="#3a2205" stroke-width=".6" stroke-linejoin="round"/>` : `<circle cx="10" cy="10" r="4.800" fill="none" stroke="${line}" stroke-width=".7" opacity=".6"/>`}`;
  const hull = c => { const turn = { '^': 90, '|': 90, v: 90 }[c] || 0, d = { '<': 'M20 4.500h-9q-6 .5-9 5.500 3 5 9 5.500h9', '^': 'M20 4.500h-9q-6 .5-9 5.500 3 5 9 5.500h9', '>': 'M0 4.500h15q3 0 3 5.500t-3 5.500H0', v: 'M0 4.500h15q3 0 3 5.500t-3 5.500H0' }[c] || 'M0 4.500h20M20 15.500H0'; return `<g transform="rotate(${turn} 10 10)">${d.includes('M20 15') ? '<rect y="4.500" width="20" height="11" fill="#9aa3ab"/>' : ''}<path d="${d}" fill="#9aa3ab" stroke="#3c444b" stroke-width="1"/><circle cx="10" cy="10" r="1.700" fill="#3c444b"/></g>`; };
  const peg = (fill, line) => `<circle cx="10" cy="10" r="4.200" fill="${fill}" stroke="${line}" stroke-width="1"/>`;
  const HOLE = '<circle cx="10" cy="10" r="4" fill="#3b2413"/>', RING = '<circle cx="10" cy="10" r="7.600" fill="none" stroke="#1d1a18" stroke-width="1.300"/>', PEG = '<circle cx="10" cy="11" r="6" fill="#0004"/><circle cx="10" cy="10" r="6" fill="#bc151e" stroke="#5d070c" stroke-width=".8"/><circle cx="8.200" cy="8" r="1.700" fill="#fff8"/>';
  const PAINT = {
    chess: man, draughts: c => disc(...(c.toLowerCase() === 'd' ? [DARK, '#8f8a86'] : [LIGHT, '#6d5335']), c !== c.toLowerCase()), reversi: c => disc(...(c === 'd' ? [DARK, '#0b0b0c'] : [LIGHT, '#8b7a58'])).replace(/<circle[^>]*opacity[^>]*>/, ''),
    four: c => `<circle cx="10" cy="10" r="7.600" fill="${c === 'r' ? '#c8202a' : '#f0b92b'}" stroke="#0b2a68" stroke-width=".8"/><circle cx="10" cy="10" r="5" fill="none" stroke="#0004" stroke-width=".9"/>`,
    peg: c => c === 'o' ? HOLE + PEG : c === 'C' ? HOLE + RING + PEG : HOLE + RING, sea: hull,
  };
  const FLAT = { reversi: CLOTH, four: '#1d4fae', peg: '#dcc293', sea: '#2d6fa8' }; // the ones that are all one colour
  function board(kind, at, marks, slant) { // `slant` has each row half a hole along from the next, for Peg Solitaire
    const rows = at.split('/'), R = rows.length, C = Math.max(...rows.map(r => r.length)), B = 5, step = slant ? S * 0.866 : S, X = (c, r) => B + (c + (slant ? (C - rows[r].length) / 2 : 0)) * S, Y = r => B + r * step, spot = n => { const c = n.charCodeAt(0) - 97, r = R - +n.slice(1); return [X(c, r) + S / 2, Y(r) + S / 2]; }; let out = '', over = '';
    const w = C * S + 2 * B, h = (R - 1) * step + S + 2 * B, flat = FLAT[kind]; if (flat) out += `<rect x="${B - 1}" y="${B - 1}" width="${w - 2 * B + 2}" height="${h - 2 * B + 2}" fill="${flat}"/>`;
    for (let r = 0; r < R; r++) for (let c = 0; c < rows[r].length; c++) { const x = X(c, r), y = Y(r);
      if (!flat) out += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${(c + R - r) % 2 ? DEEP : PALE}"/>`; else if (kind === 'reversi' || kind === 'sea') out += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="none" stroke="${kind === 'sea' ? '#0d3a63' : '#06281a'}" stroke-width=".7"/>`; else if (kind === 'four') out += `<circle cx="${x + 10}" cy="${y + 10}" r="7.600" fill="#e9dfc6" stroke="#0b2a68" stroke-width=".8"/>`; else if (rows[r][c] === '.') out += `<g transform="translate(${x} ${y})">${HOLE}</g>`;
      if (kind === 'sea' && rows[r][c] === '.') out += `<circle cx="${x + 10}" cy="${y + 10}" r="1.500" fill="#0d3a63"/>`;
    }
    for (const m of words(marks)) {
      if (m.includes('-')) { over += arrow(m.split('-').map(spot)); continue; } const [x, y] = spot(m.slice(1)), k = m[0];
      if (k === '*') over += `<circle cx="${x}" cy="${y}" r="3.600" fill="${GOLD}" stroke="#3a2205" stroke-width=".8"/>`;
      else if (k === 'x') over += `<rect x="${x - S / 2 + 1}" y="${y - S / 2 + 1}" width="${S - 2}" height="${S - 2}" fill="none" stroke="#d3281e" stroke-width="2"/>`;
      else if (k === '!') out += `<rect x="${x - S / 2}" y="${y - S / 2}" width="${S}" height="${S}" fill="#d3281e" opacity=".75"/>`;
      else over += `<g transform="translate(${x - 10} ${y - 10})">${k === 'h' ? peg('#d3281e', '#5d070c') : peg('#f7f4ea', '#53606b')}</g>`;
    }
    rows.forEach((row, r) => [...row].forEach((c, i) => { if (c !== '.' && c !== '_') out += `<g transform="translate(${X(i, r).toFixed(1)} ${Y(r).toFixed(1)})">${PAINT[kind](c)}</g>`; }));
    return svg(w, h, `<rect width="${w}" height="${h.toFixed(1)}" rx="3" fill="${kind === 'four' ? '#153f8f' : kind === 'peg' ? '#c9ab78' : WOOD}"/>${out}${over}`, w * (C > 7 ? 1.35 : 1.25));
  }
  function arrow(pts, big = 1) { // from beside what's moving to the middle of the last square
    const [a, b] = pts.slice(-2), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], end = [b[0] - u[0] * 5 * big, b[1] - u[1] * 5 * big], [p, q] = pts, k = Math.hypot(q[0] - p[0], q[1] - p[1]), from = [p[0] + (q[0] - p[0]) / k * 8 * big, p[1] + (q[1] - p[1]) / k * 8 * big], line = [from, ...pts.slice(1, -1), end].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
    const tip = [[b[0] + u[0] * 2 * big, b[1] + u[1] * 2 * big], [end[0] - u[1] * 4.5 * big, end[1] + u[0] * 4.5 * big], [end[0] + u[1] * 4.5 * big, end[1] - u[0] * 4.5 * big]].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
    return `<path d="M${line}" fill="none" stroke="#3a2205" stroke-width="${4.2 * big}" stroke-linejoin="round"/><path d="M${tip}z" fill="${GOLD}" stroke="#3a2205" stroke-width="1.600" stroke-linejoin="round"/><path d="M${line}" fill="none" stroke="${GOLD}" stroke-width="${2.6 * big}" stroke-linejoin="round"/>`;
  }

  // ---- dominoes ----
  // data-line is the line in the order it was played: 66 to start with, and then r62 for one on the right, with its six touching. l is the left, u the
  // far side and d the near one, and ? at the end is somewhere one could go. data-hand is a row of loose ones under it. The game's own code sets them out.
  const pips = (y, n) => [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 1, 2, 6, 7, 8]][n].map(i => `<circle cx="${((Math.floor(i / 3) - 1) * 0.27).toFixed(2)}" cy="${(y + (i % 3 - 1) * 0.27).toFixed(2)}" r=".105"/>`).join('');
  const bone = ([x, z, turn, a, b, ghost]) => `<g transform="translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${turn.toFixed(0)})">${ghost ? '<rect x="-.44" y="-.94" width=".88" height="1.880" rx=".14" fill="none" stroke="#ffd257" stroke-width=".09" stroke-dasharray=".2 .14"/>' : ''}<g${ghost ? ' opacity=".62"' : ''}><rect x="-.47" y="-.97" width=".94" height="1.940" rx=".15" fill="#f3ead2" stroke="#0007" stroke-width=".04"/><path d="M-.34 0h.68" stroke="#1d1a18" stroke-width=".05"/><g fill="#1d1a18">${pips(-0.5, a)}${pips(0.5, b)}</g></g></g>`;
  function dominoes(d) {
    const G = DominoRules.GAMES[d.game || 'draw'], played = words(d.line).map((w, i) => { const [x, y] = w.replace(/\D/g, ''), t = DominoRules.TILES.findIndex(([a, b]) => a === Math.min(x, y) && b === Math.max(x, y)); return { t, arm: i ? 'rldu'.indexOf(w[0]) : -1, f: !!i && +x > +y, ghost: w.endsWith('?') }; });
    const out = played.length ? Bones.line(played, G.spin ? played.findIndex(m => DominoRules.DOUBLE[m.t]) : -1, G.sevens).map((b, i) => [b.x, b.z, Math.atan2(b.dz, b.dx) * 180 / Math.PI - 90, ...DominoRules.TILES[played[i].t], played[i].ghost]) : [];
    const reach = () => out.reduce((r, [x, z, turn]) => { const flat = Math.round(turn / 90) % 2, hx = flat ? 1 : 0.5, hz = flat ? 0.5 : 1; return [Math.min(r[0], x - hx), Math.min(r[1], z - hz), Math.max(r[2], x + hx), Math.max(r[3], z + hz)]; }, [1e9, 1e9, -1e9, -1e9]);
    const hand = words(d.hand); if (hand.length) { const r = out.length ? reach() : [0, 0, 0, -1.75], mid = (r[0] + r[2]) / 2; hand.forEach((h, i) => out.push([mid + (i - (hand.length - 1) / 2) * 1.35, r[3] + 1.75, 0, +h[0], +h[1]])); }
    const [l, t, r, b] = reach(), M = 0.55, w = r - l + 2 * M, h = b - t + 2 * M;
    return svg(w * 10, h * 10, `<rect width="${w * 10}" height="${h * 10}" rx="5" fill="${CLOTH}"/><g transform="scale(10) translate(${(M - l).toFixed(2)} ${(M - t).toFixed(2)})">${out.map(bone).join('')}</g>`, w * 27.5);
  }

  // ---- dice ---- A row for each roll, and * after one that's kept.
  const DOTS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
  const die = (x, y, n, kept, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${kept ? `<rect x="-11.500" y="-11.500" width="23" height="23" rx="5" fill="none" stroke="${GOLD}" stroke-width="2.200"/>` : ''}<rect x="-9" y="-9" width="18" height="18" rx="3.500" fill="#fffdf6" stroke="#0007" stroke-width=".8"/>${DOTS[n].map(([a, b]) => `<circle cx="${a * 4.6}" cy="${b * 4.6}" r="1.800" fill="#1c2750"/>`).join('')}</g>`;
  function dice(at) { const list = [...at.matchAll(/(\d)(\*?)/g)], w = list.length * 26 + 10; return svg(w, 36, `<rect width="${w}" height="36" rx="5" fill="${CLOTH}"/>${list.map((m, i) => die(18 + i * 26, 18, +m[1], m[2])).join('')}`, w * 1.35); }

  // ---- Backgammon ---- data-dark and data-light say how many checkers are on each point, counted from their own side, as in 13:5, with bar and off for the
  // other places. Marks are in dark's numbers: 13-7 for an arrow, *5 for a point that's all right to land on and x4 for one that isn't. data-roll is the dice.
  const pointAt = i => { const k = i > 12 ? i - 13 : 12 - i; return [29 + k * 30 + (k > 5 ? 22 : 0), i > 12]; };
  function gammon(d) {
    let out = '<rect x="4" y="4" width="430" height="270" rx="6" fill="#74381f"/>' + [[14, 14, 180, 250], [216, 14, 180, 250], [402, 142, 22, 122], [402, 14, 22, 122]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${CLOTH}"/>`).join('');
    for (let i = 1; i < 25; i++) { const [x, up] = pointAt(i); out += `<path d="M${x - 13} ${up ? 14 : 264}h26L${x} ${up ? 112 : 166}z" fill="${i % 2 ? '#e6d3a3' : '#6d4427'}"/>`; }
    const one = (x, y, c) => `<circle cx="${x}" cy="${y}" r="11.500" fill="${c}" stroke="${c === DARK ? '#8f8a86' : '#6d5335'}" stroke-width="1.200"/><circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${c === DARK ? '#8f8a86' : '#6d5335'}" stroke-width=".9" opacity=".6"/>`, high = {};
    for (const [side, c] of [['dark', DARK], ['light', LIGHT]]) for (const w of words(d[side])) {
      const [k, n] = w.split(':'), dark = side === 'dark'; if (k === 'bar') { for (let j = 0; j < n; j++) out += one(205, dark ? 118 - j * 24 : 160 + j * 24, c); continue; }
      if (k === 'off') { for (let j = 0; j < n; j++) out += `<rect x="403" y="${dark ? 257 - j * 8 : 15 + j * 8}" width="20" height="6.500" rx="1.500" fill="${c}" stroke="#0007" stroke-width=".7"/>`; continue; }
      const i = dark ? +k : 25 - k, [x, up] = pointAt(i), gap = Math.min(23, 100 / n); for (let j = 0; j < n; j++) out += one(x, up ? 27 + j * gap : 251 - j * gap, c); high[i] = 27 + (n - 1) * gap;
    }
    const place = k => { if (k === 'bar') return [205, 118]; if (k === 'off') return [413, 205]; const [x, up] = pointAt(+k), h = high[k] || 22; return [x, up ? h : 278 - h]; }, clear = k => { const [x, up] = pointAt(+k), h = high[k] ? high[k] + 26 : 40; return [x, up ? h : 278 - h]; };
    for (const m of words(d.marks)) {
      if (m.includes('-')) { const l = m.split('-'); out += arrow(l.map((k, i) => i ? /\D/.test(k) ? place(k) : clear(k) : place(k)), 1.8); } else { const [x, y] = clear(m.slice(1)); out += m[0] === '*' ? `<circle cx="${x}" cy="${y}" r="7" fill="${GOLD}" stroke="#3a2205" stroke-width="1.500"/>` : `<path d="M${x - 7} ${y - 7}l14 14m0-14l-14 14" stroke="#3a0a06" stroke-width="7" stroke-linecap="round"/><path d="M${x - 7} ${y - 7}l14 14m0-14l-14 14" stroke="#ff6a5c" stroke-width="4" stroke-linecap="round"/>`; }
    }
    [...(d.roll || '')].forEach((n, i) => { out += die(290 + i * 34, 139, +n, false, 1.35); }); return svg(438, 278, out, 304);
  }

  // ---- Dots and Boxes ---- data-size is boxes across and down. Lines are h or v and the dot they start from, across and then down, so h10 goes along from
  // the second dot in the top row. ! after one is the line that's just been drawn. Boxes are whose they are and where: W00.
  function dots(d) {
    const [C, R] = d.size.split('x').map(Number), U = 30, M = 14, w = C * U + 2 * M, h = R * U + 2 * M, INKS = { W: '#1f5fc4', H: '#c4262e' }; let out = `<rect width="${w}" height="${h}" rx="3" fill="#fffdf4" stroke="#a9aec6"/>`;
    for (const b of words(d.boxes)) { const x = M + b[1] * U, y = M + b[2] * U; out += `<rect x="${x}" y="${y}" width="${U}" height="${U}" fill="${INKS[b[0]]}" opacity=".16"/><text x="${x + U / 2}" y="${y + U / 2 + 6}" text-anchor="middle" fill="${INKS[b[0]]}" style="font: 600 18px var(--hand)">${b[0]}</text>`; }
    for (const l of words(d.lines)) { const x = M + l[1] * U, y = M + l[2] * U, fresh = l.endsWith('!'); out += `<path d="M${x} ${y}${l[0]}${U}" stroke="${fresh ? '#e07a00' : '#3f4668'}" stroke-width="${fresh ? 4 : 2.4}" stroke-linecap="round"/>`; }
    for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) out += `<circle cx="${M + c * U}" cy="${M + r * U}" r="2.800" fill="#1d1a18"/>`; return svg(w, h, out, w * 1.35);
  }

  // ---- Snakes and Ladders ---- The game's own way of numbering the squares and bending the snakes.
  function snakes(d) {
    const U = 26, at = p => [6 + p[0] * U, 6 + (10 - p[1]) * U], line = l => 'M' + l.map(p => at(p).map(v => v.toFixed(1)).join(' ')).join('L'); let out = `<rect width="272" height="272" rx="4" fill="${WOOD}"/>`;
    for (let n = 1; n <= 100; n++) { const [x, y] = at(SnakesRules.at(n)), c = Math.floor(SnakesRules.at(n)[0]), r = Math.floor(SnakesRules.at(n)[1]); out += `<rect x="${x - U / 2}" y="${y - U / 2}" width="${U}" height="${U}" fill="${(c + r) % 2 ? PALE : '#b98a58'}"/><text x="${x - U / 2 + 2}" y="${y - U / 2 + 8.5}" fill="#2a1a0c" style="font: 600 7.500px var(--print)">${n}</text>`; }
    for (const w of words(d.ladders)) { const [from, to] = w.split('-').map(Number), a = at(SnakesRules.at(from)), b = at(SnakesRules.at(to)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 4.5, (b[0] - a[0]) / l * 4.5]; for (const [c, k] of [['#3a2205', 4], ['#e0b26a', 2.4]]) { for (const s of [-1, 1]) out += `<path d="M${a[0] + n[0] * s} ${a[1] + n[1] * s}L${b[0] + n[0] * s} ${b[1] + n[1] * s}" stroke="${c}" stroke-width="${k}" stroke-linecap="round"/>`; for (let i = 5; i < l - 2; i += 9) { const x = a[0] + (b[0] - a[0]) * i / l, y = a[1] + (b[1] - a[1]) * i / l; out += `<path d="M${x - n[0]} ${y - n[1]}L${x + n[0]} ${y + n[1]}" stroke="${c}" stroke-width="${k - 0.4}"/>`; } } }
    for (const w of words(d.snakes)) { const [from, to] = w.split('-').map(Number), l = SnakesRules.spine({ from, to, bend: 0.3, start: 0.3 }), [x, y] = at(l[0]); out += `<path d="${line(l)}" fill="none" stroke="#0c3a1c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${line(l)}" fill="none" stroke="#2f9a4c" stroke-width="5.600" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="6" fill="#2f9a4c" stroke="#0c3a1c" stroke-width="1.200"/><circle cx="${x - 2.2}" cy="${y - 1}" r="1.300" fill="#fff"/><circle cx="${x + 2.2}" cy="${y - 1}" r="1.300" fill="#fff"/>`; }
    for (const w of words(d.men)) { const [x, y] = at(SnakesRules.at(+w.slice(1))); out += `<circle cx="${x + 3}" cy="${y + 4}" r="6" fill="${w[0] === 'r' ? '#c8202a' : '#1d4cc0'}" stroke="#fff" stroke-width="1.400"/>`; }
    return svg(272, 272, out, 300);
  }

  // ---- Darts ---- data-spots puts letters on the board: A:3x20 is an A on treble 20, and A:2x25 is one on the bull.
  function darts(d) {
    const K = 118, M = 122, on = (r, a) => `${(M + Math.sin(a) * r * K).toFixed(1)} ${(M - Math.cos(a) * r * K).toFixed(1)}`, T = Math.PI / 20; let out = `<circle cx="${M}" cy="${M}" r="${M - 1}" fill="#17171a"/>`;
    const bed = (i, r0, r1, c) => { const a = i * Math.PI / 10; return `<path d="M${on(r0, a - T)}L${on(r1, a - T)}A${r1 * K} ${r1 * K} 0 0 1 ${on(r1, a + T)}L${on(r0, a + T)}A${r0 * K} ${r0 * K} 0 0 0 ${on(r0, a - T)}z" fill="${c}" stroke="#c9c9c9" stroke-width=".5"/>`; };
    DartsRules.ORDER.forEach((n, i) => { const [a, b] = i % 2 ? ['#ecdfc0', '#1c7a45'] : ['#1d1d20', '#c22a2a']; out += bed(i, 0.06, 0.68, a) + bed(i, 0.40, 0.47, b) + bed(i, 0.68, 0.75, b); const [x, y] = on(0.87, i * Math.PI / 10).split(' '); out += `<text x="${x}" y="${+y + 5}" text-anchor="middle" fill="#fff" style="font: 600 14px var(--print)">${n}</text>`; });
    out += `<circle cx="${M}" cy="${M}" r="10" fill="#1c7a45" stroke="#c9c9c9" stroke-width=".5"/><circle cx="${M}" cy="${M}" r="4.800" fill="#c22a2a" stroke="#c9c9c9" stroke-width=".5"/>`;
    for (const w of words(d.spots)) { const [k, s] = w.split(':'), [m, n] = s.split('x').map(Number), p = DartsRules.spot(n, m), out_ = m === 2 ? 0.715 : m === 3 ? 0.435 : 0.57, l = Math.hypot(...p) || 1, [x, y] = n === 25 ? [M + p[0] * K, M - p[1] * K * (m === 1 ? 1.35 : 1)] : [M + p[0] / l * out_ * K, M - p[1] / l * out_ * K], o = n === 25 ? [x + (m === 2 ? 26 : -26), y + (m === 2 ? 20 : -20)] : [x, y]; if (n === 25) out += `<path d="M${x} ${y}L${o}" stroke="#3a2205" stroke-width="3"/><path d="M${x} ${y}L${o}" stroke="${GOLD}" stroke-width="1.600"/>`; out += `<circle cx="${o[0]}" cy="${o[1]}" r="8" fill="${GOLD}" stroke="#3a2205" stroke-width="1.200"/><text x="${o[0]}" y="${o[1] + 4.2}" text-anchor="middle" fill="#2a1a0c" style="font: 700 12px var(--print)">${k}</text>`; }
    return svg(244, 244, out, 268);
  }

  // ---- cards and tiles ---- These use the games' own drawings of them, on a canvas.
  function sheet(w, h, paint, scale = 1) { const c = document.createElement('canvas'), k = 2; c.width = Math.round(w * scale * k); c.height = Math.round(h * scale * k); c.style.width = Math.round(w * scale) + 'px'; c.setAttribute('aria-hidden', 'true'); const x = c.getContext('2d'); x.scale(scale * k, scale * k); x.fillStyle = CLOTH; x.beginPath(); x.roundRect(0, 0, w, h, 7); x.fill(); paint(x); return c; }
  // Columns have spaces between them and the cards in each have commas: #,#,8S is two face down and the eight of spades. ? is an empty place, - is nothing,
  // and / starts a row underneath. data-lit puts a light round some of them. With data-heap, each row lies on the bottom half of the one above it, in the middle, and - is a gap.
  function cards(d) {
    if (d.heap !== undefined) return heap(d);
    const K = 235, W = Cards.W * K, H = Cards.H * K, G = 9, rows = d.at.split('/').map(r => words(r).map(c => c.split(','))), step = l => l.reduce((a, c, i) => a + (i === l.length - 1 ? 0 : c === '#' ? 9 : 17), 0), high = r => H + Math.max(...r.map(step)), w = Math.max(...rows.map(r => r.length)) * (W + G) + G, h = rows.reduce((a, r) => a + high(r) + G + 4, G - 4), lit = words(d.lit);
    return sheet(w, h + 4, x => { let y = G; for (const r of rows) { r.forEach((l, i) => { let top = y; for (const c of l) { if (c !== '-') {
      x.save(); x.translate(G + i * (W + G) + W / 2, top + H / 2); x.scale(K, K); const k = 'SHDC'.indexOf(c[1]) * 13 + 'A23456789TJQK'.indexOf(c[0]);
      if (c === '?') { Cards.outline(x); x.strokeStyle = '#ffffff80'; x.lineWidth = 0.006; x.setLineDash([0.02, 0.014]); x.stroke(); } else { x.shadowColor = '#0008'; x.shadowBlur = 5; c === '#' ? Cards.back(x) : Cards.front(x, k); x.shadowColor = 'transparent'; Cards.outline(x); x.strokeStyle = '#0006'; x.lineWidth = 0.003; x.stroke(); if (lit.includes(c)) { x.strokeStyle = GOLD; x.lineWidth = 0.014; x.stroke(); } }
      x.restore(); } top += c === '#' ? 9 : 17; } }); y += high(r) + G + 4; } });
  }
  function heap(d) {
    const K = 235, W = Cards.W * K, H = Cards.H * K, G = 9, DOWN = H * 0.56, rows = d.at.split('/').map(words), lit = words(d.lit), w = Math.max(...rows.map(r => r.length)) * (W + G) + G, h = H + (rows.length - 1) * DOWN + G * 2;
    return sheet(w, h, x => rows.forEach((r, j) => r.forEach((c, i) => { if (c === '-') return; x.save(); x.translate(w / 2 + (i - (r.length - 1) / 2) * (W + G), G + H / 2 + j * DOWN); x.scale(K, K); x.shadowColor = '#0008'; x.shadowBlur = 5; Cards.front(x, 'SHDC'.indexOf(c[1]) * 13 + 'A23456789TJQK'.indexOf(c[0])); x.shadowColor = 'transparent'; Cards.outline(x); x.strokeStyle = lit.includes(c) ? GOLD : '#0006'; x.lineWidth = lit.includes(c) ? 0.014 : 0.003; x.stroke(); x.restore(); })));
  }
  let faces = null; // all of the mahjong tiles' pictures
  // A row of tiles by number, as in mahjong-rules.js, or [across, down, layer, number] with : between them for a heap, in half tiles. + after one lights it up.
  function tiles(d) {
    if (!faces) { faces = document.createElement('canvas'); faces.width = 228 * 7; faces.height = 300 * 6; MahjongSet.sheet(true)(faces.getContext('2d')); }
    const W = 36, H = 47, UP = 7, heap = d.at.includes(':'), list = words(d.at).map((t, i) => { const lit = t.endsWith('+'), n = t.replace('+', '').split(':').map(Number); return heap ? { x: n[0] * W / 2, y: n[1] * H / 2, z: n[2], k: n[3], lit } : { x: i * (W + 6), y: 0, z: 0, k: n[0], lit }; }), most = Math.max(...list.map(t => t.z)), w = Math.max(...list.map(t => t.x)) + W + 24, h = Math.max(...list.map(t => t.y)) + H + 26 + most * UP;
    return sheet(w, h, x => { for (const t of list.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)) { const X = 12 + t.x - t.z * 3, Y = 11 + most * UP + t.y - t.z * UP;
      x.fillStyle = '#0005'; x.beginPath(); x.roundRect(X + 2, Y + 3, W, H + 5, 5); x.fill(); x.fillStyle = '#a8713f'; x.beginPath(); x.roundRect(X, Y + 3, W - 0.6, H + 3, 5); x.fill(); x.fillStyle = '#d9c89d'; x.beginPath(); x.roundRect(X, Y + 1, W - 0.6, H + 1, 5); x.fill(); x.fillStyle = '#f6eed8'; x.strokeStyle = '#0005'; x.lineWidth = 0.7; x.beginPath(); x.roundRect(X, Y, W - 0.6, H - 1, 5); x.fill(); x.stroke();
      x.drawImage(faces, t.k % 7 * 228, Math.floor(t.k / 7) * 300, 228, 300, X + 1, Y + 1, W - 2.6, H - 3); if (t.lit) { x.strokeStyle = '#e07a00'; x.lineWidth = 2.6; x.beginPath(); x.roundRect(X + 0.5, Y + 0.5, W - 1.6, H - 2, 5); x.stroke(); } } }, 1.1);
  }

  // ---- the letter tile game ---- Rows with / between them, and a word for each square: 3w, 2w, 3l and 2l for the ones with a bonus, * for the star, . for a plain one, a letter for a tile, with + after it if it's
  // just been put down and ? if it's a blank, _ for a blank tile and - for nothing at all. The scores come from the game's own rules, so these can't be wrong.
  const L = LettersRules, FACE_ = 'font-family="Gill Sans MT, Segoe UI, Trebuchet MS, sans-serif" font-weight="600" text-anchor="middle"', KIND = { '3w': 'T', '2w': 'D', '3l': 't', '2l': 'd' };
  function letterTile(x, y, w) { const c = w[0], blank = w.includes('?') || c === '_', lit = w.includes('+'); return `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="20" height="20" rx="2.400" fill="#e6cf9e" stroke="${lit ? '#e07a00' : '#0007'}" stroke-width="${lit ? 1.8 : 0.7}"/>${c === '_' ? '' : `<text x="${blank ? 11 : 10}" y="16.200" font-size="15" fill="${blank ? '#a3322b' : '#1d1713'}" ${FACE_}>${c.toUpperCase()}</text>`}${blank ? '' : `<text x="18.200" y="19" font-size="5" fill="#1d1713" ${FACE_}>${L.WORTH[L.code(c.toLowerCase())]}</text>`}</g>`; }
  function letters(d) {
    const rows = d.at.split('/').map(words), w = Math.max(...rows.map(r => r.length)) * 22 + 8, h = rows.length * 22 + 8, INK = { T: '#fbf6ea', t: '#fbf6ea', D: '#2b2320', d: '#2b2320' }, SAY = { T: ['TRIPLE', 'WORD'], D: ['DOUBLE', 'WORD'], t: ['TRIPLE', 'LETTER'], d: ['DOUBLE', 'LETTER'] };
    const square = (c, x, y) => { if (c === '-') return ''; const k = c === '*' ? 'D' : KIND[c]; if (k || c === '.') return `<rect x="${x}" y="${y}" width="22" height="22" fill="${k ? L.SET.colours[k] : '#e9ddc0'}" stroke="#fffdf6" stroke-width="1"/>${c === '*' ? `<text x="${x + 11}" y="${y + 16}" font-size="14" fill="${INK.D}" text-anchor="middle">★</text>` : k ? SAY[k].map((s, i) => `<text x="${x + 11}" y="${y + 10 + i * 6}" font-size="4.800" fill="${INK[k]}" ${FACE_}>${s}</text>`).join('') : ''}`; return `<rect x="${x}" y="${y}" width="22" height="22" fill="#e9ddc0"/>${letterTile(x, y, c)}`; };
    return svg(w, h, `<rect width="${w}" height="${h}" rx="5" fill="${CLOTH}"/>${rows.map((r, j) => r.map((c, i) => square(c, 4 + i * 22, 4 + j * 22)).join('')).join('')}`, w * 1.5);
  }
  // Fills in the numbers: data-sum is the letters of a word, with *2 or *3 after one on a bonus square and x2 or x3 after the word, and a comma between words. ? is a blank.
  function sums(dialog) {
    const add = w => { const n = [], t = w.filter(c => /^x\d/.test(c)).map(c => +c.slice(1)); for (const c of w) if (!/^x\d/.test(c)) n.push((c.includes('?') ? 0 : L.WORTH[L.code(c[0])]) * (+c.split('*')[1] || 1)); const sum = n.reduce((a, b) => a + b, 0), k = t.reduce((a, b) => a * b, 1); return { n, sum, k, all: sum * k }; };
    for (const n of dialog.querySelectorAll('[data-sum]')) { const l = n.dataset.sum.split(',').map(words).map(add); n.textContent = l.length > 1 ? `${l.map(x => x.all).join(' + ')} = ${l.reduce((a, x) => a + x.all, 0)}` : `${l[0].n.join(' + ')} = ${l[0].sum}${l[0].k > 1 ? `, ${l[0].k === 2 ? 'doubled' : 'tripled'} to ${l[0].all}` : ''}`; }
    for (const n of dialog.querySelectorAll('[data-tint]')) n.textContent = L.SET.names[n.dataset.tint];
    for (const n of dialog.querySelectorAll('.worths')) n.innerHTML = [...L.ABC, '_'].map(c => `<span><svg viewBox="0 0 22 22" aria-hidden="true">${letterTile(0, 0, c)}</svg>× ${c === '_' ? 2 : L.COUNTS[c]}</span>`).join('');
  }

  const KINDS = { letters, bones: dominoes, dice: d => dice(d.at), gammon, dots, snakes, darts, cards, tiles, ...Object.assign({}, ...Games.all.map(g => g.pics)) };
  function draw(n) { const d = n.dataset; n.prepend(KINDS[d.pic] ? KINDS[d.pic](d) : board(d.pic, d.at, d.marks, d.slant)); }
  // Draws whatever's in this window, and puts links to its headings at the top, so it's quick to find things in.
  function open(dialog) {
    if (dialog.querySelector('.jump')) return; dialog.querySelectorAll('figure[data-pic]').forEach(draw); sums(dialog);
    const nav = document.createElement('nav'); nav.className = 'jump'; nav.setAttribute('aria-label', 'Jump to');
    nav.append(...[...dialog.querySelectorAll('h3')].map(h => { const b = document.createElement('button'); b.type = 'button'; b.textContent = h.textContent; b.onclick = () => { h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }; return b; }));
    dialog.querySelector('h2').after(nav);
    const bits = document.createElement('div'); bits.className = 'bits'; nav.after(bits); // each heading and what's under it goes in a part of its own, so that main.js can set them out in columns
    let part = null; while (bits.nextElementSibling && !bits.nextElementSibling.matches('footer')) { const e = bits.nextElementSibling; if (!part || e.matches('h3')) bits.append(part = document.createElement('section')); part.append(e); }
  }
  return { open };
})();
