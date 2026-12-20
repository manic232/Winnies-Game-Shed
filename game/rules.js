// Five Dice rules: pure functions, no display code.
const Rules = (() => {
  const UPPER = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
  const LOWER = ['three', 'four', 'full', 'small', 'large', 'fivedive', 'chance'];
  const ALL = [...UPPER, ...LOWER];
  const NAMES = {
    ones: 'Aces', twos: 'Twos', threes: 'Threes', fours: 'Fours', fives: 'Fives', sixes: 'Sixes',
    three: '3 of a kind', four: '4 of a kind', full: 'Full house', small: 'Small straight',
    large: 'Large straight', fivedive: 'Five Dice', chance: 'Chance',
  };
  const HOW = {
    ones: 'Add only aces', twos: 'Add only twos', threes: 'Add only threes',
    fours: 'Add only fours', fives: 'Add only fives', sixes: 'Add only sixes',
    three: 'Add all 5 dice', four: 'Add all 5 dice', full: 'Score 25', small: 'Score 30',
    large: 'Score 40', fivedive: 'Score 50', chance: 'Add all 5 dice',
  };

  const sum = a => a.reduce((x, y) => x + y, 0);
  const counts = dice => {
    const c = [0, 0, 0, 0, 0, 0, 0];
    dice.forEach(d => c[d]++);
    return c;
  };
  const isFive = dice => dice.every(d => d === dice[0]);
  const longestRun = dice => {
    const c = counts(dice);
    let best = 0, run = 0;
    for (let v = 1; v <= 6; v++) { run = c[v] ? run + 1 : 0; best = Math.max(best, run); }
    return best;
  };

  const newCard = () => ({ scores: {}, bonus: 0 });
  const isOpen = (card, cat) => card.scores[cat] === undefined;

  // A Five Dice rolled when the Five Dice box is already filled is a "joker".
  const isJoker = (card, dice) => isFive(dice) && !isOpen(card, 'fivedive');
  // It also earns 100 extra points, but only if that box holds 50 rather than 0.
  const earnsBonus = (card, dice) => isJoker(card, dice) && card.scores.fivedive === 50;

  // Boxes that may be filled with these dice (stricter for an extra five of a kind).
  function legal(card, dice) {
    const open = ALL.filter(c => isOpen(card, c));
    if (!isJoker(card, dice)) return open;
    const own = UPPER[dice[0] - 1];
    if (isOpen(card, own)) return [own];
    const lower = open.filter(c => LOWER.includes(c));
    return lower.length ? lower : open;
  }

  function score(card, cat, dice) {
    const u = UPPER.indexOf(cat);
    if (u >= 0) return (u + 1) * counts(dice)[u + 1];
    const c = counts(dice), top = Math.max(...c), joker = isJoker(card, dice);
    switch (cat) {
      case 'three': return top >= 3 ? sum(dice) : 0;
      case 'four': return top >= 4 ? sum(dice) : 0;
      case 'full': return joker || (c.includes(3) && c.includes(2)) ? 25 : 0;
      case 'small': return joker || longestRun(dice) >= 4 ? 30 : 0;
      case 'large': return joker || longestRun(dice) >= 5 ? 40 : 0;
      case 'fivedive': return isFive(dice) ? 50 : 0;
      case 'chance': return sum(dice);
    }
    throw new Error('Unknown box ' + cat);
  }

  // Returns a new card with the box filled in.
  function apply(card, cat, dice) {
    if (!legal(card, dice).includes(cat)) throw new Error('Box not allowed: ' + cat);
    return {
      scores: { ...card.scores, [cat]: score(card, cat, dice) },
      bonus: card.bonus + (earnsBonus(card, dice) ? 1 : 0),
    };
  }

  function totals(card) {
    const get = list => sum(list.map(c => card.scores[c] || 0));
    const upperSub = get(UPPER);
    const upperBonus = upperSub >= 63 ? 35 : 0;
    const upper = upperSub + upperBonus;
    const fivediveBonus = card.bonus * 100;
    const lower = get(LOWER) + fivediveBonus;
    return { upperSub, upperBonus, upper, fivediveBonus, lower, grand: upper + lower };
  }

  const filled = card => Object.keys(card.scores).length;
  const isDone = card => filled(card) === ALL.length;

  // Fair 1-6 from the system's secure random source (no modulo bias).
  function rollDie() {
    const b = new Uint8Array(1);
    do crypto.getRandomValues(b); while (b[0] >= 252);
    return b[0] % 6 + 1;
  }

  return { UPPER, LOWER, ALL, NAMES, HOW, newCard, isOpen, isFive, isJoker, earnsBonus, legal, score, apply, totals, filled, isDone, rollDie };
})();
