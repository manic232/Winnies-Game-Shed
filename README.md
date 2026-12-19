# Winnie's Game Shed

**v0.1 Beta**

A collection of tabletop games. There are two so far, with more to come:

- **Five Dive** for one to six players, people or computers, with 3D dice and a pencil-and-paper score sheet.
- **Draughts** (checkers in the US) for two players, people or computers, on a 3D board.

> **100% AI-generated.** All of the code, graphics and built-in sounds in this project were made by Claude (an AI by Anthropic), directed and tested by Michael Winn.

![Inside the shed](pictures/shed.jpg)

| Five Dive | Draughts |
| --- | --- |
| ![Five Dive](pictures/five-dive.jpg) | ![Draughts](pictures/draughts.jpg) |

## Running it

Download the zip file from [Releases](https://github.com/manic232/Winnie-s-Game-Shed/releases) and extract all of it to a folder of your own. Windows may check with you before opening the game the first time, because it came from the internet.

Double-click **`Winnie's Game Shed.vbs`**. It opens the Game Shed in its own window using Microsoft Edge, which comes with Windows. Nothing needs installing, and it works offline.

You can also open `game/index.html` in any up-to-date browser, but the scores are then kept by that browser. Use the `.vbs` file every time to keep them in one place.

### Portable

Players, scores and settings are kept in the `saves` folder beside the `.vbs` file, so you can move the whole folder, or copy it to a USB stick or another PC with Edge.

While you play, Edge works in a temporary folder (`%TEMP%\Winnies-Game-Shed-playing`). Closing the window copies the save back and deletes that folder. If the PC goes off mid-game, the next start picks up where you were. Don't play on two PCs at once from the same synced folder: the last one to close replaces the other's save.

The first screen is the inside of the shed, looking towards one corner, with the games in their boxes on a shelf. (In a narrow window you see one wall, straight on, so the boxes stay big enough to read.) Click a box to play it; the card under it says how the game's going and has its **Settings**. There's a dartboard on the wall, and a folding chair and card table for when everyone comes round. A spider lives in the cobweb in the corner, and goes for a wander every minute or two. (It stays at home if Windows is set to show fewer animations.) The window looks out over a village that changes with the seasons: blossom in spring, flowers in summer, turning leaves in autumn and snow in winter. After dark the cottages light up (see **Evening lighting**). Boxes get a little smaller and go onto more shelves as games are added. **The Shed** brings you back.

## Playing Five Dive

- **Roll** with the button or the space bar, up to three times a turn.
- **Click a die** to keep it. It moves to the small tray. Click it again to put it back.
- **Click a box** on the score sheet to choose it, then click it again (or **Write in ...**) to fill it in. Nothing is written until that second click.
- **Rules** explains how to play and how every box scores.
- About one throw in 30, a die bounces out of the tray. It still counts, and you can keep it or roll it again as usual.
- When the camera pulls back to show an escaped die, look around the table.
- A game in progress is saved as you go, so you can close the window and carry on later.
- **End game** stops a game early. It asks first, and a game ended this way doesn't count towards scores or statistics.
- When any game is over, you can play again, choose **Players & new game**, or go **Back to the shed**.

## Playing Draughts

- **Drag a piece** to the square you want, or **click the piece** and then **the square**. Click the piece again, or press Esc, to put it down.
- When you can take several pieces in a row, go straight to the last square to make all the jumps at once. If the way forks, you choose as you go.
- **If you can take a piece, you have to.** You can choose which one.
- Pieces that are taken get tossed beside the board. Where they land is simulated, so they flip, lean on each other and knock the pile about. Each player's pile is on their own right.
- A piece that reaches the far side becomes a king. Another piece of its colour goes on top, crown side up, taken from the other player's pile if there's one there. Every piece has a crown on its underside, so some show in the piles too.
- The slip of paper in the corner shows whose turn it is and how many pieces each side has taken.
- Under **Players & new game**, choose who has the dark and light pieces, and what colour or material each side is. Dark goes first. **Play again** swaps the sides each game, unless you turn that off in **Settings**. You sit nearest when you play a computer.
- **Offer a draw** or **Resign** to end a game early. A computer agrees to a draw if the game is well under way and it isn't ahead.

A game in progress is saved after every move. Five Dive and Draughts are saved separately, so you can have one of each on the go.

## Computer players

Under **Players & new game**, add a player and set **Played by** to a computer level. You can mix people and computers, or let computers play each other.

In Five Dive:

| Level | Average score |
| --- | --- |
| 1 Beginner | about 127 |
| 2 Casual | about 150 |
| 3 Steady | about 187 |
| 4 Sharp | about 215 |
| 5 Expert | about 245 |

The averages come from 2,000 test games a level (1,500 for Expert). The best possible play averages 254.6. Computers roll the same random dice as everyone else and see only their own card. They're left out of **Best games**, but appear under **Player records**.

In Draughts, each level usually beats the one below it. Beginner often makes careless moves, and Expert thinks for just over a second, usually looking 10 or more moves ahead.

## Table style

The table can be wood, stone, steel, grass or a tablecloth, and both games share it. The rest depends on the game:

- **Five Dive**: the felt colour, and what the dice trays are made of.
- **Draughts**: the board (16 choices: woods, marble, slate, granite and metals, or printed in colour), its frame, and the dark and light pieces (plastic, wood, marble or metal).

Most woods, stones and metals come as a table, a tray and a frame, so they can match. The sounds change with what you choose.

## Settings

Each game has its own **Settings**, both on the first screen and while you play. The ones that every game shares are in **General settings**, on the first screen (**The Shed** takes you there).

Five Dive:

- **Show possible scores** (off): pencils in what each open box would score.
- **Show running totals** (on): adds up the totals as you go. When off, they're filled in at the end.
- **Allow undo** (off): a player can take back the box they just filled in, until the next roll. This is locked once a game's first roll is made, so it can't be switched on partway through.

Draughts:

- **Show possible moves** (off): lights up the pieces you can move, and where the one you've picked up can go.
- **Swap sides each game** (on): **Play again** gives each player the other pieces.
- **Allow undo** (off): a player can take back their last move, and the computer's reply to it. This is locked once a game's first move is made.

General settings:

- **Evening lighting** (on): warm lamplight in the shed and over the table, or a low sun over the grass. **Off** gives daylight. **By time of day** follows the sun outside: the light fades in around sunset and out again around sunrise, earlier in winter and later in summer. It works out roughly where you are from the PC's time zone, without going online.
- **Marks and wear** (on): coffee stains and cup rings (but never on the draughts board or its slip of paper, which get scuffs), small tears in both felts, knocks on the trays and the board's frame (dents and digs in wood, chips in stone, scratches on metal), scuffs on the squares, tiny nicks in the dice and pieces, and folds, stains and a turned-down corner on the paper. In the shed, the sign's paint is flaking, the chair's paint is worn, there's a smear or two on the glass and the boxes are rubbed at the corners. The spider and its cobweb are always there. Each new game starts a different sheet. When off, the sheet is clean.
- **Sound volume**
- **Background sound** (on): repeats a recording of your own, if you've added one. See below.
- **Ask before exiting** (on)
- **Full screen** (off): fills the display at its native resolution, as a borderless window. F11 does the same. Browsers only allow it after a click, so at start-up it happens on your first one. Hold Esc to leave.

### Background sounds

The game comes without any. To add one, put a recording in the `background sounds` folder and name it after the table it goes with, such as `Grass.mp3` or `White marble.mp3`. `Any table.mp3` is used for every table that has no recording of its own. MP3, OGG, WAV, M4A, FLAC and Opus files work.

The end of a recording fades into its start, so it doesn't need to be made to loop. Each one has its own volume, under **General settings**. A file you add while playing is noticed when you open **General settings** or change the table.

[Freesound](https://freesound.org/) has free recordings, and there's a shortcut to it in the folder. Each has its own licence, so check it before sharing a copy of the game with recordings in it.

## Players and scores

**Players & new game** is where you add, edit and remove players. Click a name to switch them between playing and sitting out, so you can play on your own without removing anyone. Each player has their own dice colour, which you choose when starting a game of Five Dive. The same players are used in every game.

In Five Dive, **High scores** shows the ten best games by people, plus each player's best, average, games, wins and Five Dives. **Reset scores...** clears them, and the statistics, after asking you to confirm. Players are kept.

**Statistics** shows each player's results, scores over time, average for each box and the numbers they've rolled.

In Draughts, **Results** shows each player's games won, drawn and lost, the pieces they've taken, and the latest ten games. **Reset results...** clears them and leaves the Five Dive scores alone.

Scores are stored only in the game's `saves` folder.

## Rules

**Five Dive** is a five-dice game in the style of the traditional games Yacht and Generala. 3 and 4 of a kind score the total of all five dice. There's a 35-point upper bonus for 63 or more, and 100 points for each extra Five Dive when the Five Dive box holds 50. An extra Five Dive must go in its own upper box if that's open. If not, it can go in any open lower box for full marks, and if those are all filled, in any open upper box.

**Draughts** follows the usual British rules, also called English draughts or American checkers: an 8 by 8 board, 12 pieces each, dark first, and taking is compulsory. A piece that becomes a king ends its move there, and kings move one square at a time in any direction. It's a draw if the same position comes up three times with the same player to move, or after 40 moves each without a piece being taken or an uncrowned piece moving.

## Files

| File | What it does |
| --- | --- |
| `Winnie's Game Shed.vbs` | Start here |
| `saves` | Your players, scores and settings (made the first time you play) |
| `background sounds` | Recordings you've added |
| `game/rules.js` | Five Dive scoring and the random numbers |
| `game/physics.js` | How the dice tumble |
| `game/table3d.js` | Draws the table, dice, board and pieces |
| `game/props.js` | Shapes for the things around the table |
| `game/shed.js` | Draws the inside of the shed behind the list of games, and turns the page to match the wall |
| `game/furnishings.js` | The things in the shed: dartboard, folding chair, window, card table, and what's on the shelf |
| `game/village.js` | Paints the view from the window for each season, by day and at dusk |
| `game/spider.js` | The spider in the cobweb |
| `game/computer.js` | Five Dive's computer players |
| `game/draughts-rules.js` | The rules of draughts and its computer players |
| `game/draughts.js` | A game of draughts |
| `game/toss.js` | How the taken pieces tumble beside the board |
| `game/looks.js` | The choices in Table style |
| `game/daylight.js` | When it gets dark |
| `game/hand.js` | Handwritten numbers and the pencil |
| `game/paper.js` | The sheet of paper the scores are written on |
| `game/audio.js` | Sounds |
| `game/backdrop.js` | Plays the background recordings |
| `game/stats.js` | The Statistics window |
| `game/main.js` | The list of games, Five Dive's game flow, players, scores and settings |

In Five Dive, the numbers are picked at random before each throw. The throw is then simulated, and each die is turned beforehand so it lands on its number.

## Licence

[MIT](LICENSE)
