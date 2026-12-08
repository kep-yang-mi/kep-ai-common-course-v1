// Lead 12/8 17:2x: one-page practice page (participant/onepage/) built from the Designer's 12/8 draft.
// Checks: Claude steps only on first open, ChatGPT through the top 「바꾸기」 dialog, every fold open,
// every copy box has a '붙여넣을 곳' line and a full-copy button whose clipboard text equals the text on screen,
// example answers, '다음 →' at the end of each block, 「확인 필요」 markers kept, public-safety scan
// (the hidden Rules.md v1.0 full view included), no horizontal overflow at 1280/390/320.
// Optional: SHOT_DIR=<dir> saves full-page captures (Claude·ChatGPT × 1280·390).
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const docs = path.resolve(__dirname, '../docs'), dir = path.join(docs, 'participant/onepage');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), js = fs.readFileSync(path.join(dir, 'page.js'), 'utf8');

// --- static public-safety scan (raw source, so hidden folds and the Rules.md full view are included)
const src = html + '\n' + js;
const SAFETY = [
  [/카카오엔터프라이즈|kakao|KEP(?![a-z-])|kep-ai-rules/g, 'company name'],
  [/agit|아지트|kakaocorp|kakaoenterprise|\.kep\.|intra|사내망/gi, 'internal address'],
  [/docs\.google|spreadsheets|script\.google|\/macros\/|forms\.gle|sheet\.|webapp/gi, 'sheet / web-app address'],
  [/[가-힣]{2,}(팀|본부|센터|그룹|파트)(?![가-힣])/g, 'department name'],
  [/[\w.+-]+@[\w-]+\.[\w.]+/g, 'email'],
];
for (const [re, what] of SAFETY) assert.deepEqual(src.match(re) || [], [], what);
const links = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]).filter(h => !h.startsWith('#') && !/\.css$/.test(h));
assert.deepEqual(links, [], 'no outside links');
// people in the page are only the practice characters
const people = [...new Set(src.match(/라이언|어피치|프로도|춘식이?/g))].sort();
assert.deepEqual(people, ['라이언', '어피치', '춘식이', '프로도'].sort(), 'only practice characters');
// mission ②: title only, no count / place / answer
assert.equal((src.match(/춘식/g) || []).length, 1, 'mission ② appears only as its title');
// PM 12/8: the 30-second check in 04's guide keeps items 1~5 only; no skill name is asserted (practice side marks it 「확인 필요」)
assert.equal((html.match(/<summary>시작 전 30초 동안 점검하기<\/summary><div class="fold-body"><ol>([\s\S]*?)<\/ol>/) || [, ''])[1].match(/<li>/g).length, 5, '30-second check has 5 items');
assert.ok(!/kep-ai-tools-skill/.test(src), 'no asserted skill name');
assert.ok(/확인 필요 <span aria-hidden="true">·<\/span> 실제 스킬 표시 이름/.test(html), 'skill name stays 「확인 필요」');
const pendingSrc = (html.match(/class="pending"/g) || []).length;

