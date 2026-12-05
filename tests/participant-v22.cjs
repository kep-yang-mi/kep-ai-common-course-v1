// A participant enters through the root, finishes the two mission choices,
// opens/downloads/copies the public document, and checks the badge on mobile.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const docs = path.resolve(__dirname, '../docs');
const out = process.env.V22_EVIDENCE || fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'participant-v22-'));
fs.mkdirSync(out, {recursive: true});
const source = fs.readFileSync(path.join(docs, 'participant/index.html'), 'utf8');
const course = JSON.parse(source.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const rows = [], errors = [], badRequests = [], external = [];
let checks = 0;
const check = (name, pass) => { assert.ok(pass, name); checks++; };
const rootSource = fs.readFileSync(path.join(docs, 'index.html'), 'utf8');
check('root contains only participant entry', !/CEO|ceo-report|Pilot/.test(rootSource));
const published = [rootSource, source, ...fs.readdirSync(path.join(docs, 'participant/practice')).map(n => fs.readFileSync(path.join(docs, 'participant/practice', n), 'utf8'))].join('\n');
check('public excludes private URLs, identities and answer payloads', !/script\.google\.com|atlassian\.net|meet\.google\.com|docs\.google\.com\/(?:spreadsheets|forms)|forms\.gle|[\w.+-]+@[\w.-]+\.[a-z]{2,}|"(?:answer|explanation)"\s*:|^정답:|^해설:/im.test(published.replace(/<script id="course-data" type="application\/json">[\s\S]*?<\/script>/,()=>JSON.stringify({...course,frame:undefined})))); // Step quizzes are public by design (12/5)
check('private answer artifacts absent', !fs.readdirSync(path.join(docs, 'participant/practice')).some(n => /(?:answer|key|정답)/i.test(n)));
check('public sample has no operating note', !published.includes('※ 운영진이 게시 전에 원문과 한 번 더 대조합니다.'));
const mission = course.steps.find(s => s.id === 'finish').sections.build[0];
const sample = fs.readFileSync(path.join(docs, 'participant/practice/mission2-find-chunsik.txt'));
check('mission copy matches public file', mission.files[0].content === sample.toString());
const sampleHash = sha(sample);
check('approved mission document bytes', sampleHash === '73603b40a9c9d624ec913a2f9d473858062c0492b9ce52375486b0beb616eb6c');

(async () => {
  // Prefix models project hosting, where /participant/ at domain root is wrong.
  const prefix = '/course/';
  const server = http.createServer((req, res) => {
    try {
      let pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      if (!pathname.startsWith(prefix)) throw Error('outside project');
      pathname = pathname.slice(prefix.length);
      if (!pathname || pathname.endsWith('/')) pathname += 'index.html';
      const file = path.resolve(docs, pathname);
      if (!file.startsWith(docs + path.sep)) throw Error('outside docs');
      const types = {'.html': 'text/html; charset=utf-8','.css':'text/css', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2'};
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(fs.readFileSync(file));
    } catch { res.statusCode = 404; res.end('not found'); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    for (const [os, tool, width, height] of [['Windows','Claude',1440,900], ['Mac','ChatGPT',390,844], ['Windows','Claude',320,640]]) {
      const context = await browser.newContext({viewport: {width,height}, acceptDownloads: true, reducedMotion: 'reduce'});
      await context.addInitScript(() => {
        window.__copied = [];
        Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async s => window.__copied.push(s)}});
      });
      const p = await context.newPage();
      p.on('pageerror', e => errors.push(e.message));
      p.on('response', r => { if(r.status() >= 400) badRequests.push({url:r.url(),status:r.status()}); });
      p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(origin + '/')) external.push(r.url()); });
      await p.goto(origin + prefix);
      await p.waitForURL(origin + prefix + 'participant/');
      check('root enters participant at ' + width, await p.locator('.hub .card').count() === 6);
      await p.goto(origin + prefix + 'participant/#welcome');
      check('root has no CEO link ' + width, await p.locator('a[href*="ceo-report"]').count() === 0);
      await p.locator('[data-choice=' + os + ']').click();
      await p.locator('[data-choice=' + tool + ']').click();
      await p.locator('#enter').click();
      await p.waitForSelector('.today-schedule');
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({path:path.join(out, width + '-overview.png'),fullPage:true});
      const go = async route => {
        await p.evaluate(r => CourseTutorial.go(r), route);
        await p.waitForFunction(r => document.getElementById('main').dataset.route === r, route);
      };
      for (const route of ['step1/build/0','step1/build/1','step2/verify/5','finish/prepare/0','finish/overview/0','finish/build/0','finish/verify/0','finish/wrap/0']) {
        await go(route);
        if(route==='step2/verify/5') {
          await p.locator('.diagnostics > summary').click();
          await p.locator('.diagnostics details').nth(4).locator('summary').click();
          await p.locator('.diagnostics [data-copy]').click();
          check('troubleshooting line is copyable ' + width, (await p.evaluate(() => __copied.at(-1))).includes('확인 필요(근거 없음)'));
        }
        const measure = await p.evaluate(() => ({width:innerWidth, scroll:document.documentElement.scrollWidth}));
        rows.push({os,tool,route,...measure});
        check('no overflow ' + width + ' ' + route, measure.scroll <= width);
        check('repeated timing line removed ' + route, await p.locator('.practice-timing').count() === 0);
        if(route==='finish/build/0') {
          const before = p.url();
          await p.locator('[data-preview]').click();
          await p.waitForSelector('#file-preview[open]');
          check('mission previews public document ' + width, (await p.locator('#file-preview-title').innerText()) === 'mission2-find-chunsik.txt');
          check('previewed document matches sample ' + width, await p.locator('#file-preview-text').textContent() === sample.toString());
          await p.locator('#preview-copy').click();
          check('mission clipboard bytes ' + width, await p.evaluate(() => __copied.at(-1)) === sample.toString());
          await p.keyboard.press('Escape');
          check('preview closes to same page ' + width, p.url() === before && !(await p.locator('#file-preview').evaluate(d => d.open)));
          const [download] = await Promise.all([p.waitForEvent('download'), p.locator('[data-download]').click()]);
          check('mission download name ' + width, download.suggestedFilename() === 'mission2-find-chunsik.txt');
          check('mission download bytes ' + width, sha(fs.readFileSync(await download.path())) === sampleHash);
          // 12/6 01:37: mission ① adds its own copy box above; pick mission ②'s box by its title.
          await p.locator('.copybox', {hasText: '미션 ② · 찾는 요청문'}).locator('[data-copy]').click();
          check('mission prompt is copyable ' + width, (await p.evaluate(() => __copied.at(-1))).startsWith('이 문서의 2부에서 1부와 다르거나'));
          await p.locator('[data-personal=mission]').click();
          check('mission directs to supplied private channel ' + width, (await p.locator('#personal-note').innerText()).includes('아지트 안내 글'));
          check('private link stays absent ' + width, await p.locator('#personal-link').isHidden());
          await p.keyboard.press('Escape');
        }
        if(route==='finish/verify/0') {
          // 12/4: the PNG may be replaced by the rotating 3D badge (.badge-3d) on this screen.
          const shown = p.locator('.badge-card > img, .badge-card .badge-3d').first();
          // The PNG can be swapped for the 3D badge while we look; retry once it settles.
          for (let i = 0; i < 5; i++) { try { await shown.scrollIntoViewIfNeeded({timeout: 2000}); break; } catch (e) { if (i === 4) throw e; await p.waitForTimeout(300); } }
          const badge = await shown.evaluate(e => ({loaded:e.tagName!=='IMG'||(e.complete&&e.naturalWidth>0),width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}));
          check('badge loads at readable size ' + width, badge.loaded && badge.width >= 150 && badge.height >= 150);
          check('progress action is confined to finish ' + width, await p.locator('header [data-personal]').count() === 0 && await p.locator('main [data-personal=progress]').count() === 1 && await p.locator('.quiz-handoff,[data-personal=quiz]').count() === 0);
        }
        if(route.startsWith('finish/')) {
          await p.locator('h1').focus();
          await p.evaluate(() => { window.scrollTo(0,0); document.querySelectorAll('.table-scroll').forEach(e => { e.scrollLeft = 0; }); });
          await p.screenshot({path:path.join(out,width+'-'+route.replaceAll('/','-')+'.png'),fullPage:true});
        }
      }
      // The diagnostic is copied, followed by its Step2 handoff; only the
      // remaining progress notice uses the private-channel boundary.
      await go('step1/build/0');
      await p.locator('[data-copy]').click();
      check('diagnostic clipboard matches approved source ' + width, await p.evaluate(() => __copied.at(-1)) === course.steps[1].sections.build[0].copy.text);
      await p.locator('#next').click();
      await p.waitForFunction(() => document.querySelector('main').dataset.route === 'step1/build/1');
      check('diagnostic handoff goes only to Step2 ' + width, await p.locator('.lesson-links a').count() === 1 && await p.locator('.lesson-links a').getAttribute('href') === '#step2/prepare/0');
      await p.locator('.lesson-links a').click();
      await p.waitForFunction(() => document.querySelector('main').dataset.route === 'step2/prepare/0');
      await go('finish/verify/0');
      check('no diagnostic form or answer parameters ' + width, await p.locator('[data-personal=quiz],.quiz-handoff,.answer input').count() === 0 && await p.evaluate(() => CourseTutorial.submissionParams('quiz')) === '');
      let popups = 0;
      const notePopup = () => { popups++; };
      context.on('page', notePopup);
      await p.locator('[data-personal=progress]').click();
      check('public progress stops at notice, with no private URL ' + width, await p.locator('#personal-dialog').isVisible() && await p.locator('#personal-link').isHidden() && popups === 0);
      await p.keyboard.press('Escape');
      check('progress notice returns keyboard focus ' + width, await p.evaluate(() => document.activeElement.dataset.personal === 'progress'));
      context.off('page', notePopup);
      await context.close();
    }
    const ceo = await browser.newPage();
    const response = await ceo.goto(origin + prefix + 'ceo-report/ceo-report.html');
    check('CEO remains directly reachable', response.status() === 200 && ceo.url().endsWith('/ceo-report/ceo-report.html'));
    await ceo.close();
    check('no JS errors', errors.length === 0);
    check('no broken resources', badRequests.length === 0);
    check('no external requests', external.length === 0);
    const result = {checks,rows,errors,badRequests,external,sha256:sha(Buffer.from(source)),missionSha256:sampleHash,diagnosticActual:'copy -> second screen -> Step2; no submission; remaining progress notice-only, private login/save not verified'};
    fs.writeFileSync(path.join(out,'verification-v22.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify({checks,screens:rows.length,errors,badRequests,external,evidence:out}));
  } finally { await browser.close(); await new Promise(r => server.close(r)); }
})().catch(e => { console.error(e); process.exitCode = 1; });
