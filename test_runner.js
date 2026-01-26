const fs = require('fs');
const path = require('path');

// --- Mocks ---
const localStorageMock = {
    start: {},
    getItem: (key) => localStorageMock.store[key] || null,
    setItem: (key, val) => localStorageMock.store[key] = val,
    store: {}
};

const contextMock = {
    fillStyle: '',
    strokeStyle: '',
    fillRect: () => { },
    strokeRect: () => { },
    clearRect: () => { },
    beginPath: () => { },
    moveTo: () => { },
    lineTo: () => { },
    stroke: () => { },
};

const canvasMock = {
    width: 0,
    height: 0,
    getContext: (type) => contextMock
};

const documentMock = {
    getElementById: (id) => {
        if (id === 'game-canvas' || id === 'next-canvas') return canvasMock;
        if (id === 'score' || id === 'high-score' || id === 'level' || id === 'final-score' || id === 'modal-title') {
            return { innerText: '', classList: { add: () => { }, remove: () => { } } };
        }
        if (id === 'game-over-modal' || id === 'high-score-entry') {
            return { classList: { add: () => { }, remove: () => { }, contains: () => false }, offsetParent: true };
        }
        if (id === 'player-name') return { value: '', focus: () => { } };
        if (id === 'top-scores') return { innerHTML: '', appendChild: () => { } };
        if (id === 'save-score-btn') return { addEventListener: () => { } };
        return null;
    },
    createElement: (tag) => ({ innerHTML: '', appendChild: () => { } }),
    addEventListener: () => { }
};

// Setup Globals
global.window = {
    localStorage: localStorageMock,
    onload: null
};
global.document = documentMock;
global.localStorage = localStorageMock;
global.requestAnimationFrame = (cb) => setTimeout(cb, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.Image = class { };

// Load game.js
const gameCode = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
// Evaluate game.js in global context
// Since game.js writes to window.Tetris, we should be fine.
// But game.js uses 'document.getElementById' at the end to auto-start.
// We want to avoid that or let it fail gracefully.
// Our mock returns canvas for 'game-canvas', so it WILL start a game instance attached to window.game (if we didn't use let/const).
// But game.js has `const game = ...` inside the block now? No, `if (...) { const game ... }`. 
// Scope is block level, so it won't leak `game` to global, which is fine.

eval(gameCode);

const Tetris = global.window.Tetris;

// --- Test Runner ---
let passed = 0;
let failed = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`\x1b[32m[PASS]\x1b[0m ${message}`);
        passed++;
    } else {
        console.error(`\x1b[31m[FAIL]\x1b[0m ${message}`);
        failed++;
    }
}

console.log("=== Running Tetris Unit Tests (Node.js) ===");

try {
    const game = new Tetris('game-canvas', 'next-canvas');

    // Test 1: Grid Initialization
    assert(game.grid.length === 30, 'Grid should have 30 rows');
    assert(game.grid[0].length === 15, 'Grid should have 15 columns');

    // Test 2: Scoring Logic
    game.score = 0;
    game.level = 1;
    game.dropInterval = 1000;

    // Direct score update to test logic
    game.updateScore(10);
    assert(game.score === 10, 'Score update to 10');

    // Test Speed Increase Logic logic
    // We need to simulate arenaSweep or ensure logic is testable.
    // game.js: if (Math.floor(this.score / 500) > Math.floor(previousScore / 500))
    // Let's modify score manually and call increaseSpeed if condition met?
    // Or just test increaseSpeed method directly.
    game.increaseSpeed();
    // 1000 / 1.3 = 769.23
    assert(Math.abs(game.dropInterval - 769.23) < 1, `Speed increased from 1000 to ~769 (got ${game.dropInterval.toFixed(2)})`);
    assert(game.level === 2, 'Level increased to 2');

    // Test 3: Custom Piece
    const longPiece = game.createPiece(8);
    assert(longPiece && longPiece[0].length === 5, 'Piece 8 should be 1x5');

    // Test 4: Collision
    game.grid = game.createGrid(15, 40);
    game.player.matrix = [[1]];
    game.player.pos = { x: 0, y: 0 };
    assert(!game.collide(game.grid, game.player), 'No collision at 0,0');

    game.player.pos = { x: -1, y: 0 };
    assert(game.collide(game.grid, game.player), 'Collision at -1,0');

    game.player.pos = { x: 15, y: 0 };
    assert(game.collide(game.grid, game.player), 'Collision at 15,0');

    // Test 5: High Score Storage
    game.score = 5000;
    game.saveHighScore(); // Will try to read DOM input, our mock needs to handle it.
    // Mock document.getElementById('player-name').value
    // In our mock above, it returns empty string -> 'Anonymous'
    const top5 = JSON.parse(localStorage.getItem('tetris_top5'));
    assert(top5.length === 1, 'Top 5 should have 1 entry');
    assert(top5[0].score === 5000, 'Entry score should be 5000');
    assert(top5[0].name === 'Anonymous', 'Entry name should be Anonymous');

    // Test 6: Rotation Mutation Fix (Bug)
    // Create a piece, rotate it, and ensure next created piece of same type is clean.
    const originalT = JSON.stringify(game.createPiece(6)); // Type 6 is T
    const pieceT = game.createPiece(6);
    game.player.matrix = pieceT;
    game.playerRotate(1); // Rotate logic mutates player.matrix

    // Create new piece of same type
    const newPieceT = game.createPiece(6);
    assert(JSON.stringify(newPieceT) === originalT, 'Subsequent piece creation should not be affected by previous rotation');

} catch (e) {
    console.error(`\x1b[31m[CRITICAL]\x1b[0m Test Runner Crashed: ${e.message}\n${e.stack}`);
    failed++;
}

console.log(`\nResults: ${passed} Passed, ${failed} Failed`);

if (failed > 0) process.exit(1);
