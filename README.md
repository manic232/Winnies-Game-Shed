# Winnie's Game Shed

**v0.2 Beta**

A collection of tabletop games. There are seven so far, with more to come:

- **Five Dice** for one to six players, people or computers, with 3D dice and a pencil-and-paper score sheet.
- **Draughts** (checkers in the US) for two players, people or computers, on a 3D board.
- **Reversi** for two players, people or computers, with discs that turn over as they're trapped.
- **Chess** for two players, people or computers, with traditional or modern pieces.
- **4 In Line** for two players, people or computers, with a grid that stands on the table and discs you drop into it.
- **Peg Solitaire** for one player, with 14 boards of different shapes. Jump the pegs over each other until there's only one left.
- **Dominoes** for two to four players, people or computers, with six games to choose from. Four can play in pairs.

> **100% AI-generated.** All of the code, graphics and built-in sounds in this project were made by Claude (an AI by Anthropic), directed and tested by Michael Winn.

![Inside the shed](pictures/shed.jpg)

| Five Dice | Draughts | Reversi | Chess | 4 In Line | Peg Solitaire | Dominoes |
| --- | --- | --- | --- | --- | --- | --- |
| ![Five Dice](pictures/five-dice.jpg) | ![Draughts](pictures/draughts.jpg) | ![Reversi](pictures/reversi.jpg) | ![Chess](pictures/chess.jpg) | ![4 In Line](pictures/4-in-line.jpg) | ![Peg Solitaire](pictures/peg-solitaire.jpg) | ![Dominoes](pictures/dominoes.jpg) |

## Running it

