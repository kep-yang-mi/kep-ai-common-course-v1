// QA2 D (12/6): Mac·Claude M1 links the official app download; M3 links the official uv install guide (lead list item 6). Commands stay off the page (setup-guide 'no unattended installation commands').
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let checks=0;const check=(n,v)=>{assert.ok(v,n);checks++;};const errors=[],external=[];
const server=http.createServer((req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const b=fs.readFileSync(path.join(root,p));res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.png')?'image/png':p.endsWith('.webp')?'image/webp':'application/octet-stream');res.end(b);}catch{res.statusCode=404;res.end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({channel:'chrome',headless:true});
 try{for(const w of [1280,390]){const ctx=await browser.newContext({viewport:{width:w,height:900},permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url());});
  await p.goto(origin+'/setup/#MC/M1');await p.waitForSelector('#card-title');
  const a1=p.locator('.official-link a');check('M1 official download link '+w,await a1.count()===1&&(await a1.getAttribute('href'))==='https://claude.ai/download'&&(await a1.getAttribute('target'))==='_blank'&&(await a1.getAttribute('rel')).includes('noopener'));
  check('M1 note points at the link '+w,(await p.locator('.card .note').first().innerText()).includes('공식 내려받기 페이지'));
  await p.goto(origin+'/setup/#MC/M3');await p.waitForFunction(()=>document.getElementById('card-title')?.textContent.includes('설치 명령'));
  check('M3 note sends to the official guide '+w,(await p.locator('.card .note').first().innerText()).includes('uv 공식 설치 안내에서 macOS 설치 명령을 복사'));
  const a3=p.locator('.official-link a');check('M3 official uv guide '+w,(await a3.getAttribute('href'))==='https://docs.astral.sh/uv/getting-started/installation/'&&(await a3.getAttribute('target'))==='_blank');
  check('M3 check step stays (uvx --version) '+w,(await p.locator('.card').innerText()).includes('uvx --version'));
  check('no overflow '+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();}
  const src=fs.readFileSync(path.join(root,'setup/index.html'),'utf8');const links=[...src.matchAll(/"href":"(https:[^"]+)"/g)].map(m=>m[1]);check('only official addresses in card links',links.every(h=>/^https:\/\/(claude\.ai|docs\.astral\.sh)\//.test(h)||['https://chatgpt.com/download/','https://confluence.atlassian.com/enterprise/using-personal-access-tokens-1026032365.html'].includes(h)) /* QA3 6c·4c (12/6): ChatGPT app download and Atlassian's token create/revoke page */);
  check('no runtime errors',errors.length===0);check('no external requests',external.length===0);console.log(JSON.stringify({checks,errors,external}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
