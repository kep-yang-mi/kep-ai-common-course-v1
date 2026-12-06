// Prepare screens: new-project wording, per-environment menu location, file preview dialog,
// menu chips, compact phase bar and vertical space (12/4 lead requests).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let checks=0;const errors=[],external=[],metrics={};
const check=(name,v)=>{assert.ok(v,name);checks++;};
(async()=>{
 const server=http.createServer((req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://local').pathname);if(p.endsWith('/'))p+='index.html';const body=fs.readFileSync(path.join(root,p));res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript':p.endsWith('.txt')?'text/plain; charset=utf-8':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome',headless:true});
 for(const [os,tool]of [['Windows','Claude'],['Mac','Claude'],['Windows','ChatGPT'],['Mac','ChatGPT']]){
  const ctx=await browser.newContext({viewport:{width:1280,height:800}});
  await ctx.addInitScript(()=>{window.__copied=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__copied.push(t);}},configurable:true});});
  ctx.setDefaultTimeout(10000);const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url());});
  const go=async route=>{await p.goto(origin+'/participant/?os='+os+'&tool='+tool+'#'+route);await p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,route);};
  const tag=os+' '+tool;
  // 12/4 (lead 17:34–17:37): prepare is one page — goal, ① app, ② account, ③ create project, ④ files, 4 checks.
  await go('prepare/prepare/0');const text=await p.locator('main').innerText();
  check(tag+' everyone creates a new project',!/프로젝트가 없으면|이미 있다면|같은 이름의 프로젝트|있으면 그 프로젝트/.test(text));
  check(tag+' no path row or facilitator chip',await p.locator('.progress-meta,.mode-time').count()===0&&!text.includes('진행자와 함께'));
  check(tag+' no sub-tab bar on prepare',!(await p.locator('.phase-nav').isVisible()));
  check(tag+' goal first',(await p.locator('.prep-goal').innerText()).startsWith('회사 계정으로 로그인하고, 공통과정 프로젝트를 만들고, 실습 파일을 받아요.'));
  check(tag+' four sections in order',JSON.stringify(await p.locator('.prep-sec h2').allInnerTexts())===JSON.stringify(['① 앱 준비','② 회사 계정 확인','③ 공통과정 프로젝트 생성하기','④ 실습 파일','Step 3 더 배우기(선택)']));
  const sec=async id=>p.locator('#'+id).innerText();
  const app=await sec('prep-app');check(tag+' app prep per tool',tool==='Claude'?app.includes('Claude 데스크톱 앱을 설치하고 열어요')&&app.includes('최신 버전'):app.includes('ChatGPT 데스크톱 앱이 필요해요')&&await p.locator('#prep-app a[href="https://chatgpt.com/download/"]').count()===1);
  // 12/6 16:34: Codex and wiki connection are Step 3 더 배우기(선택) — out of the required items, shown in their own optional section.
  {const req=(await p.locator('.prep-sec:not(#prep-step3):not(#prep-files)').allInnerTexts()).join('\n'),opt=await sec('prep-step3');check(tag+' required prep has no Codex·wiki·uvx',!/Codex|위키|uvx|MCP/.test(req),req);check(tag+' optional Step 3 prep explains scope and separate session',opt.includes('이번 과정 범위 밖')&&(tool==='Claude'?opt.includes('위키 연결')&&opt.includes('별도 세션')&&opt.includes('아지트 공지'):opt.includes('Codex')&&!/위키|MCP/.test(opt)));}
  check(tag+' app prep links the setup guide',(await p.locator('#prep-app .prep-link a').getAttribute('href')).startsWith('../setup/index.html#'));
  const acc=await sec('prep-account');check(tag+' account check',tool==='Claude'?acc.includes('회사 워크스페이스(Team · Standard 시트)')/* D8 12/6 */:acc.includes('워크스페이스'));
  const proj=await sec('prep-project');
  check(tag+' project location per environment',tool==='Claude'?proj.includes('마우스를 올리면')&&proj.includes('컨텍스트 추가는 건너뛰어요')&&proj.includes('비공개')&&proj.includes('사이드바 열기')===(os==='Windows'):proj.includes('＋ 만들기')&&/* QA 12/6 D3: only what the capture shows */proj.includes('기본 메모리는 그대로')&&proj.includes('프로젝트 만들기')&&!proj.includes('소스 폴더')&&proj.includes('다운로드·문서 폴더를 통째로 연결하지 않아요'));
  check(tag+' project menu chips',await p.locator('#prep-project .menu-chip').count()>=2);
  check(tag+' four checks',await p.locator('#prep-check input').count()===4);
  for(const [old,anchor]of [['prepare/build/1','prep-project'],['prepare/verify/0','prep-check'],['prepare/overview/0','']]){await p.goto(origin+'/participant/?os='+os+'&tool='+tool+'#'+old);await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='prepare/prepare/0'&&location.hash==='#prepare/prepare/0');await p.waitForTimeout(100);check(tag+' old route '+old+' opens the page',anchor?await p.locator('#'+anchor).evaluate(e=>{const t=e.getBoundingClientRect().top;return t>=-5&&t<innerHeight-120;})&&await p.evaluate(()=>scrollY)>0:await p.evaluate(()=>scrollY)===0);}
  // file preview
  await go('prepare/prepare/0');
  check(tag+' files table header and two buttons',(await p.locator('.resource-table thead').innerText()).includes('파일 받기')&&await p.locator('.resource-table tbody tr').first().locator('button').count()===2&&await p.locator('.resource-table a,.resource-table [data-resource-copy]').count()===0);
  const row=p.locator('.resource-table tbody tr').first();const name=(await row.locator('th').innerText()).trim();
  const cell=await row.locator('td').first().evaluate(e=>getComputedStyle(e).verticalAlign);check(tag+' cells centred',cell==='middle');
  const btns=await row.locator('.resource-actions button').evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect()));check(tag+' buttons one line same height 8px gap',btns.length===2&&Math.abs(btns[0].top-btns[1].top)<1&&Math.abs(btns[0].height-btns[1].height)<1&&Math.round(btns[1].left-btns[0].right)===8);
  await row.scrollIntoViewIfNeeded();const before={url:p.url(),y:await p.evaluate(()=>scrollY)};
  await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');
  check(tag+' preview shows file',(await p.locator('#file-preview-title').innerText())===name&&(await p.locator('#file-preview-text').textContent())===fs.readFileSync(path.join(root,'participant/practice',name),'utf8'));
  await p.locator('#preview-copy').click();check(tag+' preview copy',(await p.evaluate(()=>__copied.at(-1)))===fs.readFileSync(path.join(root,'participant/practice',name),'utf8'));
  await p.locator('#preview-close').click();check(tag+' close keeps page, scroll and focus',p.url()===before.url&&await p.evaluate(()=>scrollY)===before.y&&await row.locator('[data-preview]').evaluate(e=>document.activeElement===e)&&!(await p.locator('#file-preview').evaluate(d=>d.open)));
  await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');await p.mouse.click(5,5);check(tag+' outside click closes',!(await p.locator('#file-preview').evaluate(d=>d.open)));
  await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');await p.keyboard.press('Escape');check(tag+' Escape closes',!(await p.locator('#file-preview').evaluate(d=>d.open))&&new URL(p.url()).searchParams.get('os')===os&&new URL(p.url()).searchParams.get('tool')===tool);
  // 12/4 Operator: browser Back with the preview open closes the preview.
  await go('prepare/prepare/0');await go('step1/prepare/0');await p.locator('[data-step-preview]').first().click();await p.waitForSelector('#file-preview[open]');await p.goBack();await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='prepare/prepare/0');check(tag+' back closes preview',!(await p.locator('#file-preview').evaluate(d=>d.open)));
  // done state in phase bar
  await go('step1/prepare/0');await p.locator('.confirm input').check();await go('step1/overview/0');check(tag+' completed phase shows check',(await p.locator('.phase-nav a').first().getAttribute('class')).includes('done')&&(await p.locator('.phase-nav a').first().innerText()).includes('✓'));
  // 12/6: at 1024px and wider the contents column lists the phases instead of the phase bar.
  check(tag+' desktop contents column lists phases',await p.locator('.toc-phases a').first().isVisible()&&!(await p.locator('.phase-nav').isVisible()));
  // menu chips never inside copy boxes
  if(tool==='Claude'){await go('step2/build/1');/* lead 12/6 10:29: Claude opens instructions from 「지침」 「추가」 on the project screen (no menu path) */check(tag+' Step 2 instruction entry',(await p.locator('.screen-instruction').innerText()).includes('공통과정 프로젝트 화면 오른쪽의 「지침」 옆 「추가」를 눌러요.')&&!(await p.locator('main').innerText()).includes('메모리 › 프로젝트 지침'));}
  for(const route of ['step2/build/2','step2/build/4']){await go(route);check(tag+' no chips inside copy boxes '+route,await p.locator('.copybox .menu-chip,pre .menu-chip').count()===0);}
  // files used by this Step (lead 17:00) and per-file descriptions (lead 17:30)
  await go('step1/prepare/0');check(tag+' Step 1 files row',(await p.locator('.step-files').innerText()).includes('step1-meeting-memo.txt'));
  await p.locator('[data-step-preview]').first().click();await p.waitForSelector('#file-preview[open]');check(tag+' Step 1 file preview',(await p.locator('#file-preview-text').textContent())===fs.readFileSync(path.join(root,'participant/practice/step1-meeting-memo.txt'),'utf8'));await p.keyboard.press('Escape');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('[data-step-download]').first().click()]);check(tag+' Step 1 file download',dl.suggestedFilename()==='step1-meeting-memo.txt');
  await go('prepare/prepare/0');check(tag+' prepare keeps the table only',await p.locator('.step-files').count()===0);
  const desc=await p.locator('.resource-table tbody td:nth-child(3)').allInnerTexts();check(tag+' per-file descriptions',desc.length>0&&desc.every(t=>t&&!/^모두 가상 자료예요|^실습용 가상 자료예요/.test(t))&&desc.some(t=>t.includes('고객지원 3팀 주간회의 메모')));
  // vertical space
  for(const route of ['prepare/prepare/0','step1/build/0','step3/prepare/0']){await go(route);const m=await p.evaluate(()=>({frame:document.querySelector('.frame-top')?Math.round(document.querySelector('.frame-top').getBoundingClientRect().top):null,h1:Math.round(document.querySelector('main h1').getBoundingClientRect().top),next:Math.round(document.getElementById('next').getBoundingClientRect().bottom)}));metrics[tag+' '+route]=m;check(tag+' heading near top '+route,m.h1<=261||(m.frame!==null&&m.frame<=261));}
  await ctx.close();
 }
 const m=await browser.newPage({viewport:{width:390,height:844}});await m.goto(origin+'/participant/?os=Windows&tool=Claude#step1/overview/0');await m.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step1/overview/0');
 const mob=await m.evaluate(()=>({h1:Math.round(document.querySelector('main h1').getBoundingClientRect().top),scroll:document.documentElement.scrollWidth,tab:Math.round(document.querySelector('.phase-nav a').getBoundingClientRect().height)}));metrics['mobile 390 step1/overview/0']=mob;
 check('mobile no overflow',mob.scroll<=390);check('mobile tabs keep 44px touch',mob.tab>=44);check('mobile current label only',await m.evaluate(()=>{const w=e=>e.getBoundingClientRect().width;return w(document.querySelector('.phase-nav a[aria-current] .pn-label'))>20&&[...document.querySelectorAll('.phase-nav a:not([aria-current]) .pn-label')].every(e=>w(e)<=1);}));
 await m.goto(origin+'/participant/?os=Windows&tool=Claude#prepare/prepare/0');await m.waitForFunction(()=>document.querySelector('main')?.dataset.route==='prepare/prepare/0');
 const r=m.locator('.resource-table tbody tr').first();for(const sel of ['[data-preview]','[data-download]'])check('mobile 44px '+sel,(await r.locator(sel).evaluate(e=>e.getBoundingClientRect().height))>=44);
 await r.locator('[data-preview]').click();await m.waitForSelector('#file-preview[open]');check('mobile preview fits',await m.locator('#file-preview').evaluate(d=>{const b=d.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth;}));
 check('no runtime errors',errors.length===0&&external.length===0);
 console.log(JSON.stringify({checks,metrics,errors,external}));
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
