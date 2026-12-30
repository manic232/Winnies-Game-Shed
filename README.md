# Winnie's Game Shed

**v1.5**

A collection of tabletop games. There are twelve:

- **Five Dice** for one to six players, people or computers, with 3D dice and a pencil-and-paper score sheet.
- **Draughts** (checkers in the US) for two players, people or computers, on a 3D board.
- **Reversi** for two players, people or computers, with discs that turn over as they're trapped.
- **Chess** for two players, people or computers, with traditional or modern pieces.
- **4 In Line** for two players, people or computers, with a grid that stands on the table and discs you drop into it.
- **Peg Solitaire** for one player, with 14 boards of different shapes. Jump the pegs over each other until there's only one left.
- **Dominoes** for two to four players, people or computers, with six games to choose from. Four can play in pairs.
- **Backgammon** for two players, people or computers, with one game or a longer match, and a doubling cube if you want it.
- **Snakes and Ladders** for two to six players, people or computers. The snakes and ladders are laid out in new places for every game.
- **Battle at Sea** for two players, people or computers. Two people can play on the same PC, with their ships hidden between turns.
- **Mahjong**, the one-player game of clearing the board by matching pairs, with six layouts. Every deal can be cleared.
- **Letter Grid** for two to four players, people or computers. You can bluff, and the computers might challenge you.

> **100% AI-generated.** All of the code, graphics and built-in sounds in this project were made by Claude (an AI by Anthropic), directed and tested by Michael Winn. The only exceptions are the background recordings of the seasons and the rain, which are by real people. They're named in `Read me.txt` in the `sounds` folder.

## More AI slop?

AI yes, slop absolutely Not! I know that plenty of people see "made by AI" and stop reading, and I get it, there's a lot of lazy stuff about. This isn't that. The AI wrote the code, but the ideas and the decisions are mine, and a great deal of care went into getting it right.

The AI did get things wrong, and I didn't just shrug and leave them. I played it, wrote down everything that looked or felt off, and sent it back: about forty long lists of notes so far. When words weren't enough, I had it study pictures and videos of how real things look and move. For example:

- **The Newton's cradle.** The first few tries didn't swing like a real one. So I measured the one I have at home, filmed it with one, two and then three balls raised, and had the AI match the movement to my videos.
- **The spider.** Its legs didn't move like a spider's. I found a video of a realistic 3D rendering of one walking, partly in slow motion, and its whole walk was reworked from that. The birds outside the window had the same treatment, right down to their wingbeats.
- **The weather.** It doesn't just switch the rain on. The light goes dull first, over the village, in the shed and on the table you're playing at, and the shadows soften. Then the first drops fall, and it takes half a minute to get going, with the sound of it building up as it does. It eases off just as slowly, and afterwards it brightens up again little by little. The lamp comes on by itself as it gets dark. Daylight comes from working out where the sun really is, for the date and roughly where you are.

I've thoroughly tested everything myself, and before each release every game is also played right through, by day and by lamplight, to catch anything I've missed.

As for how many AI credits all this has used, let's just say that it's a very well-educated spider, and I've stopped looking at the number.

So please don't let the "AI" part put you off. Pull up a stool and have a game. If you do find something odd, tell me under Issues, and it'll go on the next list.

## Like the real thing

The whole reason for making this was realism. Most computer versions of these games play half of the game for you. They light up every move you could make, or stop you missing something. Here, you get what you'd get at a real table: the board, the pieces, and your own two eyes.

So **every kind of help is off to start with.** Draughts is a good example. If you can take a piece, you have to, but nobody points it out. If you try to move something else, you're only told that there's a piece to take somewhere, and it's up to you to find it. In Dominoes you have to spot for yourself that you can't go, in Letter Grid nobody checks your spelling, and in Mahjong you aren't told when you've run out of pairs.

If you'd like some help, perhaps while you're learning a game, it's all there for you to turn on: showing where you can move, taking moves back, or a few hints. You choose all of it before a game starts, and then it's fixed until the game's over. See [Settings](#settings).

## The shed

The Game Shed isn't just a menu. It's a place, and it gets on with its own life whether or not you're playing.

- **The seasons turn.** There's a sleepy English village outside the window, and it changes month by month: bare branches and the first buds, blossom, full summer green, leaves turning and blowing about, then snow. It follows the real date, and south of the equator the seasons are the other way round, as they should be.
- **The weather comes and goes.** Mostly it's dry, but now and then the sky clouds over, a shower comes across and the glass is covered in raindrops. It goes dull first, in the shed as well as outside, and stays dull while it lasts, and the light slowly comes back once it clears up. In winter it snows instead, and from December to February it's a grey sort of light even when it's dry. While the snow's at its thickest, some of it settles along the bottom of the window. In the colder months there's smoke from the chimneys too.
- **The day passes.** Daylight fades around the time the sun really sets where you are, earlier in winter and later in summer. The windows in the village light up and the lamp comes on over the table. In the morning it all goes back again. The colour of the daylight changes through the year too: cool in March, golden in summer, warmest of all in October, and grey in winter. At night the moon outside is the same shape as the real one. The clock on the wall tells the right time.
- **It's lived in.** Things are never put back in quite the same place, so the shed's a little different each time you open it. There's a mug of something hot steaming on the table, dead leaves have blown in, and the spider goes for a wander when it feels like it.
- **Some days are special.** Come back at different times of the year and keep your eyes open. We won't say when, or what to look for.

![Inside the shed](pictures/shed.jpg)

<table>
<tr>
<td width="33%" align="center"><img src="pictures/five-dice.jpg" width="100%" alt="Five Dice"><br><b>Five Dice</b></td>
<td width="33%" align="center"><img src="pictures/draughts.jpg" width="100%" alt="Draughts"><br><b>Draughts</b></td>
<td width="33%" align="center"><img src="pictures/reversi.jpg" width="100%" alt="Reversi"><br><b>Reversi</b></td>
</tr>
<tr>
<td width="33%" align="center"><img src="pictures/chess.jpg" width="100%" alt="Chess"><br><b>Chess</b></td>
<td width="33%" align="center"><img src="pictures/4-in-line.jpg" width="100%" alt="4 In Line"><br><b>4 In Line</b></td>
<td width="33%" align="center"><img src="pictures/peg-solitaire.jpg" width="100%" alt="Peg Solitaire"><br><b>Peg Solitaire</b></td>
</tr>
<tr>
<td width="33%" align="center"><img src="pictures/dominoes.jpg" width="100%" alt="Dominoes"><br><b>Dominoes</b></td>
<td width="33%" align="center"><img src="pictures/backgammon.jpg" width="100%" alt="Backgammon"><br><b>Backgammon</b></td>
<td width="33%" align="center"><img src="pictures/snakes-and-ladders.jpg" width="100%" alt="Snakes and Ladders"><br><b>Snakes and Ladders</b></td>
</tr>
<tr>
<td width="33%" align="center"><img src="pictures/battle-at-sea.jpg" width="100%" alt="Battle at Sea"><br><b>Battle at Sea</b></td>
<td width="33%" align="center"><img src="pictures/mahjong.jpg" width="100%" alt="Mahjong"><br><b>Mahjong</b></td>
<td width="33%" align="center"><img src="pictures/letter-grid.jpg" width="100%" alt="Letter Grid"><br><b>Letter Grid</b></td>
</tr>
</table>

