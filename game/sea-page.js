// Battle at Sea: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('sea', {
  title: 'Battle at Sea', files: ['sea.js', 'sea-rules.js', 'seaboard.js'],
  make: app => Sea(app),
  table: [0, 'seagrid', 'seaframe'], scene: () => SeaBoard,
  facts: ['2', '7+', '20'], box: [0.9, 0.94],
  parts: ['seagrid', 'seaframe', 'ships', 'hitpegs', 'misspegs', 'table', 'tablewood'], styles: { seagrid: 'Sea', seaframe: 'Board frame', ships: 'Ships', hitpegs: 'Hits', misspegs: 'Misses' },
  hint: 'seaClue', hintSays: 'Adds a button that shows you a good place to fire. It only goes by the pegs you can see.',
  undo: ['undoSea', 'Lets you take back your last shot, and the computer’s reply to it.'],
  defaults: { seaHide: true, seaAnother: false, seaClear: true },
  setup: [
    { key: 'seaAnother', called: 'Another shot after a hit', says: 'You keep firing until you miss. When off, you take turns, one shot each.' },
  ],
  options: [
    { id: 'setSeaHide', key: 'seaHide', then: 'showIfOut' },
    { id: 'setSeaClear', key: 'seaClear', then: 'showIfOut' },
  ],
  css: `
[data-box=sea] { --side: #1d4567; }
[data-box=sea] b { top: 0; padding: 3cqw 0 3.2cqw; background: linear-gradient(#1d4567, #173a58); border-bottom: .9cqw solid #c9d6dd; font: 700 11.6cqw/1 "Franklin Gothic Heavy", "Franklin Gothic Medium", Impact, var(--print); letter-spacing: .03em; text-transform: uppercase; color: #f2efe4; text-shadow: 0 .5cqw 0 #0a1f31; }
  `,
  toolbar: `
    <button type="button" id="seaAgain" class="go" hidden>Play again</button>
    <button type="button" id="seaReady" class="go" hidden>Ready</button>
    <button type="button" id="seaShow" class="dim" hidden>Show my fleet</button>
    <button type="button" id="seaTurn" class="dim" hidden>Turn it round</button>
    <button type="button" id="seaMix" class="dim" hidden>Put them anywhere</button>
    <button type="button" id="seaUndo" class="dim" hidden>Undo last shot</button>
    <button type="button" id="seaResign" class="dim" hidden>Resign</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setSeaHide"><span><b>Hide ships between turns</b>When two people are playing, your ships stay out of sight until you ask to see them.</span></label>
  <label class="setting"><input type="checkbox" id="setSeaClear"><span><b>Take sunk ships off the board</b>When a ship is sunk, it’s lifted out and put beside the board, as the printed rules say. That goes for yours and the other player’s. Your red pegs stay in the upright part, in a duller red, so you can see where you’ve fired. When off, yours stay where they were and theirs stay hidden.</span></label>
  `,
  rules: `
<dialog id="seaRules" aria-labelledby="seaRulesTitle">
  <h2 id="seaRulesTitle">How to play Battle at Sea</h2>
  <p>You each hide a fleet of five ships, and then take turns to guess where the other player’s are. Find and sink all of theirs before they sink yours.</p>

  <h3>Setting out</h3>
  <div class="beside">
    <figure data-pic="sea" data-at="........../.<===>..../.......^../.......|../..^....|../..|....v../..v......./.....<=>../........../<>........"><figcaption>A fleet, set out and ready.</figcaption></figure>
    <ul>
      <li>Your sea is the flat part of the board, in front of you. It’s 10 places by 10. Your five ships wait on the table beside it.</li>
      <li>Put them anywhere you like, across or down, but not diagonally. They can touch, but they can’t overlap.</li>
      <li>The fleet is an aircraft carrier (5 places), a dreadnought (4), a cruiser (3), a submarine (3) and a destroyer (2).</li>
      <li>Once you’ve started, they can’t be moved.</li>
    </ul>
  </div>

  <h3>Firing</h3>
  <div class="beside">
    <figure data-pic="sea" data-at="........../........../........../........../........../........../........../........../........../.........." data-marks="wc8 wg4 wi9 wb3 he6 hf6 we7 *d6 *g6"><figcaption>Red pegs are hits and white ones are misses. Two hits side by side usually mean the ship lies across, so try the dots next.</figcaption></figure>
    <ul>
      <li>The upright part is the other player’s stretch of sea. Click a place on it to fire.</li>
      <li>A peg goes in to show whether you hit something. It only tells you there’s a ship there, not which one.</li>
      <li>Take turns, one shot each. If you turn on <b>Another shot after a hit</b> in <b>Settings</b>, before you start, you keep firing until you miss.</li>
      <li>A ship is sunk when every place it covers has been hit. You’re told when that happens, and which one it was. It’s then taken off the board and put to one side, but your red pegs stay where they are. They turn a duller red, so you can tell them from hits on a ship that’s still afloat.</li>
      <li>The other player’s shots show up on the flat part, among your ships.</li>
      <li><b>Whoever sinks all five first wins.</b></li>
    </ul>
  </div>

  <h3>Tips</h3>
  <div class="beside">
    <figure data-pic="sea" data-at="........../........../........../........../........../........../........../........../........../.........." data-marks="*a1 *c1 *e1 *g1 *i1 *b2 *d2 *f2 *h2 *j2 *a3 *c3 *e3 *g3 *i3 *b4 *d4 *f4 *h4 *j4 *a5 *c5 *e5 *g5 *i5 *b6 *d6 *f6 *h6 *j6 *a7 *c7 *e7 *g7 *i7 *b8 *d8 *f8 *h8 *j8 *a9 *c9 *e9 *g9 *i9 *b10 *d10 *f10 *h10 *j10"><figcaption>Every ship covers at least one of these, wherever it is.</figcaption></figure>
    <ul>
      <li>Every ship is at least 2 places long, so you can search in a chequered pattern and still find them all.</li>
      <li>When you hit something, try the places next to it.</li>
      <li>Keep an eye on what’s left. There’s no point looking for the carrier in a gap of four.</li>
      <li>Spread your own ships out, so that finding one doesn’t give away another.</li>
    </ul>
  </div>

  <h3>Two people</h3>
  <ul>
    <li>Your ships are hidden between turns, so the other player can’t see them. Press <b>Show my fleet</b> if you want to check on yours.</li>
    <li>Look away while the other player sets out their fleet.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click a ship to pick it up and click again to put it down, or drag it. Press R, or click the middle or right mouse button, to give it a quarter turn, so it can point any of four ways. Turning the wheel does it too.</li>
    <li><b>Put them anywhere</b> sets them all out for you, and you can still move them. Press <b>Ready</b> when you’re happy.</li>
    <li>The slip of paper lists the ships that have gone.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
