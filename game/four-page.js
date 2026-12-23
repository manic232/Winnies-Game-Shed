// 4 In Line: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('four', {
  title: '4 In Line', files: ['four.js', 'four-rules.js', 'rack.js'],
  make: app => Four(app),
  table: [0, 'board', 'frame'],
  facts: ['2', '6+', '10'], cover: c => Table3D.fourPortrait(c),
  parts: ['grid', 'stand', 'ones', 'twos', 'table', 'tablewood'], styles: { grid: 'Grid', stand: 'Stand', ones: 'First player’s discs', twos: 'Second player’s discs' },
  defaults: { fourPick: true, fourHint: false, fourTurns: true, undoFour: false },
  options: [
    { id: 'setFourHint', key: 'fourHint', then: 'refresh' },
    { id: 'setFourTurns', key: 'fourTurns' },
    { id: 'setFourPick', key: 'fourPick', then: 'refresh' },
    { id: 'setUndoFour', key: 'undoFour', lock: ['undoFourRow', 'undoFourNote'] },
  ],
  css: `
[data-box=four] { --side: #1660b8; }
[data-box=four] b { top: 0; padding: 2.8cqw 0 3.2cqw; background: linear-gradient(#f7ce34, #eeb51a); border-bottom: .9cqw solid #b51318; font: 800 14.6cqw/1 "Arial Rounded MT Bold", "Segoe UI Black", "Trebuchet MS", var(--print); letter-spacing: -.005em; color: #c2171c; text-shadow: 0 .5cqw 0 #fff3b8; }
  `,
  toolbar: `
    <button type="button" id="fourAgain" hidden>Play again</button>
    <button type="button" id="fourUndo" hidden>Undo last move</button>
    <button type="button" id="fourResign" hidden>Resign</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setFourHint"><span><b>Show where it will land</b>Lights up the place your disc would drop into when you point at a column.</span></label>
  <label class="setting"><input type="checkbox" id="setFourTurns"><span><b>Take turns going first</b>Play again lets the other player start. You each keep your own colour.</span></label>
  <label class="setting"><input type="checkbox" id="setFourPick"><span><b>Pick up each disc</b>You click your pile to take a disc before you can drop it, as you would with the real game. When off, it’s in your hand as soon as you point at a column. You can drag it either way.</span></label>
  <label class="setting" id="undoFourRow"><input type="checkbox" id="setUndoFour"><span><b>Allow undo</b>Lets a player take back their last move, and the computer’s reply to it. <em id="undoFourNote"></em></span></label>
  `,
  rules: `
<dialog id="fourRules" aria-labelledby="fourRulesTitle">
  <h2 id="fourRulesTitle">How to play 4 In Line</h2>
  <p>Be the first to get four of your discs in a row.</p>

  <h3>Your turn</h3>
  <div class="beside">
    <figure data-pic="four" data-at="......./......./......./......./...y.../..yrr.." data-marks="d6-d3"><figcaption>A disc falls until it lands on something. Here it would stop on top of the two in the fourth column.</figcaption></figure>
    <ul>
      <li>Drop one of your discs into any column that isn’t full. It falls as far as it can: to the bottom, or on top of the disc below.</li>
      <li>Then it’s the other player’s turn. You can’t miss a turn, and once a disc has dropped it stays there.</li>
      <li>You each have 21 discs, so there are enough to fill all 42 places.</li>
    </ul>
  </div>

  <h3>Winning</h3>
  <div class="pics three">
    <figure data-pic="four" data-at="......./......./......./......./.yyy.../.rrrr.."><figcaption><b>Across.</b></figcaption></figure>
    <figure data-pic="four" data-at="......./......./..r..../..r..../..ry.../..ryy.."><figcaption><b>Straight up.</b></figcaption></figure>
    <figure data-pic="four" data-at="......./......./...r.../..ry.../.ryr.../ryyyr.."><figcaption><b>Diagonally</b>, either way.</figcaption></figure>
  </div>
  <ul>
    <li>Four discs of your colour in a row win straight away. There can’t be any gaps.</li>
    <li>If all 42 discs are in and nobody has four in a row, it’s a draw.</li>
  </ul>

  <h3>Tips</h3>
  <div class="beside">
    <figure data-pic="four" data-at="......./......./......./......./..yy.../..rrr.." data-marks="*b1 *f1"><figcaption>Red is about to win. Yellow can only block one of the dots, so red goes in the other.</figcaption></figure>
    <ul>
      <li>Look for places where you could win in two ways at once.</li>
      <li>Before you drop a disc, look at what the place above it would give the other player.</li>
      <li>Watch the diagonals. They’re the hardest to spot.</li>
      <li>The middle column is part of more rows than any other, so it’s usually a good place to start.</li>
    </ul>
  </div>

  <h3>In this game</h3>
  <ul>
    <li>Point at a column and your disc waits above it. Click to let go. You can also drag a disc over from your pile, or press <b>1</b> to <b>7</b> for the columns from left to right.</li>
    <li>The slip of paper shows whose turn it is and how many discs each player has left.</li>
    <li>Choose who goes first, and who has which colour, under <b>New game</b>. After that, <b>Play again</b> lets you take turns going first. You can turn that off in <b>Settings</b>.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
