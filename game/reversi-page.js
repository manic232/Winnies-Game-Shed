// Reversi: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('reversi', {
  title: 'Reversi', files: ['reversi.js', 'reversi-rules.js'],
  make: app => Reversi(app),
  table: [2, 'mat', 'edge'],
  above: true,
  facts: ['2', '7+', '20'], lid: '<i>Reversi</i>', cover: c => Table3D.discPortrait(c),
  parts: ['mat', 'edge', 'darkside', 'lightside', 'table', 'tablewood'], styles: { mat: 'Board', edge: 'Board frame', darkside: 'Dark side of the discs', lightside: 'Light side of the discs' },
  hint: 'reversiClue',
  defaults: { showSquares: false, discSpot: false, countDiscs: true, swapDiscs: true, undoDisc: false },
  options: [
    { id: 'setSquares', key: 'showSquares', then: 'refresh' },
    { id: 'setDiscSpot', key: 'discSpot', then: 'refresh' },
    { id: 'setCount', key: 'countDiscs', then: 'refresh' },
    { id: 'setSwapDiscs', key: 'swapDiscs' },
    { id: 'setUndoDisc', key: 'undoDisc', then: 'undo' },
  ],
  css: `
[data-box=reversi] { --side: #1c5a3f; }
[data-box=reversi] b { top: 0; padding: 2.6cqw 0 3cqw; background: linear-gradient(90deg, #17171a 50%, #f1e9d4 50%); border-bottom: .9cqw solid #17171a; font: 900 14.4cqw/1 Rockwell, "Rockwell Nova", "Roboto Slab", Georgia, serif; letter-spacing: .02em; }
[data-box=reversi] b i { font-style: normal; color: #0000; background: linear-gradient(90deg, #f1e9d4 50%, #17171a 50%); background-clip: text; -webkit-background-clip: text; display: block; }
  `,
  toolbar: `
    <button type="button" id="revAgain" class="go" hidden>Play again</button>
    <button type="button" id="revUndo" class="dim" hidden>Undo last move</button>
    <button type="button" id="revResign" class="dim" hidden>Resign</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setSquares"><span><b>Show possible moves</b>Lights up every square where you can put a disc. Leave this off to find them yourself.</span></label>
  <label class="setting"><input type="checkbox" id="setDiscSpot"><span><b>Show if a square is allowed</b>Puts a ring in the square you’re pointing at, if a disc can go there.</span></label>
  <label class="setting"><input type="checkbox" id="setCount"><span><b>Show the number of discs</b>Keeps count on the slip of paper as you play. When off, it’s filled in at the end of the game.</span></label>
  <label class="setting"><input type="checkbox" id="setSwapDiscs"><span><b>Swap sides each game</b>Play again gives each player the other colour, so you take turns going first.</span></label>
  <label class="setting"><input type="checkbox" id="setUndoDisc"><span><b>Allow undo</b>Lets a player take back their last move, and the computer’s reply to it.</span></label>
  `,
  rules: `
<dialog id="reversiRules" aria-labelledby="reversiRulesTitle">
  <h2 id="reversiRulesTitle">How to play Reversi</h2>
  <p>Have the most discs showing your colour when nobody can go any more. Every disc is dark on one side and light on the other, and they change sides all through the game.</p>

  <h3>Setting up</h3>
  <div class="beside">
    <figure data-pic="reversi" data-at="......../......../......../...ld.../...dl.../......../......../........" data-marks="*d6 *c5 *f4 *e3"><figcaption>The start of a game. Dark can go on any of the dots.</figcaption></figure>
    <ul>
      <li>The game starts with two discs of each colour in the middle.</li>
      <li><b>Dark goes first.</b> After that you take turns to put one disc down.</li>
      <li>Discs never move and never come off the board. They only turn over.</li>
    </ul>
  </div>

  <h3>Your turn</h3>
  <div class="pics three">
    <figure data-pic="reversi" data-at="...../..d../...l./.dll./....." data-marks="*e2"><figcaption><b>Before.</b> Dark puts a disc on the dot. It traps two light discs to its left, and one diagonally.</figcaption></figure>
    <figure data-pic="reversi" data-at="...../..d../...d./.dddd/....."><figcaption><b>After.</b> All three have turned over to dark.</figcaption></figure>
    <figure data-pic="reversi" data-at="...../...../d.ll./...../....." data-marks="xe3"><figcaption><b>Not allowed.</b> There’s a gap in the line, so nothing would be trapped.</figcaption></figure>
  </div>
  <ul>
    <li>Your disc has to <b>trap</b> at least one of the other player’s: a straight line of them, with no gaps, between the disc you’re putting down and another of yours.</li>
    <li>Lines can go across, up and down, or diagonally. Every disc you trap turns over, in every direction at once.</li>
    <li>Only the disc you’ve just put down traps others. The ones that turn over don’t set off any more.</li>
  </ul>

  <h3>When you can’t go</h3>
  <ul>
    <li>If there’s nowhere you can trap a disc, you miss that turn and the other player goes again.</li>
    <li>If there’s somewhere you can go, you have to.</li>
  </ul>

  <h3>Winning</h3>
  <ul>
    <li>The game ends when neither player can go. That’s usually when the board is full.</li>
    <li>Whoever has more discs wins. If you both have the same, it’s a draw.</li>
  </ul>

  <h3>Tips</h3>
  <div class="beside">
    <figure data-pic="reversi" data-at="d......./......../......../......../......../......../......../........" data-marks="xg2"><figcaption>A disc in a corner can’t be trapped, so it’s yours for good. Going on the marked square often gives the corner beside it away.</figcaption></figure>
    <ul>
      <li>Having the most discs early on doesn’t mean much. They can nearly all be turned back.</li>
      <li>Try to get the corners. Be careful with the squares next to an empty one.</li>
      <li>Try to leave the other player with only bad places to go.</li>
    </ul>
  </div>

  <h3>In this game</h3>
  <ul>
    <li>Click a square, or drag a disc there from your piles beside the board.</li>
    <li>The slip of paper shows whose turn it is and how many discs each side has.</li>
    <li>While you’re learning, you can turn on <b>Show possible moves</b> in <b>Settings</b>.</li>
    <li>Choose who has which colour under <b>New game</b>. <b>Play again</b> swaps the sides, so you take turns going first. You can turn that off in <b>Settings</b>.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
