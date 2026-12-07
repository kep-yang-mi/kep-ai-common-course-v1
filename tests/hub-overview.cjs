// 12/7 (lead): the hub introduction under the hero is two lists, the same in every environment:
// left "오늘 학습 아이템" (item names in bold), right "이 과정을 마치면" with the "오늘 배우는 것" line.
// The tools box, the "원문과 맞는지" line and the four hero chips are gone; the hero keeps its height on wide screens.
const assert=require('assert/strict');const path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const ITEMS=[['프로젝트','한 업무의 대화와 자료를 모아서 언제라도 맥락을 이해하게 합니다.'],['프로젝트 지침','이 프로젝트에서 늘 지킬 기준을 셋팅합니다.'],['스킬','여러 대화에서 같은 절차를 재사용할 수 있는 방법을 배웁니다.'],['MCP 연결 (선택)','다른 서비스와 도구를 연결하여 사용합니다']];
const OUTCOME=['업무마다 프로젝트를 만들고, 원하는 결과를 얻도록 부탁해요.','회사 원칙은 지침에, 자주 하는 일은 스킬에 저장해 여러 대화에서 다시 써요.','결과는 내가 확인하고, 내일 내 업무 프로젝트에 써요.'];
(async()=>{const b=await chromium.launch({channel:'chrome'});const errors=[];
try{for(const w of [1280,390])for(const os of ['Mac','Windows'])for(const tool of ['Claude','ChatGPT']){
  const p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(__dirname,'../docs/participant/index.html')+`?os=${os}&tool=${tool}#overview`);await p.waitForSelector('.about');
  const r=await p.evaluate(()=>{const cols=[...document.querySelectorAll('.about > div')];return{n:cols.length,titles:cols.map(c=>c.querySelector(':scope > b').innerText),
   items:[...cols[0].querySelectorAll('li')].map(li=>[li.querySelector('b').innerText,li.innerText]),outcome:[...cols[1].querySelectorAll('li')].map(li=>li.innerText),learn:cols[1].querySelector(':scope > p').innerText,
   about:document.querySelector('.about').innerText,chips:document.querySelectorAll('.hub .hero li, .hub .skills').length,hero:document.querySelector('.hub .hero').getBoundingClientRect().height,
   heroBits:document.querySelector('.hub .hero h1')?.innerText==='AI 공통과정'&&document.querySelector('.hub .hero .hero-badge')?.innerText==='Pilot'&&!!document.querySelector('.hub .hero .intro')&&!!document.querySelector('.hub .hero-art img'),overflow:document.documentElement.scrollWidth>innerWidth};});
  const tag=`${w} ${os}/${tool}`;
  assert.equal(r.n,2,tag+' two columns');assert.deepEqual(r.titles,['오늘 학습 아이템','이 과정을 마치면'],tag+' titles');
  assert.deepEqual(r.items,ITEMS.map(([b,t])=>[b,b+': '+t]),tag+' learning items word for word, names bold');
  assert.deepEqual(r.outcome,OUTCOME,tag+' outcome list');assert.equal(r.learn,'오늘 배우는 것 · 프로젝트를 만들고 회의록 정리 스킬을 저장한 뒤, 결과를 확인해요.',tag+' learn line');
  assert.ok(!/오늘 쓰는 도구|맡기는 일에 따라|원문과 맞는지|Claude Code|Codex|CLI/.test(r.about),tag+' old tools text gone');
  assert.ok(!/[—–-]\s*$/.test(r.about.trim()),tag+' no trailing dash');
  assert.equal(r.chips,0,tag+' hero chips removed');assert.ok(r.heroBits,tag+' hero: Pilot badge, title AI 공통과정, intro and picture kept');assert.ok(!r.overflow,tag+' no sideways scroll');
  if(w===1280)assert.ok(r.hero>=300,tag+' hero keeps its height without the chips ('+r.hero+')');
  await p.close();}
  assert.deepEqual(errors,[]);console.log('PASS hub-overview');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
