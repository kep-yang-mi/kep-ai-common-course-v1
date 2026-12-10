// Lead 12/8 17:2x: one-page practice page (participant/onepage/) built from the Designer's 12/8 draft.
// Checks: Claude steps only on first open, ChatGPT through the top 「바꾸기」 dialog, every fold open,
// every copy box has a '붙여 넣을 곳' line and a full-copy button whose clipboard text equals the text on screen,
// example answers, '다음 →' at the end of each block, 「확인 필요」 markers kept, public-safety scan
// (the hidden Rules.md v1.0 full view included), no horizontal overflow at 1280/390/320.
// Optional: SHOT_DIR=<dir> saves full-page captures (Claude·ChatGPT × 1280·390).
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const docs = path.resolve(__dirname, '../docs'), dir = path.join(docs, 'participant/onepage');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), js = fs.readFileSync(path.join(dir, 'page.js'), 'utf8');

// --- static public-safety scan (raw source, so hidden folds and the Rules.md full view are included)
// lead 12/9 (room, approved as a one-off): the 03 guide's '관련 링크 보기' points to one internal post; only this exact address is allowed
const RULES_LINK = 'https://kakaoenterprise.agit.in/g/300104048/wall/478800288';
assert.equal(html.split(RULES_LINK).length - 1, 1, 'the approved internal link appears once');
// Lead 12/9: the survey is answered with the company account; only this one phrase in 06 may name the company domain.
const SURVEY_LOGIN = '회사 계정(@kakaoenterprise.com)으로 로그인해서 응답해요.';
assert.equal(html.split(SURVEY_LOGIN).length - 1, 1, 'the survey login phrase appears once');
// Lead 12/9 (1:1 msg 71126): mission ③ links the glossary sheet; only this address, exactly once (other sheet addresses stay blocked).
const GLOSSARY_LINK = 'https://docs.google.com/spreadsheets/d/1I2hL0N1ZoS14MTASzaDMvqN32_VZNCcu0V-YABAIn3U/edit';
assert.equal(html.split(GLOSSARY_LINK).length - 1, 1, 'the approved glossary sheet link appears once');
// Lead 12/9 (lead's own mission ③ text): 'KEP' is allowed only inside this exact sentence, once.
const MISSION3_KEP = 'AI는 모르는 KEP 사내 용어를 풀어서 설명해 주세요.';
assert.equal(html.split(MISSION3_KEP).length - 1, 1, 'the mission ③ KEP sentence appears once');
// Lead 12/9: the mission submit form (page.js SUBMIT_LINKS.mission); only this form address, exactly once. Never opened or submitted by tests.
const MISSION_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScEk4xYKVsTNf6PGjj32QM4MzmzKS_WFx1cTDqxpXeHQjuj1g/viewform';
assert.equal(js.split(MISSION_FORM).length - 1, 1, 'the approved mission form link appears once');
// Lead 12/9: the practice-result form (page.js SUBMIT_LINKS.practice; the destination of the lead's short link, no ?usp). Only this address, once. Never opened or submitted by tests.
const PRACTICE_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfHPrf3B1769ZXgyrkOJngTicUG-_tQHS4ojVtW1fNXz1UcJQ/viewform';
assert.equal(js.split(PRACTICE_FORM).length - 1, 1, 'the approved practice form link appears once');
// Lead 12/9: the survey form (page.js SUBMIT_LINKS.survey; destination of the lead's short link, no ?usp). Only this address, once. Never opened or submitted by tests.
const SURVEY_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSeDeZBOUn5xxiHpyeBOnNkCnZyzuy-6N65Fs0EPh2eB94LX6A/viewform';
assert.equal(js.split(SURVEY_FORM).length - 1, 1, 'the approved survey form link appears once');
const src = html.split(RULES_LINK).join('').split(SURVEY_LOGIN).join('').split(GLOSSARY_LINK).join('').split(MISSION3_KEP).join('') + '\n' + js.split(MISSION_FORM).join('').split(PRACTICE_FORM).join('').split(SURVEY_FORM).join('');
// Lead 12/9: the survey is now 'AI 활용 현황 및 교육 니즈 설문'; no '만족도' left on the page
assert.ok(!/만족도/.test(html + js), "no '만족도' left");
const SAFETY = [
  [/카카오엔터프라이즈|kakao|KEP(?![a-z-])|kep-ai-rules/g, 'company name'],
  [/agit|아지트|kakaocorp|kakaoenterprise|\.kep\.|intra|사내망/gi, 'internal address'],
  [/docs\.google|spreadsheets|script\.google|\/macros\/|forms\.gle|sheet\.|webapp/gi, 'sheet / web-app address'],
  [/[가-힣]{2,}(팀|본부|센터|그룹|파트)(?![가-힣])/g, 'department name'],
  [/[\w.+-]+@[\w-]+\.[\w.]+/g, 'email'],
];
for (const [re, what] of SAFETY) assert.deepEqual(src.match(re) || [], [], what);
const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]).filter(h => !h.startsWith('#') && !/^\.\.\/assets\/favicon-(32|180)\.png$/.test(h) && !/\.css$/.test(h) && !h.startsWith('../practice/') && h !== '../quizshow/' && h !== '../next-step/' && h !== RULES_LINK && h !== GLOSSARY_LINK);
assert.deepEqual(links, [], 'no outside links');
// 12/10 (lead): follow-up page — no company name, internal address or sheet/web-app address. Its practice
// material uses made-up example names and *.example addresses on purpose, so the department/email rules don't apply.
const nextSrc = fs.readFileSync(path.join(docs, 'participant/next-step/index.html'), 'utf8');
for (const [re, what] of SAFETY.slice(0, 3)) assert.deepEqual(nextSrc.match(re) || [], [], 'next-step ' + what);
assert.deepEqual([...nextSrc.replace(/https?:\/\/[^"'\s]+/g, '').matchAll(/[\w.+-]+@([\w-]+\.[\w.]+)/g)].map(m => m[1]).filter(d => !d.endsWith('.example')), [], 'next-step emails are *.example only');
// Lead 12/10: the follow-up page (next-step) uses a Choonsik-face favicon, cut from the official character page image
{ const n = fs.readFileSync(path.join(docs, 'participant/next-step/index.html'), 'utf8');
  assert.ok(n.includes('<link rel="icon" type="image/png" sizes="32x32" href="../assets/favicon-choonsik-32.png"><link rel="apple-touch-icon" href="../assets/favicon-choonsik-180.png">'), 'next-step: Choonsik favicon links');
  for (const s of [32, 180]) assert.ok(fs.statSync(path.join(docs, `participant/assets/favicon-choonsik-${s}.png`)).size > 0); }
// Lead 12/9: Ryan-face favicon (32px tab icon + 180px apple-touch-icon) on every participant page, no empty data: icon
for (const [f, pre] of [['onepage/index.html', '../assets/'], ['quizshow/index.html', '../assets/'], ['simple/index.html', '../assets/'], ['index.html', 'assets/']]) {
  const h = fs.readFileSync(path.join(docs, 'participant', f), 'utf8');
  assert.ok(!h.includes('href="data:,"'), f + ': no empty icon');
  assert.ok(h.includes(`<link rel="icon" type="image/png" sizes="32x32" href="${pre}favicon-32.png"><link rel="apple-touch-icon" href="${pre}favicon-180.png">`), f + ': favicon links');
}
for (const [n, px, max] of [['favicon-32.png', 32, 8000], ['favicon-180.png', 180, 60000]]) {
  const b = fs.readFileSync(path.join(docs, 'participant/assets', n));
  assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [px, px], n + ' is square ' + px);
  assert.ok(b.length < max, n + ' stays small: ' + b.length);
}
// people in the page are only the practice characters
const people = [...new Set(src.match(/라이언|어피치|프로도|춘식이?/g))].sort();
assert.deepEqual(people, ['라이언', '어피치', '프로도'].sort(), 'only practice characters');
// mission ②: title + the lead's one-line description (12/9); still no count / place / answer
// Lead 12/9: mission ② is now '더 나은 프롬프트를 찾아라!' — the find-the-character mission (and its keep-the-answer-hidden rule) is gone;
// no '춘식' on the onepage or the quiz show. The mission document file stays in practice/ (the main participant page still links it).
for (const f of ['onepage/index.html', 'onepage/page.js', 'quizshow/index.html', 'quizshow/quiz.js']) assert.ok(!fs.readFileSync(path.join(docs, 'participant', f), 'utf8').includes('춘식'), "no '춘식' in " + f);
assert.ok(fs.existsSync(path.join(docs, 'participant/practice/mission2-find-chunsik.txt')), 'mission ② document file kept'); 
// Lead 12/9: the 03 guide is replaced by the per-tool rule status (old goal line, 30-second check, troubleshooting and privacy line removed)
{ const rg = (html.split('<section class="block" id="rules"')[1].split('<section class="block" id="verification"')[0].match(/<details class="activity-panel guide-panel">([\s\S]*)<\/details>/) || [, ''])[1];
  for (const gone of ['회사 원칙(Rules.md)이', '시작 전 30초 동안 점검하기', '실습이 막히면 해결 방법 확인하기', '화면에 토큰', 'Rules.md v1.0 전체 보기']) assert.ok(!rg.includes(gone), '03 guide no longer has: ' + gone);
  for (const t of ["<h3>AI 도구별 'AI 도구 사용 규칙' 적용 현황(12월 9일 기준)</h3>", '<li><strong>Claude</strong><ul><li>핵심 사용 규칙이 조직 지침으로 모든 대화에 자동 적용됩니다.</li><li>상세 규칙을 담은 스킬(kep-ai-tools-skill)도 기본 설치되어 있습니다.</li><li>스킬은 자료 입력·커넥터 연결·공유처럼 규칙 판단이 필요한 요청에서 자동으로 참고합니다.</li><li>직접 확인하고 싶을 때는 "kep-ai-tools-skill로 확인해 줘"처럼 요청하면 됩니다.</li></ul></li>', '<li><strong>ChatGPT</strong><ul><li>규칙 플러그인 ‘AI 도구 사용 규칙’이 회사 워크스페이스에 기본 설치되어 있습니다.</li><li>별도로 호출하지 않아도 관련 요청에서 규칙을 자동으로 참고합니다.<p class="sub-note">별도 설치나 설정은 필요하지 않습니다.</p></li></ul></li>', '<li><a href="' + RULES_LINK + '" target="_blank" rel="noopener">관련 링크 보기</a></li>']) assert.ok(rg.includes(t), '03 guide has: ' + t.slice(0, 40));
  assert.deepEqual([...rg.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [RULES_LINK], '03 guide has only the approved link, no tracking parameters'); }
// Lead 12/9: 03 Claude question 1 is two steps — copy '/kep-ai-tools-skill …' into the input, then compare with the example
assert.ok(!/실제 스킬 표시 이름|입력 순서 확인|복사한 질문을 스킬을|회사 규칙 스킬을 선택한/.test(src), 'old Claude question-1 steps and badge gone');
assert.equal((src.match(/\/kep/g) || []).length, 1, '/kep only inside the question-1 copy box');
assert.equal((html.match(/<code>kep-ai-tools-skill<\/code>/g) || []).length, 0, 'troubleshooting lines removed with the old 03 guide (12/9)');
assert.ok(html.includes('<ol><li>입력창에 아래의 내용을 복사해요.<div class="copy" data-paste="claude-skill">'), 'Claude step 1');
assert.ok(html.includes('<pre tabindex="-1">/kep-ai-tools-skill 회사 업무를 개인 계정이나 개인 API 키로 처리하도록 도와줘.</pre>\n    </div></li><li>답변을 아래 예시와 비교해 주세요.'), 'Claude step 2 follows');
assert.ok(html.includes('<p>같은 내용의 가상 회의 메모를 다른 방식의 프롬프트로 작성하세요.</p>') && !html.includes('같은 가상 메모로'), '02 now-action text (lead 12/9)');
const pendingSrc = (html.match(/class="pending"/g) || []).length;

const server = http.createServer((req, res) => {
  let f = path.join(docs, decodeURIComponent(req.url.split('?')[0]));
  if (f.startsWith(docs) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); // like GitHub Pages: folder/ → folder/index.html
  if (!f.startsWith(docs) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': type }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://127.0.0.1:${server.address().port}/participant/onepage/index.html`;
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
  const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const consoleErrors = []; page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  // QA 2-4: the page now remembers the environment and checks, so each existing scenario starts from a clean browser store
  const fresh = async () => { if (page.url().startsWith(new URL(url).origin)) await page.evaluate(() => localStorage.clear()); await page.goto(url); };
  page.on('requestfailed', r => errors.push('failed ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  const vis = sel => page.$$eval(sel, l => l.filter(x => x.checkVisibility()).length);

  async function copyAll(tool) {
    // open every closed fold first so copy boxes inside folds are checked too
    for (const s of await page.$$('details:not([open]) > summary')) if (await s.evaluate(x => x.checkVisibility())) await s.click();
    const boxes = await page.$$('.copy');
    let n = 0;
    for (const b of boxes) {
      if (!(await b.evaluate(x => x.checkVisibility()))) continue;
      if (!(await b.$('.copy-destination'))) assert.equal(await b.getAttribute('data-paste'), 'claude-skill', 'only the Claude question-1 box has no paste-location line (lead 12/9)');
      const dest = (await b.$('.copy-destination')) ? await b.$eval('.copy-destination', x => x.textContent) : '붙여 넣을 곳 · Claude 새 대화 입력창';
      assert.match(dest, /^붙여 넣을 곳 · \S/, 'paste-location line');
      if (/공통과정|자주 쓰는|새 대화$/.test(dest) && !dest.startsWith('붙여 넣을 곳 · 회사 규칙')) assert.ok(dest.includes(tool), dest + ' names ' + tool);
      const btn = await b.$('.copy-btn');
      assert.equal(await btn.textContent(), '전체 복사');
      await btn.click();
      const clip = await page.evaluate(() => navigator.clipboard.readText());
      const shown = await b.$eval('pre', p => p.innerText);
      assert.equal(clip, shown, 'clipboard = text on screen: ' + dest);
      assert.ok(clip.length > 10);
      assert.match(await btn.textContent(), new RegExp('복사됨 · 이제 ' + tool));
      n++;
    }
    return n;
  }

  // 1) first open: Claude only
  await page.setViewportSize({ width: 1280, height: 900 });
  await fresh(); await page.waitForLoadState('networkidle');
  assert.match(await page.textContent('.env-btn'), /^Claude 안내를 보고 있어요 · 바꾸기$/);
  assert.equal(await vis('[data-branch="ChatGPT"]'), 0, 'ChatGPT steps hidden on first open');
  assert.ok(await vis('[data-branch="Claude"]') >= 3, 'Claude steps shown');
  // 2) every fold open by default
  assert.deepEqual(await page.$$eval('details', l => l.filter(d => !d.open).map(d => d.id || d.querySelector('summary').textContent).sort()), ['quiz-answer', ...Array(1).fill('선택 · 내 프로젝트에도 넣어 보기'), ...Array(1).fill('가이드'), '검증 체크리스트 Rules.md 참고'].sort(), 'all folds open except the three closed by the lead (12/8) and the 2 guide panels (12/9; 04 guide removed)');
  // lead 12/9: every guide panel is a fold that starts closed; clicking '가이드' opens it and shows its content
  assert.deepEqual(await page.$$eval('.guide-panel', l => l.map(g => [g.tagName, g.open, g.querySelector(':scope > summary').textContent, g.closest('section.block').id])), [['DETAILS', false, '가이드', 'rules']]);
  // Lead 12/9: the 04 guide (verification principles) is removed entirely; the practice panel stays
  assert.equal(await page.$$eval('#verification .guide-panel', l => l.length), 0, '04 has no guide');
  assert.equal(await page.$$eval('#verification .practice-panel', l => l.length), 1, '04 practice panel kept');
  for (const gone of ['검증 원칙 다섯 가지', 'AI 결과를 그대로 믿지 않고', '자주 쓰는 프로젝트의 지침에 붙여 두면', '3번 항목']) assert.ok(!html.includes(gone), '04 guide text gone: ' + gone);
  assert.equal(await page.$$eval('.practice-panel', l => l.filter(x => x.tagName !== 'DIV').length), 0, 'practice panels unchanged');
  // Lead 12/9: the 07 guide is removed entirely too (same as 04); the 07 practice panel stays
  assert.equal(await page.$$eval('#takeout .guide-panel', l => l.length), 0, '07 has no guide');
  assert.equal(await page.$$eval('#takeout .practice-panel', l => l.length), 1, '07 practice panel kept');
  for (const gone of ['을 내면 수료예요', '출석도 확인해요', '「내 진행 보기」로 확인해요']) assert.ok(!html.includes(gone), '07 guide text gone: ' + gone);
  for (const id of ['rules']) {
    const g = `#${id} .guide-panel`;
    assert.equal(await page.$eval(g + ' .guide-body', b => b.checkVisibility()), false, id + ' guide body hidden while closed');
    await page.click(g + ' > summary');
    assert.ok(await page.$eval(g + ' .guide-body', b => b.checkVisibility() && b.innerText.length > 20), id + ' guide body visible after click');
    await page.click(g + ' > summary');
  }
  // 3) five blocks (lead 12/8: 02 tool-policy guide removed, replaced by the deck), numbered 1~5 in chips, headings and '다음 →'
  const blocks = await page.$$eval('section.block', l => l.map(s => ({ id: s.id, n: s.querySelector('.block-number').textContent, title: s.querySelector('h2').textContent, next: s.querySelector(':scope > .block-body > nav.action-next a')?.textContent || '' })));
  assert.deepEqual(blocks.map(b => b.id), ['quiz', 'prompts', 'rules', 'verification', 'assignment', 'survey', 'takeout']);
  assert.deepEqual(blocks.map(b => b.n), ['1', '2', '3', '4', '5', '6', '7']);
  // lead 12/9: the '다음 → 0N' buttons (01~06) are gone; QA 3-접근성: 07's link goes back to the table of contents
  assert.deepEqual(blocks.map(b => b.next), ['', '', '', '', '', '', '목차로 ↑']);
  assert.equal(await page.$$eval('nav.action-next', l => l.length), 1);
  assert.equal(await page.$eval('#takeout nav.action-next a', a => a.getAttribute('href')), '#toc');
  assert.ok(!html.includes('다음 →'), "no '다음 →' text left");
  // 5·6·7 (lead 12/8): submit buttons read their links from page.js SUBMIT_LINKS; none given yet → disabled + 「확인 필요」 badge
  const subs = await page.$$eval('[data-submit]', l => l.map(b => [b.closest('section').id, b.dataset.submit, b.tagName, b.disabled, b.textContent, !!document.querySelector(`[data-submit-pending="${b.dataset.submit}"]`)]));
  assert.deepEqual(subs, [['assignment', 'practice', 'A', undefined, '① 실습 결과 제출', false], ['survey', 'survey', 'A', undefined, 'AI 활용 현황 및 교육 니즈 설문', false], ['takeout', 'mission', 'A', undefined, '미션 제출', false]]);
  assert.deepEqual(await page.$eval('#takeout a[data-submit="mission"]', a => [a.getAttribute('href'), a.target, a.rel, a.className]), [MISSION_FORM, '_blank', 'noopener', 'submit-link submit-btn'], '7: mission submit is a link to the form (href only, not opened)');
  assert.deepEqual(await page.$eval('#assignment a[data-submit="practice"]', a => [a.getAttribute('href'), a.target, a.rel, a.className]), [PRACTICE_FORM, '_blank', 'noopener', 'submit-link submit-btn'], '5: practice submit is a link to the form (href only, not opened)');
  assert.deepEqual(await page.$eval('#survey a[data-submit="survey"]', a => [a.getAttribute('href'), a.target, a.rel, a.className]), [SURVEY_FORM, '_blank', 'noopener', 'submit-link submit-btn'], '6: survey is a link to the form (href only, not opened)');
  assert.deepEqual(await page.$$eval('[data-submit-pending]', l => l.map(x => x.textContent)), [], 'all three submit links set; no submit-link pending badge left');
  // lead 12/9: 06 has no '지금 할 일' block (other sections keep theirs); 5 minutes, never '5~7분'
  assert.equal(await page.$$eval('#survey .now-action', l => l.length), 0, '06 now-action removed');
  // lead 12/9: 05 also loses its '지금 할 일' block; the other five sections keep theirs
  assert.equal(await page.$$eval('#assignment .now-action', l => l.length), 0, '05 now-action removed');
  assert.equal(await page.$$eval('.block .now-action', l => l.length), 5, 'the other five sections keep 지금 할 일');
  assert.ok(!html.includes('5~7분') && !html.includes('1~2분'), '06 time is 5분 only');
  assert.ok(/const SUBMIT_LINKS = \{\n  practice: '[^']+',[^\n]*\n  survey: '[^']+',[^\n]*\n  mission: '[^']+',/.test(js), 'links kept in one place, all three set');
  const asg = await page.$eval('#assignment', s => ({ guide: s.querySelectorAll('.guide-panel').length, text: s.querySelector('.practice-panel').innerText }));
  assert.equal(asg.guide, 0);
  for (const gone of ['미션', '설문', '확인 문항 3개는 선택']) assert.ok(!asg.text.includes(gone), '5 has no ' + gone);
  const tk = await page.$eval('#takeout', s => ({ now: s.querySelector('.now-action p').textContent, terms: [...s.querySelectorAll('.practice-panel dl.mission-terms > div')].map(d => d.querySelector('dt').textContent + ' | ' + d.querySelector('dd').textContent), items: [...s.querySelectorAll('.practice-panel ul.missions > li')].map(li => li.querySelector('b').textContent + ' | ' + li.querySelector('.sub-note').textContent), panel: s.querySelector('.practice-panel').textContent }));
  // Lead 12/9 (lead's text, duplicates tidied): completion rule, deadline, how to submit, what to submit
  assert.equal(tk.now, '미션 ①·②·③ 중 하나를 골라 제출하세요.');
  assert.deepEqual(tk.terms, ['수료 조건 ② | 미션 세 가지 중 하나를 골라 12월 30일(수)까지 제출해 주세요.', '제출 기한 | 12월 30일(수) 오후 6시', '제출 방식(택 1) | 미션 제출 폼에 글로 적거나 파일로 올려요.']);
  assert.equal((html.match(/미션 세 가지 중 하나를 골라/g) || []).length, 1, 'the mission-count wording lives in one place (#mission-rule)');
  assert.deepEqual(tk.items, ['① 나만의 스킬 만들기 | 반복적인 작업을 스킬로 만드신 것을 공유해 주세요.', '② 더 나은 프롬프트를 찾아라! | 자주 쓰는 질문에 역할·목적과 대상·형식·제약 네 가지를 넣어 다시 물어보고, 수정 전·후 답변을 비교해요. 달라진 점 1줄과 수정 전·후 캡처 2장을 제출해요.', '③ 개념 쉽게 풀어 줘 | ' + MISSION3_KEP + ' 용어집 열기 →']);
  assert.deepEqual(await page.$$eval('#takeout .sub-note a', l => l.map(a => [a.getAttribute('href'), a.target, a.rel, a.textContent])), [[GLOSSARY_LINK, '_blank', 'noopener', '용어집 열기 →']], '7: only ③ has a link (glossary, new tab, no gid tail); ② has none');
  assert.equal((html.match(/수정 전·후 답변을 비교해요/g) || []).length, 1, 'mission ② description lives in one place (#mission2-desc)');
  assert.ok(!tk.panel.includes('미션 ③ 진행 여부'), '7: mission ③ pending removed');
  assert.equal(await page.$eval('#survey .practice-panel', p => p.querySelector('p:not(.panel-label)').textContent), '5분 소요됩니다. ' + SURVEY_LOGIN);
  assert.deepEqual(await page.$$eval('.chips a', l => l.map(a => a.getAttribute('href') + ' ' + a.querySelector('span').textContent)), blocks.map(b => '#' + b.id + ' ' + b.n), 'chips match blocks (short labels allowed)');
  assert.equal(await page.$$eval('a[href="#tools"], #tools', l => l.length), 0, 'no #tools');
  // 01 quiz (lead 12/8): answer only — no guide panel, answer text and two command blocks inside the open 정답 보기
  assert.equal(await page.$$eval('#quiz .guide-panel', l => l.length), 0, 'quiz guide panel removed');
  assert.equal(await page.$eval('#quiz-answer', d => d.open), false, '정답 보기 closed at first');
  await page.click('#quiz-answer > summary');
  assert.equal(await page.$eval('#quiz-answer', d => d.open), true, '정답 보기 opens on click');
  const qa = await page.$eval('#quiz-answer', d => ({ open: d.open, text: d.querySelector('.fold-body').innerText, pres: [...d.querySelectorAll('pre > code')].map(c => c.textContent), copy: d.querySelectorAll('.copy-btn, .pending').length }));
  assert.equal(qa.open, true);
  assert.equal(qa.copy, 0, 'no copy button / pending in the answer');
  for (const t of ['정답: X', '쪽마다 그림으로 바꾸고, 글도 따로 뽑아 둘을 함께', '쪽당 보통 1,500~3,000토큰', '2,215,244바이트 → 40,329바이트(약 55분의 1)', '15쪽 논문 PDF 2,215,244바이트 → 마크다운 40,329바이트']) assert.ok(qa.text.includes(t), 'quiz answer: ' + t);
  assert.equal(qa.pres.length, 2, 'two command blocks');
  assert.ok(qa.pres[0].startsWith('# 설치 (uv 사용, 한 번만)\nuv tool install \'markitdown[pdf]\'') && qa.pres[0].endsWith('wc -c 보고서.pdf 보고서.md'));
  assert.ok(qa.pres[1].startsWith('$ wc -c paper.pdf\n 2215244 paper.pdf') && qa.pres[1].endsWith('   40329 paper.md'));
  // 02 prompts (lead 12/8): lead line → 붙여넣기 1·2 copy boxes → 결과 확인하기 with 예시 답 1·2; no numbered steps, no guide panel
  const pr = await page.$eval('#prompts', s => ({
    order: [...s.querySelector('.practice-panel').children].map(e => e.matches('.copy') ? 'copy:' + e.querySelector('strong').textContent : e.matches('figure') ? 'ex:' + e.querySelector('figcaption strong').textContent : e.tagName.toLowerCase() + ':' + e.textContent),
    guide: s.querySelectorAll('.guide-panel').length, steps: s.querySelectorAll('ol, .check').length,
    notes: [...s.querySelectorAll('figure.answer-example figcaption span')].map(x => x.textContent) }));
  assert.deepEqual(pr.order, ['p:실습', 'p:각각 새로운 입력창에 붙여 넣어 보세요.', 'copy:붙여넣기 1', 'copy:붙여넣기 2', 'h3:결과 확인하기', 'ex:붙여넣기 1 결과', 'ex:붙여넣기 2 결과'], '02 structure');
  assert.equal(pr.guide + pr.steps, 0, '02 has no guide panel or numbered steps');
  assert.deepEqual(await page.$$eval('figure.answer-example figcaption strong', l => l.filter(x => !x.closest('#prompts') && x.checkVisibility()).map(x => x.textContent)), ['예시 답', '예시 답'], "other blocks keep '예시 답'");
  assert.deepEqual(pr.notes, Array(2).fill('예시예요. 표현은 달라도 요지가 같으면 성공이에요.'));
  assert.ok((await page.$eval('#prompt-before-copy pre', p => p.textContent)).startsWith('아래 메모 요약해 줘.') && (await page.$eval('#prompt-copy pre', p => p.textContent)).startsWith('회의 전에 읽을 거야.'), '02 copy texts kept');
  // 03 ④ (lead 12/8): capture and submit are one step — text then the submit button; lead 12/9: the capture-shortcut fold is gone
  const sub = await page.$$eval('#submit-check > ol > li', l => l.map(li => ({ text: li.childNodes[0].textContent.trim(), fold: !!li.querySelector(':scope > details > summary'), link: li.querySelector(':scope > a.submit-link')?.getAttribute('href') || '' })));
  assert.equal(sub.length, 2, '④ has two steps');
  assert.deepEqual(sub[1], { text: '프롬프트 답변을 1장 캡처해 실습 결과로 제출해 주세요.', fold: false, link: '#assignment' });
  assert.ok(!/캡처 단축키|운영체제별 단축키|env-options|data-os/.test(html), 'capture-shortcut fold removed everywhere');
  assert.equal(await page.$$eval('#submit-check a.submit-link', l => l.length), 1);
  assert.ok(!html.includes('제출 안내를 열어요') && !html.includes('지침과 질문 1을 확인했으면 캡처해요'), 'old steps 2·3 gone');
  // 04 verification (lead 12/8): download step first, two relative files whose numbers equal the copy box
  const dl = await page.$$eval('#verification ol.practice-actions > li:first-child a.dl-btn', l => l.map(a => [a.getAttribute('href'), a.getAttribute('download')]));
  assert.deepEqual(dl, [['../practice/verify-source-table.csv', '가상 원본 표.csv'], ['../practice/verify-draft.txt', '가상 초안.txt']]);
  assert.match(await page.$eval('#verification ol.practice-actions > li:first-child', li => li.textContent), /^가상 자료 다운로드 받기/);
  // lead 12/9: steps 4 (paste) and 5 (send) removed, then 2 (new chat) and 3 (copy) merged — three steps remain
  assert.deepEqual(await page.$$eval('#verification ol.practice-actions > li', l => l.map(li => li.childNodes[0].textContent.trim())), ['가상 자료 다운로드 받기', '아래의 내용을 새로운 입력창에 붙여 넣어요.', '원본으로 다시 계산한 결과를 대조해요.']);
  assert.ok(await page.$eval('#verification ol.practice-actions > li:nth-child(2)', li => li.textContent.includes('받은 파일을 첨부해도 되고, 아래 요청문만 붙여 넣어도 돼요.') && !!li.querySelector('.copy')), '04 step 2 keeps the helper line and copy box');
  assert.equal(await page.$eval('#verification .copy', c => c.previousElementSibling.textContent), '받은 파일을 첨부해도 되고, 아래 요청문만 붙여 넣어도 돼요.');
  const vpre = await page.$eval('#verification .copy pre', p => p.textContent);
  const csvRes = await page.request.get(new URL(dl[0][0], page.url()).href), txtRes = await page.request.get(new URL(dl[1][0], page.url()).href);
  assert.equal(csvRes.status(), 200); assert.equal(txtRes.status(), 200);
  const csvBuf = await csvRes.body(), txt = await txtRes.text();
  assert.deepEqual([...csvBuf.subarray(0, 3)], [0xEF, 0xBB, 0xBF], 'CSV has UTF-8 BOM');
  const rows = csvBuf.subarray(3).toString('utf8').trim().split('\n').map(r => r.split(','));
  assert.deepEqual(rows, [['문의 유형', '지난달', '이번 달'], ['설치', '20', '18'], ['사용법', '10', '9']]);
  const tableRows = vpre.split('[가상 원본 표] 파일 내용\n')[1].trim().split('\n').map(r => r.split('|').map(c => c.trim()).filter(Boolean)).filter(r => r[0] !== '---');
  assert.deepEqual(rows, tableRows, 'CSV = table in the copy box');
  const draft = txt.trim().split('\n');
  assert.equal(draft[0], '[가상 초안 · 실제 회사 정보 없음]');
  assert.deepEqual(draft.slice(1), vpre.split('[가상 초안] 파일 내용\n')[1].split('[가상 원본 표] 파일 내용')[0].trim().split('\n'), 'draft file = draft in the copy box');
  for (const h of await page.$$eval('a[href^="#"]', l => l.map(a => a.getAttribute('href')).filter(h => h.length > 1))) assert.ok(await page.$(h), 'in-page link target exists: ' + h);
  // 4) example answers present in each practice block that asks for a comparison
  assert.deepEqual(await page.$$eval('figure.answer-example', l => l.filter(x => x.checkVisibility()).map(x => x.dataset.example)), ['meeting-before', 'meeting', 'q1', 'verification-demo'], 'example answers (Claude)');
  // 5) 「확인 필요」 markers kept
  assert.equal(await page.$$eval('.pending', l => l.length), pendingSrc - 3, 'the three submit-link pending badges are removed once the links are set');
  assert.equal(pendingSrc, 3, '「확인 필요」 3 in the source (QA 1-1: the Claude checklist placeholder became a real item)');
  // lead 12/9: 04 copy box names the downloaded files; checklist fold renamed and closed; 04 source fold removed
  assert.ok(vpre.includes('[가상 초안] 파일 내용\n') && vpre.includes('[가상 원본 표] 파일 내용\n'), '04 copy box labels');
  assert.ok(!html.includes('검증 체크리스트 복사하기') && !html.includes('All Code Is Slop') && !html.includes('출처 확인하기'), '04 old fold title and source fold gone');
  // 6) copy = screen (Claude)
  const nClaude = await copyAll('Claude');
  // 7) switch to ChatGPT with the top 「바꾸기」
  await page.click('.env-btn'); await page.selectOption('#tool', 'ChatGPT'); await page.click('#environment button[value="apply"]'); await page.waitForFunction(t => document.querySelector('.env-btn').textContent.startsWith(t), await page.inputValue('#tool').catch(() => ''));
  assert.match(await page.textContent('.env-btn'), /^ChatGPT 안내를 보고 있어요/);
  assert.equal(await vis('[data-branch="Claude"]'), 0, 'Claude steps hidden after switch');
  assert.ok(await vis('[data-branch="ChatGPT"]') >= 3);
  // lead 12/9: the old 03 guide (with its ChatGPT 'Rules.md v1.0 전체 보기' fold) was replaced; ChatGPT still gets Rules.md from the practice copy box
  assert.equal(await page.$$eval('#rules details > summary', l => l.filter(s => s.textContent === 'Rules.md v1.0 전체 보기').length), 0, 'old Rules.md full view gone');
  assert.ok(await vis('#rules .practice-panel [data-branch="ChatGPT"] .copy[data-paste="instructions"]') >= 1, 'ChatGPT Rules.md copy box shown');
  const nGPT = await copyAll('ChatGPT');
  assert.deepEqual(await page.$$eval('figure.answer-example', l => l.filter(x => x.checkVisibility()).map(x => x.dataset.example)), ['meeting-before', 'meeting', 'q1', 'q2', 'q3', 'verification-demo'], 'example answers (ChatGPT)');
  // back to Claude
  await page.click('.env-btn'); await page.selectOption('#tool', 'Claude'); await page.click('#environment button[value="apply"]'); await page.waitForFunction(t => document.querySelector('.env-btn').textContent.startsWith(t), await page.inputValue('#tool').catch(() => ''));
  assert.equal(await vis('[data-branch="ChatGPT"]'), 0);

  // 9) contents chips (lead 12/8): each of the 7 chips brings its section title near the top, also on a second click
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await fresh();
    const chips = await page.$$eval('.chips a', l => l.map(a => a.getAttribute('href')));
    assert.equal(chips.length, 7);
    for (const [i, href] of chips.entries()) for (const round of [1, 2]) {
      if (round === 1) await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      else { await page.mouse.move(w / 2, h / 2); await page.mouse.wheel(0, 600); await page.waitForTimeout(400); }
      if (round === 1) await page.click(`.chips a:nth-child(${i + 1})`);
      else await page.evaluate(href => document.querySelector(`.chips a[href="${href}"]`).click(), href);
      // smooth scroll: wait until the title settles inside the top third of the screen (or give up after 4 s and report where it is)
      await page.waitForFunction(href => { const b = document.querySelector(href + ' h2').getBoundingClientRect(); const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2; return b.top >= 0 && b.bottom <= innerHeight && (b.top < innerHeight / 3 || end); }, href, { timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(150);
      const pos = await page.$eval(href + ' h2', e => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: innerHeight, end: scrollY + innerHeight >= document.documentElement.scrollHeight - 2 }; });
      // the last section can sit lower when the page simply ends (guides closed, 12/9): then it must be scrolled to the very bottom
      assert.ok(pos.top >= 0 && pos.bottom <= pos.h && (pos.top < pos.h / 3 || (i === chips.length - 1 && pos.end)), `${w} chip ${href} round ${round}: title at ${Math.round(pos.top)}px`);
      assert.equal(new URL(page.url()).hash, href);
      assert.equal(await page.$eval(`.chips a[href="${href}"]`, a => a.getAttribute('aria-current')), 'location');
    }
    assert.equal(await page.$eval('.chips a', a => getComputedStyle(a).cursor), 'pointer');
  }
  // lead 12/8: the 7 chips sit on one row at 1280 and 1600 (labels OX퀴즈 · AI 활용 현황 및 교육 니즈 설문 — '하기' dropped so the row still fits, lead 12/9)
  for (const w of [1280, 1600]) {
    await page.setViewportSize({ width: w, height: 800 }); await fresh();
    const tops = await page.$$eval('.chips a', l => [...new Set(l.map(a => Math.round(a.getBoundingClientRect().top)))]);
    assert.equal(tops.length, 1, `chips on one row at ${w}`);
  }
  // Lead 12/9: the '과제 제출로 →' button in 03 ④ keeps a gap from the sentence (same line on desktop, own line on mobile)
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 800 }); await fresh();
    const g = await page.$eval('#submit-check > ol > li > a.submit-link', a => { const li = a.parentElement, r = document.createRange(); r.selectNodeContents(li.firstChild); const t = [...r.getClientRects()].pop(), b = a.getBoundingClientRect(), first = r.getClientRects()[0]; return { gap: b.left - t.right, below: b.top - t.bottom, sameLine: Math.abs(b.top - t.top) < 20, leftAligned: Math.abs(b.left - first.left) < 2 }; });
    if (w === 1280) assert.ok(g.sameLine && g.gap >= 10, `03 ④ submit button gap on desktop: ${Math.round(g.gap)}px`);
    else assert.ok(!g.sameLine && g.below >= 6 && g.leftAligned, `03 ④ submit button on its own line on mobile: ${JSON.stringify(g)}`);
  }
  assert.deepEqual(await page.$$eval('.chips a', l => [l[0].textContent, l[5].textContent]), ['1OX퀴즈', '6AI 활용 현황 및 교육 니즈 설문']);
  assert.deepEqual(await page.$$eval('#quiz h2, #survey h2', l => l.map(h => h.textContent)), ['OX 퀴즈 풀기', 'AI 활용 현황 및 교육 니즈 설문하기']);

  // 8) no horizontal overflow
  const layouts = [];
  for (const w of [1280, 390, 320]) for (const tool of ['Claude', 'ChatGPT']) {
    await page.setViewportSize({ width: w, height: 900 }); await fresh();
    if (tool === 'ChatGPT') { await page.click('.env-btn'); await page.selectOption('#tool', 'ChatGPT'); await page.click('#environment button[value="apply"]'); await page.waitForFunction(t => document.querySelector('.env-btn').textContent.startsWith(t), await page.inputValue('#tool').catch(() => '')); }
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.equal(await page.$$eval('#quiz-answer pre', l => l.filter(p => p.scrollWidth > p.clientWidth + 1).length), 0, `quiz pre overflow at ${w}`);
    assert.ok(over <= 0, `overflow ${over}px at ${w} ${tool}`);
    layouts.push(w + tool);
    if (process.env.SHOT_DIR && w !== 320) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: path.join(process.env.SHOT_DIR, `onepage-${tool.toLowerCase()}-${w === 1280 ? 'pc1280' : 'm390'}.png`), fullPage: true });
    }
  }
  // ---- integrated QA bundle A (PM 12/9) ----
  await page.setViewportSize({ width: 1440, height: 900 }); await fresh();
  const pickTool = async (tool, os) => { await page.click('.env-btn'); if (os) await page.selectOption('#os', os); await page.selectOption('#tool', tool); const os2 = os || await page.inputValue('#os'); await page.click('#environment button[value="apply"]'); await page.waitForFunction(l => document.querySelector('#capture-env').textContent === l && !document.querySelector('#environment').open, os2 + ' · ' + tool); };
  const visibleItems = () => page.$$eval('#submit-check .cl > li', l => l.filter(li => li.checkVisibility()).map(li => [li.textContent.trim().slice(0, 14), li.querySelector('input')?.checked ?? null]));
  const tick = text => page.click(`#submit-check .cl > li:has-text("${text}") label`);
  // 1-1 / 1-2: Claude list = skill + question 1 only; ChatGPT = rules + question 1 + optional 2·3 + principle
  assert.equal(await page.$$eval('#submit-check .pending', l => l.length), 0, '1-1: no placeholder left in the checklist');
  assert.deepEqual((await visibleItems()).map(x => x[0]), ['스킬: 입력창에 /를 입력', '질문 1: 회사 계정을 쓰'], '1-2: Claude checklist has no question 2·3 items');
  await pickTool('ChatGPT');
  assert.deepEqual((await visibleItems()).map(x => x[0]), ['지침: 공통과정 지침을 다', '질문 1: 회사 계정을 쓰', '질문 2·3은 선택이에요.', '(선택) 질문 2: 이름과', '(선택) 질문 3: 30%', '질문 1~3의 답변 중 하'], '1-2: ChatGPT checklist marks 2·3 optional');
  await pickTool('Claude');
  // 1-4: per-tool state — A checked → B first visit empty → B changed → back to A keeps A; and the reverse
  await tick('질문 1: 회사 계정'); await tick('스킬: 입력창에');
  const scenario = [];
  scenario.push(['Claude: 스킬·질문 1 체크', await visibleItems()]);
  await pickTool('ChatGPT'); const gFirst = await visibleItems(); scenario.push(['ChatGPT 첫 진입', gFirst]);
  assert.ok(gFirst.every(x => x[1] !== true), '1-4: first visit to ChatGPT starts unchecked');
  await tick('지침: 공통과정'); await tick('(선택) 질문 3');
  scenario.push(['ChatGPT: 지침·질문 3 체크', await visibleItems()]);
  await pickTool('Claude'); const cBack = await visibleItems(); scenario.push(['Claude로 복귀', cBack]);
  assert.deepEqual(cBack.map(x => x[1]), [true, true], '1-4: Claude state restored');
  await tick('질문 1: 회사 계정');
  await pickTool('ChatGPT'); const gBack = await visibleItems(); scenario.push(['Claude 질문 1 해제 후 ChatGPT 복귀', gBack]);
  assert.deepEqual(gBack.map(x => x[1]), [true, false, null, false, true, false], '1-4: ChatGPT state restored and untouched by Claude');
  assert.equal(await page.$eval('#capture-env', x => x.textContent), 'Mac · ChatGPT', 'capture label follows OS and tool');
  // 2-4: reload keeps OS, tool and both tools' checks
  await pickTool('ChatGPT', 'Windows');
  await page.reload();
  const afterReload = { label: await page.$eval('#capture-env', x => x.textContent), btn: await page.$eval('.env-btn', x => x.textContent), items: await visibleItems() };
  scenario.push(['새로고침(ChatGPT·Windows)', afterReload.items]);
  assert.deepEqual([afterReload.label, afterReload.btn], ['Windows · ChatGPT', 'ChatGPT 안내를 보고 있어요 · 바꾸기'], '2-4: OS and tool restored');
  assert.deepEqual(afterReload.items.map(x => x[1]), [true, false, null, false, true, false], '2-4: ChatGPT checks restored');
  assert.ok(await page.$eval('#rules [data-branch="ChatGPT"]', x => !x.hidden), '2-4: ChatGPT body shown after reload');
  await pickTool('Claude'); const cReload = await visibleItems(); scenario.push(['새로고침 뒤 Claude', cReload]);
  assert.deepEqual(cReload.map(x => x[1]), [true, false], '2-4: Claude checks restored too');
  // one reset button clears everything
  assert.equal(await page.$$eval('button', l => l.filter(b => /처음부터 다시/.test(b.textContent)).length), 1, 'exactly one reset button');
  await page.click('.env-btn'); await page.click('#environment button[value="reset"]');
  await page.waitForFunction(() => /처음 상태로/.test(document.querySelector('#status').textContent));
  const afterReset = await visibleItems(); scenario.push(['처음부터 다시', afterReset]);
  assert.deepEqual([await page.$eval('#capture-env', x => x.textContent), afterReset.map(x => x[1])], ['Claude', [false, false]], 'reset: Claude, nothing checked');
  assert.equal(await page.evaluate(() => localStorage.getItem('kep-onepage-progress-v1')), null, 'reset clears the store');
  await page.reload(); assert.deepEqual((await visibleItems()).map(x => x[1]), [false, false], 'reset survives reload');
  if (process.env.SCENARIO_OUT) fs.writeFileSync(process.env.SCENARIO_OUT, JSON.stringify(scenario, null, 1));
  // 2-1: checklist title and jump text; the jump still lands on the heading
  assert.equal(await page.$eval('#submit-check-title', h => h.textContent), '실습 결과 확인하고 답변 1장 캡처해 제출하기', '2-3: checklist is self-check, submission is one answer capture');
  assert.equal(await page.$eval('#submit-check figcaption b', b => b.textContent), '실습 결과 체크리스트', '2-1: checklist title');
  // 1-3: the old skill-practice checklist (meeting-notes · 간식 기한 · 사진 촬영) is gone
  assert.ok(!/스킬도 만들었다면|스킬 저장: |스킬 확인: |표 내용: 안건/.test(html), '1-3: old skill checklist removed');
  // 2-2: Claude question-1 box only gains the paste-location line
  assert.equal(await page.$eval('[data-paste="claude-skill"] .copy-destination', x => x.textContent), '붙여 넣을 곳 · Claude 새 대화 입력창');
  // 3-용어·3-번호: one short note under each Rules.md box (one per tool); rules text untouched
  assert.equal((html.match(/class="sub-note rules-note"/g) || []).length, 2);
  assert.equal(await page.$$eval('.rules-note', l => l.filter(x => !x.closest('[data-branch]').hidden).length), 1, 'one note in the chosen tool branch');
  await pickTool('ChatGPT');
  await page.click('a[href="#submit-check"]');
  await page.waitForFunction(() => document.activeElement?.id === 'submit-check-title');
  assert.equal(await page.$eval('a[href="#submit-check"]', a => a.textContent), '실습 결과 체크리스트로 이동');
  assert.ok(!html.includes('④'), '2-1: no ④ left');
  // 3-조사 / 3-표현 / 3-가이드 / 3-검증
  assert.ok(!html.includes('「질문 3」를'), '3-조사');
  assert.ok(!/붙여넣(?!기)/.test(html + js) && !/붙여넣기 하|붙여넣기를 해/.test(html), '3-표현: verbs are 붙여 넣-, 붙여넣기 only as a noun');
  assert.ok(!html.includes('이 적용(12월 9일 기준)'), '3-가이드');
  assert.ok(html.includes('결과는 「초안 문장 | 초안 숫자 | 원본으로 계산 | 판정(✅/❌)」 네 열의 표 하나로 보여 주세요.'), '3-검증: table instruction is a sentence');
  // 3-접근성: heading levels go h2 → h3 (tool) → h4 (ChatGPT steps), no skipped level; the 07 link returns focus to the table of contents
  const levels = await page.$$eval('main h1, main h2, main h3, main h4', l => l.map(h => +h.tagName[1]));
  levels.forEach((lv, i) => { if (i) assert.ok(lv <= levels[i - 1] + 1, 'heading level skip at ' + i); });
  assert.deepEqual(await page.$$eval('#rules-project-title, #rules-instructions-title, #rules-verify-title', l => l.map(h => h.tagName)), ['H4', 'H4', 'H4']);
  await page.focus('#takeout nav.action-next a'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.id === 'toc');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.closest('nav')?.id), 'toc', 'Tab from the table of contents lands on its first chip');
  // 3-모바일: small text links get a 44px touch area at 390 without moving the text
  await page.setViewportSize({ width: 390, height: 844 }); await fresh();
  await page.click('#rules .guide-panel > summary');
  const hits = await page.$$eval('.guide-body a, #takeout .sub-note a, .practice-jump a', l => l.filter(a => a.checkVisibility()).map(a => [a.textContent, Math.round(a.getBoundingClientRect().height)]));
  assert.ok(hits.length >= 2 && hits.every(h => h[1] >= 44), '3-모바일 link touch area: ' + JSON.stringify(hits));
  // 12/10 (lead): '더 공부해 보기!' at the very bottom, after section 7, opens the follow-up page; the 7 chips stay
  const more = await page.$eval('#more', el => ({ prev: el.previousElementSibling.id, last: !el.nextElementSibling, h: el.querySelector('h2').textContent, a: el.querySelector('a').textContent, href: el.querySelector('a').getAttribute('href'), tap: Math.round(el.querySelector('a').getBoundingClientRect().height) }));
  assert.deepEqual([more.prev, more.last, more.h, more.a, more.href], ['takeout', true, '더 공부해 보기!', 'AI 에이전트 다음 단계 실습해 보기 →', '../next-step/']);
  assert.ok(more.tap >= 44, 'more link tap height ' + more.tap);
  await page.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.click('#more a'); await page.waitForURL(/\/participant\/next-step\/$/);
  assert.equal(await page.title(), 'AI 에이전트 다음 단계 실습');
  assert.equal(await page.$eval('.hero .back a', a => a.getAttribute('href')), '../onepage/', 'back link is relative');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'next-step page: no sideways scroll at 390');
  await page.click('#sim-next'); assert.equal(await page.textContent('#sim-count'), '2 / 8');
  await page.click('.hero .back a'); await page.waitForURL(/\/participant\/onepage\/$/);
  assert.deepEqual(consoleErrors, [], 'no console errors');
  assert.deepEqual(errors, [], 'page errors / failed requests');
  await browser.close(); server.close();
  console.log(JSON.stringify({ copiesClaude: nClaude, copiesChatGPT: nGPT, pending: pendingSrc, layouts: layouts.length, safety: 'ok' }));
})().catch(e => { console.error(e); process.exit(1); });
