# Design Specifications (Pause Feature)

## Overview
Implement a Pause/Resume functionality triggered by the ESC key, featuring a visual blur effect and a text overlay.

## UI Design
### 1. Pause Overlay
*   **Structure**: A new `div` element (`#pause-overlay`) placed over the game canvas.
*   **Styling**:
    *   `position`: absolute (covering the entire game area).
    *   `backdrop-filter`: `blur(5px)` (creates the fuzzy glass effect).
    *   `background`: `rgba(0, 0, 0, 0.4)` (dimming).
    *   `display`: Flexbox (centered content).
    *   **Visibility**: Toggled via a utility class (`.hidden`).
*   **Content**:
    *   Text: "게임을 다시 시작하시려면 엔터를 눌러주세요"
    *   Font: Consistent with game typography (Neon/Retro style).

## Logic Design (Game Engine)
### 1. State Management
*   **New State**: `isPaused` (Boolean).
*   **Game Loop**:
    *   In `update()` function: If `isPaused` is true, **return immediately** (skip gravity, input processing, and rendering).
    *   Use `cancelAnimationFrame` vs `early return`: `early return` is simpler for resuming without state loss.

### 2. Input Handling (`handleKeyPress`)
*   **ESC Key**:
    *   If `gameOver`: No change (or keep as Quit). -> *Req says "Game Over -> Pause" replacement, but what if partially Game Over?*
        *   CLARIFICATION: User said "Replace ESC Game Over with Pause".
        *   Previous Logic: ESC = `gameOver = true`.
        *   New Logic: ESC = `togglePause()`. `gameOver` is handled only by block collision.
*   **Enter Key**:
    *   If `isPaused`: Call `resumeGame()`.
    *   If `gameOver`: Call `resetGame()`.

## Files to Modify
1.  **`index.html`**: Add `#pause-overlay`.
2.  **`style.css`**: Add `.pause-overlay`, `.blur-effect` (or use backdrop-filter directly on overlay).
3.  **`game.js`**: Add `isPaused`, update `gameLoop`, update `keydown` listener.
