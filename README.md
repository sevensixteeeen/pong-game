# Sudoku

A quiet, self-contained Sudoku game that runs entirely in the browser. No installs, no accounts, no internet needed.

## Play

Open `index.html` in any modern browser. That's it.

## Features

- Four difficulties: Easy, Medium, Hard, and Expert
- Every puzzle is generated fresh and checked to have exactly one solution
- Pencil notes with a 3×3 notes preview
- Three hints per game
- Mistake tracking that never ends your game
- Undo, erase, pause, and a running timer
- Live digit counts showing how many of each number remain
- Automatic saving, so you can close the tab and pick up where you left off
- Immersive dark theme with a fixed one-screen layout — no scrolling at any size
- Responsive design for desktop, tablet, and phone, including landscape
- Keyboard support throughout

## Controls

| Action | Keyboard | Mouse / touch |
| --- | --- | --- |
| Select a cell | Arrow keys | Click / tap |
| Place a number | `1`–`9` | Number pad |
| Erase | `Backspace` / `Delete` / `0` | Erase |
| Toggle notes | `N` | Notes |
| Hint | `H` | Hint |
| Undo | `Ctrl+Z` / `Cmd+Z` | Undo |
| Pause / resume | `P` / `Esc` | Timer's pause button |

## Files

- `index.html` — page structure
- `styles.css` — visual design and responsive layout
- `sudoku.js` — puzzle generation and uniqueness solver
- `app.js` — game state, interactions, and autosave
- `favicon.svg` — tab icon
