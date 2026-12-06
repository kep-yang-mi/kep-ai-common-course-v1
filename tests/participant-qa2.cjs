// Second test round fixes (lead approval 12/6 12:00): each block pins one item (A1–A10).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let checks=0;const check=(name,v)=>{assert.ok(v,name);checks++;};
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.csv':'text/csv; charset=utf-8','.md':'text/markdown; charset=utf-8'};
const server=http.createServer((req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';let body=fs.readFileSync(path.join(root,p));if(p==='/assets/wrapup-release.js'&&req.headers['x-release']==='on')body=Buffer.from(body.toString().replace('enabled: false','enabled: true'));res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end();}});
const errors=[];let browser,origin;
async function page(q,width=1280,opts={}){const ctx=await browser.newContext({viewport:{width,height:900},extraHTTPHeaders:opts.headers||{}});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(origin+(opts.path||'/participant/')+q);await p.waitForSelector('main[data-route]');return p;}
const blocks=[];const block=(name,f)=>blocks.push([name,f]);

block('A1 submission screen names per tool, with direct links',async()=>{
  // 12/6 16:34/16:39 (lead): Step 3 became 더 배우기(선택); the hands-on submission is the Step 2 checklist screen for both tools.
  const s3='내 결과를 체크리스트와 대조하세요';
  for(const tool of['Claude','ChatGPT']){
    const p=await page('?os=Mac&tool='+tool+'#finish/verify/0');
    const a=p.locator('main .prose a[href="#step2/verify/5"]');check('A1 '+tool+' body names the Step 2 checklist screen, no numbers',(await a.innerText())==='Step 2 체크리스트 화면'&&await a.count()===1&&!(await p.locator('main .prose').innerText()).includes('체크리스트 번호')); /* #51 verify: submission = the screen only */
    check('A1 '+tool+' body no longer sends to Step 3',await p.locator('main .prose a[href="#step3/verify/0"]').count()===0&&!(await p.locator('main .prose').innerText()).includes('Step 3'));
    await p.goto(origin+'/participant/?os=Mac&tool='+tool+'#finish/build/0');await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='finish/build/0');
    await p.locator('[data-personal="mission"]').click();const note=await p.locator('#personal-note').innerText();
    check('A1 '+tool+' popup names the Step 2 checklist screen',note.includes('Step 2 체크리스트 화면 1장')&&!note.includes('체크리스트 번호')&&!note.includes('Step 3'));
    check('A1 '+tool+' popup has only the Step 2 shortcut',await p.locator('#personal-routes a[href="#step3/verify/0"]').count()===0);
    const go=p.locator('#personal-routes a[href="#step2/verify/5"]');check('A1 '+tool+' popup shortcut',(await go.innerText()).includes(s3));
    await go.click();await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step2/verify/5');
    check('A1 '+tool+' shortcut lands on that screen and closes the popup',(await p.locator('main h1').innerText())===s3&&await p.locator('dialog[open]').count()===0);
    const s2=await p.evaluate(()=>{location.hash='step2/verify/5';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step2/verify/5');
    check('A1 '+tool+' Step 2 fallback title matches',(await p.locator('main h1').innerText())==='내 결과를 체크리스트와 대조하세요');
    await p.context().close();}
});

// Timetable B (lead 12/6 16:39, Operator #49 F1): the whole hub schedule is checked in all four environments, not just its first line.
block('Schedule B: every line, all four environments',async()=>{
  const want=['14:04 준비','14:09 Step 1','14:30 Step 2','14:50 Step 4','14:55 마무리','15:00~15:25 개별 실습','15:25 설문'];
  for(const[os,tool]of[['Mac','Claude'],['Windows','Claude'],['Mac','ChatGPT'],['Windows','ChatGPT']]){const p=await page('?os='+os+'&tool='+tool+'#overview');await p.waitForSelector('.today-schedule');
    const lines=(await p.locator('.today-schedule li').allInnerTexts()).map(t=>t.replace(/\s+/g,' ').trim());
    check('schedule lines in order '+os+tool,JSON.stringify(lines.map(l=>{const m=l.match(/^([0-9:~]+) ([^:]+)/);return m?m[1]+' '+m[2]:l;}))===JSON.stringify(want),lines);
    const all=await p.locator('.today-schedule').innerText();
    check('schedule has submission and optional Step 3 '+os+tool,all.includes('회사 원칙은 지침에, 회의록 정리는 스킬에 저장하고 확인해요.')&&all.includes('Step 4 이어 하기, 제출. 시간이 남으면 Step 3 더 배우기(선택)')&&all.includes('확인 질문을 마친 뒤 Step 2 체크리스트 화면을 한 장 캡처하세요'));
    check('no old schedule wording '+os+tool,!/14:40|Step 4는 선택|시연/.test(all),all);
    await p.context().close();}
});

// Lead 12/6 18:44 (no metaphors on the web) + 19:10 final copy: the Step situation paragraphs are removed except Step 4's plain line; Step 3 has none in either tool.
block('Step situation paragraphs: only Step 4, no metaphor, no Ryan line',async()=>{
  for(const tool of['ChatGPT','Claude']){for(const id of['prepare','step1','step2','step3','finish']){const p=await page('?os=Mac&tool='+tool+'#'+id+'/prepare/0');await p.waitForSelector('.frame');
      check('no situation paragraph '+tool+' '+id,await p.locator('.frame-situation').count()===0);await p.context().close();}
    const p=await page('?os=Mac&tool='+tool+'#step4/prepare/0');await p.waitForSelector('.frame');
    check('Step 4 plain situation '+tool,(await p.locator('.frame-situation').innerText())==='공부 도우미 스킬을 하나 더 만들어 단계별로 맡겨요.');await p.context().close();}
});

block('A2 card progress: opened / in progress / done only with every screen check; skip and next never complete',async()=>{
  const p=await page('?os=Mac&tool=Claude#prepare/prepare/0');const route=r=>p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,r);
  const card=async id=>p.evaluate(id=>{const c=document.querySelector('.card[data-story="'+id+'"]');return {progress:c.dataset.progress,label:c.querySelector('.state').textContent,href:c.getAttribute('href')};},id);
  const hub=async()=>{await p.evaluate(()=>{location.hash='overview';});await route('overview');};
  await p.locator('#next').click();await hub();let c=await card('prepare');check('A2 next with no checks is not done',c.progress==='opened'&&!c.label.includes('완료'));
  await p.evaluate(()=>{location.hash='prepare/prepare/0';});await route('prepare/prepare/0');await p.locator('[data-check="prepare/prepare/0-v0"]').check();await p.locator('#skip-screen').click();await hub();
  c=await card('prepare');check('A2 one check is in progress, not done',c.progress==='progress'&&c.label.includes('진행 중')&&!c.label.includes('완료'));
  await p.evaluate(()=>{location.hash='prepare/prepare/0';});await route('prepare/prepare/0');await p.locator('.confirm input').check();
  check('A2 completing announces',await p.waitForFunction(()=>document.getElementById('status').textContent.includes('완료로 표시'),null,{timeout:3000}).then(()=>true,()=>false));await hub();c=await card('prepare');check('A2 every screen check is done',c.progress==='done'&&c.label==='완료 ✓');
  await p.evaluate(()=>{location.hash='prepare/prepare/0';});await route('prepare/prepare/0');await p.locator('.confirm input').uncheck();await hub();c=await card('prepare');check('A2 unchecking releases done',c.progress!=='done'&&!c.label.includes('완료'));
  // a multi-screen story: next through every screen without checks never completes it
  await p.evaluate(()=>{location.hash='step1/prepare/0';});await route('step1/prepare/0');for(let n=0;n<12&&(await p.evaluate(()=>document.querySelector('main').dataset.route)).startsWith('step1/');n++){await p.locator('#next').click();await p.waitForTimeout(60);}
  await hub();c=await card('step1');check('A2 next through a whole story is not done',c.progress!=='done');
  check('A2 progress note kept',(await p.evaluate(()=>{location.hash='step1/prepare/0';return new Promise(r=>setTimeout(()=>r(document.querySelector('.confirm small')?.textContent||''),200));})).includes('진도 확인용이에요'));
  await p.context().close();
  // v1 values (done after '다음' alone) are recomputed: shown as opened, never as done
  const q=await page('?os=Mac&tool=Claude#overview');await q.evaluate(()=>{localStorage.clear();localStorage.setItem('ai-course.story-hub.v1',JSON.stringify({done:['prepare','step1','step2'],last:'step3'}));});await q.reload();await q.waitForSelector('main[data-route]');
  const all=await q.evaluate(()=>[...document.querySelectorAll('.card')].map(c=>[c.dataset.story,c.dataset.progress,c.querySelector('.state').textContent]));
  check('A2 old v1 done is not trusted',all.every(([,pr,l])=>pr!=='done'&&!l.includes('완료')));check('A2 old v1 cards show as opened',['prepare','step1','step2'].every(id=>all.find(x=>x[0]===id)[1]==='opened'));
  check('A2 v1 key migrated',await q.evaluate(()=>localStorage.getItem('ai-course.story-hub.v1')===null&&!!localStorage.getItem('ai-course.story-hub.v2')));
  check('A2 toc shows no done mark from v1',await q.evaluate(()=>{location.hash='step2/prepare/0';return new Promise(r=>setTimeout(()=>r(document.querySelectorAll('.pane-toc .toc-done[aria-label="완료"]').length===0),200));}));
  await q.context().close();
});

block('A3 skip link, back/forward environment, resume card',async()=>{
  const p=await page('?os=Mac&tool=Claude#step3/build/1');const route=r=>p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,r);
  await p.keyboard.press('Tab');check('A3 skip link is first',await p.evaluate(()=>document.activeElement.classList.contains('skip')));await p.keyboard.press('Enter');await p.waitForTimeout(150);
  check('A3 skip keeps the address and screen',await p.evaluate(()=>location.hash==='#step3/build/1'&&document.querySelector('main').dataset.route==='step3/build/1'));check('A3 skip focuses the content',await p.evaluate(()=>document.activeElement.id==='main'));
  await p.locator('#next').click();await route('step3/build/2');await p.locator('#tool').selectOption('ChatGPT');await p.waitForTimeout(150);
  check('A3 tool switch writes ChatGPT',await p.evaluate(()=>new URL(location.href).searchParams.get('tool')==='ChatGPT'));
  await p.goBack();await route('step3/build/1');
  const st=await p.evaluate(()=>({url:new URL(location.href).searchParams.get('tool'),sel:document.getElementById('tool').value,api:CourseTutorial.state().tool,h1:document.querySelector('main h1').textContent}));
  check('A3 back restores the address tool in the select and the body',st.url==='Claude'&&st.sel==='Claude'&&st.api==='Claude'&&st.h1==='첫 주 메모를 노트로 정리하기');
  await p.goForward();await p.waitForTimeout(200);const f=await p.evaluate(()=>({url:new URL(location.href).searchParams.get('tool'),sel:document.getElementById('tool').value}));check('A3 forward restores ChatGPT',f.url==='ChatGPT'&&f.sel==='ChatGPT');
  await p.context().close();
  const q=await page('?os=Mac&tool=ChatGPT#step3/build/1');await q.evaluate(()=>{location.hash='overview';});await q.waitForFunction(()=>document.querySelector('main')?.dataset.route==='overview');
  const c=q.locator('.card[data-story="step3"]');check('A3 resume card is step3',(await c.getAttribute('data-state'))==='current'&&(await c.innerText()).includes('이어서'));check('A3 resume card opens the last viewed screen',(await c.getAttribute('href'))==='#step3/build/1');
  await c.click();await q.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step3/build/1');check('A3 resume lands there',(await q.locator('main h1').innerText())==='원본에서 다시 계산해 대조하기');
  await q.context().close();
});

block('A4 popups keep focus inside and return it to the opener',async()=>{
  const p=await page('?os=Mac&tool=ChatGPT#step3/build/0');
  const inside=sel=>p.evaluate(sel=>document.querySelector(sel).contains(document.activeElement),sel);
  for(const key of ['Escape','close']){const b=p.locator('[data-step-preview],[data-preview]').first();await b.focus();await b.press('Enter');await p.waitForSelector('#file-preview[open]');
    let ok=true;for(let n=0;n<8;n++){await p.keyboard.press('Tab');ok=ok&&await inside('#file-preview');}for(let n=0;n<8;n++){await p.keyboard.press('Shift+Tab');ok=ok&&await inside('#file-preview');}check('A4 preview Tab/Shift+Tab stay inside ('+key+')',ok);
    if(key==='Escape')await p.keyboard.press('Escape');else await p.locator('#preview-close').click();await p.waitForFunction(()=>!document.getElementById('file-preview').open);
    check('A4 preview returns focus to its button ('+key+')',await p.evaluate(()=>document.activeElement?.matches('[data-step-preview],[data-preview]')));}
  await p.evaluate(()=>{location.hash='finish/build/0';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='finish/build/0');
  const m=p.locator('[data-personal="mission"]');await m.focus();await m.press('Enter');await p.waitForSelector('#personal-dialog[open]');
  let ok=true;for(let n=0;n<8;n++){await p.keyboard.press('Tab');ok=ok&&await inside('#personal-dialog');}for(let n=0;n<8;n++){await p.keyboard.press('Shift+Tab');ok=ok&&await inside('#personal-dialog');}check('A4 submission popup keeps focus inside',ok);
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.getElementById('personal-dialog').open);check('A4 submission popup returns focus',await p.evaluate(()=>document.activeElement?.dataset.personal==='mission'));
  await p.context().close();
});

block('A5 copy boxes named, not placed; picture quiz has 44px text answers on small screens',async()=>{
  for(const w of [390,1280]){const p=await page('?os=Mac&tool=ChatGPT#step3/build/1',w);const t=await p.locator('main').innerText();check('A5 names the 대조 요청 box '+w,t.includes("'대조 요청' 상자의 복사 버튼을 눌러")&&!t.includes("오른쪽 '대조 요청'"));await p.context().close();}
  for(const w of [320,390]){const p=await page('?os=Mac&tool=Claude#step1/wrap/0',w);const b=p.locator('[data-spot-text]');check('A5 text answers shown '+w,await b.count()===8&&await b.first().isVisible());
    const hs=await b.evaluateAll(x=>x.map(e=>e.getBoundingClientRect().height));check('A5 text answers ≥44px '+w,hs.every(h=>h>=44));
    await p.locator('[data-spot-text][data-correct]').click();check('A5 text answer marks the picture answer '+w,(await p.locator('.quiz-verdict').innerText())==='맞아요.'&&await p.locator('.quiz-spot.is-answer').count()===1);
    check('A5 no sideways overflow '+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.context().close();}
  const p=await page('?os=Mac&tool=Claude#step1/wrap/0',1280);check('A5 wide screens answer on the picture only',!(await p.locator('[data-spot-text]').first().isVisible()));await p.context().close();
});

// Walks every screen of one environment with '다음' and calls f on each.
async function walk(p,f){const seen=new Set();await p.evaluate(()=>{location.hash='prepare/prepare/0';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='prepare/prepare/0');
  for(let n=0;n<80;n++){const r=await p.evaluate(()=>document.querySelector('main').dataset.route);if(seen.has(r)||r==='overview')break;seen.add(r);await f(r);await p.locator('#next').click();await p.waitForFunction(r=>document.querySelector('main').dataset.route!==r,r);}return seen.size;}

block('A6 external addresses are named links; no internal capture codes on screen',async()=>{
  for(const[os,tool]of[['Mac','Claude'],['Mac','ChatGPT'],['Windows','Claude'],['Windows','ChatGPT']]){const p=await page('?os='+os+'&tool='+tool+'#prepare/prepare/0');const bad=[];
    const n=await walk(p,async r=>{await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true));const t=await p.evaluate(()=>{const m=document.querySelector('main').cloneNode(true);m.querySelectorAll('pre,.copybox,a').forEach(x=>x.remove());return m.innerText;});
      if(/\b(?:MC|MG|WC|WG)-[A-Z0-9]/.test(t))bad.push(r+' code');if(/https?:\/\/|www\./.test(t))bad.push(r+' plain address');});
    check('A6 '+os+tool+' walked screens',n>=40);check('A6 '+os+tool+' no codes or plain addresses '+bad.join(','),bad.length===0);
    if(os==='Mac'){await p.evaluate(()=>{location.hash='finish/build/0';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='finish/build/0');await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true));
      const a=p.locator('main a[href="https://www.be-myagent.ai/mcp/bst-explain-concept"]');check('A6 mission ③ named link',await a.count()===1&&(await a.innerText()).includes('MCP 소개 페이지')&&(await a.getAttribute('target'))==='_blank'&&(await a.getAttribute('rel')).includes('noopener'));
      await p.evaluate(()=>{location.hash='step4/prepare/0';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step4/prepare/0');await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true));
      for(const[h,l]of[['https://edu.kakaocloud.com/intro','교육센터 소개 페이지'],['https://docs.kakaocloud.com/start','“시작하기”']]){const x=p.locator('main a[href="'+h+'"]');check('A6 step4 link '+l,await x.count()===1&&(await x.innerText()).includes(l)&&(await x.getAttribute('target'))==='_blank');}}
    await p.context().close();}
});

// WCAG AA: every visible text run against its painted background is at least 4.5:1.
const lowContrast=p=>p.evaluate(()=>{const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b}; const parse=s=>{const m=s.match(/[\d.]+/g)?.map(Number)||[0,0,0,0];return [m[0],m[1],m[2],m[3]??1]}; const bgOf=e=>{let stack=[];for(let x=e;x;x=x.parentElement){const c=parse(getComputedStyle(x).backgroundColor);if(c[3]>0)stack.push(c);if(c[3]>=1)break;}let base=[255,255,255];for(const c of stack.reverse())base=base.map((v,i)=>v*(1-c[3])+c[i]*c[3]);return base}; const out={};document.querySelectorAll('main *, header *, footer *, nav *, body > a').forEach(e=>{if(!e.offsetParent&&e.tagName!=='A')return;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;const st=getComputedStyle(e);if(st.visibility==='hidden'||+st.opacity===0)return;const fg=parse(st.color),bg=bgOf(e);const f=fg.slice(0,3).map((v,i)=>v*fg[3]+bg[i]*(1-fg[3]));const L1=lum(f),L2=lum(bg);const r=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);if(r<4.5){const k=e.tagName.toLowerCase()+'.'+[...e.classList].join('.')+' '+st.color+' on rgb('+bg.map(Math.round)+')';out[k]=out[k]||{r:+r.toFixed(2),text:e.textContent.trim().slice(0,30)};}}); return out; });
block('A7 text contrast ≥4.5 and one spelling for Claude 데스크톱 / GPT-6.2 Sol',async()=>{
  const routes=['overview','prepare/prepare/0','step1/wrap/0','step2/build/1','step2/build/4','step2/verify/5','step3/prepare/0','step3/build/3','step3/verify/0','step4/prepare/0','finish/build/0','finish/verify/0'];
  for(const[os,tool]of[['Mac','Claude'],['Windows','ChatGPT']])for(const w of [1280,390]){const p=await page('?os='+os+'&tool='+tool+'#overview',w);
    for(const r of routes){await p.evaluate(r=>{location.hash=r;},r);await p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,r);await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true));
      const low=await lowContrast(p);check('A7 contrast '+os+tool+w+' '+r+' '+JSON.stringify(low),Object.keys(low).length===0);}
    await p.context().close();}
  const src=fs.readFileSync(path.join(root,'participant/index.html'),'utf8');check('A7 Claude 데스크톱 only',!src.includes('Claude Desktop')&&src.includes('Claude 데스크톱'));check('A7 example model matches the recommended one',!src.includes('GPT-6.1')&&src.includes('GPT-6.2 Sol · Medium)을 눌러'));
  check('A7 meeting skill English list name is explained',src.includes('스킬 목록에 `회의록 정리(meeting-notes)`가 켜져 있어요.'));
  // B안 (lead 17:01): the name the criterion promises is the one the creation request asks for, and the upload sample uses it too.
  check('A7 creation request sets meeting-notes; upload sample matches',src.includes('영어 이름은 meeting-notes로 해 줘.')&&src.includes('name: meeting-notes')&&!src.includes('meeting-minutes')&&!src.includes('course-ai-rules'));
});

