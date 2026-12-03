// Run with Playwright installed: node tests/participant-quiz-submit.cjs
// PARTICIPANT_HTML may select another build for the same user-flow checks.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const source = path.resolve(process.env.PARTICIPANT_HTML || path.join(__dirname, '../docs/participant/index.html'));
(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1366, height: 900}});
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => requests.push(r.url()));
    const url = pathToFileURL(source).href;
    const settled = route => page.waitForFunction(r => location.hash === '#' + r && document.getElementById('main').dataset.route === r, route);
    const go = async route => { await page.evaluate(r => { location.hash = r; }, route); await settled(route); };
    await page.goto(url);
    await page.locator('[data-choice="Windows"]').click();
    await page.locator('[data-choice="Claude"]').click();
    await page.locator('#enter').click();
    await settled('overview');
    await go('step1/build/11');
    assert.match(await page.locator('.quiz-summary h2').innerText(), /0\/10 응답, 10문항 미응답/);
    assert.equal(await page.locator('.quiz-summary li').count(), 10);
    assert.equal(await page.locator('[data-personal="quiz"]').count(), 0, 'empty quiz hides submission');
    assert.equal(await page.locator('a[href="#finish/verify/0"]').count(),1);
    await page.locator('a[href="#finish/verify/0"]').click();await settled('finish/verify/0');
    assert.match(await page.locator('.quiz-empty').innerText(), /답을 하나 이상 고르면 제출 버튼이 보여요/);
    assert.equal(await page.locator('[data-personal="quiz"]').count(),0);
    await go('step1/build/11');
    assert.equal(await page.locator('#personal-dialog').isVisible(), false, 'empty quiz must not claim submission');
    await page.locator('#first-unanswered').click();
    await settled('step1/build/1');
    await page.locator('input[name=q1][value="1"]').check();
    await go('step1/build/8');
    await page.locator('input[name=q8][value="2"]').check();
    await go('step1/build/11');
    assert.match(await page.locator('.quiz-summary h2').innerText(), /2\/10 응답, 8문항 미응답/);
    assert.equal(await page.locator('[data-personal="quiz"]').count(),0);
    await page.locator('a[href="#finish/verify/0"]').click();await settled('finish/verify/0');
    assert.match(await page.locator('.quiz-handoff .quiz-count').innerText(),/2\/10 응답/);
    assert.equal(await page.locator('[data-personal="quiz"]').isVisible(),true);
    assert.match(await page.locator('.quiz-submission-note').innerText(), /같은 답을 골라 \[제출\]까지/);
    assert.equal(await page.locator('[data-personal="quiz"]').innerText(), '진단 폼 제출 안내');
    await go('step1/build/11');
    assert.match(await page.locator('.quiz-summary li').first().innerText(), /Q1 · ①/);
    await page.locator('#first-unanswered').click();
    await settled('step1/build/2');
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1');
    await go('step1/build/11');
    await page.locator('.quiz-summary li').first().locator('a').click();
    await settled('step1/build/1');
    assert.equal(await page.locator('input[name=q1][value="1"]').isChecked(), true);
    await page.locator('input[name=q1][value="3"]').check();
    for (let i = 2; i <= 10; i++) {
      await go('step1/build/' + i);
      await page.locator(`input[name=q${i}][value="3"]`).check();
    }
    await go('step1/build/11');
    assert.match(await page.locator('.quiz-summary h2').innerText(), /10\/10 응답, 0문항 미응답/);
    assert.equal(await page.locator('#first-unanswered').count(), 0);
    assert.equal(await page.locator('.quiz-summary li').count(), 10);
    assert.ok((await page.locator('.quiz-summary li').allInnerTexts()).every(t => t.includes('③')));
    await page.locator('a[href="#finish/verify/0"]').click();await settled('finish/verify/0');
    await page.locator('[data-personal="quiz"]').click();
    assert.equal(await page.locator('#personal-dialog').isVisible(), true);
    assert.equal(await page.locator('#personal-title').innerText(), '아지트에서 진단 폼을 열어 제출해 주세요');
    assert.match(await page.locator('#personal-note').innerText(), /아지트 안내 글/);
    assert.match(await page.locator('#personal-note').innerText(), /이 화면의 답은 자동으로 옮겨지지 않아요/);
    assert.equal(await page.locator('#personal-link').isHidden(), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.personal), 'quiz');
    for (const width of [1366, 390, 320]) {
      await page.setViewportSize({width, height: 900});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow at ${width}`);
    }
    const beforeReload = await page.evaluate(() => ({os:CourseTutorial.state().os,tool:CourseTutorial.state().tool,hash:location.hash}));
    await page.reload();
    await settled('finish/verify/0');
    assert.equal(await page.locator('.quiz-question input:checked').count(), 0);
    assert.equal(await page.locator('#personal-dialog').isVisible(), false);
    assert.equal(await page.evaluate(before => CourseTutorial.state().os===before.os&&CourseTutorial.state().tool===before.tool&&location.hash===before.hash&&Object.values(CourseTutorial.state().checks).every(x=>x.length===0),beforeReload),true);
    assert.match(await page.locator('.quiz-handoff .quiz-count').innerText(),/0\/10 응답/);
    assert.equal(await page.locator('[data-personal="quiz"]').count(), 0);
    assert.equal(await page.locator('.explanation').count(), 0);
    assert.ok(!/정답:|해설:|\bPilot\b|localStorage|sessionStorage|indexedDB|sendBeacon|XMLHttpRequest|fetch\(/i.test(fs.readFileSync(source, 'utf8')));
    assert.ok(requests.every(u => u.startsWith('file:') || u.startsWith('data:')), 'page must not request external resources');
    assert.deepEqual(errors, []);
    console.log('PASS v2.1 quiz: empty, partial, complete, summary, edit, first unanswered, finish-only submission notice, reload, public boundary, three widths');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
