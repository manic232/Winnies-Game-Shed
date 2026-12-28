// Plays recordings quietly in the background, round and round: one for the warmer half of the year and one for the colder,
// and rain on top of that while it's raining outside the shed. They carry on from the shed into every game and back.
// Recordings live in the "sounds" folder beside the game. Without any, it's just quiet.
const Backdrop = (() => {
  const FOLDER = '../sounds/', RAIN = 'rain', SEASONS = { spring: 'spring-summer', summer: 'spring-summer', autumn: 'autumn-winter', winter: 'autumn-winter' };
  const TYPES = ['mp3', 'ogg', 'wav', 'm4a', 'flac', 'opus'];
  // It's a sleepy village, so it goes quiet at night: the sound sinks as it gets dark outside, and comes back as it gets light. The rain doesn't: it builds up to the volume that's been set for it as the rain comes on outside, and dies away with it.
  let dark = 0, asked = 0; const day = () => { const t = Date.now(); if (t - asked > 2000 || !asked) { asked = t; dark = Daylight.evening(); } return 1 - dark; }, awake = track => track === rain ? want.raining() ** 1.5 : day(); // a little behind what you see, as the first few drops hardly make a sound
  const want = { held: false, on: true, raining: () => 0, volumes: {}, master: 0.8 }; // raining: how hard, from 0 to 1. volumes: how loud each recording should be, by its name
  let trying = '', ends = 0; // the one that's being heard while its volume's set, and until when
  const made = () => ({ name: '', decks: [], live: 0, look: 0 }), season = made(), rain = made(), all = [season, rain], known = {}; // known: which file there is for each of them, and for the other half of the year too, which is never heard until its time comes
  let old = [], timer = null;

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
    track.base = base; const mine = ++track.look, found = known[base] = await find(base); if (mine !== track.look || found === track.name) return; // it changed again meanwhile, or nothing's different
    track.name = found; old.push(...track.decks); old.forEach(d => { d.to = 0; }); track.live = 0;
    track.decks = found ? [0, 1].map(() => ({ el: Object.assign(new Audio(FOLDER + encodeURIComponent(found)), { preload: 'auto' }), fade: 0, to: 0, loud: 0 })) : [];
  }
  const look = when => Promise.all([use(season, SEASONS[when]), use(rain, RAIN), ...Object.values(SEASONS).filter((b, i, l) => b !== SEASONS[when] && l.indexOf(b) === i).map(async b => { known[b] = await find(b); })]);

  // Each has two players that take turns. One fades in over the end of the other, so there's no gap or bump.
  const usual = name => name === rain.name ? 0.4 : 0.3, volumeOf = name => want.volumes[name] ?? usual(name), volume = track => volumeOf(track.name);
  const tried = track => trying && performance.now() < ends && track.base === trying;
  const wanted = track => !!track.name && want.master > 0 && !document.hidden && (tried(track) || !want.held && want.on && volume(track) > 0 && (track === rain ? want.raining() > 0 : awake(track) > 0.004));
  const overlap = el => Math.min(4, el.duration / 3) || 4; // seconds
  function play(d) { // the browser refuses until the first click
    d.to = 1; if (!d.fade) d.el.volume = 0; /* or you'd hear a clink before it's been turned down */ d.el.play().catch(e => { if (e.name !== 'AbortError') d.to = d.fade = 0; });
  }
  function update() {
    for (const track of all) {
      const { decks, live } = track;
      if (wanted(track)) { if (decks[live].el.paused) play(decks[live]); else decks[live].to = 1; }
      else if (document.hidden) decks.forEach(d => { d.el.pause(); d.fade = d.to = 0; });
      else decks.forEach(d => { d.to = 0; });
    }
    if (trying && performance.now() >= ends) trying = '';
    if (document.hidden) old.forEach(d => { d.el.pause(); d.fade = d.to = 0; });
    if (!timer && (old.length || all.some(t => t.decks.length))) timer = setInterval(step, 40);
  }
  function step() {
    for (const track of all) {
      const { decks } = track, now = decks[track.live], on = wanted(track);
      if (now && now.to && now.el.duration - now.el.currentTime < overlap(now.el)) { // nearly over: start the other one
        now.to = 0; track.live = 1 - track.live; decks[track.live].el.currentTime = 0; play(decks[track.live]);
      }
      if (track === rain && !on) for (const d of decks) d.to = 0; // the last of it has fallen
      for (const d of decks) { const to = Math.min(1, volume(track) ** 2 * want.master / 0.8) * (tried(track) ? 1 : awake(track)); d.loud += Math.max(-0.12, Math.min(0.12, to - d.loud)); /* never with a jump */ turn(d, trying && !(on && want.on && want.raining()) ? 0.3 : on ? overlap(d.el) : 0.8); }
    }
    for (const d of old) turn(d, 0.8);
    old = old.filter(d => { if (d.fade > 0) return true; d.el.removeAttribute('src'); d.el.load(); return false; }); // lets go of the file
    if (!old.length && all.every(t => t.decks.every(d => d.el.paused && !d.to))) { clearInterval(timer); timer = null; }
  }
  function turn(d, seconds) { // up or down a little
    const by = 0.04 / seconds; d.fade = d.to > d.fade ? Math.min(1, d.fade + by) : Math.max(0, d.fade - by);
    d.el.volume = d.loud * Math.sin(d.fade * Math.PI / 2); if (!d.to && !d.fade && !d.el.paused) d.el.pause();
  }
  setInterval(update, 20000); // for when it's getting light
  // Lets you hear one of them while you're setting its volume, whatever the weather and the time of day. The one for the other half of the year stays silent, so that its slider can't be mistaken for this one's. It stops a couple of seconds after you do.
  let done = 0; function sample(which) { if (which && !all.some(t => t.base === which)) return; clearTimeout(done); trying = which || trying; ends = which ? performance.now() + 2500 : 0; update(); if (which) done = setTimeout(update, 2550); }
  const fileOf = base => known[base] || ''; // what there is for a season or the rain
  function set(changes) { asked = 0; Object.assign(want, changes); update(); }
  for (const e of ['click', 'keydown']) addEventListener(e, () => { if (all.some(t => wanted(t) && t.decks[t.live].el.paused)) update(); }, { capture: true });
  document.addEventListener('visibilitychange', update);

  return { look, set, sample, volumeOf, usual, fileOf, SEASONS, RAIN, get playing() { return all.flatMap(t => t.decks.filter(d => !d.el.paused).map(d => [t.name, d.el.currentTime, d.el.volume])); } };
})();
