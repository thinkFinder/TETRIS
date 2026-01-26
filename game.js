/**
 * Tetris Game Logic
 */

// Constants
const COLS = 15;
const ROWS = 30;
const BLOCK_SIZE = 20; // 20px per block makes 300px * 800px board
const COLORS = [
    null,
    '#00f0f0', // I
    '#0000f0', // J
    '#f0a000', // L
    '#f0f000', // O
    '#00f000', // S
    '#a000f0', // T
    '#f00000', // Z
    '#ff00ff'  // Long I (1x5)
];

// Tetromino Definitions
// 0: empty, 1-7: standard, 8: 1x5
const SHAPES = [
    [], // 0
    [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ], // I-Tetromino (4x4)
    [
        [2, 0, 0],
        [2, 2, 2],
        [0, 0, 0]
    ], // J-Tetromino (3x3)
    [
        [0, 0, 3],
        [3, 3, 3],
        [0, 0, 0]
    ], // L-Tetromino (3x3)
    [
        [4, 4],
        [4, 4]
    ], // O-Tetromino (2x2)
    [
        [0, 5, 5],
        [5, 5, 0],
        [0, 0, 0]
    ], // S-Tetromino (3x3)
    [
        [0, 6, 0],
        [6, 6, 6],
        [0, 0, 0]
    ], // T-Tetromino (3x3)
    [
        [7, 7, 0],
        [0, 7, 7],
        [0, 0, 0]
    ], // Z-Tetromino (3x3)
    [
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [8, 8, 8, 8, 8],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0]
    ]  // Long I-Tetromino (1x5 -> 5x5)
];

// 5 Lines = 200 is custom. 
const SCORES = {
    1: 10,
    2: 30,
    3: 50,
    4: 100,
    5: 200
};

class Tetris {
    constructor(canvasId, nextCanvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById(nextCanvasId);
        this.nextCtx = this.nextCanvas.getContext('2d');

        // Set Resolution
        this.canvas.width = COLS * BLOCK_SIZE;
        this.canvas.height = ROWS * BLOCK_SIZE;
        this.nextCanvas.width = 100; // Fixed size for preview
        this.nextCanvas.height = 100;

        this.grid = this.createGrid(COLS, ROWS);
        this.score = 0;
        this.level = 1;
        this.highScore = Number(localStorage.getItem('tetris_highscore')) || 0;

        this.dropCounter = 0;
        this.dropInterval = 1000;
        this.lastTime = 0;

        this.player = {
            pos: { x: 0, y: 0 },
            matrix: null,
            score: 0
        };

        this.nextPiece = null;
        this.isGameOver = false;
        this.isPaused = false;
        this.animationId = null;

        this.init();
    }

    init() {
        this.resetGame();
        this.updateScore(0);
        this.setupInputs();
        this.requestName = false;

        // Initial Draw
        this.draw();
    }

    createGrid(w, h) {
        const matrix = [];
        while (h--) {
            matrix.push(new Array(w).fill(0));
        }
        return matrix;
    }

    createPiece(type) {
        // Type 1-8
        if (type > 8 || type < 1) type = 1;
        // Deep copy needed because rotation modifies the matrix in-place
        return SHAPES[type].map(row => [...row]);
    }

    getRandomPiece() {
        // 1 to 8
        const type = (Math.random() * 8 | 0) + 1;
        return this.createPiece(type);
    }

    resetGame() {
        this.grid = this.createGrid(COLS, ROWS);
        this.player.score = 0;
        this.score = 0;
        this.level = 1;
        this.dropInterval = 1000; // Initial speed
        this.isGameOver = false;
        this.isPaused = false;

        this.playerReset();
        this.updateScore(0);
        this.updateLevel();

        document.getElementById('game-over-modal').classList.add('hidden');

        if (this.animationId) cancelAnimationFrame(this.animationId);
        this.update();
    }

    playerReset() {
        if (!this.nextPiece) this.nextPiece = this.getRandomPiece();
        this.player.matrix = this.nextPiece;
        this.nextPiece = this.getRandomPiece();

        this.player.pos.y = 0;
        // Center piece
        this.player.pos.x = (this.grid[0].length / 2 | 0) -
            (this.player.matrix[0].length / 2 | 0);

        if (this.collide(this.grid, this.player)) {
            this.gameOver();
        }

        this.drawNext();
    }

