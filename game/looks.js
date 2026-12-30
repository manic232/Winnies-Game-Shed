// The choices in Table style. `id` numbers match the materials in table3d.js.
// Every game, including any added later, picks from the same lists: `solid` for tables, trays, frames and plain boards, `board`
// for chequered ones, `felts` for anything covered in felt, and `pieces` for what you play with. So whatever one game offers, they all do.
const LOOKS = (() => {
  const solid = { // all of them wood. `hex` is for little pictures
    oak: { name: 'Oak', hex: '#a8713f', id: 0, sound: 'wood' },
    walnut: { name: 'Walnut', hex: '#5c4030', id: 1, sound: 'wood' },
    mahogany: { name: 'Mahogany', hex: '#74381f', id: 3, sound: 'wood' },
    pine: { name: 'Pine', hex: '#d6a965', id: 2, sound: 'wood' },
    maple: { name: 'Maple', hex: '#dcc293', id: 13, sound: 'wood' },
    ebony: { name: 'Ebony', hex: '#2c2522', id: 4, sound: 'wood' },
  };
  const steel = { name: 'Steel', hex: '#b4b8bf', id: 7, sound: 'metal' }; // only for what's usually grey metal: the barrels of the darts, and warships
  // What the barrels of darts are really made of, and coated with. `rgb` is how each differs from steel.
  const metals = {
    steel,
    tungsten: { name: 'Tungsten', hex: '#86827a', id: 7, rgb: [0.52, 0.49, 0.44], sound: 'metal' },
    copper: { name: 'Copper', hex: '#c07a50', id: 7, rgb: [1.25, 0.58, 0.32], sound: 'metal' },
    blacktitanium: { name: 'Black titanium', hex: '#34343a', id: 7, rgb: [0.11, 0.11, 0.125], sound: 'metal' },
    goldtitanium: { name: 'Gold titanium', hex: '#d8ae48', id: 7, rgb: [1.55, 1.02, 0.30], sound: 'metal' },
    bluetitanium: { name: 'Blue titanium', hex: '#3d66b4', id: 7, rgb: [0.14, 0.34, 1.10], sound: 'metal' },
  };
  const felts = { // linear colour
    green: { name: 'Green', rgb: [0.012, 0.150, 0.085] },
    blue: { name: 'Blue', rgb: [0.012, 0.065, 0.270] },
    teal: { name: 'Teal', rgb: [0.008, 0.120, 0.160] },
    purple: { name: 'Purple', rgb: [0.090, 0.022, 0.230] },
    red: { name: 'Red', rgb: [0.250, 0.013, 0.020] },
    pink: { name: 'Pink', rgb: [0.420, 0.060, 0.170] },
    grey: { name: 'Grey', rgb: [0.120, 0.125, 0.138] },
    black: { name: 'Black', rgb: [0.014, 0.015, 0.018] },
  };
  const pieces = { // the same for both sides
    white: { name: 'White', hex: '#efeeea', id: 20, rgb: [0.74, 0.73, 0.70], clear: 0.06, sound: 'dice' },
    ivory: { name: 'Ivory', hex: '#ecdcb4', id: 20, rgb: [0.70, 0.58, 0.36], clear: 0.08, sound: 'dice' },
    yellow: { name: 'Yellow', hex: '#eab02a', id: 20, rgb: [0.72, 0.38, 0.020], clear: 0.20, sound: 'dice' },
    red: { name: 'Red', hex: '#bc151e', id: 20, rgb: [0.42, 0.010, 0.016], clear: 0.35, sound: 'dice' },
    green: { name: 'Green', hex: '#17794a', id: 20, rgb: [0.010, 0.150, 0.055], clear: 0.35, sound: 'dice' },
    blue: { name: 'Blue', hex: '#1d4cc0', id: 20, rgb: [0.012, 0.060, 0.42], clear: 0.35, sound: 'dice' },
    black: { name: 'Black', hex: '#26262b', id: 20, rgb: [0.012, 0.012, 0.015], clear: 0.25, sound: 'dice' },
    ...solid,
  };
  const black = [0.012, 0.012, 0.013], pale = [0.50, 0.40, 0.25]; // lines on the board
  // The whole of Reversi's board is one material, with lines that stand out on it.
  const lines = { oak: black, walnut: pale, mahogany: pale, pine: [0.060, 0.026, 0.012], maple: [0.060, 0.026, 0.012], ebony: pale };
  // Draughts and chess boards. `ids` are the light and dark squares; 20 is printed, 21 is printed on a board that folds.
  const board = {
    maple: { name: 'Maple and walnut', ids: [13, 1], sound: 'wood' },
    pine: { name: 'Pine and mahogany', ids: [2, 3], sound: 'wood' },
    ebony: { name: 'Maple and ebony', ids: [13, 4], sound: 'wood' },
    oak: { name: 'Oak and walnut', ids: [0, 1], sound: 'wood' },
    oakebony: { name: 'Oak and ebony', ids: [0, 4], sound: 'wood' },
    black: { name: 'Cream and black', ids: [20, 20], ink: [[0.64, 0.58, 0.44], [0.018, 0.017, 0.019]], sound: 'place' },
    green: { name: 'Cream and green', ids: [20, 20], ink: [[0.64, 0.57, 0.40], [0.022, 0.100, 0.050]], sound: 'place' },
    blue: { name: 'Cream and blue', ids: [20, 20], ink: [[0.64, 0.59, 0.46], [0.022, 0.058, 0.170]], sound: 'place' },
    brown: { name: 'Cream and brown', ids: [20, 20], ink: [[0.64, 0.55, 0.37], [0.090, 0.038, 0.018]], sound: 'place' },
    red: { name: 'Folding red and black', ids: [21, 21], ink: [[0.27, 0.014, 0.012], [0.017, 0.016, 0.017]], sound: 'place' },
  };
  const cloths = Object.fromEntries(Object.entries(felts).map(([k, x]) => [k, { name: `${x.name} cloth`, id: 22, rgb: x.rgb, sound: 'felt' }]));
  // Card backs and flights are only printed, so they go by their colours, and there are a few greys that nothing else has.
  const COLOURS = { oak: 'Tan', walnut: 'Brown', mahogany: 'Rusty brown', pine: 'Gold', maple: 'Cream', ebony: 'Dark brown' }, GREYS = { marble: ['Light grey', '#e2e1de'], nero: ['Charcoal', '#2d2c31'], granite: ['Warm grey', '#a48d84'], slate: ['Blue-grey', '#58616b'], steel: ['Silver', '#b4b8bf'] };
  const printed = Object.fromEntries([...Object.entries(pieces).map(([k, x]) => [k, { ...x, name: COLOURS[k] || x.name }]), ...Object.entries(GREYS).map(([k, [name, hex]]) => [k, { name, hex }])]);
  const all = {
    felt: felts,
    table: { ...cloths, ...solid }, // one table for every game, and the one in the shed. See CARDTABLE, below
    tablewood: solid, // its edging and legs
    tray: solid,

    // Draughts.
    board, frame: solid, dark: pieces, light: pieces,

    // Reversi. `ids` is what the board is made of, with 22 for felt; `ink` is its colour if it's felt or painted, and the colour of the lines.
    mat: {
      ...Object.fromEntries(Object.entries(felts).map(([k, x]) => [k, { name: `${x.name} felt`, ids: [22, 22], ink: [x.rgb, k === 'black' ? pale : black], sound: 'felt' }])),
      paintgreen: { name: 'Painted green', ids: [20, 20], ink: [[0.020, 0.185, 0.085], black], sound: 'place' },
      paintblue: { name: 'Painted blue', ids: [20, 20], ink: [[0.030, 0.140, 0.300], black], sound: 'place' },
      paintcream: { name: 'Painted cream', ids: [20, 20], ink: [[0.60, 0.52, 0.36], [0.090, 0.038, 0.018]], sound: 'place' },
      ...Object.fromEntries(Object.entries(solid).map(([k, x]) => [k, { name: x.name, ids: [x.id, x.id], ink: [black, lines[k]], sound: x.sound }])),
    },
    edge: solid, darkside: pieces, lightside: pieces,

    // Chess.
    set: { traditional: { name: 'Traditional' }, modern: { name: 'Modern' } },
    chequers: board, surround: solid, darkmen: pieces, lightmen: pieces,

    // 4 In Line. The whole thing's usually plastic, so the grid and its stand come in the plain colours too.
    grid: pieces, stand: pieces, ones: pieces, twos: pieces,

    // Peg Solitaire.
    pegboard: pieces, pegs: pieces,

    // Dominoes.
    bones: pieces, spots: pieces,

    // Backgammon. The lining comes in everything that Reversi's board does, and the points in the same pairs as a draughts board.
    gamrail: solid, gampoints: board, gamfirst: pieces, gamsecond: pieces,

    // Snakes and Ladders. Everyone picks what their own counter's made of, from the same list as those, but not mixed.
    snakeboard: board, snakeframe: solid, serpents: { mixed: { name: 'Mixed', hex: '#17794a', id: 20, rgb: [0.010, 0.150, 0.055], clear: 0.35, sound: 'dice' }, ...pieces }, ladders: { mixed: { name: 'Mixed', hex: '#d6a965', id: 2, sound: 'wood' }, ...pieces }, // mixed: each one's a colour of its own

    // Battle at Sea.
    seaframe: solid, ships: { ...pieces, steel }, hitpegs: pieces, misspegs: pieces,

    // Mahjong.
    mahtiles: pieces, mahbacks: pieces, mahframe: solid,

    // The letter tile game. Its board is printed, on any of the grounds that Reversi's comes in.
    lettiles: pieces, letracks: solid, letframe: solid, letbag: cloths,

    // Darts and Klondike, which are played in the shed. Everyone picks their own flights, from the same list as the card backs or from flags.js.
    dartbarrels: metals, dartframe: solid, klonback: printed, klonpattern: Object.fromEntries(Object.entries(Cards.PATTERNS).map(([k, p]) => [k, { name: p.name }])),
  };
  all.gamfield = all.snaketray = all.seagrid = all.mahfield = all.letfield = all.mat; for (const g of [...Games.all]) if (g.looks) Games.safely(g, () => Object.assign(all, g.looks({ solid, pieces, printed, cloths, board, lined: all.mat }))); return all; // anything that's lined comes in everything that Reversi's board does
})();
const FIRST_LOOK = { felt: 'green', table: 'green', tablewood: 'oak', tray: 'pine', board: 'maple', frame: 'mahogany', dark: 'ebony', light: 'maple', mat: 'maple', edge: 'mahogany', darkside: 'black', lightside: 'ivory', set: 'traditional', chequers: 'maple', surround: 'walnut', darkmen: 'ebony', lightmen: 'maple', grid: 'blue', stand: 'blue', ones: 'red', twos: 'yellow', pegboard: 'maple', pegs: 'red', bones: 'ivory', spots: 'black', gamfield: 'green', gampoints: 'pine', gamrail: 'mahogany', gamfirst: 'ebony', gamsecond: 'maple', snakeboard: 'pine', snakeframe: 'pine', serpents: 'mixed', ladders: 'mixed', snaketray: 'green', seagrid: 'paintblue', seaframe: 'pine', ships: 'steel', hitpegs: 'red', misspegs: 'white', mahtiles: 'ivory', mahbacks: 'oak', mahfield: 'black', mahframe: 'mahogany', lettiles: 'maple', letracks: 'mahogany', letfield: 'paintcream', letframe: 'pine', letbag: 'green', dartbarrels: 'steel', dartframe: 'pine', klonback: 'red', klonpattern: 'rosette', ...Object.assign({}, ...Games.all.map(g => g.first)) };
// Which of them each game uses, in the order they're shown.
const PARTS = Games.each(g => g.parts);
// The card table that everything's played on. Its own measurements go from the middle of its top: how far across and down the middle of its edging is, half how
// wide that is and how rounded its corners are, how high the edging and the playing surface are above the middle of the top, and how high the top
// is off the floor. BACK is how far its middle is from the shed's side wall. K is how many of table3d.js's units (a die is one) go to one of these, and z where its middle is in them.
// Each game's made at whatever size suits it, so K isn't the same for them all: BASE is for a chess board, and OF_REAL how big the others really are beside that. setStage() in table3d.js sees to it.
const CARDTABLE = { hx: 1.085, hz: 0.945, half: 0.065, corner: 0.085, rim: 0.046, cloth: 0.034, TOP: 1.563, BACK: 1.27, BASE: 9.6, K: 9.6, z: 0.35 };
const OF_REAL = { fivedive: 0.55, snakes: 0.80, four: 0.75, sea: 0.72, gammon: 0.78, letters: 0.78, mahjong: 0.64, peg: 0.74, dominoes: 0.78, dots: 0.62 };
