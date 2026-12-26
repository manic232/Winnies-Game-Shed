// Playing a friend who's at another computer. The first half, Link, joins the two computers up; the second, Online, is what the games use.
//
// One of you gets a code and the other types it in. A free public service (PeerJS) looks the code up and introduces the two computers, and from then on
// everything goes straight from one to the other. Nothing here is ever contacted until you ask to play online.
//
// To a game, a friend is one more player with a `level`, so wherever it would wait for a computer to think it waits for them instead. Each game says what
// was done with did() and waits for the other one with turn(). Both computers keep a list of everything that's been done in a game, in order, so if you lose
// touch, whichever has fewer is sent the rest. Everything that comes in is checked, as it's from somebody else's computer.
const Link = (() => {
  const MEET = 'wss://0.peerjs.com/peerjs?key=peerjs', ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }], BIG = 300000;
  let ws = null, me = '', beat = 0, pc = null, dc = null, peer = '', conn = '', early = [], heard = 0, watch = 0, calling = null, tries = 0;
  const on = { open() {}, close() {}, message() {} }, token = Math.random().toString(36).slice(2), tell = (type, dst, payload) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); };
  const live = () => dc?.readyState === 'open';

  // ---- the meeting point ---- Being there under a name, so that you can be found.
  function meet(name) {
    leave(); me = name; return new Promise((done, fail) => {
      const s = ws = new WebSocket(`${MEET}&id=${name}&token=${token}&version=1.5.4`), late = setTimeout(() => { fail('away'); s.close(); }, 12000); let there = false;
      s.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch { return; } if (s !== ws || !m) return;
        if (m.type === 'OPEN') { there = true; clearTimeout(late); beat = setInterval(() => { if (s.readyState === 1) s.send('{"type":"HEARTBEAT"}'); }, 5000); done(); }
        else if (m.type === 'ID-TAKEN' || m.type === 'ERROR' || m.type === 'INVALID-KEY') { clearTimeout(late); fail(m.type === 'ID-TAKEN' ? 'taken' : 'away'); } else hear(m).catch(() => {});
      };
      s.onerror = () => { clearTimeout(late); fail('away'); };
      s.onclose = () => { if (s !== ws) return; clearInterval(beat); ws = null; if (there && !live() && me === name) setTimeout(() => { if (!ws && me === name && !live()) meet(name).catch(() => {}); }, 4000); }; // it dropped us, but we're still waiting to be found
    });
  }
  function leave() { me = ''; clearInterval(beat); const s = ws; ws = null; s?.close(); }
  async function hear(m) {
    const p = m.payload; if (m.type === 'EXPIRE') { if (m.src === peer || !m.src) calling?.('nobody'); return; }
    if (m.type === 'OFFER') {
      if (live() || !p?.sdp || typeof p.connectionId !== 'string') return; make(m.src, p.connectionId); const c = pc; pc.ondatachannel = e => use(e.channel);
      await c.setRemoteDescription(p.sdp); await flush(c); await c.setLocalDescription(await c.createAnswer()); tell('ANSWER', m.src, { sdp: c.localDescription, type: 'data', connectionId: conn });
    } else if (!pc || m.src !== peer || p?.connectionId !== conn) return; else if (m.type === 'ANSWER') { await pc.setRemoteDescription(p.sdp); await flush(pc); }
    else if (m.type === 'CANDIDATE' && p.candidate) { if (pc.remoteDescription) await pc.addIceCandidate(p.candidate); else early.push(p.candidate); }
  }
  async function flush(c) { for (const x of early.splice(0)) await c.addIceCandidate(x).catch(() => {}); }

  // ---- the line between the two of you ----
  function make(who, id) {
    drop(); peer = who; conn = id; early = []; const c = pc = new RTCPeerConnection({ iceServers: ICE });
    c.onicecandidate = e => { if (e.candidate && c === pc) tell('CANDIDATE', who, { candidate: e.candidate, type: 'data', connectionId: id }); };
    c.onconnectionstatechange = () => { if (c === pc && c.connectionState === 'failed') { calling?.('blocked'); lost(); } };
  }
  function use(channel) {
    const d = dc = channel; let begun = false; d.onopen = () => { if (d !== dc || begun) return; begun = true; heard = Date.now(); clearInterval(watch); watch = setInterval(() => { if (Date.now() - heard > 20000) return lost(); send({ t: 'ping' }); }, 4000); calling?.(''); on.open(); };
    d.onmessage = e => { if (d !== dc || typeof e.data !== 'string' || e.data.length > BIG) return; heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object' && typeof m.t === 'string' && m.t !== 'ping') on.message(m); };
    d.onclose = () => { if (d === dc) lost(); }; if (d.readyState === 'open') d.onopen();
  }
  function call(who) { // resolves to '' when you're through, or to why you aren't: 'nobody', 'blocked' or 'away'
    return new Promise(done => {
      const mine = ++tries, end = why => { if (mine !== tries) return; tries++; calling = null; clearTimeout(late); if (why) drop(); done(why); }, late = setTimeout(() => end(pc?.remoteDescription ? 'blocked' : 'nobody'), 20000); calling = end;
      make(who, 'dc_' + Math.random().toString(36).slice(2)); const c = pc; use(c.createDataChannel('shed', { ordered: true }));
      c.createOffer().then(o => c.setLocalDescription(o)).then(() => tell('OFFER', who, { sdp: c.localDescription, type: 'data', connectionId: conn, label: conn, reliable: true, serialization: 'json' })).catch(() => end('away'));
    });
  }
  function drop() { clearInterval(watch); const c = pc, d = dc; pc = dc = null; peer = conn = ''; try { d?.close(); } catch {} try { c?.close(); } catch {} }
  function lost() { const was = !!dc; drop(); if (was) on.close(); }
  function send(m) { if (!live()) return false; try { dc.send(JSON.stringify(m)); return true; } catch { return false; } }
  return { on, meet, leave, call, drop, send, get live() { return live(); }, get waiting() { return !!ws; } };
})();

