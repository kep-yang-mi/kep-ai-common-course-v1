// Run with Playwright installed: node tests/participant-quiz-submit.cjs
// PARTICIPANT_HTML can point to an earlier page for the missing-submit regression check.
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
    await page.goto(url);
    assert.equal(await page.locator('#quiz-submit').count(), 1, 'quiz needs a submit button');
    await page.locator('#quiz-submit').click();
    assert.match(await page.locator('#quiz-result-message').innerText(), /응답 완료! 0\/10/);
    assert.match(await page.locator('#quiz-unanswered').innerText(), /미응답 10문항/);
    assert.equal(await page.locator('#quiz-selections li').count(), 10);
    await page.locator('#quiz-edit').click();
    await page.locator('input[name=q1][value="1"]').check();
    await page.locator('input[name=q8][value="2"]').check();
    await page.locator('#quiz-submit').click();
    assert.match(await page.locator('#quiz-result-message').innerText(), /응답 완료! 2\/10/);
    assert.match(await page.locator('#quiz-unanswered').innerText(), /미응답 8문항/);
    assert.match(await page.locator('#quiz-selections li').first().innerText(), /내 선택: ①/);
    await page.locator('#quiz-edit').click();
    assert.equal(await page.evaluate(() => document.activeElement.name), 'q2');
    for (let i = 1; i <= 10; i++) await page.locator(`input[name=q${i}][value="3"]`).check();
    await page.locator('#quiz-submit').click();
    assert.match(await page.locator('#quiz-result-message').innerText(), /응답 완료! 10\/10/);
    assert.match(await page.locator('#quiz-unanswered').innerText(), /미응답 없이/);
    for (const width of [1366, 390, 320]) {
      await page.setViewportSize({width, height: 900});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow at ${width}`);
    }
    await page.reload();
    assert.equal(await page.locator('.quiz-question input:checked').count(), 0);
    assert.equal(await page.locator('#quiz-result').isHidden(), true);
    assert.equal(await page.locator('#quiz-submit').isVisible(), true);
    assert.equal(await page.locator('.explanation').count(), 0);
    assert.ok(!/정답:|해설:|\bPilot\b|localStorage|sessionStorage|indexedDB|sendBeacon|XMLHttpRequest|fetch\(/i.test(fs.readFileSync(source, 'utf8')));
    assert.ok(requests.every(u => u === url), 'page must not request external resources');
    assert.deepEqual(errors, []);
    console.log('PASS quiz submit: empty, partial, complete, edit, reload, public boundary, three widths');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
