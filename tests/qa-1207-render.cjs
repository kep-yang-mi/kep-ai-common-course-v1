// QA 12/7 (lead, 4 environments): no raw **, <br> or backticks on any participant screen, and the
// '이 화면 완료' check survives a reload in the same browser.
const assert=require('assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const page=path.resolve(__dirname,'../docs/participant/index.html');
const d=JSON.parse(fs.readFileSync(page,'utf8').match(/<script id="course-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const routes=['overview'];for(const s of d.steps){routes.push(s.id);for(const [sec,arr] of Object.entries(s.sections||{}))(arr||[]).forEach((_,i)=>routes.push(s.id+'/'+sec+'/'+i));}
(async()=>{const b=await chromium.launch({channel:'chrome'});const hits=[],errors=[];let screens=0;
try{
for(const os of ['Mac','Windows'])for(const tool of ['Claude','ChatGPT']){
  const ctx=await b.newContext({viewport:{width:1280,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  for(const r of routes){await p.goto('file://'+page+'?os='+os+'&tool='+tool+'#'+r);await p.waitForTimeout(40);screens++;
    const found=await p.evaluate(()=>{document.querySelectorAll('details').forEach(x=>x.open=true);const out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
      while(n=w.nextNode()){if(n.parentElement.closest('pre,code,script,style'))continue;if(/\*\*|<br\s*\/?>|`/i.test(n.textContent))out.push(n.textContent.trim().slice(0,80));}return out;});
    found.forEach(t=>hits.push(os+'/'+tool+' #'+r+': '+t));}
  // the three spots the lead reported now render bold text
  /* 12/7: the first-screen guide is removed; the same submission sentence renders bold on the finish screen */await p.goto('file://'+page+'?os='+os+'&tool='+tool+'#finish/prepare/0');await p.reload();assert.ok((await p.locator('main strong').allInnerTexts()).includes('Step 2 체크리스트 화면 1장과 미션 1개'),'실습 안내 bold');
  await p.goto('file://'+page+'?os='+os+'&tool='+tool+'#step2/prepare/0');assert.ok(await p.locator('.frame-keep strong').count()>=2,'Step 2 알아 두기 bold');
  await p.goto('file://'+page+'?os='+os+'&tool='+tool+'#finish/wrap/0');const op=p.locator('.one-page li',{hasText:'프로젝트 지침'});assert.equal(await op.locator('strong').count(),2,'마무리 한 장 bold');assert.equal(await op.locator('br').count(),1,'마무리 한 장 line break');
  // completion check persists across reload, per environment
  await p.goto('file://'+page+'?os='+os+'&tool='+tool+'#step2/build/0');const box=p.locator('label.confirm input[data-check]');await box.waitFor();
  assert.equal(await box.isChecked(),false);await box.check();await p.reload();await box.waitFor();assert.equal(await box.isChecked(),true,os+tool+' checked after reload');
  await p.goto('file://'+page+'?os='+os+'&tool='+tool+'#step2/build/1');await p.goBack();await box.waitFor();assert.equal(await box.isChecked(),true,'kept after moving');
  await box.uncheck();await p.reload();await box.waitFor();assert.equal(await box.isChecked(),false,os+tool+' unchecked after reload');
  await box.check();const other=(tool==='Claude'?'ChatGPT':'Claude');await p.goto('file://'+page+'?os='+os+'&tool='+other+'#step2/build/0');await box.waitFor();
  assert.equal(await box.isChecked(),false,'other environment is separate');
  await ctx.close();}
// 마무리 한 장 at 390/320: words do not break mid-word (keep-all), nothing overflows.
for(const w of [390,320]){const ctx=await b.newContext({viewport:{width:w,height:900}});const p=await ctx.newPage();await p.goto('file://'+page+'?os=Mac&tool=Claude#finish/wrap/0');await p.locator('.one-page').waitFor();
  const r=await p.evaluate(()=>{const li=[...document.querySelectorAll('.one-page li')].find(l=>l.textContent.includes('→ 스킬'));const s=li.querySelectorAll('strong');return {lines:s[s.length-1].getClientRects().length,ovf:document.documentElement.scrollWidth>innerWidth,wb:getComputedStyle(li).wordBreak};});
  assert.deepEqual(r,{lines:1,ovf:false,wb:'keep-all'},'one-page keep-all '+w);await ctx.close();}
assert.deepEqual(hits,[],'raw markup shown');assert.deepEqual(errors,[]);
console.log(JSON.stringify({screens,hits:0,persist:'ok'}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
