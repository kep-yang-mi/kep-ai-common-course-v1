// A diagnostic prompt is copied to AI; no quiz answers or diagnostic submission exist.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let server,browser,checks=0;const errors=[],bad=[],external=[];
const check=(name,ok)=>{assert.ok(ok,name);checks++;};
const diagnostic='바로 답하지 마. 내가 회사 일에 AI를 어떻게 쓰고 있는지 점검하고 싶어.\n오늘 과정은 AI에게 무엇을(목표·자료·기준) 어떻게 전달하고, 무엇을(지침·스킬·회사 도구) 어떻게 연결할지를 배우는 시간이야.\n\n먼저 나에게 짧은 질문 3개를 한 번에 해 줘. 회사 자료나 개인정보는 묻지 마.\n내 답을 들으면 아래 세 가지만 알려 줘.\n① 지금 내가 AI를 쓰는 방식 한 줄\n② 잘하고 있는 것 1개\n③ 오늘 과정에서 특히 챙길 것 1개 — 전달과 연결 중 어느 쪽인지 함께';
const wiki='위키에서 "클로드 활용법" 페이지를 찾아 읽고, 오늘 처음 Claude를 쓰는 크루가 알아야 할 것 3가지로 요약해 줘. 읽은 페이지 제목도 알려 줘. 위키에는 아무것도 쓰지 마. 페이지를 만들거나 고치지 말고, 결과는 이 대화에만 써 줘.';
(async()=>{
 server=http.createServer((req,res)=>{try{let n=new URL(req.url,'http://local').pathname;if(n.endsWith('/'))n+='index.html';res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2'})[path.extname(n)]||'application/octet-stream');res.end(fs.readFileSync(path.join(root,n)));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({channel:'chrome',headless:true});
 for(const width of [1366,390,320])for(const os of ['Windows','Mac'])for(const tool of ['Claude','ChatGPT']){
  const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url());});p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))external.push(r.url());});
  await p.addInitScript(()=>{window.__copies=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>__copies.push(s)}});for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{get(){throw Error('storage forbidden');}});});
  await p.goto(origin+'/participant/?os='+os+'&tool='+tool+'#step1/build/0');const tag=width+os+tool;
  const go=async r=>{await p.evaluate(r=>CourseTutorial.go(r),r);await p.waitForFunction(r=>document.querySelector('main').dataset.route===r,r);};
  check(tag+' one diagnostic copy',await p.locator('.copybox').count()===1);await p.locator('[data-copy]').click();check(tag+' copies approved prompt',await p.evaluate(()=>__copies.at(-1))===diagnostic);
  check(tag+' inside common-course project',await p.locator('.screen-instruction').innerText()==='`공통과정` 프로젝트에서 새 대화를 열고 아래 전체를 보내요.'|| (await p.locator('.screen-instruction').innerText()).includes('공통과정'));
  check(tag+' no quiz answer inputs',await p.locator('.answer input,.quiz-question,[data-personal=quiz]').count()===0);
  await p.locator('#next').click();await p.waitForFunction(()=>document.querySelector('main').dataset.route==='step1/build/1');check(tag+' diagnostic has two build screens',(await p.locator('.screen-heading .eyebrow').innerText()).includes('2/2'));
  check(tag+' only Step2 handoff',await p.locator('.lesson-links a').count()===1&&await p.locator('.lesson-links a').getAttribute('href')==='#step2/prepare/0');
  await go('overview');check(tag+' first screen has no diagnostic entry (12/7: the practice guide block is removed; Step 1 is reached from its card)',await p.locator('.diagnostic-entry').count()===0&&await p.locator('.card[data-story=step1]').getAttribute('href')!==null);
  check(tag+' no repeated course slogan on overview',await p.locator('.course-spine').count()===0);
  await go('step2/build/0');check(tag+' current step marked in navigation',await p.locator('#stepper [aria-current=step]').count()===1&&await p.locator('.course-spine').count()===0);
  await p.locator('.confirm input').check();await p.reload();check(tag+' reload keeps environment and route but resets check',await p.locator('#tool').inputValue()===tool&&new URL(p.url()).hash==='#step2/build/0'&&!await p.locator('.confirm input').isChecked());
  await go('finish/verify/0');check(tag+' finish has no diagnostic submission',await p.locator('[data-personal=quiz],.quiz-handoff').count()===0&&!/진단 퀴즈|10문항/.test(await p.locator('main').innerText()));
  check(tag+' retired target carries no answer or step',await p.evaluate(()=>CourseTutorial.submissionParams('quiz'))==='');
  if(tool==='Claude'){
   await go('step3/build/2');await p.locator('[data-copy]').click();check(tag+' copies exact read-only wiki request',await p.evaluate(()=>__copies.at(-1))===wiki);check(tag+' blocked-write capture slot (QA2 A6: no internal code)',await p.locator('.difference .capture-image').count()===1&&(await p.locator('.difference .capture-image').innerText()).includes('화면 예시 준비 중')&&!/W-7/.test(await p.locator('.difference .capture-image').innerText()));
   await go('step3/build/3');check(tag+' no legacy write-capture codes',!(await p.locator('main').innerText()).includes('09a')&&!(await p.locator('main').innerText()).includes('09b'));/* QA2 A6: codes are gone from the screen, so check the two read-permission slots (W-3 before, W-4 after) by their labels */check(tag+' only read permission placeholders',await p.locator('.capture-image').evaluateAll(x=>x.every(e=>/(누르기 전|누른 뒤) 권한 창에서 읽기만 승인하기/.test(e.getAttribute('aria-label')))));
   await go('step3/verify/0');check(tag+' retains five result checks',await p.locator('.validation input').count()===5);
  }
  check(tag+' no overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.close();
 }
 for(const width of [1366,390,320])for(const [env,id]of [['MC','M9']]){ // QA3 4a (12/6): the config is pasted in M9, before the token is made in M10, so copying it cannot overwrite a copied token.
  const p=await browser.newPage({viewport:{width,height:900}});await p.addInitScript(()=>{window.__copied=null;Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.__copied=s}});});p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+'/setup/index.html#'+env+'/'+id);const button=p.locator('[data-copy-config]');check(width+env+' config copy enabled',await button.isEnabled());await button.click();const json=JSON.parse(await p.evaluate(()=>__copied));
  assert.deepEqual(Object.keys(json.mcpServers),['atlassian']);const server=json.mcpServers.atlassian;check(width+env+' exact server and args',server.command==='uvx'&&JSON.stringify(server.args)==='["mcp-atlassian"]');check(width+env+' readonly is string true',server.env.READ_ONLY_MODE==='true');
  check(width+env+' no private URL or token',!/^https?:/.test(server.env.CONFLUENCE_URL)&&!/[\[\]]/.test(server.env.CONFLUENCE_PERSONAL_TOKEN));check(width+env+' no config overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.close();
 }
 for(const width of [1366,390,320]){const p=await browser.newPage({viewport:{width,height:900}});await p.goto(origin+'/setup/index.html#WC/W1');check(width+'WC readonly line preserved',(await p.locator('main').innerText()).includes('\"READ_ONLY_MODE\": \"true\"'));check(width+'WC no duplicate installation config',await p.locator('[data-copy-config]').count()===0);await p.close();}
 check('no runtime errors',!errors.length);check('no broken requests',!bad.length);check('no external requests',!external.length);console.log(JSON.stringify({checks,errors,bad,external}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
