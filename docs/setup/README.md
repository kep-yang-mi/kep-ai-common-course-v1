# 사전 설치 가이드북

`index.html`은 Windows/Mac × Claude/ChatGPT 선택 후 한 카드씩 따라가는 단독 HTML입니다. 스타일·글꼴·카드 데이터가 파일 안에 있어 자동 외부 요청 없이 열립니다. 참여자 페이지는 새 탭으로 이 문서를 열며 원래 탭의 진행 체크를 보존합니다.

MC는 M1~M12, WC는 W0+H1~H10과 접힌 스크립트 S1~S5, MG·WG는 G1~G2(ChatGPT 앱 안의 Codex를 회사 계정으로 열기, 설치 없음)입니다. `크게 보기`로 현장에서 같은 카드 번호를 안내할 수 있습니다.

ChatGPT 경로는 설치 없이 ChatGPT 앱 안의 Codex를 회사 계정으로 여는 두 장(G1·G2)입니다. 실제 화면 캡처가 없는 카드는 ‘화면 예시 준비 중’ 자리로 둡니다. 토큰 화면은 실제 촬영 대신 설명 그림 자리로 둡니다. 개인 진행 체크는 새로고침하면 초기화됩니다.

설치 확인이 끝나면 원래 참여자 탭으로 돌아갑니다. 마지막 카드의 참여자 페이지 링크는 새 페이지를 열며 환경만 복원합니다. 효과 표와 비교 실험은 참여자 Step 3에서 진행합니다.

글꼴은 참여자 페이지와 같은 Pretendard입니다. 라이선스는 `../participant/assets/Pretendard-LICENSE.txt`입니다. 검사는 저장소 루트에서 `node tests/setup-guide.cjs`로 실행합니다. Playwright 경로는 `PLAYWRIGHT_MODULE`, 결과 폴더는 `SETUP_EVIDENCE`로 지정합니다.
