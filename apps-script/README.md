> 보관된 시제품 안내: 이 폴더의 화면·진단 문항은 과거 구현 기록입니다. 현재 공개 가이드는 `docs/participant/`의 진단 프롬프트를 사용하며, 제출 폼·진행 보기 웹앱은 별도 작업본에서 관리합니다. 아래 절차는 기록으로 보존합니다.

# 참여자 페이지 — 회사 구글 계정 로그인 (Apps Script 웹앱)

참여자 페이지(`docs/participant/index.html`)를 Google Apps Script 웹앱으로 배포해, **회사 Google Workspace 계정으로 로그인한 사람만** 열 수 있게 합니다. 구글폼을 "조직 내 사용자만"으로 받는 것과 같은 방식이라 외부망에서도 회사 구글 계정이면 들어올 수 있습니다.

## 파일

| 파일 | 내용 |
|---|---|
| `appsscript.json` | 웹앱 설정. `access: DOMAIN`(배포한 계정과 같은 도메인 사용자만), `executeAs: USER_DEPLOYING`(배포자 권한으로 실행) |
| `Code.gs` | `doGet()`으로 `index.html`을 보여 주고, `getViewer()`로 로그인한 계정 이메일을 돌려줌 |
| `index.html` | `docs/participant/index.html` 복사본 + 상단에 로그인 계정 표시 스크립트. **직접 고치지 말고** 아래 스크립트로 다시 만듦 |

`access`·`executeAs` 값의 뜻: [Apps Script 매니페스트 문서](https://developers.google.com/apps-script/manifest/web-app-api-executable)

## 참여자 페이지를 고친 뒤

```bash
python3 scripts/build_apps_script.py   # apps-script/index.html 다시 생성
```

다시 만든 `index.html`을 Apps Script 프로젝트에 올리고, 아래 "배포 갱신"을 합니다.

## 처음 배포 (회사 구글 계정으로)

### 방법 A. 브라우저에서 붙여 넣기

1. 회사 계정으로 https://script.google.com 접속 → **새 프로젝트**. 이름: `AI 공통과정 참여자 페이지`
2. **프로젝트 설정(톱니)** → "편집기에서 'appsscript.json' 매니페스트 파일 표시" 체크
3. 편집기에서 `appsscript.json` 내용을 이 폴더의 `appsscript.json`으로 바꿈
4. `Code.gs` 내용을 이 폴더의 `Code.gs`로 바꿈
5. **파일 추가(+) → HTML** → 이름 `index` → 이 폴더의 `index.html` 내용을 붙여 넣음 (약 500KB라 붙여 넣기가 몇 초 걸릴 수 있음)
6. 저장

### 방법 B. clasp(명령줄)

```bash
npm install -g @google/clasp
clasp login                                   # 회사 계정으로 로그인
cd apps-script
clasp create --type webapp --title "AI 공통과정 참여자 페이지" --rootDir .
git diff appsscript.json                      # create 가 매니페스트를 덮어썼다면 git checkout 으로 되돌림
clasp push                                    # appsscript.json, Code.gs, index.html 업로드
```

`clasp create`가 만드는 `.clasp.json`에는 스크립트 ID가 들어 있으니 저장소에 커밋하지 않습니다(`.gitignore`에 넣어 둠).

### 배포

1. 편집기 오른쪽 위 **배포 → 새 배포**
2. 유형: **웹 앱**
3. 다음 사용자 인증 정보로 실행: **나**
4. 액세스 권한이 있는 사용자: **〈회사 도메인〉 내 모든 사용자**
5. **배포** → 처음 한 번 권한 승인(이메일 주소 보기) → 나오는 **웹 앱 URL**(`https://script.google.com/a/macros/<도메인>/s/.../exec`)을 공지에 씁니다

### 배포 갱신 (내용을 고친 뒤 같은 URL 유지)

**배포 → 배포 관리 → 연필(수정) → 버전: 새 버전 → 배포**. "새 배포"를 다시 누르면 URL이 바뀌니 주의합니다.

## 확인할 것

- 회사 계정이 아닌 개인 구글 계정으로 URL을 열면 접근이 거부되어야 합니다
- 화면 오른쪽 위에 로그인한 회사 이메일이 보여야 합니다(폭 640px 이하 화면에서는 숨김)
- Apps Script 웹앱은 구글이 만든 틀(iframe) 안에서 열립니다. 목차 이동·복사 버튼은 로컬에서 같은 조건(sandbox iframe)으로 확인했지만, 실제 배포 화면에서도 한 번 눌러 봅니다
- 화면 위쪽에 구글이 "이 애플리케이션은 Google이 아닌 다른 사용자가 만들었습니다" 같은 안내를 띄울 수 있습니다

## 알아 둘 것

- 접근 제한은 Apps Script URL에만 걸립니다. GitHub Pages 주소(`/participant/`)는 공개 저장소의 공개 페이지라 그대로 열립니다. 로그인한 사람만 보게 하려면 공지에는 Apps Script URL만 쓰고, 필요하면 GitHub Pages의 참여자 페이지를 내립니다(별도 결정)
- 실행 계정이 "나"(배포자)라서 참여자는 별도 권한 승인 없이 로그인만 하면 됩니다
