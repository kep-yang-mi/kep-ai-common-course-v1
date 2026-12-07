// 심플 버전 페이지 3(원스톱, docs/participant/simple/) 시험. PRD v1.5.1 §4-6·§7 완료 기준 중 이 페이지 몫.
// - 복사 결과 = 자세한 버전 copy.text 글자 단위(네 환경, 상자 전부, 실제 클립보드)
// - 체크리스트 문장 = 자세한 버전 #step2/verify/5 글자 단위·같은 순서
// - 환경 갈래: 고른 환경 문장만, 다른 갈래 0건. 고르기 전에는 "환경별 안내 보기"로 모두 열람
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
  'Rules.md': B[2].copy.text, '질문 1': V[0].copy.text, '질문 2': V[1].copy.text, '질문 3': V[2].copy.text,
  '질문 2가 다를 때 지침 끝에 더할 한 줄': '민감정보(고객 이름·연락처·키)가 보이면 처리하기 전에 먼저 알려 줘.',
  '질문 3이 다를 때 지침 끝에 더할 한 줄': V[5].diagnoses.find(d => /^질문 3/.test(d.symptom)).copy.text
};
assert.ok(V[5].diagnoses.find(d => /^질문 2/.test(d.symptom)).fix.includes('`' + want['질문 2가 다를 때 지침 끝에 더할 한 줄'] + '`'), '질문 2 한 줄이 자세한 버전 진단에 있음');
const items = V[5].checklist.filter(x => typeof x === 'string');
const wantMain = items.filter(x => /^(지침:|질문 1:|질문 2:|질문 3:|질문 1~3의 )/.test(x)).map(x => x.replace(/`/g, ''));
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
    assert.equal(boxes.length, 6, e.join('·') + ' 복사 상자 6개');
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
  assert.deepEqual(main, wantMain, '체크리스트 기본 5줄 = 자세한 버전 문장·순서');
  assert.deepEqual(skill, wantSkill, '스킬 3줄 = 자세한 버전 문장·순서');
  assert.equal(await page.$eval('.cl-skill', x => x.open), false, '스킬 줄은 접힘');
  assert.match(await page.$eval('#checklist-box figcaption', x => x.textContent), /실습 결과 체크리스트.*내 환경: Mac · Claude/);
  assert.ok(!(await page.$eval('#main', x => x.textContent)).includes('질문 4'), '질문 4 없음');

  // 4) 환경 갈래: 다른 환경 문장 0건
  const only = {
    Claude: ['Claude 데스크톱 앱을 설치', '「지침 저장」', '`프로젝트 › +`'.replace(/`/g, '')],
    ChatGPT: ['ChatGPT 데스크톱 앱이 필요', '프로젝트 설정 › 지침 칸', '⋯ › 프로젝트 › ＋ 만들기'],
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
  // 선택 전: 모든 갈래를 "환경별 안내 보기"로 열람, 다운로드는 공식 두 곳
  await page.goto(url(null)); await openAll(page);
  const txt0 = await page.$eval('#main', x => x.textContent);
  for (const list of Object.values(only)) for (const s of list) assert.ok(txt0.includes(s), '선택 전 펼치면 보임: ' + s);
  assert.ok(await page.$$eval('.envs', l => l.length) >= 5, '환경별 안내 보기');
  assert.deepEqual((await page.$$eval('a[href^="https://"]', l => l.map(a => a.href))).sort(), ['https://chatgpt.com/download/', 'https://claude.ai/download']);
  const allHttp = await page.$$eval('a[href]', l => l.map(a => a.getAttribute('href')).filter(h => /^https?:/.test(h)));
  assert.deepEqual(allHttp.sort(), ['https://chatgpt.com/download/', 'https://claude.ai/download'], '외부 링크는 공식 두 곳뿐');

  // 5) 대화상자: 초점 복귀·주소·체크 유지
  await page.goto(url(null));
  await page.check('#checklist-box input[data-check="m0"]');
  assert.equal(await page.$eval('header [data-env-open]', x => x.classList.contains('needs-env')), true, '고르기 전 헤더 버튼 강조');
  assert.equal(await page.$$eval('.env-bar', l => l.length), 0, '본문 환경 상자 없음(헤더 버튼 하나)');
  await page.click('header [data-env-open]');
  await page.check('input[name=os][value=Windows]'); await page.check('input[name=tool][value=ChatGPT]');
  await page.click('.env-actions .primary');
  await page.waitForFunction(() => location.search.length > 0);  // close 이벤트는 비동기
  assert.match(page.url(), /\?os=Windows&tool=ChatGPT$/);
  assert.equal(await page.evaluate(() => document.activeElement.matches('header [data-env-open]')), true, '헤더 버튼으로 초점 복귀');
  assert.equal(await page.$eval('header [data-env-open]', x => x.classList.contains('needs-env')), false, '고른 뒤 강조 해제');
  assert.equal(await page.$eval('#checklist-box input[data-check="m0"]', x => x.checked), true, '환경 바꿔도 체크 유지');
  await page.click('header [data-env-open]'); await page.click('.env-actions .ghost');
  await page.waitForFunction(() => !document.getElementById('env-dialog').open);
  assert.equal(await page.evaluate(() => document.activeElement.closest('header') !== null), true, '헤더 버튼으로 초점 복귀');
  assert.equal(await page.$eval('header [data-env-label]', x => x.textContent), 'Windows · ChatGPT');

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
