// The rules of chess and the computer players. `engine` is self-contained, like the one in draughts-rules.js.
//
// The squares are numbered 0 to 63 from a1, along each row: 0 to 7 is light's back row. A position is
// { b: 64 numbers, side: whose turn, castle, ep, half }. Pieces are 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen and
// 6 king, positive for light and negative for dark. Light goes first.
// castle adds up who can still castle: 1 and 2 light, short and long, 4 and 8 dark. ep is the square behind a pawn that
// has just moved two and could be taken in passing, or -1. half counts moves since a capture or a pawn moved.
const ChessRules = (() => {
  const engine = function () {
    const LIGHT = 1, DARK = -1;
    const rowOf = s => s >> 3, colOf = s => s & 7, nameOf = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1);
    const start = () => ({ b: [4, 2, 3, 5, 6, 3, 2, 4, ...Array(8).fill(1), ...Array(32).fill(0), ...Array(8).fill(-1), -4, -2, -3, -5, -6, -3, -2, -4], side: LIGHT, castle: 15, ep: -1, half: 0 });

    // Thinking is done on a board 16 wide, where any square off the edge has a bit of 0x88 set.
    const IN = s => s + (s & 56), OUT = q => (q + (q & 7)) >> 1;
    const KNIGHT = [14, 18, 31, 33, -14, -18, -31, -33], STRAIGHT = [1, -1, 16, -16], SLANT = [15, 17, -15, -17], ALL = [...STRAIGHT, ...SLANT];
    const EP = 1 << 17, CASTLE = 1 << 18; // a move is from, to * 128, what a pawn becomes * 16384, and these
    const bd = new Int8Array(128), where = new Int16Array(32), slot = new Int8Array(128); // the board; the square of each piece, light's in the first 16; and back again
    let side = 1, castle = 0, ep = -1, half = 0, ha = 0, hb = 0, mg = 0, eg = 0, phase = 0, sp = 0; // mg and eg: how good light's pieces are, in the middle and at the end of a game
    const KEEPS = new Uint8Array(128).fill(15); KEEPS[4] = 12; KEEPS[0] = 13; KEEPS[7] = 14; KEEPS[0x74] = 3; KEEPS[0x70] = 7; KEEPS[0x77] = 11;

    let seed = 77; const rnd32 = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return seed ^ (seed >>> 13); };
    const ZA = new Int32Array(13 * 128).map(rnd32), ZB = new Int32Array(13 * 128).map(rnd32), CA = new Int32Array(16).map(rnd32), CB = new Int32Array(16).map(rnd32), EA = new Int32Array(8).map(rnd32), EB = new Int32Array(8).map(rnd32), TURN_A = rnd32(), TURN_B = rnd32();

    // What each piece is worth on each square, in hundredths of a pawn.
    const MG = new Int16Array(13 * 128), EG = new Int16Array(13 * 128), PHASE = [0, 0, 1, 1, 2, 4, 0], VALUE = [0, 100, 325, 340, 500, 970, 20000];
    for (let s = 0; s < 64; s++) {
      const f = s & 7, r = s >> 3, c = Math.min(f, 7 - f), e = Math.min(r, 7 - r), mid = c === 3;
      const m = [0, 85 + [0, 0, 3, 9, 22, 48, 85, 0][r] + (mid ? [0, -16, 6, 20, 18, 12, 0, 0][r] : c === 2 ? [0, -4, 2, 10, 8, 6, 0, 0][r] : c === 0 ? -8 : 0),
        335 + c * 12 + e * 10 - 46 + (r === 4 || r === 5 ? 8 : 0) - (r ? 0 : 8), 350 + c * 4 + e * 6 - 12 - (r ? 0 : 8) + (f === r || f === 7 - r ? 6 : 0) + (r === 1 && c === 1 ? 10 : 0),
        485 + (r === 6 ? 16 : 0) + (r ? 0 : c * 6) - 6, 985 + c * 2 + e * 2 - (r > 2 ? 6 : 0), r === 0 ? [20, 30, 10, -8][c] : r === 1 ? -8 - c * 10 : -40 - c * 8 - e * 8];
      const g = [0, 108 + [0, 0, 5, 14, 30, 60, 105, 0][r], 300 + c * 8 + e * 8 - 30, 320 + c * 4 + e * 4 - 10, 530 + (r === 6 ? 8 : 0), 960 + c * 7 + e * 7 - 20, c * 11 + e * 11 - 32];
      for (let p = 1; p < 7; p++) { MG[(6 + p) * 128 + IN(s)] = m[p]; EG[(6 + p) * 128 + IN(s)] = g[p]; MG[(6 - p) * 128 + (IN(s) ^ 0x70)] = -m[p]; EG[(6 - p) * 128 + (IN(s) ^ 0x70)] = -g[p]; }
    }
    const lay = (q, p) => { const k = (p + 6) * 128 + q; bd[q] = p; mg += MG[k]; eg += EG[k]; ha ^= ZA[k]; hb ^= ZB[k]; phase += PHASE[p < 0 ? -p : p]; };
    const lift = (q, p) => { const k = (p + 6) * 128 + q; bd[q] = 0; mg -= MG[k]; eg -= EG[k]; ha ^= ZA[k]; hb ^= ZB[k]; phase -= PHASE[p < 0 ? -p : p]; };

    function load(pos) {
      bd.fill(0); where.fill(-1); ha = hb = mg = eg = phase = sp = 0; let l = 1, d = 17; // a king always has the first place
      pos.b.forEach((p, s) => { if (!p) return; const q = IN(s), at = p === 6 ? 0 : p === -6 ? 16 : p > 0 ? l++ : d++; lay(q, p); where[at] = q; slot[q] = at; });
      side = pos.side; castle = pos.castle; ep = pos.ep < 0 ? -1 : IN(pos.ep); half = pos.half || 0;
      ha ^= CA[castle]; hb ^= CB[castle]; if (ep >= 0) { ha ^= EA[ep & 7]; hb ^= EB[ep & 7]; } if (side < 0) { ha ^= TURN_A; hb ^= TURN_B; }
    }
    const dump = () => ({ b: Array.from({ length: 64 }, (_, s) => bd[IN(s)]), side, castle, ep: ep < 0 ? -1 : OUT(ep), half });

    function attacked(q, by) { // can `by` take something on this square?
      let t = q - 15 * by; if (!(t & 0x88) && bd[t] === by) return true;
      t = q - 17 * by; if (!(t & 0x88) && bd[t] === by) return true;
      for (let i = 0; i < 8; i++) { t = q + KNIGHT[i]; if (!(t & 0x88) && bd[t] === 2 * by) return true; }
      for (let i = 0; i < 8; i++) {
        const d = ALL[i]; t = q + d; if (t & 0x88) continue; if (bd[t] === 6 * by) return true;
        while (!(t & 0x88)) { const p = bd[t]; if (p) { if (p === 5 * by || p === (i < 4 ? 4 : 3) * by) return true; break; } t += d; }
      }
      return false;
    }
    const checked = who => attacked(where[who > 0 ? 0 : 16], -who);

    // Every move, without asking whether it leaves the king in check. They go in `mv` from `n`, and the end comes back.
    const mv = new Int32Array(1 << 15), rank = new Int32Array(1 << 15);
    function gen(n, taking) {
      const from = side > 0 ? 0 : 16;
      for (let k = from; k < from + 16; k++) {
        const f = where[k]; if (f < 0) continue; const p = bd[f] * side;
        if (p === 1) {
          const up = 16 * side, last = (f >> 4) === (side > 0 ? 6 : 1); let t = f + up;
          for (let i = -1; i < 2; i += 2) {
            const c = t + i; if (c & 0x88) continue;
            if (bd[c] * side < 0) { if (last) for (let x = 5; x > 1; x--) mv[n++] = f | c << 7 | x << 14; else mv[n++] = f | c << 7; } else if (c === ep) mv[n++] = f | c << 7 | EP;
          }
          if (!bd[t]) {
            if (last) { mv[n++] = f | t << 7 | 5 << 14; if (!taking) for (let x = 4; x > 1; x--) mv[n++] = f | t << 7 | x << 14; }
            else if (!taking) { mv[n++] = f | t << 7; if ((f >> 4) === (side > 0 ? 1 : 6) && !bd[t + up]) mv[n++] = f | (t + up) << 7; }
          }
        } else if (p === 2 || p === 6) {
          const way = p === 2 ? KNIGHT : ALL;
          for (let i = 0; i < 8; i++) { const t = f + way[i]; if (t & 0x88) continue; const c = bd[t] * side; if (c < 0 || !c && !taking) mv[n++] = f | t << 7; }
          if (p === 6 && !taking) {
            const c = side > 0 ? castle : castle >> 2;
            if (c & 1 && !bd[f + 1] && !bd[f + 2] && !attacked(f, -side) && !attacked(f + 1, -side)) mv[n++] = f | (f + 2) << 7 | CASTLE;
            if (c & 2 && !bd[f - 1] && !bd[f - 2] && !bd[f - 3] && !attacked(f, -side) && !attacked(f - 1, -side)) mv[n++] = f | (f - 2) << 7 | CASTLE;
          }
        } else for (let i = p === 3 ? 4 : 0, e = p === 4 ? 4 : 8; i < e; i++) {
          const d = ALL[i]; for (let t = f + d; !(t & 0x88); t += d) { const c = bd[t] * side; if (c > 0) break; if (c || !taking) mv[n++] = f | t << 7; if (c) break; }
        }
      }
      return n;
    }
    const MOST = 1200, uTook = new Int8Array(MOST), uSlot = new Int8Array(MOST), uCastle = new Int8Array(MOST), uEp = new Int16Array(MOST), uHalf = new Int16Array(MOST), uA = new Int32Array(MOST), uB = new Int32Array(MOST), uMg = new Int32Array(MOST), uEg = new Int32Array(MOST), uPhase = new Int16Array(MOST);
    function make(m) { // false if it would leave the king in check, when it still has to be unmade
      const f = m & 127, t = m >> 7 & 127, now = m >> 14 & 7, p = bd[f], at = m & EP ? t - 16 * side : t, c = bd[at];
      uTook[sp] = c; uCastle[sp] = castle; uEp[sp] = ep; uHalf[sp] = half; uA[sp] = ha; uB[sp] = hb; uMg[sp] = mg; uEg[sp] = eg; uPhase[sp] = phase;
      if (c) { uSlot[sp] = slot[at]; where[slot[at]] = -1; lift(at, c); }
      sp++; lift(f, p); lay(t, now ? now * side : p); where[slot[t] = slot[f]] = t;
      if (m & CASTLE) { const a = t > f ? f + 3 : f - 4, b = t > f ? f + 1 : f - 1, r = bd[a]; lift(a, r); lay(b, r); where[slot[b] = slot[a]] = b; }
      if (ep >= 0) { ha ^= EA[ep & 7]; hb ^= EB[ep & 7]; ep = -1; }
      half = c || p === side ? 0 : half + 1;
      if (p === side && (t - f === 32 || f - t === 32) && (!(t + 1 & 0x88) && bd[t + 1] === -side || !(t - 1 & 0x88) && bd[t - 1] === -side)) { ep = (f + t) >> 1; ha ^= EA[ep & 7]; hb ^= EB[ep & 7]; }
      const k = castle & KEEPS[f] & KEEPS[t]; if (k !== castle) { ha ^= CA[castle] ^ CA[k]; hb ^= CB[castle] ^ CB[k]; castle = k; }
      ha ^= TURN_A; hb ^= TURN_B; side = -side;
      return !attacked(where[side > 0 ? 16 : 0], side);
    }
    function unmake(m) {
      const f = m & 127, t = m >> 7 & 127; side = -side; sp--;
      const p = m >> 14 & 7 ? side : bd[t]; bd[t] = 0; bd[f] = p; where[slot[f] = slot[t]] = f;
      if (m & CASTLE) { const a = t > f ? f + 3 : f - 4, b = t > f ? f + 1 : f - 1; bd[a] = bd[b]; bd[b] = 0; where[slot[a] = slot[b]] = a; }
      const c = uTook[sp]; if (c) { const at = m & EP ? t - 16 * side : t; bd[at] = c; where[slot[at] = uSlot[sp]] = at; }
      castle = uCastle[sp]; ep = uEp[sp]; half = uHalf[sp]; ha = uA[sp]; hb = uB[sp]; mg = uMg[sp]; eg = uEg[sp]; phase = uPhase[sp];
    }
    const skip = () => { uEp[sp] = ep; uA[sp] = ha; uB[sp] = hb; uHalf[sp++] = half; if (ep >= 0) { ha ^= EA[ep & 7]; hb ^= EB[ep & 7]; ep = -1; } half++; ha ^= TURN_A; hb ^= TURN_B; side = -side; };
    const unskip = () => { sp--; side = -side; ep = uEp[sp]; ha = uA[sp]; hb = uB[sp]; half = uHalf[sp]; };

    // ---- for the game ----
    // A move: { from, to, kind, took: the kind of piece taken, at: where it stood, becomes: for a pawn at the far end, rook: [from, to] when castling, code }.
    function moves(pos, any = false) { // `any` includes moves that aren't allowed because of the king, with ok: false
      load(pos); const list = [], n = gen(0, false);
      for (let i = 0; i < n; i++) {
        const m = mv[i], ok = make(m); unmake(m); if (!ok && !any) continue;
        const f = OUT(m & 127), t = OUT(m >> 7 & 127), at = m & EP ? t - 8 * side : t;
        list.push({ from: f, to: t, kind: Math.abs(pos.b[f]), took: Math.abs(pos.b[at]), at, becomes: m >> 14 & 7, rook: m & CASTLE ? t > f ? [f + 3, f + 1] : [f - 4, f - 1] : null, code: m, ok });
      }
      return list;
    }
    const play = (pos, m) => { load(pos); make(m.code); return dump(); };
    const inCheck = pos => { load(pos); return checked(side); };
    const keyOf = pos => pos.b.map(p => String.fromCharCode(71 + p)).join('') + (pos.side > 0 ? 'l' : 'd') + pos.castle.toString(16) + (pos.ep < 0 ? '' : nameOf(pos.ep));
    function tooFew(pos) { // neither side could ever get checkmate: just kings, or one knight or bishop, or bishops that all keep to one colour
      const rest = pos.b.map((p, s) => [Math.abs(p), s]).filter(([k]) => k && k !== 6);
      return rest.length < 2 && rest.every(([k]) => k === 2 || k === 3) || rest.every(([k, s]) => k === 3 && (rowOf(s) + colOf(s)) % 2 === (rowOf(rest[0][1]) + colOf(rest[0][1])) % 2);
    }

    // ---- how good a position is ----
    const lows = new Int8Array(20), highs = new Int8Array(20), many = new Int8Array(20); // light's pawns on each file from 1 to 8, and dark's from 11: the nearest the near side, the furthest, and how many
    const far = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
    const FREE_M = [0, 2, 4, 14, 32, 62, 100, 0], FREE_E = [0, 10, 16, 34, 64, 110, 175, 0], DANGER = [0, 0, 3, 8, 16, 27, 42, 60, 80, 102, 126, 152, 180, 208, 236, 264, 290, 316, 340, 362, 382, 400];
    let pawns = 0;
    function shape(s) { // the pawns and king of one side: adds to pm and pe
      let m = 0, e = 0; const from = s > 0 ? 0 : 16, own = s > 0 ? 1 : 11, foe = 12 - own, king = where[from], kf = king & 7, kr = s > 0 ? king >> 4 : 7 - (king >> 4);
      for (let k = from + 1; k < from + 16; k++) {
        const q = where[k]; if (q < 0 || bd[q] !== s) continue;
        const f = q & 7, r = s > 0 ? q >> 4 : 7 - (q >> 4), i = own + f, j = foe + f;
        if (many[i] > 1) { m -= 5; e -= 11; }
        if (!many[i - 1] && !many[i + 1]) { m -= 11; e -= 13; }
        else if (!(q - 15 * s & 0x88) && bd[q - 15 * s] === s || !(q - 17 * s & 0x88) && bd[q - 17 * s] === s) { m += 7 + r; e += 5 + r; }
        // Nothing can stop it but pieces: no enemy pawns ahead on its own file or either side. Rows are counted from light's side.
        const row = q >> 4, clear = s > 0 ? highs[j] <= row && highs[j - 1] <= row && highs[j + 1] <= row : lows[j] >= row && lows[j - 1] >= row && lows[j + 1] >= row;
        if (clear) {
          let b = FREE_E[r]; m += FREE_M[r]; const next = q + 16 * s; if (bd[next]) b *= 0.6;
          if (r > 2) b += (far(where[16 - from], next) * 5 - far(king, next) * 3) * (r - 2); e += b;
        }
      }
      if (kr < 3) for (let f = Math.max(0, kf - 1); f < Math.min(8, kf + 2); f++) { // pawns in front of the king
        let d = 3; for (let x = 1; x < 3; x++) { const q = king - kf + f + 16 * s * x; if (!(q & 0x88) && bd[q] === s) { d = x - 1; break; } }
        m -= [0, 7, 0, 20][d] + (many[foe + f] ? 0 : 8);
      }
      pm += m * s; pe += e * s;
    }
    let pm = 0, pe = 0;
    function judge() { // for the side whose turn it is
      many.fill(0); lows.fill(9); highs.fill(-1); pawns = 0; let lb = 0, db = 0, lm = 0, dm = 0; pm = mg; pe = eg;
      for (let k = 0; k < 32; k++) {
        const q = where[k]; if (q < 0) continue; const p = bd[q];
        if (p === 1 || p === -1) { const i = (p > 0 ? 1 : 11) + (q & 7), r = q >> 4; many[i]++; if (r < lows[i]) lows[i] = r; if (r > highs[i]) highs[i] = r; pawns += p > 0 ? 1 : 100; }
        else if (p === 3) lb++; else if (p === -3) db++; if (k < 16) lm++; else dm++;
      }
      if (lb > 1) { pm += 26; pe += 42; } if (db > 1) { pm -= 26; pe -= 42; }
      shape(1); shape(-1);
      for (let s = 1; s > -2; s -= 2) {
        const from = s > 0 ? 0 : 16, foe = where[16 - from], own = s > 0 ? 1 : 11; let hits = 0, how = 0, m = 0, e = 0;
        for (let k = from + 1; k < from + 16; k++) {
          const q = where[k]; if (q < 0) continue; const p = bd[q] * s; if (p === 1) continue; let n = 0, near = 0;
          if (p === 2) { for (let i = 0; i < 8; i++) { const t = q + KNIGHT[i]; if (t & 0x88) continue; if (bd[t] * s <= 0) { if (!(!(t + 15 * s & 0x88) && bd[t + 15 * s] === -s || !(t + 17 * s & 0x88) && bd[t + 17 * s] === -s)) n++; } if (far(t, foe) < 2) near++; } m += (n - 4) * 4; e += (n - 4) * 4; }
          else {
            for (let i = p === 3 ? 4 : 0, z = p === 4 ? 4 : 8; i < z; i++) { const d = ALL[i]; for (let t = q + d; !(t & 0x88); t += d) { if (far(t, foe) < 2) near++; const c = bd[t] * s; if (c <= 0) n++; if (c && !(c === 5 || c === 4 && p !== 3)) break; } }
            if (p === 3) { m += (n - 6) * 5; e += (n - 6) * 5; } else if (p === 5) { m += (n - 12); e += (n - 12) * 2; }
            else { m += (n - 7) * 2; e += (n - 7) * 4; const i = own + (q & 7); if (!many[i]) { m += many[12 - own + (q & 7)] ? 12 : 26; e += 8; } }
          }
          if (near) { how++; hits += near > 3 ? 3 : near; if (p > 3) hits += p - 3; }
        }
        if (how > 1) m += DANGER[Math.min(21, hits + how - 1)];
        pm += m * s; pe += e * s;
      }
      const t = phase > 24 ? 24 : phase; let v = (pm * t + pe * (24 - t)) / 24;
      const up = v > 0 ? 1 : -1, strong = up > 0 ? pawns % 100 : Math.floor(pawns / 100), weak = up > 0 ? dm : lm, force = up > 0 ? lm : dm;
      if (weak === 1) { // a lone king is pushed to the edge, or with a bishop and knight to a corner of the bishop's colour
        const w = where[up > 0 ? 16 : 0], s = where[up > 0 ? 0 : 16], f = w & 7, r = w >> 4; let push = (Math.abs(f * 2 - 7) + Math.abs(r * 2 - 7)) * 7 + (14 - far(w, s) * 2) * 5;
        if (!strong && force === 3 && (up > 0 ? lb : db) === 1 && phase === 2) { let c = 0; for (let k = up > 0 ? 0 : 16, z = k + 16; k < z; k++) { const q = where[k]; if (q >= 0 && bd[q] === 3 * up) c = (q >> 4) + (q & 7) & 1; } push += (7 - (c ? Math.min(Math.max(f, 7 - r), Math.max(7 - f, r)) : Math.min(Math.max(f, r), Math.max(7 - f, 7 - r)))) * 22; }
        v += up * push;
      }
      if (!strong) { // without pawns it takes about a rook more to win
        const more = up * (eg - (pawns % 100 - Math.floor(pawns / 100)) * 108); if (more < 420 && weak < 4) v *= 0.22; else if (force === 3 && !phase) v = 0;
      }
      v = v * (220 - half) / 220; return Math.round(v * side) + 9;
    }

    // ---- computer players ----
    const SIZE = 1 << 20, tKey = new Int32Array(SIZE), tMove = new Int32Array(SIZE), tVal = new Int16Array(SIZE), tDepth = new Int8Array(SIZE), tKind = new Uint8Array(SIZE);
    const MATE = 30000, SURE = 29000, killers = new Int32Array(256), liked = new Int32Array(13 * 128), replies = new Int32Array(13 * 128);
    const LATER = Array.from({ length: 64 }, (_, d) => Array.from({ length: 64 }, (_, n) => d < 3 || n < 3 ? 0 : Math.floor(0.6 + Math.log(d) * Math.log(n) / 2.1)));
    let past = new Int32Array(0), nodes = 0, stopAt = 0, stopped = false, calm = true;

    const again = () => { // has this position been here before, since the last capture or pawn move?
      for (let i = sp - 2, n = half - 2; n >= 0; i--, n--) { if (i < 0) { for (let k = past.length - 1; k >= 0; k--) if (past[k] === ha) return true; return false; } if (uA[i] === ha && uB[i] === hb) return true; }
      return false;
    };
    function settle(alpha, beta, n, deep) { // plays out the captures, so a position isn't judged halfway through an exchange
      if ((++nodes & 2047) === 0 && performance.now() > stopAt) stopped = true; if (stopped) return 0;
      const v = judge(); if (v >= beta || deep > 24) return v; if (v > alpha) alpha = v; let best = v;
      const end = gen(n, true);
      for (let i = n; i < end; i++) { const m = mv[i]; rank[i] = VALUE[Math.abs(bd[m >> 7 & 127])] * 16 - VALUE[Math.abs(bd[m & 127])] + (m >> 14 & 7) * 9000; }
      for (let i = n; i < end; i++) {
        let k = i; for (let j = i + 1; j < end; j++) if (rank[j] > rank[k]) k = j; const m = mv[k]; mv[k] = mv[i]; rank[k] = rank[i];
        const t = m >> 7 & 127, win = VALUE[Math.abs(bd[t])], cost = VALUE[Math.abs(bd[m & 127])];
        if (!(m >> 14 & 7)) {
          if (v + win + 180 < alpha) continue;
          if (cost > win + 60 && (!(t + 15 * side & 0x88) && bd[t + 15 * side] === -side || !(t + 17 * side & 0x88) && bd[t + 17 * side] === -side)) continue; // a pawn guards it
        }
        const ok = make(m); let w = 0; if (ok) w = -settle(-beta, -alpha, end, deep + 1); unmake(m); if (!ok) continue; if (stopped) return 0;
        if (w > best) { best = w; if (w > alpha) { alpha = w; if (w >= beta) break; } }
      }
      return best;
    }
    function search(depth, alpha, beta, ply, n, skipped, last) {
      const inC = checked(side); if (inC) depth++;
      if (depth <= 0) return calm ? settle(alpha, beta, n, 0) : judge();
      if ((++nodes & 2047) === 0 && performance.now() > stopAt) stopped = true; if (stopped) return 0;
      if (half > 99 || again()) return 0; if (ply > 90) return judge();
      if (alpha < ply - MATE) alpha = ply - MATE; if (beta > MATE - ply - 1) beta = MATE - ply - 1; if (alpha >= beta) return alpha;
      const at = ha & (SIZE - 1), known = tKey[at] === hb && tKind[at] > 0, wide = beta - alpha > 1, first = known ? tMove[at] : 0;
      if (known && tDepth[at] >= depth && !wide) {
        let v = tVal[at]; if (v > SURE) v -= ply; else if (v < -SURE) v += ply; const kind = tKind[at]; if (kind === 3 || kind === 1 && v >= beta || kind === 2 && v <= alpha) return v;
      }
      const now = inC ? 0 : judge(), rich = phase > 0 && (side > 0 ? where.subarray(1, 16) : where.subarray(17, 32)).some(q => q >= 0 && bd[q] !== side);
      if (!wide && !inC && Math.abs(beta) < SURE) {
        if (depth < 6 && now - 85 * depth >= beta) return now; // so far ahead that nothing this close will change it
        if (depth > 2 && !skipped && rich && now >= beta) { // still ahead even after missing a turn
          skip(); const v = -search(depth - 3 - (depth >> 2), -beta, -beta + 1, ply + 1, n, true, 0); unskip(); if (stopped) return 0; if (v >= beta) return v > SURE ? beta : v;
        }
      }
      const end = gen(n, false), k1 = killers[ply * 2], k2 = killers[ply * 2 + 1], reply = last ? replies[(bd[last >> 7 & 127] + 6) * 128 + (last >> 7 & 127)] : 0;
      for (let i = n; i < end; i++) {
        const m = mv[i], c = bd[m >> 7 & 127], p = bd[m & 127];
        rank[i] = m === first ? 2e9 : c || m & EP || m >> 14 & 7 ? 1e9 + VALUE[c < 0 ? -c : c] * 16 - VALUE[p < 0 ? -p : p] + (m >> 14 & 7) * 9000 : m === k1 ? 9e8 : m === k2 ? 8e8 : m === reply ? 7e8 : liked[(p + 6) * 128 + (m >> 7 & 127)];
      }
      const a0 = alpha; let best = -MATE * 2, pick = 0, tried = 0;
      for (let i = n; i < end; i++) {
        let k = i; for (let j = i + 1; j < end; j++) if (rank[j] > rank[k]) k = j; const m = mv[k], r = rank[k]; mv[k] = mv[i]; rank[k] = rank[i]; mv[i] = m;
        const quiet = r < 1e9, piece = bd[m & 127];
        if (quiet && tried && !inC && !wide && best > -SURE && (depth < 4 && now + 90 + 110 * depth <= alpha || depth < 5 && tried > 4 + depth * depth * 2)) continue; // can't make up the difference
        if (!make(m)) { unmake(m); continue; }
        tried++; let v;
        if (tried === 1) v = -search(depth - 1, -beta, -alpha, ply + 1, end, false, m);
        else {
          let less = quiet && !inC ? LATER[depth > 63 ? 63 : depth][tried > 63 ? 63 : tried] : 0; if (less && (wide || r > 6e8)) less--; if (less > depth - 2) less = Math.max(0, depth - 2);
          v = -search(depth - 1 - less, -alpha - 1, -alpha, ply + 1, end, false, m);
          if (v > alpha && less) v = -search(depth - 1, -alpha - 1, -alpha, ply + 1, end, false, m);
          if (v > alpha && v < beta) v = -search(depth - 1, -beta, -alpha, ply + 1, end, false, m);
        }
        unmake(m); if (stopped) return 0;
        if (v > best) { best = v; pick = m; if (v > alpha) alpha = v; }
        if (alpha >= beta) {
          if (quiet) {
            if (m !== k1) { killers[ply * 2 + 1] = k1; killers[ply * 2] = m; }
            liked[(piece + 6) * 128 + (m >> 7 & 127)] += depth * depth; if (last) replies[(bd[last >> 7 & 127] + 6) * 128 + (last >> 7 & 127)] = m;
            for (let j = n; j < i; j++) { const o = mv[j]; if (!bd[o >> 7 & 127]) liked[(bd[o & 127] + 6) * 128 + (o >> 7 & 127)] -= depth * depth >> 1; }
          }
          break;
        }
      }
      if (!tried) return inC ? ply - MATE : 0;
      tKey[at] = hb; tMove[at] = pick; tVal[at] = best > SURE ? best + ply : best < -SURE ? best - ply : best; tDepth[at] = Math.min(depth, 120); tKind[at] = best >= beta ? 1 : best <= a0 ? 2 : 3;
      return best;
    }

    // Well-known ways to start a game.
    const OPENINGS = `e2e4e7e5g1f3b8c6f1b5a7a6b5a4g8f6e1g1f8e7f1e1b7b5a4b3d7d6c2c3e8g8h2h3|e2e4e7e5g1f3b8c6f1b5g8f6e1g1f6e4d2d4e4d6b5c6d7c6d4e5d6f5|e2e4e7e5g1f3b8c6f1c4f8c5c2c3g8f6d2d3d7d6e1g1a7a6|e2e4e7e5g1f3b8c6f1c4g8f6d2d3f8e7e1g1e8g8f1e1d7d6|e2e4e7e5g1f3b8c6d2d4e5d4f3d4g8f6b1c3f8b4d4c6b7c6f1d3d7d5|e2e4e7e5g1f3g8f6f3e5d7d6e5f3f6e4d2d4d6d5f1d3b8c6e1g1f8e7|e2e4e7e5b1c3g8f6g1f3b8c6f1b5f8b4e1g1e8g8d2d3d7d6|e2e4e7e5g1f3d7d6d2d4e5d4f3d4g8f6b1c3f8e7
|e2e4c7c5g1f3d7d6d2d4c5d4f3d4g8f6b1c3a7a6c1e3e7e5d4b3c8e6|e2e4c7c5g1f3b8c6d2d4c5d4f3d4g8f6b1c3d7d6c1g5e7e6d1d2a7a6|e2e4c7c5g1f3e7e6d2d4c5d4f3d4a7a6f1d3g8f6e1g1d8c7|e2e4c7c5g1f3d7d6d2d4c5d4f3d4g8f6b1c3g7g6c1e3f8g7f2f3e8g8d1d2b8c6|e2e4c7c5b1c3b8c6g2g3g7g6f1g2f8g7d2d3d7d6|e2e4c7c5c2c3g8f6e4e5f6d5d2d4c5d4g1f3b8c6c3d4d7d6
|e2e4e7e6d2d4d7d5b1c3g8f6c1g5f8e7e4e5f6d7g5e7d8e7f2f4e8g8|e2e4e7e6d2d4d7d5e4e5c7c5c2c3b8c6g1f3d8b6a2a3c5c4|e2e4e7e6d2d4d7d5b1d2g8f6e4e5f6d7f1d3c7c5c2c3b8c6|e2e4c7c6d2d4d7d5b1c3d5e4c3e4c8f5e4g3f5g6h2h4h7h6g1f3b8d7|e2e4c7c6d2d4d7d5e4e5c8f5g1f3e7e6f1e2c6c5|e2e4d7d5e4d5d8d5b1c3d5a5d2d4g8f6g1f3c8f5|e2e4g7g6d2d4f8g7b1c3d7d6g1f3g8f6f1e2e8g8e1g1
|d2d4d7d5c2c4e7e6b1c3g8f6c1g5f8e7e2e3e8g8g1f3h7h6g5h4b7b6|d2d4d7d5c2c4c7c6g1f3g8f6b1c3d5c4a2a4c8f5e2e3e7e6f1c4f8b4|d2d4d7d5c2c4d5c4g1f3g8f6e2e3e7e6f1c4c7c5e1g1a7a6|d2d4d7d5c2c4c7c6g1f3g8f6e2e3c8f5b1c3e7e6f3h4f5g6|d2d4g8f6c2c4e7e6b1c3f8b4e2e3e8g8f1d3d7d5g1f3c7c5e1g1|d2d4g8f6c2c4e7e6g1f3b7b6g2g3c8b7f1g2f8e7e1g1e8g8|d2d4g8f6c2c4g7g6b1c3f8g7e2e4d7d6g1f3e8g8f1e2e7e5e1g1b8c6|d2d4g8f6c2c4g7g6b1c3d7d5c4d5f6d5e2e4d5c3b2c3f8g7f1c4c7c5|d2d4g8f6g1f3e7e6c1f4d7d5e2e3c7c5c2c3b8c6b1d2f8d6|d2d4d7d5g1f3g8f6c1f4c7c5e2e3b8c6c2c3e7e6b1d2|d2d4f7f5g2g3g8f6f1g2e7e6g1f3f8e7e1g1e8g8
|c2c4e7e5b1c3g8f6g1f3b8c6g2g3d7d5c4d5f6d5f1g2d5b6|c2c4g8f6b1c3e7e6g1f3d7d5d2d4f8e7|c2c4c7c5g1f3g8f6b1c3b8c6g2g3g7g6f1g2f8g7|g1f3d7d5g2g3g8f6f1g2c7c6e1g1c8g4d2d3b8d7|g1f3g8f6c2c4g7g6g2g3f8g7f1g2e8g8e1g1d7d6d2d4`.replace(/\s/g, '').split('|');
    const atName = s => 'abcdefgh'.indexOf(s[0]) + (s[1] - 1) * 8;
    let book = null; // what can come next from each position
    function bookMoves(pos, limit) {
      if (!book) {
        book = {}; for (const line of OPENINGS) { let p = start(); for (let i = 0; i < line.length; i += 4) { const f = atName(line.slice(i, i + 2)), t = atName(line.slice(i + 2, i + 4)), m = moves(p).find(x => x.from === f && x.to === t); if (!m) break; (book[keyOf(p)] ??= []).push([m.code, i / 4]); p = play(p, m); } }
      }
      return (book[keyOf(pos)] || []).filter(x => x[1] < limit).map(x => x[0]);
    }

    // `slack` is how far, in hundredths of a pawn, a level can misjudge a move; `slip` how often it doesn't look at all;
    // `rash` levels stop looking halfway through an exchange; `book` is how many moves of an opening they know.
    const LEVELS = {
      1: { depth: 1, slack: 190, slip: 0.42, rash: true }, 2: { depth: 1, slack: 120, slip: 0.20, rash: true }, 3: { depth: 1, slack: 110, slip: 0.14, book: 2 }, 4: { depth: 1, slack: 60, slip: 0.05, book: 3 }, 5: { depth: 2, slack: 45, slip: 0.01, book: 5 },
      6: { depth: 3, slack: 28, book: 8 }, 7: { depth: 4, slack: 18, book: 12 }, 8: { depth: 6, slack: 12, book: 16 }, 9: { depth: 8, slack: 6, book: 20 }, 10: { depth: 60, slack: 0, book: 40, ms: 6000 },
    };
    // `seen` lists the positions since the last capture or pawn move, so that a computer that's ahead doesn't go round in circles.
    function think(pos, level, seen = [], ms) {
      const list = moves(pos).map(m => m.code), L = LEVELS[level], begun = performance.now(), most = ms || L.ms || 4000; if (!list.length) return null;
      const give = (code, score, depth) => ({ move: moves(pos).find(m => m.code === code), score, depth, nodes });
      nodes = 0; const known = L.book ? bookMoves(pos, L.book) : []; if (known.length) return give(known[Math.floor(Math.random() * known.length)], 0, 0);
      if (L.slip && Math.random() < L.slip) return give(list[Math.floor(Math.random() * list.length)], 0, 0);
      tKind.fill(0); killers.fill(0); liked.fill(0); replies.fill(0); stopped = false; calm = !L.rash; stopAt = begun + most;
      past = Int32Array.from(seen, p => { load(p); return ha; }); load(pos); past = past.filter(h => h !== ha);
      let order = list.map(m => ({ m, v: 0 })), depth = 0;
      for (let d = 1; d <= L.depth; d++) {
        let alpha = -MATE * 2; const now = [];
        for (const { m } of order) {
          make(m); const low = Math.max(-MATE * 2, alpha - L.slack * 2 - 1); // exact for anything near the best
          let v = now.length ? -search(d - 1, -low - 1, -low, 1, 0, false, m) : low + 1; if (v > low && !stopped) v = -search(d - 1, -MATE * 2, -low, 1, 0, false, m);
          unmake(m); if (stopped) break;
          if (!now.length && d > 4 && v < order[0].v - 30) stopAt = Math.max(stopAt, begun + most * 1.7); // the best move has gone wrong, so there's more to think about
          now.push({ m, v }); alpha = Math.max(alpha, v);
        }
        if (stopped && now.length < order.length) { if (now.length) order = [...now.sort((x, y) => y.v - x.v), ...order.filter(o => !now.some(n => n.m === o.m)).map(o => ({ m: o.m, v: -Infinity }))]; break; } // out of time
        order = now.sort((x, y) => y.v - x.v); depth = d;
        if (Math.abs(order[0].v) > SURE && d >= MATE - Math.abs(order[0].v) || list.length === 1 && d > 4 || performance.now() - begun > most * 0.55) break;
      }
      const best = order[0].v; let choice = order[0], top = -Infinity;
      if (Math.abs(best) < SURE && L.slack) for (const o of order) { if (o.v < best - L.slack * 2) continue; const v = o.v + (Math.random() - 0.5) * 2 * L.slack; if (v > top) { top = v; choice = o; } }
      return give(choice.m, best, depth);
    }
    return { LIGHT, DARK, rowOf, colOf, nameOf, start, moves, play, inCheck, keyOf, tooFew, think, LEVELS, OPENINGS };
  };
  return Thinking(engine);
})();
