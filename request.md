### [STEP 1 — PLAN] Implementation Plan (Pause Feature)

**1. 변경 요청 개요 (Change Request Overview)**
*   **요청 사항**: ESC 키 기능 변경 (게임 종료 -> 일시 정지) 및 UI 효과 추가.

**2. 상세 요구사항 (Detailed Requirements)**
*   **Functional Changes**:
    *   **ESC Key**:
        *   Existing: Game Over (즉시 종료).
        *   New: **Pause/Resume Toggle** (일시 정지 / 재개).
    *   **Enter Key** (in Paused State):
        *   Action: **Resume Game** (게임 재개).
        *   (*Note: 기존 Game Over 상태에서의 Enter는 Restart 기능을 유지*)
*   **UI/UX Changes**:
    *   **Visual Effect**: 게임 화면 전체에 **Blur (블러)** 처리.
    *   **Message**: 화면 중앙에 문구 표시.
        *   Text: "게임을 다시 시작하시려면 엔터를 눌러주세요"
        *   (*Note: "다시 시작"은 Context 상 Resume으로 해석*)

**3. 영향 범위 (Impact Analysis)**
*   `game.js`: `handleKeyPress` 로직 수정, `paused` 상태 관리 추가, 렌더링 루프 제어.
*   `style.css`: `.pause-overlay` 스타일 (backdrop-filter: blur), 텍스트 스타일 추가.
*   `index.html`: Pause Overlay용 DOM 요소 추가.
