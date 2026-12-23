// Plays recordings quietly in the background, round and round: one for the warmer half of the year and one for the colder,
// and rain on top of that while it's raining outside the shed. They carry on from the shed into every game and back.
// Recordings live in the "sounds" folder beside the game. Without any, it's just quiet.
const Backdrop = (() => {
  const FOLDER = '../sounds/', RAIN = 'rain', SEASONS = { spring: 'spring-summer', summer: 'spring-summer', autumn: 'autumn-winter', winter: 'autumn-winter' };
  const TYPES = ['mp3', 'ogg', 'wav', 'm4a', 'flac', 'opus'];
  // It's a sleepy village, so it goes quiet at night: the sound sinks as it gets dark outside, and comes back as it gets light.
  let dark = 0, asked = 0; const day = () => { const t = Date.now(); if (t - asked > 2000 || !asked) { asked = t; dark = Daylight.evening(); } return 1 - dark; };
  const want = { held: false, on: true, raining: false, volumes: {}, master: 0.8 }, USUAL = 0.4; // volumes: how loud each recording should be, by its name
  const made = () => ({ name: '', decks: [], live: 0, look: 0 }), season = made(), rain = made(), both = [season, rain]; let old = [], timer = null;

  // A web page can't list a folder, so it tries each name the file could have. Windows often
  // hides the ".mp3", which makes it easy to end up with "Oak.mp3.mp3", so that's allowed too.
  const NAMES = [...TYPES, ...TYPES.map(t => `${t}.${t}`)];
  const exists = file => new Promise(ok => {
    const el = new Audio(); el.preload = 'metadata';
    el.onloadedmetadata = () => { ok(el.duration > 0 ? file : ''); el.onerror = null; el.removeAttribute('src'); el.load(); };
    el.onerror = () => ok('');
    el.src = FOLDER + encodeURIComponent(file);
  });
  const find = async base => (await Promise.all(NAMES.map(t => exists(`${base}.${t}`)))).find(Boolean) || '';

  // Looks for a recording, and changes over to it if it isn't the one that's playing already.
  async function use(track, base) {
    const mine = ++track.look, found = await find(base); if (mine !== track.look || found === track.name) return; // it changed again meanwhile, or nothing's different
    track.name = found; old.push(...track.decks); old.forEach(d => { d.to = 0; }); track.live = 0;
    track.decks = found ? [0, 1].map(() => ({ el: Object.assign(new Audio(FOLDER + encodeURIComponent(found)), { preload: 'auto' }), fade: 0, to: 0, loud: 0 })) : [];
  }
  const look = when => Promise.all([use(season, SEASONS[when]), use(rain, RAIN)]);

  // Each has two players that take turns. One fades in over the end of the other, so there's no gap or bump.
  const volume = track => want.volumes[track.name] ?? USUAL;
  const wanted = track => !!track.name && !want.held && want.on && volume(track) > 0 && want.master > 0 && !document.hidden && day() > 0.004 && (track !== rain || want.raining);
  const overlap = el => Math.min(4, el.duration / 3) || 4; // seconds
  function play(d) { // the browser refuses until the first click
    d.to = 1; d.el.play().catch(e => { if (e.name !== 'AbortError') d.to = d.fade = 0; });
  }
  function update() {
    for (const track of both) {
      const { decks, live } = track;
      if (wanted(track)) { if (decks[live].el.paused) play(decks[live]); else decks[live].to = 1; }
      else if (document.hidden) decks.forEach(d => { d.el.pause(); d.fade = d.to = 0; });
      else decks.forEach(d => { d.to = 0; });
    }
    if (document.hidden) old.forEach(d => { d.el.pause(); d.fade = d.to = 0; });
    if (!timer && (old.length || both.some(t => t.decks.length))) timer = setInterval(step, 40);
  }
  function step() {
    for (const track of both) {
      const { decks } = track, now = decks[track.live], on = wanted(track);
      if (now && now.to && now.el.duration - now.el.currentTime < overlap(now.el)) { // nearly over: start the other one
        now.to = 0; track.live = 1 - track.live; decks[track.live].el.currentTime = 0; play(decks[track.live]);
      }
      for (const d of decks) { d.loud = Math.min(1, volume(track) ** 2 * want.master / 0.8) * day(); turn(d, on || track === rain && !want.held && want.on ? overlap(d.el) : 0.8); } // a shower comes on and clears up gently
    }
    for (const d of old) turn(d, 0.8);
    old = old.filter(d => { if (d.fade > 0) return true; d.el.removeAttribute('src'); d.el.load(); return false; }); // lets go of the file
    if (!old.length && both.every(t => t.decks.every(d => d.el.paused && !d.to))) { clearInterval(timer); timer = null; }
  }
  function turn(d, seconds) { // up or down a little
    const by = 0.04 / seconds; d.fade = d.to > d.fade ? Math.min(1, d.fade + by) : Math.max(0, d.fade - by);
    d.el.volume = d.loud * Math.sin(d.fade * Math.PI / 2); if (!d.to && !d.fade && !d.el.paused) d.el.pause();
  }
  setInterval(update, 20000); // for when it's getting light
  function set(changes) { asked = 0; Object.assign(want, changes); update(); }
  for (const e of ['click', 'keydown']) addEventListener(e, () => { if (both.some(t => wanted(t) && t.decks[t.live].el.paused)) update(); }, { capture: true });
  document.addEventListener('visibilitychange', update);

  return { look, set, USUAL, SEASONS, get season() { return season.name; }, get rain() { return rain.name; }, get playing() { return both.flatMap(t => t.decks.filter(d => !d.el.paused).map(d => [t.name, d.el.currentTime, d.el.volume])); } };
})();
