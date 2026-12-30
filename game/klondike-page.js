// Klondike, FreeCell, Spider and Pyramid, which share the pack of cards on the windowsill: everything about them that isn't their rules or how they're played. games.js says what each of these is.
Games.add('klondike', {
  title: 'Klondike', both: 'Card game', files: ['klondike.js', 'klondike-rules.js', 'freecell-rules.js', 'spider-rules.js', 'pyramid-rules.js', 'cards.js'],
  make: app => Klondike(app),
  table: [0, 'mahfield', 'mahframe'], scene: () => CardSet,
  above: true,
  way: '#playPack',
  parts: ['klonback', 'klonpattern', 'table', 'tablewood'], styles: { klonback: 'Card backs: colour', klonpattern: 'Card backs: pattern' },
  hint: 'klonClue',
  undo: ['undoKlon', 'Lets you take moves back, one at a time, right to the start.'],
  defaults: { klonGame: 'klondike', klonThree: false, klonSuits: 1, klonOnce: false, klonTurn: false, klonShow: false, klonStuck: false, klonDouble: 'off' },
  setup: [
    { key: 'klonShow', called: 'Show where a card can go', says: 'Lights up the places for the card you’ve picked up.', live: true },
    { key: 'klonStuck', called: 'Tell me when I’m stuck', says: 'Says so when nothing you can do from here will win the game. Some games are too complicated to be certain about, and it keeps quiet about those.', live: true },
  ],
  options: [
    { id: 'setKlonTurn', key: 'klonTurn', then: 'refresh' },
    { id: 'setKlonDouble', key: 'klonDouble' },
  ],
  toolbar: `
    <button type="button" id="klonAgain" class="go" hidden>Play again</button>
    <button type="button" id="klonUndo" class="dim" hidden>Undo</button>
    <button type="button" id="klonGiveUp" class="dim" hidden>Give up</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setKlonTurn"><span><b>Turn cards over for me</b>In Klondike and Spider, when you move the last face-up card off a column, the one under it turns over by itself. When off, you click it to turn it over.</span></label>
  <label class="setting choice"><span><b>Double-click to move a card</b>Sends the card you double-click straight to where it fits, with any cards on it. If it fits in two columns, it goes to the nearest. In FreeCell, one that doesn’t fit anywhere goes to a free cell. Pyramid doesn’t use this.</span><select id="setKlonDouble"><option value="off">Off</option><option value="column">To a column</option><option value="home">To a home pile</option><option value="either">Home if it can, or a column</option></select></label>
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
    <li>Nobody tells you when you’re stuck, unless you turn that on in Settings, before you start. You can have undo there too.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>

<dialog id="freecellRules" aria-labelledby="freecellRulesTitle">
  <h2 id="freecellRulesTitle">How to play FreeCell</h2>
  <p>A game for one, where you can see every card from the start. Get all 52 cards home, one pile for each suit, from ace up to king.</p>

  <h3>The table</h3>
  <figure data-pic="cards" data-at="? ? ? ? ? ? ? ? / 8C,2D,JH,5S JD,3C,9H,KS 5S,TD,7C,QH AH,6S,4C,3D 9C,KD,2S,8H 7D,QC,4S 6H,JC,TS KH,9D,AC"><figcaption>How it’s laid out. The four free cells are at the top left, the four home piles at the top right, and there are eight columns. A real game has six or seven cards in each.</figcaption></figure>
  <ul>
    <li>The whole pack is dealt into eight <b>columns</b>, all face up.</li>
    <li>The four <b>free cells</b> are somewhere to put a card while it’s in the way. Each holds one.</li>
    <li>The four <b>home piles</b> are empty to begin with. That’s where every card has to end up.</li>
  </ul>

  <h3>Moving cards</h3>
  <div class="pics three">
    <figure data-pic="cards" data-at="4C,JS,9S KD,8H" data-lit="8H"><figcaption><b>Before.</b> The red 8 can go on the black 9.</figcaption></figure>
    <figure data-pic="cards" data-at="4C,JS,9S,8H KD" data-lit="8H"><figcaption><b>After.</b> Now a black 7 could go on the 8, or a black queen on the king.</figcaption></figure>
    <figure data-pic="cards" data-at="4D,TS,9H,8C 2S,JD" data-lit="TS 9H 8C"><figcaption><b>Several at once.</b> All three of these could go on the red jack, with two free cells empty.</figcaption></figure>
  </div>
  <ul>
    <li>You can move the last card of a column, or a card from a free cell.</li>
    <li>In the columns, cards go <b>down by one and change colour</b> each time, such as a red 7 on a black 8.</li>
    <li>Any card can go in an empty column.</li>
    <li>You can move several cards together if they’re already in order. How many depends on the room you have, because it’s really one card at a time by way of the empty places: <b>one more than the free cells you have empty</b>, and twice as many for each empty column.</li>
  </ul>

  <h3>Home piles</h3>
  <ul>
    <li>A home pile starts with its ace and goes <b>up by one in the same suit</b>: ace, 2, 3 and so on. The jack, queen and king come after the 10.</li>
    <li>You can bring the top card back down if you need it.</li>
  </ul>

  <h3>Can it always be won?</h3>
  <ul>
    <li>Very nearly. Only about one game in 80,000 can’t be, so if you get stuck there was almost certainly another way.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Find the aces and twos first, and work out how to get at them.</li>
    <li>Keep the free cells empty for as long as you can. Once they’re full, there’s hardly anything you can do.</li>
    <li>An empty column is worth more than a free cell, so try to clear one early.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Drag a card, or click it and then click where it should go. Click it again, or press Esc, to put it back.</li>
    <li>Nobody tells you when you’re stuck, unless you turn that on in Settings, before you start. You can have undo there too.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>

<dialog id="spiderRules" aria-labelledby="spiderRulesTitle">
  <h2 id="spiderRulesTitle">How to play Spider</h2>
  <p>A longer game for one, with two packs of cards. Put together eight whole suits, each from king down to ace.</p>

  <h3>The table</h3>
  <figure data-pic="cards" data-at="#,#,#,#,#,8S #,#,#,#,#,JS #,#,#,#,#,3S #,#,#,#,#,KS #,#,#,#,7S #,#,#,#,QS #,#,#,#,2S #,#,#,#,9S #,#,#,#,5S #,#,#,#,AS"><figcaption>The start of a game: ten columns, with six cards in each of the first four and five in the rest.</figcaption></figure>
  <ul>
    <li>There are ten <b>columns</b>. Only the last card in each is face up.</li>
    <li>The other 50 cards are in the <b>pack</b>, which is enough for five more rows.</li>
    <li>You choose how many suits there are under New game. With <b>one</b>, every card is a spade. With <b>two</b>, they’re spades and hearts. With <b>four</b>, it’s two ordinary packs.</li>
  </ul>

  <h3>Moving cards</h3>
  <div class="pics three">
    <figure data-pic="cards" data-at="#,#,9S #,8H" data-lit="8H"><figcaption><b>Before.</b> An 8 can go on any 9, whatever its suit.</figcaption></figure>
    <figure data-pic="cards" data-at="#,#,9S,8H 4C" data-lit="8H"><figcaption><b>After.</b> But those two can’t be moved together, as they’re different suits.</figcaption></figure>
    <figure data-pic="cards" data-at="TS,9S,8S #,#,JD" data-lit="TS 9S 8S"><figcaption><b>Several at once.</b> These are all spades, so they can all go on the jack.</figcaption></figure>
  </div>
  <ul>
    <li>In the columns, cards go <b>down by one</b>, in any suit or colour.</li>
    <li>You can move one card, or several together if they’re in order and <b>all the same suit</b>.</li>
    <li>When the last face-up card leaves a column, the next one turns over.</li>
    <li>Any card, or a run of one suit, can go in an empty column.</li>
  </ul>

  <h3>Finishing a suit</h3>
  <ul>
    <li>As soon as you have a whole suit in a column, from king down to ace, it goes home by itself to the top of the table.</li>
    <li>Get all eight home and you’ve won.</li>
  </ul>

  <h3>The pack</h3>
  <ul>
    <li>Click the pack to deal another row: one card, face up, on the end of every column.</li>
    <li>You can’t deal while there’s an empty column. Put something in it first.</li>
    <li>You can only do it five times, and you can’t go through the pack again.</li>
  </ul>

  <h3>Can it always be won?</h3>
  <ul>
    <li>Nearly always with one suit. With four, most games could be won, but hardly anybody manages it very often.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Put cards on their own suit whenever you can, so that you can still move them.</li>
    <li>Turn over face-down cards, and try to empty a column early on.</li>
    <li>Do all you can before you deal another row, as it covers everything up.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Drag a card, or click it and then click where it should go. Click it again, or press Esc, to put it back.</li>
    <li>Nobody tells you when you’re stuck, unless you turn that on in Settings, before you start. You can have undo there too.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>

<dialog id="pyramidRules" aria-labelledby="pyramidRulesTitle">
  <h2 id="pyramidRulesTitle">How to play Pyramid</h2>
  <p>A quick game for one. Take the whole pyramid away, two cards at a time, by finding pairs that make 13.</p>

  <h3>The table</h3>
  <figure data-pic="cards" data-heap data-at="4H / 9C QD / 2S JH 6C / 7D KS 3H TC / 8S 5D AH 9H 4C / QS 7C 2D JC 6H 8D / 3S TD KH 5C AC 7S 9D"><figcaption>The start of a game: 28 cards in seven rows, all face up. The other 24 are in the pack.</figcaption></figure>

  <h3>Making 13</h3>
  <div class="pics three">
    <figure data-pic="cards" data-at="8S 5D" data-lit="8S 5D"><figcaption><b>8 and 5</b> make 13, so they can go.</figcaption></figure>
    <figure data-pic="cards" data-at="QH AC" data-lit="QH AC"><figcaption><b>Queen and ace.</b> A jack is 11, a queen is 12 and an ace is 1.</figcaption></figure>
    <figure data-pic="cards" data-at="KS" data-lit="KS"><figcaption><b>A king</b> is 13 by itself, so it goes on its own.</figcaption></figure>
  </div>
  <ul>
    <li>So the pairs are queen and ace, jack and 2, 10 and 3, 9 and 4, 8 and 5, and 7 and 6. Suits don’t matter.</li>
    <li>You can only use a card in the pyramid once <b>both of the cards lying on it</b> have gone.</li>
  </ul>
  <figure data-pic="cards" data-heap data-at="2S JH 6C / 7D KS 3H TC / 8S 5D - - 4C" data-lit="3H 8S 5D 4C"><figcaption>The ones with a light round them can be used. The 10 of clubs can’t, as the 4 is still on it.</figcaption></figure>

  <h3>The pack</h3>
  <ul>
    <li>Click the pack to turn a card over. You can pair the top one with a card in the pyramid.</li>
    <li>When it runs out, click the empty place to go through it again. You can go through it <b>three times</b> altogether, or only <b>once</b> if you’d like it harder. You choose under New game.</li>
  </ul>

  <h3>Can it always be won?</h3>
  <ul>
    <li>No. About two games in three can be, if you go through the pack three times. If it’s only once, it’s more like one in twenty-five.</li>
    <li>The results say how many of the pyramid’s 28 cards you cleared.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Look for cards that are lying on the very ones they’d need to go with. You’ll have to find those a different partner.</li>
    <li>When there’s a choice of pairs, take the one that uncovers the most.</li>
    <li>Don’t use up all of one number too soon if you can see that you’ll need it higher up.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click a card and then the one that goes with it, or drag one on to the other. Click a king to take it away.</li>
    <li>Nobody tells you when you’re stuck, unless you turn that on in Settings, before you start. You can have undo there too.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
