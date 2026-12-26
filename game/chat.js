// Talking to a friend you're playing online. It's a little button while you're connected, and opens into a window that can be dragged about and left where you like.
//
// It's in front of everything, the shed's own windows included: it moves into whichever one's open, as nothing outside that can be clicked. What's said
// goes straight to your friend like a move does (see online.js), and it's forgotten when the Game Shed's closed.
const Chat = (() => {
  const MOST = 300, KEEP = 200, box = document.getElementById('chat'), $ = id => document.getElementById(id), logs = {}, windows = []; // logs: { friend's id: [{ mine, text }] }. windows: the ones that are open, the front one last
  let send = null, spot = null, keep = null, friend = null, state = 'gone', open = false, unread = 0, left = 0, times = []; // spot: how far across and down it is, each from 0 to 1. state: 'on', 'old' (their copy can't do this), 'lost' or 'gone'
  const el = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent }), log = () => logs[friend?.id] || [];
  const fits = v => typeof v === 'number' && v >= 0 && v <= 1;

  function sit() { // it's kept by how far along it is, so it's still on the screen when the window or the chat changes size
    const w = innerWidth - box.offsetWidth - 20, h = innerHeight - box.offsetHeight - 20; box.style.left = 10 + Math.max(0, w) * spot.x + 'px'; box.style.top = 10 + Math.max(0, h) * spot.y + 'px';
  }
  function draw() {
    const show = friend && (open || state !== 'gone' && !!logs[friend.id]); if (!show) { if (box.matches(':popover-open')) box.hidePopover(); return; }
    const name = friend.name, last = unread ? log().at(-1) : null; $('chatOpen').hidden = open; $('chatWindow').hidden = !open; $('chatWith').textContent = 'Chat with ' + name;
    $('chatOpen').replaceChildren(el('span', 'said', last ? `${name}: ${last.text}` : 'Chat with ' + name), ...(unread ? [el('b', '', unread > 99 ? '99+' : unread)] : [])); $('chatOpen').setAttribute('aria-label', `Chat with ${name}` + (unread ? `, ${unread} new` : ''));
    $('chatSay').textContent = { on: '', old: `${name} has an older version of the Game Shed, which can’t chat.`, lost: `You’ve lost touch with ${name}. You can carry on when they’re back.`, gone: `You and ${name} aren’t connected any more.` }[state]; $('chatText').disabled = $('chatSend').disabled = state !== 'on';
    front();
  }
  function lines() { $('chatLog').replaceChildren(...log().map(line)); $('chatLog').scrollTop = 1e6; }
  const line = m => { const p = el('p', m.mine ? 'mine' : '', m.text); p.prepend(el('span', 'by', (m.mine ? 'You' : friend.name) + ': ')); return p; };
  function add(mine, text) { const list = log(), all = $('chatLog'), end = all.scrollHeight - all.scrollTop - all.clientHeight < 40; list.push({ mine, text }); all.append(line(list.at(-1))); if (list.length > KEEP) { list.shift(); all.firstChild.remove(); } if (mine || end) all.scrollTop = 1e6; }

  // Into the front window, if it isn't there already. If you were typing you still are, or your next space would press a button in a window that's just appeared.
  function front() {
    const home = windows.at(-1) || document.body, typing = Date.now() - left < 200 || box.contains(document.activeElement) && open; if (box.parentNode !== home) { const at = $('chatLog').scrollTop; home.append(box); box.showPopover(); $('chatLog').scrollTop = at; if (typing && open) $('chatText').focus(); }
    else if (!box.matches(':popover-open')) box.showPopover(); sit();
  }
  new MutationObserver(list => {
    for (const { target: d } of list) if (d.matches('dialog')) { const i = windows.indexOf(d); if (d.open === i >= 0) continue; if (d.open) windows.push(d); else windows.splice(i, 1); }
    if (friend) draw();
  }).observe(document.body, { subtree: true, attributeFilter: ['open'] });

  function toggle(on) { open = on; if (on) unread = 0; draw(); if (on) { lines(); if (state === 'on') $('chatText').focus(); } else document.activeElement?.blur(); }
  function update(f, now) { // who you're playing, and whether you're connected
    if (f !== friend) { friend = f; unread = 0; open = open && !!logs[f?.id]; } if (now === 'on' || now === 'old') logs[f.id] ??= []; state = now; if (state === 'gone' && !open) unread = 0; draw(); if (open) lines();
  }
  function heard(text) {
    const now = Date.now(); times = times.filter(t => now - t < 10000); if (!text || !friend || state !== 'on' || times.length >= 20) return; times.push(now); add(false, text); if (!open) unread++; Sound.message(); draw();
  }
  function forget(id) { delete logs[id]; if (friend?.id === id) { open = false; draw(); friend = null; } }

  // Dragged by the button or the top of the window. A press that hardly moves is a click.
  let from = null, moved = false; for (const h of [$('chatOpen'), $('chatTop')]) {
    h.addEventListener('pointerdown', e => { moved = false; if (e.button || e.target.closest('#chatClose')) return; const r = box.getBoundingClientRect(); from = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top }; h.setPointerCapture(e.pointerId); });
    h.addEventListener('pointermove', e => {
      if (!from || !moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 5) return; moved = true; const part = (v, room) => room > 0 ? Math.max(0, Math.min(1, (v - 10) / room)) : 0;
      spot.x = part(e.clientX - from.dx, innerWidth - box.offsetWidth - 20); spot.y = part(e.clientY - from.dy, innerHeight - box.offsetHeight - 20); sit();
    });
    h.addEventListener('lostpointercapture', () => { if (from && moved) keep(); from = null; });
  }
  $('chatTop').onmousedown = e => { if (!e.target.closest('#chatClose')) e.preventDefault(); }; // so you can go on typing
  $('chatOpen').onclick = () => { if (!moved) toggle(true); }; $('chatClose').onclick = () => toggle(false);
  $('chatForm').onsubmit = e => { e.preventDefault(); const text = $('chatText').value.trim(); if (!text || state !== 'on' || !send(text)) return; $('chatText').value = ''; add(true, text); };
  box.addEventListener('focusout', () => { left = open ? Date.now() : 0; });
  box.addEventListener('keydown', e => { if (e.key === 'F11') return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); if (open) toggle(false); } }); // so the letters you type aren't taken for the games' keys
  addEventListener('resize', () => { if (box.matches(':popover-open')) sit(); });

  function init(o) { send = o.send; keep = o.keep; spot = o.spot; if (!fits(spot.x) || !fits(spot.y)) Object.assign(spot, { x: 0, y: 1 }); windows.push(...document.querySelectorAll('dialog[open]')); }
  return { MOST, init, update, heard, forget };
})();
