// The choices in Table style. `id` numbers match the materials in table3d.js.
// Tables and trays share the same woods, stones and metals, so they can be matched.
const LOOKS = (() => {
  const solid = {
    oak: { name: 'Oak', id: 0, sound: 'wood' },
    walnut: { name: 'Walnut', id: 1, sound: 'wood' },
    mahogany: { name: 'Mahogany', id: 3, sound: 'wood' },
    pine: { name: 'Pine', id: 2, sound: 'wood' },
    ebony: { name: 'Ebony', id: 4, sound: 'wood' },
    marble: { name: 'White marble', id: 5, sound: 'stone' },
    nero: { name: 'Black marble', id: 6, sound: 'stone' },
    granite: { name: 'Granite', id: 10, sound: 'stone' },
    slate: { name: 'Slate', id: 9, sound: 'stone' },
    steel: { name: 'Steel', id: 7, sound: 'metal' },
  };
  return {
    felt: { // linear colour
      green: { name: 'Green', rgb: [0.012, 0.150, 0.085] },
      blue: { name: 'Blue', rgb: [0.012, 0.065, 0.270] },
      teal: { name: 'Teal', rgb: [0.008, 0.120, 0.160] },
      purple: { name: 'Purple', rgb: [0.090, 0.022, 0.230] },
      red: { name: 'Red', rgb: [0.250, 0.013, 0.020] },
      pink: { name: 'Pink', rgb: [0.420, 0.060, 0.170] },
      grey: { name: 'Grey', rgb: [0.120, 0.125, 0.138] },
      black: { name: 'Black', rgb: [0.014, 0.015, 0.018] },
    },
    table: { ...solid, grass: { name: 'Grass', id: 11, sound: 'soft' }, cloth: { name: 'Tablecloth', id: 12, sound: 'soft' } },
    tray: { ...solid, brass: { name: 'Brass', id: 8, sound: 'metal' } },

    // Draughts. `ids` are the light and dark squares; 20 is printed, 21 is printed on a board that folds.
    board: {
      maple: { name: 'Maple and walnut', ids: [13, 1], sound: 'wood' },
      pine: { name: 'Pine and mahogany', ids: [2, 3], sound: 'wood' },
      ebony: { name: 'Maple and ebony', ids: [13, 4], sound: 'wood' },
      oak: { name: 'Oak and walnut', ids: [0, 1], sound: 'wood' },
      oakebony: { name: 'Oak and ebony', ids: [0, 4], sound: 'wood' },
      marble: { name: 'Black and white marble', ids: [5, 6], sound: 'stone' },
      slate: { name: 'White marble and slate', ids: [5, 9], sound: 'stone' },
      granite: { name: 'Granite and slate', ids: [10, 9], sound: 'stone' },
      steel: { name: 'Brass and steel', ids: [8, 7], sound: 'metal' },
      brassebony: { name: 'Brass and ebony', ids: [8, 4], sound: 'wood' },
      steelebony: { name: 'Steel and ebony', ids: [7, 4], sound: 'wood' },
      black: { name: 'Cream and black', ids: [20, 20], ink: [[0.64, 0.58, 0.44], [0.018, 0.017, 0.019]], sound: 'place' },
      green: { name: 'Cream and green', ids: [20, 20], ink: [[0.64, 0.57, 0.40], [0.022, 0.100, 0.050]], sound: 'place' },
      blue: { name: 'Cream and blue', ids: [20, 20], ink: [[0.64, 0.59, 0.46], [0.022, 0.058, 0.170]], sound: 'place' },
      brown: { name: 'Cream and brown', ids: [20, 20], ink: [[0.64, 0.55, 0.37], [0.090, 0.038, 0.018]], sound: 'place' },
      red: { name: 'Folding red and black', ids: [21, 21], ink: [[0.27, 0.014, 0.012], [0.017, 0.016, 0.017]], sound: 'place' },
    },
    frame: { ...solid, brass: { name: 'Brass', id: 8, sound: 'metal' } },
    dark: {
      black: { name: 'Black', hex: '#26262b', id: 20, rgb: [0.012, 0.012, 0.015], clear: 0.25, sound: 'dice' },
      red: { name: 'Red', hex: '#b5151d', id: 20, rgb: [0.42, 0.010, 0.016], clear: 0.35, sound: 'dice' },
      blue: { name: 'Blue', hex: '#1d4cc0', id: 20, rgb: [0.012, 0.060, 0.42], clear: 0.35, sound: 'dice' },
      green: { name: 'Green', hex: '#17794a', id: 20, rgb: [0.010, 0.150, 0.055], clear: 0.35, sound: 'dice' },
      ebony: { name: 'Ebony', hex: '#2c2522', id: 4, sound: 'wood' },
      walnut: { name: 'Walnut', hex: '#5c4030', id: 1, sound: 'wood' },
      mahogany: { name: 'Mahogany', hex: '#74381f', id: 3, sound: 'wood' },
      nero: { name: 'Black marble', hex: '#2d2c31', id: 6, sound: 'stone' },
    },
    light: {
      white: { name: 'White', hex: '#efeeea', id: 20, rgb: [0.74, 0.73, 0.70], clear: 0.06, sound: 'dice' },
      ivory: { name: 'Ivory', hex: '#ecdcb4', id: 20, rgb: [0.70, 0.58, 0.36], clear: 0.08, sound: 'dice' },
      yellow: { name: 'Yellow', hex: '#eab02a', id: 20, rgb: [0.72, 0.38, 0.020], clear: 0.20, sound: 'dice' },
      red: { name: 'Red', hex: '#c4161f', id: 20, rgb: [0.42, 0.010, 0.016], clear: 0.35, sound: 'dice' },
      maple: { name: 'Maple', hex: '#dcc293', id: 13, sound: 'wood' },
      marble: { name: 'White marble', hex: '#e2e1de', id: 5, sound: 'stone' },
      brass: { name: 'Brass', hex: '#cf9d31', id: 8, sound: 'metal' },
      steel: { name: 'Steel', hex: '#b4b8bf', id: 7, sound: 'metal' },
    },
  };
})();
const FIRST_LOOK = { felt: 'green', table: 'oak', tray: 'mahogany', board: 'maple', frame: 'mahogany', dark: 'ebony', light: 'maple' };
// Which of them each game uses, in the order they're shown.
const PARTS = { fivedive: ['felt', 'table', 'tray'], draughts: ['board', 'frame', 'dark', 'light', 'table'] };
