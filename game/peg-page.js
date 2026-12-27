// Peg Solitaire: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('peg', {
  title: 'Peg Solitaire', files: ['peg.js', 'peg-rules.js', 'pegboard.js', 'pegtoss.js'],
  make: app => Pegs(app),
  table: [0, 'board', 'frame'],
  above: true,
  facts: ['1', '6+', '10'], cover: c => Table3D.pegPortrait(c),
  parts: ['pegboard', 'pegs', 'table', 'tablewood'], styles: { pegboard: 'Board', pegs: 'Pegs' },
  hint: 'pegClue',
  defaults: { pegMoves: false, undoPeg: false, pegBoard: 'classic', pegMiddle: false },
  options: [
    { id: 'setPegMoves', key: 'pegMoves', then: 'refresh' },
    { id: 'setUndoPeg', key: 'undoPeg', then: 'undo' },
  ],
  css: `
[data-box=peg] { --side: #7b2f4f; }
[data-box=peg] b { top: 0; padding: 2.6cqw 0 3.2cqw; background: linear-gradient(#f6ead0, #ead7b1); border-bottom: .9cqw solid #7b2f4f; font: italic 700 14.4cqw/1 Candara, "Gill Sans MT", "Trebuchet MS", var(--print); color: #7b2f4f; text-shadow: 0 .4cqw 0 #fff8; }
  `,
  toolbar: `
    <button type="button" id="pegAgain" class="go" hidden>Play again</button>
    <button type="button" id="pegUndo" class="dim" hidden>Undo last jump</button>
    <button type="button" id="pegGiveUp" class="dim" hidden>Give up</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setPegMoves"><span><b>Show possible jumps</b>Lights up the pegs that can jump, and where the one you’ve picked up can go.</span></label>
  <label class="setting"><input type="checkbox" id="setUndoPeg"><span><b>Allow undo</b>Lets you take back your jumps, one at a time, right to the start.</span></label>
  `,
  rules: `
<dialog id="pegRules" aria-labelledby="pegRulesTitle">
  <h2 id="pegRulesTitle">How to play Peg Solitaire</h2>
  <p>This is a puzzle for one. Jump pegs over each other until there’s only one left.</p>

  <h3>Setting up</h3>
  <div class="beside">
    <figure data-pic="peg" data-at="__ooo__/__ooo__/ooooooo/ooo.ooo/ooooooo/__ooo__/__ooo__"><figcaption>The Classic board at the start, with one hole empty.</figcaption></figure>
    <ul>
      <li>Every hole has a peg in it apart from one, which gives you room to start.</li>
      <li>There are 14 boards to choose from under <b>New game</b>. Classic is a good one to learn on.</li>
    </ul>
  </div>

  <h3>Jumping</h3>
  <div class="pics three">
    <figure data-pic="peg" data-at="o.o.o/.oo../o.o.o" data-marks="b2-d2"><figcaption><b>Before.</b> A peg can jump over the one next to it, into the empty hole straight after.</figcaption></figure>
    <figure data-pic="peg" data-at="o.o.o/...o./o.o.o"><figcaption><b>After.</b> The peg it jumped over comes off the board.</figcaption></figure>
    <figure data-pic="peg" data-at=".../.oo./.ooo./.oo./..." data-marks="c3-a3 c3-e3 c3-a1 c3-c1 c3-a5 c3-c5" data-slant="1"><figcaption><b>Boards with a slant.</b> A peg can jump in six directions.</figcaption></figure>
  </div>
  <ul>
    <li>Every move has to be a jump, and you can only jump over one peg at a time.</li>
    <li>On Classic, Pyramid, Square, European, Cross, Asymmetric, Rhombus, German and Diamond, pegs jump up, down, left and right, but never diagonally.</li>
    <li>On Star, Trapezoid, Triangle, Snowflake and Hexagonal, each row sits half a hole along from the next, so pegs can jump in six directions.</li>
  </ul>

  <h3>Finishing</h3>
  <div class="beside">
    <figure data-pic="peg" data-at="__...__/__...__/......./...C.../......./__...__/__...__"><figcaption>Solved, with the last peg in the circled hole.</figcaption></figure>
    <ul>
      <li>The game ends when nothing can jump. One peg left means you’ve solved it.</li>
      <li>For a harder game, turn on <b>Finish in the circled hole</b> under <b>New game</b>. The last peg then has to end up in the hole with a circle round it.</li>
      <li>The circled hole is the one in the middle of the board. The only exception is European, where the last peg can never be in the middle, whatever you do, so the circle goes round the closest hole that’s possible.</li>
      <li>Every board can be solved, with or without <b>Finish in the circled hole</b>.</li>
    </ul>
  </div>

  <h3>Tips</h3>
  <ul>
    <li>Triangle is the smallest board, so it’s a quick one to try.</li>
    <li>Clear the far corners and arms early. A peg left on its own out there is hard to reach later.</li>
    <li>Try to keep the rest of your pegs together.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click a peg to pick it up, then click the hole it should jump to. You can also drag it there. Click it again, or press Esc, to put it back.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
