// Klondike: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('klondike', {
  title: 'Klondike', files: ['klondike.js', 'klondike-rules.js', 'cards.js'],
  make: app => Klondike(app),
  table: [0, 'mahfield', 'mahframe'], scene: () => CardSet,
  above: true,
  way: '#playPack',
  parts: ['klonback', 'klonpattern', 'table', 'tablewood'], styles: { klonback: 'Card backs: colour', klonpattern: 'Card backs: pattern' },
  hint: 'klonClue',
  defaults: { klonThree: false, klonTurn: false, klonShow: false, klonStuck: false, undoKlon: false, klonDouble: 'off' },
  options: [
    { id: 'setKlonTurn', key: 'klonTurn', then: 'refresh' },
    { id: 'setKlonShow', key: 'klonShow', then: 'refresh' },
    { id: 'setKlonStuck', key: 'klonStuck', then: 'refresh' },
    { id: 'setKlonDouble', key: 'klonDouble' },
    { id: 'setUndoKlon', key: 'undoKlon', then: 'refresh' },
  ],
  toolbar: `
    <button type="button" id="klonAgain" class="go" hidden>Play again</button>
    <button type="button" id="klonUndo" class="dim" hidden>Undo</button>
    <button type="button" id="klonGiveUp" class="dim" hidden>Give up</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setKlonTurn"><span><b>Turn cards over for me</b>When you move the last face-up card off a column, the one under it turns over by itself. When off, you click it to turn it over.</span></label>
  <label class="setting"><input type="checkbox" id="setKlonShow"><span><b>Show where a card can go</b>Lights up the places for the card you’ve picked up.</span></label>
  <label class="setting"><input type="checkbox" id="setKlonStuck"><span><b>Tell me when I’m stuck</b>Says so when nothing you can do from here will win the game. Some games are too complicated to be certain about, and it keeps quiet about those.</span></label>
  <label class="setting choice"><span><b>Double-click to move a card</b>Sends the card you double-click straight to where it fits, with any cards on it. If it fits in two columns, it goes to the nearest.</span><select id="setKlonDouble"><option value="off">Off</option><option value="column">To a column</option><option value="home">To a home pile</option><option value="either">Home if it can, or a column</option></select></label>
  <label class="setting"><input type="checkbox" id="setUndoKlon"><span><b>Allow undo</b>Lets you take moves back, one at a time, right to the start.</span></label>
  <p class="note">Turning one card or three at a time is under <b>New game</b>.</p>
  `,
  rules: `
<dialog id="klondikeRules" aria-labelledby="klondikeRulesTitle">
  <h2 id="klondikeRulesTitle">How to play Klondike</h2>
  <p>This is the game for one that most people just call patience or solitaire. Get all 52 cards home, one pile for each suit, from ace up to king.</p>

  <h3>The table</h3>
  <figure data-pic="cards" data-at="# ? - ? ? ? ? / 8C #,JD #,#,5S #,#,#,QH #,#,#,#,3D #,#,#,#,#,KS #,#,#,#,#,#,9C"><figcaption>The start of a game: the pack at the top left, places for the four home piles at the top right, and seven columns.</figcaption></figure>
  <ul>
    <li>There are seven <b>columns</b>, with one card in the first and seven in the last. Only the last card in each is face up.</li>
    <li>The rest of the <b>pack</b> is face down. Cards you turn over from it go beside it.</li>
    <li>The four <b>home piles</b> are empty to begin with. That’s where every card has to end up.</li>
  </ul>

  <h3>Moving cards</h3>
  <div class="pics three">
    <figure data-pic="cards" data-at="#,#,9S #,8H" data-lit="8H"><figcaption><b>Before.</b> The red 8 can go on the black 9.</figcaption></figure>
    <figure data-pic="cards" data-at="#,#,9S,8H 4C" data-lit="8H"><figcaption><b>After.</b> The card that was under it is turned over.</figcaption></figure>
    <figure data-pic="cards" data-at="TS,9H,8C #,#,JD" data-lit="TS 9H 8C"><figcaption><b>Several at once.</b> All three of these could go on the red jack.</figcaption></figure>
  </div>
  <ul>
    <li>In the columns, cards go <b>down by one and change colour</b> each time, such as a red 7 on a black 8. Hearts and diamonds are red, and spades and clubs are black.</li>
    <li>You can move one card, or a card with everything that’s on it, as long as they’re all face up.</li>
    <li>When the last face-up card leaves a column, the next one turns over.</li>
    <li>Only a king can go in an empty column, on its own or with the cards that are on it.</li>
  </ul>

  <h3>Home piles</h3>
  <div class="beside">
    <figure data-pic="cards" data-at="AH,2H,3H AC,2C"><figcaption>Two home piles, spread out so you can see the cards. Next would be the 4 of hearts and the 3 of clubs.</figcaption></figure>
    <ul>
      <li>A home pile starts with its ace and goes <b>up by one in the same suit</b>: ace, 2, 3 and so on. The jack, queen and king come after the 10.</li>
      <li>You can move the last card of a column home, or the top card from the pack.</li>
      <li>You can bring the top card back down if you need it.</li>
    </ul>
  </div>

  <h3>The pack</h3>
  <ul>
    <li>Click the pack to turn cards over, either one or three at a time. You choose which under New game. You can only use the top one.</li>
    <li>When it runs out, click the empty place to turn the pile over and go through it again, as often as you like.</li>
  </ul>

  <h3>Can it always be won?</h3>
  <ul>
    <li>No. The cards are shuffled properly, so some games can’t be won however well you play. Turning one at a time gives you a better chance than three.</li>
    <li>When you can’t go any further, give up. The results say how many cards you got home.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Turn over face-down cards whenever you can, from the longest columns first.</li>
    <li>Don’t empty a column unless you’ve a king to put there.</li>
    <li>Don’t hurry cards home. You may want a low one to put something on.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Drag a card, or click it and then click where it should go. Click it again, or press Esc, to put it back.</li>
    <li>If you’d rather turn over the cards in the columns yourself, you can turn that off in Settings and click them.</li>
    <li>Nobody tells you when you’re stuck, unless you turn that on in Settings. You can have undo there too.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
