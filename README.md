# Pong Game

A single-file Player vs. Computer Pong game built with HTML5 Canvas, CSS, and vanilla JavaScript. Move your paddle with the mouse or arrow keys and race the AI to 11 points.

**Play it live:** https://sevensixteeeen.github.io/pong-game/

---

## 1. Tech Stack
Everything lives in one file, `index.html`, HTML markup, CSS (in a `<style>` block), and JavaScript (in a `<script>` block). No build step, no dependencies, no separate assets.

## 2. File Structure
```
pong-game/
├── index.html
├── LICENSE
└── README.md
```

---

## 3. How to Run
```bash
# just open it, no server required
open index.html      # macOS
start index.html      # Windows
```

---

## 4. Controls

| Action | Input |
|---|---|
| Move your paddle (left) | Mouse Y-position, or `↑` / `↓` arrow keys |
| Reset the game | "Reset Game" button |

The right paddle is controlled by the computer, there's no second-player mode.

**Win condition:** first to 11 points. On a win, an alert shows the final score and the game resets to 0-0.

---

## 5. Game Objects

| Object | Details |
|---|---|
| Canvas | 800 × 400px, dark navy background (`#1a1a2e`) |
| Paddles | 10px wide × 80px tall. Player paddle speed: 6px/frame. Computer paddle speed: 4.5px/frame |
| Ball | 7px radius, starts at `dx: 5, dy: 5` |

The player paddle is intentionally faster than the computer's, that speed gap is what makes the AI beatable.

---

## 6. How It Works

### The computer's AI
The computer paddle doesn't track the ball perfectly, it only reacts once the ball drifts more than 35px from its paddle's center. That dead zone (combined with its slower speed) is what gives it a human-like, beatable feel instead of playing a perfect, unbeatable game:

```javascript
const computerPaddleCenter = computerPaddle.y + computerPaddle.height / 2;
if (computerPaddleCenter < ball.y - 35) {
    computerPaddle.y += computerPaddle.speed;
} else if (computerPaddleCenter > ball.y + 35) {
    computerPaddle.y -= computerPaddle.speed;
}
```

### Ball physics: spin and speed-up
Hitting the ball off-center adds "spin", the further from the paddle's middle it lands, the more its vertical direction shifts. Every paddle hit also speeds the ball up by 5%, so rallies get progressively harder to keep alive:

```javascript
const deltaY = ball.y - (playerPaddle.y + playerPaddle.height / 2);
ball.dy += deltaY * 0.1;   // spin based on hit position
ball.dx *= 1.05;           // gradual speed increase
```

### The game loop
Standard `requestAnimationFrame` loop: update state, redraw the canvas, repeat.

```javascript
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}
```

`update()` handles paddle movement, AI, ball motion, wall/paddle collisions, and scoring. `draw()` clears the canvas and redraws the center line, paddles, and ball each frame.

---

## 7. Features
- Player vs. computer with a beatable, dead-zone-based AI
- Dynamic ball spin based on paddle hit position
- Progressive difficulty (ball speeds up 5% per hit)
- Dual input: mouse or arrow keys
- Live scoreboard, win detection at 11 points, one-click reset

## 8. Possible Improvements
- Local two-player mode (second set of keybinds for the right paddle)
- Difficulty selector (adjust computer speed / dead zone)
- Sound effects on paddle hit, wall bounce, and score
- Touch controls for mobile
- Pause functionality

---

## 9. Quick Mental Model
- Everything (HTML/CSS/JS) is in one file, there's nothing to bundle or link
- The canvas is fully cleared and redrawn every frame, `draw()` never assumes anything persists
- Game state (paddle positions, ball position/velocity, scores) lives in plain JS objects, the canvas just renders whatever that state currently is
- The AI's "skill" comes from two knobs: dead zone size (35px) and paddle speed (4.5 vs. the player's 6)

## License
MIT, see `LICENSE`.

## Resources
- MDN Canvas API: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API
- MDN requestAnimationFrame: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
