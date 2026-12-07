const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const docs=path.resolve(__dirname,'../docs'),html=fs.readFileSync(path.join(docs,'participant/index.html'),'utf8');
const course=JSON.parse(html.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const out=process.env.QA_EVIDENCE||fs.mkdtempSync(path.join(require('os').tmpdir(),'participant-qa-'));fs.mkdirSync(out,{recursive:true});
const report={checks:0,failed:[],screens:0,errors:[],bad:[],external:[]};
const check=(name,ok)=>{report.checks++;if(!ok)report.failed.push(name);};
(async()=>{
 const server=http.createServer((req,res)=>{try{let name=decodeURIComponent(new URL(req.url,'http://local').pathname);if(name.endsWith('/'))name+='index.html';const f=path.resolve(docs,'.'+name);if(!f.startsWith(docs+path.sep))throw Error('path');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of (process.env.QA_BASELINE?[320]:[1366,390,320]))for(const os of (process.env.QA_BASELINE?['Mac']:['Windows','Mac']))for(const tool of (process.env.QA_BASELINE?['Claude']:['Claude','ChatGPT'])){
   const tag=width+' '+os+' '+tool,ctx=await browser.newContext({viewport:{width,height:900},acceptDownloads:true,reducedMotion:'reduce'});
   await ctx.addInitScript(()=>{window.__copies=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.__copies.push(t)}});for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{get(){throw Error('storage forbidden');}});});
   const p=await ctx.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)report.bad.push(r.url());});p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))report.external.push(r.url());});
   await p.goto(origin+'/participant/#welcome');await p.locator('[data-choice='+os+']').click();await p.locator('[data-choice='+tool+']').click();await p.locator('#enter').click();await p.waitForSelector('.hub .cards');
   check(tag+' selection URL',new URL(p.url()).searchParams.get('os')===os&&new URL(p.url()).searchParams.get('tool')===tool);
   check(tag+' header has no operational button',await p.locator('header [data-personal]').count()===0);
   const go=async r=>{await p.evaluate(r=>CourseTutorial.go(r),r);await p.waitForFunction(r=>document.querySelector('main').dataset.route===r,r);};
   const routes=[];for(const step of course.steps)for(const phase of ['prepare','overview','build','verify','wrap']){const list=((step.sectionsByTool?.[tool]||step.sections)[phase]||[]).filter(s=>!s.tools||s.tools.includes(tool));for(let i=0;i<list.length;i++)routes.push(step.id+'/'+phase+'/'+i);}
   for(const route of routes){await go(route);report.screens++;
    const scan=await p.locator('main').evaluate(el=>{const c=el.cloneNode(true);c.querySelectorAll('.quiz').forEach(q=>q.remove());/* Step quizzes (lead 12/5) are allowed */c.querySelectorAll('.copybox pre').forEach(pre=>{if(pre.textContent.includes('[가상 회의 메모'))pre.remove();});return {text:c.textContent,broken:[...c.querySelectorAll('.screen-heading p,.copy-head span,.criterion p,.learn p,.diagnosis-body p,.prose p,.prose li,.validation label')].map(e=>e.textContent).filter(s=>/(?:→|려면)\s*$/.test(s))};});
    // '후보 3개' is the practice memo's content (Step 2 B안 result example), not a draft marker.
    check(tag+' draft copy '+route,!/\(확인 중\)|임시|후보(?! 3개)|확인이 필요해요|메뉴 이름(?:과 제공 여부)?는 실제 화면 확인/.test(scan.text));check(tag+' complete sentences '+route,scan.broken.length===0&&!/—\s*로(?=\s|[.,]|$)|``|\.txt\s+\)|—\s*진행자 확인\s*\)/.test(scan.text));
    check(tag+' no menu capture placeholder '+route,!/\[메뉴\s*:/.test(scan.text));
    check(tag+' no retired diagnostic quiz '+route,!/진단\s*퀴즈|10문항/.test(scan.text)&&((route.startsWith('step4/')||route==='finish/build/0'||route==='prepare/prepare/0')||!/퀴즈/.test(scan.text)));
    check(tag+' no overflow '+route,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(route==='step4/build/2'||route==='step4/verify/0')check(tag+' selected tool body '+route,!(await p.locator('.screen-instruction').innerText()).includes(tool==='Claude'?'ChatGPT':'Claude'));
    if(route==='step4/build/0')check(tag+' public sample label',(await p.locator('.screen-heading').innerText()).includes('공개 글 예시'));
    if(route==='step3/wrap/0')check(tag+' Step 3 closes toward Step 4 without time',(await p.locator('.prose').innerText())==='다음은 Step 4예요. 큰 일을 단계로 나눠 맡겨요.'); /* 12/6 16:39: Step 4 is no longer optional (timetable B) */
    if(route==='finish/verify/0')check(tag+' completion button',(await p.locator('[data-personal=progress]').innerText())==='제출 내역 확인 방법');
    if(width===320&&['prepare/prepare/0','finish/build/0'].includes(route)){
     check(tag+' card table '+route,await p.locator('.table-scroll').evaluate(e=>e.scrollWidth<=e.clientWidth&&e.scrollLeft===0));
     const row=p.locator('.help-table tbody tr').first();await row.scrollIntoViewIfNeeded();
     for(const sel of ['[data-preview]','[data-download]']){
      const el=row.locator(sel);await el.scrollIntoViewIfNeeded();check(tag+' action in viewport '+route+sel,await el.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.width>0&&r.height>=44;}));
     }
     const before=p.url();await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');check(tag+' previews file '+route,(await p.locator('#file-preview-text').textContent()).length>0);
     await p.locator('#preview-copy').click();check(tag+' copies file '+route,await p.evaluate(()=>__copies.at(-1)?.length>0));
     await p.locator('#preview-close').click();check(tag+' preview closes on same page '+route,p.url()===before&&!(await p.locator('#file-preview').evaluate(d=>d.open)));
     const [download]=await Promise.all([p.waitForEvent('download'),row.locator('[data-download]').click()]);check(tag+' downloads file '+route,(await download.failure())===null);
     await p.screenshot({path:path.join(out,os+'-'+tool+'-'+route.replaceAll('/','-')+'.png'),fullPage:true});
    }
   }
   if(process.env.QA_BASELINE){await ctx.close();continue;}
   for(const route of ['step2/build/2','finish/verify/0']){await go(route);await p.locator('.confirm input').check();await p.reload();check(tag+' reload preserves environment '+route,await p.locator('.phase-nav').count()===1&&await p.locator('#os').inputValue()===os&&await p.locator('#tool').inputValue()===tool&&new URL(p.url()).hash==='#'+route);check(tag+' reload resets checks '+route,!await p.locator('.confirm input').isChecked()&&await p.evaluate(()=>Object.values(CourseTutorial.state().checks).every(x=>x.length===0)));}
   await p.goto(origin+'/participant/?os='+os+'&tool='+tool+'#step4/build/2');check(tag+' shared link preserves environment',await p.locator('.phase-nav').count()===1&&await p.locator('#tool').inputValue()===tool);
   /* 12/7: the first-screen guide is removed; the submission-history dialog opens from the finish checklist */await go('finish/verify/0');await p.locator('main [data-personal=progress]').click();check(tag+' submission dialog title',await p.locator('#personal-title').innerText()==='제출 내역 확인 방법'&&(await p.locator('#personal-note').innerText()).includes('[내 진행 보기]')&&(await p.locator('#personal-note').innerText()).includes('AI 공통과정 오늘 수고하셨어요'));await p.locator('#close-personal').click();
   await go('finish/build/0');await p.locator('[data-personal=mission]').click();check(tag+' mission dialog title',await p.locator('#personal-title').innerText()==='제출 경로 안내'&&(await p.locator('#personal-note').innerText()).includes('[미션 제출]')&&(await p.locator('#personal-note').innerText()).includes('‘AI 공통과정’으로 검색'));await p.locator('#close-personal').click();
   await p.goto(origin+'/participant/?setup='+(os==='Mac'?'M':'W')+(tool==='Claude'?'C':'G')+'#step3/build/0');check(tag+' guidebook compatibility',await p.locator('.phase-nav').count()===1&&await p.locator('#os').inputValue()===os&&await p.locator('#tool').inputValue()===tool&&new URL(p.url()).searchParams.get('os')===os&&new URL(p.url()).searchParams.get('tool')===tool);
   await p.locator('#tool').selectOption(tool==='Claude'?'ChatGPT':'Claude');check(tag+' changed tool URL',new URL(p.url()).searchParams.get('tool')!==tool);
   await p.locator('#os').selectOption(os==='Mac'?'Windows':'Mac');check(tag+' changed OS URL',new URL(p.url()).searchParams.get('os')!==os);
   await go('welcome');await p.locator('#reset-environment').click();check(tag+' reset clears environment URL',!new URL(p.url()).searchParams.has('os')&&!new URL(p.url()).searchParams.has('tool')&&await p.locator('[data-choice=Windows]').count()===1);
   await p.goto(origin+'/participant/?os=invalid&tool=invalid#step4/build/2');check(tag+' invalid query stays welcome',await p.locator('[data-choice=Windows]').count()===1);
   await ctx.close();
  }
  check('no errors',report.errors.length===0);check('no broken requests',report.bad.length===0);check('no external requests',report.external.length===0);
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(report.failed.length)process.exitCode=1;
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
