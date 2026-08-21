# Pong Game

A classic two-player Pong game built with HTML5 Canvas, CSS, and vanilla JavaScript.

---

## 1. Tech Stack
- **HTML5** — page structure and the `<canvas>` element
- **CSS3** — layout and styling
- **JavaScript** — game loop, physics, rendering, input handling

## 2. File Structure
```
pong-game/
├── index.html
├── style.css
└── script.js
```

---

## 3. How to Run
No build step needed, it's plain HTML/CSS/JS.

```bash
# Option 1: open directly in a browser
open index.html      # macOS
start index.html      # Windows

# Option 2: serve locally (avoids some browsers restricting local file access)
npx serve .
```

---

## 4. Controls

| Player | Move Up | Move Down |
|---|---|---|
| Player 1 (left paddle) | `W` | `S` |
| Player 2 (right paddle) | `↑` | `↓` |

> Update this table if your key bindings differ.

---

## 5. How the Game Loop Works
The core of the game is a loop that runs on every animation frame: update the state, redraw the canvas, repeat.

```javascript
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

function update() {
    ball.x += ball.dx;
    ball.y += ball.dy;

    // bounce off top/bottom walls
    if (ball.y <= 0 || ball.y >= canvas.height) {
        ball.dy *= -1;
    }

    // paddle collision, scoring, etc.
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPaddle(player1);
    drawPaddle(player2);
    drawBall(ball);
    drawScore();
}

gameLoop();
```

`requestAnimationFrame` syncs the loop to the browser's refresh rate (usually 60fps), which is why it's preferred over `setInterval` for animation.

---

## 6. Features
- Two-paddle local multiplayer
- Ball physics: wall bounce and paddle collision
- Live score tracking
- Keyboard-driven paddle movement

## 7. Possible Improvements
- Single-player mode with a simple AI opponent
- Sound effects on paddle hit / score
- Increasing ball speed over time for difficulty ramp
- Touch controls for mobile
- Pause / restart button

---

## 8. Quick Mental Model
- The canvas is fully cleared and redrawn every frame, nothing persists visually between frames on its own
- Game state (paddle positions, ball position/velocity, score) lives in JS variables, the canvas just renders whatever that state currently is
- Collision detection is just checking if the ball's coordinates overlap a paddle's bounding box

## Resources
- MDN Canvas API: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API
- MDN requestAnimationFrame: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
