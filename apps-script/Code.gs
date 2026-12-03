/**
 * AI 공통과정 참여자 페이지 — Apps Script 웹앱
 *
 * appsscript.json 의 webapp.access 가 "DOMAIN" 이라서
 * 배포한 계정과 같은 Google Workspace 도메인 계정으로 로그인한 사람만 열 수 있다.
 * (구글폼을 "조직 내 사용자만"으로 받는 것과 같은 방식)
 *
 * index.html 은 docs/participant/index.html 을 scripts/build_apps_script.py 로 복사해 만든다.
 * 참여자 페이지를 고치면 스크립트를 다시 돌리고 index.html 을 다시 올린다.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('AI 공통과정')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** 화면 상단에 로그인한 계정을 보여 주기 위한 함수 (index.html 에서 호출) */
function getViewer() {
  return Session.getActiveUser().getEmail();
}
