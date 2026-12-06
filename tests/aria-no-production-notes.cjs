// QA3 19b: screen-reader text (aria-label, alt) carries user-facing descriptions, not shooting/production notes.
const path=require('path'),assert=require('node:assert/strict');const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../docs');const NOTE=/촬영|대기|W-0c|TODO|제작 메모|캡처 예정/;
(async()=>{const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:1280,height:900}});const bad=[];let seen=0;
 const fs=require('fs');const html=fs.readFileSync(path.join(root,'setup/index.html'),'utf8');const data=JSON.parse(html.match(/<script id="guide-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g,'</'));
 for(const [type,cards] of Object.entries(data))for(const c of cards){await p.goto('file://'+path.join(root,'setup/index.html')+'#'+type+'/'+c.id);await p.waitForTimeout(80);
   const t=await p.evaluate(()=>[...document.querySelectorAll('main [aria-label],main img[alt],[role=img][aria-label]')].map(e=>e.getAttribute('aria-label')||e.getAttribute('alt')));
   seen+=t.length;for(const x of t)if(NOTE.test(x))bad.push(type+'/'+c.id+': '+x);}
 await b.close();assert.ok(seen>0);assert.deepEqual([...new Set(bad)],[],'production notes in screen-reader text');console.log(JSON.stringify({labels:seen,bad:0}));})().catch(e=>{console.error(e);process.exit(1);});
