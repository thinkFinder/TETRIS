/**
 * Tetris Game Logic (테트리스 게임 로직)
 * 
 * 주요 기능:
 * - 게임 루프 및 렌더링
 * - 충돌 감지 및 블록 이동/회전
 * - 점수 계산 및 레벨링 (속도 증가)
 * - 하이 스코어 저장 (LocalStorage)
 */

// 상수 정의 (Constants)
const COLS = 15;        // 가로 그리드 수
const ROWS = 30;        // 세로 그리드 수 (40에서 30으로 조정됨)
const BLOCK_SIZE = 20;  // 블록 크기 (픽셀 단위, 20px) -> Board Size: 300px * 600px

// 테트미노 색상 팔레트 (Neon 스타일 색상)
const COLORS = [
    null,
    '#00f0f0', // I (Cyan)
    '#0000f0', // J (Blue)
    '#f0a000', // L (Orange)
    '#f0f000', // O (Yellow)
    '#00f000', // S (Green)
    '#a000f0', // T (Purple)
    '#f00000', // Z (Red)
    '#ff00ff'  // Long I (Magenta, Custom)
];

// 테트미노 모양 정의 (Tetromino Definitions)
// 0: 빈 공간, 1-8: 블록 타입
// 회전 알고리즘(SRS) 호환을 위해 정사각 행렬(Square Matrix) 사용
const SHAPES = [
    [], // 0 (Dummy)
    [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ], // 1. I-Tetromino (4x4) - 가로 배치
    [
        [2, 0, 0],
        [2, 2, 2],
        [0, 0, 0]
    ], // 2. J-Tetromino (3x3)
    [
        [0, 0, 3],
        [3, 3, 3],
        [0, 0, 0]
    ], // 3. L-Tetromino (3x3)
    [
        [4, 4],
        [4, 4]
    ], // 4. O-Tetromino (2x2)
    [
        [0, 5, 5],
        [5, 5, 0],
        [0, 0, 0]
    ], // 5. S-Tetromino (3x3)
    [
        [0, 6, 0],
        [6, 6, 6],
        [0, 0, 0]
    ], // 6. T-Tetromino (3x3)
    [
        [7, 7, 0],
        [0, 7, 7],
        [0, 0, 0]
    ], // 7. Z-Tetromino (3x3)
    [
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
        [8, 8, 8, 8, 8],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0]
    ]  // 8. Long I-Tetromino (5x5, Custom) - 가로 배치
];

// 점수 테이블 (Scoring Rules)
// 한 번에 제거한 라인 수에 따른 점수
const SCORES = {
    1: 10,
    2: 30,
    3: 50,
    4: 100,
    5: 200 // 1x5 블록을 위한 특별 점수
};

class Tetris {
    constructor(canvasId, nextCanvasId) {
        // 캔버스 엘리먼트 및 컨텍스트 초기화
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById(nextCanvasId);
        this.nextCtx = this.nextCanvas.getContext('2d');

        // 캔버스 해상도 설정
        this.canvas.width = COLS * BLOCK_SIZE;
        this.canvas.height = ROWS * BLOCK_SIZE;
        this.nextCanvas.width = 100; // 미리보기 창 크기 고정
        this.nextCanvas.height = 100;

        // 게임 상태 변수 초기화
        this.grid = this.createGrid(COLS, ROWS); // 게임 보드 (2D 배열)
        this.score = 0;
        this.level = 1;
        this.highScore = Number(localStorage.getItem('tetris_highscore')) || 0;

        // 타이밍 관련 변수
        this.dropCounter = 0;       // 블록 낙하 누적 시간
        this.dropInterval = 1000;   // 현재 낙하 속도 (ms, 초기값 1초)
        this.lastTime = 0;

        // 플레이어(현재 조작 중인 블록) 상태
        this.player = {
            pos: { x: 0, y: 0 }, // 위치
            matrix: null,      // 블록 모양 (2D 배열)
            score: 0           // (미사용)
        };

        this.nextPiece = null;     // 다음에 나올 블록
        this.isGameOver = false;   // 게임 종료 여부
        this.isPaused = false;     // 일시 정지 여부
        this.animationId = null;   // requestAnimationFrame ID

        this.init();
    }

    // 게임 전체 초기화 및 시작
    init() {
        this.resetGame();
        this.updateScore(0);
        this.setupInputs();
        this.requestName = false; // 하이스코어 갱신 시 이름 입력 요청 플래그

        // 첫 프레임 그리기
        this.draw();
    }

