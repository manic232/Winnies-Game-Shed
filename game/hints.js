// Hints: a button that shows you a good move, if you've asked for one in Settings. You get three in a game and no more, and the results say how many you had.
// A hint only ever points. It never moves anything, and it goes away as soon as things have changed. Mahjong has its own, as its hints are pairs, but the same limit.
const Hints = (() => {
  const MOST = 3, many = n => `${n} hint${n === 1 ? '' : 's'}`;
  // What a game gives: key, its setting, which is also the id of its button; game, the one being played, or null; who, whose go it is; can, whether they can move just now;
  // at, the position in a few letters, so that asking again in the same one shows the same hint and doesn't use another; find, which works one out, as { word: what to say, and
  // anything the game needs for lighting it up, and still, if it can go on being right after things have changed }, or null if there isn't one; none, what to say then; clear, which puts away any message; and refresh.
  function of({ $, store, save }, { key, game, who, can, at, find, none = 'I can’t see a good move from here.', clear, refresh }) {
    const button = $(key); let found = null, busy = '', empty = '';
    const had = () => game()?.hints?.[who()] || 0, left = () => MOST - had(), allowed = () => !!store.settings[key] && !!game() && !game().net, here = () => allowed() && can() ? `${game().sheet || ''}|${at()}` : '';
    const now = () => { const k = found && here(); return k && (k === found.at || found.still?.()) ? found : null; };
    button.onclick = async () => {
      const k = here(); if (!k || busy === k || now() || left() < 1) return; clear?.(); busy = k; found = null; empty = ''; refresh(); const got = await find(); if (busy !== k) return; busy = ''; if (here() !== k) return; // it took too long, and they've moved
      if (got) { (game().hints ??= {})[who()] = had() + 1; found = { ...got, at: k }; save(); } else empty = k; refresh();
    };
    return {
      now, // the hint that's showing, or null
      word: () => { const k = here(); return !k ? '' : busy === k ? 'Looking for a good move…' : now()?.word || (empty === k ? none : ''); },
      show() { const k = here(); button.hidden = !allowed(); button.disabled = !k || left() < 1 || busy === k || !!now(); if (k || !game()?.hints) button.textContent = left() < 1 ? 'No hints left' : `Hint (${left()} left)`; },
    };
  }
  const list = r => typeof r.hints === 'number' ? [] : Object.entries(r.hints || {}).filter(([, n]) => n > 0), names = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
  return {
    MOST, of, many,
    kept: g => list(g).length ? { hints: { ...g.hints } } : {}, // for a finished game's results
    note: (r, player) => { const l = list(r); return l.length ? ` ${names(l.map(([id, n]) => `${player(id).name} had ${many(n)}`))}.` : ''; }, // for the end of the game
    tag: (r, player) => list(r).map(([id, n]) => `, ${r.ids.length > 1 ? `${player(id).name} had ` : ''}${many(n)}`).join(''), // and for the list of latest games
  };
})();
