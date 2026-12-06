// Step frame (lead 12/5 23:08) + shared quiz, learner text v2.1, Operator #40 notes.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');const course=JSON.parse(fs.readFileSync(path.join(root,'participant/index.html'),'utf8').match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);let checks=0;const check=(n,v,x)=>{assert.ok(v,n+(x?' '+JSON.stringify(x):''));checks++;};
(async()=>{const server=http.createServer((q,r)=>{try{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const b=fs.readFileSync(path.join(root,p));r.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'}[path.extname(p)]||'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const o='http://127.0.0.1:'+server.address().port+'/participant/';
 const b=await chromium.launch({channel:'chrome'});const errors=[];
 try{
  for(const [os,tool] of [['Mac','Claude'],['Windows','ChatGPT']]){
   const p=await b.newPage({viewport:{width:1280,height:900}});p.on('pageerror',e=>errors.push(e.message));
   const go=async r=>{await p.goto(o+'?os='+os+'&tool='+tool+'#'+r);await p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,r);};
   for(const id of ['prepare','step1','step2','step3','step4','finish']){
    const st=course.steps.find(x=>x.id===id),first=['prepare','overview','build','verify','wrap'].find(k=>(st.sections[k]||[]).length);
    await go(id+'/'+first+'/0');const top=await p.locator('.frame-top').innerText();
    check(tool+' '+id+' top frame: order, keep; no outcome list (lead 19:10)',!top.includes('이 Step을 마치면')&&top.includes('순서')&&top.includes('알아 두기'));
    // Lead 12/6 18:39: Ryan's speech lines are removed from the page (top and bottom frames); his picture and the situation paragraph stay.
    check(tool+' '+id+' no Ryan speech line',await p.locator('.frame-thought,.frame-story').count()===0&&!(await p.locator('main').innerText()).includes('라이언 “'));
    const before=await p.locator('.frame-top').evaluate(e=>e.compareDocumentPosition(document.querySelector('main .screen-heading'))&Node.DOCUMENT_POSITION_FOLLOWING);check(id+' frame before the first screen title',!!before);
   }
   await go('step3/prepare/0');const t3=await p.locator('.frame-tool').innerText();check(tool+' Step 3 shows only its tool line',tool==='Claude'?t3.includes('올리지 않고 연결')&&!t3.includes('실습 폴더'):t3.includes('실습 폴더의 원본 파일')&&!t3.includes('올리지 않고'));
   // 4-option quiz on Step 2
   // Lead 12/6 00:19: quizzes only on Step 1 (guess-finding) and 마무리.
   for(const id of ['prepare','step2','step3','step4']){const st=course.steps.find(x=>x.id===id),last=['wrap','verify','build','overview','prepare'].find(k=>(st.sections[k]||[]).length);await go(id+'/'+last+'/'+(st.sections[last].length-1));check(id+' has no quiz, keeps the reflection',await p.locator('.quiz').count()===0&&(await p.locator('.frame-bottom').innerText()).includes('되돌아보기'));}
   await go('finish/wrap/0');const q=p.locator('#quiz-finish');check('마무리 quiz has four options',await q.locator('[data-option]').count()===4);check('answer hidden first',await q.locator('.quiz-result').isHidden());
   await q.locator('[data-option="0"]').click();check('wrong pick marks the right answer',await q.locator('[data-option="1"].is-answer').count()===1&&await q.locator('[data-option="0"].is-picked').count()===1&&(await q.locator('.quiz-result').innerText()).includes('정답 2'));
   // Step 1 guess-finding quiz
   await go('step1/wrap/0');const z=p.locator('#quiz-step1');check('Step 1 quiz shows A only first',await z.locator('.quiz-reveal').isHidden()&&await z.locator('.quiz-spot').count()===8);
   await z.locator('.quiz-spot[data-correct]').click();check('Step 1 correct cell reveals B and the line',(await z.locator('.quiz-verdict').innerText())==='맞아요.'&&await z.locator('.quiz-reveal').isVisible()&&(await z.innerText()).includes('분명히 부탁하면 추측을 줄일 수 있어요. 결과는 내가 확인해요.'));
   check('Step 1 quiz label and why fold',(await z.innerText()).includes('실제 결과 예시(Opus 5.5 · 같은 메모, 새 대화)')&&await z.locator('details.quiz-why').count()===1);
   check('Step 1 prompt guide fold',await p.locator('details.prompt-guide').count()===1);
   await go('finish/wrap/0');check('finish one-page summary',(await p.locator('.one-page').innerText()).includes('보내기 전에'));
   await p.close();
  }
  {const q=await b.newPage({viewport:{width:1100,height:900}});await q.goto(o+'?os=Mac&tool=Claude#step1/wrap/0');await q.waitForSelector('#quiz-step1');await q.locator('#quiz-step1 .quiz-spot[data-correct]').click();const ws=await q.locator('#quiz-step1 .quiz-pair img').evaluateAll(a=>a.map(i=>Math.round(i.getBoundingClientRect().width)));check('1100: A and B stack at full width',ws.length===2&&ws.every(w=>w>=500),ws);await q.close();}
  const p=await b.newPage({viewport:{width:390,height:844}});await p.goto(o+'?os=Windows&tool=Claude#step2/prepare/0');await p.waitForSelector('main h1');
  check('390 shows the story-list link',await p.locator('.phase-row .list-link').isVisible()&&(await p.locator('.phase-row .list-link').innerText()).includes('실습 단계 목록'));
  await p.goto(o+'?os=Windows&tool=Claude#overview');await p.waitForSelector('.hub .cards');
  // Lead 12/6 18:03: the left menu shows step names only, in the original order (준비, 01~04, 끝); optional status lives in Step 3 itself, the hub card and the plan legend.
  {const q=await b.newPage({viewport:{width:1280,height:900}});await q.goto(o+'?os=Mac&tool=Claude#step2/prepare/0');await q.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step2/prepare/0');const nums=await q.locator('.pane-toc .toc-num').allInnerTexts(),titles=await q.locator('.pane-toc .toc-title').allInnerTexts();check('menu original order, no tags',JSON.stringify(nums)===JSON.stringify(['준비','01','02','03','04','끝'])&&await q.locator('.pane-toc .toc-tag').count()===0&&titles.every(t=>!/필수|권장|선택|제출/.test(t)),{nums,titles});
   const dots=await q.locator('.stepper .dot').allInnerTexts();check('top stepper original order',JSON.stringify(dots)===JSON.stringify(['준비','1','2','3','4','끝']),dots);
   const html=fs.readFileSync(path.join(root,'participant/assets/participant.js'),'utf8');check('hub environment hint removed (lead 18:00)',!html.includes('카드를 누르면 먼저 사용 중인 운영체제와 AI 도구를 고르고'));
   await q.goto(o+'?os=Mac&tool=Claude#step2/wrap/0');await q.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step2/wrap/0');
   check('Step 2 end offers skipping Step 3',(await q.locator('main').innerText()).includes('오늘은 건너뛰고 Step 4로 가도 돼요')&&await q.locator('main a[href="#step4/prepare/0"]').count()>=1);
   await q.locator('#next').click();await q.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step3/prepare/0');checks++; /* paging keeps the original order: Step 2 -> Step 3 */
   check('Step 3 opening offers skip to Step 4',await q.locator('main a[href="#step4/prepare/0"]').filter({hasText:'건너뛰고 Step 4로'}).count()===1&&(await q.locator('main').innerText()).includes('더 배우기'));
   await q.close();}
  // Lead 12/6 18:00: the page footer is removed. Progress ≠ submission stays on every screen check and on the finish screen.
  {const src=fs.readFileSync(path.join(__dirname,'../docs/participant/index.html'),'utf8')+fs.readFileSync(path.join(__dirname,'../docs/participant/assets/participant.js'),'utf8');check('footer removed, progress-is-not-submission kept',await p.locator('.site-footer').count()===0&&src.includes('<small>진도 확인용이에요.</small>')&&src.includes('이 페이지의 진도 체크는 제출로 기록되지 않아요.'));}
  check('Step 3 card text',(await p.locator('.card[data-story=step3] .description').innerText())==='원본 자료를 연결해 읽고 맞는지 확인해요. 더 배우기예요.');
  // 12/6 18:03~04 (lead): optional status is not shown in order or tags — no hub card tags, original card order; Step 3 says it in its own opening and the plan legend.
  check('hub cards have no tags',await p.locator('.card[data-story] .tag').count()===0);
  check('hub card order original',JSON.stringify(await p.locator('.card[data-story]').evaluateAll(a=>a.map(x=>x.dataset.story)))===JSON.stringify(['prepare','step1','step2','step3','step4','finish']));
  check('first screen course intro',(await p.locator('.hub .about').innerText()).includes('이 과정을 마치면'));
  check('AI app lines: chat first, then Claude Code·Codex, CLI not covered',(await p.locator('.hub .about .about-app').innerText()).includes('이번 과정은 여기에 집중해요.')&&(await p.locator('.hub .about .about-app > p').count())===3);
  check('tool table starts folded',!(await p.locator('.about-fold').evaluate(e=>e.open))&&await p.locator('.about-fold tbody tr').count()===3);
  check('no internal review label on the page',!(await p.locator('body').innerText()).includes('확인 필요 — Cowork'));
  {await p.setViewportSize({width:390,height:844});await p.locator('.about-fold summary').click();const o390=await p.evaluate(()=>({page:document.documentElement.scrollWidth<=innerWidth,cards:getComputedStyle(document.querySelector('.about-table tbody tr')).display==='block',label:getComputedStyle(document.querySelector('.about-table td'),'::before').content}));check('390: tool table becomes cards with tool labels, no page overflow',o390.page&&o390.cards&&o390.label.includes('Claude'),o390);await p.setViewportSize({width:1280,height:900});}
  check('no clock character in the page font path',!(await p.content()).includes('⏱'));
  // 12/6 16:39 (lead): the hands-on submission is the Step 2 screen for everyone, so the leading "설치를 못 했다면" clause is dropped.
  check('15:00 notice renders bold, no raw asterisks',(await p.locator('.today-schedule .frame-notice strong').innerText())==='Step 2 체크리스트 화면을 한 장 캡처하세요.'&&!(await p.locator('.today-schedule .frame-notice').innerText()).includes('**'));
  check('schedule starts with the 15:00 capture line',(await p.locator('.today-schedule .frame-notice').innerText()).startsWith('15:00 개별 실습 시간에 Step 2 체크리스트 화면을 한 장 캡처하세요.'));
  check('no runtime errors',errors.length===0);console.log(JSON.stringify({checks,errors}));
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
