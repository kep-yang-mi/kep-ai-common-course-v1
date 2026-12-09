// Lead 12/9: 'Daymon과 함께 퀴즈퀴즈쇼' (participant/quizshow/), each participant solves it alone.
// Checks: the 10 main questions only (no sudden-death), answers O7 / X3 (X = 1·7·10), nothing shown before submit,
// submit disabled with the remaining numbers until all 10 are picked, the result shows score + my answer / answer /
// right-wrong + explanation, 'why intuition fails' (Q5–Q10) and sources (outside links open in a new tab),
// retry starts over, keyboard picking works, the checklist hero picture is static, small, beside the title (above on mobile; no ryan-official.png), console clean (no 404),
// public-safety and event-only wording scan, no horizontal overflow at 1280/390/320.
// Optional: SHOT_DIR=<dir> saves captures (question · before submit · result × 1280·390).
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const docs = path.resolve(__dirname, '../docs'), dir = path.join(docs, 'participant/quizshow');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), js = fs.readFileSync(path.join(dir, 'quiz.js'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'style.css'), 'utf8'), src = html + '\n' + js + '\n' + css;

// --- static checks
const answers = [...js.matchAll(/, a: '([OX])',/g)].map(m => m[1]);
assert.equal(answers.length, 10, '10 questions');
assert.deepEqual(answers.map((a, i) => a === 'X' ? i + 1 : 0).filter(Boolean), [1, 7, 10], 'X = Q1·Q7·Q10 (O7 / X3)');
for (const [re, what] of [
  [/카카오엔터프라이즈|kakao|KEP(?![a-z-])|kep-ai-rules/g, 'company name'],
  [/agit|아지트|kakaocorp|kakaoenterprise|\.kep\.|intra|사내망/gi, 'internal address'],
  [/docs\.google|spreadsheets|script\.google|\/macros\/|forms\.gle|webapp/gi, 'sheet / web-app address'],
  [/[\w.+-]+@[\w-]+\.[\w.]+/g, 'email'],
  [/사회자|생존|경품|선물|기립|착석|왼손|오른손|서든데스|SD[123]|검산|운영 팁|난이도|장표|각주/g, 'event-only wording (lead 12/9: not on the page)'],
  [/ryan-official/g, 'old Ryan picture'],
  [/USB-C|단자/g, 'Q10 metaphor removed (lead 12/9)'],
]) assert.deepEqual(src.match(re) || [], [], what);
const outside = [...js.matchAll(/u: '([^']+)'|const ABA = '([^']+)'/g)].map(m => m[1] || m[2]);
for (const u of outside) assert.ok(/^https:\/\/(www\.americanbar\.org|learn\.microsoft\.com|news\.bloomberglaw\.com|genai\.owasp\.org|arxiv\.org|www\.anthropic\.com)\//.test(u), 'public source only: ' + u);
assert.ok(/target="_blank" rel="noopener"/.test(js), 'sources open in a new tab');
assert.ok(!/localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|document\.cookie/.test(js), 'nothing saved, nothing sent');
const onepage = fs.readFileSync(path.join(docs, 'participant/onepage/index.html'), 'utf8');
const quizBlock = onepage.slice(onepage.indexOf('id="quiz"'), onepage.indexOf('id="prompts"'));
assert.ok(quizBlock.includes('<a href="../quizshow/">Daymon과 함께 퀴즈퀴즈쇼 →</a>'), 'onepage 1 links here (same window)');

const server = http.createServer((req, res) => {
  const f = path.join(docs, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(docs) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': type }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://127.0.0.1:${server.address().port}/participant/quizshow/index.html`;
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
  const shots = process.env.SHOT_DIR;
  try {
    for (const [w, h] of [[1280, 900], [390, 844], [320, 640]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: shots ? 2 : 1 });
      const errors = []; page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
      page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
      await page.goto(url); await page.waitForLoadState('networkidle');
      const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.ok(await noOverflow(), `${w}: no horizontal overflow`);
      assert.equal(await page.$$eval('.question', l => l.length), 10);
      assert.deepEqual(await page.$$eval('.hero img', l => l.map(i => [i.getAttribute('src'), i.alt, i.complete && i.naturalWidth])), [['hero.webp', '체크리스트 판을 들고 엄지를 세운 라이언', 600]], 'lead 12/9: checklist picture, static, with alt');
      const pic = await page.$eval('.hero img', i => { const b = i.getBoundingClientRect(), h = document.querySelector('.hero h1').getBoundingClientRect(); return { w: b.width, above: b.bottom <= h.top + 1, beside: b.left >= h.right - 1 }; });
      assert.ok(w > 640 ? pic.beside && pic.w <= 280 : pic.above && pic.w <= 160, `${w}: picture small, beside the title (above on mobile)`);
      assert.equal(await page.$('#submit-btn[disabled]') !== null, true, 'submit disabled at start');
      assert.equal(await page.$eval('#remaining', p => p.textContent.trim()), '0/10 골랐어요 · 남은 문항 1번 2번 3번 4번 5번 6번 7번 8번 9번 10번');
      if (shots && w !== 320) await page.screenshot({ path: path.join(shots, `quizshow-question-${w}.png`) });

      // keyboard: Tab to Q1's O, Space picks it, arrow moves to X
      if (w === 1280) {
        await page.focus('input[name="q1"][value="O"]'); await page.keyboard.press('Space');
        assert.equal(await page.$eval('input[name="q1"]:checked', i => i.value), 'O');
        await page.keyboard.press('ArrowRight');
        assert.equal(await page.$eval('input[name="q1"]:checked', i => i.value), 'X', 'arrow key switches the answer');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.name), 'q2', 'Tab goes to the next question');
      }
      // answer everything with O except Q4 → still disabled, remaining shows 4번 only
      for (let i = 1; i <= 10; i++) if (i !== 4) await page.click(`label:has(input[name="q${i}"][value="${i === 1 ? 'X' : 'O'}"])`);
      assert.ok(await page.$('#submit-btn[disabled]'), 'submit still disabled with one left');
      assert.equal(await page.$eval('#remaining', p => p.textContent.trim()), '9/10 골랐어요 · 남은 문항 4번');
      assert.equal(await page.$eval('#result', r => r.hidden), true, 'no answers shown before submit');
      assert.equal(await page.$$eval('.mark, .explain', l => l.length), 0, 'no right/wrong before submit');
      await page.click('#remaining a[href="#q4"]');
      await page.click('label:has(input[name="q4"][value="X"])'); // wrong on purpose
      assert.equal(await page.$('#submit-btn[disabled]'), null, 'submit enabled when all 10 are picked');
      assert.equal(await page.$eval('#remaining', p => p.textContent.trim()), '10/10 모두 골랐어요 · 제출해 주세요');
      if (shots && w !== 320) { await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(200); await page.screenshot({ path: path.join(shots, `quizshow-before-submit-${w}.png`) }); }

      // picked: Q1 X(right) Q2 O Q3 O Q4 X(wrong) Q5 O Q6 O Q7 O(wrong) Q8 O Q9 O Q10 O(wrong) → 7 right
      await page.click('#submit-btn');
      assert.equal(await page.$eval('#quiz-form', f => f.hidden), true);
      assert.equal(await page.$eval('#result-title', t => t.textContent), '10문제 중 7개 맞혔어요');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'result-title', 'focus moves to the result');
      const rows = await page.$$eval('.review', l => l.map(li => ({ mark: li.querySelector('.mark').textContent, mine: li.querySelectorAll('.answer-line dd')[0].textContent, answer: li.querySelectorAll('.answer-line dd')[1].textContent, explain: !!li.querySelector('.explain').textContent.trim(), why: !!li.querySelector('.why'), source: !!li.querySelector('.source') })));
      assert.equal(rows.length, 10);
      assert.deepEqual(rows.map(r => r.mark), ['맞음', '맞음', '맞음', '틀림', '맞음', '맞음', '틀림', '맞음', '맞음', '틀림']);
      assert.deepEqual(rows.map(r => r.mine).join(''), 'XOOXOOOOOO');
      assert.deepEqual(rows.map(r => r.answer).join(''), 'XOOOOOXOOX');
      assert.ok(rows.every(r => r.explain && r.source), 'every row has an explanation and a source');
      assert.deepEqual(rows.map(r => r.why), [false, false, false, false, true, true, true, true, true, true], 'why-intuition-fails on Q5–Q10');
      for (const a of await page.$$eval('#reviews a', l => l.map(a => [a.target, a.rel]))) assert.deepEqual(a, ['_blank', 'noopener']);
      assert.ok(await noOverflow(), `${w}: result has no horizontal overflow`);
      if (shots && w !== 320) await page.screenshot({ path: path.join(shots, `quizshow-result-${w}.png`), fullPage: true });

      await page.click('#retry-btn');
      assert.equal(await page.$eval('#result', r => r.hidden), true);
      assert.equal(await page.$$eval('input:checked', l => l.length), 0, 'retry clears every answer');
      assert.ok(await page.$('#submit-btn[disabled]'));
      await page.reload(); assert.equal(await page.$$eval('input:checked', l => l.length), 0, 'reload starts over');
      assert.deepEqual(errors, [], `${w}: console has no errors and no failed requests`);
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(JSON.stringify({ questions: 10, answers: 'O7/X3', layouts: 3, safety: 'ok' }));
})().catch(e => { console.error(e); process.exit(1); });