    collide(arena, player) {
        const [m, o] = [player.matrix, player.pos];
        for (let y = 0; y < m.length; ++y) {
            for (let x = 0; x < m[y].length; ++x) {
                if (m[y][x] !== 0 &&
                    (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                    return true;
                }
            }
        }
        return false;
    }

    draw() {
        // Clear Board
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Matrix
        this.drawMatrix(this.grid, { x: 0, y: 0 });
        this.drawMatrix(this.player.matrix, this.player.pos);
    }

    drawMatrix(matrix, offset) {
        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    // Draw outer border
                    this.ctx.strokeStyle = '#101010';
                    this.ctx.lineWidth = 1;

                    // Fill
                    this.ctx.fillStyle = COLORS[value];
                    this.ctx.fillRect((x + offset.x) * BLOCK_SIZE,
                        (y + offset.y) * BLOCK_SIZE,
                        BLOCK_SIZE, BLOCK_SIZE);

                    this.ctx.strokeRect((x + offset.x) * BLOCK_SIZE,
                        (y + offset.y) * BLOCK_SIZE,
                        BLOCK_SIZE, BLOCK_SIZE);

                    // Add highlight for 3D effect
                    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                    this.ctx.fillRect((x + offset.x) * BLOCK_SIZE,
                        (y + offset.y) * BLOCK_SIZE,
                        BLOCK_SIZE, 4);

                }
            });
        });
    }

    drawNext() {
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        if (!this.nextPiece) return;

        const matrix = this.nextPiece;
        // Center within 100x100 (which is 5x5 blocks of 20px)
        // Most pieces are 2-4 wide.
        const dimY = matrix.length;
        const dimX = matrix[0].length;
        const offX = (5 - dimX) / 2;
        const offY = (5 - dimY) / 2;

        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    this.nextCtx.fillStyle = COLORS[value];
                    this.nextCtx.fillRect((x + offX) * 20, (y + offY) * 20, 19, 19);
                }
            });
        });
    }

    merge(arena, player) {
        player.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    arena[y + player.pos.y][x + player.pos.x] = value;
                }
            });
        });
    }

    rotate(matrix, direction) {
        for (let y = 0; y < matrix.length; ++y) {
            for (let x = 0; x < y; ++x) {
                [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
            }
        }
        if (direction > 0) {
            matrix.forEach(row => row.reverse());
        } else {
            matrix.reverse();
        }
    }

    playerRotate(dir) {
        const pos = this.player.pos.x;
        let offset = 1;
        this.rotate(this.player.matrix, dir);
        while (this.collide(this.grid, this.player)) {
            this.player.pos.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1));
            if (offset > this.player.matrix[0].length) {
                this.rotate(this.player.matrix, -dir);
                this.player.pos.x = pos;
                return;
            }
        }
    }

    playerDrop() {
        this.player.pos.y++;
        if (this.collide(this.grid, this.player)) {
            this.player.pos.y--;
            this.merge(this.grid, this.player);
            this.arenaSweep();
            this.playerReset();
        }
        this.dropCounter = 0;
    }

    playerMove(dir) {
        this.player.pos.x += dir;
        if (this.collide(this.grid, this.player)) {
            this.player.pos.x -= dir;
        }
    }

    arenaSweep() {
        let rowCount = 0;
        outer: for (let y = this.grid.length - 1; y > 0; --y) {
            for (let x = 0; x < this.grid[y].length; ++x) {
                if (this.grid[y][x] === 0) {
                    continue outer;
                }
            }

            const row = this.grid.splice(y, 1)[0].fill(0);
            this.grid.unshift(row);
            ++y;
            rowCount++;
        }

        if (rowCount > 0) {
            const points = SCORES[rowCount] || 0;
            const previousScore = this.score;
            this.score += points;
            this.updateScore(this.score);

            // Speed up every 500 points
            // Logic: Int(NewScore/500) > Int(OldScore/500)
            if (Math.floor(this.score / 500) > Math.floor(previousScore / 500)) {
                this.increaseSpeed();
            }
        }
    }

    increaseSpeed() {
        this.dropInterval = this.dropInterval / 1.3;
        this.level++;
        this.updateLevel();
    }

    updateScore(newScore) {
        this.score = newScore;
        document.getElementById('score').innerText = newScore;

        if (newScore > this.highScore) {
            this.highScore = newScore;
            document.getElementById('high-score').innerText = this.highScore;
        }
    }

    updateLevel() {
        document.getElementById('level').innerText = this.level;
    }

    update(time = 0) {
        if (this.isGameOver || this.isPaused) return;

        const deltaTime = time - this.lastTime;
        this.lastTime = time;

        this.dropCounter += deltaTime;
        if (this.dropCounter > this.dropInterval) {
            this.playerDrop();
        }

        this.draw();
        this.animationId = requestAnimationFrame(this.update.bind(this));
    }

    setupInputs() {
        document.addEventListener('keydown', event => {
            if (this.isGameOver) {
                if (event.key === 'Enter') {
                    // If modal is showing and name input is visible, save logic is inside button. 
                    // But if name input is NOT visible (already saved or not top 5), Enter restarts.
                    // If name IS visible, Enter could be shortcut for Save.
                    if (document.getElementById('high-score-entry').classList.contains('hidden') || !document.getElementById('high-score-entry').offsetParent) {
                        this.resetGame();
                    } else if (this.requestName) {
                        this.saveHighScore();
                    }
                } else if (event.key === 'Escape') {
                    // Wait, ESC is quit. 
                }
                return;
            }

            if (event.key === 'Escape') {
                this.gameOver(true); // Helper to quit
                return;
            }

            if (this.isPaused) return;

            if (event.keyCode === 37) { // Left
                this.playerMove(-1);
            } else if (event.keyCode === 39) { // Right
                this.playerMove(1);
            } else if (event.keyCode === 40) { // Down
                this.playerDrop();
            } else if (event.keyCode === 38) { // Up (Rotate)
                this.playerRotate(1);
            }
        });

        document.getElementById('save-score-btn').addEventListener('click', () => {
            this.saveHighScore();
        });
    }

    gameOver(forceQuit = false) {
        this.isGameOver = true;
        cancelAnimationFrame(this.animationId);

        const modal = document.getElementById('game-over-modal');
        const title = document.getElementById('modal-title');
        const entry = document.getElementById('high-score-entry');
        const scoreDisplay = document.getElementById('final-score');

        modal.classList.remove('hidden');
        title.innerText = forceQuit ? 'GAME QUIT' : 'GAME OVER';
        scoreDisplay.innerText = `Final Score: ${this.score}`;

        const top5 = this.getTop5();
        const isTop5 = top5.length < 5 || (top5.length > 0 && this.score > top5[top5.length - 1].score);

        if (isTop5 && !forceQuit && this.score > 0) {
            entry.classList.remove('hidden');
            this.requestName = true;
            document.getElementById('player-name').value = '';
            document.getElementById('player-name').focus();
        } else {
            entry.classList.add('hidden');
            this.requestName = false;
        }

        this.renderTop5();
    }

    getTop5() {
        const scores = JSON.parse(localStorage.getItem('tetris_top5')) || [];
        return scores;
    }

    saveHighScore() {
        const name = document.getElementById('player-name').value.trim() || 'Anonymous';
        const scores = this.getTop5();
        scores.push({ name, score: this.score });
        scores.sort((a, b) => b.score - a.score);
        if (scores.length > 5) scores.pop(); // Keep top 5

        localStorage.setItem('tetris_top5', JSON.stringify(scores));

        // Update global high score if needed
        if (scores[0].score > Number(localStorage.getItem('tetris_highscore') || 0)) {
            localStorage.setItem('tetris_highscore', scores[0].score);
        }

        document.getElementById('high-score-entry').classList.add('hidden');
        this.requestName = false;
        this.renderTop5();
    }

    renderTop5() {
        const list = document.getElementById('top-scores');
        list.innerHTML = '';
        const scores = this.getTop5();

        scores.forEach(s => {
            const li = document.createElement('li');
            li.innerHTML = `<span>${s.name}</span><span>${s.score}</span>`;
            list.appendChild(li);
        });
    }
}

// Export for testing or global usage
window.Tetris = Tetris;

// Start Game if elements exist
if (document.getElementById('game-canvas')) {
    const game = new Tetris('game-canvas', 'next-canvas');
}
