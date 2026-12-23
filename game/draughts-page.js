// Draughts: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('draughts', {
  title: 'Draughts', files: ['draughts.js', 'draughts-rules.js'],
  make: app => Draughts(app),
  table: [1, 'board', 'frame'],
  facts: ['2', '6+', '20'], cover: c => Table3D.boardPortrait(c),
  parts: ['board', 'frame', 'dark', 'light', 'table', 'tablewood'], styles: { board: 'Board', frame: 'Board frame', dark: 'Dark pieces', light: 'Light pieces' },
  defaults: { moves: false, draughtsOwn: true, undoMove: false, swap: true },
  options: [
    { id: 'setDraughtsOwn', key: 'draughtsOwn', then: 'refresh', lock: ['ownMoveRow', 'ownMoveNote'], read: b => b.own },
    { id: 'setMoves', key: 'moves', then: 'refresh' },
    { id: 'setSwap', key: 'swap' },
    { id: 'setUndoMove', key: 'undoMove', lock: ['undoMoveRow', 'undoMoveNote'] },
  ],
  aids: [['setDraughtsOwn', 'setMoves', 'hintMoveRow', 'hintMoveNote', 'Not used when you spot captures yourself.']],
  css: `
[data-box=draughts] { --side: #17284f; }
[data-box=draughts] b { padding: 3cqw 0 3.4cqw; top: 0; background: linear-gradient(#17284f, #17284ff2); font: 700 13.2cqw/1 "Palatino Linotype", Palatino, Georgia, serif; letter-spacing: .035em; color: #f0d489; text-shadow: 0 .5cqw 0 #0b142b; border-bottom: .9cqw solid #d9b45f; }
  `,
  toolbar: `
    <button type="button" id="again" hidden>Play again</button>
    <button type="button" id="undoMove" hidden>Undo last move</button>
    <button type="button" id="offerDraw" hidden>Offer a draw</button>
    <button type="button" id="resign" hidden>Resign</button>
  `,
  settings: `
  <label class="setting" id="ownMoveRow"><input type="checkbox" id="setDraughtsOwn"><span><b>Spot captures yourself</b>You’re not told when there’s a piece to take, and you make every jump one at a time. If you miss one, the move isn’t allowed. <em id="ownMoveNote"></em></span></label>
  <label class="setting" id="hintMoveRow"><input type="checkbox" id="setMoves"><span><b>Show possible moves</b>Lights up the pieces you can move, and where the one you’ve picked up can go. <em id="hintMoveNote"></em></span></label>
  <label class="setting"><input type="checkbox" id="setSwap"><span><b>Swap sides each game</b>Play again gives each player the other pieces, so you take turns going first.</span></label>
  <label class="setting" id="undoMoveRow"><input type="checkbox" id="setUndoMove"><span><b>Allow undo</b>Lets a player take back their last move, and the computer’s reply to it. <em id="undoMoveNote"></em></span></label>
  `,
  rules: `
<dialog id="draughtsRules" aria-labelledby="draughtsRulesTitle">
  <h2 id="draughtsRulesTitle">How to play draughts</h2>
  <p>Take all of the other player’s pieces, or leave them with no move they can make.</p>

  <h3>Setting up</h3>
  <div class="beside">
    <figure data-pic="draughts" data-at=".d.d.d.d/d.d.d.d./.d.d.d.d/......../......../l.l.l.l./.l.l.l.l/l.l.l.l."><figcaption>The start of a game.</figcaption></figure>
    <ul>
      <li>Each player has 12 pieces, on the dark squares of the three rows nearest them. The game sets them out for you.</li>
      <li>Everything happens on the dark squares. The light ones are never used.</li>
      <li><b>The dark pieces go first</b>, and then you take turns.</li>
    </ul>
  </div>

  <h3>Your turn</h3>
  <div class="pics three">
    <figure data-pic="draughts" data-at="...../...../...../.l.../....." data-marks="*a3 *c3"><figcaption><b>Moving.</b> One square diagonally forwards, onto an empty square.</figcaption></figure>
    <figure data-pic="draughts" data-at="...../...../...../.d.../l...." data-marks="a1-c3"><figcaption><b>Taking.</b> Jump over a piece that’s next to yours, if the square straight after it is empty. It comes off the board.</figcaption></figure>
    <figure data-pic="draughts" data-at="...../...d./...../.d.../l...." data-marks="a1-c3-e5"><figcaption><b>Carrying on.</b> If the same piece can jump again from where it lands, it does. This one takes two in one turn.</figcaption></figure>
  </div>
  <ul>
    <li>A piece can’t move backwards until it’s a king.</li>
    <li>You can’t jump over your own pieces, or over two in a row.</li>
    <li><b>If you can take a piece, you have to.</b> If there’s a choice, any of them will do, even if another would take more.</li>
    <li>Once you’ve started jumping, you carry on until that piece has no more to take.</li>
  </ul>

  <h3>Kings</h3>
  <div class="beside">
    <figure data-pic="draughts" data-at="...../...../..L../...../....." data-marks="*b2 *d2 *b4 *d4"><figcaption>A king can go either forwards or backwards.</figcaption></figure>
    <ul>
      <li>A piece that reaches the far side of the board becomes a king, and another piece is put on top of it, crown side up. Its turn ends there, even if it could jump again.</li>
      <li>Kings move and jump backwards as well as forwards, still one square at a time.</li>
      <li>Kings can be taken like any other piece.</li>
    </ul>
  </div>

  <h3>Winning and drawing</h3>
  <ul>
    <li>You win when the other player has no pieces left, can’t move, or resigns.</li>
    <li>It’s a draw if the same position comes up three times with the same player to move, or if each side makes 40 moves without a piece being taken or an uncrowned piece moving.</li>
    <li>You can also offer a draw. A computer agrees if the game is well under way and it isn’t ahead.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Because taking is compulsory, you can give one piece away to pull the other player somewhere you can take two.</li>
    <li>Keep some pieces on your back row for as long as you can. The other player can’t get a king while they’re in the way.</li>
    <li>A piece at the side of the board can’t be jumped.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Drag a piece to the square you want, or click the piece and then the square. Click the piece again, or press Esc, to put it back down.</li>
    <li>To take several pieces at once, go straight to the last square.</li>
    <li>As with a real board, you’re not told when there’s a piece to take, and you make every jump one at a time. If you’d like to be told, turn off <b>Spot captures yourself</b> under <b>New game</b>.</li>
    <li>The slip of paper shows whose turn it is and how many pieces each side has taken.</li>
    <li>Pieces that are taken get tossed to the side of the board. Each player’s pile is on their own right. Every piece has a crown on its underside, so you’ll see some in the piles.</li>
    <li>Choose who has which pieces under <b>New game</b>. <b>Play again</b> swaps the sides, so you take turns going first. You can turn that off in <b>Settings</b>.</li>
  </ul>
  <p class="note">These are the usual British rules, also called English draughts or American checkers.</p>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
