// Dominoes: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('dominoes', {
  title: 'Dominoes', files: ['dominoes.js', 'domino-rules.js', 'bones.js', 'effect.js'],
  make: app => Dominoes(app),
  table: [0, 'board', 'frame'],
  above: true,
  facts: ['2–4', '6+', '20'], lid: '<i>Dominoes</i>', cover: c => Table3D.dominoPortrait(c),
  parts: ['bones', 'spots', 'table', 'tablewood'], styles: { bones: 'Dominoes', spots: 'Spots' },
  hint: 'dominoClue',
  defaults: { dominoGame: 'draw', dominoOne: false, dominoPairs: false, dominoOwn: true, dominoHint: false, dominoStuck: false, dominoHide: true, undoDomino: false },
  options: [
    { id: 'setDominoOwn', key: 'dominoOwn', then: b => b.byHand(), read: b => b.own },
    { id: 'setDominoStuck', key: 'dominoStuck', then: 'refresh' },
    { id: 'setDominoHint', key: 'dominoHint', then: 'refresh' },
    { id: 'setDominoHide', key: 'dominoHide', then: 'showIfOut' },
    { id: 'setUndoDomino', key: 'undoDomino', then: 'undo' },
  ],
  aids: [['setDominoOwn', 'setDominoHint', 'hintDominoRow', 'hintDominoNote', 'Not used when you place them yourself.']],
  css: `
[data-box=dominoes] { --side: #145a66; }
[data-box=dominoes] b { top: 2cqw; left: 4cqw; right: 4cqw; padding: 2.4cqw 0 2.8cqw; border-radius: 2.4cqw; background: linear-gradient(90deg, #0000 49.5%, #2a211a99 49.5% 50.5%, #0000 50.5%), linear-gradient(#f8efd9, #e6d5b0); box-shadow: 0 .5cqw 0 #a8946a, 0 1.2cqw 1.8cqw #000a; }
[data-box=dominoes] b i { font: 900 13.6cqw/1 "Segoe UI Black", "Arial Black", "Franklin Gothic Heavy", var(--print); letter-spacing: -.01em; color: #1d1a18; text-shadow: 0 0 1cqw #f4e8cb, 0 0 1cqw #f4e8cb; }
  `,
  toolbar: `
    <button type="button" id="domAgain" class="go" hidden>Play again</button>
    <button type="button" id="domNext" class="go" hidden>Next round</button>
    <button type="button" id="domShow" class="go" hidden>Show my dominoes</button>
    <button type="button" id="domDraw" hidden>Pick up a domino</button>
    <button type="button" id="domKnock" hidden>Knock</button>
    <button type="button" id="domUndo" class="dim" hidden>Undo</button>
    <button type="button" id="domEnd" class="dim" hidden>End game</button>
  `, lastly: '<button type="button" id="domEffect" class="dim quiet" hidden>The Domino effect</button>',
  settings: `
  <label class="setting"><input type="checkbox" id="setDominoOwn"><span><b>Place them yourself</b>Pick up any domino and put it where you think it goes. It won’t stay there if it doesn’t fit. Nothing lights up, and you’re not told when you can’t go.</span></label>
  <label class="setting"><input type="checkbox" id="setDominoStuck"><span><b>Tell me when I can’t go</b>Says so when none of your dominoes fit, even if you’re placing them yourself. When off, it’s up to you to notice.</span></label>
  <label class="setting" id="hintDominoRow"><input type="checkbox" id="setDominoHint"><span><b>Show what you can play</b>Lights up the dominoes that fit somewhere. <em id="hintDominoNote"></em></span></label>
  <label class="setting"><input type="checkbox" id="setDominoHide"><span><b>Hide dominoes between turns</b>When more than one person is playing, yours stay turned away until you ask to see them.</span></label>
  <label class="setting"><input type="checkbox" id="setUndoDomino"><span><b>Allow undo</b>Lets you take back what you did last, and anything the computer did after it. It puts back dominoes you’ve picked up, too.</span></label>
  `,
  rules: `
<dialog id="dominoRules" aria-labelledby="dominoRulesTitle">
  <h2 id="dominoRulesTitle">How to play Dominoes</h2>
  <p>Take turns to add a domino to the line, and be the first to get rid of all of yours. There are six games to choose from. If you’re new to dominoes, start with <b>Draw</b>, the traditional one.</p>

  <h3>The dominoes</h3>
  <div class="pics three">
    <figure data-pic="bones" data-hand="64"><figcaption><b>The six-four.</b> Each end has from none to six spots.</figcaption></figure>
    <figure data-pic="bones" data-hand="33"><figcaption><b>The double three.</b> Both ends are the same.</figcaption></figure>
    <figure data-pic="bones" data-hand="50"><figcaption><b>The five-blank.</b> An end with no spots is a blank.</figcaption></figure>
  </div>
  <p>A set has 28, with every pair of numbers just once. They’re shuffled face down and everyone takes some. The rest are left beside the line, as spares.</p>

  <h3>Your turn</h3>
  <figure data-pic="bones" data-line="66 r62 l63 r25?" data-hand="52 64"><figcaption>The two ends of this line are a 3 and a 2. Of the two dominoes below it, the five-two fits on the right. The six-four doesn’t fit anywhere.</figcaption></figure>
  <ul>
    <li>Add one domino to either end of the line. The numbers that touch have to be the same.</li>
    <li>Doubles go across the line. The line carries on from the other side with the same number.</li>
    <li>If you have one that fits, you have to play it.</li>
    <li>If you don’t, you either pick up a spare or knock, which means missing your turn. It depends on the game.</li>
    <li>Then it’s the next player’s turn, going round to the left.</li>
  </ul>

  <h3>The six games</h3>
  <table class="rules games">
    <thead><tr><th scope="col">Game</th><th scope="col">Dominoes each</th><th scope="col">If you can’t go</th><th scope="col">Played to</th></tr></thead>
    <tbody>
      <tr><th scope="row">Draw</th><td>7, or 6 with four players</td><td>Pick up, but leave the last two</td><td>100 or 61</td></tr>
      <tr><th scope="row">Block</th><td>7 for two players or pairs, otherwise 5</td><td>Knock</td><td>100 or 61</td></tr>
      <tr><th scope="row">Fives and Threes</th><td>7 for two players, 6 in pairs, otherwise 5</td><td>Knock</td><td>exactly 61</td></tr>
      <tr><th scope="row">All Fives</th><td>7, or 5 with four players</td><td>Pick up</td><td>250 or 200</td></tr>
      <tr><th scope="row">Cross</th><td>7 for two players, 5 for three or pairs, 4 for four</td><td>Pick up</td><td>100 or 61</td></tr>
      <tr><th scope="row">Matador</th><td>7, or 6 with four players</td><td>Pick up, but leave the last two</td><td>100 or 61</td></tr>
    </tbody>
  </table>
  <p class="note">Where there are two totals, the first is for two players or pairs, and the second is for three or four playing on their own.</p>

  <h3>Draw</h3>
  <ul>
    <li>Whoever has the highest double starts the first round with it. After that, the lead passes to the left. If you’d rather choose who starts, pick somebody under <b>Who goes first</b> when you start a new game, and they can play whatever they like.</li>
    <li>If you can’t go, pick up spare dominoes until you can. The last two are never picked up, so when only those are left you knock and miss your turn.</li>
    <li>The round ends when someone has played their last domino. They score a point for every spot the others have left.</li>
    <li>If nobody can go, the round goes to whoever has the fewest spots left. They score what the others have, less their own. If it’s a tie, nobody scores.</li>
    <li>Then the dominoes are shuffled for another round, until someone reaches the total.</li>
  </ul>
  <div class="pics">
    <figure data-pic="bones" data-hand="61 33"><figcaption>You go out, and the other player has these left. That’s 7 and 6 spots, so you score <b>13</b>.</figcaption></figure>
    <figure data-pic="bones" data-hand="40 63"><figcaption>Nobody can go. You have the four-blank, with 4 spots, and they have the six-three, with 9. You score 9 less 4, which is <b>5</b>.</figcaption></figure>
  </div>

  <h3>Block</h3>
  <p>The same as Draw, but there’s no picking up. If you can’t go, you knock and miss your turn.</p>

  <h3>Fives and Threes</h3>
  <p>This is the game played in British pubs. You score as you go along, from the two ends of the line.</p>
  <ul>
    <li>After each domino, add up the two ends. A double at an end counts both its halves. The very first domino counts all its spots.</li>
    <li>If the total divides exactly by five, you score a point for every five in it. If it divides exactly by three, you score a point for every three. If it does both, you score both.</li>
    <li>You also get a point for playing your last domino. If nobody can go, the round just ends.</li>
    <li>The first to <b>exactly 61</b> wins. If a score would take you past it, it doesn’t count.</li>
    <li>In pairs, the round carries on until both partners are out.</li>
  </ul>
  <div class="pics three">
    <figure data-pic="bones" data-line="46 r63 r35" data-game="threes"><figcaption>4 and 5 make 9. That’s three threes, so <b>3 points</b>.</figcaption></figure>
    <figure data-pic="bones" data-line="55 r53 r35" data-game="threes"><figcaption>The double counts as 10, and 5 more makes 15. That’s three fives and five threes, so <b>8 points</b>, the most there is.</figcaption></figure>
    <figure data-pic="bones" data-line="46 r62 r23" data-game="threes"><figcaption>4 and 3 make 7. That’s no use for fives or threes, so <b>nothing</b>.</figcaption></figure>
  </div>
  <table class="rules sums">
    <tbody>
      <tr><th scope="row">Ends add up to</th><td>3</td><td>5</td><td>6</td><td>9</td><td>10</td><td>12</td><td>15</td><td>18</td><td>20</td></tr>
      <tr><th scope="row">Points</th><td>1</td><td>1</td><td>2</td><td>3</td><td>2</td><td>4</td><td>8</td><td>6</td><td>4</td></tr>
    </tbody>
  </table>

  <h3>All Fives</h3>
  <div class="beside">
    <figure data-pic="bones" data-line="55 r54 l51 u53 d52" data-game="fives"><figcaption>The ends are 4, 1, 3 and 2, which make 10. Whoever played last scores <b>10 points</b>.</figcaption></figure>
    <ul>
      <li>If the ends add up to 5, 10, 15 or any other multiple of five, you score that many points.</li>
      <li>The first double can be played on from all four sides: both its sides first, then its two ends. An end counts once there’s a domino on it.</li>
      <li>If you can’t go, pick up until you can, or until there are none left.</li>
      <li>Whoever goes out also scores what the others have left, to the nearest five, and starts the next round. If nobody can go, that goes to whoever has the fewest spots left.</li>
    </ul>
  </div>

  <h3>Cross</h3>
  <div class="beside">
    <figure data-pic="bones" data-line="66 r62 l64 u61 d63" data-game="cross"><figcaption>A finished cross. Now you can play on the 2, the 4, the 1 or the 3.</figcaption></figure>
    <ul>
      <li>Every round starts with the highest double.</li>
      <li>The next four dominoes have to go on its four sides, to make a cross. After that you can play on any of the four ends.</li>
      <li>If you can’t go, pick up until you can, or until there are none left.</li>
      <li>It’s scored in the same way as Draw.</li>
    </ul>
  </div>

  <h3>Matador</h3>
  <figure data-pic="bones" data-line="46 r13 r45" data-game="matador"><figcaption>Every join adds up to seven: 6 and 1, then 3 and 4.</figcaption></figure>
  <ul>
    <li>Numbers that touch have to <b>add up to seven</b> instead of matching. So a 4 goes next to a 3.</li>
    <li>Nothing adds up to seven with a blank, so only a matador can go next to one.</li>
    <li>Doubles go in line like the others.</li>
    <li>If all you could play is a matador, you can pick one up instead. It’s scored in the same way as Draw.</li>
  </ul>
  <figure data-pic="bones" data-hand="00 61 52 43"><figcaption>These four are the <b>matadors</b>. They can go anywhere, either way round. Click one again to turn it round.</figcaption></figure>

  <h3>Playing in pairs</h3>
  <ul>
    <li>Four players can play in pairs. Partners sit across the table from each other and share a score, but can’t see each other’s dominoes.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click a domino to pick it up, then click one of the lit places. If there’s only one place it can go, it goes straight there. You can also drag it. Click it again, or press Esc, to put it back.</li>
    <li>To pick up a spare, click one of those lying face down.</li>
    <li>As with real dominoes, you choose the end as well as the domino, and spot for yourself when you need to pick up or knock. If you’d like some help, turn on <b>Tell me when I can’t go</b> in Settings, or turn off <b>Place them yourself</b>.</li>
    <li>For a short game, turn on <b>Just one round</b>.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Play your doubles and heavy dominoes early. They’re the hardest to get rid of, and cost the most if you’re left with them.</li>
    <li>Try to keep a mix of numbers, so that something always fits.</li>
    <li>Watch what makes the others pick up or knock. They don’t have those numbers.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
