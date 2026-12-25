// Is there a newer version of the game? It asks GitHub for the number of the latest one, when you press the button in General
// settings, or each time the Game Shed opens if you've asked for that. It only looks: nothing's downloaded or changed, and
// nothing about you or your games is sent.
const Updates = (() => {
  const ASK = 'https://api.github.com/repos/manic232/Winnies-Game-Shed/releases/latest', PAGE = 'https://github.com/manic232/Winnies-Game-Shed/releases/latest';
  const HOW = 'Download it, extract it to a new folder, and copy your “saves” folder into that one to keep your players and scores.', WHERE = 'The new one is on GitHub: copy the address, and paste it into your web browser.';
  const $ = id => document.getElementById(id), numbers = v => (/^v?(\d+(?:\.\d+)*)$/.exec(v)?.[1] || '').split('.').map(Number); let app, busy = false;

  const newer = (a, b) => { const [p, q] = [a, b].map(numbers); for (let i = 0; i < Math.max(p.length, q.length); i++) if ((p[i] || 0) !== (q[i] || 0)) return (p[i] || 0) > (q[i] || 0); return false; };
  async function latest() { // its number, such as v1.1
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 12000);
    try { const r = await fetch(ASK, { signal: stop.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { Accept: 'application/vnd.github+json' } }), tag = r.ok && (await r.json()).tag_name; if (!numbers(String(tag))[0]) throw new Error('No version'); return String(tag); } finally { clearTimeout(late); }
  }
  const say = text => { $('updateState').textContent = text; };
  function show(version) { // there's one to tell you about
    $('updateTitle').textContent = `Version ${version.replace(/^v/, '')} is out`; $('updateText').textContent = `You have ${app.version.replace(/^v/, '')}. ${WHERE}`; $('updateHow').textContent = HOW; $('updateHow').hidden = $('updateCopy').hidden = !HOW; $('updateDialog').showModal();
  }
  async function press() {
    if (busy) return; busy = true; $('updateNow').disabled = true; say('Looking…');
    try { const v = await latest(); if (newer(v, app.version)) { say(`Version ${v.replace(/^v/, '')} is out.`); if ($('settingsDialog').open) show(v); app.told(v); } else say(`You have the latest version, ${app.version.replace(/^v/, '')}.`); } catch { say('It couldn’t find out. Check your internet connection, or try again later.'); }
    busy = false; $('updateNow').disabled = false;
  }
  async function opened() { // on its own: it says nothing unless there's a new one, and only once for each. It waits until you're in the shed with nothing else open
    let v; try { v = await latest(); } catch { return; } if (!newer(v, app.version) || app.told() === v) return;
    const look = () => { if (!app.auto() || app.told() === v) return; if (document.querySelectorAll('dialog[open]').length === 1 && app.home()) { app.told(v); show(v); } else setTimeout(look, 2000); }; setTimeout(look, 2500);
  }
  function init(a) {
    app = a; $('updateNow').onclick = press; $('settingsDialog').addEventListener('close', () => { if (!busy) say(''); });
    $('updateCopy').onclick = async () => { const b = $('updateCopy'); try { await navigator.clipboard.writeText(PAGE); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; } setTimeout(() => { b.textContent = 'Copy address'; }, 2000); };
    if (app.auto()) opened();
  }
  return { init, newer };
})();