const server = http.createServer((req, res) => {
  const f = path.join(docs, decodeURIComponent(req.url.split('?')[0]));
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
  page.on('requestfailed', r => errors.push('failed ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  const vis = sel => page.$$eval(sel, l => l.filter(x => x.checkVisibility()).length);

  async function copyAll(tool) {
    const boxes = await page.$$('.copy');
    let n = 0;
    for (const b of boxes) {
      if (!(await b.evaluate(x => x.checkVisibility()))) continue;
      const dest = await b.$eval('.copy-destination', x => x.textContent);
      assert.match(dest, /^붙여넣을 곳 · \S/, 'paste-location line');
      if (/공통과정|자주 쓰는|새 대화$/.test(dest) && !dest.startsWith('붙여넣을 곳 · 회사 규칙')) assert.ok(dest.includes(tool), dest + ' names ' + tool);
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
  await page.goto(url); await page.waitForLoadState('networkidle');
  assert.match(await page.textContent('.env-btn'), /^Claude 안내를 보고 있어요 · 바꾸기$/);
  assert.equal(await vis('[data-branch="ChatGPT"]'), 0, 'ChatGPT steps hidden on first open');
  assert.ok(await vis('[data-branch="Claude"]') >= 3, 'Claude steps shown');
  // 2) every fold open by default
  assert.deepEqual(await page.$$eval('details', l => l.filter(d => !d.open).map(d => d.querySelector('summary').textContent)), [], 'all folds open');
  // 3) six blocks, '다음 →' at the end of each except the last
  const nexts = await page.$$eval('section.block', l => l.map(s => s.querySelector(':scope > .block-body > nav.action-next a')?.textContent || ''));
  assert.equal(nexts.length, 6);
  nexts.slice(0, 5).forEach((t, i) => assert.match(t, new RegExp('^다음 → 0' + (i + 2) + ' '), 'next link in block ' + (i + 1)));
  assert.match(nexts[5], /맨 위로/);
  // 4) example answers present in each practice block that asks for a comparison
  assert.deepEqual(await page.$$eval('figure.answer-example', l => l.filter(x => x.checkVisibility()).map(x => x.dataset.example)), ['meeting-before', 'meeting', 'q1', 'verification-demo'], 'example answers (Claude)');
  // 5) 「확인 필요」 markers kept
  assert.equal(await page.$$eval('.pending', l => l.length), pendingSrc);
  assert.ok(pendingSrc >= 10);
  // 6) copy = screen (Claude)
  const nClaude = await copyAll('Claude');
  // 7) switch to ChatGPT with the top 「바꾸기」
  await page.click('.env-btn'); await page.selectOption('#tool', 'ChatGPT'); await page.click('#environment button[value="apply"]'); await page.waitForFunction(t => document.querySelector('.env-btn').textContent.startsWith(t), await page.inputValue('#tool').catch(() => ''));
  assert.match(await page.textContent('.env-btn'), /^ChatGPT 안내를 보고 있어요/);
  assert.equal(await vis('[data-branch="Claude"]'), 0, 'Claude steps hidden after switch');
  assert.ok(await vis('[data-branch="ChatGPT"]') >= 3);
  assert.equal(await page.$$eval('#rules details > summary', l => l.filter(s => s.textContent === 'Rules.md v1.0 전체 보기' && s.checkVisibility()).length), 1, 'Rules.md full view shown for ChatGPT');
  const nGPT = await copyAll('ChatGPT');
  assert.deepEqual(await page.$$eval('figure.answer-example', l => l.filter(x => x.checkVisibility()).map(x => x.dataset.example)), ['meeting-before', 'meeting', 'q1', 'q2', 'q3', 'verification-demo'], 'example answers (ChatGPT)');
  // back to Claude
  await page.click('.env-btn'); await page.selectOption('#tool', 'Claude'); await page.click('#environment button[value="apply"]'); await page.waitForFunction(t => document.querySelector('.env-btn').textContent.startsWith(t), await page.inputValue('#tool').catch(() => ''));
  assert.equal(await vis('[data-branch="ChatGPT"]'), 0);

  // 8) no horizontal overflow
  const layouts = [];
  for (const w of [1280, 390, 320]) for (const tool of ['Claude', 'ChatGPT']) {
    await page.setViewportSize({ width: w, height: 900 }); await page.goto(url);
    if (tool === 'ChatGPT') { await page.click('.env-btn'); await page.selectOption('#tool', 'ChatGPT'); await page.click('#environment button[value="apply"]'); await page.waitForFunction(t => document.querySelector('.env-btn').textContent.startsWith(t), await page.inputValue('#tool').catch(() => '')); }
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 0, `overflow ${over}px at ${w} ${tool}`);
    layouts.push(w + tool);
    if (process.env.SHOT_DIR && w !== 320) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: path.join(process.env.SHOT_DIR, `onepage-${tool.toLowerCase()}-${w === 1280 ? 'pc1280' : 'm390'}.png`), fullPage: true });
    }
  }
  assert.deepEqual(errors, [], 'page errors / failed requests');
  await browser.close(); server.close();
  console.log(JSON.stringify({ copiesClaude: nClaude, copiesChatGPT: nGPT, pending: pendingSrc, layouts: layouts.length, safety: 'ok' }));
})().catch(e => { console.error(e); process.exit(1); });
