// What comes down when somebody wins: a shower of tiny pieces from the game that's being played, which tumble, land on the
// bottom of the window and bounce. Each game says what it's made of, in its bits(), from the shapes below. A piece is a list
// of parts, and sizes are in the piece's own units, where 1 is about the height of a line of writing on the screen.
// How finely the shed and the games are drawn, from Settings: 1 is with every dot the screen has, and slower computers can have fewer.
const Quality = { LEVELS: { high: 1, medium: 0.75, low: 0.55 }, k: 1, full: false, /* the same while the view's moving */ set(name) { this.k = this.LEVELS[name] || 1; } };
const Bits = (() => {
  const between = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); // a smooth curve through points: this far on from b to c, with the ones either side of them
  const TAU = Math.PI * 2, rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), shade = (hex, k) => { const c = rgb(hex); return `rgb(${c.map(v => Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)).join()})`; };
  const LIGHT = [-0.42, -0.72, 0.55], lit = n => 0.50 + 0.62 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]), dim = hex => rgb(hex).reduce((a, v, i) => a + v * [0.3, 0.59, 0.11][i], 0) < 130; // y goes down the screen, and z comes out of it

  // ---- the shapes ----
  // A block, w across, h down and d thick. `front` and `back` are a colour or something that draws on a w by h canvas, and `sides` is a colour, or two if it's in two layers.
  const picture = (w, h, colour, draw) => { const k = 64, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(w * k); c.height = Math.round(h * k); x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height); x.scale(c.width / w, c.height / h); draw?.(x, w, h); return c; };
  function block({ w, h, d, colour, front, back = front, side, sides, at = [0, 0, 0] }) { // sides: one for each of the other four
    const s = side, o = sides || [s, s, s, s], f = [[[0, 0, 1], [1, 0, 0], [0, 1, 0], w, h, d, picture(w, h, colour, front)], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h, d, typeof back === 'string' ? picture(w, h, back) : picture(w, h, colour, back)], [[1, 0, 0], [0, 0, -1], [0, 1, 0], d, h, w, picture(d, h, colour, o[0])], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h, w, picture(d, h, colour, o[1])], [[0, 1, 0], [1, 0, 0], [0, 0, -1], w, d, h, picture(w, d, colour, o[2])], [[0, -1, 0], [1, 0, 0], [0, 0, 1], w, d, h, picture(w, d, colour, o[3])]];
    return { at, r: Math.hypot(w, h, d) / 2, draw(x, q, k) {
      for (const [n, u, v, a, b, out, c] of f) {
        const m = Q.rot(q, n); if (m[2] <= 0.01) continue; const U = Q.rot(q, u), V = Q.rot(q, v), ox = m[0] * out / 2 - U[0] * a / 2 - V[0] * b / 2, oy = m[1] * out / 2 - U[1] * a / 2 - V[1] * b / 2, l = lit(m);
        x.save(); x.transform(U[0] * a * k, U[1] * a * k, V[0] * b * k, V[1] * b * k, ox * k, oy * k); x.drawImage(c, 0, 0, 1, 1); x.fillStyle = l < 1 ? `rgba(12, 8, 4, ${(1 - l) * 0.95})` : `rgba(255, 255, 255, ${(l - 1) * 0.8})`; x.fillRect(0, 0, 1, 1); x.restore();
      }
    } };
  }
  // Something round, turned about its length. `profile` is [how wide, how far along, colour?], from one end to the other.
  function turned(profile, colour, at = [0, 0, 0]) {
    const mid = (profile[0][1] + profile.at(-1)[1]) / 2, P = profile.map(([r, y, c]) => [r, y - mid, c]), fine = []; let tone = colour;
    P.forEach(([r, y, c], i) => { if (c) tone = c; const n = P[i + 1]; if (!n) return fine.push([r, y, tone, 0]); const steps = Math.max(1, Math.ceil(Math.hypot(n[0] - r, n[1] - y) / 0.10)); for (let j = 0; j < steps; j++) { const t = j / steps; fine.push([r + (n[0] - r) * t, y + (n[1] - y) * t, tone, (n[0] - r) / (Math.hypot(n[0] - r, n[1] - y) || 1)]); } });
    return { at, r: Math.max(...P.map(([r, y]) => Math.hypot(r, y))), draw(x, q, k) {
      const a = Q.rot(q, [0, 1, 0]), flat = Math.abs(a[2]), turn = Math.atan2(a[1], a[0]) + Math.PI / 2, list = a[2] < 0 ? fine : fine.slice().reverse(), side = lit([a[1] * 0.5 - 0.3, -Math.abs(a[0]) * 0.8 - 0.2, 0.5]);
      const e = [Math.cos(turn), Math.sin(turn)]; list.slice().reverse().forEach(([r, y, c, slope], i, all) => { const last = i === all.length - 1, up = slope * (a[2] < 0 ? -1 : 1); x.fillStyle = shade(c, Math.max(0.35, Math.min(1.35, side * (0.80 + 0.30 * up) + (last ? 0.16 : 0)))); const b = all[i + 1]; if (b) { const X = a[0] * k, Y = a[1] * k; x.beginPath(); x.moveTo(X * y + e[0] * r * k, Y * y + e[1] * r * k); x.lineTo(X * b[1] + e[0] * b[0] * k, Y * b[1] + e[1] * b[0] * k); x.lineTo(X * b[1] - e[0] * b[0] * k, Y * b[1] - e[1] * b[0] * k); x.lineTo(X * y - e[0] * r * k, Y * y - e[1] * r * k); x.fill(); } if (r < 0.004) return; x.beginPath(); x.ellipse(a[0] * y * k, a[1] * y * k, r * k, Math.max(0.02 * k, r * flat * k), turn, 0, TAU); x.fill(); });
      const b = fine.reduce((m, f) => f[0] > m[0] ? f : m); x.fillStyle = 'rgba(255, 255, 255, .28)'; x.beginPath(); x.ellipse((a[0] * b[1] - b[0] * 0.34) * k, (a[1] * b[1] - b[0] * 0.40) * k, b[0] * 0.17 * k, b[0] * 0.10 * k, -0.7, 0, TAU); x.fill();
    } };
  }
  // A flat, round piece. `rings` are how far out the lines cut into it are, and `dish` is how wide a hollow in the middle is.
  function disc({ r = 0.5, d = 0.18, front, back = front, rings = [], dish = 0 }) {
    return { at: [0, 0, 0], r, draw(x, q, k) {
      let n = Q.rot(q, [0, 0, 1]), face = front, under = back; if (n[2] < 0) { n = n.map(v => -v); [face, under] = [back, front]; } const turn = Math.atan2(n[1], n[0]) + Math.PI / 2, flat = Math.max(0.02, n[2]), px = n[0] * d / 2 * k, py = n[1] * d / 2 * k, c = Math.cos(turn), s = Math.sin(turn), l = lit(n), R = r * k, edge = lit([n[0] * 0.3 - c * 0.2, -0.5, 0.4]);
      const band = (t, tone, u) => { const X = px * t, Y = py * t, x2 = px * u, y2 = py * u; x.fillStyle = shade(tone, edge * 0.62); x.beginPath(); x.ellipse(X, Y, R, R * flat, turn, 0, TAU); x.fill(); x.beginPath(); x.moveTo(X + c * R, Y + s * R); x.lineTo(x2 + c * R, y2 + s * R); x.lineTo(x2 - c * R, y2 - s * R); x.lineTo(X - c * R, Y - s * R); x.closePath(); x.fill(); x.beginPath(); x.ellipse(x2, y2, R, R * flat, turn, 0, TAU); x.fill(); };
      band(-1, under, 0); band(0, face, 1); x.fillStyle = shade(face, l); x.beginPath(); x.ellipse(px, py, R, R * flat, turn, 0, TAU); x.fill();
      if (dish) { x.fillStyle = shade(face, l * 0.80); x.beginPath(); x.ellipse(px, py, R * dish, R * dish * flat, turn, 0, TAU); x.fill(); } x.strokeStyle = dim(face) ? 'rgba(255, 255, 255, .22)' : 'rgba(0, 0, 0, .26)'; x.lineWidth = Math.max(0.6, 0.035 * k); for (const o of rings) { x.beginPath(); x.ellipse(px, py, R * o, R * o * flat, turn, 0, TAU); x.stroke(); }
    } };
  }

  // ---- things that more than one game has ----
  const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];
  const spots = (x, n, cx, cy, step, r, colour) => { x.fillStyle = colour; for (const [a, b] of PIPS[n]) { x.beginPath(); x.arc(cx + a * step, cy + b * step, r, 0, TAU); x.fill(); } };
  const die = (colour, pip, size = 0.86) => { const n = v => (x, w) => spots(x, v, w / 2, w / 2, w * 0.27, w * 0.10, pip); return [block({ w: size, h: size, d: size, colour, front: n(1), back: n(6), sides: [n(2), n(5), n(3), n(4)] })]; };
  const pencil = colour => [turned([[0, 0, '#2b2b2e'], [0.028, 0.05, '#2b2b2e'], [0.030, 0.06, '#d9b27c'], [0.085, 0.24, colour], [0.085, 1.45, colour], [0.088, 1.46, '#b9bcc0'], [0.088, 1.56, '#b9bcc0'], [0.080, 1.57, '#d98a86'], [0.076, 1.68, '#d98a86']], colour)];

  // ---- the shower ----
  let run = 0;
  function shower(canvas, kinds, count) {
    const mine = ++run, x = canvas.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); if (!kinds.length) return;
    const size = Math.max(19, Math.min(34, h * 0.030)), any = (a, b) => a + Math.random() * (b - a), list = Array.from({ length: count }, (_, i) => { const spin = [any(-1, 1), any(-1, 1), any(-0.6, 0.6)], l = Math.hypot(...spin) || 1; return { parts: kinds[Math.floor(Math.random() * kinds.length)], x: any(0, w), y: -30 - Math.random() * h * 0.95, vx: any(-55, 55), vy: any(60, 200), q: Q.norm([any(-1, 1), any(-1, 1), any(-1, 1), any(-1, 1)]), axis: spin.map(v => v / l), turn: any(2, 7.5), k: size * any(0.85, 1.2), hops: 0 }; }).sort((a, b) => a.k - b.k);
    let t0, prev; const step = now => {
      if (mine !== run) return; if (t0 === undefined) { t0 = now; canvas.hidePopover?.(); canvas.showPopover?.(); } // by now the window with the result is open, and this goes in front of it
      const dt = Math.min(0.05, (now - (prev ?? now)) / 1000); prev = now; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); let left = 0;
      for (const b of list) {
        b.vy = Math.min(620, b.vy + 520 * dt); b.x += b.vx * dt; b.y += b.vy * dt; const floor = h - b.k * 0.35; // it lands once or twice, and then drops out of sight
        if (b.y > floor && b.vy > 0 && b.hops < 2 && !b.gone) { b.y = floor; b.hops++; b.vy *= -any(0.26, 0.42); b.vx += any(-60, 60); b.turn *= any(0.5, 1.1); b.axis = b.axis.map(v => v * (Math.random() < 0.3 ? -1 : 1)); if (b.hops === 2) b.gone = true; }
        if (b.y > h + b.k * 2) continue; left++; if (b.y < -b.k * 2) continue; b.q = Q.norm(Q.mul(Q.axis(...b.axis, b.turn * dt), b.q));
        x.save(); x.translate(b.x, b.y); const parts = b.parts.length > 1 ? b.parts.map(p => ({ p, o: Q.rot(b.q, p.at) })).sort((a, c) => a.o[2] - c.o[2]) : null;
        if (parts) for (const { p, o } of parts) { x.save(); x.translate(o[0] * b.k, o[1] * b.k); p.draw(x, b.q, b.k); x.restore(); } else b.parts[0].draw(x, b.q, b.k); x.restore();
      }
      if (left && now - t0 < 9000) requestAnimationFrame(step); else { x.clearRect(0, 0, w, h); canvas.hidePopover?.(); }
    };
    requestAnimationFrame(step);
  }
  return { between, block, turned, disc, die, pencil, spots, dim, shade, shower };
})();
