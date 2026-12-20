// Lets a computer player think without holding up the animation. `engine` makes everything a game's rules need, and has to
// be self-contained, because its source is handed to a worker. The result is what it makes, plus ponder(): think(), in the background.
// Asking again drops anything it was still thinking about, as that means the game has moved on without it.
const Thinking = engine => {
  const here = engine();
  let worker = null, asked = 0; const waiting = new Map();
  function open() {
    if (worker !== null) return worker;
    try { // a page opened from a folder can't load a worker file, but it can run one made on the spot
      const code = `const e=(${engine.toString()})();onmessage=m=>{const{id,a}=m.data;postMessage({id,out:e.think(...a)});};`;
      worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      worker.onmessage = m => { const w = waiting.get(m.data.id); waiting.delete(m.data.id); w?.done(m.data.out); };
      worker.onerror = e => { console.warn('Thinking on the page instead', e.message); worker = false; for (const w of waiting.values()) w.done(here.think(...w.a)); waiting.clear(); };
    } catch (e) { console.warn('Thinking on the page instead', e); worker = false; }
    return worker;
  }
  const ponder = (...a) => new Promise(done => {
    if (worker && waiting.size) { worker.terminate(); waiting.clear(); worker = null; }
    const w = open(); if (!w) return done(here.think(...a));
    waiting.set(++asked, { done, a }); w.postMessage({ id: asked, a });
  });
  return { ...here, ponder };
};
