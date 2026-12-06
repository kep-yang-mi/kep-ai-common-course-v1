const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const work=path.resolve(__dirname,'..'),html=process.env.DECK_HTML||path.join(work,'docs/deck/index.html'),evidence=process.env.DECK_EVIDENCE||fs.mkdtempSync(path.join(require('os').tmpdir(),'deck-v15-'));fs.mkdirSync(evidence,{recursive:true});
const report={checks:{},layout:[],errors:[],externalRequests:[],notes:[],sha256:crypto.createHash('sha256').update(fs.readFileSync(html)).digest('hex')};
const settle=async p=>{await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
const go=async(p,n)=>{await p.evaluate(n=>location.hash=String(n),n);await p.waitForSelector('.slide-'+n);await settle(p)};
function measure(){
 const slide=document.querySelector('.slide'),sr=slide.getBoundingClientRect(),scale=sr.width/1920,overflow=[];
 const es=[...slide.querySelectorAll('.slide-content *, .title-block h2')].filter(e=>getComputedStyle(e).visibility!=='hidden'&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
 for(const e of es){const card=e.closest('.practice-step-card,.install-routes .panel,.workflow-six .panel'),cr=card?.getBoundingClientRect();for(const node of [...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim())){const r=document.createRange();r.selectNodeContents(node);for(const b of r.getClientRects()){if(b.bottom>sr.top+1001*scale||b.right>sr.left+1821*scale||b.left<sr.left+99*scale||cr&&(b.bottom>cr.bottom-scale||b.right>cr.right-scale||b.left<cr.left+scale)){overflow.push({text:node.textContent,bottom:(b.bottom-sr.top)/scale,right:(b.right-sr.left)/scale});break}}}}
 const footer=slide.querySelector('.slide-bottom'),help=slide.querySelector('.practice-help-one'),next=slide.querySelector('.practice-next'),demo=slide.querySelector('.demo-strip');
 return{demoFooterGap:footer&&demo?(footer.getBoundingClientRect().top-demo.getBoundingClientRect().bottom)/scale:null,n:Number(location.hash.slice(1)),viewport:innerWidth,theme:document.querySelector('.deck-app').dataset.deckTheme,mode:document.documentElement.dataset.theme,text:slide.innerText,minFont:Math.min(...es.map(e=>parseFloat(getComputedStyle(e).fontSize))),overflow,footerGap:footer&&help?(footer.getBoundingClientRect().top-help.getBoundingClientRect().bottom)/scale:null,helpGap:help&&next?(help.getBoundingClientRect().top-next.getBoundingClientRect().bottom)/scale:null};
}
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
const c=await browser.newContext({viewport:{width:1920,height:1080},offline:true});c.on('page',p=>{p.on('pageerror',e=>report.errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))report.externalRequests.push(r.url())})});
const p=await c.newPage();await p.goto('file://'+html+'?capture=1#1');await p.waitForSelector('.slide');
for(let n=1;n<=19;n++){await go(p,n);report.layout.push(await p.evaluate(measure));if([1,7,13,14,15,17].includes(n))await p.screenshot({path:path.join(evidence,`after-${String(n).padStart(2,'0')}-1920.png`)});}
for(const [width,height]of[[1366,768],[1280,720],[1024,600],[390,844],[320,640]]){await p.setViewportSize({width,height});for(const n of [1,2,7,14,15,16,17,18,19]){await go(p,n);report.layout.push(await p.evaluate(measure));if((width===1366&&[1,7,13,14,15,17].includes(n))||([7,14,15].includes(n)&&[1280,1024,390,320].includes(width)))await p.screenshot({path:path.join(evidence,`after-${n}-${width}.png`)});}report.checks['viewport'+width]=await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth)}
await p.setViewportSize({width:1920,height:1080});
for(const keys of [['t'],['d'],['t']]){for(const k of keys)await p.keyboard.press(k);for(const n of [1,2,7,14,15,16,17,19]){await go(p,n);report.layout.push(await p.evaluate(measure));}}await p.keyboard.press('d');
const base=report.layout.slice(0,19),text=n=>base[n-1].text;
report.checks.slides19=base.length===19;
report.checks.diagnosticPrompt=['참여자 페이지와 진단 프롬프트','진단 프롬프트','(5분)','질문 3개','내 사용 방식을 한 줄로 정리해 줘요','진단 결과는 제출하지 않아요. 수료와는 관계없어요','회사 자료·실명은 넣지 말고','오늘 챙길 것'].every(t=>text(7).includes(t))&&!/진단 퀴즈|10문항|구글폼|진단 폼/.test(text(7));
report.checks.diagnosticTimeline=text(2).includes('진단 프롬프트')&&!text(2).includes('진단 퀴즈');
// #48 (12/6 17:10, lead): the 14:30 row now reads 회사 원칙은 지침에, 회의록 정리는 스킬로 (no 함께 설치).
report.checks.timeline=['14:30','14:55','회의록 정리는 스킬로','온라인 출석','회사 계정으로 이름을 바꾸지 말고 들어와 주세요'].every(t=>text(2).includes(t));
report.checks.A=['rules.md','지침 넣고 확인','회의록 정리 스킬 저장','확인 질문','확인 질문 2~4과 더 해보기는 15:00 이후에'].every(t=>text(14).includes(t));
report.checks.B=['M1~M12','W1','사내 MCP 안내','G1~G8','M12 · W1 · G8','더 누르지 말고','비밀번호·토큰','진행자 시연','15:00 개별 실습'].every(t=>text(15).includes(t));
report.checks.mission=['세 미션 중 하나','개념 쉽게 풀어 줘 MCP 연결하기','구글폼으로 제출','12월 30일'].every(t=>text(16).includes(t));
report.checks.closing=['12월 18일(금)까지 레인보우','확인 질문 2~4','설치 마무리','〔Claude〕','〔ChatGPT〕','내 진행 보기'].every(t=>text(19).includes(t));
const cfg=await p.evaluate(()=>JSON.parse(document.querySelector('#deck-certification-copy').textContent));
report.checks.certificationConfirmed=cfg.status==='confirmed'&&cfg.groups.length===2&&['핸즈온 결과 + 미션 제출로 뱃지','실습 화면 1장 + 체크리스트'].every(t=>text(17).includes(t))&&!text(17).includes('3/3')&&!text(17).includes('핸즈온 세션 참석')&&!Object.hasOwn(cfg,'quiz')&&!/진단|퀴즈/.test(text(17));
await go(p,17);report.checks.badgeLoaded=await p.locator('.badge-art').evaluate(e=>e.complete&&e.naturalWidth===1024&&e.alt.includes('육각형'));
report.checks.embeddedBadgeMatches=crypto.createHash('sha256').update(Buffer.from(await p.locator('.badge-art').evaluate(e=>e.src.split(',')[1]),'base64')).digest('hex')==='6e028fe23ae3a6de0848b1b629c6603119d3934b2469888581e0dca4dcb7090b';
await p.keyboard.press('h');report.checks.badgeVisibleWithHidePending=await p.locator('.badge-art').evaluate(e=>getComputedStyle(e).visibility==='visible');await p.keyboard.press('h');
await p.keyboard.press('Home');await p.waitForSelector('.slide-1');await p.keyboard.press('End');await p.waitForSelector('.slide-19');report.checks.boundaries=true;
const pp=c.waitForEvent('page');await p.keyboard.press('s');const notes=await pp;await notes.waitForSelector('.speaker-notes');await p.keyboard.press('ArrowLeft');await notes.waitForFunction(()=>location.hash==='#18');await notes.getByRole('button',{name:'다음 →'}).click();await p.waitForSelector('.slide-19');report.checks.notesSync=true;await notes.close();
await p.goto('file://'+html+'?presenter=1#1');await p.waitForSelector('.speaker-notes');for(let n=1;n<=19;n++){await p.evaluate(n=>location.hash=String(n),n);await p.waitForFunction(n=>document.querySelector('.presenter h1')?.textContent.startsWith(n+'.'),n);report.notes.push(await p.locator('.speaker-notes>div').innerText());}
report.checks.attendanceAndRecording=['구글 밋 참석자 목록','이름을 바꾸지','불가피하게','두 회차를 합쳐 12월 18일(금)까지 레인보우'].every(t=>report.notes[0].includes(t));
report.checks.allNotesPresent=report.notes.every(s=>s.trim().length>0);
report.checks.certificationNotesSingleSource=report.notes[16]===cfg.publicNotes;
report.checks.v23NotesAndTerms=report.notes[6].includes('공통과정 프로젝트의 새 대화')&&report.notes[6].includes('질문 3개')&&report.notes[6].includes('제출은 없고 수료와 관계없습니다')&&!/진단 폼|진단 퀴즈|해설/.test(report.notes[6])&&text(14).includes('프로젝트 · 스킬 · MCP')&&report.notes[13].includes('프로젝트 밖 새 대화')&&text(3).includes('원칙이 들어간 내 프로젝트 + 스킬 하나')&&report.notes[18].includes('Step 3까지 못 가신 분')&&report.notes[12].includes('잠시 뒤 시연으로 보여 드리고');
report.checks.diagnosticNotes=['오늘 챙길 것','무엇을 어떻게 전달할지','무엇을 어떻게 연결할지'].every(t=>report.notes[7].includes(t))&&!/진단 퀴즈|진단 폼|퀴즈의 답/.test(report.notes.join(' '));
await p.evaluate(()=>location.hash='7');await p.waitForFunction(()=>document.querySelector('.presenter h1')?.textContent.startsWith('7.'));report.checks.diagnosticTime=(await p.locator('.presenter>div>p').first().innerText()).includes('14:09');
report.checks.wikiWorkflow=['쓰기 말고 읽기만','AI가 위키를 찾아 읽고, 올릴 글은 대화에 쓴다','내가 위키에 붙여 넣어 게시한다'].every(t=>text(13).includes(t));
report.checks.wikiDemo=['핸즈온 B — 함께 설치, 위키는 시연','핸즈온 B · 위키 시연','AI가 찾아 읽고 요약 → 올릴 글은 대화에 → 내가 붙여 넣어 게시','각자는 15:00 개별 실습에서 “읽고 요약”까지','위키에 쓰지 않아요','Cloud 전환','이번 실습과 관계없어요'].every(t=>text(15).includes(t))&&text(2).includes('위키 읽기·게시 시연')&&text(19).includes('〔Claude〕 위키 찾아 읽고 요약하기');
const wikiRequest='위키에서 "클로드 활용법" 페이지를 찾아 읽고, 오늘 처음 Claude를 쓰는 크루가 알아야 할 것 3가지로 요약해 줘. 읽은 페이지 제목도 알려 줘. 위키에는 아무것도 쓰지 마. 페이지를 만들거나 고치지 말고, 결과는 이 대화에만 써 줘.';
report.checks.wikiNotes=report.notes[10].includes('만들면 초안이 아니라 바로 게시')&&report.notes[11].includes('AI는 읽고 글을 대화에 써 주는 데까지')&&['위키에 쓰지 말고 대화에만','위키에 붙여 넣어 게시'].every(t=>report.notes[12].includes(t))&&['찾기·읽기 도구','만들기·고치기 창이면 승인하지','제가 위키에서 직접 붙여 넣고 게시','각자 실습에서는 위키에 쓰지 않습니다',wikiRequest].every(t=>report.notes[14].includes(t));
report.checks.noWikiDraftFlow=!/위키 초안|초안으로만 저장|위키에 초안으로 저장|게시 말고 초안으로/.test(base.map(x=>x.text).join(' ')+report.notes.join(' '));
report.checks.missionOfficialName=text(16).includes('문서 속 춘식이를 찾아라');
const raw=fs.readFileSync(html,'utf8');report.checks.noFormStepTotals=base.every(x=>!/[123]\/3/.test(x.text))&&report.notes.every(x=>!/[123]\/3/.test(x));report.checks.noPrivateSource=!/Q\d+ 정답|퀴즈 Q\d|Jamie|진행자용|\[확인 필요|팀장|14:52:00|12월 28일/.test(raw);
report.checks.noInternalURLs=!/(meet\.google\.com|atlassian\.net|\/Users\/|localhost|127\.0\.0\.1|forms\.gle|docs\.google\.com\/forms)/.test(raw);
report.checks.fits=report.layout.every(x=>!x.overflow.length);report.checks.handsonFooterClearance=report.layout.filter(x=>x.n===14).every(x=>x.footerGap>=32&&x.helpGap>=15.9);report.checks.wikiDemoFooterClearance=report.layout.filter(x=>x.n===15).every(x=>x.demoFooterGap>=32);report.checks.minimum24=report.layout.every(x=>x.minFont>=24);report.checks.noErrors=report.errors.length===0;report.checks.offline=report.externalRequests.length===0;
fs.writeFileSync(path.join(evidence,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:Object.values(report.checks).filter(Boolean).length,failed:Object.entries(report.checks).filter(([,v])=>!v).map(([k])=>k),layoutCases:report.layout.length,overflows:report.layout.filter(x=>x.overflow.length).map(x=>({n:x.n,viewport:x.viewport,overflow:x.overflow})),errors:report.errors,sha256:report.sha256},null,2));if(Object.values(report.checks).some(v=>!v))process.exitCode=1;
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
