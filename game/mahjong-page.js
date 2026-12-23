// Mahjong: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('mahjong', {
  title: 'Mahjong', files: ['mahjong.js', 'mahjong-rules.js', 'mahjongset.js'],
  make: app => Mahjong(app),
  table: [0, 'mahfield', 'mahframe'], scene: () => MahjongSet,
  facts: ['1', '8+', '15'],
  parts: ['mahtiles', 'mahbacks', 'mahfield', 'mahframe', 'table', 'tablewood'], styles: { mahtiles: 'Tiles', mahbacks: 'Backs of the tiles', mahfield: 'Playing surface', mahframe: 'Board frame' },
  defaults: { mahBoard: 'turtle', mahFree: false, mahHint: false, mahStuck: false, undoMah: false },
  options: [
    { id: 'setMahFree', key: 'mahFree', then: 'refresh' },
    { id: 'setMahHint', key: 'mahHint', then: 'refresh' },
    { id: 'setMahStuck', key: 'mahStuck', then: 'refresh' },
    { id: 'setUndoMah', key: 'undoMah', then: 'refresh', lock: ['undoMahRow', 'undoMahNote'] },
  ],
  css: `
[data-box=mahjong] { --side: #7d1f2c; }
[data-box=mahjong] b { top: 0; padding: 2.8cqw 0 3.2cqw; background: linear-gradient(#8a2431, #761b28); border-bottom: .9cqw solid #d8b25c; font: 700 15.2cqw/1 Constantia, "Palatino Linotype", Georgia, serif; letter-spacing: .06em; color: #f4e3bb; text-shadow: 0 .5cqw 0 #3f0c14; }
  `,
  toolbar: `
    <button type="button" id="mahAgain" class="go" hidden>Play again</button>
    <button type="button" id="mahSame" class="dim" hidden>Try these again</button>
    <button type="button" id="mahHint" class="dim" hidden>Show me a pair</button>
    <button type="button" id="mahUndo" class="dim" hidden>Undo</button>
    <button type="button" id="mahGiveUp" class="dim" hidden>Give up</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setMahFree"><span><b>Show which tiles are free</b>Lights up the ones you could take now.</span></label>
  <label class="setting"><input type="checkbox" id="setMahHint"><span><b>Allow hints</b>Adds a button that points out a pair you can take. The results say how many hints you had.</span></label>
  <label class="setting"><input type="checkbox" id="setMahStuck"><span><b>Tell me when I’m stuck</b>Says so when there are no pairs left to take.</span></label>
  <label class="setting" id="undoMahRow"><input type="checkbox" id="setUndoMah"><span><b>Allow undo</b>Lets you put pairs back, one at a time, right to the start. <em id="undoMahNote"></em></span></label>
  `,
  rules: `
<dialog id="mahjongRules" aria-labelledby="mahjongRulesTitle">
  <h2 id="mahjongRulesTitle">How to play Mahjong</h2>
  <p>This is the game for one, where you clear the board by taking the tiles off in pairs. You don’t need to know anything about the game for four players.</p>

  <h3>Taking tiles</h3>
  <div class="beside">
    <figure data-pic="tiles" data-at="0:0:0:3+ 2:0:0:12 4:0:0:20 6:0:0:29 8:0:0:3+ 4:0:1:15+"><figcaption>The three with an orange edge are free: one at each end, and the one on top. The two at the ends match, so you can take them.</figcaption></figure>
    <ul>
      <li>You can only take a tile that’s <b>free</b>. There can’t be anything on top of it, and its left side or its right side has to be clear.</li>
      <li>Take two free tiles that match, and they both come off. That sets others free.</li>
      <li>You win when there’s nothing left. If you can’t find any more pairs, you can give up and try the same tiles again.</li>
    </ul>
  </div>

  <h3>The tiles</h3>
  <p>There are four of each of these. Any two the same make a pair.</p>
  <figure data-pic="tiles" data-at="0 1 2 3 4 5 6 7 8"><figcaption><b>Circles</b>, from 1 to 9. Count the circles.</figcaption></figure>
  <figure data-pic="tiles" data-at="9 10 11 12 13 14 15 16 17"><figcaption><b>Bamboos</b>, from 1 to 9. The 1 is a bird.</figcaption></figure>
  <figure data-pic="tiles" data-at="18 19 20 21 22 23 24 25 26"><figcaption><b>Characters</b>, from 1 to 9. The number is in the corner as well.</figcaption></figure>
  <div class="pics">
    <figure data-pic="tiles" data-at="27 28 29 30"><figcaption><b>Winds:</b> east, south, west and north, marked E, S, W and N.</figcaption></figure>
    <figure data-pic="tiles" data-at="31 32 33"><figcaption><b>Dragons:</b> red (marked C), green (F) and white, which is an empty frame.</figcaption></figure>
  </div>
  <p>There’s only one of each of these, but they don’t have to be the same. Any flower matches any other flower, and any season matches any other season.</p>
  <div class="pics">
    <figure data-pic="tiles" data-at="34 35 36 37"><figcaption><b>Flowers</b>, with blue numbers.</figcaption></figure>
    <figure data-pic="tiles" data-at="38 39 40 41"><figcaption><b>Seasons</b>, with red numbers.</figcaption></figure>
  </div>

  <h3>Layouts</h3>
  <ul>
    <li>The Turtle is the traditional one. All the layouts use the full set of 144 tiles, apart from the Little hill, which uses 72 and is best for a first game.</li>
    <li>Every deal can be cleared, if you take the pairs in the right order.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>Start with tiles that are holding a lot of others down, such as the top of a heap or the ends of a long row.</li>
    <li>If three of a kind are free, think about which two to take. If all four are, take them all.</li>
    <li>Before you take a pair, check where the other two like it are. If one’s underneath the other, you may need these.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click one tile, then click another that matches it. Click a tile again, or press Esc, to put it back.</li>
    <li>Nobody tells you when you’re stuck, unless you turn that on in Settings. You can have hints and undo there too.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