## Running it

Download the zip file from [Releases](https://github.com/manic232/Winnies-Game-Shed/releases) and extract all of it to a folder of your own. Windows may check with you before opening the game the first time, because it came from the internet: if it says that it protected your PC, choose **More info** and then **Run anyway**.

Double-click **`Winnie's Game Shed.exe`**. It opens the Game Shed in its own window using Microsoft Edge, which comes with Windows. Nothing needs installing, and everything works offline except playing a friend online and checking for updates. On a laptop with two graphics chips, it asks Edge to use the faster one.

You can also open `game/index.html` in any up-to-date browser, but the scores are then kept by that browser. Use the `.exe` every time to keep them in one place.

### Portable

Players, scores and settings are kept in the `saves` folder beside the `.exe`, so you can move the whole folder, or copy it to a USB stick or another PC with Edge.

The size and place of the window are kept there too, if you turn on **Remember the window's size and position**.

While you play, Edge works in a temporary folder (`%TEMP%\Winnies-Game-Shed-playing`). Closing the window copies the save back and deletes that folder. Only what Edge has worked out for your graphics card is kept, in `%TEMP%\Winnies-Game-Shed-graphics`, so the shed opens much faster after the first time. **Clear cache**, under **Settings** and then **General**, deletes it as you close the game, if anything ever looks wrong. The next start is then a slower one. If the PC goes off mid-game, the next start picks up where you were. Don't play on two PCs at once from the same synced folder: the last one to close replaces the other's save.

The first screen is the inside of the shed, looking towards one corner, with the games in their boxes on a shelf. (It's laid out the same whatever the size of the window, and the whole of it is made bigger or smaller to fit. The window won't stay smaller than about 1280 × 720, so there's always enough room to read it.) Point at a box and it comes forward a little; click it to play. If it isn't on the table already, its box is brought over, opened and unpacked. While a game's on the table its box is off the shelf, leaning against the wall underneath. The card where it stood says how the game's going and has its **Settings**. There's a dartboard on the wall, a card table and two stools under the window, with a steaming mug of coffee on its coaster, a waste paper basket, a lamp hanging over it, a small electric heater that's on in autumn and winter, and a rug on the floor. The calendar under the dartboard shows today's date, with a different game for each month. Posters from old tournaments and notes about the games are pinned to the walls, and the clock above the window tells the right time. The last game you played is set out on the table, just as you left it: click the game or the table to walk over and carry on. You play right there, with the rest of the shed still round you. A spider lives in the cobweb in the corner, and goes for a wander every minute or two. (It stays at home if Windows is set to show fewer animations, and **Arachnophobia mode** gets rid of it.) Nothing is put back in quite the same place, so each time you start the games are in a different order and a little crooked on the shelf, there are different posters and notes on the walls, and the darts, the mug, the stools, the basket and the leaves on the floor have moved. The window looks out over a village that changes with the seasons: blossom in spring, flowers in summer, turning leaves in autumn and snow in winter. Every so often it rains, or snows in winter, and clears up again. By day a bird or two might fly over, and after dark the cottages light up (see **Lighting**). The boxes are different sizes, as real ones would be. **Leave table** brings you back.

**Help**, under the sign, is a short page on finding your way round: playing a game, getting a better view, playing a friend online, and what to do if something's not right. **F1** opens it too, in the shed or at a table, and puts it away again.

**Rules**, at the top of every game, is written for someone who's never played it. It covers what everything's called, how a turn goes, how the game ends and how it's scored, with pictures and examples. It opens as wide as it needs to, and when it still doesn't all fit, the buttons at the top jump to each part.

There are three resets under **Settings** on the first screen, in the **General** tab, and each asks you to confirm. One that has nothing to put back is greyed out. **Reset settings** puts all the general and game settings back to how they were at the start, and keeps your scores, results and players. **Reset the shed** puts back everything you've changed in **Customise your shed**. **Reset everything** ends every game, clears the players, scores and results, and puts every setting back, but leaves the shed as you've arranged it.

## Playing Five Dice

- **Roll** with the button or the space bar, up to three times a turn. You can also click the dice to make your first roll.
- **Click a die** to keep it. It moves to the small tray. Click it again to put it back.
- **Click a box** on the score sheet to choose it, then click it again (or **Write in ...**) to fill it in. Nothing is written until that second click.
- About one throw in 30, a die bounces out of the tray. It still counts, and you can keep it or roll it again as usual.
- When the camera pulls back to show an escaped die, look around the table.
- A game in progress is saved as you go, so you can close the window and carry on later, and next time it opens where you left off: at the table with your game, or in the shed.
- **End game** stops a game early. It asks first, and a game ended this way doesn't count towards scores or statistics.
- When any game is over, you can play again, choose **New game**, or **Leave table**, which takes you back to where you can see the shelf. Clicking anywhere away from the game, on the shed or on the bare table round it, does the same as **Leave table**, at any time. (The pointer waves goodbye where it would.) When somebody wins, you get a shower of tiny pieces from the game.

## Playing Draughts

- **Drag a piece** to the square you want, or **click the piece** and then **the square**. Click the piece again, or press Esc, to put it down.
- When you can take several pieces in a row, go straight to the last square to make all the jumps at once. If the way forks, you choose as you go.
- **If you can take a piece, you have to.** You can choose which one.
- **Spot captures yourself**, in **Settings**, is how you'd play with a real board, and is on to start with. You're not told when there's a piece to take, and you make every jump one at a time. If you miss one, the move isn't allowed and you have to look again.
- Pieces that are taken get tossed beside the board. Where they land is simulated, so they flip, lean on each other and knock the pile about. Each player's pile is on their own right.
- A piece that reaches the far side becomes a king. Another piece of its colour goes on top, crown side up, taken from the other player's pile if there's one there. Every piece has a crown on its underside, so some show in the piles too.
- The slip of paper in the corner shows whose turn it is and how many pieces each side has taken.
- Under **New game**, choose who has the dark and light pieces, and what colour or material each side is. Dark goes first. **Play again** swaps the sides each game, unless you turn that off in **Settings**. You sit nearest when you play a computer.
- **Offer a draw** or **Resign** to end a game early. A computer agrees to a draw if the game is well under way and it isn't ahead.

## Playing Reversi

- **Click a square** to put a disc there, or **drag one** to it from your piles beside the board. Press Esc while dragging to put it back.
- A disc has to trap at least one of the other player's, in a straight line between it and another of yours. Everything it traps turns over to your colour.
- If you can't go, you miss that turn, and a message says so.
- The slip of paper in the corner shows whose turn it is and how many discs each side has.
- Under **New game**, choose who has the dark and light discs, and what colour or material each side is. Dark goes first. **Play again** swaps the sides each game, unless you turn that off in **Settings**. You sit nearest when you play a computer.
- **Resign** ends a game early.

## Playing Chess

- **Drag a piece** to the square you want, or **click the piece** and then **the square**. Click the piece again, or press Esc, to put it down.
- If you can't make a move, a message says why, such as when it would leave your king in check.
- To **castle**, move the king two squares towards the rook. The rook follows.
- A pawn that reaches the far side can become a queen, a rook, a bishop or a knight, and you choose from pictures of them. It's swapped for one that's been taken, or a spare if there isn't one.
- Pieces that are taken stand beside the board, on the right of whoever took them. The slip of paper in the corner shows whose turn it is and how many each side has taken.
- Under **New game**, choose who has the light and dark pieces, and what colour or material each side is. Light goes first. **Play again** swaps the sides each game, unless you turn that off in **Settings**. You sit nearest when you play a computer.
- **Offer a draw** or **Resign** to end a game early. A computer agrees to a draw only late in a game, when it isn't winning.

## Playing 4 In Line

- **Point at a column** and your disc waits above it. **Click** to drop it in. You can also **drag a disc** over from your pile, or press **1** to **7** for the columns from left to right. Press Esc while dragging to put it back.
- Discs fall as far as they can, with a bounce. Get four of yours in a row to win: across, straight up, or diagonally. The four that did it light up.
- The slip of paper in the corner shows whose turn it is and how many discs each player has left.
- Under **New game**, choose who goes first (or leave it to chance), who has which discs, and what colour or material they are. **Play again** lets the other player start, unless you turn that off in **Settings**. You each keep your colour.
- For a new game, the bar under the grid slides out, the discs drop through and everyone gets theirs back.
- **Resign** ends a game early.

## Playing Peg Solitaire

- **Click a peg** to pick it up, then click the hole it should jump to. You can also **drag** it there. Click it again, or press Esc, to put it back.
- A peg jumps over the one next to it, into the empty hole straight after, and the one it jumped over comes off the board. The game ends when nothing can jump. One peg left means you've solved it.
- Under **New game**, choose one of 14 boards: Classic, Star, Pyramid, Trapezoid, Square, European, Cross, Asymmetric, Rhombus, German, Triangle, Diamond, Snowflake or Hexagonal. Every one of them can be solved.
- **Finish in the circled hole**, in **Settings**, makes it harder: the last peg has to end up in the hole with a circle round it.
- The slip of paper in the corner shows how many pegs are left, and your best so far on that board.
- Pegs you've jumped over are thrown to one side of the board, and knock about any already lying there.
- **Give up** ends a game early. **Play again** starts the same board again.

## Playing Dominoes

- **Click a domino** to pick it up, then click one of the lit places. If there's only one place it can go, it goes straight there. You can also **drag** it. Click it again, or press Esc, to put it back.
- Under **New game**, choose one of six games:
  - **Draw**: the usual game. Match the number at either end of the line, and if you can't, pick up until you can.
  - **Block**: the same without picking up. If you can't go, you knock and miss your turn.
  - **Fives and Threes**: the British pub game. You score when the two ends add up to a multiple of five or three.
  - **All Fives**: you score when the ends add up to a multiple of five, and the first double can be played on from all four sides.
  - **Cross**: the first five dominoes make a cross, and then there are four ends to play on.
  - **Matador**: numbers that touch have to add up to seven instead of matching.
- **Just one round**, in **Settings**, makes a quick game. Otherwise you play round after round until someone has enough points.
- **Place them yourself** is how you'd play with real dominoes, and is on to start with. Nothing lights up and nothing goes down by itself: you pick up any domino and put it at the end you think it goes, and it won't stay there if it doesn't fit. You also have to spot when you can't go, and take a spare one or knock. If you'd like some help, turn it off in **Settings** before you start.
- **Play in pairs**, in **Settings**, is for four players. Partners sit across the table from each other and share a score.
- When two or more people play on the same PC, everyone's dominoes stay hidden until the next player clicks to show theirs.
- The slip of paper in the corner shows how many dominoes each player has left, and the score.
- **Rules** explains all six games. **End game** stops one early, and it won't count.

## Playing Backgammon

- **Never played?** **Rules** starts with a picture of the board and goes through the game a step at a time. If you try something that isn't allowed, the message under the board tells you why.
- **Roll** to start: one die each, and the higher number goes first, unless you choose who does under **New game**. After that, click the dice, or press **Roll** or the space bar, at the start of each turn.
- **Click a checker** and then where it should go, or **drag** it. It can use one of your numbers, or both in one go if there's somewhere to land on the way.
- A die goes back to the tray on the left when you've used it, so the ones on the board are what you still have to play.
- **Take it back** undoes your moves one at a time until you press **Done**, as you could on a real board. Once you've pressed it, they stay.
- **Length**, in **Settings**, is one game, or the first to 3, 5 or 7 points. A win is worth 1 point, a gammon 2 and a backgammon 3.
- **Doubling cube**, also in **Settings**, is for longer matches and is off to start with. Before rolling, you can offer to play for twice as much. The other player has to take it or give up that game.
- The slip of paper in the corner shows how far each player still has to go, and the score of the match.
- **Resign** gives the game or match to the other player.

## Playing Snakes and Ladders

- **Roll** by clicking the die, or with the button or the space bar. Then count the squares and **click** the one your counter should go to. You can also **drag** it there. It won't go on the wrong square.
- Now and then, as in Five Dice, the die bounces out of the tray. It still counts.
- Ladders take you up and snakes take you down, if you stop on the end of one. The counter does that part by itself.
- Each player's counter can be any of the plain colours and materials. Pick them under **New game** or, at any time, under **Table style**. If you pick someone else's, you swap.
- **Finishing**, in **Settings**, is what happens when you roll more than you need to reach 100: you stay where you are, go back by the extra, or finish anyway.
- **Another throw for a six** is in **Settings** too, and is off to start with.
- **Play again** gives the first turn to the next player. **End game** stops one early, and it won't count.

## Playing Battle at Sea

- **Put your ships out** on the flat part of the board, in front of you. They wait on the table beside it. **Click** one to pick it up and click again to put it down, or **drag** it. R, the middle or right mouse button, the wheel or **Turn it round** gives it a quarter turn, so it can point any of four ways. **Put them anywhere** sets them all out for you. Press **Ready** when you're happy.
- **Click a place on the upright part** to fire at it. A peg from the pile at your side of the board goes into the hole, red for a hit and white for a miss, and you're told when you sink something.
- When two people are playing, ships are hidden between turns. Press **Show my fleet** to check on yours.
- **Another shot after a hit**, in **Settings**, lets you keep firing until you miss. It's off to start with.
- The slip of paper in the corner shows how many ships each player has left, which have been sunk, and how many shots have been fired.
- When a game ends you can see where everything was. **Play again** lets the other player fire first, and **Resign** gives them the game.

## Playing Mahjong

- **Click a tile, then another that matches it**, and they both come off. Click it again, or press Esc, to put it back.
- A tile can only go if there's nothing on top of it, and its left or right side is clear. If it can't, the message under the board says why.
- Under **New game**, choose one of six layouts: Turtle, Fortress, Pyramid, Arena, Four winds or Little hill. The first five use all 144 tiles, and Little hill uses 72.
- Flowers match any other flower, and seasons any other season. **Rules** goes through the rest of the tiles.
- You're not told when there are no pairs left, unless you turn that on in **Settings**. **Give up** ends the game, and **Try these again** deals the same tiles in the same places.

## Playing Letter Grid

- Everyone draws a letter from the bag to see who goes first, and they're shown on the board. The nearest to A starts, and a blank beats everything. You can choose who starts under **New game** instead.
- **Drag a letter** from your rack to a square, or click it and then click the square. Click it again to take it back. When your word's finished, press **Play**, or Enter.
- If you use a blank, you're asked which letter it is. It shows in red on the board, and scores nothing.
- Drag letters along your rack to change their order, or press **Shuffle**. **Swap letters** puts some back in the bag for new ones, and uses up your turn. So does **Pass**.
- Nobody checks your spelling. If you don't believe a word, press **Challenge** before you take your own turn. If it isn't in the word list, it comes back off and scores nothing, but if it is, you miss a turn. The computers challenge too.
- When two or more people are playing on the same PC, letters stay hidden until the next player presses **Show my letters**.
- The slip of paper in the corner shows the scores, and how many letters are left in the bag.

A game in progress is saved after every move in every game but Five Dice, which is saved after every throw and score. Every game is saved separately, so you can have one of each on the go.

## Pausing

**Pause**, at the top of every game, or the P key, stops everything where it is: the dice, the pieces, the pencil, the sounds and the computer players. **Carry on**, P or Esc starts it again.

## Who goes first

When there are two or more of you, **Who goes first** under **New game** lets you choose who starts, whether it's a person or a computer, or leave it to chance. In Draughts, Reversi and Chess, whoever you choose gets the colour that goes first. Backgammon, Dominoes and Letter Grid decide it the traditional way, with a roll, the highest double or a letter from the bag, unless you choose somebody. When you play a friend online, the game decides.

## Computer players

There are ten, the same ones in every game. They're always listed under **New game**: click one to play against it. You can mix people and computers, or let computers play each other.

| Level | Name | Average in Five Dice |
| --- | --- | --- |
| 1 | Horace | about 77 |
| 2 | Willy | about 114 |
| 3 | Monty | about 142 |
| 4 | Wally | about 162 |
| 5 | Dizzy | about 186 |
| 6 | Ted | about 199 |
| 7 | Dan | about 216 |
| 8 | Maroc | about 230 |
| 9 | Luxor | about 246 |
| 10 | Sentinel | about 254 |

The averages come from 1,000 test games a level. Sentinel plays Five Dice as well as it can be played, which averages 254.6, but there's still luck in the dice, so anyone can beat it on a good day. It spends the first few seconds of a game working out what every possible card is worth. Computers roll the same random dice as everyone else and see only their own card. They're left out of **Best games**, but appear under **Player records**.

In Draughts, Reversi, Chess and 4 In Line, each level usually beats the one below it. Horace often moves without looking. Sentinel thinks for up to 6 seconds a move (now and then up to 10 in Draughts, if its first idea turns out badly). It looks about 10 to 20 moves ahead, and plays out the last part of a game of Reversi all the way to the end. How far it gets depends on how fast the PC is. In test games it beat Luxor 43 times out of 48 in Draughts and drew the rest, and won 33 out of 36 in Reversi, with only a fifth to a quarter of its usual thinking time. In Chess it knows a few dozen of the usual openings, and looks about 12 to 15 moves ahead in the middle of a game, counting each player's separately. It won 16 of 18 test games against Luxor and drew the other two, again with a fifth of its usual time. In 4 In Line, whoever starts can always win by playing perfectly, and Sentinel knows how: it won all 32 of the test games it started. Go first yourself if you want a chance.

In Dominoes, the computers see only their own dominoes and what's been played, the same as you. The better ones notice which numbers the others couldn't go on, and work out what they're likely to be holding. There's a lot of luck in what you're dealt, so a higher level wins a little more often, not every time.

In Backgammon, the computers learned by playing over five million games against themselves. They roll the same random dice as you and can't see what's coming. Nobody wins every time, but over a lot of games each level comes out ahead of the one below: in test games Luxor beat Dizzy 72 times in 100, and Horace only once or twice. Sentinel also checks its best moves against every roll you could have next.

In Battle at Sea, the computers know only what you'd know: where they've fired, and what they were told. Horace fires almost anywhere and needs about 74 shots to sink a fleet. From the middle upwards they search in a chequered pattern, and the best ones work out where the ships that are left could still fit. Sentinel needs about 44 shots.

In Letter Grid, the computers see only their own letters and the board. The lower levels know everyday words and mostly play short ones. The higher ones know rarer words and find better places for them, and Sentinel also thinks about which letters are worth keeping. The higher the level, the more likely they are to notice a word that isn't real. They never bluff themselves.

Snakes and Ladders is all luck, so every computer player is as good as any other.

You can call the computer players something else: click **Rename** beside one under **New game**. They keep their level and their results, and there's a button to go back to their usual name.

Computer players you added yourself in v0.1 are kept if they've played a game, at the nearest new level.

## Playing a friend online

Every game for two or more can be played with a friend who's at another computer, one against one. You both need a copy of the Game Shed, the same version, and an internet connection. There are no accounts, lobbies or strangers.

1. Both click **Multiplayer**, under the sign on the first screen, and type your names.
2. One of you clicks **Get a code** and tells the other the eight numbers. The other types them in and clicks **Join**. **Cancel** stops looking and closes the window.
3. Pick any game, and choose your friend in **Who's playing?**, under **Friends online**. They're asked if they'd like to play, and off you go.

- Your friend stays on the list, so next time you both just click **Connect** beside each other's name. No code's needed.
- If you lose touch, the two computers look for each other again and carry on from the same place. If one of you closes the game, it's kept, and **Connect again** at the table picks it up when you're both back.
- While you're connected there's a **Chat** button in the corner. It opens a window for talking to each other, and you can drag either of them wherever you like. New messages show on the button while it's closed. What's said is forgotten when you close the Game Shed. If your friend has version 1.1 or older you can still play, but not chat.
- Whoever asks for the game chooses how it's played, such as the length of a match. Helpful settings are your own. **Undo** is off, and you can't pause for your friend.
- Leaving a game part-way ends it for both of you, and it doesn't count.

**It won't work for everybody.** The game goes straight from one computer to the other, and some home, work and mobile networks don't allow that. It tells you if that's what has happened. Trying a different network, such as a phone's hotspot, sometimes helps.

**What it uses.** Nothing here is contacted until you ask to play online. Then a free public service, [PeerJS](https://peerjs.com/), looks up the code and introduces the two computers, with help from public servers run by Google and Cloudflare that tell each computer its own internet address. Your names, moves and messages go straight to your friend, encrypted, and aren't sent to those services. As with any direct connection, each computer can see the other's internet address, so only play with people you know.

## Table style

Every game has the same six woods to choose from: oak, walnut, mahogany, pine, maple and ebony. They're there for tables, dice trays, boards, frames and pieces, so everything can match. Every game is played on the same table, the one in the shed. Its top can be any of those, or a cloth in one of eight colours, and its edge and legs, and the stools, can be any of them too. Changing it in one game changes it in all of them, and it's in the shed's own **Settings** too, under **Appearance**. The rest depends on the game:

- **Five Dice**: the felt colour, and what the dice trays are made of.
- **Draughts**: the board (10 choices: pairs of the woods, or printed in colour), its frame, and the dark and light pieces.
- **Reversi**: the board (17 choices: any of the woods, felt in the same eight colours as Five Dice, or painted in three), its frame, and the dark and light sides of the discs.
- **Chess**: traditional or modern pieces, the board (the same 10 as Draughts), its frame, and the dark and light pieces.
- **4 In Line**: the grid, its stand, and each player's discs. The grid and stand come in the plain colours too.
- **Peg Solitaire**: the board and the pegs, in any of the same woods and colours.
- **Dominoes**: the dominoes and their spots, in any of the same woods and colours. They can't both be the same.
- **Backgammon**: the playing surface (the same 17 choices as Reversi's board), the points (the same 10 pairs as Draughts), the board's frame, and each player's checkers.
- **Snakes and Ladders**: the board (the same 10 choices as Draughts), its frame, the snakes and the ladders (all one colour, or **Mixed** for a different colour each), the lining of the dice tray (the same 17 choices as Reversi's board), and each player's counter.
- **Battle at Sea**: the sea (the same 17 choices again), the board's frame, the ships (which can be steel too), and the pegs for hits and misses.
- **Mahjong**: the tiles and their backs, the playing surface (the same 17 choices) and the board's frame. The pictures on the tiles get lighter on a dark set.
- **Letter Grid**: the letters and the racks, the board (the same 17 choices), its frame, and the colour of the cloth bag.

Pieces and discs also come in ivory and six plain colours. Both sides have the same choices, but they can't both use the same one. **New game** has the same list for them, with the same pictures: click the name of the material to open it. The sounds change with what you choose.

Changes show on the table straight away. **Done** keeps them, and **Cancel** or Esc puts everything back as it was. **Settings** and **New game** work the same way. In any window, clicking outside it is the same as **Cancel**, or **Done** if it has no **Cancel**. If you've just picked a game off the shelf, cancelling **Who's playing?** takes you back to the shed.

## Settings

Everything starts off set to how you'd play in real life, so anything that helps you or does part of the job for you is off until you turn it on. Each game has its own **Settings**, both on the first screen and while you play. The ones that every game shares are under the **Settings** button below the sign on the first screen, in tabs (**Leave table** takes you there).

Everything you can choose about how a game's played is in its **Settings**. The **Who's playing?** window that opens before a game has a **Game settings** button, which takes you to the same place. They're in two parts. The ones under **Setup Options** can't be changed once a game's under way. They're how long the game is, any special rules, and everything that helps you play: undo, hints, showing where you can move, and telling you when you're stuck. If you press **New game**, you can change them there for the next one. The rest, under **Anytime Options**, are about how it looks and how you handle the pieces, and can be changed whenever you like.

Five Dice:

- **Show possible scores** (off): pencils in what each open box would score.
- **Show running totals** (on): adds up the totals as you go. When off, they're filled in at the end.
- **Allow undo** (off): a player can take back the box they just filled in, until the next roll.
- **Allow hints** (off): adds a button that points out something good to do. You still have to do it yourself. Each player gets three in a game and no more, and the results say how many they had. Every game has this but Snakes and Ladders, and there are none when you're playing a friend online.

Draughts:

- **Spot captures yourself** (on): you're not told when there's a piece to take. When it's on, **Show possible moves** isn't used.
- **Show possible moves** (off): lights up the pieces you can move, and where the one you've picked up can go.
- **Swap sides each game** (on): **Play again** gives each player the other pieces.
- **Allow undo** (off): a player can take back their last move, and the computer's reply to it.
- **Allow hints** (off): the same as in Five Dice.

Reversi:

- **Show possible moves** (off): lights up every square where you can put a disc.
- **Show if a square is allowed** (off): puts a ring in the square you're pointing at if you could put a disc there.
- **Show the number of discs** (on): keeps count on the slip of paper. When off, it's filled in at the end.
- **Swap sides each game** (on) and **Allow undo** (off): the same as in Draughts.
- **Allow hints** (off): the same as in Five Dice.

Chess:

- **Show possible moves** (off): lights up the pieces you can move, where the one you've picked up can go, and what it can take.
- **Letters and numbers** (on): a to h and 1 to 8 round the edge of the board.
- **Swap sides each game** (on) and **Allow undo** (off): the same as in Draughts.
- **Allow hints** (off): the same as in Five Dice.

4 In Line:

- **Show where it will land** (off): lights up the place your disc would drop into when you point at a column.
- **Pick up each disc** (off): click your pile to pick a disc up before you choose a column. When off, there's one ready each time.
- **Take turns going first** (on): **Play again** lets the other player start.
- **Allow undo** (off): the same as in Draughts.
- **Allow hints** (off): the same as in Five Dice.

Peg Solitaire:

- **Finish in the circled hole** (off): the last peg has to end up in the hole with a circle round it.
- **Show possible jumps** (off): lights up the pegs that can jump, and where the one you've picked up can go.
- **Allow undo** (off): takes back your jumps one at a time, right to the start.
- **Allow hints** (off): the same as in Five Dice, if there's still a way to finish that it can find.

Dominoes:

- **Just one round** (off): a quick game, instead of playing until someone reaches the score that wins it.
- **Play in pairs** (off): four players make two pairs.
- **Place them yourself** (on): you put each one where you think it goes. When it's on, **Show what you can play** isn't used.
- **Show what you can play** (off): lights up the dominoes that fit somewhere.
- **Tell me when I can't go** (off): when you're placing them yourself, says so if nothing fits.
- **Hide dominoes between turns** (on): when two or more people are playing, keeps each player's dominoes turned away until they ask to see them.
- **Allow undo** (off): takes back what you did last, and anything the computers did after it.
- **Allow hints** (off): the same as in Five Dice.

Backgammon:

- **Length** (one game): or the first to 3, 5 or 7 points.
- **Doubling cube** (off): in a longer match, you can offer to play for twice as much.
- **Show where you can move** (off): lights up the checkers that can move, and where the one you've picked up can go. Handy while you're learning.
- **Allow undo** (off): takes back your last turn, and anything the computer did after it. If that means rolling again, the dice may well come up differently.
- **Allow hints** (off): the same as in Five Dice.

Snakes and Ladders:

- **Finishing** (exact number only): what happens when you roll more than you need to reach 100.
- **Another throw for a six** (off): anyone who rolls a six goes again.
- **Move counters for me** (off): after you roll, your counter goes to the right square by itself.
- **Allow undo** (off): takes back your last throw, and any after it.

Battle at Sea:

- **Another shot after a hit** (off): you keep firing until you miss.
- **Hide ships between turns** (on): when two people are playing, keeps each player's ships out of sight until they ask to see them.
- **Take sunk ships off the board** (on): a ship that's been sunk is lifted out and laid beside the board, as the printed rules say. The red pegs on the upright part stay where they are, so you can see where it was, and turn a duller red so they don't look like hits on a ship that's still afloat. When off, the ship stays put as well.
- **Allow undo** (off): takes back your last shot, and the computer's reply to it.
- **Allow hints** (off): the same as in Five Dice. It points out a good place to fire, going only by the pegs you can see.

Mahjong:

- **Show which tiles are free** (off): lights up the ones you could take now.
- **Allow hints** (off): adds a button that points out a pair you can take, up to three times in a game. The results say how many hints you had.
- **Tell me when I'm stuck** (off): says so when there are no pairs left to take.
- **Allow undo** (off): puts pairs back one at a time, right to the start.

Letter Grid:

- **Only allow real words** (off): looks up every word before it goes down, so there's nothing to challenge.
- **No penalty for a wrong challenge** (off): challenging a real word doesn't cost you your turn.
- **Show the score before you play** (off): adds it up while you're putting the letters down.
- **Tell me when I can't go** (off): says so when there's no word you could make.
- **Allow undo** (off): takes back your last turn, and any after it.
- **Allow hints** (off): the same as in Five Dice, but it only lights up some of your letters and the squares they could go on. What the word is, you'll have to work out.
- **Hide letters between turns** (on): when two or more people are playing, keeps each player's letters turned away until they ask to see them.

The shed's own settings, which are in five tabs (**Appearance**, **View**, **Sound**, **General** and **Updates**):

- **Viewing angle** (medium): **Top down view**, **Lower view** or **Higher view**, at the top of most games, changes it while you play. If your mouse has buttons at the side, forward gives you a higher view and back a lower one. **Low** is how you'd see the game sitting at the table, which makes dominoes that are standing up easier to read. **Medium** looks down from higher up. **Top down** looks straight down on it, in the games where that works: Draughts, Reversi, Backgammon, Snakes and Ladders, Dominoes, Letter Grid, Mahjong and Peg Solitaire. Your dominoes or letters lie flat so you can read them, and the other games use **Medium**.
- **Starting view** (halfway): how close you are when a game opens: zoomed in, halfway or zoomed out. **Zoom in** or **Zoom out**, at the top of every game, or the mouse wheel, goes from one to the next while you play.
- **Table top** (green cloth) and **Table/stool set** (oak): the same choices as in **Table style**. The stools are always made of the same thing as the table.
- **Remember each game's view** (on): every game opens at the angle and zoom you last used for it, so chess can be low and close while Mahjong is seen from above. **Viewing angle** and **Starting view** can't be changed while it's on, and a game you haven't changed yet goes by those.
- **Lighting** (by time of day): daylight, or warm lamplight in the shed and over the table. You can have either of them always, but **By time of day** follows the sun outside: the light fades in around sunset and out again around sunrise, earlier in winter and later in summer. It works out roughly where you are from the PC's time zone, without going online.
- **Weather** (as it comes): mostly dry, with a shower now and then, or snow in winter. You can also keep it dry, or have it rain or snow all the time.
- **Aged look** (on): dented corners on the games' boxes, coffee stains and cup rings (but never on the boards or their slips of paper, which get scuffs), small tears in both felts, knocks on the trays and the boards' frames (dents and digs), scuffs on the squares, tiny nicks in the dice, pieces and discs, years of handling (grubby patches on pale pieces and boards, the shine rubbed off dark ones, and some more than others), and folds, stains and a turned-down corner on the paper. In the shed, the walls are weathered and damp near the floor, with a few holes from darts that missed. The dartboard is full of holes, the card table is faded and stained, the paint on the sign is flaking, the lamp's rusty, the rug's threadbare, the posters and notes are yellow and torn, and leaves and mud have come in on people's boots. Each new game starts a different sheet. When off, the sheet is clean.
- **Picture quality** (high): how finely the shed and the games are drawn. If they're slow or jerky on your computer, **Medium** or **Low** is a little softer, but much less work for it. If your graphics card isn't being used at all, which is very slow, the game tells you when it opens, with what usually puts it right.
- **Always at full sharpness** (off): for faster computers. Usually the picture's a little rougher while the view's moving, as when you go to a table or zoom in and out, so that it moves smoothly. This keeps it sharp all the way.
- **Customise your shed**: lets you drag things about in the shed, resize them with the mouse wheel, and turn them, though not through anything solid. Most things have a width and a depth (or a height) of their own. They change together, until you untick **Keep its shape**. A few things take turns through the year, and you can choose which of them you see while you arrange it. The posters and notes are different each time you visit, but you can choose one, and tick **Always hang this one here** to keep it. The weather waits until you've finished. The village outside can be zoomed in or out. Whatever you move stays there every time, and everything else is still left somewhere a little different. Untick **Show in the shed** to put away anything you'd rather do without, such as the clock, the rug, the spider or the cardboard boxes. To put a game away, choose **Games on the shelves** and untick it: its place on the shelf is left empty, and its scores and any game in progress are kept for when you want it back. The boxes are in a different order each time you visit, but drag one onto another and they swap over, and from then on they stay in your order. (Untick **Always keep them in this order**, under **Games on the shelves**, to go back to how it was.) **Put this one back** and **Reset to defaults** undo it. **Copy layout** and **Paste layout** let you keep a layout, or send it to a friend. **Reset settings** doesn't change it.
- **Arachnophobia mode** (off): keeps the spider out of the shed. Only its cobweb is left. If you've put the spider away in **Customise your shed**, there's nothing for this to do.
- **Master volume** (80%): how loud everything in the Game Shed is.
- **Game sounds** (50%): just the sounds the games make, such as pieces being moved, taken and tossed aside.
- **Background sound** (on): quietly plays a recording of the season, and of the rain when there is any. See below.
- **Ask before exiting** (on): checks before the Game Shed closes, whether you press **Exit** or the X in the corner of the window.
- **Graphics cache**: what's kept to make the shed open quickly. **Clear cache** deletes it when you close the game, and it's made again next time. This is only there when you start the game with its .exe.
- **Full screen** (on): fills the display at its native resolution, as a borderless window. F11 does the same. To leave, move the mouse to the top of the screen and click the button there, or hold Esc.
- **Remember the window's size and position** (off): opens the Game Shed the size you left it, and in the same place. When off, it opens at its usual size in the middle of the screen every time.
- **Start in full screen** (on): goes full screen every time you open the Game Shed. If you open `game/index.html` in a browser yourself, it has to wait for your first click.
- **Check for updates**: a button that asks GitHub whether there's a newer version.
- **Check automatically** (on): does that each time you open the Game Shed, and tells you once if there's a new one. It needs the internet, and if it can't get through it says nothing. It only looks: nothing's downloaded, and nothing about you or your games is sent.

### Background sounds

The recordings are in the `sounds` folder. To use your own instead, put them there with the same names:

- `spring-summer.mp3` plays in spring and summer.
- `autumn-winter.mp3` plays in autumn and winter.
- `rain.mp3` plays on top of either while it's raining outside the shed.

You don't need all three, and you can turn them off with **Background sound**. The seasons follow the date and where you are in the world. The sound carries on from the shed into every game and back again, without starting over. The recordings for the seasons fade away as night falls and come back in the morning, because the village is asleep. The rain doesn't: day or night, it builds up to the volume you've set for it as a shower gets going, and fades as it eases off. MP3, OGG, WAV, M4A, FLAC and Opus files work.

The end of a recording fades into its start, so it doesn't need to be made to loop. Each one has its own volume, under **Settings** and then **Sound**: one for spring and summer, one for autumn and winter, and one for the rain. Any of them can be turned right down to **Off**. You hear the season's own recording, or the rain, for a moment while you set it, even after dark or when it's dry, so you can get the mix right. The slider for the other half of the year does nothing until its time comes, and says so. A file you add while playing is noticed when you open **Settings**.

[Freesound](https://freesound.org/) has free recordings, and there's a shortcut to it in the folder. Each has its own licence, so check it before sharing a copy of the game with your own recordings in it. The ones that come with the game belong to the people who made them, and the game's own licence doesn't cover them. `Read me.txt` in the folder says who they are and what their licences are.

## Players and scores

**New game** is where you add, edit and remove players. Click a name to switch them between playing and sitting out, so you can play on your own without removing anyone. Everyone shares one set of dice, and you choose the colour under **New game** in Five Dice, Backgammon and Snakes and Ladders, or under **Table style** at any time. The same players are used in every game.

In Five Dice, **High scores** shows the ten best games by people, plus each player's best, average, games, wins and how many times they've rolled five of a kind. **Reset scores...** clears them, and the statistics, after asking you to confirm. Players are kept.

**Statistics** shows each player's results, scores over time, average for each box and the numbers they've rolled.

In Draughts, **Results** shows each player's games won, drawn and lost, the pieces they've taken, and the latest ten games. Reversi's is the same, with each player's biggest win, Chess counts checkmates, and 4 In Line shows the fewest discs each player has won with. Peg Solitaire shows the games each player has solved, how many of those ended in the circled hole, and the best result on each board. Dominoes shows games won, drawn and lost, and which of the six games each player wins most. Backgammon counts gammons. Snakes and Ladders shows the fewest throws each player has won with, and how many snakes and ladders they've landed on. Battle at Sea shows the fewest shots, and how many of them hit. Mahjong shows how often each player has cleared each layout, and the fewest tiles they've had left. Letter Grid shows each player's best score, and the best move they've made. **Reset results...** clears one game's results and leaves the others alone.

Scores are stored only in the game's `saves` folder.

## Rules

**Five Dice** is in the style of the traditional games Yacht and Generala. 3 and 4 of a kind score the total of all five dice. There's a 35-point upper bonus for 63 or more, and 100 points for each extra five of a kind when the Five Dice box holds 50. An extra one must go in its own upper box if that's open. If not, it can go in any open lower box for full marks, and if those are all filled, in any open upper box.

**Draughts** follows the usual British rules, also called English draughts or American checkers: an 8 by 8 board, 12 pieces each, dark first, and taking is compulsory. A piece that becomes a king ends its move there, and kings move one square at a time in any direction. It's a draw if the same position comes up three times with the same player to move, or after 40 moves each without a piece being taken or an uncrowned piece moving.

**Reversi** starts with two discs of each colour in the middle of an 8 by 8 board, and dark goes first. Every disc has to trap at least one other. A player who can't go misses that turn, and the game ends when neither can. Whoever has more discs wins, and 32 each is a draw.

**Chess** follows the usual international rules, including castling, en passant and swapping a pawn that gets across. It's a draw by stalemate, when neither side has enough pieces left for a checkmate, if the same position comes up three times with the same player to move, or after 50 moves each without a piece being taken or a pawn moving. These happen by themselves, with no need to claim them. There's no clock.

**4 In Line** is played on the usual grid, seven columns wide and six high, with 21 discs each. The first player to get four in a row wins. If the grid fills up first, it's a draw.

**Peg Solitaire** pegs jump up, down, left and right, but never diagonally, on Classic, Pyramid, Square, European, Cross, Asymmetric, Rhombus, German and Diamond. On Star, Trapezoid, Triangle, Snowflake and Hexagonal each row sits half a hole along from the next, so pegs can jump in six directions. Classic, European, German and Triangle follow well-known boards, and the others are this game's own versions of the shape, made so that there's a hole in the middle that the last peg can end up in. **Finish in the circled hole** uses that one. The only exception is European, where the last peg can never be in the exact middle, so it uses the closest hole that's possible.

**Dominoes** uses a set of 28, up to double six. There are no single official rules, so these follow [Pagat](https://www.pagat.com/domino/) and [Masters Games](https://www.mastersofgames.com/rules/dominoes-rules.htm), and the in-game **Rules** say exactly how each one is played here. In Draw, the last two spare dominoes are never picked up.

**Backgammon** follows the usual international rules: you have to use both numbers if you can, or the higher one if only one can be used, and doubles are played four times. In a match with the doubling cube, there's no doubling in the first game after someone gets within a point of winning (the Crawford rule). There's no rule for automatic doubles, and no extra for doubling straight back.

**Snakes and Ladders** is played on the usual 100 squares with one die. Everyone starts beside the board. There are eight snakes and eight ladders, put in different places for each game, and none of them cross. There's always a snake on 97, 98 or 99, but it could be a long one or a short one.

**Battle at Sea** is the classic version: two 10 by 10 grids, and five ships of 5, 4, 3, 3 and 2 places. They can touch each other. You take turns to fire one shot, and you're told when a ship is sunk and which one it was.

**Mahjong** here is the solitaire game played with Mahjong tiles, not the one for four players. It uses the full set of 144, including the flowers and seasons. The tiles are dealt by taking a finished layout apart two at a time, so there's always a way to clear it, but it's easy to take the wrong pair.

**Letter Grid** is a crossword game with its own board, bonus squares and letter values. There are 100 letters, and 50 extra points for using all seven at once. You need seven letters in the bag to swap any. The game ends when someone runs out of letters, or when everyone has passed twice running. It has its own list of about 179,000 words, with British and American spellings, made from two free ones: ENABLE, which is in the public domain, and [SCOWL](http://wordlist.aspell.net/). Racist words and other slurs can't be played at all.

## Files

| File | What it does |
| --- | --- |
| `Winnie's Game Shed.exe` | Start here |
| `saves` | Your players, scores and settings (made the first time you play) |
| `sounds` | The background recordings, and who made them |
| `launcher` | What the `.exe` is made from: a small program that opens the game in Edge and looks after your saves. `launcher.cs` says how to build it yourself |
| `game/rules.js` | Five Dice scoring and the random numbers |
| `game/physics.js` | How the dice tumble |
| `game/table3d.js` | Draws the table, dice, boards, pieces and discs |
| `game/props.js` | Shapes for the things around the table |
| `game/shed.js` | Draws the inside of the shed behind the list of games, and turns the page to match the wall |
| `game/furnishings.js` | The things in the shed: dartboard, window, card table and stools, the cards, the heater, the basket, and what's on the shelf |
| `game/plant.js` | The house plant |
| `game/village.js` | Paints the view from the window for each month, by day and at dusk |
| `game/life.js` | Smoke, leaves and anything else that moves in the village |
| `game/villagers.js` | The people who walk about in it |
| `game/weather.js` | The rain and snow outside the window |
| `game/steam.js` | The steam coming off the mug of coffee |
| `game/spider.js` | The spider in the cobweb |
| `game/rearrange.js` | **Customise your shed**, for moving, resizing and turning the things in it |
| `game/updates.js` | Looks for a newer version of the game |
| `game/graphics.js` | Asks for the faster graphics chip, and says so if the graphics card isn't being used |
| `game/litter.js` | The leaves and mud on the shed floor |
| `game/pinups.js` | The posters and notes on the shed walls, the rug and the clock's face |
| `game/computer.js` | The ten computer opponents, and how they play Five Dice |
| `game/draughts-rules.js` | The rules of draughts and its computer players |
| `game/draughts.js` | A game of draughts |
| `game/reversi-rules.js` | The rules of Reversi and its computer players |
| `game/reversi.js` | A game of Reversi |
| `game/chess-rules.js` | The rules of chess and its computer players |
| `game/chessmen.js` | The shapes of the chess pieces |
| `game/chess.js` | A game of chess |
| `game/four-rules.js` | The rules of 4 In Line and its computer players |
| `game/rack.js` | The shapes of its grid and discs |
| `game/four.js` | A game of 4 In Line |
| `game/peg-rules.js` | The rules of Peg Solitaire and its 14 boards |
| `game/pegboard.js` | The shapes of the boards and pegs |
| `game/pegtoss.js` | How the pegs you take fly, tumble and settle |
| `game/peg.js` | A game of Peg Solitaire |
| `game/domino-rules.js` | The rules of the six domino games and their computer players |
| `game/bones.js` | The shapes of the dominoes, and how the line bends to fit the table |
| `game/dominoes.js` | A game of Dominoes |
| `game/gammon-rules.js` | The rules of Backgammon and its computer players |
| `game/gammonboard.js` | The shapes of the board, points and doubling cube |
| `game/gammon.js` | A game of Backgammon |
| `game/solids.js` | Helps to build the shapes for the next four games |
| `game/snakes-rules.js` | The rules of Snakes and Ladders, and how each new board is laid out |
| `game/snakesboard.js` | Its board, with the snakes and ladders printed on it, and the shapes of the counters |
| `game/snakes.js` | A game of Snakes and Ladders |
| `game/sea-rules.js` | The rules of Battle at Sea and its computer players |
| `game/seaboard.js` | The shapes of its board, ships and pegs |
| `game/sea.js` | A game of Battle at Sea |
| `game/mahjong-rules.js` | The rules of Mahjong, its layouts and how it deals |
| `game/mahjongset.js` | The shapes of its tiles and board, and the pictures on them |
| `game/mahjong.js` | A game of Mahjong |
| `game/letters-rules.js` | The rules of Letter Grid and its computer players |
| `game/words.js` | The words that count in it, and where they came from |
| `game/lettersboard.js` | The shapes of its board, letters, racks and bag |
| `game/letters.js` | A game of Letter Grid |
| `game/hints.js` | The hints, for anyone who's turned them on |
| `game/undo.js` | Taking back a move in the games that don't do it for themselves |
| `game/pointer.js` | The mouse pointers: a dart for the shed, and an arrow for the games |
| `game/thinking.js` | Lets the computer players in all of those think in the background |
| `game/tiletoss.js` | How the Mahjong tiles you take tumble and settle beside the board |
| `game/toss.js` | How the taken pieces tumble beside the board |
| `game/looks.js` | The choices in Table style |
| `game/rulepics.js` | Draws the pictures in the Rules windows |
| `game/daylight.js` | When it gets dark |
| `game/hand.js` | Handwritten numbers and the pencil |
| `game/paper.js` | The sheet of paper the scores are written on |
| `game/audio.js` | Sounds |
| `game/backdrop.js` | Plays the background recordings |
| `game/chat.js` | The window for chatting to a friend while you're connected |
| `game/online.js` | Joins two computers up, and keeps a game the same on both |
| `game/stats.js` | The Statistics window |
| `game/games.js` | The list of games, and what each one's page file has in it |
| `game/dice-page.js`, `game/chess-page.js` and so on | One for each game: its box, buttons, settings and Rules window. A new game only needs files of its own, and their lines in `index.html` |
| `game/unbox.js` | Taking a game out of its box and setting it up when you choose it, with the bigger ones folded away inside |
| `game/bits.js` | The shower of tiny pieces when somebody wins |
| `game/boxwear.js` | The dents and scuffs on the games' boxes |
| `game/main.js` | The shed itself, Five Dice's game flow, players, scores and the shared settings |

In Five Dice, the numbers are picked at random before each throw. The throw is then simulated, and each die is turned beforehand so it lands on its number.

## Licence

Copyright (c) 2026 Michael Winn. All rights reserved, except as allowed by the [PolyForm Strict License 1.0.0](LICENSE).

You're welcome to download the game and play it for free. You can't sell it, share copies of it, or make changed versions of it. If a friend would like it, please send them the link to this page.
