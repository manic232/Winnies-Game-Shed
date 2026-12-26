// Darts: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('darts', {
  title: 'Darts', files: ['darts.js', 'darts-rules.js', 'dartset.js', 'flags.js'],
  make: app => Darts(app),
  table: [0, 'mahfield', 'mahframe'], scene: () => DartSet,
  way: '#playDarts', place: 'board',
  parts: ['dartbarrels', 'dartframe'], styles: { dartbarrels: 'Dart barrels', dartframe: 'Blackboard frame' },
  defaults: { dartFrom: 501, dartLegs: 1, dartIn: false, dartOut: true, dartHand: 'natural', dartWays: false, dartFlights: {} },
  options: [
    { id: 'setDartHand', key: 'dartHand' },
    { id: 'setDartWays', key: 'dartWays', then: 'refresh' },
  ],
  toolbar: `
    <button type="button" id="dartAgain" class="go" hidden>Play again</button>
    <button type="button" id="dartEnd" class="dim" hidden>End game</button>
  `,
  settings: `
  <label class="setting choice"><span><b>Your hand</b>How much the dart moves about while you aim, and how much it matters when your flick isn’t quite straight.</span><select id="setDartHand"><option value="steady">Steady</option><option value="natural">Natural</option><option value="shaky">Shaky</option></select></label>
  <label class="setting"><input type="checkbox" id="setDartWays"><span><b>Show ways to finish</b>When you can win the leg this turn, says one way to do it. You’re left to work it out otherwise.</span></label>
  <p class="note">The score you start from, the number of legs and whether you need doubles are under <b>New game</b>.</p>
  `,
  rules: `
<dialog id="dartsRules" aria-labelledby="dartsRulesTitle">
  <h2 id="dartsRulesTitle">How to play Darts</h2>
  <p>Throw three darts each turn, and be the first to bring your score down to exactly nothing.</p>

  <h3>The board</h3>
  <div class="beside">
    <figure data-pic="darts" data-spots="A:1x18 B:3x19 C:2x11 D:1x25 E:2x25"><figcaption>What each part is worth.</figcaption></figure>
    <ul>
      <li>The numbers round the edge say what each slice is worth. <b>A</b> is a plain 18.</li>
      <li>The thin inner ring counts <b>treble</b>. <b>B</b> is treble 19, which is 57.</li>
      <li>The thin outer ring counts <b>double</b>. <b>C</b> is double 11, which is 22.</li>
      <li><b>D</b>, the green ring round the middle, scores 25.</li>
      <li><b>E</b>, the red middle, is the <b>bull</b>. It scores 50 and counts as a double.</li>
      <li>Darts outside the double ring, on the wall or on the floor score nothing. Once in a while a dart hits one of the wires and bounces out, just as it can on a real board.</li>
    </ul>
  </div>

  <h3>Scoring</h3>
  <ul>
    <li>Everyone starts on 501, or 301 for a shorter game. After each turn, you take off what your three darts scored.</li>
    <li>For example, you’re on 501 and hit 20, treble 20 and 5. That’s 20 + 60 + 5, which is 85, so you have 416 left.</li>
    <li>Then it’s the next player’s turn.</li>
  </ul>

  <h3>Finishing</h3>
  <div class="beside">
    <figure data-pic="darts" data-spots="A:1x17 B:2x20"><figcaption>With 57 left, you could hit a plain 17 (<b>A</b>) to leave 40, and then double 20 (<b>B</b>) to win.</figcaption></figure>
    <ul>
      <li>Your last dart has to be a <b>double</b>, and bring you to exactly 0. With 32 left you’d need double 16.</li>
      <li>If you go below 0, get to 1, or reach 0 without a double, you’ve gone <b>bust</b>. Your turn ends and your score goes back to what it was before it.</li>
      <li>Under New game you can turn doubles off for finishing, or ask for one to start scoring as well.</li>
      <li>That wins a <b>leg</b>. You can play one leg, or be the first to two or three. Whoever threw second starts the next leg.</li>
    </ul>
  </div>

  <h3>Throwing</h3>
  <ul>
    <li>Move the dart to where you want to aim. Hold the mouse button down, push the mouse quickly forwards, and let go as you do.</li>
    <li>The dart goes where you were aiming when you started to push. Your hand isn’t perfectly still, so wait for the right moment.</li>
    <li>A harder push than usual sends it high, and a softer one lets it drop. Push crooked and it goes off to that side. The game gets used to how you throw.</li>
    <li>Changed your mind? Let go without pushing, or press Esc, and you keep the dart.</li>
  </ul>

  <h3>The blackboard</h3>
  <ul>
    <li>Each player has a column, with what they have left after every turn. This turn’s darts are at the bottom.</li>
    <li>You can have it suggest a way to finish, in Settings.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>For your first game, play 301 and turn doubles off for finishing.</li>
    <li>Treble 20 is the highest score on the board, but 5 and 1 are on either side of it. If you miss to the side a lot, try treble 19, or the bottom left around 16 and 8.</li>
    <li>Leave yourself 32, 40 or 16. If you miss double 16 and hit a single, you still have double 8.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
