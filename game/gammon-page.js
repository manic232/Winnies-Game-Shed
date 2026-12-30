// Backgammon: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('gammon', {
  title: 'Backgammon', files: ['gammon.js', 'gammon-rules.js', 'gammonboard.js'],
  make: app => Gammon(app),
  table: [0, 'gamfield', 'gamrail'],
  above: true,
  facts: ['2', '8+', '20'], box: [1.05, 0.83], cover: (c, ivory) => Table3D.gammonPortrait(c, ivory),
  parts: ['gamfield', 'gampoints', 'gamrail', 'gamfirst', 'gamsecond', 'table', 'tablewood'], styles: { gamfield: 'Playing surface', gampoints: 'Points', gamrail: 'Board frame', gamfirst: 'First checkers', gamsecond: 'Second checkers' },
  hint: 'gammonClue',
  undo: ['undoGam', 'Lets you go back to your last turn after you’ve pressed Done, with the same dice, and takes back whatever the computer did in reply.'],
  defaults: { gamTo: 1, gamCube: false, gamHint: false },
  setup: [
    { key: 'gamTo', called: 'Length', says: 'In a longer match, each game is worth 1, 2 or 3 points.', pick: [[1, 'One game'], [3, 'First to 3 points'], [5, 'First to 5 points'], [7, 'First to 7 points']] },
    { key: 'gamCube', called: 'Doubling cube', says: 'For when you know the game. Before rolling, you can offer to play for twice as many points. The other player has to agree or give up the game.', needs: ['gamTo', 1, 'Only used in a longer match.'] },
    { key: 'gamHint', called: 'Show where you can move', says: 'Lights up the checkers that can move, and where the one you’ve picked up can go. Handy while you’re learning.', live: true },
  ],
  css: `
[data-box=gammon] { --side: #2c5a2e; }
[data-box=gammon] b { top: 0; padding: 3cqw 0 3.2cqw; background: linear-gradient(#f3e3ba, #e2c88f); border-bottom: .9cqw solid #5d1d14; font: 700 13.2cqw/1 "Bookman Old Style", Bookman, "Palatino Linotype", Georgia, serif; letter-spacing: -.02em; color: #5d1d14; text-shadow: 0 .4cqw 0 #fff6d9; }
  `,
  toolbar: `
    <button type="button" id="gamAgain" class="go" hidden>Play again</button>
    <button type="button" id="gamNext" class="go" hidden>Next game</button>
    <button type="button" id="gamRoll" class="go" hidden>Roll</button>
    <button type="button" id="gamDone" class="go" hidden>Done</button>
    <button type="button" id="gamTake" class="go" hidden>Take the double</button>
    <button type="button" id="gamDrop" class="dim" hidden>Give up this game</button>
    <button type="button" id="gamDouble" class="dim" hidden>Double</button>
    <button type="button" id="gamBack" class="dim" hidden>Take it back</button>
    <button type="button" id="gamUndo" class="dim" hidden>Undo last turn</button>
    <button type="button" id="gamResign" class="dim" hidden>Resign</button>
  `,
  settings: `
  <p class="note">You can always take your moves back until you press Done, just as you can on a real board.</p>
  `,
  rules: `
<dialog id="gammonRules" aria-labelledby="gammonRulesTitle">
  <h2 id="gammonRulesTitle">How to play Backgammon</h2>
  <p>It’s a race. Get all 15 of your checkers round the board and into your home, then take them off before the other player does. You can hold each other up on the way.</p>
  <svg class="gamMap" viewBox="0 0 438 300" role="img" aria-label="A board at the start of a game. The dark checkers go along the top from right to left, then along the bottom from left to right."><g><rect x="4" y="4" width="430" height="270" rx="6" fill="#74381f"/><rect x="14" y="14" width="180" height="250" fill="#1c6b4c"/><rect x="216" y="14" width="180" height="250" fill="#1c6b4c"/><rect x="402" y="142.0" width="22" height="122.0" fill="#1c6b4c"/><rect x="402" y="14" width="22" height="122.0" fill="#1c6b4c"/><path d="M368.0 264h26L381.0 166z" fill="#e6d3a3"/><path d="M338.0 264h26L351.0 166z" fill="#6d4427"/><path d="M308.0 264h26L321.0 166z" fill="#e6d3a3"/><path d="M278.0 264h26L291.0 166z" fill="#6d4427"/><path d="M248.0 264h26L261.0 166z" fill="#e6d3a3"/><path d="M218.0 264h26L231.0 166z" fill="#6d4427"/><path d="M166.0 264h26L179.0 166z" fill="#e6d3a3"/><path d="M136.0 264h26L149.0 166z" fill="#6d4427"/><path d="M106.0 264h26L119.0 166z" fill="#e6d3a3"/><path d="M76.0 264h26L89.0 166z" fill="#6d4427"/><path d="M46.0 264h26L59.0 166z" fill="#e6d3a3"/><path d="M16.0 264h26L29.0 166z" fill="#6d4427"/><path d="M16.0 14h26L29.0 112z" fill="#e6d3a3"/><path d="M46.0 14h26L59.0 112z" fill="#6d4427"/><path d="M76.0 14h26L89.0 112z" fill="#e6d3a3"/><path d="M106.0 14h26L119.0 112z" fill="#6d4427"/><path d="M136.0 14h26L149.0 112z" fill="#e6d3a3"/><path d="M166.0 14h26L179.0 112z" fill="#6d4427"/><path d="M218.0 14h26L231.0 112z" fill="#e6d3a3"/><path d="M248.0 14h26L261.0 112z" fill="#6d4427"/><path d="M278.0 14h26L291.0 112z" fill="#e6d3a3"/><path d="M308.0 14h26L321.0 112z" fill="#6d4427"/><path d="M338.0 14h26L351.0 112z" fill="#e6d3a3"/><path d="M368.0 14h26L381.0 112z" fill="#6d4427"/><circle cx="381.0" cy="25" r="10" fill="#26262b" stroke="#0008"/><circle cx="381.0" cy="45" r="10" fill="#26262b" stroke="#0008"/><circle cx="381.0" cy="253" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="381.0" cy="233" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="29.0" cy="25" r="10" fill="#26262b" stroke="#0008"/><circle cx="29.0" cy="45" r="10" fill="#26262b" stroke="#0008"/><circle cx="29.0" cy="65" r="10" fill="#26262b" stroke="#0008"/><circle cx="29.0" cy="85" r="10" fill="#26262b" stroke="#0008"/><circle cx="29.0" cy="105" r="10" fill="#26262b" stroke="#0008"/><circle cx="29.0" cy="253" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="29.0" cy="233" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="29.0" cy="213" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="29.0" cy="193" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="29.0" cy="173" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="149.0" cy="253" r="10" fill="#26262b" stroke="#0008"/><circle cx="149.0" cy="233" r="10" fill="#26262b" stroke="#0008"/><circle cx="149.0" cy="213" r="10" fill="#26262b" stroke="#0008"/><circle cx="149.0" cy="25" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="149.0" cy="45" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="149.0" cy="65" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="231.0" cy="253" r="10" fill="#26262b" stroke="#0008"/><circle cx="231.0" cy="233" r="10" fill="#26262b" stroke="#0008"/><circle cx="231.0" cy="213" r="10" fill="#26262b" stroke="#0008"/><circle cx="231.0" cy="193" r="10" fill="#26262b" stroke="#0008"/><circle cx="231.0" cy="173" r="10" fill="#26262b" stroke="#0008"/><circle cx="231.0" cy="25" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="231.0" cy="45" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="231.0" cy="65" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="231.0" cy="85" r="10" fill="#ecdcb4" stroke="#0008"/><circle cx="231.0" cy="105" r="10" fill="#ecdcb4" stroke="#0008"/><path d="M321.0 127H36a12 12 0 0 0 0 24H339.0" fill="none" stroke="#ffd257" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M337.0 143l14 8-14 8z" fill="#ffd257"/></g><text x="306" y="292">Dark’s home</text><text x="4" y="292" style="text-anchor: start">Dark goes this way round</text><text x="205.0" y="143.0" class="pale" transform="rotate(-90 205.0 139.0)" dx="64">bar</text></svg>

  <h3>The board</h3>
  <ul>
    <li>The 24 long triangles are called points. A checker stands on a point, and any number of yours can share one.</li>
    <li>Your home is the last six points, on your right. The other player’s home is straight across from it, and they go the opposite way round.</li>
    <li>The strip down the middle is the bar. It’s where checkers go when they’re hit.</li>
  </ul>

  <h3>Your turn</h3>
  <ul>
    <li>To start with, you each roll one die. Whoever rolls higher goes first, and uses both numbers. If you’d rather choose, pick somebody under <b>Who goes first</b> when you start a new game, and they roll both dice as usual.</li>
    <li>After that, click the dice, or press <b>Roll</b>, to throw both. Each number is one move: a 6 and a 3 means one checker moves 6 points and another moves 3, or the same one does both, one after the other.</li>
    <li>If you roll a double, you get each number twice. Two 4s means four moves of 4.</li>
    <li>You can land on a point that’s empty, has your own checkers on it, or has <b>just one</b> of the other player’s. Two or more of theirs and it’s blocked. You can pass over anything.</li>
    <li>Use both numbers if you can. If you can only use one, it has to be the higher one if that’s possible. If you can’t use either, your turn’s over.</li>
    <li>Click a checker and then where it should go, or drag it. You can take moves back until you press <b>Done</b>. A die goes back to the tray on the left when you’ve used it, so you can see what’s still to play.</li>
  </ul>
  <div class="pics">
    <figure data-pic="gammon" data-dark="24:2 13:5 8:3 6:5" data-light="24:2 13:5 8:3 6:5" data-marks="24-18 13-10" data-roll="63"><figcaption><b>A 6 and a 3</b> can move two checkers…</figcaption></figure>
    <figure data-pic="gammon" data-dark="24:2 13:5 8:3 6:5" data-light="24:2 13:5 8:3 6:5" data-marks="24-18-15" data-roll="63"><figcaption>…or the same one can do both, one after the other.</figcaption></figure>
    <figure data-pic="gammon" data-dark="13:1 11:2" data-light="15:1 17:2" data-marks="*9 *11 *10 x8"><figcaption><b>Where the dark checker at the top left could land.</b> The dots are all right: an empty point, one with its own checkers, and one with a single light checker. The cross is blocked.</figcaption></figure>
  </div>

  <h3>Hitting</h3>
  <ul>
    <li>If you land on a point with one of the other player’s checkers on it, that checker is hit. It goes on the bar and has to start again.</li>
    <li>When you have a checker on the bar, you have to bring it back in before moving anything else. It comes in at the far end, in the other player’s home. A 1 brings it in on the first point there, a 6 on the sixth. If those points are blocked, you miss your turn.</li>
  </ul>
  <div class="pics">
    <figure data-pic="gammon" data-dark="13:3 8:3" data-light="16:1 13:3" data-marks="13-9"><figcaption><b>A hit.</b> Dark rolls a 4 and lands on a light checker that’s on its own.</figcaption></figure>
    <figure data-pic="gammon" data-dark="13:2 9:1 8:3" data-light="bar:1 13:3"><figcaption>The light checker goes on the bar.</figcaption></figure>
    <figure data-pic="gammon" data-dark="bar:1 6:3" data-light="5:2 6:3" data-marks="bar-23 x20" data-roll="52"><figcaption><b>Coming back in.</b> Dark has a 5 and a 2. The fifth point is blocked, so it has to use the 2 and come in on the second.</figcaption></figure>
  </div>

  <h3>Taking them off</h3>
  <ul>
    <li>Once all 15 are in your home, you can start taking them off. A 4 takes one off your fourth point, counting from the edge.</li>
    <li>If there’s nothing on that point, move one from further back. If there’s nothing further back either, take one off the furthest point you do have.</li>
    <li>If one gets hit, it has to come all the way round again before you can take any more off.</li>
    <li>The first to get all 15 off wins.</li>
  </ul>
  <div class="pics">
    <figure data-pic="gammon" data-dark="6:2 5:3 4:2 3:2 2:1 off:5" data-light="1:3 2:4 off:8" data-marks="4-off 6-5" data-roll="41"><figcaption><b>Taking them off.</b> With a 4 and a 1, dark takes one off the fourth point, and moves one from the sixth to the fifth.</figcaption></figure>
  </div>

  <h3>Longer matches</h3>
  <ul>
    <li>Choose how many points to play to in <b>Settings</b>, before you start. A win is worth 1 point.</li>
    <li>If the loser hasn’t taken any off, it’s a gammon, worth 2. If they also have one on the bar or in the winner’s home, it’s a backgammon, worth 3.</li>
    <li>With the <b>doubling cube</b>, you can offer to double what the game’s worth, before you roll. The other player can take it, or give up the game and lose what it was worth before. Whoever takes it has the cube, and only they can double next. Leave it off until you know the game.</li>
    <li>When someone needs just one more point, there’s no doubling in the next game. After that it’s allowed again.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>A checker on its own can be hit, so move them in pairs when you can.</li>
    <li>Several of your points in a row are hard to get past.</li>
    <li>If you’re ahead in the race, get past the other player and run for home. <b>To go</b> on the slip of paper shows how far each of you has left. If you’re behind, hang back and wait to hit something.</li>
    <li>While you’re learning, turn on <b>Show where you can move</b> in <b>Settings</b>, before you start. If you try something that isn’t allowed, the message under the board tells you why.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
