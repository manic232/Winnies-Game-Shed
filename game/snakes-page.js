// Snakes and Ladders: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('snakes', {
  title: 'Snakes and Ladders', files: ['snakes.js', 'snakes-rules.js', 'snakesboard.js'],
  make: app => Snakes(app),
  table: [0, 'snakeboard', 'snakeframe'], scene: () => SnakesBoard,
  above: true,
  facts: ['2–6', '4+', '15'], box: [1.04, 0.8],
  parts: ['snakeboard', 'snakeframe', 'serpents', 'ladders', 'snaketray', 'table', 'tablewood'], styles: { snakeboard: 'Board', snakeframe: 'Board frame', serpents: 'Snakes', ladders: 'Ladders', snaketray: 'Dice tray' },
  undo: ['undoSnake', 'Lets you take back your last throw, and anything that’s happened since, and throw again.'],
  defaults: { snakeFinish: 'exact', snakeSix: false, snakeAuto: false, snakeMen: {} },
  setup: [
    { key: 'snakeFinish', called: 'Finishing', says: 'What happens if you roll more than you need to reach 100.', pick: [['exact', 'Exact number only'], ['bounce', 'Go back the extra'], ['any', 'Any number will do']] },
    { key: 'snakeSix', called: 'Another throw for a six', says: 'Anyone who rolls a six gets to go again.' },
  ],
  options: [
    { id: 'setSnakeAuto', key: 'snakeAuto', then: (game, out) => { if (out && !game.busy) game.show(); } },
  ],
  css: `
[data-box=snakes] { --side: #3f7a24; }
[data-box=snakes] b { top: 0; padding: 2.8cqw 0 3cqw; background: linear-gradient(#f5d451, #ecbb2f); border-bottom: .9cqw solid #2f6b1f; font: 800 10.3cqw/1 "Trebuchet MS", "Arial Rounded MT Bold", var(--print); letter-spacing: -.035em; color: #24571a; text-shadow: 0 .4cqw 0 #fff2b0; }
  `,
  toolbar: `
    <button type="button" id="snakeAgain" class="go" hidden>Play again</button>
    <button type="button" id="snakeRoll" class="go" hidden>Roll</button>
    <button type="button" id="snakeUndo" class="dim" hidden>Undo last throw</button>
    <button type="button" id="snakeEnd" class="dim" hidden>End game</button>
  `,
  settings: `
  <label class="setting"><input type="checkbox" id="setSnakeAuto"><span><b>Move counters for me</b>After you roll, your counter goes to the right square by itself. When off, you count the squares and move it.</span></label>
  `,
  rules: `
<dialog id="snakeRules" aria-labelledby="snakeRulesTitle">
  <h2 id="snakeRulesTitle">How to play Snakes and Ladders</h2>
  <p>Be the first to get to 100. It’s all luck, so anyone can win.</p>

  <h3>Your turn</h3>
  <div class="beside">
    <figure data-pic="snakes" data-ladders="4-25 36-57 63-81 9-31" data-snakes="97-78 62-19 88-54 48-29" data-men="r2 b58"><figcaption>Red is on 2. A roll of 2 takes it to 4, and up the ladder to 25. Blue is on 58. A roll of 4 takes it to 62, and down the snake to 19.</figcaption></figure>
    <ul>
      <li>Everyone starts beside the board. Click the die, or press <b>Roll</b>, then move your counter that many squares.</li>
      <li>The first row goes from left to right, the next one from right to left, and so on up to 100 in the top left corner.</li>
      <li>If you stop at the <b>foot of a ladder</b>, you climb to the top.</li>
      <li>If you stop on a <b>snake’s head</b>, you slide down to the end of its tail.</li>
      <li>Nothing happens at the top of a ladder or the end of a tail, or on squares you only pass over.</li>
      <li>Any number of counters can share a square.</li>
    </ul>
  </div>

  <h3>Finishing</h3>
  <ul>
    <li>You usually need the exact number to land on 100. If you roll more than that, you stay where you are. On 97, only a 3 will finish.</li>
    <li>In <b>Settings</b>, before you start, you can choose to go back by what’s left over instead, or to finish with any number that’s enough.</li>
    <li>You can also choose for a six to get <b>another throw</b>.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click the square your counter should go to, or drag it there. If you count wrong, you’re asked to count again.</li>
    <li>There’s a different board for every game, with the snakes and ladders in new places. There’s always a snake waiting on 97, 98 or 99, but it isn’t always a long one.</li>
    <li>If you’d rather not count, turn on <b>Move counters for me</b> in Settings.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