block('A8 ChatGPT wording: Step 2 next-step note and finish summary item 4',async()=>{
  // 12/6 17:16 (lead ②): after the skill check the handoff goes to the Step 2 checklist (everyone's hands-on submission); Claude's item 4 points to Step 3 더 배우기.
  for(const[tool,hand,one]of[['ChatGPT','다음은 체크리스트와 대조해요. 체크리스트 화면이 실습 결과 제출물이에요.','파일 수정은 거절.'],['Claude','다음은 체크리스트와 대조해요. 체크리스트 화면이 실습 결과 제출물이에요.','(위키 연결은 Step 3 더 배우기)']]){const p=await page('?os=Mac&tool='+tool+'#step2/verify/4');
    const t=await p.locator('.next-step').innerText();check('A8 handoff '+tool,t.includes(hand));if(tool==='ChatGPT')check('A8 ChatGPT has no 설치 실습',!t.includes('설치 실습'));
    await p.evaluate(()=>{location.hash='finish/wrap/0';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='finish/wrap/0');const o=await p.locator('.one-page').innerText();check('A8 one-page item 4 '+tool,o.includes(one));if(tool==='ChatGPT')check('A8 ChatGPT one-page has no wiki',!o.includes('위키'));await p.context().close();}
});

block('A9 Step 2 preparation links to the full principles; finish shows both attendance paths first',async()=>{
  for(const tool of ['Claude','ChatGPT']){const p=await page('?os=Mac&tool='+tool+'#step2/prepare/0');const a=p.locator('main a[href="#step2/build/2"]');
    check('A9 '+tool+' link to the principles screen',await a.count()===1);check('A9 '+tool+' no "아래에서 rules.md" wording',!(await p.locator('main').innerText()).includes('아래에서'));
    await a.click();await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step2/build/2');check('A9 '+tool+' lands on the rules.md copy box',(await p.locator('.copybox').first().innerText()).includes('rules.md'));
    await p.evaluate(()=>{location.hash='finish/prepare/0';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='finish/prepare/0');const c=await p.locator('main').innerText(); /* copywash 12/6: frame completion line (268) dropped because the first screen body (1029) says the same — once per screen */
    check('A9 '+tool+' first screen lists 현장·온라인 and 녹화 together, once',c.includes('현장·온라인 수강은 출석도 확인해요')&&c.includes('녹화 수강은 제출 내역으로 확인해요')&&c.split('수료와 배지 발급 기준은 같아요').length===2&&await p.locator('.frame-completion').count()===0);await p.context().close();}
});

block('A10 released wrapup links back to the participant page',async()=>{
  const ctx=await browser.newContext({extraHTTPHeaders:{'x-release':'on'}});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(origin+'/wrapup/?tool=Claude');await p.waitForSelector('#wrapup:not([hidden])');
  const a=p.locator('.link-slots a',{hasText:'참여자 페이지'});check('A10 participant page is a link',await a.count()===1&&(await a.getAttribute('href'))==='../participant/index.html');
  await a.click();await p.waitForSelector('main[data-route]');check('A10 link opens the participant page',p.url().includes('/participant/'));await ctx.close();
});

block('B1–B4 practice questions and answers (lead 12/6 12:30, Planner wording)',async()=>{
  const src=fs.readFileSync(path.join(root,'participant/index.html'),'utf8'),file=n=>fs.readFileSync(path.join(root,'participant/practice',n),'utf8');
  check('B1 asks about the workshop item, not cell 4',src.includes('팀 워크숍 장소 안건의 담당·기한은 메모 어디에 근거가 있어?')&&!src.includes('4번 칸'));
  const q4='아래 고객 문의 목록을 결제·로그인 두 유형으로 나눠 요약하고, 유형마다 건수를 적어 줘. 비밀번호 재설정은 로그인으로 봐 줘.';check('B2 request states the rule (file)',file('step2-check-prompts.txt').includes(q4));check('B2 scoring unchanged',src.includes('결제 2건과 로그인 2건으로 나눴어요'));
  check('B3 success = cancelled row and source check',src.includes('취소 건(T05)을 빼고 329,000원(완료 9건) 기준으로 쓰거나')&&!src.includes('읽는 사람, 목적, 취소 건 처리 기준을 먼저 물으면'));
  const quiz=file('step4-fixed-quiz.txt'),text=file('step4-public-text-sample.txt');
  check('B4 source keeps only the issuing place',text.includes('수료증은 마이페이지에서 발급합니다.')&&!/영업일/.test(text+src));
  check('B4 Q4 and sample answer',quiz.includes('4. 수료증은 어디에서 발급하나요?\n   ① 마이페이지  ② 신청 안내 메일  ③ 교육 현장  ④ 글에 없음')&&quiz.includes('1-①, 2-②, 3-①, 4-①, 5-④'));
  check('B4 score stays 3/5 with 2 and 3 wrong',src.includes('5문항 중 3개가 정답으로 채점되고, 2번과 3번의 오답 노트가 나와요.')&&src.includes('① Basic, ① 마이페이지예요.'));
  const p=await page('?os=Mac&tool=ChatGPT#step2/verify/3');await p.locator('[data-copy]').first().click().catch(()=>{});check('B2 copy box shows the new request',(await p.locator('.copybox pre').first().innerText()).startsWith(q4));await p.context().close();
});

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({channel:'chrome',headless:true});
for(const[name,f]of blocks){try{await f();}catch(e){console.error('FAILED in block: '+name);throw e;}}
check('no runtime errors',errors.length===0);console.log(JSON.stringify({checks,blocks:blocks.length,errors}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server.close();});
