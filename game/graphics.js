// Is the graphics card doing the drawing? If it isn't, the computer's own processor has to, and that's so slow that the shed takes a minute or
// more to open. So the loading screen says so, and once you're in there's a message with what usually puts it right. This is the first file to be loaded, so that it can say so straight away.
const Graphics = (() => {
  const BEST = { powerPreference: 'high-performance' }; // some laptops have two graphics chips, and this asks for the faster one. The .exe tells Edge the same, as Windows doesn't always listen to this
  // Starts the 3D on a canvas. As the game closes, each of them is let go of: otherwise Edge leaves what it's kept for the graphics card half written, and has to work it all out again next time, which makes the shed much slower to open.
  const all = []; function on(canvas, how) { const gl = canvas.getContext('webgl2', { ...BEST, ...how }); if (gl) all.push(gl); return gl; }
  addEventListener('pagehide', e => { if (!e.persisted) for (const gl of all) gl.getExtension('WEBGL_lose_context')?.loseContext(); });
  const $ = id => document.getElementById(id);
  // What's doing it: 'card', 'processor', or 'nothing' if there's no 3D at all. If it won't say what it is, it's taken to be a card.
  function find() {
    const gl = document.createElement('canvas').getContext('webgl2', BEST); if (!gl) return 'nothing';
    const more = gl.getExtension('WEBGL_debug_renderer_info'), name = [gl.RENDERER, more?.UNMASKED_RENDERER_WEBGL].map(k => k ? gl.getParameter(k) : '').join(' '); gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|basic render|llvmpipe|softpipe|software|\bwarp\b/i.test(name) ? 'processor' : 'card';
  }
  const by = find();
  if (by === 'processor') { $('loading').append(Object.assign(document.createElement('small'), { textContent: 'Your graphics card isn’t being used, so this may take a minute or two.' })); clearTimeout(giveUp); setTimeout(loaded, 180000); }

  // The message, when you're in the shed with nothing else open. app: { home, quiet, low, isLow }
  function init(app) {
    if (by === 'card' || app.quiet()) return; const none = by === 'nothing', d = $('graphicsDialog');
    $('graphicsTitle').textContent = none ? 'The 3D graphics couldn’t be started' : 'Your graphics card isn’t being used';
    $('graphicsText').textContent = none ? 'The shed and the games are drawn in 3D, and this computer or browser isn’t able to at the moment.' : 'Your computer’s main processor is doing all the drawing instead, so the Game Shed will be slow to open, and slow to play.';
    $('graphicsMeanwhile').hidden = $('graphicsLow').hidden = none || app.isLow();
    $('graphicsLow').onclick = () => { app.low(); d.close(); }; d.addEventListener('close', () => { if ($('graphicsQuiet').checked) app.quiet(true); });
    const look = () => { if (!document.documentElement.classList.contains('loading') && document.querySelectorAll('dialog[open]').length === 1 && app.home()) d.showModal(); else setTimeout(look, 500); }; look();
  }
  return { on, init, get by() { return by; } };
})();
