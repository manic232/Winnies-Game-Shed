// The rules of Tower of Hanoi. `posts` is what's on each of the three, from the bottom up, where 8 is the biggest disc and 1 the smallest. A game can have
// from three discs to all eight, and it's always the smallest ones that are used.
const HanoiRules = (() => {
  const DISCS = 8, LEAST = 3, POSTS = 3, fewest = n => 2 ** n - 1, start = n => [Array.from({ length: n }, (_, i) => n - i), [], []], count = posts => posts.flat().length, top = (posts, p) => posts[p].at(-1) || 0;
  const can = (posts, from, to) => from !== to && top(posts, from) > 0 && (!posts[to].length || top(posts, to) > top(posts, from));
  const solved = posts => posts.slice(1).some(p => p.length === count(posts));
  // The next move on the quickest way there from any position, as [from, to]: the biggest disc that isn't where it should be has to wait for everything smaller to be out of its way.
  function next(posts) {
    const where = n => posts.findIndex(l => l.includes(n)), far = (n, to) => { let c = 0; for (; n; n--) { const at = where(n); if (at !== to) { c += 2 ** (n - 1); to = 3 - at - to; } } return c; }, all = count(posts), goal = far(all, 2) <= far(all, 1) ? 2 : 1;
    let to = goal, move = null; for (let n = all; n; n--) { const at = where(n); if (at !== to) { move = [at, to]; to = 3 - at - to; } } return move;
  }
  const sound = posts => Array.isArray(posts) && posts.length === POSTS && posts.every(p => Array.isArray(p) && p.every((n, i) => !i || n < p[i - 1])) && count(posts) >= LEAST && count(posts) <= DISCS && posts.flat().sort((a, b) => a - b).every((n, i) => n === i + 1); // a saved game that makes sense
  return { DISCS, LEAST, POSTS, fewest, count, start, top, can, solved, next, sound };
})();
