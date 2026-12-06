// QA3 19c: at 375px (and 320px) the copy button text stays on one line and the head does not overflow.
// Covers every participant screen in both tools and every setup guide card.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../docs');
const d=JSON.parse(fs.readFileSync(path.join(root,'participant/index.html'),'utf8').match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g,'</'));
const wrapped=()=>[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/복사/.test(x.textContent)).filter(x=>{const r=document.createRange();r.selectNodeContents(x);return new Set([...r.getClientRects()].map(q=>Math.round(q.top))).size>1;}).map(x=>x.textContent.trim());
(async()=>{const b=await chromium.launch({channel:'chrome'});const bad=[];let screens=0;
 for(const width of [375,320])for(const tool of ['Claude','ChatGPT']){const p=await b.newPage({viewport:{width,height:800}});
  await p.goto('file://'+path.join(root,'participant/index.html')+'?os=Mac&tool='+tool+'#overview');await p.waitForTimeout(300);
  for(const st of d.steps)for(const ph of ['prepare','overview','build','verify','wrap']){const n=Math.max((st.sections[ph]||[]).length,(st.sectionsByTool?.[tool]?.[ph]||[]).length);
   for(let i=0;i<n;i++){const r=st.id+'/'+ph+'/'+i;await p.evaluate(r=>CourseTutorial.go(r),r);await p.waitForTimeout(40);screens++;
    const w=await p.evaluate(wrapped);if(w.length)bad.push(width+' '+tool+' '+r+' '+w.join('|'));
    if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))bad.push(width+' '+tool+' '+r+' overflow');}}
  await p.close();}
 const p=await b.newPage({viewport:{width:375,height:800}});await p.goto('file://'+path.join(root,'setup/index.html'));await p.waitForTimeout(300);
 const cards=await p.evaluate(()=>[...document.querySelectorAll('a[href*="#"]')].map(a=>a.getAttribute('href')).filter(h=>/#(MC|WC|MG|WG)\/\w+$/.test(h)));
 for(const h of [...new Set(cards)]){await p.evaluate(h=>{location.hash=h.split('#')[1];},h);await p.waitForTimeout(80);screens++;const w=await p.evaluate(wrapped);if(w.length)bad.push('setup '+h+' '+w.join('|'));}
 await b.close();assert.deepEqual(bad,[],'copy button wraps');console.log(JSON.stringify({screens,bad:0}));})().catch(e=>{console.error(e);process.exit(1);});
