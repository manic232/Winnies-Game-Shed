// The holes that darts have left in the shed. They're kept from one visit to the next, until the shed's reset or they're filled in from Customise your shed.
// Each one is kept as [what it's in, x, y, and whose or which]:
//   w  the wall: how far across and up from where the dartboard's put to begin with, in its own size, so the holes stay where they are if it's moved
//   s  the front of a shelf: how far along and down it, from -1 to 1, and which shelf
//   b  a game's box, or l, its label: how far across and down that, and which game. They go wherever the box does
// The ones in the dartboard itself are kept apart, as [across, up] in its own size. They close up a bit, as they do in a real one, so where there are plenty already another one doesn't show.
const Holes = (() => {
  const KEY = 'shed.holes.v1', MOST = 1000, WORN = 1500, CROWD = 14, NEAR = 0.03, round = v => Math.round(v * 1e4) / 1e4; // when there are any more than that, the oldest go
  const fine = h => Array.isArray(h) && [h[1], h[2]].every(Number.isFinite) && (h[0] === 'w' || h[0] === 's' && Number.isInteger(h[3]) || (h[0] === 'b' || h[0] === 'l') && !!Games.by[h[3]]);
  let list = [], board = [], hidden = false, version = 1;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s?.holes)) list = s.holes.filter(fine).slice(-MOST); if (Array.isArray(s?.board)) board = s.board.filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).slice(-WORN); } catch (e) { console.warn('The holes could not be read', e); }
  let old = list.length; // how many of them were there before this visit. A poster that's gone up since then covers those
  function keep() { version++; try { if (list.length || board.length) localStorage.setItem(KEY, JSON.stringify({ v: 1, holes: list, board })); else localStorage.removeItem(KEY); } catch (e) { console.warn('Could not save the holes', e); } }
  function add(more) {
    more = more.map(([on, x, y, which]) => which === undefined ? [on, round(x), round(y)] : [on, round(x), round(y), which]).filter(h => fine(h) && !list.some(o => o.join() === h.join())); if (!more.length) return;
    list.push(...more); const over = list.length - MOST; if (over > 0) { list.splice(0, over); old = Math.max(0, old - over); } keep();
  }
  function scuff(more) { // darts that hit the board
    let some = false; for (const [a, b] of more) { const x = round(a), y = round(b), close = board.filter(p => Math.hypot(p[0] - x, p[1] - y) < NEAR); if (close.length < CROWD && !close.some(p => p[0] === x && p[1] === y)) { board.push([x, y]); some = true; } }
    if (!some) return; if (board.length > WORN) board.splice(0, 100); keep(); // a good few at once, as it all has to be painted again
  }
  const clear = () => { board = []; list = []; old = 0; keep(); };
  return { add, scuff, clear, get board() { return hidden ? [] : board; }, hide(on) { if (hidden !== on) { hidden = on; version++; } }, get all() { return hidden ? [] : list.map((h, i) => ({ on: h[0], x: h[1], y: h[2], which: h[3], fresh: i >= old })); }, get count() { return list.length + board.length; }, get version() { return version; }, MOST };
})();
