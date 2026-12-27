// Letter Grid: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('letters', {
  title: 'Letter Grid', files: ['letters.js', 'letters-rules.js', 'lettersboard.js', 'words.js'],
  make: app => Letters(app),
  table: [0, 'letfield', 'letframe'], scene: () => LettersBoard,
  above: true,
  facts: ['2–4', '10+', '60'],
  parts: ['lettiles', 'letracks', 'letfield', 'letframe', 'letbag', 'table', 'tablewood'], styles: { lettiles: 'Letters', letracks: 'Racks', letfield: 'Board', letframe: 'Board frame', letbag: 'Letter bag' },
  defaults: { letCheck: false, letFree: false, letScore: false, letStuck: false, letHide: true },
  options: [
    { id: 'setLetCheck', key: 'letCheck', then: 'refreshIfOut', lock: ['letCheckRow', 'letCheckNote'] },
    { id: 'setLetFree', key: 'letFree', then: 'refreshIfOut', lock: ['letFreeRow', 'letFreeNote'] },
    { id: 'setLetScore', key: 'letScore', then: 'refreshIfOut' },
    { id: 'setLetStuck', key: 'letStuck', then: 'refreshIfOut' },
    { id: 'setLetHide', key: 'letHide', then: 'showIfOut' },
  ],
  css: `
[data-box=letters] { --side: #14523a; }
[data-box=letters] b { top: 0; padding: 2.8cqw 0 3.2cqw; background: linear-gradient(#17603f, #104a30); border-bottom: .9cqw solid #d9b45f; font: 700 15cqw/1 "Gill Sans MT", "Trebuchet MS", var(--print); letter-spacing: .05em; color: #f6e6bd; text-shadow: 0 .5cqw 0 #06261a; }
  `,
  toolbar: `
    <button type="button" id="letAgain" class="go" hidden>Play again</button>
    <button type="button" id="letShow" class="go" hidden>Show my letters</button>
    <button type="button" id="letPlay" class="go" hidden>Play</button>
    <button type="button" id="letBack" class="dim" hidden>Take them back</button>
    <button type="button" id="letAccept" class="go" hidden>Accept it</button>
    <button type="button" id="letChallenge" class="dim" hidden>Challenge</button>
    <button type="button" id="letShuffle" class="dim" hidden>Shuffle</button>
    <button type="button" id="letSwap" class="dim" hidden>Swap letters</button>
    <button type="button" id="letSwapGo" class="go" hidden>Swap them</button>
    <button type="button" id="letSwapNo" class="dim" hidden>Cancel</button>
    <button type="button" id="letPass" class="dim" hidden>Pass</button>
    <button type="button" id="letEnd" class="dim" hidden>End game</button>
  `,
  settings: `
  <label class="setting" id="letCheckRow"><input type="checkbox" id="setLetCheck"><span><b>Only allow real words</b>Every word’s looked up before it goes down, so there’s nothing to challenge. When off, you can play anything you like, and hope nobody challenges it. <em id="letCheckNote"></em></span></label>
  <label class="setting" id="letFreeRow"><input type="checkbox" id="setLetFree"><span><b>No penalty for a wrong challenge</b>When off, challenging a real word costs you your turn. <em id="letFreeNote"></em></span></label>
  <label class="setting"><input type="checkbox" id="setLetScore"><span><b>Show the score before you play</b>Tells you what the letters you’ve put down would score.</span></label>
  <label class="setting"><input type="checkbox" id="setLetStuck"><span><b>Tell me when I can’t go</b>Says so when there’s no word you could make. When off, that’s for you to work out.</span></label>
  <label class="setting"><input type="checkbox" id="setLetHide"><span><b>Hide letters between turns</b>When more than one person is playing, yours stay turned away until you ask to see them.</span></label>
  `,
  rules: `
<dialog id="lettersRules" aria-labelledby="lettersRulesTitle">
  <h2 id="lettersRulesTitle">How to play Letter Grid</h2>
  <p>Make words on the board from the letters on your rack, crossword style. Every letter is worth points, and some squares on the board are worth more. The highest score at the end wins.</p>

  <h3>The letters</h3>
  <p>There are 100 tiles in the bag. The small number is what the letter’s worth: common ones score 1, and awkward ones score a lot. This is how many there are of each.</p>
  <div class="worths"></div>
  <p>The two <b>blanks</b> can stand for any letter you like, but they score nothing. Once a blank’s been played, it stays that letter for the rest of the game.</p>

  <h3>Starting</h3>
  <ul>
    <li>Everyone draws a letter from the bag. The nearest to A goes first, and a blank beats everything. Those letters go back.</li>
    <li>Everyone takes seven letters and stands them on their rack, where nobody else can see them.</li>
    <li>The first word has to cover the star in the middle, and be at least two letters long.</li>
  </ul>

  <h3>Your turn</h3>
  <p>Do one of these three things:</p>
  <ul>
    <li><b>Play a word.</b> Put one or more letters on the board, add up the score, and take new letters from the bag until you have seven again.</li>
    <li><b>Swap letters.</b> Put back as many as you like and take the same number of new ones. It uses up your turn, and there have to be at least seven letters in the bag.</li>
    <li><b>Pass</b>, and score nothing.</li>
  </ul>

  <h3>Making words</h3>
  <p>Words read across from left to right, or down. All the letters you put down in one turn have to go in one straight line and be part of one word, and they have to join on to something that’s already there. There are three ways to do that. The letters with an orange edge are the new ones.</p>
  <div class="pics">
    <figure data-pic="letters" data-at="- B+ - - - / H O R S E / - A+ - - - / - T+ - - -"><figcaption><b>Cross a word.</b> BOAT uses the O that’s already in HORSE.</figcaption></figure>
    <figure data-pic="letters" data-at="H O R S E S+ / - - - - - E+ / - - - - - A+"><figcaption><b>Add to a word.</b> The S turns HORSE into HORSES and starts SEA as well. You score for both.</figcaption></figure>
    <figure data-pic="letters" data-at="H O R S E / - - - O+ N+"><figcaption><b>Go alongside.</b> ON is a word, and so are the two it makes going down, SO and EN. You score for all three.</figcaption></figure>
  </div>
  <p>Everywhere that letters touch, they have to make a word, both across and down.</p>

  <h3>The bonus squares</h3>
  <div class="pics">
    <figure data-pic="letters" data-at="2l 3l"><figcaption><b>Double and triple letter</b>, in <span data-tint="d"></span> and <span data-tint="t"></span>. The letter on it counts twice or three times.</figcaption></figure>
    <figure data-pic="letters" data-at="2w 3w *"><figcaption><b>Double and triple word</b>, in <span data-tint="D"></span> and <span data-tint="T"></span>. The whole word counts twice or three times. The star is a double.</figcaption></figure>
  </div>
  <ul>
    <li>Do the letter bonuses first, then double or triple the word.</li>
    <li>If a word covers two word squares, do both: two doubles make it worth four times as much.</li>
    <li>A bonus only counts on the turn when a letter’s put on it. After that it’s an ordinary square.</li>
    <li>If a new letter is in two words at once, its bonus counts for both.</li>
  </ul>

  <h3>Scoring a move</h3>
  <figure data-pic="letters" data-at="2l . . . * / H+ O+ R+ S+ E+"><figcaption>HORSE is played on the squares above it. The H is doubled first: <span data-sum="h*2 o r s e x2"></span>, because the star doubles the word.</figcaption></figure>
  <figure data-pic="letters" data-at="H O R S E S+ / - - - - - E+ / - - - - - A+"><figcaption>HORSES and SEA both count, and so does the S in each of them. With no bonus squares, that’s <span data-sum="h o r s e s, s e a"></span>.</figcaption></figure>
  <figure data-pic="letters" data-at="Q+ U+ I+ E?+ T+"><figcaption>The E is a blank, shown in red, so it’s worth nothing: <span data-sum="q u i e? t"></span>.</figcaption></figure>
  <p>If you use <b>all seven</b> of your letters in one go, you get <b>50 extra points</b>, added on at the end.</p>

  <h3>Which words count</h3>
  <ul>
    <li>Any ordinary English word, with British or American spelling. Plurals and other endings count too.</li>
    <li>Names, places, abbreviations, and words with a hyphen or an apostrophe don’t.</li>
    <li>The game has a list of about 179,000 words that settles any argument. It isn’t the list that’s used in tournaments, so you may come across a few differences. Racist words and other slurs can’t be played at all.</li>
  </ul>

  <h3>Challenging</h3>
  <ul>
    <li>Nobody checks your spelling when you play a word. You can bluff if you like.</li>
    <li>If you don’t believe what’s just been played, press <b>Challenge</b> before you take your own turn.</li>
    <li>If any of the words isn’t in the list, the letters come back off and the move scores nothing.</li>
    <li>If they’re all real words, you miss your turn.</li>
    <li>The computers challenge too. The higher their level, the more they notice. They only ever play real words themselves.</li>
  </ul>

  <h3>How it ends</h3>
  <ul>
    <li>When the bag’s empty, carry on with the letters you have left. The game’s over as soon as someone uses up their last one.</li>
    <li>It’s also over if everyone passes twice running.</li>
    <li>Everyone loses the value of the letters still on their rack, and the player who finished gains all of those points.</li>
    <li>The highest score wins. If it’s a tie, the winner is the one who was ahead before those points were taken off.</li>
  </ul>

  <h3>Playing here</h3>
  <ul>
    <li>You all draw a letter to see who goes first. If you’d rather choose, pick somebody under <b>Who goes first</b> when you start a new game.</li>
    <li>Drag a letter to a square, or click it and then click the square. Click it again to take it back.</li>
    <li>When your word’s finished, press <b>Play</b> or the Enter key. If the letters can’t go there, you’ll be told why.</li>
    <li>Drag letters along your rack to put them in a different order, or press <b>Shuffle</b>.</li>
    <li>In <b>Settings</b> you can have your words checked before they go down, see what they’d score, or challenge without a penalty.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Learn some two-letter words, such as <b>AX</b>, <b>JO</b>, <b>QI</b>, <b>XI</b> and <b>ZA</b>. They let you play alongside other words.</li>
    <li>Save an S for when it does two jobs, or earns you a good few points.</li>
    <li>Try to keep a mixture of vowels and consonants on your rack.</li>
    <li>Look for common endings, such as -ING, -ED and -ER, and move your letters about to help you see them.</li>
    <li>Don’t leave a triple word square open for the next player if you can help it.</li>
    <li>Play the Q as soon as you can. You don’t want to be left with it.</li>
  </ul>
  <footer>
    <button type="button" class="main" data-close>Done</button>
  </footer>
</dialog>
<dialog id="letterDialog" aria-labelledby="letterTitle">
  <h2 id="letterTitle">Which letter is the blank?</h2>
  <div id="letterPick"></div>
</dialog>
  `,
});
