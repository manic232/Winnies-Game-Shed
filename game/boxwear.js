// What years of being taken off the shelf have done to the games' boxes, when Aged look is on: crushed corners,
// edges rubbed back to the card, a crease and a scuff or two. Every box has its own, and always the same ones.
const BoxWear = (() => {
  const N = 512; // the picture's this many dots across
  function dice(name) { let s = 7; for (const c of name) s = s * 31 + c.charCodeAt(0) >>> 0; return (a = 0, b = 1) => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return a + (b - a) * ((s ^ s >>> 13) >>> 0) / 4294967296; }; }
  // How badly each corner's been knocked, clockwise from the top left: 0 hardly at all, 1 crushed.
  function corners(name) { const r = dice(name + 'corner'), c = [r(0.25, 0.60), r(0.25, 0.60), r(0.15, 0.42), r(0.15, 0.42)]; c[r() < 0.5 ? 0 : 1] = r(0.85, 1); return c; } // the worst is always at the top, as there's writing along the bottom
  // And how much of it's gone, as part of the box's width. shed.js leaves the same bits out of what it paints.
  const cuts = name => corners(name).map(d => 0.005 + 0.036 * d * d);
  const outline = name => { const [a, b, c, d] = cuts(name).map(v => v * 100), p = (...k) => k.map(v => v.toFixed(2) + '%').join(' '); return `polygon(${[p(0, a), p(a * 0.38, a * 0.30), p(a * 1.1, 0), p(100 - b, 0), p(100 - b * 0.30, b * 0.40), p(100, b * 1.1), p(100, 100 - c), p(100 - c * 0.40, 100 - c * 0.30), p(100 - c * 1.1, 100), p(d, 100), p(d * 0.30, 100 - d * 0.40), p(0, 100 - d * 1.1)].join()})`; };

  function paint(name) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), r = dice(name), CARD = [205, 186, 150]; c.width = c.height = N; c.className = 'wear'; c.setAttribute('aria-hidden', 'true');
    const card = a => `rgba(${CARD.map(v => Math.round(v * r(0.88, 1.08))).join()},${a})`, fleck = (u, v, s, a) => { x.fillStyle = card(a); x.beginPath(); for (let i = 0; i < 7; i++) x.lineTo(u + Math.cos(i * 0.9) * s * r(0.45, 1.1), v + Math.sin(i * 0.9) * s * r(0.45, 1.1)); x.fill(); };
    // The edges, worst near the corners.
    const hard = corners(name), side = [[0, 0, 1, 0], [N, 0, 0, 1], [N, N, -1, 0], [0, N, 0, -1]];
    side.forEach(([u, v, du, dv], i) => { const a = hard[i], b = hard[(i + 1) % 4], ph = r(0, 9); for (let t = 0; t < N; t += 2) { const near = Math.max(a * Math.exp(-t / 38), b * Math.exp(-(N - t) / 38)), rub = near * 1.5 + 0.55 * Math.max(0, Math.sin(t * 0.021 + ph) * Math.sin(t * 0.057 + ph * 2)) - 0.10 + r(-0.12, 0.12); if (rub > 0.10) fleck(u + du * t - dv * r(0, 1.5), v + dv * t + du * r(0, 1.5), 1.4 + 4.2 * Math.min(rub, 1), Math.min(0.85, 0.35 + rub * 0.5)); } });
    // The corners. A knock bends the card back along a crease, which leaves the tip in shadow and splits the printed paper.
    hard.forEach((d, i) => {
      x.save(); x.translate(i === 1 || i === 2 ? N : 0, i > 1 ? N : 0); x.scale(i === 1 || i === 2 ? -1 : 1, i > 1 ? -1 : 1); const R = 14 + 74 * d, skew = r(0.75, 1.3);
      const line = k => { x.beginPath(); const q = dice(name + i), bow = q(-0.16, 0.22); for (let n = 0; n <= 6; n++) { const t = n / 6, j = n % 6 ? (q(-0.07, 0.07) + bow * Math.sin(t * 3.14)) * R : 0; x.lineTo(R * k * skew * (1 - t) + j, R * k / skew * t + j); } };
      const g = x.createLinearGradient(0, 0, R * 0.62, R * 0.62); g.addColorStop(0, `rgba(14,9,5,${0.55 * d * d})`); g.addColorStop(0.75, `rgba(14,9,5,${0.28 * d * d})`); g.addColorStop(0.95, 'rgba(14,9,5,0.02)'); line(1); x.lineTo(0, 0); x.fillStyle = g; x.fill();
      if (d > 0.7) { x.lineJoin = 'round'; line(1); x.lineWidth = 3.4; x.strokeStyle = `rgba(20,13,8,${0.62 * d})`; x.stroke(); x.translate(1.8, 1.8); line(1); x.lineWidth = 2.4; x.strokeStyle = card(0.88 * d); x.stroke(); x.translate(-1.8, -1.8); }
      if (d > 0.7) for (let n = 0; n < 4; n++) { const a = r(0.15, 1.42), b = a + r(-0.35, 0.35), l = R * r(0.45, 1.25), s = R * r(0.10, 0.35); for (const [o, c_, w] of [[0, `rgba(20,13,8,${r(0.25, 0.5)})`, 2], [1.4, card(r(0.35, 0.7)), 1.2]]) { x.strokeStyle = c_; x.lineWidth = w; x.beginPath(); x.moveTo(Math.cos(a) * s + o, Math.sin(a) * s + o); x.lineTo(Math.cos(b) * l + o, Math.sin(b) * l + o); x.stroke(); } } // and it crumples
      for (let n = 0; n < 10 + 26 * d; n++) { const k = Math.abs(r(-1, 1)) * R * 0.34, a = r(0, 1.57); fleck(Math.cos(a) * k, Math.sin(a) * k, 1.5 + 4 * d * r(0.3, 1), 0.8); }
      x.restore();
    });
    // A few scuffs and, on some of them, a crease where something heavy was put on top.
    x.lineCap = 'round'; for (let n = Math.floor(r(3, 7)); n--;) { const u = r(0.08, 0.92) * N, v = r(0.08, 0.92) * N, a = r(-0.5, 0.5) + (r() < 0.3 ? 1.5 : 0), l = r(10, 46), k = Math.floor(r(1, 5)); for (let m = 0; m < k; m++) { const o = m * r(2, 4); x.strokeStyle = card(r(0.12, 0.34)); x.lineWidth = r(0.6, 1.5); x.beginPath(); x.moveTo(u - Math.sin(a) * o, v + Math.cos(a) * o); x.lineTo(u - Math.sin(a) * o + Math.cos(a) * l * r(0.5, 1), v + Math.cos(a) * o + Math.sin(a) * l * r(0.5, 1)); x.stroke(); } }
    if (r() < 0.45) { const up = r() < 0.5, u = r(0.25, 0.75) * N, long = r(0.28, 0.55) * N, bend = r(-26, 26); for (const [o, s, w] of [[0, 'rgba(16,10,6,.34)', 2.4], [2, card(0.42), 1.4]]) { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); x.moveTo(u + o, up ? 0 : N); x.quadraticCurveTo(u + bend + o, up ? long / 2 : N - long / 2, u + bend * 0.4 + o, up ? long : N - long); x.stroke(); } }
    // And it's all a bit grubby round the outside.
    const g = x.createRadialGradient(N / 2, N / 2, N * 0.42, N / 2, N / 2, N * 0.74); g.addColorStop(0, 'rgba(40,26,12,0)'); g.addColorStop(1, 'rgba(40,26,12,.30)'); x.fillStyle = g; x.fillRect(0, 0, N, N);
    return c;
  }
  // Puts it on a box's front. style.css only shows it on a used one.
  function dress(card, name) { if (card.querySelector('.wear')) return; card.append(paint(name)); card.style.setProperty('--knocked', outline(name)); }
  // Where darts have been in the front of it, as [{ x, y }]: holes, r of the box's width across the middle. They're on the lid as well when it's taken off the shelf.
  function pierce(card, holes, r) {
    const N = 1024, key = holes.length ? [r, ...holes.flatMap(h => [h.x, h.y])].join() : ''; let c = card.querySelector('.holes'); if ((c?.dataset.n || '') === key) return; if (!key) return c.remove();
    if (!c) { c = document.createElement('canvas'); c.className = 'holes'; c.setAttribute('aria-hidden', 'true'); card.append(c); } c.width = c.height = N; c.dataset.n = key; const x = c.getContext('2d'); x.fillStyle = 'rgb(3, 2, 2)';
    for (const h of holes) { const a = h.x * 97, b = h.y * 131; x.beginPath(); for (let i = 0; i < 28; i++) { const t = i / 28 * 6.2832, k = r * N * (1 + 0.09 * Math.sin(t * 2 + a) + 0.05 * Math.sin(t * 5 + b)); x.lineTo((h.x + 1) / 2 * N + Math.cos(t) * k, (h.y + 1) / 2 * N + Math.sin(t) * k); } x.fill(); }
  }
  return { dress, cuts, pierce };
})();
