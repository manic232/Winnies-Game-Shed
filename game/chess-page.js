// Chess: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('chess', {
  title: 'Chess', files: ['chess.js', 'chess-rules.js', 'chessmen.js'],
  make: app => Chess(app),
  table: [3, 'chequers', 'surround'],
  facts: ['2', '8+', '45'], cover: c => Table3D.chessPortrait(c),
  parts: ['set', 'chequers', 'surround', 'darkmen', 'lightmen', 'table', 'tablewood'], styles: { set: 'Style of piece', chequers: 'Board', surround: 'Board frame', darkmen: 'Dark pieces', lightmen: 'Light pieces' },
  defaults: { chessMoves: false, chessLetters: true, swapChess: true, undoChess: false },
  options: [
    { id: 'setChessMoves', key: 'chessMoves', then: 'refresh' },
    { id: 'setLetters', key: 'chessLetters', then: 'refresh' },
    { id: 'setSwapChess', key: 'swapChess' },
    { id: 'setUndoChess', key: 'undoChess', lock: ['undoChessRow', 'undoChessNote'] },
  ],
  css: `
[data-box=chess] { --side: #8a5c1c; }
[data-box=chess] b { top: 0; padding: 3cqw 0 3.2cqw; background: linear-gradient(#e2ab46, #cf9330); border-bottom: .9cqw solid #3a2209; font: 700 15.5cqw/1 Constantia, "Book Antiqua", Georgia, serif; letter-spacing: .20em; text-indent: .20em; text-transform: uppercase; color: #34200c; text-shadow: 0 .4cqw 0 #f6d68a; }
  `,
  toolbar: `
    <button type="button" id="chessAgain" hidden>Play again</button>
    <button type="button" id="chessUndo" hidden>Undo last move</button>
    <button type="button" id="chessDraw" hidden>Offer a draw</button>
    <button type="button" id="chessResign" hidden>Resign</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setChessMoves"><span><b>Show possible moves</b>Lights up the pieces you can move, where the one you’ve picked up can go, and what it can take.</span></label>
  <label class="setting"><input type="checkbox" id="setLetters"><span><b>Letters and numbers</b>Shows a to h and 1 to 8 round the edge of the board, as chess books and puzzles use.</span></label>
  <label class="setting"><input type="checkbox" id="setSwapChess"><span><b>Swap sides each game</b>Play again gives each player the other pieces, so you take turns going first.</span></label>
  <label class="setting" id="undoChessRow"><input type="checkbox" id="setUndoChess"><span><b>Allow undo</b>Lets a player take back their last move, and the computer’s reply to it. <em id="undoChessNote"></em></span></label>
  `,
  rules: `
<dialog id="chessRules" aria-labelledby="chessRulesTitle">
  <h2 id="chessRulesTitle">How to play chess</h2>
  <p>Two players each have an army of 16 pieces. You win by trapping the other player’s <b>king</b>, so that it can’t get away. That’s called checkmate.</p>

  <h3>Setting up</h3>
  <div class="beside">
    <figure data-pic="chess" data-at="rnbqkbnr/pppppppp/......../......../......../......../PPPPPPPP/RNBQKBNR"><figcaption>The start of a game.</figcaption></figure>
    <ul>
      <li>The game sets the board out for you, and you sit at the near side.</li>
      <li>Your back row, from the left if you’re light: rook, knight, bishop, queen, king, bishop, knight, rook. The eight pawns stand in front.</li>
      <li>Each queen starts on a square of her own colour.</li>
      <li><b>Light goes first.</b> After that you take turns, and move one piece each time. You can’t miss a turn.</li>
    </ul>
  </div>

  <h3>How the pieces move</h3>
  <p>The dots show where each piece could go. Only a knight can jump over other pieces.</p>
  <div class="pics three">
    <figure data-pic="chess" data-at="......./......./......./...K.../......./......./......." data-marks="*c3 *c4 *c5 *d3 *d5 *e3 *e4 *e5"><figcaption><b>King.</b> One square in any direction, but never onto a square where it could be taken.</figcaption></figure>
    <figure data-pic="chess" data-at="......./......./......./...Q.../......./......./......." data-marks="*a4 *b4 *c4 *e4 *f4 *g4 *d1 *d2 *d3 *d5 *d6 *d7 *a1 *b2 *c3 *e5 *f6 *g7 *a7 *b6 *c5 *e3 *f2 *g1"><figcaption><b>Queen.</b> As far as you like in a straight line, in any direction. She’s the strongest piece.</figcaption></figure>
    <figure data-pic="chess" data-at="......./......./......./...R.../......./......./......." data-marks="*a4 *b4 *c4 *e4 *f4 *g4 *d1 *d2 *d3 *d5 *d6 *d7"><figcaption><b>Rook.</b> As far as you like along, or up and down. It looks like a castle.</figcaption></figure>
    <figure data-pic="chess" data-at="......./......./......./...B.../......./......./......." data-marks="*a1 *b2 *c3 *e5 *f6 *g7 *a7 *b6 *c5 *e3 *f2 *g1"><figcaption><b>Bishop.</b> As far as you like diagonally, so it always stays on the same colour.</figcaption></figure>
    <figure data-pic="chess" data-at="......./......./......./...N.../......./......./......." data-marks="*b3 *b5 *c2 *c6 *e2 *e6 *f3 *f5"><figcaption><b>Knight.</b> Two squares one way and one to the side, like a letter L. It can jump over anything.</figcaption></figure>
    <figure data-pic="chess" data-at="......./......./...r.r./....P../......./.P...../......." data-marks="*b3 *b4 *e5 xd5 xf5"><figcaption><b>Pawn.</b> One square forward, or two if it hasn’t moved yet. It never goes backwards. It takes diagonally: this one on the right can take either rook.</figcaption></figure>
  </div>

  <h3>Taking</h3>
  <div class="beside">
    <figure data-pic="chess" data-at="...../..P../..Rn./...../....." data-marks="*a3 *b3 *c1 *c2 xd3"><figcaption>The rook can go to a dot, or take the knight. Its own pawn is in the way above.</figcaption></figure>
    <ul>
      <li>To take a piece, move onto its square. It comes off the board for the rest of the game.</li>
      <li>You can’t land on your own pieces, and only knights can pass over anything.</li>
      <li>Pawns are the only ones that take differently from how they move. They can’t take something straight ahead, so it blocks them.</li>
      <li>You never have to take anything, unless it’s the only way to save your king.</li>
    </ul>
  </div>

  <h3>Check and checkmate</h3>
  <p>If your king could be taken on the next turn, you’re in <b>check</b>. You have to deal with it straight away. There are three ways:</p>
  <div class="pics three">
    <figure data-pic="chess" data-at="R.r../...../...../...../..K.B" data-marks="!c1 c1-b2"><figcaption><b>Move</b> the king out of the way.</figcaption></figure>
    <figure data-pic="chess" data-at="R.r../...../...../...../..K.B" data-marks="!c1 e1-c3"><figcaption><b>Block</b> it by putting something in between. That doesn’t work against a knight.</figcaption></figure>
    <figure data-pic="chess" data-at="R.r../...../...../...../..K.B" data-marks="!c1 a5-c5"><figcaption><b>Take</b> the piece that’s attacking.</figcaption></figure>
  </div>
  <div class="beside">
    <figure data-pic="chess" data-at="R..k./..ppp/...../....." data-marks="!d4"><figcaption>Checkmate. The rook covers the whole row, and the king’s own pawns hem it in.</figcaption></figure>
    <ul>
      <li>If none of those work, it’s <b>checkmate</b> and the game is over. The king is never actually taken.</li>
      <li>You can’t make a move that puts your own king in check, or leaves it there.</li>
      <li>The message under the board says when someone is in check.</li>
    </ul>
  </div>

  <h3>Castling</h3>
  <p>Once in a game, you can move your king and a rook together. It tucks the king away safely and gets the rook out of the corner. Move the <b>king two squares</b> towards the rook, and the rook hops over to its other side by itself.</p>
  <div class="pics three">
    <figure data-pic="chess" data-at="......../R...K..R" data-marks=""><figcaption>Before.</figcaption></figure>
    <figure data-pic="chess" data-at="......../R....RK." data-marks=""><figcaption>After castling to the right.</figcaption></figure>
    <figure data-pic="chess" data-at="......../..KR...R" data-marks=""><figcaption>After castling to the left.</figcaption></figure>
  </div>
  <ul>
    <li>Neither the king nor that rook can have moved before, and there can’t be anything between them.</li>
    <li>The king can’t be in check, pass over a square where it would be in check, or end up in check.</li>
  </ul>

  <h3>Special pawn moves</h3>
  <ul>
    <li><b>Reaching the far side:</b> a pawn that gets all the way across turns into a queen, a rook, a bishop or a knight. You choose. It’s nearly always best to have a queen, even if you still have your first one.</li>
    <li><b>En passant</b> (French for “in passing”): when a pawn moves two squares and lands right beside one of yours, yours can take it as if it had only moved one. You have to do it on your very next turn.</li>
  </ul>
  <div class="pics three">
    <figure data-pic="chess" data-at="...p./...../..P../....." data-marks="d4-d2"><figcaption>1. The dark pawn moves two squares, to stop beside yours.</figcaption></figure>
    <figure data-pic="chess" data-at="...../...../..Pp./....." data-marks="c2-d3"><figcaption>2. Yours goes diagonally, to the square it passed over.</figcaption></figure>
    <figure data-pic="chess" data-at="...../...P./...../....." data-marks=""><figcaption>3. The dark pawn comes off, even though you didn’t land on it.</figcaption></figure>
  </div>

  <h3>Draws</h3>
  <p>Sometimes nobody wins. The game is a draw if:</p>
  <div class="beside">
    <figure data-pic="chess" data-at="k..../...../.Q.../...../....K" data-marks=""><figcaption>Stalemate, if it’s dark’s turn. The king isn’t in check, but everywhere it could go is covered by the queen.</figcaption></figure>
    <ul>
      <li>the player whose turn it is can’t move at all, but isn’t in check. That’s <b>stalemate</b>, so be careful when you’re winning.</li>
      <li>neither side has enough pieces left for a checkmate.</li>
      <li>the same position comes up three times, with the same player to go.</li>
      <li>each player makes 50 moves in a row with nothing taken and no pawn moved.</li>
      <li>both players agree to one. A computer opponent agrees only late in a game, when it isn’t winning.</li>
    </ul>
  </div>

  <h3>Your first game</h3>
  <ul>
    <li><b>What pieces are worth:</b> a pawn is 1, a knight or a bishop 3, a rook 5 and a queen 9. It’s only a guide to what’s a good swap. It isn’t a score.</li>
    <li>Start by moving a pawn or two in the middle, and then bring out your knights and bishops.</li>
    <li>Castle early, to keep your king safe.</li>
    <li>Before every move, look at what the other player could take next, and whether you could take it back.</li>
    <li>When you’re well ahead, use two strong pieces together to push the king to the edge of the board.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click a piece and then the square to move it to, or drag it there. Click it again, or press Esc, to put it back.</li>
    <li>If a move isn’t allowed, a message tells you why. While you’re learning, you can turn on <b>Show possible moves</b> in <b>Settings</b>.</li>
    <li>The pieces you take stand beside the board on your right, and the slip of paper counts them.</li>
    <li>If you can’t save the game, you can press <b>Resign</b>.</li>
    <li>Choose who has which pieces under <b>New game</b>. <b>Play again</b> swaps the sides, so you take turns going first. You can turn that off in <b>Settings</b>.</li>
    <li>To choose traditional or modern pieces, open <b>Table style</b>.</li>
  </ul>
  <p class="note">There’s no chess clock, so take as long as you like.</p>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
<dialog id="promoteDialog" aria-labelledby="promoteTitle">
  <h2 id="promoteTitle">Your pawn made it across!</h2>
  <p>What would you like it to become?</p>
  <div id="promoteList"></div>
  <footer><button type="button" class="plain" data-close>Cancel</button></footer>
</dialog>
  `,
});
