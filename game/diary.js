// A page that somebody's cut out of a diary, caught between two of the cardboard boxes by the window. Only the end of it shows, and nothing says it's there.
// Click it and it slides out and turns to face you, and another click, or any key, puts it back. The end that shows is drawn with the boxes, in furnishings.js.
const Diary = (() => {
  const WORDS = ['The farmer wasn’t lying.', 'I’ve seen it now.', 'Blue lights, hanging over the village without a sound.', 'Then the humming started, inside my head.', 'It was looking for something.', 'I think it found me.', 'It’s coming back.'], GAPS = [0, 1, 0, 1, 0, 1, 0]; // GAPS: how many lines are left empty after each. The farmer's in the piece from the paper, on the wall
  const W = 620, H = 800, calm = matchMedia('(prefers-reduced-motion: reduce)'); let out = false, going = false, sheet = null, page = null, from = null;

  // ---- the page ----
  function draw(k) { // k: how many dots there are to each of its units
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W * k; c.height = H * k; x.scale(k, k); let seed = 7; const r = (a, b) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
    x.beginPath(); x.moveTo(14, 10); for (let a = 14; a < W - 12; a += 60) x.lineTo(a + 60 > W - 12 ? W - 10 : a + 60, 10 + r(-1, 1)); x.lineTo(W - 11, H - 12); x.lineTo(16, H - 10); let v = H - 10; while (v > 20) { v -= r(26, 70); x.lineTo(12 + r(-5, 6), Math.max(10, v)); } x.closePath(); // cut out with scissors, not very straight, down the side where the spine was
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#e9dcbc'); g.addColorStop(0.5, '#f1e7cd'); g.addColorStop(1, '#e0d0aa'); x.fillStyle = g; x.fill(); x.save(); x.clip();
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120, 90, 45, ${r(0.02, 0.09)})`; x.fillRect(r(0, W), r(0, H), r(0.6, 2.4), r(0.6, 2.4)); }
    for (const [a, b, s, o] of [[0, 0, 210, 0.24], [W, H, 260, 0.30], [W, 0, 150, 0.16], [0, H, 190, 0.20]]) { const q = x.createRadialGradient(a, b, 0, a, b, s); q.addColorStop(0, `rgba(116, 78, 30, ${o})`); q.addColorStop(1, 'rgba(116, 78, 30, 0)'); x.fillStyle = q; x.fillRect(0, 0, W, H); } // brown at the edges
    x.textBaseline = 'alphabetic'; x.fillStyle = '#8c2f2a'; x.font = '700 34px Georgia, "Times New Roman", serif'; x.fillText('Thursday', 62, 78); x.textAlign = 'right'; x.font = '400 19px Georgia, "Times New Roman", serif'; x.fillText('Notes', W - 50, 76); x.textAlign = 'left'; x.fillRect(62, 94, W - 112, 2.2); x.fillRect(62, 98.500, W - 112, 0.8);
    x.fillStyle = 'rgba(70, 96, 140, .34)'; for (let b = 152; b < H - 60; b += 46) x.fillRect(38, b, W - 74, 1.1); // the lines
    x.fillStyle = 'rgba(160, 50, 45, .38)'; x.fillRect(50, 98, 1.2, H); x.font = '400 14px Georgia, serif'; x.fillStyle = 'rgba(90, 60, 40, .7)'; for (const [t, b] of [['8', 152], ['10', 244], ['12', 336], ['2', 428], ['4', 520], ['6', 612], ['8', 704]]) { x.textAlign = 'right'; x.fillText(t, 44, b - 5); } x.textAlign = 'left';
    // What it says, a word at a time, so that none of it's quite straight
    x.fillStyle = '#1c2340'; const FONT = s => `${s}px "Segoe Script", "Ink Free", "Bradley Hand ITC", cursive`, SIZE = 27; let b = 152; const right = W - 40;
    WORDS.forEach((line, i) => { let a = 64 + r(-3, 5); const big = i === WORDS.length - 1 ? 1.10 : 1; for (const w of line.split(' ')) { x.font = FONT(SIZE * big); const wide = x.measureText(w + ' ').width; if (a + wide > right + 8) { a = 64 + r(-3, 5); b += 46; } x.save(); x.translate(a, b - 7 + r(-2, 2)); x.rotate(r(-0.022, 0.012)); x.globalAlpha = r(0.84, 1); x.fillText(w, 0, 0); if (w === 'found') { x.strokeStyle = '#1c2340'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(2, 9); x.quadraticCurveTo(wide * 0.5, 6, wide - 14, 9); x.moveTo(8, 13); x.quadraticCurveTo(wide * 0.5, 10, wide - 22, 13); x.stroke(); } x.restore(); a += wide * 0.98; } b += 46 * (1 + GAPS[i]); });
    // Where it was folded, and where a mug's been
    for (const [a1, b1, a2, b2] of [[0, H * 0.505, W, H * 0.497], [W * 0.52, 0, W * 0.515, H]]) { const across = a1 === 0, q = across ? x.createLinearGradient(0, b1 - 9, 0, b1 + 9) : x.createLinearGradient(a1 - 9, 0, a1 + 9, 0); q.addColorStop(0, 'rgba(80, 55, 20, 0)'); q.addColorStop(0.48, 'rgba(80, 55, 20, .20)'); q.addColorStop(0.52, 'rgba(255, 250, 230, .50)'); q.addColorStop(1, 'rgba(255, 250, 230, 0)'); x.fillStyle = q; across ? x.fillRect(0, b1 - 9, W, 18) : x.fillRect(a1 - 9, 0, 18, H); }
    x.strokeStyle = 'rgba(110, 66, 22, .22)'; for (const [w, d] of [[5, 0], [1.6, 4]]) { x.lineWidth = w; x.beginPath(); x.arc(W - 128, H - 118, 74 + d, 0.4, 5.6); x.stroke(); }
    x.restore(); return c;
  }

  // ---- out, and back ----
  const small = () => { const q = from.getBoundingClientRect(), s = Math.max(0.05, q.width / W * 0.8); return `translate(${q.left + q.width * 0.1}px, ${q.top + q.height * 0.2}px) rotate(4deg) scale(${s}, ${s * 0.45})`; }, big = () => { const s = Math.min(innerHeight * 0.80 / H, innerWidth * 0.86 / W); return `translate(${(innerWidth - W * s) / 2}px, ${(innerHeight - H * s) / 2}px) rotate(-1.6deg) scale(${s})`; };
  const part = () => { const q = from.getBoundingClientRect(), s = Math.min(innerHeight * 0.80 / H, innerWidth * 0.86 / W) * 0.34; return `translate(${q.left - W * s * 0.9}px, ${q.top - H * s * 0.75}px) rotate(-16deg) scale(${s}, ${s * 0.86})`; }; // on the way, clear of the boxes
  async function take(button) {
    if (out || going) return; going = true; from = button; await document.fonts?.ready; const k = Math.min(3, Math.max(1, innerHeight * 0.80 / H * devicePixelRatio)); page ??= draw(k); page.style.width = W + 'px'; page.style.height = H + 'px';
    sheet = document.createElement('div'); sheet.id = 'diary'; sheet.tabIndex = -1; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'A page cut out of a diary. ' + WORDS.join(' ')); page.setAttribute('aria-hidden', 'true'); sheet.append(page); button.closest('dialog').append(sheet);
    out = true; Shed.redraw(); Sound.card(0.7, 0.6); const go = calm.matches ? page.animate({ opacity: [0, 1], transform: [big(), big()] }, { duration: 200, fill: 'forwards' }) : page.animate([{ transform: small(), easing: 'ease-out' }, { transform: part(), offset: 0.42, easing: 'ease-in-out' }, { transform: big() }], { duration: 1050, fill: 'forwards' });
    requestAnimationFrame(() => sheet?.classList.add('open')); await go.finished.catch(() => {}); page.style.transform = big(); go.cancel(); sheet.focus({ preventScroll: true }); going = false;
  }
  async function back() {
    if (!out || going) return; going = true; sheet.classList.remove('open'); Sound.card(0.5, 0.6); const go = calm.matches ? page.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }) : page.animate([{ transform: big(), easing: 'ease-in-out' }, { transform: part(), offset: 0.55, easing: 'ease-in' }, { transform: small() }], { duration: 850, fill: 'forwards' });
    await go.finished.catch(() => {}); out = false; Shed.redraw(); await new Promise(requestAnimationFrame); sheet.remove(); go.cancel(); sheet = null; going = false; from.focus?.({ preventScroll: true, focusVisible: false });
  }
  function init() {
    document.getElementById('oddment').addEventListener('click', e => take(e.currentTarget)); document.addEventListener('click', e => { if (sheet?.contains(e.target)) { e.stopPropagation(); back(); } }, true);
    addEventListener('keydown', e => { if (!out && !going) return; if (e.ctrlKey || e.altKey || e.metaKey || ['Shift', 'Control', 'Alt', 'F11'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); back(); }, true); addEventListener('resize', () => { if (out && !going) page.style.transform = big(); });
  }
  init(); return { get out() { return out; } };
})();
