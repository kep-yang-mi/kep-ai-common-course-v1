// Prepare screens: new-project wording, per-environment menu location, file preview dialog,
// menu chips, compact phase bar and vertical space (12/4 lead requests).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let checks=0;const errors=[],external=[],metrics={};
const check=(name,v)=>{assert.ok(v,name);checks++;};
(async()=>{
 const server=http.createServer((req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://local').pathname);if(p.endsWith('/'))p+='index.html';const body=fs.readFileSync(path.join(root,p));res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript':p.endsWith('.txt')?'text/plain; charset=utf-8':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome',headless:true});
 for(const [os,tool]of [['Windows','Claude'],['Mac','Claude'],['Windows','ChatGPT'],['Mac','ChatGPT']]){
  const ctx=await browser.newContext({viewport:{width:1280,height:800}});
  await ctx.addInitScript(()=>{window.__copied=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__copied.push(t);}},configurable:true});});
  ctx.setDefaultTimeout(10000);const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url());});
  const go=async route=>{await p.goto(origin+'/participant/?os='+os+'&tool='+tool+'#'+route);await p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,route);};
  const tag=os+' '+tool;
  for(const route of ['prepare/prepare/0','prepare/overview/0','prepare/build/0','prepare/build/1','prepare/build/2','prepare/verify/0']){
   await go(route);const text=await p.locator('main').innerText();
   check(tag+' everyone creates a new project '+route,!/프로젝트가 없으면|이미 있다면|같은 이름의 프로젝트|있으면 그 프로젝트/.test(text));
   check(tag+' no path row or facilitator chip '+route,await p.locator('.progress-meta,.mode-time').count()===0&&!text.includes('진행자와 함께'));
   check(tag+' one current phase '+route,await p.locator('.phase-nav [aria-current=page]').count()===1);
  }
  await go('prepare/overview/0');const goals=await p.locator('.goals').innerText();
  check(tag+' overview says new project',goals.includes('프로젝트를 새로 만듭니다'));
  check(tag+' overview menu location',tool==='Claude'?goals.includes('새 프로젝트'):goals.includes('마우스를 올리면'));
  check(tag+' Windows-only sidebar hint',goals.includes('사이드바 열기')===(os==='Windows'&&tool==='Claude'));
  check(tag+' overview menu chips',tool==='Claude'?await p.locator('.goals .menu-chip').count()===2:true);
  await go('prepare/build/1');const b1=await p.locator('.screen-instruction').innerText();
  check(tag+' build location per environment',tool==='Claude'?b1.includes('새 프로젝트')&&b1.includes('사이드바 열기')===(os==='Windows'):b1.includes('마우스를 올린')&&b1.includes('＋ 만들기'));
  if(tool==='ChatGPT'){await go('prepare/build/2');const b2=await p.locator('.screen-instruction').innerText();check(tag+' source folder safety',b2.includes('소스 폴더는 비워')&&b2.includes('다운로드·문서 폴더를 통째로 연결하지 마세요')&&b2.includes('기본 메모리 설정은 그대로'));}
  await go('prepare/build/0');const login=await p.locator('.screen-instruction').innerText();
  check(tag+' login place',tool==='Claude'?login.includes('Claude 데스크톱 앱')&&login.includes('claude.ai'):login.includes('chatgpt.com')&&login.includes('워크스페이스'));
  // file preview
  await go('prepare/prepare/0');
  check(tag+' files table header and two buttons',(await p.locator('.resource-table thead').innerText()).includes('파일 받기')&&await p.locator('.resource-table tbody tr').first().locator('button').count()===2&&await p.locator('.resource-table a,.resource-table [data-resource-copy]').count()===0);
  const row=p.locator('.resource-table tbody tr').first();const name=(await row.locator('th').innerText()).trim();
  const cell=await row.locator('td').first().evaluate(e=>getComputedStyle(e).verticalAlign);check(tag+' cells centred',cell==='middle');
  const btns=await row.locator('.resource-actions button').evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect()));check(tag+' buttons one line same height 8px gap',btns.length===2&&Math.abs(btns[0].top-btns[1].top)<1&&Math.abs(btns[0].height-btns[1].height)<1&&Math.round(btns[1].left-btns[0].right)===8);
  await p.evaluate(()=>scrollTo(0,120));const before={url:p.url(),y:await p.evaluate(()=>scrollY)};
  await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');
  check(tag+' preview shows file',(await p.locator('#file-preview-title').innerText())===name&&(await p.locator('#file-preview-text').textContent())===fs.readFileSync(path.join(root,'participant/practice',name),'utf8'));
  await p.locator('#preview-copy').click();check(tag+' preview copy',(await p.evaluate(()=>__copied.at(-1)))===fs.readFileSync(path.join(root,'participant/practice',name),'utf8'));
  await p.locator('#preview-close').click();check(tag+' close keeps page, scroll and focus',p.url()===before.url&&await p.evaluate(()=>scrollY)===before.y&&await row.locator('[data-preview]').evaluate(e=>document.activeElement===e)&&!(await p.locator('#file-preview').evaluate(d=>d.open)));
  await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');await p.mouse.click(5,5);check(tag+' outside click closes',!(await p.locator('#file-preview').evaluate(d=>d.open)));
  await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');await p.keyboard.press('Escape');check(tag+' Escape closes',!(await p.locator('#file-preview').evaluate(d=>d.open))&&new URL(p.url()).searchParams.get('os')===os&&new URL(p.url()).searchParams.get('tool')===tool);
  // done state in phase bar
  await p.locator('.confirm input').check();await go('prepare/overview/0');check(tag+' completed phase shows check',(await p.locator('.phase-nav a').first().getAttribute('class')).includes('done')&&(await p.locator('.phase-nav a').first().innerText()).includes('✓'));
  const bar=await p.locator('.phase-nav a').first().evaluate(e=>e.getBoundingClientRect().height);check(tag+' flat desktop phase bar',bar>=32&&bar<=36);
  // menu chips never inside copy boxes
  if(tool==='Claude'){await go('step2/build/1');check(tag+' Step 2 menu path chips',await p.locator('.screen-instruction .menu-chip').count()>=3&&(await p.locator('.screen-instruction').innerText()).includes('프로젝트 설정 › 메모리 › 프로젝트 지침'));}
  for(const route of ['step2/build/2','step2/build/4']){await go(route);check(tag+' no chips inside copy boxes '+route,await p.locator('.copybox .menu-chip,pre .menu-chip').count()===0);}
  // vertical space
  for(const route of ['prepare/build/1','step1/build/0','step3/prepare/0']){await go(route);const m=await p.evaluate(()=>({h1:Math.round(document.querySelector('main h1').getBoundingClientRect().top),next:Math.round(document.getElementById('next').getBoundingClientRect().bottom)}));metrics[tag+' '+route]=m;check(tag+' heading near top '+route,m.h1<=261);}
  await ctx.close();
 }
 const m=await browser.newPage({viewport:{width:390,height:844}});await m.goto(origin+'/participant/?os=Windows&tool=Claude#prepare/overview/0');await m.waitForFunction(()=>document.querySelector('main')?.dataset.route==='prepare/overview/0');
 const mob=await m.evaluate(()=>({h1:Math.round(document.querySelector('main h1').getBoundingClientRect().top),scroll:document.documentElement.scrollWidth,tab:Math.round(document.querySelector('.phase-nav a').getBoundingClientRect().height)}));metrics['mobile 390 prepare/overview/0']=mob;
 check('mobile no overflow',mob.scroll<=390);check('mobile tabs keep 44px touch',mob.tab>=44);check('mobile current label only',await m.evaluate(()=>{const w=e=>e.getBoundingClientRect().width;return w(document.querySelector('.phase-nav a[aria-current] .pn-label'))>20&&[...document.querySelectorAll('.phase-nav a:not([aria-current]) .pn-label')].every(e=>w(e)<=1);}));
 await m.goto(origin+'/participant/?os=Windows&tool=Claude#prepare/prepare/0');await m.waitForFunction(()=>document.querySelector('main')?.dataset.route==='prepare/prepare/0');
 const r=m.locator('.resource-table tbody tr').first();for(const sel of ['[data-preview]','[data-download]'])check('mobile 44px '+sel,(await r.locator(sel).evaluate(e=>e.getBoundingClientRect().height))>=44);
 await r.locator('[data-preview]').click();await m.waitForSelector('#file-preview[open]');check('mobile preview fits',await m.locator('#file-preview').evaluate(d=>{const b=d.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth;}));
 check('no runtime errors',errors.length===0&&external.length===0);
 console.log(JSON.stringify({checks,metrics,errors,external}));
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
