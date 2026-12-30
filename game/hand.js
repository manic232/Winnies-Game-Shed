// Handwritten numbers and capital letters, drawn stroke by stroke so the pencil can really follow them.
const Hand = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  // Each digit or letter sits in a box about 60 wide and 100 tall.
  const STROKES = {
    0: ['M35 9 C15 5 6 33 8 57 C10 84 22 95 34 92 C50 88 56 63 53 41 C51 21 42 7 29 11'],
    1: ['M19 25 C27 21 32 15 36 7 C35 34 32 64 30 93'],
    2: ['M10 27 C14 10 30 4 42 12 C54 22 46 42 34 56 C26 66 16 78 8 91 C22 86 40 88 57 87'],
    3: ['M12 14 C24 3 47 6 46 23 C46 37 34 44 23 46 C42 44 54 54 52 70 C50 91 24 99 8 84'],
    4: ['M33 7 C28 28 18 46 7 61 C24 60 40 58 57 55', 'M43 35 C41 56 39 76 37 95'],
    5: ['M17 11 C16 24 14 34 12 45 C28 36 51 40 52 62 C54 87 28 99 7 86', 'M17 11 C30 12 42 11 55 7'],
    6: ['M45 7 C24 18 10 42 10 66 C10 86 24 95 36 91 C51 86 54 68 46 58 C36 48 18 54 11 71'],
    7: ['M7 14 C22 15 38 13 54 10 C44 36 32 64 23 95'],
    8: ['M47 19 C36 3 13 7 14 25 C14 45 50 48 50 72 C50 95 14 99 12 76 C10 54 44 44 47 20'],
    9: ['M48 27 C44 9 20 7 14 26 C8 47 32 55 46 37 C50 30 49 24 48 19 C49 46 46 72 37 95'],
    A: ['M8 94 C16 66 24 36 32 8 C40 36 47 64 54 93', 'M17 62 C28 60 38 60 48 61'],
    B: ['M14 8 C13 36 13 64 12 93', 'M14 9 C34 4 48 12 45 28 C43 42 30 46 16 47 C36 45 53 52 52 69 C51 88 32 95 12 92'],
    C: ['M52 20 C42 4 22 6 13 28 C5 50 8 76 22 88 C34 97 46 91 54 80'],
    D: ['M13 8 C13 36 12 64 11 92', 'M13 9 C38 6 56 24 55 50 C54 78 36 94 11 92'],
    E: ['M50 9 C38 11 26 10 14 11 C13 38 13 64 12 91 C25 92 38 90 52 89', 'M13 49 C24 49 34 48 44 47'],
    F: ['M52 9 C39 11 26 10 14 11 C13 38 13 66 12 94', 'M13 48 C24 48 33 47 43 46'],
    G: ['M51 20 C40 4 21 7 13 28 C5 50 8 78 23 89 C38 97 51 86 52 62', 'M33 60 C40 59 47 59 55 59'],
    H: ['M12 8 C12 36 11 64 10 93', 'M50 7 C50 36 50 64 51 93', 'M11 50 C24 49 37 49 50 48'],
    I: ['M18 9 C27 10 36 9 45 8', 'M31 9 C31 36 30 64 30 92', 'M17 92 C27 93 37 92 46 91'],
    J: ['M22 9 C32 10 42 9 52 8', 'M41 9 C42 36 43 62 38 78 C32 95 14 94 9 76'],
    K: ['M13 8 C13 36 12 64 11 93', 'M50 9 C38 26 26 40 14 51 C28 62 40 78 53 92'],
    L: ['M14 8 C13 36 13 62 12 90 C26 92 38 90 52 89'],
    M: ['M8 94 C10 66 13 36 15 9 C21 32 26 50 32 66 C38 50 44 30 50 8 C52 36 55 64 56 93'],
    N: ['M11 93 C11 64 12 36 12 9 C25 38 38 66 50 91 C51 62 51 34 52 7'],
    O: ['M34 8 C16 6 7 30 8 52 C9 78 20 93 33 92 C49 90 56 68 54 46 C52 24 44 8 30 10'],
    P: ['M14 93 C14 64 14 36 14 9', 'M14 10 C36 3 52 14 50 31 C48 48 32 53 15 52'],
    Q: ['M34 8 C16 6 7 30 8 52 C9 78 20 93 33 92 C49 90 56 68 54 46 C52 24 44 8 30 10', 'M35 70 C42 79 49 87 57 96'],
    R: ['M14 93 C14 64 14 36 14 9', 'M14 10 C36 3 52 14 50 31 C48 48 32 53 15 52 C28 60 42 76 54 92'],
    S: ['M49 19 C39 4 17 7 15 25 C13 44 49 48 50 70 C51 93 20 99 9 79'],
    T: ['M7 11 C23 11 40 10 56 8', 'M32 10 C32 38 31 66 31 94'],
    U: ['M11 8 C10 30 8 52 12 72 C17 97 44 97 49 72 C52 52 51 30 51 7'],
    V: ['M8 8 C16 36 24 64 32 92 C40 64 47 36 54 7'],
    W: ['M5 9 C9 38 13 66 18 92 C24 72 28 54 32 38 C36 56 40 74 45 92 C50 66 54 38 58 7'],
    X: ['M10 9 C24 36 38 64 53 92', 'M51 8 C37 36 23 64 9 93'],
    Y: ['M8 8 C16 24 24 38 32 50', 'M54 7 C42 36 30 66 20 95'],
    Z: ['M10 11 C24 12 38 11 52 9 C38 38 24 64 9 90 C24 91 39 90 54 88'],
  };

  // The same number in the same box always looks the same, but no two boxes match.
  function wobble(seed) {
    let h = 2166136261;
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) / 4294967296 - 0.5) * 2; };
  }

  // Each character as a group of strokes, side by side.
  function marks(text, r) {
    const lean = r() * 2.5;
    return [...text].map((ch, i) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('transform', `translate(${i * 62 + r() * 3} ${r() * 5}) rotate(${lean + r() * 3} 30 50) scale(${1 + r() * 0.05} ${1 + r() * 0.05})`);
      for (const d of STROKES[ch]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); g.append(p); }
      return g;
    });
  }
  function number(n, seed = '') {
    const text = String(n), r = wobble(seed + ':' + text), svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `-4 -2 ${text.length * 62 + 4} 104`);
    svg.setAttribute('class', 'hand');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', text);
    svg.append(...marks(text, r));
    return svg;
  }

  // ---- the pencil ----
  const pencil = () => document.getElementById('pencil');
  let at = null;
  let big = 1, lies = null; // big: the pencil's size, next to usual; lies: how the page is slanted, if it's lying on the table, as { flat(path), map(x, y) }. Then the pencil's always in somebody's hand, and doesn't come and go
  const place = (x, y, tilt = 0) => { at = { x, y, tilt }; pencil().style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${big})`; };
  const ease = t => t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  let held = false; const hold = on => { held = on; }; // the pencil stops in mid-air while the game is paused
  function run(ms, fn) {
    return new Promise(done => {
      let t = 0, prev;
      const step = now => { if (!held) t = Math.min(1, t + (now - (prev ?? now)) / ms); prev = now; if (!held) fn(t); t < 1 ? requestAnimationFrame(step) : done(); };
      requestAnimationFrame(step);
    });
  }
  let trip = 0; // goes up each time the pencil sets off, which stops it leaving if it's wanted again
  function travel(x, y, ms, lift = 14) {
    const a = at, mine = ++trip; caught = false;
    return run(ms, t => { if (mine !== trip || !at) return; const e = ease(t); place(a.x + (x - a.x) * e, a.y + (y - a.y) * e - Math.sin(Math.PI * e) * lift, Math.sin(Math.PI * e) * 5); });
  }
  const spotOf = path => lies ? lies.flat(path) : null, onScreen = (path, len, flat) => { const p = path.getPointAtLength(len), m = flat || path.getScreenCTM(), q = m && [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; return !m ? [at.x, at.y] : flat && lies ? lies.map(...q) : q; };

  // How long it is as its dashes are measured: on the page, if its thickness is too.
  const inDashes = p => { const m = getComputedStyle(p).vectorEffect === 'non-scaling-stroke' && p.getCTM(); return (p.getTotalLength() + 2) * (m ? Math.hypot(m.a, m.b) : 1); };
  const hide = svg => svg.querySelectorAll('path').forEach(p => { const l = inDashes(p); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; p.style.visibility = 'hidden'; });

  // Coloured pencils: the lead, and paint to match. With no colour it's the usual yellow one.
  let paint = '';
  function colour(hex = '') {
    if (paint === hex) return; paint = hex; const mix = (k, to) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('');
    const stops = document.querySelectorAll('#pBody stop'), shades = hex ? [mix(0.5, 255), mix(0.16, 255), mix(0.06, 255), mix(0.08, 0), mix(0.32, 0), mix(0.52, 0)] : ['#ffdf6b', '#fbc21f', '#f2ae08', '#e89b00', '#b87000', '#8f5200'];
    stops.forEach((s, i) => s.setAttribute('stop-color', shades[i])); document.getElementById('pLead').setAttribute('fill', hex || '#33343a');
  }
  const appear = (x, y) => { const p = pencil(), c = p.classList; place(x, y); if (c.contains('on') && !c.contains('away')) return; c.add('on', 'away'); p.getBoundingClientRect(); c.remove('away'); };
  const bring = to => { if (!at && lies) appear(...to); pencil().classList.add('on'); if (!at) place(innerWidth + 120, innerHeight * 0.35); };
  const leave = () => { if (!at) return; const p = travel(innerWidth + 140, at.y - 60, 480, 20), mine = trip; return p.then(() => { if (mine === trip) { pencil().classList.remove('on'); at = null; } }); };

  // Held over the page while someone's making up their mind. It follows the mouse, and changes into the next player's pencil when it's their turn.
  let writing = 0, life = 0, goal = null, caught = false, chased = 0, swapping = null; // goal: where it's wanted; caught: it's there, and keeps up exactly; life: goes up when it's put down, which stops whatever it was doing
  function chase() { // quickly over to the mouse
    const mine = chased = ++trip; let prev = performance.now(); const step = now => { if (mine !== trip || !at || !goal) return; if (!held) { const k = 1 - Math.exp(-(now - prev) / 42), [dx, dy] = [goal[0] - at.x, goal[1] - at.y]; caught = Math.hypot(dx, dy) < 2; place(...(caught ? goal : [at.x + dx * k, at.y + dy * k])); } prev = now; if (!caught) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
  function aim(x, y) { goal = [x, y]; if (!at || writing || swapping || held) return; if (caught) place(x, y); else if (chased !== trip) chase(); }
  function swap(hex) { // one hand gives way to the other
    if (swapping) return swapping.then(() => swap(hex)); if (paint === hex) return Promise.resolve(); if (!at) { colour(hex); return Promise.resolve(); } const c = pencil().classList, mine = life;
    return swapping = (async () => { c.add('away'); await travel(at.x + 10 * big, at.y - 16 * big, 170, 8); if (mine === life) { colour(hex); c.remove('away'); await run(130, () => {}); } swapping = null; })();
  }
  async function ready(hex, spot, to) { // to: where the mouse is, if it's to follow it; spot: where to hold it if it isn't out yet
    if (!at) { colour(hex); goal = to; appear(...(to || spot)); caught = !!to; return; } goal = to; const mine = life; await swap(hex); if (mine === life && !writing && goal && !caught) chase();
  }
  function drop() { if (!at) return; life++; trip++; goal = null; caught = false; at = null; const mine = life; pencil().classList.add('away'); setTimeout(() => { if (mine === life && !at) pencil().classList.remove('on', 'away'); }, 200); }

  // Puts down a row of dots, calling `show` as each one is made. `spots` are places on the screen.
  async function dab(spots, each, show, going = () => true) {
    const mine = life; writing++; bring(spots[0]); await travel(...spots[0], 380); let heard = 0;
    for (let i = 0; i < spots.length; i++) { if (!going() || mine !== life) break; if (i) await travel(...spots[i], each, 7); show(i); if (performance.now() - heard > 55) { heard = performance.now(); Sound.pencilDown(); Sound.pencilMove(0.9); } }
    Sound.pencilUp(); writing--;
  }

  // Brings the pencil in, writes every number given, and takes it away again, unless it's to `stay` for more. `pace` is how long it takes, next to usual.
  async function write(svgs, { pace = 1, stay = false } = {}) {
    const mine = life; svgs.forEach(hide); if (!lies) bring(); writing++;
    for (const svg of svgs) {
      for (const path of svg.querySelectorAll('path')) {
        const len = path.getTotalLength(), dash = inDashes(path), flat = spotOf(path), start = mine === life && onScreen(path, 0, flat); if (!start) { path.style.strokeDasharray = path.style.strokeDashoffset = path.style.visibility = ''; continue; } /* it's been put down */ bring(start);
        await travel(...start, pace * Math.min(420, 70 + Math.hypot(start[0] - at.x, start[1] - at.y) * 0.8), Math.min(26, Math.hypot(start[0] - at.x, start[1] - at.y) * 0.3));
        path.style.visibility = '';
        Sound.pencilDown();
        let prev = 0;
        await run(pace * (150 + len * 1.35), t => {
          if (mine !== life) return; const e = t * 0.55 + ease(t) * 0.45;
          path.style.strokeDashoffset = dash * (1 - e);
          const [x, y] = onScreen(path, len * e, flat);
          place(x, y, Math.sin(t * 7) * 1.5);
          Sound.pencilMove(Math.min(1, (e - prev) * 22)); prev = e;
        });
        Sound.pencilUp();
        path.style.strokeDasharray = path.style.strokeDashoffset = '';
      }
    }
    writing--; if (!stay && !lies) leave();
  }

  return { number, write, size: k => { if (big === k) return; big = k; if (at) place(at.x, at.y, at.tilt); }, shift: to => { if (at && !writing) place(...to(at.x, at.y), at.tilt); if (goal) goal = to(...goal); }, /* the page has moved, and the pencil's to stay over the same place on it */ onto: to => { if (!to && lies) { drop(); colour(); } lies = to; if (!to) big = 1; }, hold, colour, dab, leave, ready, aim, swap, drop, wobble, letters: (text, seed) => marks(text, wobble(seed + ':' + text)), can: ch => !!STROKES[ch], strokes: ch => STROKES[ch] };
})();
