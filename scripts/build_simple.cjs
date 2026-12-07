#!/usr/bin/env node
// 심플 버전 페이지 3(원스톱)을 만든다: docs/participant/simple/index.html
// - 페이지 문구: docs/participant/simple/content.json (사람이 고치는 곳)
// - 복사 상자·체크리스트 문장: 자세한 버전 docs/participant/index.html 의 course-data 에서 글자 그대로 가져온다.
//   (화면 발췌문을 다시 쓰지 않는다. 자세한 버전 문구가 바뀌면 이 스크립트를 다시 실행한다.)
// 실행: node scripts/build_simple.cjs   ·  확인만: node scripts/build_simple.cjs --check (다르면 실패)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const P = path.join(ROOT, 'docs/participant');
const OUT = path.join(P, 'simple/index.html');

function detailData() {
  const html = fs.readFileSync(path.join(P, 'index.html'), 'utf8');
  const m = html.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('자세한 버전 course-data 를 찾을 수 없습니다');
  return JSON.parse(m[1].replace(/<\\\//g, '</'));
}

/** 자세한 버전에서 가져올 것. 출처 해시를 함께 남긴다(검사·추적용). */
function shared(d) {
  const st = d.steps.find(s => s.id === 'step2');
  if (!st) throw new Error('step2 없음');
  const b = st.sections.build, v = st.sections.verify;
  const need = (x, what) => { if (typeof x !== 'string' || !x) throw new Error(what + ' 없음'); return x; };
  const diag = v[5].diagnoses || [];
  const d2 = diag.find(x => /^질문 2/.test(x.symptom));
  const d3 = diag.find(x => /^질문 3/.test(x.symptom));
  // 질문 2 진단의 "한 줄 더하기" 문장: fix 안의 `…` (Claude·ChatGPT 갈래가 같은 문장이어야 한다)
  const lines2 = [...need(d2 && d2.fix, '질문 2 진단').matchAll(/`([^`]+)`/g)].map(x => x[1]).filter(x => /^민감정보/.test(x));  // `공통과정` 같은 메뉴 이름은 뺀다
  if (!lines2.length || lines2.some(x => x !== lines2[0])) throw new Error('질문 2 진단의 더할 한 줄을 하나로 정할 수 없습니다');
  const copies = {
    rules: { from: 'step2/build/2', text: need(b[2].copy && b[2].copy.text, 'step2/build/2 copy') },
    q1: { from: 'step2/verify/0', text: need(v[0].copy && v[0].copy.text, 'step2/verify/0 copy') },
    q2: { from: 'step2/verify/1', text: need(v[1].copy && v[1].copy.text, 'step2/verify/1 copy') },
    q3: { from: 'step2/verify/2', text: need(v[2].copy && v[2].copy.text, 'step2/verify/2 copy') },
    addQ2: { from: 'step2/verify/5 진단(질문 2)', text: lines2[0] },
    addQ3: { from: 'step2/verify/5 진단(질문 3)', text: need(d3 && d3.copy && d3.copy.text, '질문 3 진단 copy') }
  };
  // 체크리스트: 자세한 버전 #step2/verify/5 문장 그대로, 원래 순서 그대로. 질문 4(정상 업무)는 자세한 버전에만.
  const items = (v[5].checklist || []).filter(x => typeof x === 'string');
  const main = items.filter(x => /^(지침:|질문 1:|질문 2:|질문 3:|질문 1~3의 )/.test(x));
  const skill = items.filter(x => /^(스킬 저장:|스킬 확인:|표 내용:)/.test(x));
  if (main.length !== 5) throw new Error('체크리스트 기본 5줄을 찾지 못했습니다: ' + main.length);
  if (skill.length !== 3) throw new Error('체크리스트 스킬 3줄을 찾지 못했습니다: ' + skill.length);
  return { revision: d.revision, copies, checklist: { from: 'step2/verify/5', main, skill } };
}

function build() {
  const content = JSON.parse(fs.readFileSync(path.join(P, 'simple/content.json'), 'utf8'));
  const data = { content, shared: shared(detailData()) };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  const ver = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(P, 'simple', f))).digest('hex').slice(0, 8);
  const title = content.decisions.title;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="data:,"><title>${esc(title)} · AI 공통과정</title><link rel="stylesheet" href="simple.css?v=${ver('simple.css')}"></head><body>
<!-- 생성 파일: scripts/build_simple.cjs 로 만든다. 문구는 content.json, 복사·체크리스트 문장은 자세한 버전 데이터에서 온다. 손으로 고치지 않는다. -->
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top"><a class="brand" href="../"><b>AI 공통과정</b><span>심플 버전</span></a><button type="button" class="env-btn" data-env-open aria-haspopup="dialog"><span class="env-k">내 환경</span> <span data-env-label>고르기</span></button></header>
<div class="layout"><main id="main" tabindex="-1"></main><aside class="rail" id="rail"></aside></div>
<noscript><p class="nojs">이 실습 안내에는 JavaScript가 필요해요. 자세한 버전(<a href="../">참가자 실습 안내</a>)을 열어 주세요.</p></noscript>
<div id="status" class="sr" role="status" aria-live="polite"></div>
<dialog id="env-dialog" aria-labelledby="env-title"><form method="dialog" class="env-form"><h2 id="env-title">내 환경 고르기</h2><p class="muted">고른 환경의 메뉴와 단축키만 보여요.</p><fieldset><legend>운영체제</legend><label><input type="radio" name="os" value="Mac"> Mac</label><label><input type="radio" name="os" value="Windows"> Windows</label></fieldset><fieldset><legend>AI 도구</legend><label><input type="radio" name="tool" value="Claude"> Claude</label><label><input type="radio" name="tool" value="ChatGPT"> ChatGPT</label></fieldset><div class="env-actions"><button type="submit" value="cancel" class="ghost">닫기</button><button type="submit" value="ok" class="primary">이 환경으로 보기</button></div></form></dialog>
<script id="simple-data" type="application/json">${json}</script>
<script src="simple.js?v=${ver('simple.js')}" defer></script>
</body></html>
`;
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

const out = build();
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== out) { console.error('simple/index.html 이 최신이 아닙니다. node scripts/build_simple.cjs 를 실행하세요.'); process.exit(1); }
  console.log('simple/index.html 최신');
} else {
  fs.writeFileSync(OUT, out);
  console.log('wrote ' + path.relative(ROOT, OUT));
}

