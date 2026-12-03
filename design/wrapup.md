# 공통 랩업 — 화면 및 이미지 인계

첫 화면은 ‘3개만 기억하세요!’와 프로젝트·스킬·MCP 3장입니다. 기존 참여자 페이지의 Pretendard·배경·테두리·도구 select 방식을 따릅니다. 데스크톱은 3열, 700px 이하는 1열이며 390px을 기준으로 확인합니다. 첫 화면의 3장 제목과 뜻은 항상 같이 보여 주고, 오늘 해 본 것·이미지는 도구 선택에 따라 바뀝니다. 막힘 설명은 기본 접힘이며 키보드로 엽니다. 이미지 확대는 Escape·닫기·초점 복귀를 지원합니다.

공개는 한 파일의 수동 스위치로 참여자 링크와 직접 접근을 함께 제어합니다. 기본값은 닫힘입니다. 배포 시각은 12/10 15:30, 12/17 뒤 현장 질문으로 보강합니다. 핸즈온 결과와 테이크아웃 미션은 모두 12/30(수)까지입니다.

## 이미지 교체표

| 위치 | 현재 공개 자산 | 필요한 캡처 ID | 교체·가림 기준 |
|---|---|---|---|
| IMG-P1 · Claude 프로젝트 | project-claude.svg 설명 그림 | MC-A4 또는 WC-A4 | 프로젝트 지침을 강조. 대화 목록 잘라내기 |
| IMG-P2 · ChatGPT 프로젝트 | project-chatgpt.svg 설명 그림 | MG-04 또는 WG-04 | 프로젝트 설정의 지침. 계정·대화 목록 제외 |
| IMG-P3 · 프로젝트 막힘 | project-check.svg 설명 그림 | MC-A3b 또는 WRAP-P3 | 프로젝트 이름·새 대화. 실습 내용만 |
| IMG-S1 · Claude 스킬 | skill-claude.svg 설명 그림 | MC-A5/A6 | 이름·설명. 다른 스킬 이름 제외 |
| IMG-S2 · ChatGPT 스킬 | codex-installed.png 실제 화면 | B04 수신 | 설치 알림만 crop. 설치 목록·프로필·제공자 제외. 스킬 수는 원본 영역에 남기지 않음 |
| IMG-S3 · 스킬 막힘 | skill-check.svg 설명 그림 | MC-A6 또는 WRAP-S3 | 켜짐·설명. 다른 스킬 이름 제외. ChatGPT @ 호출 실측 필요 |
| IMG-S4 · ChatGPT 새 채팅 | codex-new-chat.png 실제 화면 | B05 수신 | 새 채팅 메뉴만. 세션·프로젝트 목록 제외 |
| IMG-M1 · Claude MCP | claude-config.png 임시 실제 화면 | MC-08 대기 | MC-04 구성 편집 crop. 개인 도구 목록 제외. 연결 성공 증거로 쓰지 않음 |
| IMG-M2 · ChatGPT 설치 순서 | codex-install.png 실제 화면 | B03 수신 | 설치 버튼만. 설치 목록·프로필·제공자 제외. MCP 연결 화면으로 쓰지 않음 |
| IMG-M3 · 권한 막힘 | permission-check.svg 설명 그림 | B07 또는 Claude 승인 창 | 읽기·쓰기 범위. 토큰·주소 없이 설명 그림 우선. 승인 창이 없던 환경을 설치 실패로 판정하지 않음 |
| IMG-M4 · Claude 재시작 | claude-quit.png 실제 화면 | MC-07 수신 | 종료 메뉴만. 세션 제외. Mac 예시로 표시 |
| IMG-TOP · 대표 이미지 | three-keywords.svg | 추가 촬영 불필요 | 아이콘·뜻만. 카카오프렌즈 캐릭터 없음 |

12/4 추가 촬영은 6건: MC-A4, MG-04, MC-A3b/WRAP-P3, MC-A5/A6, MC-08, B07. 이 파일은 실제 촬영 완료를 의미하지 않습니다. 사내 주소·폼 주소·사람 이름·프로필·개인 파일·설치 목록은 공개 자산에 넣지 않습니다. 가림은 설명용 CSS 덮개 대신 원본을 crop한 자산으로 유지합니다. 강조 테두리만 CSS입니다.

## 기능 검증 연결

| 기능 | 변경 파일 | 검사 | 실패를 잡는 조건 | 미검증 |
|---|---|---|---|---|
| 공개 전/후 연결 | docs/assets/wrapup-release.js, docs/participant/index.html, docs/wrapup/wrapup.js | tests/wrapup.cjs | 기본 닫힘 제거 시 closed direct entry 실패 | 라이브 캐시·실제 게시 |
| 도구별 3장·11개 이미지·확대 | docs/wrapup/*, docs/assets/wrapup/* | tests/wrapup.cjs | 선택 도구·이미지로드·초점·390px 넘침·높이 조건 실패 | 실계정·Safari·스크린리더 |
| 글꼴 | 두 WOFF2·HTML·CSS·JS·SVG | tests/font-coverage.py, tests/wrapup-font-coverage.py | 실제 cmap에 없는 문자가 하나라도 있으면 실패 | 다른 OS 글꼴 렌더링 |
