# Tetris Game Operation Manual

### 1. 개요
본 문서는 KG ICT 프로세스에 따라 개발된 웹 기반 테트리스 게임의 최종 산출물 설명서입니다.

### 2. 아키텍처 및 구현 (Architecture)
*   **Tech Stack**: HTML5, Vanilla CSS3 (Premium Dark Theme), JavaScript (ES6+).
*   **Design Pattern**: Component-based Logic (GameEngine, Renderer), Singleton State.
*   **Files**:
    *   [index.html](file:///c:/2.%20work/TETRIS/index.html): 메인 엔트리, UI 구조.
    *   [style.css](file:///c:/2.%20work/TETRIS/style.css): Neon Glow 스타일, 반응형 레이아웃.
    *   [game.js](file:///c:/2.%20work/TETRIS/game.js): 코어 로직(충돌, 점수, 렌더링).

### 3. 주요 기능 (Features)
*   **Custom Grid**: **15x30** 고해상도 그리드 (높이 축소 40->30).
*   **Scoring System**:
    *   1줄(10), 2줄(30), 3줄(50), 4줄(100), **5줄(200, 1x5 블록 사용)**.
*   **Level Design**: 300점마다 낙하 속도(Drop Interval)가 1.3배 빨라짐.
*   **High Score**: 브라우저 LocalStorage를 이용한 영구적인 Top 5 기록 보존.
*   **Controls (Updated)**:
    *   `↑`: Rotate (회전)
    *   `← / →`: Move (이동)
    *   `↓`: Soft Drop (빠르게 내리기)
    *   `ESC`: **Pause/Resume** (일시 정지/재개)
    *   `Enter`: **Resume** (일시 정지 시) / Restart (게임 종료 시)

### 4. 테스트 결과 (Test Report)
*   **Test Runner**: Node.js 기반 자체 제작 러너 (`test_runner.js`).
*   **Test Cases**: 13개 항목 수행.
*   **Result**: **All Passed (13/13)**.
    *   Grid Size (30x15) Verified.
    *   Scoring Logic (10~200pts) Verified.
    *   Speed Increase (1.3x) Verified.
    *   Collision Detection (Borders/Blocks) Verified.
    *   1x5 Piece Generation Verified.
    *   High Score Persistence Verified.
    *   Square Matrix Rotation Verified.

### 5. 실행 방법 (Usage)
1.  브라우저에서 `index.html` 실행.
2.  단위 테스트 검증 시:
    *   Node.js 환경: `node test_runner.js` 실행.
    *   브라우저 환경: `test.html` 실행 (콘솔 확인).

### 6. 유지보수 (Maintenance)
*   모든 소스 코드에 **상세한 한글 주석**이 포함되어 있어, 로직 파악 및 수정이 용이합니다.
