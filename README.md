# Pong and Sudoku

Two browser games written in plain HTML, CSS and JavaScript. There is nothing to install or build.

| Game | Play | Code |
|---|---|---|
| **Pong**: beat the computer to 11 points | [Play Pong](https://sevensixteeeen.github.io/pong-game/) | [`index.html`](index.html) |
| **Sudoku**: a fresh puzzle every game, in four difficulties | [Play Sudoku](https://sevensixteeeen.github.io/pong-game/sudoku/) | [`sudoku/`](sudoku/) |

## Pong

You play the left paddle and the computer plays the right.

| Action | Control |
|---|---|
| Move your paddle | Mouse over the court, or `↑` / `↓` |
| Start again | **Reset Game** button |

- The ball speeds up sideways by 5% on every paddle hit, so long rallies get harder.
- Hitting the ball away from the middle of your paddle changes its angle.
- The computer can be beaten: its paddle is slower than yours on the arrow keys, and it only moves once the ball is more than 35px from its paddle's centre.

Pong is best on a computer. The court is a fixed 800 × 400px and there are no touch controls yet.

## Sudoku

Choose Easy, Medium, Hard or Expert. Every puzzle is checked to have exactly one solution.

- Pencil notes, undo, and three hints per game
- Mistakes are counted but never end the game
- Saves automatically, so you can close the tab and carry on later
- Works on desktop, tablet and phone, with full keyboard support

The controls are listed in the [Sudoku README](sudoku/README.md).

## Run it on your computer

```bash
git clone https://github.com/sevensixteeeen/pong-game.git
cd pong-game
```

Then open `index.html` for Pong or `sudoku/index.html` for Sudoku in any modern browser.

## Files

```
pong-game/
├── index.html        Pong: page, styles and game code
├── sudoku/
│   ├── index.html    page structure
│   ├── styles.css    design and responsive layout
│   ├── sudoku.js     puzzle generator and solver
│   ├── app.js        game state, controls and autosave
│   ├── favicon.svg   tab icon
│   └── README.md     features and controls
├── LICENSE
└── README.md
```

## Change how Pong plays

These values are all in the script in `index.html`:

| To change | Edit | Now |
|---|---|---|
| Computer's speed | `computerPaddle.speed` | `4.5` |
| Your speed on the arrow keys | `playerPaddle.speed` | `6` |
| How far the ball gets before the computer reacts | the two `35`s in `update()` | `35` |
| Speed gained per hit | the two `1.05`s in `update()` | `1.05` |
| Points needed to win | the two `11`s in `checkGameWin()` | `11` |

## Ideas for later

- Touch controls and a court that fits phone screens in Pong
- Pause button, difficulty levels and sound in Pong
- Two-player Pong

## License

[MIT](LICENSE)
