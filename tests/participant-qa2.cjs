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
  for(const[tool,s3]of[['Claude','내 결과를 체크리스트와 대조하세요'],['ChatGPT','차이를 원본에서 확인']]){
    const p=await page('?os=Mac&tool='+tool+'#finish/verify/0');
    const a=p.locator('main .prose a[href="#step3/verify/0"]');check('A1 '+tool+' body names the real Step 3 screen',(await a.innerText()).includes(s3));
    check('A1 '+tool+' body links the Step 2 fallback',await p.locator('main .prose a[href="#step2/verify/5"]').count()===1);
    if(tool==='ChatGPT')check('A1 ChatGPT body has no Claude screen name for Step 3',!(await p.locator('main .prose').innerText()).includes('Step 3 “내 결과를 체크리스트와 대조하세요”'));
    await p.goto(origin+'/participant/?os=Mac&tool='+tool+'#finish/build/0');await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='finish/build/0');
    await p.locator('[data-personal="mission"]').click();const note=await p.locator('#personal-note').innerText();
    check('A1 '+tool+' popup names the real Step 3 screen',note.includes('Step 3 "'+s3+'"'));
    const go=p.locator('#personal-routes a[href="#step3/verify/0"]');check('A1 '+tool+' popup shortcut',(await go.innerText()).includes(s3));
    await go.click();await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step3/verify/0');
    check('A1 '+tool+' shortcut lands on that screen and closes the popup',(await p.locator('main h1').innerText())===s3&&await p.locator('dialog[open]').count()===0);
    const s2=await p.evaluate(()=>{location.hash='step2/verify/5';});await p.waitForFunction(()=>document.querySelector('main')?.dataset.route==='step2/verify/5');
    check('A1 '+tool+' Step 2 fallback title matches',(await p.locator('main h1').innerText())==='내 결과를 체크리스트와 대조하세요');
    await p.context().close();}
});

block('Ryan line in ChatGPT Step 3 (lead 12/6 12:04): transaction story, Claude unchanged',async()=>{
  for(const[tool,line]of[['ChatGPT','거래 내역을 복사해 붙이다 보니, 정작 일을 시작하기도 전에 지쳤어요.'],['Claude','위키를 찾아 옮겨 붙이다 보니, 정작 일을 시작하기도 전에 지쳤어요.']]){const p=await page('?os=Mac&tool='+tool+'#step3/prepare/0');
    check('Ryan situation '+tool,(await p.locator('.frame-situation').innerText())===line);if(tool==='ChatGPT')check('no wiki in ChatGPT Ryan story',!(await p.locator('.frame-story').innerText()).includes('위키'));await p.context().close();}
});

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({channel:'chrome',headless:true});
for(const[name,f]of blocks){try{await f();}catch(e){console.error('FAILED in block: '+name);throw e;}}
check('no runtime errors',errors.length===0);console.log(JSON.stringify({checks,blocks:blocks.length,errors}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server.close();});
