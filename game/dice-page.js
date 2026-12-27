// Five Dice: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('fivedive', {
  title: 'Five Dice', files: ['rules.js', 'stats.js'],
  facts: ['1–6', '8+', '30'], cover: (c, ivory) => Table3D.portrait(c, [ivory, ivory, ivory, ivory, ivory]),
  parts: ['felt', 'table', 'tablewood', 'tray'], styles: { felt: 'Felt' },
  hint: 'diceClue',
  defaults: { hints: false, totals: true, undo: false },
  css: `
[data-box=fivedive] { --side: #54246e; }
[data-box=fivedive] b { top: 0; padding: 3.2cqw 0 3.6cqw; background: linear-gradient(#54246e, #54246ef2); font: 700 13.6cqw/1 Bahnschrift, "Trebuchet MS", var(--print); letter-spacing: .06em; text-transform: uppercase; color: #fff4dc; text-shadow: 0 .6cqw 0 #2a0f3a; border-bottom: .9cqw solid #f2d27a; }
  `,
  toolbar: `
    <button type="button" id="roll"><span id="rollText">Roll</span><span id="rollsLeft" aria-hidden="true"><i></i><i></i><i></i></span></button>
    <button type="button" id="write" class="go" hidden></button>
    <button type="button" id="undo" hidden>Undo last score</button>
    <button type="button" id="endGame" class="dim" hidden>End game</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setHints"><span><b>Show possible scores</b>Pencils in faintly what each open box would score. Leave this off to work it out yourself.</span></label>
  <label class="setting"><input type="checkbox" id="setTotals"><span><b>Show running totals</b>Adds up the upper, lower and grand totals as you go. When off, they’re filled in at the end of the game.</span></label>
  <label class="setting"><input type="checkbox" id="setUndo"><span><b>Allow undo</b>Lets a player take back the box they just filled in, until the next roll.</span></label>
  `,
  rules: `
<dialog id="rulesDialog" aria-labelledby="rulesTitle">
  <h2 id="rulesTitle">How to play</h2>
  <p>Roll five dice and use them to fill in the 13 boxes on your score sheet, one each turn. The highest grand total wins. On your own, try to beat your best score.</p>

  <h3>Your turn</h3>
  <ul>
    <li>Click the dice, or press <b>Roll</b>, to throw all five. You can stop there, or roll again up to two more times.</li>
    <li>Before each extra roll, click the dice you want to keep, then press <b>Roll</b> to throw the rest. You can change your mind and roll dice you kept earlier.</li>
    <li>When you’ve finished rolling, you must fill in one open box. If the dice don’t fit any box you have left, one of them has to take a zero.</li>
    <li>Each box can be used only once, in any order. A game has 13 turns each, so everyone fills in all of theirs.</li>
  </ul>

  <h3>A turn, step by step</h3>
  <div class="pics three">
    <figure data-pic="dice" data-at="25*5*35*"><figcaption><b>First roll.</b> Three fives are a good start, so you keep them and roll the other two.</figcaption></figure>
    <figure data-pic="dice" data-at="5*5*5*14"><figcaption><b>Second roll.</b> No more fives. You keep the same three and try once more.</figcaption></figure>
    <figure data-pic="dice" data-at="55562"><figcaption><b>Last roll.</b> Now you have to choose a box.</figcaption></figure>
  </div>
  <p>You could put these in <b>3 of a kind</b> for 23, as that adds up all five dice. Or you could put them in <b>Fives</b> for 15, which helps towards the bonus. It’s up to you.</p>

  <h3>Upper section</h3>
  <p>There’s a box for each number, from Aces (ones) to Sixes. Add up only the dice that match the box. These dice score 9 in Threes, 2 in Twos or 4 in Fours:</p>
  <p data-dice="33324"></p>
  <p>If the upper section adds up to <b>63 or more</b>, you get a <b>35-point bonus</b>. Three of each number gets you exactly 63, but any mix that reaches it counts:</p>
  <table class="rules sums">
    <thead><tr><th scope="col"></th><th scope="col">Aces</th><th scope="col">Twos</th><th scope="col">Threes</th><th scope="col">Fours</th><th scope="col">Fives</th><th scope="col">Sixes</th><th scope="col">Total</th></tr></thead>
    <tbody>
      <tr><th scope="row">Three of each</th><td>3</td><td>6</td><td>9</td><td>12</td><td>15</td><td>18</td><td><b>63</b></td></tr>
      <tr><th scope="row">Another way</th><td>1</td><td>6</td><td>6</td><td>16</td><td>10</td><td>24</td><td><b>63</b></td></tr>
    </tbody>
  </table>

  <h3>Lower section</h3>
  <table class="rules">
    <tbody>
      <tr><th scope="row">3 of a kind</th><td>At least three dice the same. Add up <b>all five dice</b>, not just the three.</td><td data-dice="55521">18</td></tr>
      <tr><th scope="row">4 of a kind</th><td>At least four dice the same. Add up <b>all five dice</b>.</td><td data-dice="22226">14</td></tr>
      <tr><th scope="row">Full house</th><td>Three of one number and two of another.</td><td data-dice="33355">25</td></tr>
      <tr><th scope="row">Small straight</th><td>Any four numbers in a row.</td><td data-dice="12346">30</td></tr>
      <tr><th scope="row">Large straight</th><td>Five numbers in a row.</td><td data-dice="23456">40</td></tr>
      <tr><th scope="row">Five Dice</th><td>All five dice the same.</td><td data-dice="11111">50</td></tr>
      <tr><th scope="row">Chance</th><td>Anything. Add up all five dice.</td><td data-dice="14566">22</td></tr>
    </tbody>
  </table>

  <h3>Rolling it again</h3>
  <p>If you roll another five of a kind after scoring 50 in the Five Dice box, you get a <b>100-point bonus</b> every time. If you put a zero there, there’s no bonus.</p>
  <p>Either way, you still fill in a box, in this order:</p>
  <ol>
    <li>Use the upper box for that number if it’s open.</li>
    <li>If it isn’t, use any open lower box. Full house, small straight and large straight score their full 25, 30 and 40.</li>
    <li>If the lower section is full too, put a zero in any open upper box.</li>
  </ol>

  <h3>Tips</h3>
  <ul>
    <li>Four of a kind in the upper section puts you ahead of the 63 you need. Two of a kind puts you behind.</li>
    <li>If a turn goes badly, use Chance, or put a low score in Aces. It costs less than a zero somewhere better.</li>
    <li>Save Chance for as long as you can.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>To choose who goes first, the usual way is for everyone to roll all five dice, with the highest total starting. Then pick that player under <b>Who goes first</b> when you start a new game.</li>
    <li>Computer players roll the same fair dice as you, and see only their own card.</li>
    <li>Now and then a die bounces out of the tray. It still counts, and you can keep it or roll it again as usual.</li>
  </ul>
  <p class="note">Five Dice is in the style of the traditional games Yacht and Generala.</p>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
