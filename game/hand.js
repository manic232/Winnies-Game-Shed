// Handwritten numbers, drawn stroke by stroke so the pencil can really follow them.
const Hand = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  // Each digit sits in a box about 60 wide and 100 tall.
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
  };

  // The same number in the same box always looks the same, but no two boxes match.
  function wobble(seed) {
    let h = 2166136261;
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) / 4294967296 - 0.5) * 2; };
  }

  function number(n, seed = '') {
    const text = String(n), r = wobble(seed + ':' + text), svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `-4 -2 ${text.length * 62 + 4} 104`);
    svg.setAttribute('class', 'hand');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', text);
    const lean = r() * 2.5;
    [...text].forEach((ch, i) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('transform', `translate(${i * 62 + r() * 3} ${r() * 5}) rotate(${lean + r() * 3} 30 50) scale(${1 + r() * 0.05} ${1 + r() * 0.05})`);
      for (const d of STROKES[ch]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); g.append(p); }
      svg.append(g);
    });
    return svg;
  }

  // ---- the pencil ----
  const pencil = () => document.getElementById('pencil');
  let at = null;
  const place = (x, y, tilt = 0) => { at = { x, y }; pencil().style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg)`; };
  const ease = t => t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  let held = false; const hold = on => { held = on; }; // the pencil stops in mid-air while the game is paused
  function run(ms, fn) {
    return new Promise(done => {
      let t = 0, prev;
      const step = now => { if (!held) t = Math.min(1, t + (now - (prev ?? now)) / ms); prev = now; if (!held) fn(t); t < 1 ? requestAnimationFrame(step) : done(); };
      requestAnimationFrame(step);
    });
  }
  function travel(x, y, ms, lift = 14) {
    const a = at;
    return run(ms, t => { const e = ease(t); place(a.x + (x - a.x) * e, a.y + (y - a.y) * e - Math.sin(Math.PI * e) * lift, Math.sin(Math.PI * e) * 5); });
  }
  const onScreen = (path, len) => { const p = path.getPointAtLength(len), m = path.getScreenCTM(); return [p.x * m.a + p.y * m.c + m.e, p.x * m.b + p.y * m.d + m.f]; };

  const hide = svg => svg.querySelectorAll('path').forEach(p => { const l = p.getTotalLength() + 2; p.style.strokeDasharray = l; p.style.strokeDashoffset = l; p.style.visibility = 'hidden'; });

  // Brings the pencil in, writes every number given, and takes it away again.
  async function write(svgs) {
    svgs.forEach(hide);
    pencil().classList.add('on');
    if (!at) place(innerWidth + 120, innerHeight * 0.35);
    for (const svg of svgs) {
      for (const path of svg.querySelectorAll('path')) {
        const len = path.getTotalLength(), start = onScreen(path, 0);
        await travel(...start, Math.min(420, 70 + Math.hypot(start[0] - at.x, start[1] - at.y) * 0.8), Math.min(26, Math.hypot(start[0] - at.x, start[1] - at.y) * 0.3));
        path.style.visibility = '';
        Sound.pencilDown();
        let prev = 0;
        await run(150 + len * 1.35, t => {
          const e = t * 0.55 + ease(t) * 0.45;
          path.style.strokeDashoffset = (len + 2) * (1 - e);
          const [x, y] = onScreen(path, len * e);
          place(x, y, Math.sin(t * 7) * 1.5);
          Sound.pencilMove(Math.min(1, (e - prev) * 22)); prev = e;
        });
        Sound.pencilUp();
        path.style.strokeDasharray = path.style.strokeDashoffset = '';
      }
    }
    travel(innerWidth + 140, at.y - 60, 480, 20).then(() => { pencil().classList.remove('on'); at = null; });
  }

  return { number, write, hold };
})();