    // 2D 그리드 생성 (w: 너비, h: 높이)
    // 0으로 채워진 h행 w열 배열 반환
    createGrid(w, h) {
        const matrix = [];
        while (h--) {
            matrix.push(new Array(w).fill(0));
        }
        return matrix;
    }

    // 테트미노 생성
    createPiece(type) {
        // 유효하지 않은 타입은 기본값(1) 처리
        if (type > 8 || type < 1) type = 1;
        // [중요] Deep Copy 수행: 회전 시 원본 배열이 변형되는 것을 방지하기 위함
        return SHAPES[type].map(row => [...row]);
    }

    // 랜덤 테트미노 반환
    getRandomPiece() {
        const type = (Math.random() * 8 | 0) + 1; // 1 ~ 8 난수 생성
        return this.createPiece(type);
    }

    // 게임 상태 리셋 (새 게임 시작 시 호출)
    resetGame() {
        this.grid = this.createGrid(COLS, ROWS);
        this.score = 0;
        this.level = 1;
        this.dropInterval = 1000; // 속도 초기화
        this.isGameOver = false;
        this.isPaused = false;

        this.playerReset(); // 플레이어 블록 리셋
        this.updateScore(0);
        this.updateLevel();

        document.getElementById('game-over-modal').classList.add('hidden'); // 모달 숨김

        if (this.animationId) cancelAnimationFrame(this.animationId);
        this.update(); // 게임 루프 시작
    }

    // 플레이어 블록 스폰 및 초기화
    playerReset() {
        // Next Piece가 없으면(첫 시작) 생성
        if (!this.nextPiece) this.nextPiece = this.getRandomPiece();
        this.player.matrix = this.nextPiece;
        this.nextPiece = this.getRandomPiece(); // 새로운 Next Piece 생성

        this.player.pos.y = 0; // 최상단 배치
        // 가로 중앙 정렬
        this.player.pos.x = (this.grid[0].length / 2 | 0) -
            (this.player.matrix[0].length / 2 | 0);

        // 생성하자마자 충돌하면 게임 오버
        if (this.collide(this.grid, this.player)) {
            this.gameOver();
        }

        this.drawNext(); // Next Piece 미리보기 갱신
    }

