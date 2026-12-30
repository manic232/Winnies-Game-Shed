// Who's about in the village: somebody on their own, somebody with a small child, or somebody walking a dog. Each of them lives in one of the cottages, and always comes out of that one. They go to church, or off
// down the lane that goes round behind it, and the next you see of them is on their way home again. It's a sleepy place, so there's only one or two of them every ten minutes or so, and nobody sets out when it's
// raining, or once it's properly dark. life.js draws them, with everything else that moves out there.
const Villagers = (() => {
  const TAU = Math.PI * 2, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); let night = 0; // how dark it is, from 0 to 1
  const tone = (h, k = 1) => { const n = [15, 20, 36]; return `rgb(${rgb(h).map((v, i) => Math.round(Math.max(0, Math.min(255, v * k)) * (1 - 0.8 * night) + n[i] * 0.8 * night)).join()})`; };
  const line = (x, c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.stroke(); };
  const blob = (x, c, a, b, w, h, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, w, h, t, 0, TAU); x.fill(); };
  function leg(x, p, c, shoe, dim, thick) {
    const a = 0.44 * Math.sin(p), k = 0.16 + 0.85 * Math.max(0, Math.cos(p)) * (Math.cos(p) > 0 ? 1 : 0), hip = [0, -48], knee = [hip[0] + Math.sin(a) * 23, hip[1] + Math.cos(a) * 23], b = a - k * 0.9, foot = [knee[0] + Math.sin(b) * 22, knee[1] + Math.cos(b) * 22];
    line(x, tone(c, dim), thick, hip, knee); line(x, tone(c, dim), thick * 0.80, knee, foot); const t = -b * 0.6 + (k > 0.3 ? 0.35 : 0); x.save(); x.translate(...foot); x.rotate(t); blob(x, tone(shoe, dim), 3, 2.0, 5.6, 2.7); x.restore();
  }
  function person(x, o, p) { // 100 tall, facing right, with its feet at nought
    const bob = Math.abs(Math.sin(p)) * 1.3, sw = Math.sin(p), arm = (s, c, dim, to) => { const sh = [0.5, -77], a = -0.42 * s, el = to ? [sh[0] + (to[0] - sh[0]) * 0.5 + 2, sh[1] + (to[1] - sh[1]) * 0.5 + 3] : [sh[0] + Math.sin(a) * 16, sh[1] + Math.cos(a) * 16], b = a + 0.38, h = to || [el[0] + Math.sin(b) * 15, el[1] + Math.cos(b) * 15]; line(x, tone(c, dim), 6.6, sh, el); line(x, tone(c, dim), 5.6, el, h); blob(x, tone(o.glove || o.skin, dim), h[0], h[1] + 1, 2.9, 3.1); return h; };
    x.save(); x.translate(0, bob - 1.3); leg(x, p + Math.PI, o.legs, o.shoes, 0.72, o.thick || 9); arm(-sw, o.top, 0.74, o.farHand); leg(x, p, o.legs, o.shoes, 1, o.thick || 9);
    const hem = o.long ? -34 : -44, flare = o.long ? 10.5 : 8.2, sway = o.long ? sw * 1.2 : 0; x.beginPath(); x.moveTo(-6, -83); x.quadraticCurveTo(-9.5, -66, -8, -58); x.lineTo(-flare + sway * 0.4, hem); x.quadraticCurveTo(0, hem + 2.2, flare + sway, hem); x.lineTo(8.4, -60); x.quadraticCurveTo(9.6, -70, 6.4, -83); x.quadraticCurveTo(0, -87, -6, -83); x.closePath(); x.fillStyle = tone(o.top); x.fill();
    x.save(); x.clip(); x.fillStyle = tone(o.top, 0.80); x.beginPath(); x.moveTo(-14, -90); x.lineTo(-3.5, -88); x.quadraticCurveTo(-6, -62, -3.2, hem + 4); x.lineTo(-16, hem + 4); x.fill(); if (o.belt) { x.fillStyle = tone(o.belt); x.fillRect(-12, -59, 26, 2.8); } if (o.stripe) { x.fillStyle = tone(o.stripe); for (let y = -80; y < hem; y += 7) x.fillRect(-14, y, 30, 2.2); } x.restore();
    if (o.bag) { line(x, tone(o.bag, 0.8), 1.4, [-3, -83], [6, -52]); x.fillStyle = tone(o.bag); x.beginPath(); x.roundRect(-9, -56, 12, 11, 2); x.fill(); }
    line(x, tone(o.skin, 0.90), 5.4, [0.6, -84], [1.2, -89]); const hx = 2, hy = -92.5; // the head
    if (o.hair === 'long') { x.fillStyle = tone(o.locks, 0.85); x.beginPath(); x.moveTo(hx - 1, hy - 7); x.quadraticCurveTo(-10, hy - 3, -8, -78 + sw * 0.8); x.quadraticCurveTo(-2, -76, 0, -84); x.lineTo(hx, hy); x.fill(); }
    blob(x, tone(o.skin), hx, hy, 6.3, 7.3, 0.08); blob(x, tone(o.skin), hx + 6.2, hy + 0.9, 1.4, 1.2); // and its nose
    x.save(); x.beginPath(); x.ellipse(hx, hy, 6.9, 7.8, 0.08, 0, TAU); x.clip(); x.fillStyle = tone(o.locks); x.beginPath(); x.moveTo(-9, hy + (o.hair === 'long' ? 9 : 4)); x.lineTo(hx - 2.2, hy + (o.hair === 'long' ? 6 : 1.5)); x.quadraticCurveTo(hx - 0.5, hy - 2.5, hx + 5.5, hy - 4.2); x.lineTo(hx + 9, -108); x.lineTo(-9, -108); x.fill(); x.restore(); blob(x, tone('#2a2320'), hx + 3.7, hy - 0.2, 0.65, 0.9); blob(x, tone(o.skin, 0.86), hx - 1.0, hy + 0.8, 1.2, 1.7);
    if (o.hat === 'bobble') { x.fillStyle = tone(o.cap); x.beginPath(); x.moveTo(hx - 7.4, hy - 1.4); x.quadraticCurveTo(hx - 7.6, hy - 10.6, hx, hy - 10.8); x.quadraticCurveTo(hx + 7, hy - 10.4, hx + 6.8, hy - 3); x.closePath(); x.fill(); line(x, tone(o.cap2), 2.8, [hx - 7, hy - 1.8], [hx + 6.6, hy - 3.4]); blob(x, tone(o.cap2), hx - 1, hy - 12, 2.8, 2.6); }
    if (o.hat === 'flat') { x.fillStyle = tone(o.cap); x.beginPath(); x.moveTo(hx - 7.2, hy - 2.4); x.quadraticCurveTo(hx - 7.4, hy - 9.6, hx + 1, hy - 9.4); x.quadraticCurveTo(hx + 8, hy - 8, hx + 9.6, hy - 3.6); x.closePath(); x.fill(); }
    if (o.scarf) { line(x, tone(o.scarf), 4.6, [-2.6, -84.4], [5, -84]); line(x, tone(o.scarf, 0.86), 3.6, [-3.4, -83.6], [-6.8 - sw, -72]); }
    const hand = arm(sw, o.top, 1.06, o.hand); x.restore(); return [hand[0], hand[1] + bob - 1.3];
  }
  function dog(x, c, dim, t, p) { // 34 tall at its shoulders
    for (const [a, q, k] of [[-13, 0, .72], [12, 2.7, .72], [-11.5, Math.PI, 1], [13.5, 5.6, 1]]) { const s = Math.sin(p * 1.25 + q), lift = Math.max(0, Math.cos(p * 1.25 + q)) * 2.4; line(x, tone(c, k), 4.4, [a, -17], [a + s * 2.4 - (a < 0 ? 1.8 : 0), -9]); line(x, tone(c, k), 3.4, [a + s * 2.4 - (a < 0 ? 1.8 : 0), -9], [a + s * 5.6, -1.4 - lift]); blob(x, tone(c, k), a + s * 5.6 + 1, -1.2 - lift, 2.3, 1.3); }
    const wag = Math.sin(t * 9) * 2.4; x.strokeStyle = tone(c); x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(-16, -23); x.quadraticCurveTo(-25, -25, -27 + wag, -34); x.stroke();
    x.fillStyle = tone(c); x.beginPath(); x.moveTo(-17, -24); x.quadraticCurveTo(-8, -28, 8, -27.5); x.quadraticCurveTo(18, -29, 18.5, -21); x.quadraticCurveTo(17, -13, 9, -13); x.quadraticCurveTo(-6, -17, -13, -14.5); x.quadraticCurveTo(-19, -16, -17, -24); x.fill(); // its body, deeper at the chest
    line(x, tone(c), 8, [14, -23], [20, -31]); blob(x, tone(c), 21.4, -34, 5.8, 5.2, 0.1); line(x, tone(c), 4.8, [23, -32.6], [29.4, -31.6]); blob(x, tone('#1d1a19'), 31.4, -32.6, 1.5, 1.3); blob(x, tone('#1d1a19'), 24, -35.6, 0.8, 0.9); x.fillStyle = tone(dim); x.beginPath(); x.moveTo(17.4, -38); x.quadraticCurveTo(12.6, -34, 15.6, -27.6); x.quadraticCurveTo(19.6, -29, 20.6, -36.6); x.fill(); line(x, tone('#b3342c'), 2.2, [14.6, -28.6], [19.4, -25]); return [16.8, -27.4];
  }
  const P = { // who's about, in the summer and in the winter
    woman: { summer: { top: '#c9584e', legs: '#3c4d6e', shoes: '#efe9dc', skin: '#e2b08c', locks: '#5a3a24', hair: 'long', bag: '#8a6238' }, winter: { top: '#8c2f3a', long: true, belt: '#5c1d27', legs: '#2c3140', shoes: '#3a2a20', skin: '#e2b08c', locks: '#5a3a24', hair: 'long', hat: 'bobble', cap: '#e4ddcd', cap2: '#fbf8f0', scarf: '#e4ddcd', glove: '#e4ddcd' } },
    child: { summer: { top: '#f0c63e', legs: '#4e79a8', shoes: '#c8443c', skin: '#e6b795', locks: '#7a4e2a' }, winter: { top: '#2f7fa6', legs: '#39415a', shoes: '#c8443c', skin: '#e6b795', locks: '#7a4e2a', hat: 'bobble', cap: '#d8493c', cap2: '#f6efe0', scarf: '#f0c63e', glove: '#d8493c', thick: 10 } },
    man: { summer: { top: '#5f7f5a', legs: '#a08f6c', shoes: '#5a3f2a', skin: '#c98f68', locks: '#b9b5ae', hat: 'flat', cap: '#7d6f58' }, winter: { top: '#4c5b3c', long: false, legs: '#5b4a38', shoes: '#2d211a', skin: '#c98f68', locks: '#b9b5ae', hat: 'flat', cap: '#6d5f4a', scarf: '#a8442f', glove: '#3a2c22', thick: 10 } },
    girl: { summer: { top: '#5a86b8', legs: '#e6dcc6', shoes: '#7a5a3c', skin: '#8a5a3c', locks: '#2a1d18', hair: 'long' }, winter: { top: '#c8902e', long: true, legs: '#33303c', shoes: '#2a2422', skin: '#8a5a3c', locks: '#2a1d18', hair: 'long', hat: 'bobble', cap: '#3d6b6e', cap2: '#e9e3d4', scarf: '#3d6b6e', glove: '#3d6b6e' } },
    mum: { summer: { top: '#3f8f8a', legs: '#e3dccb', shoes: '#8a5a3c', skin: '#ecc3a2', locks: '#c79a4e', hair: 'long' }, winter: { top: '#4a5a8c', long: true, belt: '#2d3860', legs: '#2b2b36', shoes: '#4a3426', skin: '#ecc3a2', locks: '#c79a4e', hair: 'long', hat: 'bobble', cap: '#d9a441', cap2: '#f6efe0', scarf: '#d9a441', glove: '#d9a441' } },
    dad: { summer: { top: '#a8583c', legs: '#46536b', shoes: '#e8e2d4', skin: '#e0ac86', locks: '#4a3020' }, winter: { top: '#31465e', legs: '#4a4640', shoes: '#2d211a', skin: '#e0ac86', locks: '#4a3020', hat: 'bobble', cap: '#7c8a94', cap2: '#e9e3d4', scarf: '#7c8a94', glove: '#2b2f36', thick: 10 } },
    gent: { summer: { top: '#e2dcc8', legs: '#4c4a44', shoes: '#3a2a20', skin: '#d9a07c', locks: '#e6e2da', hat: 'flat', cap: '#46525e' }, winter: { top: '#6d5236', long: true, legs: '#33363c', shoes: '#241b16', skin: '#d9a07c', locks: '#e6e2da', hat: 'flat', cap: '#3f4a44', scarf: '#4e6b52', glove: '#2a2422' } } };
  const big = f => (21 + (f - 483) * 0.0625) * 1.70 / 100; // how big one of those hundred is on the path
  // Where they live, who's there, and the way from the door to the path across the green. It's one lot of people at a time from each. The last one's the cottage that's just out of sight.
  const HOMES = [
    { at: [[184, 490], [186, 498], [200, 507], [240, 512]], who: [{ who: 'woman', pace: 23 }] },
    { at: [[759, 484], [757, 497], [735, 509], [690, 514], [650, 513]], right: true, who: [{ who: 'mum', child: true, pace: 17 }, { who: 'dad', child: true, pace: 16 }] },
    { at: [[926, 496], [922, 512], [890, 526], [800, 527], [700, 518], [650, 513]], right: true, who: [{ who: 'girl', pace: 24 }, { who: 'girl', dog: ['#c79a5c', '#a3753e'], pace: 22 }] },
    { at: [[1155, 514], [1150, 530], [1090, 540], [980, 534], [880, 527], [800, 527], [700, 518], [650, 513]], right: true, who: [{ who: 'gent', dog: ['#35302f', '#1f1b1b'], pace: 19 }] },
    { at: [[-5, 535], [-4, 549], [40, 555], [110, 549], [160, 533], [205, 517], [240, 512]], who: [{ who: 'man', pace: 20 }] }];
  // And the rest of the way: to the church door, or up the lane and out of sight behind the church
  const DOOR = [[418, 497], [397, 484], [395, 470]], LANE = [[640, 494], [639, 483], [630, 473], [612, 466], [586, 462], [525, 460]];
  function way(home, church) {
    const at = [...home.at, ...(church ? home.right ? [[630, 504], [560, 503], [520, 502], [445, 500]] : [[300, 510], [395, 502]] : home.right ? [[641, 505]] : [[300, 510], [395, 502], [470, 500], [560, 503], [630, 503]]), ...(church ? DOOR : LANE)], far = [0];
    at.forEach(([a, b], i) => { if (i) far.push(far[i - 1] + Math.hypot(a - at[i - 1][0], (b - at[i - 1][1]) * 1.6)); }); return { at, far, church }; // going away from us or towards us is further than it looks
  }
  const place = (w, d) => { let i = 0; while (i < w.at.length - 2 && d > w.far[i + 1]) i++; const k = Math.max(0, Math.min(1, (d - w.far[i]) / (w.far[i + 1] - w.far[i]))), [p, q] = [w.at[i], w.at[i + 1]]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  const any = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], MINUTE = 60000; let out = [], next = null, wake = () => {}, stay = () => false, late = stay; // stay: whether they'd rather stay at home; late: whether it's dark
  function go(anyway) { // anyway: it's been asked for, whatever the weather
    clearTimeout(next); next = setTimeout(go, any(7, 13) * MINUTE); if (out.length) return; if (anyway !== true) { if (late()) for (const h of HOMES) h.gone = null; if (stay()) return; } // anybody who's still out when it gets dark has gone home by the morning
    const many = Math.random() < 0.4 ? 2 : 1; for (let i = 0; i < many; i++) {
      const from = pick(HOMES.flatMap(h => out.some(m => m.home === h) ? [] : h.gone ? [h, h, h] : [h])), back = !!from.gone, m = from.gone || { ...pick(from.who), home: from }; if (!back) m.on = way(from, !m.dog && Math.random() < 0.35); // the dogs don't go to church
      from.gone = null; out.push({ ...m, back, gone: -i * any(60, 160), anyway: anyway === true, x: null, way: 1, step: any(0, 6) }); // if they're out, it's the way home
    } wake();
  }
  // They're painted on a page of their own first, and whatever stands in front of them out there is rubbed out of it: a wall, a tree, the phone box, the church. `sheets` are the pieces the village is painted on (see village.js), each with where its foot is.
  let page = null;
  function hidden(x, a, f, slide, paint, [left, up, W, H] = [38, 50, 76, 58]) { // the last ones are how much room it needs: how far to the left of there it starts, and how far up, and how wide and tall it is
    const m = x.getTransform(), k = m.a, l = (Math.floor((a - left) * k + m.e) - m.e) / k, t = (Math.floor((f - up) * k + m.f) - m.f) / k, w = Math.ceil(W * k), h = Math.ceil(H * k), here = slide(f);
    page ??= document.createElement('canvas'); if (page.width !== w || page.height !== h) { page.width = w; page.height = h; } const y = page.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.clearRect(0, 0, w, h); y.setTransform(k, 0, 0, k, -l * k, -t * k);
    y.save(); paint(y); y.restore(); y.globalCompositeOperation = 'destination-out'; y.globalAlpha = 1;
    for (const s of Village.front(Daylight.special())) { if (s.foot === null || s.foot <= f) continue; const [p, q] = slide(s.foot), sx = s.l + p - here[0], sy = s.t + q - here[1]; if (sx < l + W && sx + s.w > l && sy < t + H && sy + s.h > t) y.drawImage(s.c, sx, sy, s.w, s.h); }
    x.drawImage(page, l, t, w / k, h / k);
  }
  // Moves them on by `dt` seconds, and gives back what there is to draw, each with how far down the picture its feet are. `slide` is how far things there have moved for where you're looking from, and `wet` is when it's raining, so they hurry.
  function green(x, t, dt, { dark, slide, wet }) {
    night = dark; const dress = ['autumn', 'winter'].includes(Village.season()) ? 'winter' : 'summer'; out = out.filter(m => { const w = m.on, long = w.far.at(-1); m.gone += m.pace * (wet ? 1.5 : 1) * dt; if (m.gone >= long && !m.back) { const { who, child, dog, pace, home, on } = m; home.gone = { who, child, dog, pace, home, on }; } return m.gone < long && (dark < 0.93 || m.anyway); });
    return out.filter(m => m.gone >= 0).map(m => {
      const w = m.on, long = w.far.at(-1), d = m.back ? long - m.gone : m.gone, [a, f] = place(w, d), was = m.x; if (was !== null && Math.abs(a - was) > 0.02) m.way = Math.sign(a - was); else if (was === null) m.way = Math.sign(place(w, d + (m.back ? -9 : 9))[0] - a) || 1; m.x = a; const k = big(f); m.step += m.pace * (wet ? 1.5 : 1) * dt / (86 * k) * TAU;
      const show = Math.min(1, d / 7, w.church ? (long - d) / 7 : 1); // through a door they're only there from the step
      return { foot: f, draw: () => hidden(x, a, f, slide, x => {
        const p = m.step, c = P[m.who][dress]; x.translate(a, f); x.scale(k * m.way, k); x.globalAlpha = 0.24 * show; blob(x, '#0b0f08', -2, 1, m.dog || m.child ? 30 : 17, 2.6); x.globalAlpha = show;
        if (m.child) { x.save(); x.translate(24, 1); x.scale(0.62, 0.62); person(x, { ...P.child[dress], farHand: [-15, -88] }, p * 1.5 + 1); x.restore(); person(x, { ...c, hand: [13.5, -53] }, p); }
        else if (m.dog) { x.save(); x.translate(44, 1.4); const at = dog(x, ...m.dog, t, p * 1.3); x.restore(); const h = person(x, { ...c, hand: [15, -54] }, p); x.strokeStyle = tone('#7a2a24'); x.lineWidth = 1.1; x.beginPath(); x.moveTo(h[0], h[1]); x.quadraticCurveTo(38, -30, 44 + at[0], 1.4 + at[1]); x.stroke(); } // and its lead
        else person(x, c, p); x.globalAlpha = 1;
      }) };
    });
  }
  function init(fn, not, dark) { wake = fn; stay = not; late = dark; next = setTimeout(go, any(1, 6) * MINUTE); }
  return { init, go, green, hidden, get out() { return out.map(({ who, back, on, home }) => ({ who, back, church: on.church, home: HOMES.indexOf(home) })); }, get about() { return out.length > 0; } };
})();
