// 12/7 (lead): every capture group is one fixed-height carousel, the same size on any screen; no notes under photos.
// Sizes follow the Designer display spec (CSS px): frame 322 / low 202, image at most 232 / 112; 600px and below: 234 / 170, 160 / 96.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');const errors=[],external=[];let server,browser,checks=0;
const check=(name,ok)=>{assert.ok(ok,name);checks++;};
const html=fs.readFileSync(path.join(root,'participant/index.html'),'utf8');const course=JSON.parse(html.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const guide=JSON.parse(fs.readFileSync(path.join(root,'setup/index.html'),'utf8').match(/<script id="guide-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const routes=course.steps.flatMap(s=>Object.entries(s.sections||{}).flatMap(([k,v])=>v.map((_,i)=>s.id+'/'+k+'/'+i)));
const envs=[['Mac','Claude'],['Mac','ChatGPT'],['Windows','Claude'],['Windows','ChatGPT']];
const cards=Object.entries(guide).filter(([,v])=>Array.isArray(v)).flatMap(([t,v])=>v.filter(c=>c&&c.id).map(c=>t+'/'+c.id));
const measure=()=>{const wide=innerWidth>600;const r={overflow:document.documentElement.scrollWidth>innerWidth+1,bad:[]};
 document.querySelectorAll('.cap-carousel').forEach((c,ci)=>{const low=c.classList.contains('cap-low'),fh=Math.round(c.getBoundingClientRect().height),want=wide?(low?202:322):(low?170:234),cap=wide?(low?112:232):(low?96:160),st=c.querySelector('.cap-stage').getBoundingClientRect();
  if(Math.abs(fh-want)>1)r.bad.push('frame '+ci+' '+fh+'≠'+want);
  if(c.getBoundingClientRect().width>640.5)r.bad.push('frame wider than 640');
  if(c.querySelector('figcaption'))r.bad.push('caption under photo');
  c.querySelectorAll('.cap-slide').forEach((s,si)=>{const img=s.querySelector('img'),b=img.getBoundingClientRect();if(b.height>cap+1)r.bad.push('img '+ci+'.'+si+' h'+b.height.toFixed(1)+'>'+cap);if(b.width>img.naturalWidth+0.5&&img.naturalWidth)r.bad.push('img enlarged '+ci+'.'+si);
   if(s.inert){if(b.right>st.left+0.5&&b.left<st.right-0.5)r.bad.push('hidden slide peeks '+ci+'.'+si);}else{if(b.left<st.left-1||b.right>st.right+1||b.top<st.top-1||b.bottom>st.bottom+1)r.bad.push('img cut '+ci+'.'+si);}});});
 document.querySelectorAll('main figure.capture img.capture-real').forEach(()=>r.bad.push('capture outside a carousel'));return r;};
(async()=>{server=http.createServer((req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://local').pathname);if(p.endsWith('/'))p+='index.html';const body=fs.readFileSync(path.join(root,p));res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript; charset=utf-8':p.endsWith('.woff2')?'font/woff2':p.endsWith('.webp')?'image/webp':'image/png');res.end(body)}catch{res.statusCode=404;res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({channel:'chrome',headless:true});
 const page=async(w,h,dpr,reduced)=>{const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,reducedMotion:reduced?'reduce':'no-preference'});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url())});return p;};
 const settle=async p=>{await p.waitForSelector('main h1, main h2');await p.evaluate(async()=>{document.querySelectorAll('main details').forEach(d=>d.open=true);await Promise.all([...document.querySelectorAll('.cap-carousel img')].map(i=>{i.loading='eager';return Promise.race([i.decode().catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);}));});};
 // 1. sweep: every participant screen in 4 environments + every setup card, at the smallest and largest desktop
 for(const [w,dpr] of [[1280,1],[2560,1.5]]){const p=await page(w,900,dpr);
  for(const [os,tool] of envs){await p.goto(origin+'/participant/index.html?os='+os+'&tool='+tool+'#'+routes[0]);for(const r of routes){await p.evaluate(r=>{location.hash='#'+r},r);await p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,r);await settle(p);const m=await p.evaluate(measure);check(`participant ${os} ${tool} ${r} ${w}@${dpr} ${m.bad.join(',')}`,!m.overflow&&!m.bad.length);}}
  for(const c of cards){await p.goto(origin+'/setup/index.html#'+c);await p.reload();await settle(p);const m=await p.evaluate(measure);check(`setup ${c} ${w}@${dpr} ${m.bad.join(',')}`,!m.overflow&&!m.bad.length);}
  await p.context().close();}
 // 2. same size on every desktop width and pixel ratio; 390 keeps the minimal layout
 const cases=[['participant/index.html?os=Mac&tool=ChatGPT#step2/build/1',2,false],['participant/index.html?os=Windows&tool=ChatGPT#step2/build/1',1,false],['participant/index.html?os=Mac&tool=Claude#step2/build/4',2,true],['setup/index.html#MC/M3',1,true],['setup/index.html#MC/M7',2,false],['setup/index.html#MC/M12',3,false]];
 const sizes={};for(const w of [1280,1440,1920,2560,390])for(const dpr of (w===390?[1]:[1,1.25,1.5])){const p=await page(w,w===390?844:900,dpr);
  for(const [u,n,low] of cases){await p.goto(origin+'/'+u);await p.reload();await settle(p);const c=p.locator('main .cap-carousel').first();
   check(u+' slides '+w,await c.locator('.cap-slide').count()===n);check(u+' frame type '+w,await c.evaluate(e=>e.classList.contains('cap-low'))===low);
   const m=await p.evaluate(measure);check(`${u} ${w}@${dpr} ${m.bad.join(',')}`,!m.overflow&&!m.bad.length);
   const hs=await c.evaluate(e=>[Math.round(e.getBoundingClientRect().height),...[...e.querySelectorAll('img')].map(i=>Math.round(i.getBoundingClientRect().height*10)/10)].join(' '));
   if(w>600){sizes[u]??=hs;/* WebKit rounds to 0.5px: allow 1px */const a=hs.split(' ').map(Number),b=sizes[u].split(' ').map(Number);check(u+' same size at '+w+'@'+dpr+' ('+hs+' vs '+sizes[u]+')',a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=1));
    check(u+' first screen shows text and the photo '+w,await c.evaluate(e=>{const b=e.querySelector('.cap-stage').getBoundingClientRect(),t=document.querySelector('main h1, main h2').getBoundingClientRect();return t.top>=0&&b.top<innerHeight&&b.top+60<=innerHeight;}));}}
  await p.context().close();}
 // 3. controls (MG-04a: two photos)
 {const p=await page(1280,900,1);await p.goto(origin+'/participant/index.html?os=Mac&tool=ChatGPT#step2/build/1');await settle(p);const c=p.locator('main .cap-carousel').first();
  const imgs=course.captureImages['MG-04a'];
  check('arrow names',await c.locator('.cap-prev').getAttribute('aria-label')==='이전 이미지'&&await c.locator('.cap-next').getAttribute('aria-label')==='다음 이미지');
  check('dot names',JSON.stringify(await c.locator('.cap-dot').evaluateAll(d=>d.map(x=>x.getAttribute('aria-label'))))===JSON.stringify(['전체 2장 중 1번째 이미지','전체 2장 중 2번째 이미지']));
  check('first: prev disabled, dot 1 current',await c.locator('.cap-prev').isDisabled()&&await c.locator('.cap-dot').first().getAttribute('aria-current')==='true');
  check('real menu preview first, alt kept',(await c.locator('.cap-slide img').first().getAttribute('src')).endsWith('project-settings-menu-preview.png')&&await c.locator('.cap-slide img').first().getAttribute('alt')===imgs[0].alt);
  check('open link = current original',(await c.locator('.cap-open').getAttribute('href'))===imgs[0].src&&(await c.locator('.cap-slide a').first().getAttribute('href'))===imgs[0].src);
  check('hidden slide out of focus and reading order',await c.locator('.cap-slide').nth(1).evaluate(s=>s.inert&&s.getAttribute('aria-hidden')==='true'));
  const barTop=async()=>c.locator('.cap-bar').evaluate(e=>Math.round(e.getBoundingClientRect().top+scrollY));const top0=await barTop();
  await c.focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(250);
  check('→ moves to 2',await c.locator('.cap-dot').nth(1).getAttribute('aria-current')==='true'&&await c.locator('.cap-status').innerText()==='2 / 2'&&await c.locator('.cap-next').isDisabled());
  check('open link follows',(await c.locator('.cap-open').getAttribute('href'))===imgs[1].src);check('controls stay in place',await barTop()===top0);
  await p.keyboard.press('ArrowRight');check('stops at the end',await c.locator('.cap-dot').nth(1).getAttribute('aria-current')==='true');
  await p.keyboard.press('ArrowLeft');await p.waitForTimeout(250);check('← moves back',await c.locator('.cap-dot').first().getAttribute('aria-current')==='true');
  await c.locator('.cap-dot').nth(1).click();await p.waitForTimeout(250);check('dot click',await c.locator('.cap-dot').nth(1).getAttribute('aria-current')==='true');
  await c.locator('.cap-prev').click();await p.waitForTimeout(250);check('arrow click',await c.locator('.cap-dot').first().getAttribute('aria-current')==='true');
  const st=await c.locator('.cap-stage').boundingBox(),cx=st.x+st.width/2,cy=st.y+st.height/2;
  await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx-30,cy+5,{steps:3});await p.mouse.up();await p.waitForTimeout(250);check('short drag does not move',await c.locator('.cap-dot').first().getAttribute('aria-current')==='true');
  await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx-50,cy+60,{steps:3});await p.mouse.up();await p.waitForTimeout(250);check('mostly vertical drag does not move',await c.locator('.cap-dot').first().getAttribute('aria-current')==='true');
  for(const x of p.context().pages())if(x!==p)await x.close()/* a short drag counts as a click on the photo */;await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx-80,cy+10,{steps:4});await p.mouse.up();await p.waitForTimeout(250);check('swipe left moves to 2',await c.locator('.cap-dot').nth(1).getAttribute('aria-current')==='true');
  check('swipe did not open the original',p.context().pages().length===1);
  const popup=p.waitForEvent('popup');await c.locator('.cap-open').click();const q=await popup;await q.waitForLoadState();check('이미지 크게 보기 opens the original in a new tab',q.url().endsWith(imgs[1].src.replace('../',''))&&await q.evaluate(()=>window.opener===null));await q.close();
  check('disabled arrow contrast kept (icon #A1A8AD on white)',await c.locator('.cap-next').evaluate(e=>getComputedStyle(e).color==='rgb(161, 168, 173)'));
  await p.goto(origin+'/participant/index.html?os=Windows&tool=ChatGPT#step2/build/1');await settle(p);const s=p.locator('main .cap-carousel').first();
  check('single photo: no arrows or dots, original link only',await s.locator('.cap-nav').count()===0&&await s.locator('.cap-open').count()===1&&await s.getAttribute('role')===null);
  await p.context().close();}
 // 4. the account-menu picture is a personal Pro account: Mac ChatGPT prepare and setup MG/G1 say so in the body text
 {const p=await page(1280,900,1);const SENT='그림은 개인 Pro 계정의 메뉴 위치 예시예요. 내 화면에서는 회사 워크스페이스에 ✓가 있는지 확인하세요.'/* 12/7 (lead): the workspace is preset by the company; learners check the ✓, they do not pick it */;
  await p.goto(origin+'/participant/index.html?os=Mac&tool=ChatGPT#prepare/prepare/0');await settle(p);check('Mac ChatGPT prepare explains the Pro example',(await p.locator('#prep-account').innerText()).includes(SENT)&&await p.locator('#prep-account .cap-carousel').count()===1);
  await p.goto(origin+'/participant/index.html?os=Windows&tool=ChatGPT#prepare/prepare/0');await p.reload();await settle(p);check('Windows ChatGPT prepare unchanged (no picture, no sentence)',!(await p.locator('#prep-account').innerText()).includes(SENT));
  await p.goto(origin+'/setup/index.html#MG/G1');await p.reload();await settle(p);check('setup MG/G1 explains the Pro example',(await p.locator('main').innerText()).includes(SENT));
  // 12/7: company-workspace check picture (masked) follows the Pro example; Windows ChatGPT shows it alone
  const WS='lead-captures/chatgpt-g6-company-workspace.png',srcs=async sel=>p.locator(sel+' .cap-slide img').evaluateAll(l=>l.map(i=>i.getAttribute('src')));
  let s2=await srcs('main');check('setup MG/G1: Pro example then workspace check',s2.length===2&&s2[0].includes('chatgpt-g5-personal-pro')&&s2[1].endsWith(WS));
  await p.goto(origin+'/setup/index.html#WG/G1');await p.reload();await settle(p);s2=await srcs('main');check('setup WG/G1: workspace check picture only, no placeholder, no caption ('+s2+')',s2.length===1&&s2[0].endsWith(WS)&&!(await p.locator('main').innerText()).includes('화면 예시 준비 중')&&await p.locator('main .cap-carousel figcaption').count()===0);
  for(const[os,want]of[['Mac',2],['Windows',1]]){await p.goto(origin+'/participant/index.html?os='+os+'&tool=ChatGPT#prepare/prepare/0');await p.reload();await settle(p);s2=await srcs('#prep-account');check(os+' ChatGPT prepare: workspace check picture last ('+s2+')',s2.length===want&&s2[want-1].endsWith(WS));
   const alt=await p.locator('#prep-account .cap-slide img').last().getAttribute('alt');check(os+' workspace picture alt, no caption',alt.includes('체크 표시')&&await p.locator('#prep-account figcaption').count()===0);}
  for(const tool of['Claude']){await p.goto(origin+'/participant/index.html?os=Mac&tool='+tool+'#prepare/prepare/0');await p.reload();await settle(p);check('Claude prepare has no ChatGPT workspace picture',await p.locator('img[src$="'+WS+'"]').count()===0);}
  {const buf=fs.readFileSync(path.join(root,'assets',WS));const chunks=[];for(let i=8;i<buf.length;){const n=buf.readUInt32BE(i);chunks.push(buf.toString('latin1',i+4,i+8));i+=12+n;}check('workspace picture has no metadata chunks '+chunks,chunks.every(c=>['IHDR','IDAT','IEND'].includes(c)));check('workspace picture under 150KB',buf.length<=150*1024);}
  // 12/7 (lead): ChatGPT account check reads as a ✓ that is already set, not a choice; Claude wording unchanged
  const CHECK='계정 메뉴에서 회사 워크스페이스에 ✓가 있는지 확인해요. 회사에서 미리 설정해 둔 것이라 직접 바꾸지 않아요.';
  for(const[os,tool]of[['Mac','ChatGPT'],['Windows','ChatGPT'],['Mac','Claude'],['Windows','Claude']]){await p.goto(origin+'/participant/index.html?os='+os+'&tool='+tool+'#prepare/prepare/0');await p.reload();await settle(p);const t=await p.locator('#prep-account').innerText(),all=await p.locator('main').innerText();
   if(tool==='ChatGPT')check(os+' ChatGPT account check wording',t.includes(CHECK)&&!/맨 위에 회사 워크스페이스|워크스페이스가 선택/.test(all)&&all.includes('회사 워크스페이스에 ✓가 있어요.'));
   else check(os+' Claude account wording unchanged',t.includes('회사 워크스페이스(Team · Standard 시트)가 선택돼 있는지 확인해요.'));}
  for(const t of['MG','WG']){await p.goto(origin+'/setup/index.html#'+t+'/G1');await p.reload();await settle(p);const m=await p.locator('main').innerText();check('setup '+t+'/G1 after: ✓ preset',m.includes('계정 메뉴에서 회사 워크스페이스에 ✓가 있어요. 회사에서 미리 설정해 둔 거예요.')&&!m.includes('맨 위에 회사 워크스페이스'));
   await p.goto(origin+'/setup/index.html#'+t+'/G2');await p.reload();await settle(p);check('setup '+t+'/G2 Codex tip uses ✓',(await p.locator('main').innerText()).includes('회사 워크스페이스에 ✓가 있는지 보고'));}
  // 12/7 (lead): step screens show only "AI 공통과정" at the top of the contents panel, no Pilot badge
  for(const[os,tool]of[['Mac','ChatGPT'],['Windows','ChatGPT'],['Mac','Claude'],['Windows','Claude']]){await p.goto(origin+'/participant/index.html?os='+os+'&tool='+tool+'#step2/build/0');await p.reload();await settle(p);const tc=p.locator('.toc-course');check(os+tool+' contents title is only AI 공통과정',(await tc.innerText()).trim()==='AI 공통과정'&&await tc.locator('small, .hero-badge').count()===0&&!(await p.locator('body').innerText()).includes('AI에게 일 맡기는 실습'));}
  await p.context().close();}
 {const p=await page(1280,900,1,true);await p.goto(origin+'/setup/index.html#MC/M12');await p.reload();await settle(p);check('reduced motion: no slide animation',await p.locator('.cap-track').first().evaluate(e=>getComputedStyle(e).transitionDuration==='0s'));await p.context().close();}
 check('no JS errors '+errors.join(' | '),errors.length===0);check('no external requests',external.length===0);
 console.log(JSON.stringify({checks,routes:routes.length,cards:cards.length,errors,external}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close();});
