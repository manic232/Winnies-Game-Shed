// Dots and Boxes: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('dots', {
  title: 'Dots and Boxes', files: ['dots.js', 'dots-rules.js'],
  make: app => Dots(app),
  table: [0, 'board', 'frame'],
  way: '#playPad',
  parts: ['table', 'tablewood'],
  defaults: { dotSize: 'medium', dotColours: true, dotPencil: true, dotPencils: {}, dotHint: false, undoDots: false },
  options: [
    { id: 'setDotColours', key: 'dotColours', then: 'refresh' },
    { id: 'setDotPencil', key: 'dotPencil' },
    { id: 'setDotHint', key: 'dotHint', then: 'refresh' },
    { id: 'setUndoDots', key: 'undoDots', lock: ['undoDotRow', 'undoDotNote'] },
  ],
  toolbar: `
    <button type="button" id="dotAgain" class="go" hidden>Play again</button>
    <button type="button" id="dotUndo" class="dim" hidden>Undo last line</button>
    <button type="button" id="dotEnd" class="dim" hidden>End game</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setDotColours"><span><b>Coloured pencils</b>Everyone draws in their own colour, which you can pick under New game or Table style. When off, you all share an ordinary pencil and tell the boxes apart by their letters.</span></label>
  <label class="setting"><input type="checkbox" id="setDotPencil"><span><b>Show the pencil</b>You see the pencil draw every line and letter. When off, they just appear.</span></label>
  <label class="setting"><input type="checkbox" id="setDotHint"><span><b>Point out boxes you can finish</b>Marks the ones that only need one more line.</span></label>
  <label class="setting" id="undoDotRow"><input type="checkbox" id="setUndoDots"><span><b>Allow undo</b>Lets you take back your last line, and anything the computer drew after it. <em id="undoDotNote"></em></span></label>
  `,
  rules: `
<dialog id="dotRules" aria-labelledby="dotRulesTitle">
  <h2 id="dotRulesTitle">How to play Dots and Boxes</h2>
  <p>Take turns to join up the dots, and finish more boxes than anyone else.</p>

  <h3>Your turn</h3>
  <div class="pics three">
    <figure data-pic="dots" data-size="3x2" data-lines="h00 v21 h11!"><figcaption><b>Draw one line</b> between two dots that are next to each other, across or down.</figcaption></figure>
    <figure data-pic="dots" data-size="3x2" data-lines="h00 v21 h11 v00 v10 h01!" data-boxes="W00"><figcaption><b>Finish a box</b> by drawing its fourth side. Your letter goes inside, and you go again.</figcaption></figure>
    <figure data-pic="dots" data-size="3x2" data-lines="h00 h10 v00 v20 h01 h11 v10!" data-boxes="W00 W10"><figcaption><b>Two at once.</b> One line can finish two boxes, but that’s still only one more turn.</figcaption></figure>
  </div>
  <ul>
    <li>It doesn’t matter who drew the other three sides. The box belongs to whoever finishes it.</li>
    <li>You don’t have to finish a box just because you can.</li>
    <li>When every line has been drawn, whoever has the most boxes wins.</li>
  </ul>

  <h3>Playing areas</h3>
  <ul>
    <li><b>Small</b> is 5 boxes by 3, <b>Medium</b> is 7 by 5 and <b>Large</b> is 11 by 7. Choose one under <b>New game</b>. Small is best for a first game.</li>
    <li>They all have an odd number of boxes, so two players can never draw. Three or four can.</li>
    <li><b>Play again</b> gives the first turn to the next player.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Drawing the third side of a box gives it to the next player, so leave those until there’s nothing else.</li>
    <li>Towards the end, the empty boxes join up into long chains. When you have to give one away, make it the shortest.</li>
    <li>A cleverer move is to take most of a chain but leave the last two boxes. The other player can have those, but then they have to start the next chain for you.</li>
  </ul>
  <div class="pics">
    <figure data-pic="dots" data-size="4x1" data-lines="h00 h10 h20 h30 h01 h11 h21 h31"><figcaption><b>A chain.</b> Whoever draws any of the four boxes’ missing lines lets the other player take all four.</figcaption></figure>
    <figure data-pic="dots" data-size="4x1" data-lines="h00 h10 h20 h30 h01 h11 h21 h31 v00 v10 v20 v40!" data-boxes="W00 W10"><figcaption><b>The cleverer move.</b> W has taken two, and drawn the far end instead of going on. H gets the last two, but then has to go again.</figcaption></figure>
  </div>

  <h3>In this game</h3>
  <ul>
    <li>Point between two dots and click to draw. With the keyboard, use the arrow keys and then Enter.</li>
    <li>Everyone has their own letter and colour. You can pick your colour under <b>New game</b>.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
