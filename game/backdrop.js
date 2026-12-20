// Plays a recording quietly in the background, round and round. Recordings live in the
// "sounds" folder beside the game and are named after the table they go with.
const Backdrop = (() => {
  const FOLDER = '../sounds/', SPARE = 'Any table'; // SPARE is for tables without their own
  const TYPES = ['mp3', 'ogg', 'wav', 'm4a', 'flac', 'opus'];
  const want = { held: false, on: true, volume: 0, master: 0.8 };
  let name = '', decks = [], live = 0, old = [], timer = null, look = 0;

  // A web page can't list a folder, so it tries each name the file could have. Windows often
  // hides the ".mp3", which makes it easy to end up with "Grass.mp3.mp3", so that's allowed too.
  const NAMES = [...TYPES, ...TYPES.map(t => `${t}.${t}`)];
  const exists = file => new Promise(ok => {
    const el = new Audio(); el.preload = 'metadata';
    el.onloadedmetadata = () => { ok(el.duration > 0 ? file : ''); el.onerror = null; el.removeAttribute('src'); el.load(); };
    el.onerror = () => ok('');
    el.src = FOLDER + encodeURIComponent(file);
  });
  const find = async base => (await Promise.all(NAMES.map(t => exists(`${base}.${t}`)))).find(Boolean) || '';

  // Looks for the table's recording and changes over to it.
  async function use(table) {
    const mine = ++look, found = await find(table) || await find(SPARE);
    if (mine !== look || found === name) return; // the table changed again meanwhile, or nothing's different
    name = found; old.push(...decks); old.forEach(d => { d.to = 0; }); live = 0;
    decks = name ? [0, 1].map(() => ({ el: Object.assign(new Audio(FOLDER + encodeURIComponent(name)), { preload: 'auto' }), fade: 0, to: 0, loud: 0 })) : [];
  }

  // Two players take turns. Each fades in over the end of the other, so there's no gap or bump.
  const wanted = () => !!name && !want.held && want.on && want.volume > 0 && want.master > 0 && !document.hidden;
  const overlap = el => Math.min(4, el.duration / 3) || 4; // seconds
  function play(d) { // the browser refuses until the first click
    d.to = 1; d.el.play().catch(e => { if (e.name !== 'AbortError') d.to = d.fade = 0; });
  }
  function update() {
    if (wanted()) { if (decks[live].el.paused) play(decks[live]); else decks[live].to = 1; }
    else if (document.hidden) [...decks, ...old].forEach(d => { d.el.pause(); d.fade = d.to = 0; });
    else decks.forEach(d => { d.to = 0; });
    if (!timer && (decks.length || old.length)) timer = setInterval(step, 40);
  }
  function step() {
    const now = decks[live];
    if (now && now.to && now.el.duration - now.el.currentTime < overlap(now.el)) { // nearly over: start the other one
      now.to = 0; live = 1 - live; decks[live].el.currentTime = 0; play(decks[live]);
    }
    for (const d of [...decks, ...old]) {
      const going = old.includes(d), by = 0.04 / (wanted() && !going ? overlap(d.el) : 0.8);
      d.fade = d.to > d.fade ? Math.min(1, d.fade + by) : Math.max(0, d.fade - by);
      if (!going) d.loud = Math.min(1, want.volume ** 2 * want.master / 0.8);
      d.el.volume = d.loud * Math.sin(d.fade * Math.PI / 2);
      if (!d.to && !d.fade && !d.el.paused) d.el.pause();
    }
    old = old.filter(d => { if (d.fade > 0) return true; d.el.removeAttribute('src'); d.el.load(); return false; }); // lets go of the file
    if (!old.length && decks.every(d => d.el.paused && !d.to)) { clearInterval(timer); timer = null; }
  }
  function set(changes) { Object.assign(want, changes); update(); }
  for (const e of ['click', 'keydown']) addEventListener(e, () => { if (wanted() && decks[live].el.paused) update(); }, { capture: true });
  document.addEventListener('visibilitychange', update);

  return { use, set, get name() { return name; }, get decks() { return decks; } };
})();
