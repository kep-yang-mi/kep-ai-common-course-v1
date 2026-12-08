// 12/7 (lead QA): a menu path is one chip group (words are never split across chips), and inline names that
// contain Korean are not set in monospace (only English names such as meeting-notes use the code font).
// Every participant screen in all four environments.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const page=path.resolve(__dirname,'../docs/participant/index.html');
const course=JSON.parse(fs.readFileSync(page,'utf8').match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const routes=course.steps.flatMap(s=>Object.entries(s.sections||{}).flatMap(([k,v])=>v.map((_,i)=>s.id+'/'+k+'/'+i)));
let checks=0,screens=0;const bad=[],errors=[];
(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:1280,height:900}});p.on('pageerror',e=>errors.push(e.message));
 try{for(const[os,tool]of[['Mac','Claude'],['Windows','Claude'],['Mac','ChatGPT'],['Windows','ChatGPT']]){await p.goto('file://'+page+`?os=${os}&tool=${tool}#${routes[0]}`);await p.reload();
  for(const r of routes){await p.evaluate(r=>{location.hash='#'+r},r);await p.waitForFunction(r=>document.querySelector('main')?.dataset.route===r,r);screens++;
   const found=await p.evaluate(()=>{document.querySelectorAll('main details').forEach(d=>d.open=true);const out=[];
    document.querySelectorAll('main .menu-path').forEach(m=>{const chips=[...m.querySelectorAll('.menu-chip')].map(c=>c.textContent);
     const next=m.nextSibling,prev=m.previousSibling;
     if(next&&next.nodeType===3&&/^\s+$/.test(next.textContent)&&next.nextSibling?.classList?.contains('menu-path'))out.push('two chip groups side by side: '+chips.join(' › '));
     if(chips.some((c,i)=>c==='지정'||(c==='+'&&chips[i+1]==='추가')))out.push('word split across chips: '+chips.join(' › '));/* 12/8: Claude 새 메뉴 '플러그인 › Skills › 추가'의 '추가'는 그 자체로 한 메뉴라 따로 칩이 맞다. 옛 '+ 추가'가 '+'·'추가'로 쪼개지는 것만 잡는다('프로젝트 › +'의 '+'는 버튼 하나라 정상). */
     if(prev&&prev.nodeType===3&&/(사용자|\+)\s$/.test(prev.textContent))out.push('menu word left outside the chip: '+prev.textContent.slice(-8)+'['+chips.join(' › ')+']');});
    document.querySelectorAll('main code').forEach(c=>{if(/[가-힣]/.test(c.textContent)&&/monospace/.test(getComputedStyle(c).fontFamily))out.push('Korean in monospace: '+c.textContent.slice(0,40));});
    return out;});checks++;found.forEach(t=>bad.push(os+'/'+tool+' #'+r+': '+t));}}
  // the two spots reported
  await p.goto('file://'+page+'?os=Mac&tool=Claude#step2/build/4');await p.reload();await p.waitForSelector('main .difference');
  const diff=await p.locator('main .difference .menu-path').allInnerTexts();checks++;assert.deepEqual(diff.map(t=>t.replace(/\s+/g,' ').trim()),['플러그인 › Skills › 추가 › Claude로 만들기'],'막히면: one chip group for the whole path (12/8 Claude 플러그인 메뉴)');
  const codes=await p.locator('main code').evaluateAll(l=>l.map(c=>c.textContent));checks++;assert.ok(codes.includes('meeting-notes')&&!codes.some(t=>t.includes('회의록 정리')),'only the English skill name is code: '+codes);
  checks++;assert.ok((await p.locator('main').innerText()).includes('회의록 정리(meeting-notes)'),'name reads 회의록 정리(meeting-notes)');
  checks++;assert.deepEqual(bad,[],bad.slice(0,10).join('\n'));checks++;assert.deepEqual(errors,[]);
  console.log(JSON.stringify({checks,screens,bad,errors}));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
