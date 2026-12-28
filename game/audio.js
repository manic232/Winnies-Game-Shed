// Every sound is made here from noise and tones, so there are no audio files. The one exception is the chalk, which is cut from a recording of the real thing: see chalk.js.
const Sound = (() => {
  let held = false, ctx = null, all = null, out = null, noise = null, volume = 0.8, games = 0.5, scratch = null, grain = null, slate = null, rubbing = null;
  const surface = { wood: 'wood', table: 'wood' }; // what the tray rim and the table are made of

  function start() {
    if (ctx) { if (ctx.state === 'suspended' && !held) ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    all = ctx.createGain(); all.gain.value = volume;
    out = ctx.createGain(); out.gain.value = games; out.connect(all); // everything in the games goes through this one, and the Newton's cradle doesn't
    const comp = ctx.createDynamicsCompressor();
    all.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.decodeAudioData(Uint8Array.from(atob(CHALK), c => c.charCodeAt(0)).buffer).then(b => { slate = cutChalk(b); }).catch(e => console.warn('No chalk', e));
    return true;
  }
  addEventListener('pointerdown', start, { capture: true });
  addEventListener('keydown', start, { capture: true });

  function hold(on) { held = on; if (ctx) on ? ctx.suspend() : ctx.resume(); } // for pausing
  function setVolume(v) { volume = v; if (all) all.gain.value = v; }
  function setGames(v) { games = v; if (out) out.gain.value = v; }

  function burst(t, dest, { type = 'bandpass', freq, q = 1, gain, decay }) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 1.5, decay + 0.02);
  }
  function tone(t, dest, freq, gain, decay, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + decay + 0.02);
  }

  function hit(t, kind, power, x = 0, exact = false) {
    if (!exact) kind = surface[kind] || kind;
    const pan = ctx.createStereoPanner(), j = 0.9 + Math.random() * 0.25;
    pan.pan.value = Math.max(-0.7, Math.min(0.7, x / 7)); pan.connect(out);
    if (kind === 'dice') {
      burst(t, pan, { freq: 3600 * j, q: 2.5, gain: 0.9 * power, decay: 0.03 });
      tone(t, pan, 2500 * j, 0.22 * power, 0.035); tone(t, pan, 4150 * j, 0.12 * power, 0.025);
    } else if (kind === 'metal') {
      burst(t, pan, { freq: 3000 * j, q: 1.5, gain: 0.45 * power, decay: 0.025 });
      tone(t, pan, 890 * j, 0.16 * power, 0.22); tone(t, pan, 2370 * j, 0.10 * power, 0.17); tone(t, pan, 4480 * j, 0.05 * power, 0.11);
    } else if (kind === 'wood' || kind === 'place') {
      burst(t, pan, { freq: 1300 * j, q: 1.4, gain: 0.8 * power, decay: 0.05 });
      tone(t, pan, 410 * j, 0.45 * power, 0.08); tone(t, pan, 930 * j, 0.2 * power, 0.05);
    } else {
      burst(t, pan, { type: 'lowpass', freq: 1100 * j, gain: 0.85 * power, decay: 0.055 });
      tone(t, pan, 165 * j, 0.6 * power, 0.07); burst(t, pan, { freq: 3000 * j, q: 1.5, gain: 0.16 * power, decay: 0.02 });
    }
  }

  // Dice rattling in the hand, then the impacts from the physics, at their real times.
  function roll(hits, delay, count) {
    if (!start()) return;
    const t0 = ctx.currentTime + 0.02;
    if (count > 1) for (let t = 0.12; t < delay - 0.05; t += 0.028 + Math.random() * 0.035) hit(t0 + t, 'dice', 0.1 + Math.random() * 0.22, 0);
    hits.forEach(h => hit(t0 + delay + h.t, h.kind, 0.15 + h.power * 0.85, h.x));
  }
  function place(x = 0) { if (start()) hit(ctx.currentTime, 'place', 0.28, x); }

  // A draughts piece put down on the board or on another piece: both of them sound.
  function piece(made, on, power, x) { if (!start()) return; const t = ctx.currentTime; hit(t, made, power * 0.75, x, true); hit(t + 0.004, on, power * 0.6, x, true); }
  // Pieces thrown beside the board, from the physics.
  function clatter(hits, made) {
    if (!start()) return;
    const t0 = ctx.currentTime + 0.01;
    hits.slice(0, 60).forEach(h => { const p = 0.10 + h.power * 0.6; hit(t0 + h.t, made, h.kind === 'table' ? p * 0.45 : p, h.x, true); if (h.kind !== 'piece') hit(t0 + h.t, h.kind, p * 0.8, h.x); });
  }

  // A steel ball of the Newton's cradle, some way off.
  function clack(v) { // steel balls: a click, and a short ring that dies away as the swing does
    if (v < 0.006 || !start()) return; const t = ctx.currentTime, k = v ** 1.25, // the gentler the knock, the quieter, down to nothing
      j = 0.985 + Math.random() * 0.03; tone(t, all, 3150 * j, 0.16 * k, 0.10); tone(t, all, 5230 * j, 0.10 * k, 0.07); tone(t, all, 7900 * j, 0.04 * k, 0.04); burst(t, all, { freq: 4200, q: 1.6, gain: 0.30 * k, decay: 0.014 });
  }

  // Graphite on paper: a soft hiss, broken up by the grain of the paper. `speed` is how
  // fast the tip moves (0..1); a slow tip is nearly silent.
  function paperGrain(rate) {
    const n = rate * 2, buf = ctx.createBuffer(1, n, rate), d = buf.getChannelData(0);
    let hiss = 0, body = 0, grain = 0.5, to = 0.5, left = 0;
    for (let i = 0; i < n; i++) {
      if (--left < 0) { left = rate * (0.004 + Math.random() * 0.014); to = 0.25 + 0.75 * Math.random() * Math.random(); }
      grain += (to - grain) * 0.006;
      const w = Math.random() * 2 - 1;
      hiss += (w - hiss) * 0.42; body += (w - body) * 0.09; // keeps the middle, drops harsh highs and rumble
      d[i] = (hiss - body) * grain;
    }
    for (let i = 0, m = rate * 0.03; i < m; i++) d[i] = d[i] * i / m + d[n - Math.floor(m) + i] * (1 - i / m); // loop without a click
    return buf;
  }
  function pencilDown() {
    if (!start()) return;
    pencilUp();
    grain ??= paperGrain(ctx.sampleRate);
    const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = grain; s.loop = true; s.loopEnd = 1.97; s.playbackRate.value = 0.9 + Math.random() * 0.15;
    lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = 0.3;
    g.gain.value = 0;
    s.connect(lp); lp.connect(g); g.connect(out);
    s.start(0, Math.random() * 1.8);
    scratch = { s, g, lp };
    burst(ctx.currentTime, out, { type: 'lowpass', freq: 700, gain: 0.035, decay: 0.018 }); // the tip touching down
  }
  function pencilMove(speed) {
    if (!scratch) return;
    const t = ctx.currentTime;
    scratch.g.gain.setTargetAtTime(0.045 + 0.33 * Math.sqrt(speed), t, 0.03);
    scratch.lp.frequency.setTargetAtTime(2300 + 1900 * speed, t, 0.04);
  }
  function pencilUp() {
    if (!scratch) return;
    const { s, g } = scratch; scratch = null;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.022); s.stop(ctx.currentTime + 0.15);
  }

  function chime(notes, gap = 0.09) {
    if (!start()) return;
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * gap;
      tone(t, out, f, 0.3, 0.7); tone(t, out, f * 4, 0.07, 0.18); tone(t, out, f * 2, 0.08, 0.35);
    });
  }
  const fivedive = () => chime([523, 659, 784, 1047, 1319, 1568]);
  const message = () => { if (start()) [698, 932].forEach((f, i) => tone(ctx.currentTime + i * 0.08, out, f, 0.10, 0.35)); }; // your friend's said something
  const win = () => chime([392, 523, 659, 784, 659, 784, 1047], 0.13);

  // A dart going into the board, or into the wall beside it, or off one of the wires; darts being pulled out; and a card sliding or being put down.
  function dart(wall, x = 0) { if (!start()) return; const t = ctx.currentTime, pan = ctx.createStereoPanner(), j = 0.92 + Math.random() * 0.16; pan.pan.value = x; pan.connect(out); burst(t, pan, { type: 'lowpass', freq: (wall ? 1500 : 820) * j, gain: 0.85, decay: 0.06 }); tone(t, pan, (wall ? 205 : 128) * j, 0.55, 0.10); burst(t, pan, { freq: 2600 * j, q: 1.2, gain: wall ? 0.30 : 0.16, decay: 0.018 }); }
  function wire(x = 0) { if (!start()) return; const t = ctx.currentTime, pan = ctx.createStereoPanner(), j = 0.95 + Math.random() * 0.1; pan.pan.value = x; pan.connect(out); tone(t, pan, 3350 * j, 0.20, 0.09); tone(t, pan, 5480 * j, 0.12, 0.06); tone(t, pan, 1720 * j, 0.09, 0.05); burst(t, pan, { freq: 4300, q: 1.4, gain: 0.30, decay: 0.012 }); burst(t, pan, { type: 'lowpass', freq: 700, gain: 0.20, decay: 0.030 }); }
  function pull(x = 0) { if (!start()) return; const pan = ctx.createStereoPanner(); pan.pan.value = x; pan.connect(out); for (let i = 0; i < 3; i++) burst(ctx.currentTime + 0.03 + i * 0.085, pan, { type: 'lowpass', freq: 620, gain: 0.10, decay: 0.045 }); }

  // Chalk on the slate: a tap as it touches, and then one scrape that carries on for as long as it stays there, whether that's a full stop or a long line.
  // The recording's strokes are all over in a moment, so the scrape's put together from overlapping bits of its steadiest part, evened out so that you can't hear the joins.
  const TAP = [1.352, 1.445], RUB = [1.455, 1.830];
  function cutChalk(buf) {
    const rate = buf.sampleRate, all_ = buf.getChannelData(0), part = ([a, b]) => all_.slice(Math.floor(a * rate), Math.floor(b * rate)), loud = d => Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length) || 1, keep = d => { const b = ctx.createBuffer(1, d.length, rate); b.getChannelData(0).set(d); return b; };
    const tap = part(TAP), rub = part(RUB), long = Math.floor(rate * 0.10), step = long / 4, n = step * 88, d = new Float32Array(n), top = Math.max(...tap.map(Math.abs)); for (let i = 0; i < tap.length; i++) tap[i] *= Math.min(1, i / (rate * 0.002)) * Math.min(1, (tap.length - i) / (rate * 0.05)) / top;
    for (let at = 0; at < n; at += step) { const from = Math.floor(Math.random() * (rub.length - long)), bit = rub.slice(from, from + long), k = 0.5 / loud(bit); for (let i = 0; i < long; i++) d[Math.floor(at + i) % n] += bit[i] * k * Math.sin(Math.PI * i / long); }
    const l = loud(d); for (let i = 0; i < n; i++) d[i] *= 0.1 / l; return { tap: keep(tap), rub: keep(d) };
  }
  function chalkDown() {
    if (!start()) return; chalkUp(); if (!slate?.rub) return; const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), hit = ctx.createBufferSource(), h = ctx.createGain();
    hit.buffer = slate.tap; hit.playbackRate.value = 0.92 + Math.random() * 0.16; h.gain.value = 0.05 + Math.random() * 0.025; hit.connect(h); h.connect(out); hit.start(t);
    s.buffer = slate.rub; s.loop = true; s.playbackRate.value = 0.94 + Math.random() * 0.10; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.10, t + 0.012); s.connect(g); g.connect(out); s.start(t, Math.random() * slate.rub.duration); rubbing = { s, g };
  }
  function chalkMove(speed) { if (rubbing) rubbing.g.gain.setTargetAtTime(0.09 + 0.11 * Math.sqrt(speed), ctx.currentTime, 0.05); } // faster is louder, from 0 to 1
  function chalkUp() { if (!rubbing) return; const { s, g } = rubbing, t = ctx.currentTime; rubbing = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.016); s.stop(t + 0.14); }
  function flick(on) { if (!start()) return; const t = ctx.currentTime, pan = ctx.createStereoPanner(), j = on ? 1 : 0.88; pan.pan.value = 0.6; pan.connect(out); burst(t, pan, { freq: 2600 * j, q: 1.6, gain: 0.42, decay: 0.010 }); tone(t, pan, 640 * j, 0.10, 0.030); burst(t + 0.012, pan, { type: 'lowpass', freq: 1500 * j, gain: 0.34, decay: 0.028 }); } // the light switch by the window
  function card(power = 0.5, x = 0) { if (!start()) return; const t = ctx.currentTime, pan = ctx.createStereoPanner(), j = 0.85 + Math.random() * 0.35; pan.pan.value = Math.max(-0.7, Math.min(0.7, x)); pan.connect(out); burst(t, pan, { freq: 2100 * j, q: 0.6, gain: 0.050 * power, decay: 0.055 }); burst(t + 0.014, pan, { type: 'lowpass', freq: 620 * j, gain: 0.130 * power, decay: 0.045 }); } // no more than a whisper: it's paper on cloth

  // A cardboard box: 0 it's put down, 1 the lid comes off, 2 the bottom's slid away.
  function box(what) {
    if (!start()) return; const t = ctx.currentTime; if (what === 3) { burst(t, out, { type: 'lowpass', freq: 420, gain: 0.16, decay: 0.045 }); burst(t + 0.003, out, { type: 'bandpass', freq: 1500, gain: 0.07, decay: 0.022 }); return; } if (!what) { burst(t, out, { type: 'lowpass', freq: 210, gain: 0.75, decay: 0.11 }); burst(t + 0.006, out, { type: 'lowpass', freq: 900, gain: 0.16, decay: 0.05 }); return; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), long = what === 1 ? 0.30 : 0.42; s.buffer = noise; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(what === 1 ? 520 : 900, t); f.frequency.linearRampToValueAtTime(what === 1 ? 1300 : 480, t + long);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + long * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + long); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + long + 0.02);
  }

  function setSurfaces(rim, table) { surface.wood = rim; surface.table = table; }

  return { dart, wire, pull, flick, card, box, chalkDown, chalkMove, chalkUp, hold, setVolume, setGames, setSurfaces, roll, place, piece, clatter, clack, pencilDown, pencilMove, pencilUp, fivedive, win, message };
})();
