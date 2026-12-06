// Windows Claude follows the internal notice; all other environments retain their data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),crypto=require('crypto'),http=require('http');
const root=path.resolve(__dirname,'../docs'),out=process.env.WINDOWS_MCP_EVIDENCE||fs.mkdtempSync('/tmp/windows-mcp-');fs.mkdirSync(out,{recursive:true});
const load=(f,id)=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</script>'))[1]);
const guide=load('setup/index.html','guide-data'),course=load('participant/index.html','course-data');
// QA3 2b·2c (12/6): the notice points to the 아지트 공지 only; W1 lists file location, read-only line, tray quit and the three-step check.
const notice="Windows는 사내에 배포된 MCP 안내로 설치해요. 안내 위치는 아지트 공지에서 확인하세요. 설치가 막히면 우회하지 말고 진행자에게 알려 주세요.";
// 12/4 lead wash reworded the participant page notice; the setup guide keeps the sentence above.
const participantNotice="Windows는 두 단계예요. ① Claude 데스크톱 앱 설치는 준비 단계에서 끝내요. ② 위키 연결(사내 MCP)은 아지트 공지의 안내대로 설치해요. 그다음 사전 설치 가이드북 W1에서 설정 파일 위치, 읽기 전용 설정, 앱 완전 종료 후 다시 열기, 연결 확인을 차례로 해요.";
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
// QA3 5a (12/6): connection is checked in three steps (server running, no write tools, read a training page); stop if write tools appear.
const common={"after":"①·②가 맞으면 연결 준비가 끝난 거예요. ③은 참여자 페이지 Step 3에서 해요.","stop":"목록이 없거나 오류가 뜨면 멈추세요. 도구 목록에 페이지 만들기·수정·게시 같은 쓰기 도구가 보여도 아무것도 실행하지 말고 멈추세요. 설정 파일의 \"READ_ONLY_MODE\": \"true\" 줄을 확인하거나 진행자에게 알려 주세요.","wiki":"위키에서 \"클로드 활용법\" 페이지를 찾아 읽고, 오늘 처음 Claude를 쓰는 크루가 알아야 할 것 3가지로 요약해 줘. 읽은 페이지 제목도 알려 줘. 위키에는 아무것도 쓰지 마. 페이지를 만들거나 고치지 말고, 결과는 이 대화에만 써 줘."};
assert.equal(guide.WC[0].after,common.after);assert.equal(guide.WC[0].stop,common.stop);
let server,browser;const rows=[],errors=[],bad=[],external=[];
(async()=>{assert.equal(guide.WC.length,1,'one Windows Claude notice');assert.equal(guide.WC[0].id,'W1');assert.ok(!guide['WC-S'],'retired script branch removed');
assert.ok(Object.values(guide.WC[0]).every(value=>typeof value!=='string'||!/https?:|\[[^\]]*(?:링크|URL)[^\]]*\]|Jamie|jamie/.test(value)));assert.ok(!guide.WC[0].config,'no duplicate Windows installation JSON');
server=http.createServer((req,res)=>{try{let n=new URL(req.url,'http://local').pathname;if(n.endsWith('/'))n+='index.html';const f=path.join(root,n);res.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.css')?'text/css':f.endsWith('.js')?'text/javascript; charset=utf-8':f.endsWith('.woff2')?'font/woff2':'image/png');res.end(fs.readFileSync(f))}catch{res.statusCode=404;res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url())});
for(const width of [1366,390,320]){await p.setViewportSize({width,height:900});
 for(const route of ['WC/W1','WC/W0',...Array.from({length:10},(_,i)=>'WC/H'+(i+1)),'WC-S/W0',...Array.from({length:5},(_,i)=>'WC-S/S'+(i+1))]){
  await p.goto(origin+'/setup/index.html#'+route);await p.waitForFunction(()=>location.hash==='#WC/W1'&&document.querySelector('.card-number')?.textContent==='W1');const text=await p.locator('main').innerText();assert.ok(text.includes(notice));assert.ok(text.includes('"READ_ONLY_MODE": "true"'));assert.ok(text.includes(common.stop));assert.ok(text.includes(common.after));assert.equal(await p.locator('#script-branch,.placeholder-action,.capture-placeholder,[data-copy-config]').count(),0);assert.equal(await p.locator('#card-jump option').count(),1);assert.ok(!/H1~H10|S1~S5|PowerShell|수동 H 카드|설치 스크립트/.test(text));assert.ok((await p.locator('a').evaluateAll(es=>es.map(e=>e.href))).every(url=>url.startsWith(origin)));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));rows.push({width,route,canonical:'WC/W1'});
 }
 await p.screenshot({path:path.join(out,'guide-WC-'+width+'.png'),fullPage:true});await p.locator('#confirm').check();await p.reload();assert.ok(!await p.locator('#confirm').isChecked());
 for(const [os,tool]of [['Windows','Claude'],['Mac','Claude'],['Windows','ChatGPT'],['Mac','ChatGPT']]){
  await p.goto(origin+'/participant/index.html?os='+os+'&tool='+tool+'#step3/prepare/0');await p.waitForSelector('h1');const text=await p.locator('main').innerText();const isWC=os==='Windows'&&tool==='Claude';assert.equal(text.includes(participantNotice),isWC);if(isWC){assert.ok(!/uvx --version|brew|PowerShell|설치 스크립트/.test(text));assert.ok(text.includes('"READ_ONLY_MODE": "true"'));const link=p.locator('.notice a[href*="../setup/"]'); /* QA 12/6 D4: a second link sits under the body */assert.ok((await link.getAttribute('href')).endsWith('#WC/W1'));assert.ok((await link.innerText()).includes('설치 뒤 연결 확인'));await p.screenshot({path:path.join(out,'participant-WC-'+width+'.png'),fullPage:true});}
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));rows.push({width,os,tool});
 }
 await p.goto(origin+'/participant/index.html?os=Windows&tool=Claude#step3/build/2');await p.waitForSelector('[data-copy]');assert.ok((await p.locator('.copybox pre').innerText()).includes(common.wiki));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
}
assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({rows,errors,bad,external},null,2));console.log(JSON.stringify({screens:rows.length,errors,bad,external}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
