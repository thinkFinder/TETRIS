### [STEP 2 — DESIGN] (Update: Square Matrices & Grid Size)

**1. 아키텍처 설계 (Architecture Design)**
*   **Frontend-Only SPA**: 별도의 백엔드 없이 HTML5 Canvas와 JavaScript(ES6+)로 동작.
*   **Data Persistence**: `localStorage`를 사용하여 High Score 데이터를 브라우저에 영구 저장.

**2. 데이터 명세 (Data Specification) - [UPDATED]**
*   **Grid Matrix**: `15x30` 2D Array (Modified from 40).
*   **Tetromino Shapes (Square Matrix Standard)**:
    *   ... (생략) ...
    
**3. 인터페이스 명세 (Interface Specification)**
*   **UI Layout**:
    *   Canvas Resolution: `300px` (Width) x `600px` (Height). (20px * 30 rows).

**4. 테스트 계획 (Test Plan)**
*   **Grid Verification**: `game.grid.length`가 30인지 확인.
