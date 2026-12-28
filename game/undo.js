// Undo, for the games where a turn has a bit of luck or a secret in it: Snakes and Ladders, Backgammon, Battle at Sea, Letter Grid and darts. If it's been allowed, the whole
// game's remembered just before you do something, and the button puts it back to that, along with anything the computers did afterwards. It only goes back once.
// The games where you can see everything have their own, as they move the pieces back in front of you.
const Undo = (() => {
  // What a game gives: key, its setting; button, the id of its button; game, the one being played, or null; can, whether it could go back just now; and show, which sets everything out again as it's been saved.
  function of({ $, store, save }, { key, button, game, can, show }) {
    const b = $(button), on = () => !!store.settings[key] && !!game() && !game().net;
    b.onclick = () => {
      const g = game(); if (!on() || !can() || !g.undo) return; const was = JSON.parse(g.undo), { hints } = g; for (const k of Object.keys(g)) delete g[k]; Object.assign(g, was, hints ? { hints } : {}); save(); show(); // a hint that you've had stays used
    };
    return {
      keep() { const g = game(); if (!on()) return; const { undo, ...rest } = g; g.undo = JSON.stringify(rest); }, // just before somebody does something
      draw() { b.hidden = !on(); b.disabled = !on() || !game().undo || !can(); },
    };
  }
  return { of };
})();
