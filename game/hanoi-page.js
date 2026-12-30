// Tower of Hanoi: everything about it that isn't its rules or how it's played. games.js says what each of these is.
Games.add('hanoi', {
  title: 'Tower of Hanoi', files: ['hanoi.js', 'hanoi-rules.js', 'hanoiset.js'],
  make: app => Hanoi(app),
  table: [0, 'board', 'hanoibase'], scene: () => HanoiSet,
  way: '#playHanoi',
  parts: ['hanoidiscs', 'hanoiothers', 'hanoibase', 'table', 'tablewood'], styles: { hanoidiscs: 'Disc set one', hanoiothers: 'Disc set two', hanoibase: 'Base and posts' },
  looks: ({ solid }) => ({ hanoibase: solid, hanoidiscs: solid, hanoiothers: solid }), first: { hanoibase: 'walnut', hanoidiscs: 'maple', hanoiothers: 'mahogany' },
  hint: 'hanoiClue',
  undo: ['undoHanoi', 'Lets you take moves back, one at a time, right to the start.'],
  // hanoiDiscs is how many you chose last, which is how many are on the windowsill, unless there's a game under way
  defaults: { hanoiShow: false, hanoiDiscs: 8 },
  setup: [{ key: 'hanoiShow', called: 'Show where a disc can go', says: 'Lights up the posts that the disc you’ve picked up is allowed on.', live: true }],
  toolbar: `
    <button type="button" id="hanoiAgain" class="go" hidden>Play again</button>
    <button type="button" id="hanoiUndo" class="dim" hidden>Undo last move</button>
    <button type="button" id="hanoiGiveUp" class="dim" hidden>Give up</button>
  `,
  rules: `
<dialog id="hanoiRules" aria-labelledby="hanoiRulesTitle">
  <h2 id="hanoiRulesTitle">How to play Tower of Hanoi</h2>
  <p>This is a puzzle for one. Move the whole tower from the left post to one of the others, one disc at a time.</p>

  <h3>Setting up</h3>
  <div class="beside">
    <figure data-pic="hanoi" data-at="87654321//"><figcaption>The start, with all eight discs on the left post.</figcaption></figure>
    <ul>
      <li>There are three posts, and up to eight discs of different sizes. You choose how many when you start, from three to all eight. Fewer is easier, and leaves out the biggest ones.</li>
      <li>They start as a tower on the left post, with the biggest at the bottom and the smallest on top.</li>
    </ul>
  </div>

  <h3>Moving a disc</h3>
  <div class="pics">
    <figure data-pic="hanoi" data-at="8765432/1/" data-move="0-1"><figcaption><b>One at a time.</b> You can only take the top disc from a post.</figcaption></figure>
    <figure data-pic="hanoi" data-at="876543/1/2" data-move="1-2"><figcaption><b>Smaller on bigger.</b> A disc can go on an empty post, or on top of any bigger disc.</figcaption></figure>
    <figure data-pic="hanoi" data-at="876543/1/2" data-move="2-1" data-no="1"><figcaption><b>Never the other way.</b> This one can’t move here, because the disc on that post is smaller.</figcaption></figure>
  </div>

  <h3>Finishing</h3>
  <div class="beside">
    <figure data-pic="hanoi" data-at="//87654321"><figcaption>Solved. The middle post would have done just as well.</figcaption></figure>
    <ul>
      <li>You’ve solved it when all the discs are on the middle post, or all of them are on the right one.</li>
      <li>It can always be done, however muddled it gets.</li>
      <li>The fewest moves it can take is 255 with eight discs, 127 with seven, 63 with six, 31 with five, 15 with four and 7 with three. Your best score is the fewest you’ve ever needed with that many.</li>
    </ul>
  </div>

  <h3>Tips</h3>
  <ul>
    <li>Think about the biggest disc first. It can only move when all the others are together on one post, so work towards that.</li>
    <li>The same goes for the next biggest, and the one on top of that, and so on. Every tower is a smaller tower on top of one more disc.</li>
    <li>Practise on the top of the tower. Moving the top two discs takes 3 moves, the top three take 7, and the top four take 15.</li>
    <li>If you’re doing it in the fewest moves, the smallest disc moves every other turn, and it always goes round the posts in the same direction.</li>
  </ul>

  <h3>In this game</h3>
  <ul>
    <li>Click a post to pick up its top disc, then click the post it should go on. You can also drag it there. Click the same post again, or press Esc, to put it back.</li>
    <li>Putting a disc back where it came from doesn’t count as a move.</li>
    <li>If you give up, that game isn’t counted in the results.</li>
  </ul>
  <footer><button type="button" class="main" data-close>Done</button></footer>
</dialog>
  `,
  // The posts from the front. data-at is what's on each, from the bottom up, with 8 the biggest; data-move is from one post to another, and data-no crosses it out.
  pics: { hanoi: d => {
    const AT = [50, 150, 250], H = 11, Y = 118, R = n => 11 + n * 4.1, posts = d.at.split('/').map(p => [...p].map(Number)); let out = '';
    for (const x of AT) out += `<rect x="${x - 2.6}" y="16" width="5.200" height="${Y - 14}" rx="2.600" fill="#5c4030" stroke="#2a1a0f" stroke-width="1"/>`; out += `<rect x="4" y="${Y}" width="292" height="12" rx="3" fill="#5c4030" stroke="#2a1a0f" stroke-width="1.200"/>`;
    posts.forEach((p, i) => p.forEach((n, k) => { out += `<rect x="${AT[i] - R(n)}" y="${Y - (k + 1) * H}" width="${R(n) * 2}" height="${H - 0.6}" rx="3.500" fill="${n % 2 ? '#a4532f' : '#e0c592'}" stroke="#2a1a0f" stroke-width="1"/>`; }));
    if (d.move) { // from the top of one, over the posts, to where it would land on the other
      const [a, b] = d.move.split('-').map(Number), n = posts[a].at(-1), from = Y - posts[a].length * H, to = Y - posts[b].length * H - H, x = AT[a], z = AT[b], ink = d.no ? '#c22a24' : '#1f7a3a';
      out += `<rect x="${z - R(n)}" y="${to}" width="${R(n) * 2}" height="${H - 0.6}" rx="3.500" fill="none" stroke="${ink}" stroke-width="1.600" stroke-dasharray="4 3"/><path d="M${x} ${from - 3}V12Q${x} 5 ${x + (z > x ? 7 : -7)} 5H${z + (z > x ? -7 : 7)}Q${z} 5 ${z} 12V${to - 7}" fill="none" stroke="${ink}" stroke-width="2.600"/><path d="M${z - 5} ${to - 9}L${z} ${to - 1}L${z + 5} ${to - 9}Z" fill="${ink}"/>`;
      if (d.no) out += `<path d="M${z - 8} ${to - 32}l16 16m0 -16l-16 16" stroke="#c22a24" stroke-width="4.500" stroke-linecap="round"/>`;
    }
    const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 300 134" style="width: 300px" aria-hidden="true">${out}</svg>`; return t.content.firstChild;
  } },
});
