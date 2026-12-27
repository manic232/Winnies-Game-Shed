// The list of games. Each one adds itself from its own page file (dice-page.js, chess-page.js and so on), which has everything about
// it that isn't its rules or how it's played: its box, its buttons, its settings and the window that explains it. So a new game needs only files
// of its own and their lines in index.html. What to put in a page file:
//   title   what it's called                            make      makes the game itself, for main.js
//   files   its other files, for what-to-test.py        facts     players, ages and minutes, for the box. Without them it isn't on the shelf
//   way     what opens it, if it isn't on the shelf     lid       its name as the box has it, if that isn't just the title
//   place   what you're standing at, if it isn't the table: it's what the buttons for leaving and looking say
//   css     its box's colours, and anything else        toolbar   its buttons. New game and Leave table are added after them, and then `lastly`
//   table   the number table3d.js's shaders know the board by, or 0, and the parts of Table style that its top and frame go by
//   above   true if it can be played looking straight down on it
//   scene   what's on the table, for a game that says so for itself (see SCENES in table3d.js)
//   cover   draws the picture on the box, if that isn't its scene
//   parts   the parts of Table style it uses, and `styles` what those are called, for the ones that are its alone
//   looks   for a new game: what those parts can be made of, and `first` what they are to begin with (see looks.js)
//   defaults, options and aids   its settings: see below      settings  how they're explained
//   hint    the setting that allows hints, if it has them. It's its button's id as well, and both are made here
//   rules   its Rules window, and any others of its own. pics: { kind: what to draw for a <figure data-pic="kind">, from its data- parts }
// Each of its options is { id, key } and perhaps: then, what to do when it's changed: 'refresh', 'refreshIfOut', 'showIfOut' or a function of the game and whether
// it's the one that's out; lock, the row and the note to use while a game's being played, when it can't be changed, and lockNote, what that says; read, how to
// tell if it's on, when it isn't simply saved. Aids are hints that aren't used while another option's on: [that option, the hint, its row, its note, what that says].
const Games = (() => {
  const all = [], by = {}, usual = 'Locked while a game is being played. You can change it before the first move of a new game.';
  const before = (where, html) => { if (html) document.querySelector(where).insertAdjacentHTML('beforebegin', html); }, idOf = name => name[0].toUpperCase() + name.slice(1);
  function add(name, g) {
    if (by[name]) throw new Error(`There are two games called ${name}`); g.name = name; by[name] = g; all.push(g); g.options ??= []; g.aids ??= []; g.defaults ??= {}; g.parts ??= []; g.lockNote ??= usual;
    if (g.hint) { // the same three hints a game for all of them: see hints.js
      const id = 'set' + idOf(g.hint); g.defaults[g.hint] = false; g.options.push({ id, key: g.hint, then: 'refresh' }); g.toolbar = `${g.toolbar || ''}<button type="button" id="${g.hint}" class="dim" hidden>Hint</button>`;
      g.settings = `${g.settings || ''}<label class="setting"><input type="checkbox" id="${id}"><span><b>Allow hints</b>Adds a button that shows you a good move. Everyone can have up to three in a game, and the results say how many you had.</span></label>`;
    }
    const style = document.createElement('style'); style.textContent = g.css || ''; style.dataset.of = name; document.head.append(style);
    before('#controls .actions[data-for=effect]', `<div class="actions" data-for="${name}">${g.toolbar || ''}<button type="button" data-go="players" hidden>New game</button><button type="button" data-go="shed" hidden>Leave ${g.place || 'table'}</button>${g.lastly || ''}</div>`);
    if (g.facts) { const [players, ages, mins] = g.facts; before('.shelf .later', `<div class="gameSlot" data-box="${name}"><div class="box"><button type="button" class="gameCard" id="play${idOf(name)}" aria-describedby="${name}State"><canvas id="${name}Picture" width="960" height="747" aria-hidden="true"></canvas><b>${g.lid || g.title}</b><span class="facts"><span><strong>${players}</strong> player${players === '1' ? '' : 's'}</span><span>Ages <strong>${ages}</strong></span><span><strong>${mins}</strong> mins</span></span></button></div><div class="ticket"><span id="${name}State"></span><button type="button" class="gameSettings" id="${name}Settings" aria-label="${g.title} settings">Settings</button></div></div>`); }
    before('#settingsDialog section[data-for=shared]', `<section data-for="${name}">${g.settings || ''}</section>`);
    before('#sharedLooks', Object.entries(g.styles || {}).map(([part, called]) => `<fieldset><legend>${called}</legend><div class="looks" id="look-${part}"></div></fieldset>`).join(''));
    before('#pauseDialog', g.rules);
  }
  // A game that won't start is left out, so that it can't spoil the others.
  function drop(name, why) {
    console.error(`${by[name].title} couldn't be started, so it's been left out`, why); all.splice(all.indexOf(by[name]), 1); const g = by[name]; delete by[name];
    for (const n of document.querySelectorAll(`.gameSlot[data-box=${name}], .actions[data-for=${name}], #settingsDialog section[data-for=${name}]`)) n.remove(); if (g.way) document.querySelector(g.way).hidden = true;
  }
  const safely = (g, fn) => { try { return fn(); } catch (e) { drop(g.name, e); } };
  return {
    all, by, add, drop, safely, doorOf: g => document.querySelector(g.way || `#play${idOf(g.name)}`),
    // One thing from every game, as { game: thing }.
    each: fn => Object.fromEntries(all.map(g => [g.name, fn(g)]).filter(([, v]) => v !== undefined)),
  };
})();
