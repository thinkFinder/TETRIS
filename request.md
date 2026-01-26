### [STEP 1 — PLAN] (Update 3: Grid Adjustment)

**1. 변경 요청 분석 (Change Request Analysis)**
*   **Request**: 게임 화면의 세로 길이(Height)가 너무 길어 보인다는 피드백.
*   **Action**: Grid Height를 `40`에서 `30`으로 축소.
*   **Impact**:
    *   게임 플레이 시간 단축 (난이도 소폭 상승 가능성).
    *   UI 레이아웃(Canvas 높이) 수정 필요.

**2. 수정 파일 목록 (Target Files)**
*   `game.js`: `const ROWS = 40` -> `30`.
*   `style.css`: `#game-canvas` CSS 높이 조정 (800px -> 600px 예상).
*   `test_runner.js`: Grid Size 검증 루틴 수정 (`rows === 40` -> `30`).
*   `test.html`: 동일하게 수정.

**3. 리스크 (Risks)**
*   기존 레이아웃이 깨질 가능성이 있음 -> CSS 높이 비율 확인 필요.
