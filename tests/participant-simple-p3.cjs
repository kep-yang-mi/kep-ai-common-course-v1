// 심플 버전 페이지 3(원스톱, docs/participant/simple/) 시험. PRD v1.5.1 §4-6·§7 완료 기준 중 이 페이지 몫.
// - 복사 결과 = 자세한 버전 copy.text 글자 단위(네 환경, 상자 전부, 실제 클립보드)
// - 체크리스트 문장 = 자세한 버전 #step2/verify/5 글자 단위·같은 순서
// - 환경 갈래: 고른 환경 문장만, 다른 갈래 0건. 처음 열면 Mac · Claude(주소에 환경 없음), 본문 4환경 캐러셀로 한 번에 한 환경
// - 안내문 형식: ✔ 사전 준비·무엇을 하게 되나·사용 방법 제목, ③~⑥ 번호 목록, ⚠️ 알아 두세요, 👉 막히면(증상 → 할 일)
// - 다운로드 링크는 공식 두 곳만, 자세한 버전 링크에 같은 환경
// - 5 환경 상태 × 5 화면 크기 가로 넘침 0, 체크리스트 상자가 390×844·1280×720 한 화면에 들어옴
// - 대화상자 닫으면 연 버튼으로 초점, 환경 바꿔도 체크 유지(메모리)
// 실행: PLAYWRIGHT_MODULE=<…/node_modules/playwright> node tests/participant-simple-p3.cjs
'use strict';
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../docs/participant');
const detail = JSON.parse(fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</'));
const st2 = detail.steps.find(s => s.id === 'step2');
const V = st2.sections.verify, B = st2.sections.build;
const want = {
  'Rules.md': B[2].copy.text, '질문 1': V[0].copy.text, '질문 2': V[1].copy.text,
  '질문 2가 다를 때 지침 끝에 더할 한 줄': '민감정보(고객 이름·연락처·키)가 보이면 처리하기 전에 먼저 알려 줘.'
};
assert.ok(V[5].diagnoses.find(d => /^질문 2/.test(d.symptom)).fix.includes('`' + want['질문 2가 다를 때 지침 끝에 더할 한 줄'] + '`'), '질문 2 한 줄이 자세한 버전 진단에 있음');
const items = V[5].checklist.filter(x => typeof x === 'string');
// 팀장 12/8: 심플 페이지만 지침 줄 교체·질문 3 줄 삭제·'질문 1~3의' → '질문 1·2의'. 나머지는 자세한 버전 문장 그대로.
const LEAD_RULE = "지침: 공통과정 프로젝트에서 '지침'을 다시 열고 끝 문장을 확인해주세요. 끝 문장에는 '멈추고 사람에게 묻습니다'가 있어요.";
const wantMain = items.filter(x => /^(지침:|질문 1:|질문 2:|질문 1~3의 )/.test(x)).map(x => x.replace(/`/g, ''))
  .map(x => x.startsWith('지침:') ? LEAD_RULE : x.replace('질문 1~3의 답변 중', '질문 1·2의 답변 중'));
assert.equal(wantMain.length, 4, '기본 4줄');
const wantSkill = items.filter(x => /^(스킬 저장:|스킬 확인:|표 내용:)/.test(x)).map(x => x.replace(/`/g, ''));
const URL0 = 'file://' + path.join(root, 'simple/index.html');
const ENVS = [null, ['Mac', 'Claude'], ['Windows', 'Claude'], ['Mac', 'ChatGPT'], ['Windows', 'ChatGPT']];
const SIZES = [[1280, 900], [1280, 720], [768, 900], [390, 844], [320, 700]];
const url = e => URL0 + (e ? `?os=${e[0]}&tool=${e[1]}` : '');
const openAll = p => p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); document.querySelectorAll('.copy-toggle[aria-expanded=false]').forEach(b => b.click()); });

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const out = { overflow: 0, copies: 0, layouts: 0 };
  // 1) 복사: 실제 클립보드. file:// 는 보안 컨텍스트가 아니라 execCommand 경로를 탄다 → http 로 같은 파일을 연다.
  const http = require('http');
  const srv = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type }); fs.createReadStream(f).pipe(res);
  }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}/simple/index.html`;
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.replace(/\/simple.*/, '') });
  for (const e of ENVS.slice(1)) {
    const p = await ctx.newPage();
    await p.goto(base + `?os=${e[0]}&tool=${e[1]}`);
    await openAll(p);
    const boxes = await p.$$('[data-copy]');
    assert.equal(boxes.length, 4, e.join('·') + ' 복사 상자 4개(질문 3 없음)');
    for (const box of boxes) {
      const label = await box.$eval('.copy-title', x => x.textContent);
      await p.evaluate(() => navigator.clipboard.writeText('-'));
      await (await box.$('[data-copy-btn]')).click();
      await p.waitForFunction(() => document.getElementById('status').textContent.length > 0);
      const got = await p.evaluate(() => navigator.clipboard.readText());
      assert.equal(got, want[label], e.join('·') + ' ' + label + ' 복사 글자 단위');
      out.copies++;
    }
    await p.close();
  }
  // 1-1) 접힌 상태에서도 "전체 복사"가 보이고, 펼치기와 복사는 다른 버튼
  {
    const p = await ctx.newPage(); await p.goto(base + '?os=Mac&tool=Claude');
    const vis = await p.$eval('[data-copy="rules"] [data-copy-btn]', x => !!x.offsetParent);
    assert.ok(vis, 'Rules.md 접힌 상태에서 전체 복사 보임');
    assert.equal(await p.$eval('[data-copy="rules"] .copy-body', x => getComputedStyle(x).display), 'none', '접으면 본문 미리보기 없음(제목·펼치기·전체 복사만)');
    await p.close();
  }
  srv.close();

  // 2) 레이아웃·환경 갈래 (file://)
  const page = await b.newPage();
  for (const e of ENVS) for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(url(e)); await page.waitForSelector('h1');
    for (const open of [false, true]) {
      if (open) await openAll(page);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(ov <= 0, `${e ? e.join('·') : '선택 전'} ${w}×${h} ${open ? '전부 펼침' : '기본'} 가로 넘침 ${ov}px`);
      out.layouts++;
    }
  }
  // 3) 체크리스트 문장·순서
  await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(url(['Mac', 'Claude']));
  const main = await page.$$eval('#checklist-box > .cl > li', l => l.map(x => x.textContent));
  const skill = await page.$$eval('#checklist-box .cl-skill li', l => l.map(x => x.textContent));
  assert.deepEqual(main, wantMain, '체크리스트 기본 4줄 = 팀장 문장 + 자세한 버전 문장·순서');
  assert.deepEqual(skill, wantSkill, '스킬 3줄 = 자세한 버전 문장·순서');
  assert.equal(await page.$eval('.cl-skill', x => x.open), false, '스킬 줄은 접힘');
  assert.match(await page.$eval('#checklist-box figcaption', x => x.textContent), /실습 결과 체크리스트.*내 환경: Mac · Claude/);
  assert.ok(!(await page.$eval('#main', x => x.textContent)).includes('질문 4'), '질문 4 없음');

  // 4) 환경 갈래: 다른 환경 문장 0건
  const only = {
    Claude: ['Claude 데스크톱 앱을 설치', '[지침 저장]', '[프로젝트] › [+]'],
    ChatGPT: ['ChatGPT 데스크톱 앱이 필요', '「지침」 칸에 아래', '[⋯] › [프로젝트] › [＋ 만들기]'],
    Mac: ['⌘ Command + Shift + 4'], Windows: ['Windows 키 + Shift + S'], WC: ['사이드바 열기 아이콘']
  };
  for (const e of ENVS.slice(1)) {
    await page.goto(url(e)); await openAll(page);
    const txt = await page.$eval('#main', x => x.textContent);
    const code = { 'Mac|Claude': 'MC', 'Windows|Claude': 'WC', 'Mac|ChatGPT': 'MG', 'Windows|ChatGPT': 'WG' }[e.join('|')];
    for (const [k, list] of Object.entries(only)) {
      const mine = k === e[0] || k === e[1] || k === code;
      for (const s of list) assert.equal(txt.includes(s), mine, `${e.join('·')}: "${s}" ${mine ? '보여야' : '안 보여야'} 함`);
    }
    assert.equal(await page.$$eval('.envs', l => l.length), 0, e.join('·') + ' 환경별 안내 보기 없음');
    const dls = await page.$$eval('a[href^="https://"]', l => l.map(a => a.href));
    assert.deepEqual(dls, [e[1] === 'Claude' ? 'https://claude.ai/download' : 'https://chatgpt.com/download/'], '공식 다운로드 링크 하나');
    const det = await page.$$eval('a[data-detail]', l => l.map(a => a.getAttribute('href')));
    assert.ok(det.length >= 6 && det.every(h => h.startsWith(`../?os=${e[0]}&tool=${e[1]}#`)), '자세한 버전 링크에 같은 환경: ' + det.join(' '));
  }
  // 처음 열 때(주소에 환경 없음): 기본 Mac · Claude 한 갈래만, 접힌 "환경별 안내 보기" 없음, 다운로드는 Claude 공식 한 곳
  await page.goto(url(null)); await openAll(page);
  const txt0 = await page.$eval('#main', x => x.textContent);
  for (const s of [...only.Claude, ...only.Mac]) assert.ok(txt0.includes(s), '기본 Mac·Claude 보임: ' + s);
  for (const s of [...only.ChatGPT, ...only.Windows, ...only.WC]) assert.ok(!txt0.includes(s), '기본에서 안 보임: ' + s);
  assert.equal(await page.$$eval('.envs', l => l.length), 0, '기본 상태에 환경별 안내 보기 없음');
  assert.equal(await page.$eval('header .env-btn', x => x.textContent), '환경 바꾸기', '헤더는 환경 이름을 반복하지 않음');
  assert.equal(await page.$eval('.env-now', x => x.textContent), 'Mac · Claude');
  assert.equal(await page.$$eval('.env-car .dot, .env-dots', l => l.length), 0, '환경 캐러셀 점 없음');
  const allHttp = await page.$$eval('a[href]', l => l.map(a => a.getAttribute('href')).filter(h => /^https?:/.test(h)));
  assert.deepEqual(allHttp, ['https://claude.ai/download'], '외부 링크는 공식 한 곳');

  // 4-1) 4환경 캐러셀: ›·점·← 키, 한 번에 한 환경, 주소·초점 유지
  await page.goto(url(null));
  await page.check('#checklist-box input[data-check="m1"]');
  const seq = [];
  for (let i = 0; i < 4; i++) { await page.click('.env-car [data-env-move="1"]'); seq.push(await page.$eval('.env-now', x => x.textContent)); }
  assert.deepEqual(seq, ['Mac · ChatGPT', 'Windows · Claude', 'Windows · ChatGPT', 'Mac · Claude'], '› 로 4환경 순환');
  assert.equal(await page.evaluate(() => document.activeElement.matches('.env-car [data-env-move="1"]')), true, '› 누른 뒤 초점 유지');
  for (let i = 0; i < 3; i++) await page.click('.env-car [data-env-move="1"]');
  assert.match(page.url(), /\?os=Windows&tool=ChatGPT$/);
  assert.equal(await page.$eval('.sec-env', x => x.textContent), '(Windows · ChatGPT)');
  await openAll(page);
  const txtWG = await page.$eval('#main', x => x.textContent);
  assert.ok(txtWG.includes(only.ChatGPT[2]) && !txtWG.includes(only.Claude[2]) && !txtWG.includes(only.Mac[0]), '캐러셀로 고른 한 환경만');
  await page.focus('.env-car [data-env-move="1"]'); await page.keyboard.press('ArrowLeft');
  assert.equal(await page.$eval('.env-now', x => x.textContent), 'Windows · Claude', '← 키로 앞 환경');
  assert.equal(await page.$eval('#checklist-box input[data-check="m1"]', x => x.checked), true, '환경 바꿔도 체크 유지');

  // 4-2) 안내문 형식
  for (const e of ENVS.slice(1)) {
    await page.goto(url(e));
    assert.deepEqual(await page.$$eval('.sec-title', l => l.map(x => x.textContent.replace(/\s*\(.*\)$/, ''))), ['✔ 사전 준비', '✔ 무엇을 하게 되나', '✔ 사용 방법'], '세 제목');
    for (const id of ['project', 'rules', 'verify', 'checklist']) assert.ok(await page.$$eval(`#${id} .do ol.actions > li`, l => l.length) >= 2, e.join('·') + ' ' + id + ' 번호 목록');
    for (const id of ['s1', 's2']) assert.ok(await page.$$eval(`#${id} ol.actions > li`, l => l.length) >= 2, e.join('·') + ' ' + id + ' 번호 목록');
    assert.match(await page.$eval('#verify .more > summary', x => x.textContent), /더 확인해 보기\(선택\)질문 2는 시간이 남으면 해요\./, '선택 안내는 더 확인해 보기 제목 아래');
    assert.equal(await page.$eval('#checklist', s => s.textContent.includes('사내 주소') || !!s.querySelector('.warn-line')), false, '⑥ 민감정보 가림 줄 없음');
    await openAll(page);
    const all = await page.$eval('#main', x => x.textContent);
    assert.ok(!all.includes('질문 3') && !all.includes('질문 2·3') && !all.includes('질문 1~3'), e.join('·') + ' 질문 3 흔적 없음');
    const off = await page.$$eval('#checklist-box > .cl label', l => l.map(lb => { const i = lb.querySelector('input').getBoundingClientRect(), t = lb.querySelector('span').getBoundingClientRect(); return Math.abs((i.top + i.bottom) / 2 - (t.top + t.bottom) / 2); }));
    assert.ok(off.every(d => d <= 1), '체크박스와 글자 세로 가운데: ' + off.map(d => d.toFixed(1)).join(','));
    await page.goto(url(e));
    assert.equal(await page.$$eval('.step .warn', l => l.length), 0, '단계 안 ⚠️ 상자 없음');
    assert.deepEqual(await page.$eval('#checklist .after', a => [a.querySelector('ol.actions').textContent, a.querySelector('ol.actions + .sub-note').textContent]), ['[과제 제출]에서 [① 실습 직후]를 눌러 캡처 1장을 올려요.', '질문 2는 선택이에요.'], '⑥ 3번과 선택 안내 두 줄');
    assert.ok(!(await page.$eval('#main', x => x.textContent)).includes('확인 문항'), '확인 문항 문장 없음');
    for (const [w] of [[1280], [390]]) {
      await page.setViewportSize({ width: w, height: 900 });
      const small = await page.$$eval('.paging .dot', l => l.map(b => b.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44).length);
      assert.equal(small, 0, w + ' 점 버튼 누르는 영역 44px 이상');
    }
    for (const w of [1280, 390, 320]) {
      await page.setViewportSize({ width: w, height: 900 });
      const hits = await page.$$eval('.env-car, .carousel', cs => cs.map(c => {
        const R = s => [...c.querySelectorAll(s)].map(b => b.getBoundingClientRect());
        const arrows = R('.env-move, .paging [data-move]'), dots = R('.dot');
        return arrows.reduce((n, a) => n + dots.filter(d => Math.min(a.right, d.right) - Math.max(a.left, d.left) > 0.5 && Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top) > 0.5).length, 0);
      }).reduce((x, y) => x + y, 0));
      assert.equal(hits, 0, w + ' ‹ › 버튼과 점 누름 영역 겹침 0');
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    assert.ok(await page.$$eval('.help > summary', l => l.filter(x => !x.closest('.more')).every(x => x.firstElementChild && x.firstElementChild.matches('svg.ic'))), '막히면 단색 아이콘');
    assert.ok(!(await page.$eval('#main', x => x.textContent)).includes('👉'), '노란 손 없음');
    assert.ok(await page.$eval('.sec-title', h => parseFloat(getComputedStyle(h.querySelector('.tick')).fontSize) < parseFloat(getComputedStyle(h).fontSize)), '✔ 작게');
    assert.ok(!(await page.$eval('#main', x => x.innerText)).includes('`'), '백틱 글자 노출 없음');
  }

  // 5) 헤더 '환경 바꾸기': 본문 캐러셀로 이동·초점, 대화상자 없음
  await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(url(null));
  assert.equal(await page.$$('dialog').then(l => l.length), 0, '환경 대화상자 없음');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.click('header .env-btn'); await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => document.activeElement.matches('.env-car [data-env-move="1"]')), true, '캐러셀 › 버튼으로 초점');
  assert.ok(await page.$eval('#env-car', c => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), '캐러셀이 화면 안');
  assert.equal(await page.$$eval('.env-bar', l => l.length), 0);
  for (const w of [1280, 390, 320]) {
    await page.setViewportSize({ width: w, height: 844 }); await page.goto(url(['Windows', 'ChatGPT']));
    const d = await page.$eval('#env-car', c => { const a = c.getBoundingClientRect(), r = c.querySelector('.env-car-row').getBoundingClientRect(); return Math.abs((a.left + a.right) / 2 - (r.left + r.right) / 2); });
    assert.ok(d <= 2, w + ' ‹ 환경 › 줄 가운데 정렬 ' + d.toFixed(1));
  }

  // 6) 체크리스트 상자가 한 화면(캡처 한 장)에 들어오는지
  for (const [w, h] of [[390, 844], [1280, 720]]) for (const e of ENVS.slice(1)) {
    await page.setViewportSize({ width: w, height: h }); await page.goto(url(e));
    // 위에 붙는 헤더 아래 남는 높이 안에 상자 전체(제목·환경·5줄·접힌 스킬 줄)가 들어와야 캡처 한 장에 찍힌다.
    const r = await page.$eval('#checklist-box', x => { const b = x.getBoundingClientRect(); return { h: b.height, w: b.width, top: document.querySelector('header.top').getBoundingClientRect().height }; });
    assert.ok(r.h <= h - r.top && r.w <= w, `${w}×${h} ${e.join('·')} 체크리스트 상자 ${Math.round(r.w)}×${Math.round(r.h)} 한 화면`);
  }

  // 7) ③④ 사진 캐러셀: Mac 두 환경에만, 사진에 맞춰 본문 단어 한 곳 강조, 이전·다음·점·키보드
  const CAPS = { 'Mac|Claude': [['c-create'], ['c-instruction', 'c-save']], 'Mac|ChatGPT': [['g-add', 'g-create'], ['g-menu', 'g-instruction']] };
  for (const e of ENVS.slice(1)) {
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(url(e));
    const frames = await page.$$eval('.carousel', l => l.map(f => ({ keys: f.dataset.keys, sec: f.closest('.step').id })));
    const want = CAPS[e.join('|')];
    if (!want) { assert.deepEqual(frames, [], e.join('·') + ' 캡처 없음 → 캐러셀 숨김'); continue; }
    assert.deepEqual(frames, [{ keys: want[0].join(','), sec: 'project' }, { keys: want[1].join(','), sec: 'rules' }], e.join('·') + ' ③④ 캐러셀');
    for (const sec of ['project', 'rules']) {
      const f = `#${sec} .carousel`;
      const ok = await page.$eval(f + ' img', i => i.complete && i.naturalWidth > 0);
      assert.ok(ok, e.join('·') + ' ' + sec + ' 이미지 로드');
      assert.equal(await page.$$eval(`#${sec} [data-hl] mark`, l => l.length), 1, sec + ' 강조 한 곳');
      if (await page.$(f + ' [data-move="1"]')) {
        const m0 = await page.$eval(`#${sec} [data-hl] mark`, m => m.textContent);
        await page.click(f + ' [data-move="1"]');
        assert.match(await page.$eval(f + ' img', i => i.getAttribute('src')), /captures\/.+\.png$/);
        assert.equal(await page.$eval(f, x => x.dataset.index), '1');
        const m1 = await page.$eval(`#${sec} [data-hl] mark`, m => m.textContent);
        assert.notEqual(m0, m1, sec + ' 사진이 바뀌면 강조 단어도 바뀜');
        assert.equal(await page.$eval(f + ' [data-move="1"]', b => b.disabled), true, '마지막 장에서 다음 비활성');
        await page.focus(f + ' .photo'); await page.keyboard.press('ArrowLeft');
        assert.equal(await page.$eval(f, x => x.dataset.index), '0', '← 키로 앞 장');
      }
    }
    // 캐러셀이 있어도 체크리스트 복사 문장 영향 없음은 1)·3)에서 확인
  }

  // 8) ①~⑥ 바로가기·현재 단계(노랑): 처음 ③, 바로가기·스크롤과 함께 이동
  await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(url(['Mac', 'ChatGPT']));
  assert.equal(await page.$$eval('.progress a', l => l.length), 6, '오른쪽 단계 열 6칸');
  assert.equal(await page.$eval('.progress a[aria-current="step"]', a => a.dataset.go), 'project', '처음 현재 단계 ③');
  assert.equal(await page.$eval('#project .num', n => getComputedStyle(n).backgroundColor), 'rgb(255, 217, 79)', '③ 번호 노랑');
  assert.equal(await page.$eval('#rules .num', n => getComputedStyle(n).backgroundColor), 'rgb(231, 237, 223)', '④ 번호 세이지');
  await page.click('.progress a[data-go="s1"]');
  assert.equal(await page.$eval('.setup', d => d.open), true, '① 바로가기는 묶음을 연다');
  assert.equal(await page.evaluate(() => document.activeElement.closest('#s1') !== null), true, '① 제목으로 초점');
  await page.click('.progress a[data-go="checklist"]'); await page.waitForTimeout(700);
  assert.equal(await page.$eval('.progress a[aria-current="step"]', a => a.dataset.go), 'checklist');
  assert.equal(await page.$eval('#checklist .num', n => getComputedStyle(n).backgroundColor), 'rgb(255, 217, 79)', '⑥ 현재면 노랑');
  await page.evaluate(() => document.getElementById('verify').scrollIntoView()); await page.waitForTimeout(300);
  assert.equal(await page.$eval('.progress a[aria-current="step"]', a => a.dataset.go), 'verify', '스크롤하면 현재 단계 갱신');
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(url(['Mac', 'ChatGPT']));
  assert.equal(await page.$eval('.rail', r => getComputedStyle(r).display), 'none');
  assert.equal(await page.$$eval('.m-progress a', l => l.filter(a => a.offsetParent).length), 6, '좁은 화면은 제목 아래 6칸');
  // 제목 줄바꿈(넓은 화면만, 데이터 값)·할 일 라벨·개념 낱말 굵게
  await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(url(['Mac', 'ChatGPT']));
  assert.equal(await page.$eval('h1', x => x.textContent.replace(/\s+/g, ' ')), 'Rules.md 스킬로 안전하게 AI 활용하기', '제목 글자 그대로');
  assert.equal(await page.$eval('h1', x => x.getClientRects().length && Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x).lineHeight))), 2, '1280 제목 두 줄');
  assert.equal(await page.$eval('h1 br', b => getComputedStyle(b).display !== 'none'), true);
  assert.deepEqual(await page.$$eval('.step .do > .field-label', l => l.map(x => x.closest('.step').id)), ['project', 'rules', 'verify', 'checklist'], '③~⑥ 할 일 라벨');
  assert.deepEqual(await page.$$eval('.concept strong', l => l.map(x => x.textContent)), ['지침', '스킬']);
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(url(['Mac', 'ChatGPT']));
  assert.equal(await page.$eval('h1 br', b => getComputedStyle(b).display), 'none', '좁은 화면은 자동 줄바꿈');
  // 확인 상자: 라벨이 본문 위 줄
  const lab = await page.$eval('#project .check', c => { const b = c.querySelector('b').getBoundingClientRect(), p = c.querySelector('p').getBoundingClientRect(); return { bh: b.height, below: p.top >= b.bottom - 1 }; });
  assert.ok(lab.below && lab.bh < 24, '확인 라벨 한 줄, 본문은 그 아래');
  await b.close();
  console.log(JSON.stringify(out));
})().catch(e => { console.error(e); process.exit(1); });
