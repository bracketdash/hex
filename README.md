# Hex Helper

1. Go here: https://bracketdash.github.io/hex/
2. Pick the board size, from 5 × 5 to 11 × 11 (the size most often played; on a phone its hexes are small, so 7 × 7 is where it starts), and whether to play with the swap rule.
3. Play the game as normal: tap an empty hex to place a stone. Red goes first and joins the top and bottom edges; Blue joins the left and right. The last stone played has a small mark.
4. With the swap rule on, Blue's first turn shows a Swap button: Red's stone becomes a blue one at its mirror image (row and column traded), and Red moves next.
5. See the best next move as a faint, ringed stone (or the Swap button, lit up), with how the game will go: a forced win (and how soon), or the best try when it's lost.
6. To match a game already in progress, tap Edit board, tap hexes to change them (red, blue, empty), then tap Done. Switch whose turn it is at any time and undo moves (on a phone, with the arrow beside whose turn it is).
7. Or play against MinnieMax: the control bar has a row for each player: P1 for Red (who moves first) and P2 for Blue. Choose Low, Mid or High in one row and MinnieMax plays that side by itself, thinking that hard; Manual, the default, is you. *Highlight best move*, under the rows, shows you the best move on your turns; untick it to play on your own. Choose an effort in both rows to watch MinnieMax play itself.

## How it works

The suggestions come from [MinnieMax](https://github.com/bracketdash/minnie-max), which assumes both players play their best, so the suggested move is the one that holds up against the strongest reply. It gets about 1 second to think over a suggestion; when it plays a side, Low, Mid or High gives it about half a second, 1 second or 4.6 seconds.

Hex has a lot of moves (every empty hex), so it can't look far ahead: a few moves on 7 × 7, and two on 11 × 11. Beyond that it judges a board by how many more stones each player needs to join their edges, counting their own stones as free and the other's as walls, and then by how many hexes lie on routes that short, since more routes are harder to block. It finds both with a quick search out from each edge. It sees a forced win once it's within reach, and blocks one in the same way.

The board is a diamond: each row sits half a hex to the right of the one above, so a hex touches the two above it, the two beside it and the two below. The edges are drawn in each side's color along the outer sides of the hexes there.

## Built with

[MinnieMax](https://bracketdash.github.io/minnie-max/) does the thinking and draws the control bar, and [Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the stones, the size picker, the help window and the light / dark / system switch. Playset's utils plugin moves between cells with the arrow keys. All of it loads from jsDelivr, so the folder is just the page, `app.js` (the page's code), `hex.js` (the rules and scoring) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/hex.test.js` checks that the last move is found in random games. It also checks the neighbors, joining the edges, the swap rule, old saves and the scoring, checks MinnieMax against a plain search to the end of the game on 3 × 3 and 4 × 4 boards, and plays random games, making sure every full board has exactly one winner. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
