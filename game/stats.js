// The Statistics window for Five Dice.
const Stats = (() => {
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const NS = 'http://www.w3.org/2000/svg';
  const draw = (tag, attrs, ...kids) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const percent = (a, b) => `${Math.round(100 * a / b)}%`;
  const count = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  const day = d => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  let app = null, chosen = null;

  function open(a) {
    app = a;
    const { store, levelOf, everyone } = app;
    const has = p => store.games.some(g => g.results.some(r => r.id === p.id)) || !!store.dice[p.id];
    const known = everyone().filter(has);
    if (!known.some(p => p.id === chosen)) chosen = (known.find(p => store.lineup.includes(p.id) && !levelOf(p)) || known.find(p => !levelOf(p)) || known[0])?.id;
    $('statsWho').replaceChildren(...known.map(p => {
      const b = el('button', { type: 'button', onclick: () => { chosen = p.id; open(app); $('statsWho').querySelector('[aria-pressed=true]').focus(); } }, app.chip(p.colour), p.name);
      b.setAttribute('aria-pressed', p.id === chosen); return b;
    }));
    $('statsWho').hidden = known.length < 2;
    $('statsBody').replaceChildren(...(known.length ? page(chosen) : [el('p', { className: 'note', textContent: 'Nothing to show yet. Statistics build up as you play.' })]));
    $('tip').hidden = true;
    if (!$('statsDialog').open) { $('statsDialog').showModal(); $('statsDialog').scrollTop = 0; }
  }

  function page(id) {
    const { store } = app;
    const mine = store.games.map(g => ({ date: g.date, all: g.results, r: g.results.find(r => r.id === id) })).filter(x => x.r);
    const out = [];
    if (!mine.length) out.push(el('p', { className: 'note', textContent: 'No finished games yet. Scores appear here at the end of each game.' }));
    else {
      const scores = mine.map(x => x.r.score), versus = mine.filter(x => x.all.length > 1); // a win needs an opponent
      const won = versus.map(x => x.r.score === Math.max(...x.all.map(r => r.score)));
      let run = 0, streak = 0; won.forEach(w => { run = w ? run + 1 : 0; streak = Math.max(streak, run); });
      const detailed = mine.filter(x => x.r.boxes), bonus = detailed.filter(x => Rules.totals({ scores: x.r.boxes, bonus: 0 }).upperBonus).length;
      const tile = (label, value, note = '') => el('div', {}, el('dt', { textContent: label }), el('dd', {}, String(value), note && el('small', { textContent: note })));
      out.push(el('dl', { className: 'tiles' },
        tile('Games', mine.length), tile('Best', Math.max(...scores)), tile('Average', Math.round(mean(scores))), tile('Lowest', Math.min(...scores)),
        tile('Wins', versus.length ? won.filter(Boolean).length : '–', versus.length ? ` of ${versus.length}` : ''), tile('Best winning run', versus.length ? streak : '–'),
        tile('Upper bonus', detailed.length ? percent(bonus, detailed.length) : '–', detailed.length ? ' of games' : ''), tile('Five of a kind', mine.reduce((a, x) => a + x.r.fivedives, 0))));
      out.push(el('h3', { textContent: 'Scores over time' }));
      if (mine.length > 1) out.push(line(mine.slice(-30)), list(mine));
      else out.push(el('p', { className: 'note', textContent: 'This chart starts after a second finished game.' }));
      out.push(el('h3', { textContent: 'Average score in each box' }));
      if (detailed.length) out.push(boxes(detailed), detailed.length < mine.length && el('p', { className: 'note', textContent: `From ${count(detailed.length, 'game')}. The oldest games didn’t keep each box’s score.` }));
      else out.push(el('p', { className: 'note', textContent: 'Finish a game to fill this in. The oldest games didn’t keep each box’s score.' }));
    }
    const d = store.dice[id], n = d ? d.faces.reduce((a, b) => a + b, 0) : 0;
    out.push(el('h3', { textContent: 'Numbers rolled' }));
    if (n) out.push(faces(d.faces, n), el('p', { className: 'note', textContent: `${count(n, 'die', 'dice')} rolled, including unfinished games. ${d.escaped ? count(d.escaped, 'has', 'have') + ' escaped the tray.' : 'None have escaped the tray yet.'}` }));
    else out.push(el('p', { className: 'note', textContent: 'Counted from the next roll.' }));
    return out.filter(Boolean);
  }

  // ---- scores over time ----
  function line(games) {
    const W = 660, H = 210, L = 38, Rt = 84, T = 14, B = 24, scores = games.map(x => x.r.score), avg = mean(scores);
    const lo = Math.floor((Math.min(...scores) - 10) / 50) * 50, hi = Math.ceil((Math.max(...scores) + 10) / 50) * 50;
    const x = i => L + 8 + (W - L - Rt - 16) * i / (games.length - 1), y = v => T + (H - T - B) * (hi - v) / (hi - lo);
    const svg = draw('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plot', role: 'img', 'aria-label': `Scores for the last ${games.length} games, averaging ${Math.round(avg)}. Every score is listed below.` });
    for (let v = lo, step = hi - lo > 250 ? 100 : 50; v <= hi; v += step) svg.append(draw('line', { x1: L, x2: W - Rt, y1: y(v), y2: y(v), class: 'grid' }), draw('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
    svg.append(draw('line', { x1: L, x2: W - Rt, y1: y(avg), y2: y(avg), class: 'mean' }), draw('text', { x: W - Rt + 8, y: y(avg) + 4 }, `Average ${Math.round(avg)}`));
    svg.append(draw('path', { d: scores.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''), class: 'trace' }));
    svg.append(draw('text', { x: x(0), y: H - 5 }, day(games[0].date)), draw('text', { x: x(games.length - 1), y: H - 5, 'text-anchor': 'end' }, day(games.at(-1).date)));
    const gap = x(1) - x(0);
    games.forEach((g, i) => {
      const others = g.all.filter(r => r !== g.r).map(r => `${app.player(r.id).name} ${r.score}`).join(', ');
      const spot = draw('g', { class: 'spot' }, draw('rect', { x: x(i) - gap / 2, y: T, width: gap, height: H - T - B }), draw('line', { x1: x(i), x2: x(i), y1: T, y2: H - B }), draw('circle', { cx: x(i), cy: y(g.r.score), r: games.length > 20 ? 4 : 5 }));
      tipOn(spot, `${g.r.score}`, day(g.date) + (others ? `, against ${others}` : ''), () => spot.lastChild);
      svg.append(spot);
    });
    return svg;
  }
  const list = games => el('details', {}, el('summary', { textContent: 'List every game' }), el('table', { className: 'scores' },
    el('thead', {}, el('tr', {}, el('th', { className: 'l', textContent: 'Date' }), el('th', { className: 'l', textContent: 'Against' }), el('th', { textContent: 'Score' }))),
    el('tbody', {}, ...[...games].reverse().map(g => el('tr', {}, el('td', { className: 'l', textContent: day(g.date) }), el('td', { className: 'l', textContent: g.all.filter(r => r !== g.r).map(r => app.player(r.id).name).join(', ') || 'Solo' }), el('td', { textContent: g.r.score }))))));

  // ---- bars ----
  const bar = (share, title, text) => { const b = el('td', { className: 'bar' }, el('div', {}, el('i'))); b.querySelector('i').style.width = `${100 * share}%`; tipOn(b, title, text, () => b.querySelector('i'), true); return b; };
  const bars = (heads, rows, cls = '') => el('table', { className: 'scores bars ' + cls }, el('thead', {}, el('tr', {}, ...heads.map((t, i) => el('th', { textContent: t, className: i < 2 ? 'l' : '', scope: 'col' })))), el('tbody', {}, ...rows));
  function boxes(games) {
    return bars(['Box', '', 'Average', 'Best', 'Zeros'], Rules.ALL.map(cat => {
      const v = games.map(g => g.r.boxes[cat]), avg = mean(v), zero = v.filter(x => !x).length;
      return el('tr', {}, el('th', { className: 'l', scope: 'row', textContent: Rules.NAMES[cat] }), bar(avg / 50, Rules.NAMES[cat], `Average ${avg.toFixed(1)} over ${count(games.length, 'game')}, with ${count(zero, 'zero')}`),
        el('td', { textContent: avg.toFixed(1) }), el('td', { textContent: Math.max(...v) }), el('td', { textContent: zero }));
    }));
  }
  function faces(f, n) {
    const top = Math.max(0.25, ...f.map(c => c / n)), rows = f.map((c, i) => {
      const b = bar(c / n / top, `${c.toLocaleString()} of ${n.toLocaleString()}`, `A fair die shows each number 16.7% of the time.`);
      b.firstChild.append(Object.assign(el('u'), { style: `left:${100 / 6 / top}%` }));
      const label = app.face(i + 1, 'face', '#fffdf6', '#1c2750', '#1c2750'); label.removeAttribute('aria-hidden'); label.setAttribute('role', 'img'); label.setAttribute('aria-label', String(i + 1));
      return el('tr', {}, el('th', { className: 'l', scope: 'row' }, label), b, el('td', { textContent: c.toLocaleString() }), el('td', { textContent: `${(100 * c / n).toFixed(1)}%` }));
    });
    const t = bars(['Number', 'The dashed line is a fair share, 16.7%', 'Times', 'Share'], rows, 'dice'); return t;
  }

  // ---- the label that follows the mouse ----
  function tipOn(node, title, text, mark, follow) {
    const show = e => {
      const tip = $('tip'), m = mark().getBoundingClientRect(), box = $('statsDialog').getBoundingClientRect(), d = $('statsDialog');
      tip.replaceChildren(el('b', { textContent: title }), el('span', { textContent: text })); tip.hidden = false;
      const x = follow && e ? e.clientX : m.left + m.width / 2, w = tip.offsetWidth;
      tip.style.left = Math.max(8, Math.min(box.width - w - 24, x - box.left - w / 2)) + 'px';
      const above = m.top - box.top - tip.offsetHeight - 10; tip.style.top = (above > 4 ? above : m.bottom - box.top + 10) + d.scrollTop + 'px';
    };
    node.addEventListener('pointerenter', show); if (follow) node.addEventListener('pointermove', show);
    node.addEventListener('pointerleave', () => { $('tip').hidden = true; });
  }

  return { open };
})();