Download the zip file from [Releases](https://github.com/manic232/Winnie-s-Game-Shed/releases) and extract all of it to a folder of your own. Windows may check with you before opening the game the first time, because it came from the internet.

Double-click **`Winnie's Game Shed.vbs`**. It opens the Game Shed in its own window using Microsoft Edge, which comes with Windows. Nothing needs installing, and it works offline.

You can also open `game/index.html` in any up-to-date browser, but the scores are then kept by that browser. Use the `.vbs` file every time to keep them in one place.

### Portable

Players, scores and settings are kept in the `saves` folder beside the `.vbs` file, so you can move the whole folder, or copy it to a USB stick or another PC with Edge.

While you play, Edge works in a temporary folder (`%TEMP%\Winnies-Game-Shed-playing`). Closing the window copies the save back and deletes that folder. If the PC goes off mid-game, the next start picks up where you were. Don't play on two PCs at once from the same synced folder: the last one to close replaces the other's save.

The first screen is the inside of the shed, looking towards one corner, with the games in their boxes on a shelf. (In a narrow window you see one wall, straight on, so the boxes stay big enough to read.) Click a box to play it; the card under it says how the game's going and has its **Settings**. There's a dartboard on the wall, a card table and stool under the window, with a game of patience set out and a mug of coffee on the go, and a small electric heater that's on in autumn and winter. A spider lives in the cobweb in the corner, and goes for a wander every minute or two. (It stays at home if Windows is set to show fewer animations, and **Arachnophobia mode** gets rid of it.) Nothing is put back in quite the same place, so each time you start the games are in a different order and a little crooked on the shelf, the cards have been dealt again, and the darts, the mug, the stool and the leaves on the floor have moved. The window looks out over a village that changes with the seasons: blossom in spring, flowers in summer, turning leaves in autumn and snow in winter. Every so often it rains, or snows in winter, and clears up again. After dark the cottages light up (see **Evening lighting**). The boxes are all the same size, and go onto more shelves as games are added. **The Shed** brings you back.

## Playing Five Dice

- **Roll** with the button or the space bar, up to three times a turn.
- **Click a die** to keep it. It moves to the small tray. Click it again to put it back.
- **Click a box** on the score sheet to choose it, then click it again (or **Write in ...**) to fill it in. Nothing is written until that second click.
- **Rules** explains how to play and how every box scores.
- About one throw in 30, a die bounces out of the tray. It still counts, and you can keep it or roll it again as usual.
- When the camera pulls back to show an escaped die, look around the table.
- A game in progress is saved as you go, so you can close the window and carry on later.
- **End game** stops a game early. It asks first, and a game ended this way doesn't count towards scores or statistics.
- When any game is over, you can play again, choose **New game**, or go **Back to the shed**.

## Playing Draughts

- **Drag a piece** to the square you want, or **click the piece** and then **the square**. Click the piece again, or press Esc, to put it down.
- When you can take several pieces in a row, go straight to the last square to make all the jumps at once. If the way forks, you choose as you go.
- **If you can take a piece, you have to.** You can choose which one.
- **Spot captures yourself**, under **New game**, is for more of a challenge. You're not told when there's a piece to take, and you make every jump one at a time. If you miss one, the move isn't allowed and you have to look again. It can't be changed during a game.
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
- Under **New game**, choose who goes first, who has which discs, and what colour or material they are. **Play again** lets the other player start, unless you turn that off in **Settings**. You each keep your colour.
- For a new game, the bar under the grid slides out, the discs drop through and everyone gets theirs back.
- **Resign** ends a game early.

## Playing Peg Solitaire

- **Click a peg** to pick it up, then click the hole it should jump to. You can also **drag** it there. Click it again, or press Esc, to put it back.
- A peg jumps over the one next to it, into the empty hole straight after, and the one it jumped over comes off the board. The game ends when nothing can jump. One peg left means you've solved it.
- Under **New game**, choose one of 14 boards: Classic, Star, Pyramid, Trapezoid, Square, European, Cross, Asymmetric, Rhombus, German, Triangle, Diamond, Snowflake or Hexagonal. Every one of them can be solved.
- **Finish in the circled hole** makes it harder: the last peg has to end up in the hole with a circle round it.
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
- **Just one round** makes a quick game. Otherwise you play round after round until someone has enough points.
- **Place them yourself** is for more of a challenge. Nothing lights up and nothing goes down by itself: you pick up any domino and put it at the end you think it goes, and it won't stay there if it doesn't fit. You also have to spot when you can't go, and take a spare one or knock. It can't be changed during a game.
- **Play in pairs** is for four players. Partners sit across the table from each other and share a score.
- When two or more people play on the same PC, everyone's dominoes stay hidden until the next player clicks to show theirs.
- The slip of paper in the corner shows how many dominoes each player has left, and the score.
- **Rules** explains all six games. **End game** stops one early, and it won't count.

A game in progress is saved after every move in Draughts, Reversi, Chess, 4 In Line, Peg Solitaire and Dominoes. Every game is saved separately, so you can have one of each on the go.

## Pausing

**Pause**, at the top of every game, or the P key, stops everything where it is: the dice, the pieces, the pencil, the sounds and the computer players. **Carry on**, P or Esc starts it again.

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

Computer players you added yourself in v0.1 are kept if they've played a game, at the nearest new level.

## Table style

Every game has the same materials to choose from: oak, walnut, mahogany, pine, maple, ebony, white marble, black marble, granite, slate and steel. They're there for tables, dice trays, board frames and pieces, so everything can match. The table can be grass too, and every game shares it. The rest depends on the game:

- **Five Dice**: the felt colour, and what the dice trays are made of.
- **Draughts**: the board (15 choices: pairs of the materials, or printed in colour), its frame, and the dark and light pieces.
- **Reversi**: the board (22 choices: any of the materials, felt in the same eight colours as Five Dice, or painted in three), its frame, and the dark and light sides of the discs.
- **Chess**: traditional or modern pieces, the board (the same 15 as Draughts), its frame, and the dark and light pieces.
- **4 In Line**: the grid, its stand, and each player's discs. The grid and stand come in the plain colours too.
- **Peg Solitaire**: the board and the pegs, in any of the same colours and materials.
- **Dominoes**: the dominoes and their spots, in any of the same colours and materials. They can't both be the same.

Pieces and discs also come in seven plain colours. Both sides have the same choices, but they can't both use the same one. **New game** has the same list for them, with the same pictures: click the name of the material to open it. The sounds change with what you choose.

Changes show on the table straight away. **Done** keeps them, and **Cancel** or Esc puts everything back as it was. **Settings** and **New game** work the same way. In any window, clicking outside it is the same as **Cancel**, or **Done** if it has no **Cancel**.

## Settings

Each game has its own **Settings**, both on the first screen and while you play. The ones that every game shares are in **General settings**, on the first screen (**The Shed** takes you there).

Five Dice:

- **Show possible scores** (off): pencils in what each open box would score.
- **Show running totals** (on): adds up the totals as you go. When off, they're filled in at the end.
- **Allow undo** (off): a player can take back the box they just filled in, until the next roll. This is locked once a game's first roll is made, so it can't be switched on partway through.

Draughts:

- **Spot captures yourself** (off): the same choice as under **New game**. When it's on, **Show possible moves** isn't used.
- **Show possible moves** (off): lights up the pieces you can move, and where the one you've picked up can go.
- **Swap sides each game** (on): **Play again** gives each player the other pieces.
- **Allow undo** (off): a player can take back their last move, and the computer's reply to it. This is locked once a game's first move is made.

Reversi:

- **Show possible moves** (off): lights up every square where you can put a disc.
- **Show the number of discs** (on): keeps count on the slip of paper. When off, it's filled in at the end.
- **Swap sides each game** (on) and **Allow undo** (off): the same as in Draughts.

Chess:

- **Show possible moves** (off): lights up the pieces you can move, where the one you've picked up can go, and what it can take.
- **Letters and numbers** (on): a to h and 1 to 8 round the edge of the board.
- **Swap sides each game** (on) and **Allow undo** (off): the same as in Draughts.

4 In Line:

- **Show where it will land** (off): lights up the place your disc would drop into when you point at a column.
- **Take turns going first** (on): **Play again** lets the other player start.
- **Allow undo** (off): the same as in Draughts.

Peg Solitaire:

- **Show possible jumps** (off): lights up the pegs that can jump, and where the one you've picked up can go.
- **Allow undo** (off): takes back your jumps one at a time, right to the start. It can't be changed during a game.

Dominoes:

- **Place them yourself** (off): the same choice as under **New game**. When it's on, **Show what you can play** isn't used.
- **Show what you can play** (off): lights up the dominoes that fit somewhere.
- **Hide dominoes between turns** (on): when two or more people are playing, keeps each player's dominoes turned away until they ask to see them.
- **Allow undo** (off): takes back what you did last, and anything the computers did after it. It can't be changed during a game.

General settings:

- **Viewing angle** (medium): **Low** is how you'd see the game sitting at the table, which makes dominoes that are standing up easier to read. **Medium** looks down from higher up.
- **Evening lighting** (on): warm lamplight in the shed and over the table, or a low sun over the grass. **Off** gives daylight. **By time of day** follows the sun outside: the light fades in around sunset and out again around sunrise, earlier in winter and later in summer. It works out roughly where you are from the PC's time zone, without going online.
- **Marks and wear** (on): coffee stains and cup rings (but never on the boards or their slips of paper, which get scuffs), small tears in both felts, knocks on the trays and the boards' frames (dents and digs in wood, chips in stone, scratches on metal), scuffs on the squares, tiny nicks in the dice, pieces and discs, and folds, stains and a turned-down corner on the paper. In the shed, the walls are weathered and damp near the floor, with a few holes from darts that missed. The dartboard is full of holes, the card table is faded and stained, the paint on the sign is flaking, and leaves and mud have come in on people's boots. Each new game starts a different sheet. When off, the sheet is clean.
- **Arachnophobia mode** (off): keeps the spider out of the shed. Only its cobweb is left.
- **Sound volume**
- **Background sound** (on): repeats a recording of your own, if you've added one. See below.
- **Ask before exiting** (on)
- **Full screen** (off): fills the display at its native resolution, as a borderless window. F11 does the same. Browsers only allow it after a click, so at start-up it happens on your first one. Hold Esc to leave.

### Background sounds

The game comes without any. To add one, put a recording in the `sounds` folder and name it after the table it goes with, such as `Grass.mp3` or `White marble.mp3`. `Any table.mp3` is used for every table that has no recording of its own. MP3, OGG, WAV, M4A, FLAC and Opus files work.

The end of a recording fades into its start, so it doesn't need to be made to loop. Each one has its own volume, under **General settings**. A file you add while playing is noticed when you open **General settings** or change the table.

[Freesound](https://freesound.org/) has free recordings, and there's a shortcut to it in the folder. Each has its own licence, so check it before sharing a copy of the game with recordings in it.

## Players and scores

**New game** is where you add, edit and remove players. Click a name to switch them between playing and sitting out, so you can play on your own without removing anyone. Each player has their own dice colour, which you choose when starting a game of Five Dice. The same players are used in every game.

In Five Dice, **High scores** shows the ten best games by people, plus each player's best, average, games, wins and how many times they've rolled five of a kind. **Reset scores...** clears them, and the statistics, after asking you to confirm. Players are kept.

**Statistics** shows each player's results, scores over time, average for each box and the numbers they've rolled.

In Draughts, **Results** shows each player's games won, drawn and lost, the pieces they've taken, and the latest ten games. Reversi's is the same, with each player's biggest win, Chess counts checkmates, and 4 In Line shows the fewest discs each player has won with. Peg Solitaire shows the games each player has solved, how many of those ended in the circled hole, and the best result on each board. Dominoes shows games won, drawn and lost, and which of the six games each player wins most. **Reset results...** clears one game's results and leaves the others alone.

Scores are stored only in the game's `saves` folder.

## Rules

**Five Dice** is in the style of the traditional games Yacht and Generala. 3 and 4 of a kind score the total of all five dice. There's a 35-point upper bonus for 63 or more, and 100 points for each extra five of a kind when the Five Dice box holds 50. An extra one must go in its own upper box if that's open. If not, it can go in any open lower box for full marks, and if those are all filled, in any open upper box.

**Draughts** follows the usual British rules, also called English draughts or American checkers: an 8 by 8 board, 12 pieces each, dark first, and taking is compulsory. A piece that becomes a king ends its move there, and kings move one square at a time in any direction. It's a draw if the same position comes up three times with the same player to move, or after 40 moves each without a piece being taken or an uncrowned piece moving.

**Reversi** starts with two discs of each colour in the middle of an 8 by 8 board, and dark goes first. Every disc has to trap at least one other. A player who can't go misses that turn, and the game ends when neither can. Whoever has more discs wins, and 32 each is a draw.

**Chess** follows the usual international rules, including castling, en passant and swapping a pawn that gets across. It's a draw by stalemate, when neither side has enough pieces left for a checkmate, if the same position comes up three times with the same player to move, or after 50 moves each without a piece being taken or a pawn moving. These happen by themselves, with no need to claim them. There's no clock.

**4 In Line** is played on the usual grid, seven columns wide and six high, with 21 discs each. The first player to get four in a row wins. If the grid fills up first, it's a draw.

**Peg Solitaire** pegs jump up, down, left and right, but never diagonally, on Classic, Pyramid, Square, European, Cross, Asymmetric, German and Diamond. On Star, Trapezoid, Rhombus, Triangle, Snowflake and Hexagonal each row sits half a hole along from the next, so pegs can jump in six directions. Classic, European, German, Diamond and Triangle follow well-known boards, and some of the others are this game's own versions of the shape. On Star, European, Diamond and Hexagonal the last peg can never be in the exact middle, so **Finish in the circled hole** uses the closest hole that's possible.

**Dominoes** uses a set of 28, up to double six. There are no single official rules, so these follow [Pagat](https://www.pagat.com/domino/) and [Masters Games](https://www.mastersofgames.com/rules/dominoes-rules.htm), and the in-game **Rules** say exactly how each one is played here. In Draw, the last two spare dominoes are never picked up.

## Files

| File | What it does |
| --- | --- |
| `Winnie's Game Shed.vbs` | Start here |
| `saves` | Your players, scores and settings (made the first time you play) |
| `sounds` | Recordings you've added |
| `game/rules.js` | Five Dice scoring and the random numbers |
| `game/physics.js` | How the dice tumble |
| `game/table3d.js` | Draws the table, dice, boards, pieces and discs |
| `game/props.js` | Shapes for the things around the table |
| `game/shed.js` | Draws the inside of the shed behind the list of games, and turns the page to match the wall |
| `game/furnishings.js` | The things in the shed: dartboard, window, card table and stool, the cards, the heater, and what's on the shelf |
| `game/village.js` | Paints the view from the window for each season, by day and at dusk |
| `game/weather.js` | The rain and snow outside the window |
| `game/spider.js` | The spider in the cobweb |
| `game/litter.js` | The leaves and mud on the shed floor |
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
| `game/thinking.js` | Lets the computer players in all of those think in the background |
| `game/toss.js` | How the taken pieces tumble beside the board |
| `game/looks.js` | The choices in Table style |
| `game/daylight.js` | When it gets dark |
| `game/hand.js` | Handwritten numbers and the pencil |
| `game/paper.js` | The sheet of paper the scores are written on |
| `game/audio.js` | Sounds |
| `game/backdrop.js` | Plays the background recordings |
| `game/stats.js` | The Statistics window |
| `game/main.js` | The list of games, Five Dice's game flow, players, scores and settings |

In Five Dice, the numbers are picked at random before each throw. The throw is then simulated, and each die is turned beforehand so it lands on its number.

## Licence

Copyright (c) 2026 Michael Winn. All rights reserved, except as allowed by the [PolyForm Strict License 1.0.0](LICENSE).

You're welcome to download the game and play it for free. You can't sell it, share copies of it, or make changed versions of it. If a friend would like it, please send them the link to this page.