    // 충돌 감지 (Collision Detection)
    // arena: 게임 보드, player: 현재 블록
    collide(arena, player) {
        const [m, o] = [player.matrix, player.pos];
        for (let y = 0; y < m.length; ++y) {
            for (let x = 0; x < m[y].length; ++x) {
                // 1. 블록의 해당 셀이 비어있지 않고 (0이 아님)
                // 2. 게임 보드 범위를 벗어나거나, 이미 다른 블록이 있는 경우
                if (m[y][x] !== 0 &&
                    (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                    return true;
                }
            }
        }
        return false;
    }

    // 화면 그리기 (렌더링)
    draw() {
        // 1. 배경을 검정색으로 지움
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 2. 고정된 블록들(Grid) 그리기
        this.drawMatrix(this.grid, { x: 0, y: 0 });

        // 3. 현재 떨어지는 블록 그리기
        this.drawMatrix(this.player.matrix, this.player.pos);
    }

    // 행렬(Matrix)을 캔버스에 그리는 헬퍼 함수
    drawMatrix(matrix, offset) {
        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    // 테두리 그리기
                    this.ctx.strokeStyle = '#101010';
                    this.ctx.lineWidth = 1;

                    // 내부 색상 채우기
                    this.ctx.fillStyle = COLORS[value];
                    this.ctx.fillRect((x + offset.x) * BLOCK_SIZE,
                        (y + offset.y) * BLOCK_SIZE,
                        BLOCK_SIZE, BLOCK_SIZE);

                    this.ctx.strokeRect((x + offset.x) * BLOCK_SIZE,
                        (y + offset.y) * BLOCK_SIZE,
                        BLOCK_SIZE, BLOCK_SIZE);

                    // 3D 입체 효과를 위한 하이라이트
                    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                    this.ctx.fillRect((x + offset.x) * BLOCK_SIZE,
                        (y + offset.y) * BLOCK_SIZE,
                        BLOCK_SIZE, 4);

                }
            });
        });
    }

    // Next Piece 미리보기 그리기
    drawNext() {
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        if (!this.nextPiece) return;

        const matrix = this.nextPiece;
        // 미리보기 캔버스 중앙에 오도록 오프셋 계산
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

    // 블록을 게임 보드에 고정 (Merge)
    merge(arena, player) {
        player.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value !== 0) {
                    arena[y + player.pos.y][x + player.pos.x] = value;
                }
            });
        });
    }

    // 행렬 회전 알고리즘 (Transpose + Reverse)
    rotate(matrix, direction) {
        // 1. 전치 행렬 (Transpose): 행과 열을 바꿈
        for (let y = 0; y < matrix.length; ++y) {
            for (let x = 0; x < y; ++x) {
                [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
            }
        }
        // 2. 방향에 따라 뒤집기 (Reverse)
        if (direction > 0) {
            matrix.forEach(row => row.reverse());
        } else {
            matrix.reverse();
        }
    }

    // 플레이어 회전 처리 (충돌 방지 로직 포함)
    playerRotate(dir) {
        const pos = this.player.pos.x;
        let offset = 1;
        this.rotate(this.player.matrix, dir); // 일단 회전 시도

        // 회전 후 충돌이 있다면 위치를 조정(Wall Kick)
        while (this.collide(this.grid, this.player)) {
            this.player.pos.x += offset;
            offset = -(offset + (offset > 0 ? 1 : -1)); // 좌우로 번갈아가며 공간 찾기 1, -2, 3...

            // 조정 범위를 넘어서면 회전 취소
            if (offset > this.player.matrix[0].length) {
                this.rotate(this.player.matrix, -dir);
                this.player.pos.x = pos;
                return;
            }
        }
    }

    // 블록 낙하 처리
    playerDrop() {
        this.player.pos.y++;
        if (this.collide(this.grid, this.player)) {
            // 바닥이나 다른 블록에 닿았을 때
            this.player.pos.y--; // 한 칸 위로 복구
            this.merge(this.grid, this.player); // 보드에 고정
            this.arenaSweep(); // 라인 삭제 검사
            this.playerReset(); // 새 블록 생성
        }
        this.dropCounter = 0;
    }

    // 좌우 이동 처리
    playerMove(dir) {
        this.player.pos.x += dir;
        if (this.collide(this.grid, this.player)) {
            this.player.pos.x -= dir; // 충돌 시 원복
        }
    }

    // 완성된 라인 삭제 및 스코어 계산
    arenaSweep() {
        let rowCount = 0;
        // 바닥부터 위로 훑으며 꽉 찬 라인 탐색
        outer: for (let y = this.grid.length - 1; y > 0; --y) {
            for (let x = 0; x < this.grid[y].length; ++x) {
                if (this.grid[y][x] === 0) {
                    continue outer; // 빈 칸이 있으면 패스
                }
            }

            // 라인 삭제: 해당 행을 빼내고 0으로 채운 행을 맨 위에 추가
            const row = this.grid.splice(y, 1)[0].fill(0);
            this.grid.unshift(row);
            ++y; // 인덱스 보정
            rowCount++;
        }

        if (rowCount > 0) {
            // 점수 부여
            const points = SCORES[rowCount] || 0;
            const previousScore = this.score;
            this.score += points;
            this.updateScore(this.score);

            // 레벨 업 시스템: 매 300점마다 속도 증가
            if (Math.floor(this.score / 300) > Math.floor(previousScore / 300)) {
                this.increaseSpeed();
            }
        }
    }

    // 속도 증가 (1.3배 빨라짐)
    increaseSpeed() {
        this.dropInterval = this.dropInterval / 1.3;
        this.level++;
        this.updateLevel();
    }

    // UI에 점수 반영
    updateScore(newScore) {
        this.score = newScore;
        document.getElementById('score').innerText = newScore;

        // 하이 스코어 갱신
        if (newScore > this.highScore) {
            this.highScore = newScore;
            document.getElementById('high-score').innerText = this.highScore;
        }
    }

    // UI에 레벨 반영
    updateLevel() {
        document.getElementById('level').innerText = this.level;
    }

    // 메인 게임 루프
    update(time = 0) {
        if (this.isGameOver) return;
        if (this.isPaused) return; // 일시 정지 상태면 중단

        const deltaTime = time - this.lastTime;
        this.lastTime = time;

        // 일정 시간이 지나면 블록 낙하
        this.dropCounter += deltaTime;
        if (this.dropCounter > this.dropInterval) {
            this.playerDrop();
        }

        this.draw(); // 화면 갱신
        this.animationId = requestAnimationFrame(this.update.bind(this));
    }

    // 키보드/UI 이벤트 설정
    setupInputs() {
        document.addEventListener('keydown', event => {
            // 게임 오버 상태일 때
            if (this.isGameOver) {
                if (event.key === 'Enter') {
                    // 이름 입력창이 없거나 숨겨져 있다면 즉시 재시작
                    if (document.getElementById('high-score-entry').classList.contains('hidden') || !document.getElementById('high-score-entry').offsetParent) {
                        this.resetGame();
                    } else if (this.requestName) {
                        this.saveHighScore(); // 이름 저장
                    }
                }
                return;
            }

            // ESC: 일시 정지 토글 (기존 강제 종료에서 변경됨)
            if (event.key === 'Escape') {
                this.togglePause();
                return;
            }

            // Enter: 일시 정지 해제 (Resume)
            if (event.key === 'Enter' && this.isPaused) {
                this.togglePause();
                return;
            }

            // 일시 정지 중에는 게임 조작 차단
            if (this.isPaused) return;

            // 게임 조작
            if (event.keyCode === 37) { // 왼쪽
                this.playerMove(-1);
            } else if (event.keyCode === 39) { // 오른쪽
                this.playerMove(1);
            } else if (event.keyCode === 40) { // 아래 (Soft Drop)
                this.playerDrop();
            } else if (event.keyCode === 38) { // 위 (Rotate)
                // 위쪽 화살표로 회전
                this.playerRotate(1);
            } else if (event.code === 'Space') { // 스페이스바 (하드 드롭 예비, 현재는 회전)
                // this.playerRotate(1); 
            }
        });

        document.getElementById('save-score-btn').addEventListener('click', () => {
            this.saveHighScore();
        });
    }

    // 게임 종료 처리
    gameOver(forceQuit = false) {
        this.isGameOver = true;
        cancelAnimationFrame(this.animationId); // 루프 중지

        // UI 엘리먼트 가져오기
        const modal = document.getElementById('game-over-modal');
        const title = document.getElementById('modal-title');
        const entry = document.getElementById('high-score-entry');
        const scoreDisplay = document.getElementById('final-score');

        // 모달 표시
        modal.classList.remove('hidden');
        title.innerText = forceQuit ? 'GAME QUIT' : 'GAME OVER';
        scoreDisplay.innerText = `Final Score: ${this.score}`;

        // Top 5 여부 확인
        const top5 = this.getTop5();
        const isTop5 = top5.length < 5 || (top5.length > 0 && this.score > top5[top5.length - 1].score);

        // Top 5 진입 시 이름 입력창 표시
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

    // LocalStorage에서 Top 5 점수 가져오기
    getTop5() {
        const scores = JSON.parse(localStorage.getItem('tetris_top5')) || [];
        return scores;
    }

    // 하이 스코어 저장
    saveHighScore() {
        const name = document.getElementById('player-name').value.trim() || 'Anonymous';
        const scores = this.getTop5();
        scores.push({ name, score: this.score });
        scores.sort((a, b) => b.score - a.score); // 내림차순 정렬
        if (scores.length > 5) scores.pop(); // 5개만 유지

        localStorage.setItem('tetris_top5', JSON.stringify(scores));

        // 전체 최고 점수 업데이트
        if (scores[0].score > Number(localStorage.getItem('tetris_highscore') || 0)) {
            localStorage.setItem('tetris_highscore', scores[0].score);
        }

        document.getElementById('high-score-entry').classList.add('hidden');
        this.requestName = false;
        this.renderTop5();
    }

    // Top 5 리스트 렌더링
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
    // 일시 정지 토글 (Toggle Pause)
    togglePause() {
        if (this.isGameOver) return; // 게임 오버 상태에서는 동작 안함

        this.isPaused = !this.isPaused;
        const overlay = document.getElementById('pause-overlay');

        if (this.isPaused) {
            overlay.classList.remove('hidden');
            cancelAnimationFrame(this.animationId); // 루프 일시 중지 (선택적)
        } else {
            overlay.classList.add('hidden');
            this.lastTime = performance.now(); // 시간 델타 초기화 (멈춘 시간 무시)
            this.update(); // 루프 재개
        }
    }
}

// 테스트를 위한 전역 export
window.Tetris = Tetris;

// HTML 요소가 로드되어 있으면 게임 자동 시작
if (document.getElementById('game-canvas')) {
    const game = new Tetris('game-canvas', 'next-canvas');
}
