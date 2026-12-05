// Claude-only optional upload guidance must copy valid four-line frontmatter.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let server,browser,checks=0;const errors=[];
const check=(name,v)=>{assert.ok(v,name);checks++;};
const expected='---\nname: course-ai-rules\ndescription: 업무를 도울 때 먼저 확인하는 AI 활용 원칙. 개인 계정·키, 민감정보, 근거 없는 숫자, 넓은 권한 요청이 오면 멈추고 묻는다.\n---';
(async()=>{
 server=http.createServer((req,res)=>{try{let p=new URL(req.url,'http://local').pathname;if(p.endsWith('/'))p+='index.html';res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript':p.endsWith('.woff2')?'font/woff2':'application/octet-stream');res.end(fs.readFileSync(path.join(root,p)));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({channel:'chrome',headless:true});
 for(const width of [1366,390,320])for(const os of ['Mac','Windows'])for(const tool of ['Claude','ChatGPT']){
  const p=await browser.newPage({viewport:{width,height:900}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.__copies=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>__copies.push(s)}});});
  await p.goto('http://127.0.0.1:'+server.address().port+'/participant/?os='+os+'&tool='+tool+'#step2/verify/5');
  const upload=p.locator('.lesson-fold').filter({hasText:'스킬을 파일로 올려 보기'});
  check('upload fold only in Claude '+width+os+tool,await upload.count()===(tool==='Claude'?1:0));
  if(tool==='Claude'){
   check('upload starts folded '+width+os,!await upload.locator('pre').isVisible());await upload.locator('summary').focus();await p.keyboard.press('Enter');
   check('keyboard reveals upload '+width+os,await upload.locator('pre').isVisible());await upload.locator('[data-copy]').click();
   check('copy four exact frontmatter lines '+width+os,await p.evaluate(()=>__copies.at(-1))===expected);
   check('success and recovery follow copy '+width+os,await upload.evaluate(e=>{const pre=e.querySelector('pre'),ps=[...e.querySelectorAll('p')];return ps.filter(p=>/이렇게 나오면 성공|다르면/.test(p.innerText)).every(p=>!!(pre.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING));}));
  }
  check('no upload page overflow '+width+os+tool,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.evaluate(()=>CourseTutorial.go('step2/prepare/0'));await p.waitForFunction(()=>document.querySelector('main').dataset.route==='step2/prepare/0');
  check('no menu capture placeholders '+width+os+tool,!/\[메뉴\s*:|\[확인 필요/.test(await p.locator('main').innerText()));
  check('upload table row only for supported Claude flow '+width+os+tool,await p.locator('.prose table tbody tr').count()===(tool==='Claude'?3:2));
  check('concept page no overflow '+width+os+tool,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.close();
 }
 check('no runtime errors',errors.length===0);console.log(JSON.stringify({checks,screens:24,errors}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
