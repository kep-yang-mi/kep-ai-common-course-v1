# 카카오엔터프라이즈 AI 공통과정 (Pilot)

카카오엔터프라이즈 전사 크루가 회사의 AI 활용 원칙(“AI를 쓰기 전, 다섯 가지 질문”)을 자기 AI 도구에 넣고, AI와 만든 결과를 회사 자산으로 남기는 법을 배우는 Pilot 과정의 기획·운영 문서 모음입니다.

## 폴더

| 경로 | 내용 |
|---|---|
| `docs/ceo-report/` | CEO 보고 페이지(`ceo-report.html`)와 부록 "이후 교육 과정 주제 제안"(`ceo-next-topics.html`, 두 페이지는 서로 링크됨, 각각 오프라인에서 열리는 단일 파일). A4 인쇄본은 본문+부록 합본(`ceo-report.pdf`)과 부록 단독(`ceo-next-topics.pdf`) |
| `plan/ceo-plan.md` | CEO 보고 기획안 — 보고 페이지의 내용 정본 |
| `notice/notice.md` | 과정 안내 공지(신청·일정·장소·녹화·테이크아웃 미션) |
| `notice/notice-1st-original.md` | 사내 게시판에 처음 게시된 1차 공지 원문 |
| `handson/handson-spec.md` | 핸즈온 페이지 기획서(단계별 화면·문구·출처) |
| `docs/participant/` | 진단 프롬프트·요청문 실험·지침/스킬·읽기 전용 위키 실습을 한 화면씩 진행 |
| `design/` | 핸즈온 페이지 와이어프레임(`wireframe-v2.png`)과 수료인증뱃지 컬렉션 와이어프레임(`badge-v2-wireframe.png`) |
| `site/axs-tf-kit.html` | AXS TF 공유용 공통과정 진행 키트 v0.2 — 과정 개요·당일 시간표·실습 단계 상세·테이크아웃 미션·사전 준비 체크리스트·[확인 필요] 모음을 한 페이지에 정리. 공개 전 [확인 필요] 표시가 남아 있음 |
| `apps-script/` | 참여자 페이지를 회사 구글 계정 로그인으로 여는 Apps Script 웹앱(`appsscript.json`·`Code.gs`·`index.html`)과 배포 절차(`README.md`) |
| `scripts/build_apps_script.py` | `docs/participant/index.html`로 `apps-script/index.html`을 다시 만드는 스크립트 |

## 판

| 문서 | 판 | 기준일 |
|---|---|---|
| CEO 보고 페이지 | v3.2 | 2026-12-03 |
| CEO 보고 기획안 | v3.13 | 2026-12-03 |
| 이후 교육 과정 주제 제안(부록) | v2.1 | 2026-12-03 |
| 과정 안내 공지 | v4.5 | 2026-12-03 |
| 핸즈온 기획서 | v1.12 | 2026-12-03 |
| 진단 프롬프트·위키 읽기 | v2.3 | 2026-12-04 |
| 와이어프레임 | 전체 화면 v2 · 뱃지 v2 | 2026-12-03 |

각 문서 첫머리의 판 기록이 문서별 정본입니다. 문서를 고칠 때는 브랜치를 만들고 PR 로 올립니다.

## 웹페이지

- 공개 주소(GitHub Pages, `main` 브랜치 `/docs`): https://kep-yang-mi.github.io/kep-ai-common-course-v1/ — 첫 화면에서 CEO 보고로 바로 넘어갑니다
- 공개 주소로 열리는 것은 `docs/` 안의 파일뿐입니다. `docs/` 에는 첫 화면·HTML·PDF 만 두고, 기획·운영 문서와 와이어프레임은 저장소 루트의 `plan/`·`notice/`·`handson/`·`design/` 에 둡니다
- `docs/.nojekyll`: GitHub Pages 의 Jekyll 변환을 끕니다
- Pages 는 저장소 관리자가 Settings → Pages 에서 켭니다

## 운영 메모

- 크루용 페이지와 AXS TF 키트는 `site/` 에서 만듭니다. 공개 주소로 열려면 확정 뒤 `docs/` 로 옮깁니다.
- 공지의 캘린더 등록 링크는 저장소에 두지 않고 사내 게시판 공지를 기준으로 합니다(링크 주소에 주최 계정 정보가 들어 있음).
- 넣지 않는 것: 미션 정답 키(“문서 속 춘식이를 찾아라”), 계정·토큰 등 인증 정보, 내부 컴퓨터 경로.

기존 `handson/quiz.md`와 `apps-script/`의 진단 문항은 과거 기획·시제품 기록입니다. 현재 공개 참여자 페이지는 진단 프롬프트를 사용하며, 진단 응답을 저장·제출하지 않습니다. 제출 폼과 진행 보기 웹앱은 별도 작업본에서 관리합니다.
