const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
const root=path.resolve(__dirname,'../docs/participant'),out=process.env.PARTICIPANT_EVIDENCE||fs.mkdtempSync(path.join(require('os').tmpdir(),'participant-v21-'));
fs.mkdirSync(out,{recursive:true});const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const data=JSON.parse(html.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const forbidden=/위키|컨플루언스|confluence|atlassian|MCP/i,rows=[],errors=[],external=[];
let count=0;const check=(name,condition)=>{assert.ok(condition,name);count++;};
(async()=>{const server=http.createServer((req,res)=>{try{const f=path.join(root,decodeURIComponent(new URL(req.url,'http://local').pathname));res.setHeader('Content-Type',path.extname(f)==='.html'?'text/html; charset=utf-8':path.extname(f)==='.css'?'text/css':path.extname(f)==='.woff2'?'font/woff2':'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});try{
 for(const [os,width,height]of[['Windows',1366,900],['Mac',390,844]]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))external.push(r.url());});
  await p.goto(origin+'/index.html#welcome');await p.locator('[data-choice='+os+']').click();await p.locator('[data-choice=ChatGPT]').click();await p.locator('#enter').click();await p.waitForSelector('.hub .cards');
  check(os+' overview removes wiki',!forbidden.test(await p.locator('main').evaluate(m=>{const c=m.cloneNode(true);c.querySelector('.about')?.remove();return c.textContent;})));/* 12/7 (lead): the learning items list names 'MCP 연결 (선택)' in every environment; the rest of the screen still has no wiki/MCP */check(os+' learning items: only the MCP item mentions MCP',(await p.locator('.about').textContent()).match(/MCP/g)?.length===1);
  // 12/6: the first screen shows story cards; the exact Step title moved to the contents column.
  await p.goto(origin+'/index.html?os='+os+'&tool=ChatGPT#step4/prepare/0');await p.waitForSelector('main h1');check(os+' exact Step4 name',(await p.locator('main').textContent()).includes('공개 자료로 카카오클라우드 자격증 공부하기'));await p.goto(origin+'/index.html?os='+os+'&tool=ChatGPT#overview');await p.waitForSelector('.hub .cards');
  // 12/4 (lead 17:35): prepare is one page, so 7 prepare screens became 1 (53 -> 47).
  await p.locator('.hub .card').first().click();await p.waitForSelector('main h1');let seen=0,step3=[];
  while(true){await p.waitForFunction(()=>document.getElementById('main').dataset.route===location.hash.slice(1));const r=await p.evaluate(()=>location.hash.slice(1));if(r==='overview')break;
   const info=await p.evaluate(()=>({route:location.hash.slice(1),text:document.querySelector('main').textContent,focused:document.activeElement.tagName,width:innerWidth,scroll:document.documentElement.scrollWidth}));
   // 12/4 lead wash: the finish lesson names the wiki as a general example of connected tools; setup terms stay out.
   if(!r.startsWith('step1/'))check(os+' no tool-specific wiki lesson even in collapsed content '+r,!(['finish/overview/0','finish/build/0'].includes(r)?/컨플루언스|confluence|atlassian/i:forbidden).test(info.text.replace('위키를 찾아 옮겨 붙이다 보니, 정작 일을 시작하기도 전에 지쳤어요.','').replace('옮겨 붙이지 말고 원본을 읽게 해요. 위키 권한은 읽기만.','').replace('요청 내용을 확인해요. Claude는 위키를 찾고 읽는 권한만 허용해요. ChatGPT는 파일 수정 요청을 거절해요.',''))); // 12/6: confirmed learner text (Ryan's Step 3 situation, one-page item 4) mentions 위키 for both tools — listed as a conflict in the PR
   check(os+' no overflow '+r,info.scroll<=width);check(os+' focused heading '+r,info.focused==='H1');
   rows.push({os,route:r,width,scroll:info.scroll,checkedForWiki:!r.startsWith('step1/')});seen++;
   if(r.startsWith('step3/'))step3.push(r);
   /* v2.3 (lead 12/6 00:23): no install — folder, then the comparison request */if(r==='step3/build/0')check(os+' folder step comes first',(await p.locator('h1').innerText()).includes('실습 폴더'));
   if(r==='step3/prepare/0')check(os+' Codex notice without install '+r,(await p.locator('main').textContent()).includes('Codex가 열리지 않거나 “Disabled by admin”이 뜨면 우회하지 말고 진행자에게 알려 주세요.')/* v2.3: no install */);
   if(r==='step3/build/1')check(os+' comparison request without install',(await p.locator('h1').innerText()).includes('대조')&&await p.locator('a[href*="../setup/index.html"]').count()===0);
   if(r==='step3/verify/0'){check(os+' experiment correct totals',info.text.includes('329,000')&&info.text.includes('83,000')&&info.text.includes('32,000'));check(os+' three source-check diagnoses',await p.locator('.diagnostics details').count()===3);}
   if(os==='Windows'&&r==='step3/overview/0')await p.screenshot({path:path.join(out,'WG-step3-effects-1366.png'),fullPage:true});
   if(os==='Mac'&&r==='step3/prepare/0'){check('MG Codex screen has no install-guide link (v2.3)',await p.locator('a[href*="../setup/index.html"]').count()===0);await p.screenshot({path:path.join(out,'MG-step3-setup-link-390.png'),fullPage:true});}
   await p.locator('#next').click();await p.waitForTimeout(15);if(seen>90)throw Error('navigation did not end');
  }
  check(os+' traverses 44 screens including normal-work and skill checks',seen===44);check(os+' Step3 has 6 screens',step3.length===6);
  const s3=step3.filter(r=>r.startsWith('step3/build/'));check(os+' folder precedes request',s3.join(',')==='step3/build/0,step3/build/1');
  await p.close();
 }
 const p=await browser.newPage({viewport:{width:320,height:640}});await p.goto(origin+'/index.html#welcome');await p.locator('[data-choice=Windows]').click();await p.locator('[data-choice=ChatGPT]').click();await p.locator('#enter').click();await p.waitForSelector('.hub .cards');
 for(const r of ['overview','step3/prepare/0','step3/overview/0','step3/build/1','step3/verify/3','step4/prepare/0']){await p.evaluate(r=>CourseTutorial.go(r),r);await p.waitForFunction(r=>document.getElementById('main').dataset.route===r,r);check('320 overflow '+r,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));check('320 no wiki '+r,!forbidden.test((await p.locator('main').evaluate(m=>{const c=m.cloneNode(true);c.querySelector('.about')?.remove();return c.textContent;}))/* 12/7: the lead's learning items name MCP in every environment */.replace('위키를 찾아 옮겨 붙이다 보니, 정작 일을 시작하기도 전에 지쳤어요.','').replace('요청 내용을 확인해요. Claude는 위키를 찾고 읽는 권한만 허용해요. ChatGPT는 파일 수정 요청을 거절해요.','')));}
 await p.locator('#tool').selectOption('Claude');await p.evaluate(()=>CourseTutorial.go('step3/verify/0'));await p.waitForFunction(()=>document.getElementById('main').dataset.route==='step3/verify/0');check('Claude wiki lesson retained',(await p.locator('main').innerText()).includes('위키'));
 check('diagnostic has two build screens without retired quiz variants',data.steps[1].sections.build.length===2&&!('quizVariants' in data)&&!('quizTotal' in data));
 check('no production-only markers',!/\[확인 필요|임시본|§\d|WC-\d|A안:|B안:/.test(html));
 check('no errors',errors.length===0);check('no external requests',external.length===0);
 const result={passed:count,sha256:crypto.createHash('sha256').update(html).digest('hex'),rows,errors,external,scope:'ChatGPT Step1 is excluded by course scope; the common tomorrow-work recipe includes MCP. Other screens including collapsed content have no tool-specific wiki/MCP lessons.',captures:['WG-step3-effects-1366.png','MG-step3-setup-link-390.png'],notVerified:['actual plugin installation/company approval','global instructions write/approval dialog','real tool responses and Superpowers benefit','actual app screenshots']};fs.writeFileSync(path.join(out,'verification-v21.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({passed:count,screens:rows.length,sha256:result.sha256,evidence:out}));
}finally{await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
