// Winnie's Cube: everything about it that isn't how it turns or how it's played with. games.js says what each of these is.
// It's a toy and not a game: you pick it up off the windowsill, play with it and put it back as it is. So there's nobody to choose, nothing to win and no results.
Games.add('cube', {
  title: 'Winnie’s Cube', files: ['cube.js', 'cube-rules.js', 'cube-solve.js', 'cubeset.js', 'cubelogo.js'],
  make: app => CubeGame(app),
  table: [0, 'board', 'tray'], scene: () => CubeSet,
  way: '#playCube',
  parts: ['table', 'tablewood'],
  defaults: {},
  undo: ['undoCube', 'Adds a button that takes your turns back, one at a time, as far as the last time it was mixed up.'],
  toolbar: `
    <button type="button" id="cubeMix" class="go">Mix it up</button>
    <button type="button" id="cubeSolve" class="dim">Solve it</button>
    <button type="button" id="cubeUndo" class="dim" hidden>Undo last turn</button>
  `,
  rules: `
<dialog id="cubeRules" aria-labelledby="cubeRulesTitle">
  <h2 id="cubeRulesTitle">How to use the Winnie’s Cube</h2>
  <p>Every side has nine squares. Get each side back to one colour, if you can. There’s no hurry, and nobody’s counting.</p>

  <h3>Turning it</h3>
  <ul>
    <li>Drag any square to turn the row or column it’s in. Which way you drag decides which one turns, and the middle ones turn as well.</li>
    <li>Drag beside the cube to look at the other sides. You can also use the right mouse button anywhere, even on the cube.</li>
    <li><b>Mix it up</b> gives it a good muddle, using real turns, so it can always be solved.</li>
    <li><b>Solve it</b> turns it back to how it was when it was new, if you’d like to see it done or start again.</li>
    <li>It always stays just as you leave it.</li>
  </ul>

  <h3>With the keyboard</h3>
  <ul>
    <li>The arrow keys turn the whole cube round.</li>
    <li>W and S turn the top and the bottom, A and D the left and the right, and Q and E the front and the back. Hold Shift to go the other way.</li>
  </ul>

  <h3>Tips</h3>
  <ul>
    <li>The middle square of each side never moves from the middle, so it tells you what colour that side’s going to be.</li>
    <li>Corners have three colours and edges have two. A corner always stays a corner, and an edge an edge.</li>
    <li>Think in layers and not in sides. Do one whole layer, then the one next to it, then the last.</li>
    <li>It’s all right to spoil something for a moment, as long as you can put it back.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
});