const Online = (() => {
  const V = 2, KEEP = 8, WIRE = { fivedive: 'dice' }, wire = name => WIRE[name] || name, local = name => Object.keys(WIRE).find(k => WIRE[k] === name) || name; // a game's called something else in the code of one copy
  const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join(''), shown = code => code.slice(0, 4) + ' ' + code.slice(4), clean = (x, n = 14) => typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e]/g, '').trim().slice(0, n) : '';
  let app = null, $ = null, net = null; // net: what's saved, as { uid, me, friends, games }. games: { key: { name, who, log, over } }, with everything done in each of the last few
  let mode = 'off', friend = null, code = '', secret = '', step = 0; // mode: 'off', 'code' (waiting for them to type it), 'joining', 'seeking' (someone you've played before) or 'on'
  let asking = null, given = null, inbox = {}, waiter = null, ready = false, word = ''; // asking: what we've asked them; given: a game they've just started; inbox: { key: [what they've done, by number] }; waiter: the game that's waiting for them
  const isFriend = id => typeof id === 'string' && id.startsWith('net-'), far = ids => ids.some(isFriend), of = g => net.games[g?.net], linked = id => mode === 'on' && friend?.id === id && Link.live;

  // ---- finding each other ----
  const NAMES = { code: c => 'winnies-shed-' + c, pair: (s, side) => `winnies-shed-${s}-${side}` };
  function set(to, say = word) { mode = to; word = say; draw(); }
  async function host() { // gets a code, and waits
    const mine = ++step; stop(true); set('code', 'Getting a code…'); code = '';
    for (let n = 0; n < 5; n++) {
      const c = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e8).padStart(8, '0');
      try { await Link.meet(NAMES.code(c)); if (mine !== step) return; code = c; secret = hex(12); return set('code', ''); } catch (why) { if (mine !== step) return; if (why !== 'taken') break; }
    }
    set('off', AWAY);
  }
  const AWAY = 'The service that introduces the two computers couldn’t be reached. Check your internet connection, or try again later.';
  const BLOCKED = 'You found each other, but the two computers couldn’t connect directly. Some home, work and mobile networks don’t allow it. It may work if one of you tries a different network, such as a phone’s hotspot.';
  async function join(typed) {
    const c = typed.replace(/\D/g, ''); if (c.length !== 8) return set('off', 'The code is 8 numbers long.'); if (c === code) return set(mode, 'That’s your own code. Your friend needs to type it in at their end.');
    const mine = ++step; stop(true); set('joining', 'Looking for your friend…'); secret = '';
    try { await Link.meet('winnies-shed-' + hex(10)); } catch { if (mine === step) set('off', AWAY); return; } if (mine !== step) return;
    const why = await Link.call(NAMES.code(c)); if (mine !== step || !why) return; Link.leave();
    set('off', why === 'nobody' ? 'Nobody’s waiting with that code. Check the numbers, and that your friend still has their window open.' : why === 'blocked' ? BLOCKED : AWAY);
  }
  // Someone you've played before. You both keep a long secret from the first time, so there's no code. One of you waits, and the other keeps knocking.
  async function seek(f, minutes = 10) {
    const mine = ++step, until = Date.now() + minutes * 60000; stop(true); friend = f; set('seeking', `Looking for ${f.name}… They need to have the Game Shed open and choose you.`);
    const here = () => mine === step && mode === 'seeking';
    while (here() && Date.now() < until) {
      try { await Link.meet(NAMES.pair(f.secret, f.side)); } catch { if (!here()) return; await wait(6000); continue; } if (!here()) return;
      if (f.side === 'a') { await wait(until - Date.now(), () => !here()); break; }
      while (here() && Date.now() < until) { const why = await Link.call(NAMES.pair(f.secret, 'a')); if (!here() || !why) return; if (why === 'blocked') { step++; Link.leave(); return set('off', BLOCKED); } await wait(3000); }
    }
    if (here()) { step++; Link.leave(); set('off', `${f.name} isn’t there at the moment.`); }
  }
  async function wait(ms, enough) { const end = Date.now() + ms; while (Date.now() < end && !enough?.()) await new Promise(r => setTimeout(r, Math.min(400, end - Date.now()))); }
  function stop(quiet) { if (Link.live) Link.send({ t: 'bye' }); Link.drop(); Link.leave(); code = ''; answer(false); if (!quiet) { step++; set('off', ''); } }

  // ---- talking ----
  Link.on.open = () => {
    const by = who(); Link.send({ t: 'hi', v: V, uid: net.uid, name: by.name, colour: by.colour, rules: app.rules(), chat: 1, ...(mode === 'code' ? { secret } : {}), have: Object.entries(net.games).filter(([, x]) => x.log).map(([key, x]) => ({ key, n: x.log.length, over: !!x.over })) });
  };
  Link.on.close = () => { const f = friend; answer(false); if (mode !== 'on' || !f) return; seek(f); }; // it was cut off, so both sides look for each other again
  let talks = false; // whether their copy can chat, as older ones can't
  let theirs = {}; // which rules their games go by, where that isn't the same in every copy
  const SAYS = {
    hi(m) {
      if (mode === 'on') return;
      if (m.v !== V) { const newer = m.v > V; Link.send({ t: 'old' }); step++; Link.drop(); Link.leave(); return set('off', newer ? 'Your friend has a newer version of the Game Shed. You both need the same one.' : 'Your friend has an older version of the Game Shed. You both need the same one.'); }
      const uid = /^[0-9a-f]{16}$/.test(m.uid) ? m.uid : '', name = clean(m.name) || 'Friend', mine = mode === 'seeking' ? friend.secret : mode === 'code' ? secret : /^[0-9a-f]{24}$/.test(m.secret) ? m.secret : ''; if (!uid || !mine || mode === 'seeking' && friend.id !== 'net-' + uid) { step++; Link.drop(); Link.leave(); return set('off', 'That didn’t work. Please try again with a new code.'); }
      let f = net.friends.find(x => x.id === 'net-' + uid); if (!f) net.friends.push(f = { id: 'net-' + uid, level: 'online' }); if (mode !== 'seeking') Object.assign(f, { secret: mine, side: mode === 'code' ? 'a' : 'b' });
      Object.assign(f, { name, colour: app.colours.includes(m.colour) ? m.colour : 'blue' }); friend = f; talks = m.chat === 1; theirs = m.rules && typeof m.rules === 'object' ? m.rules : {}; step++; Link.leave(); app.save(); set('on', ''); app.changed(true);
      const have = (Array.isArray(m.have) ? m.have : []).filter(x => x && typeof x.key === 'string' && Number.isInteger(x.n)).slice(0, 20);
      for (const x of have) { const g = Object.hasOwn(net.games, x.key) && net.games[x.key]; if (!g || g.who !== f.id || !g.log) { if (!x.over) Link.send({ t: 'gone', key: x.key }); } else for (let n = Math.max(0, x.n); n < g.log.length; n++) Link.send({ t: 'act', key: x.key, n, act: g.log[n] }); }
      for (const [key, g] of Object.entries(net.games)) if (g.who === f.id && !g.over && !have.some(x => x.key === key)) gone(key);
    },
    old() { step++; Link.drop(); Link.leave(); set('off', 'You and your friend have different versions of the Game Shed. You both need the same one.'); },
    bye() { const f = friend; step++; Link.drop(); Link.leave(); answer(false); set('off', f ? `${f.name} has left. Your games together are kept, so you can carry on next time.` : ''); app.changed(); },
    async ask(m) {
      const name = local(m.game), key = /^[0-9a-f]{16}$/.test(m.key) ? m.key : '', no = why => Link.send({ t: 'no', key: m.key, why }); if (!key || !app.can(name) || m.seat !== 0 && m.seat !== 1) return no('cant'); if (asking) { if (friend.side === 'a') return no('busy'); answer(false); } // you both asked at once, so one of you gives way
      const by = clean(m.by); if (by && by !== friend.name) { friend.name = by; app.save(); app.changed(true); } const yes = await app.invited(friend, name, m.seat); if (!Link.live) return; if (!yes) return no('no');
      given = { key, name, seat: m.seat }; Link.send({ t: 'yes', key });
    },
    yes(m) { if (asking?.key === m.key) answer(true); }, no(m) { if (asking?.key === m.key) { answer(false); app.tell(`${friend.name} can’t play just now`, m.why === 'cant' ? 'Their copy doesn’t have that game.' : m.why === 'busy' ? 'They were asking you at the same moment. Have a look for their invitation.' : 'They said not now. You can ask again whenever you like.'); } },
    start(m) { if (!given || given.key !== m.key || given.name !== local(m.game) || !m.got || typeof m.got !== 'object') return; given.got = m.got; inbox[m.key] = []; app.play(given.name, given.seat ? [friend.id, who().id] : [who().id, friend.id]); },
    act(m) {
      if (!Array.isArray(m.act) || typeof m.act[0] !== 'string' || !Number.isInteger(m.n) || m.n < 0 || m.n > 5000 || typeof m.key !== 'string') return; const x = Object.hasOwn(net.games, m.key) ? net.games[m.key] : null; if (x && (x.who !== friend?.id || !x.log || m.n < x.log.length) || !x && given?.key !== m.key) return;
      (inbox[m.key] ??= [])[m.n] = m.act; hand(); app.changed();
    },
    chat(m) { Chat.heard(clean(m.text, Chat.MOST)); },
    gone(m) { if (typeof m.key === 'string') gone(m.key); },
    offer(m) { const g = waiter?.g; if (!g || g.net !== m.key || of(g)?.log.length !== m.n) return Link.send({ t: 'reply', key: m.key, yes: false }); app.ask(`${friend.name} offers a draw`, 'If you agree, the game ends now and nobody wins.', 'Agree a draw').then(yes => Link.send({ t: 'reply', key: m.key, yes })); },
    reply(m) { if (offered?.key === m.key) { const o = offered; offered = null; o.done(m.yes === true); } },
  };
  Link.on.message = m => { if (mode !== 'on' && !['hi', 'old', 'bye'].includes(m.t) || !Object.hasOwn(SAYS, m.t)) return; SAYS[m.t](m); };
  function gone(key, why) { // they've stopped a game, or it doesn't match any more
    const x = Object.hasOwn(net.games, key) ? net.games[key] : null; if (!x || x.over) return; x.over = 1; delete inbox[key]; const g = app.game(x.name); if (g?.net !== key) return app.save(); app.drop(x.name, x.who); app.save(); app.tell('That game has stopped', why || `${app.player(x.who).name} has left your game of ${app.title(x.name)}. It won’t count in the results.`);
  }

  // ---- starting a game ----
  const who = () => app.people().find(p => p.id === net.me) || app.people()[0] || { id: '', name: 'Friend', colour: 'red' }; // which of the people here is playing online
  function answer(yes) { if (!yes && offered) { const o = offered; offered = null; o.done(false); } const a = asking; asking = null; if (a) { a.done(yes); if (yes) given = { key: a.key, name: a.name, mine: true }; } }
  // Before a game with a friend starts, they're asked. When it's them who started it, that's been done.
  async function agree(name, ids) {
    if (given?.got && given.name === name) return true; const f = app.player(ids.find(isFriend)), mine = ids.find(id => !isFriend(id)); if (ids.length !== 2 || !mine || app.player(mine).level) return false;
    if (!linked(f.id)) { open(`You and ${f.name} aren’t connected at the moment.`); return false; } if (asking) return false; const by = app.player(mine); if (net.me !== mine) { net.me = mine; app.save(); }
    if (app.rules()[name] !== undefined && theirs[name] !== app.rules()[name]) { app.tell(`You can’t play this one with ${f.name}`, 'Your copy has a different board and letter values from theirs, so you’d each get different scores. Every other game is fine.'); return false; }
    const key = hex(8), yes = await new Promise(done => { asking = { key, name, done }; Link.send({ t: 'ask', key, game: wire(name), seat: 1 - ids.indexOf(mine), by: by.name }); app.waitFor(f, name, () => answer(false)); }); app.waitFor(null); return yes;
  }
  // Called as soon as a game's been made, before it's saved. `parts` are the things both computers have to agree about, each with a test that it makes sense. The one who started it sends theirs.
  function begun(name, g, parts = {}) {
    if (!far(g.ids)) return; const a = given; given = null; if (!a || a.name !== name) throw new Error('A game with a friend was started without asking them'); g.net = a.key; g.host = a.mine ? 1 : 0;
    if (a.mine) Link.send({ t: 'start', key: a.key, game: wire(name), got: Object.fromEntries(Object.keys(parts).map(k => [k, g[k]])) });
    else for (const [k, fits] of Object.entries(parts)) { let ok = false; try { ok = fits(a.got[k]); } catch {} if (!ok) { setTimeout(() => wrong(g)); break; } g[k] = a.got[k]; }
    net.games[a.key] = { name, who: g.ids.find(isFriend), log: [] }; const old = Object.keys(net.games).filter(k => net.games[k].over); while (Object.keys(net.games).length > KEEP && old.length) delete net.games[old.shift()];
  }

  // ---- playing ----
  // Something's been done, by player `id`. Everything goes on the list, and what you do yourself is sent.
  function did(g, id, act) { const x = of(g); if (!x) return; const n = x.log.length; x.log.push(act); if (inbox[g.net]) delete inbox[g.net][n]; if (!isFriend(id) && linked(x.who)) Link.send({ t: 'act', key: g.net, n, act }); }
  function next(g) { waiter?.done(null); return new Promise(done => { waiter = { g, done }; hand(); }); } // what they do next, when it comes
  function hand() { const w = waiter, act = w && inbox[w.g.net]?.[of(w.g)?.log.length]; if (act) { waiter = null; w.done(act); } }
  // Waits for them and then does it. `can` says whether the game's still there and ready for it. `does` has a function for each thing they could do, which answers false if it isn't allowed.
  async function turn(g, can, does) {
    app.changed(); const act = await next(g); if (!act || !await can()) return; const fn = Object.hasOwn(does, act[0]) && does[act[0]]; let ok = false; try { ok = !!fn && fn(...act.slice(1)) !== false; } catch (e) { console.warn('That move couldn’t be made', e); } if (!ok) wrong(g);
  }
  function wrong(g) { const key = g.net; Link.send({ t: 'gone', key }); gone(key, 'Your game and your friend’s didn’t match, so this one can’t carry on. It won’t count in the results.'); }
  function quit(g) { const x = of(g); if (!x || x.over) return; x.over = 1; delete x.log; delete inbox[g.net]; Link.send({ t: 'gone', key: g.net }); } // you've ended it early
  let offered = null; const offer = g => new Promise(done => { offered?.done(false); offered = { key: g.net, done }; if (!Link.send({ t: 'offer', key: g.net, n: of(g).log.length })) { offered = null; done(false); } });
  // After every save: is each game with a friend still there? If it's been left, they're told. If it's finished, it's kept a while in case they're still catching up.
  function check() {
    if (!ready) return; for (const [key, x] of Object.entries(net.games)) { if (x.over) continue; const g = app.game(x.name); if (g?.net !== key) { x.over = 1; delete x.log; delete inbox[key]; Link.send({ t: 'gone', key }); app.write(); } else if (!app.going(x.name)) { x.over = 1; app.write(); } }
  }

  // ---- the window ----
  function open(say) { if (say) word = say; const d = $('onlineDialog'); draw(); if (!d.open) d.showModal(); }
  function draw() {
    if (!$) return; if (friend) Chat.update(friend, mode === 'on' ? talks ? 'on' : 'old' : mode === 'seeking' ? 'lost' : 'gone'); const on = mode === 'on', busy = mode === 'joining' || mode === 'seeking'; $('onlineSay').textContent = on ? `You’re connected to ${friend.name}. Now either of you can pick a game, then choose the other under “Friends online”.` : word; $('onlineSay').classList.toggle('good', on);
    $('onlineCode').textContent = mode === 'code' && code ? shown(code) : ''; $('onlineCode').hidden = !(mode === 'code' && code); $('onlineRead').hidden = $('onlineCode').hidden; $('onlineGet').hidden = mode === 'code'; $('onlineGet').disabled = busy; $('onlineJoin').disabled = busy || !!asking; $('onlineTyped').disabled = busy; $('onlineNew').hidden = on; $('onlineStop').hidden = mode === 'off'; $('onlineStop').textContent = on ? 'Disconnect' : 'Stop looking'; $('onlineCancel').hidden = on;
    const { el } = app; $('onlineFriendsTitle').hidden = !net.friends.length; $('onlineFriends').replaceChildren(...net.friends.map(f => { const here = linked(f.id), b = el('button', { type: 'button', textContent: here ? 'Connected' : mode === 'seeking' && friend === f ? 'Looking…' : 'Connect', disabled: on || busy, onclick: () => { if (named()) seek(f); } }), r = el('button', { type: 'button', className: 'small', textContent: 'Remove', onclick: () => app.remove(f) }); b.setAttribute('aria-label', `Connect to ${f.name}`); r.setAttribute('aria-label', `Remove ${f.name}`); return el('li', {}, el('span', { className: 'name', textContent: f.name }), b, r); }));
    app.changed();
  }
  function named() { // your name, which is one of the players here. A new one's added
    const n = clean($('onlineName').value); if (!n) { word = 'Type your name first, so your friend knows it’s you.'; draw(); $('onlineName').focus(); return false; } net.me = app.personCalled(n).id; app.save(); return true;
  }
  function init(a) {
    app = a; $ = a.$; net = a.net; net.uid ||= hex(8); ready = true; Chat.init({ send: text => Link.send({ t: 'chat', text }), spot: net.chat ??= {}, keep: app.write });
    $('onlineGet').onclick = () => { if (named()) host(); }; $('onlineForm').onsubmit = e => { e.preventDefault(); if (named()) join($('onlineTyped').value); }; $('onlineStop').onclick = () => stop(); $('onlineCancel').onclick = () => { stop(); $('onlineDialog').close(); }; // Cancel gives up looking as well, where Done carries on looking for someone you've played before
    $('onlineTyped').oninput = e => { const d = e.target.value.replace(/\D/g, '').slice(0, 8); e.target.value = d.length > 4 ? shown(d) : d; };
    $('onlineDialog').addEventListener('close', () => { if (!$('onlineDialog').open && mode !== 'on' && mode !== 'seeking') { stop(); word = ''; } });
    addEventListener('pagehide', () => { if (Link.live) Link.send({ t: 'bye' }); }); check();
  }
  function show() { word = mode === 'on' ? '' : word; $('onlineName').value = who().id ? who().name : ''; open(); }
  function forget(f) { if (friend === f) stop(); Chat.forget(f.id); net.friends = net.friends.filter(x => x !== f); for (const [k, x] of Object.entries(net.games)) if (x.who === f.id) delete net.games[k]; draw(); }
  return { init, show, open, far, isFriend, agree, begun, did, turn, offer, quit, check, forget, linked, seek, wrong, get friends() { return net?.friends || []; }, get mode() { return mode; }, get friend() { return friend; } };
})();
