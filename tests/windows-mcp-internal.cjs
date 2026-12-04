// Windows Claude follows the internal notice; all other environments retain their data.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),crypto=require('crypto'),http=require('http');
const root=path.resolve(__dirname,'../docs'),out=process.env.WINDOWS_MCP_EVIDENCE||fs.mkdtempSync('/tmp/windows-mcp-');fs.mkdirSync(out,{recursive:true});
const load=(f,id)=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)</script>'))[1]);
const guide=load('setup/index.html','guide-data'),course=load('participant/index.html','course-data');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'participant/index.html'))).digest('hex'),'09b6589b714d99402ac01bed05b7cc1884ec5e0d2979a1075a422c46257ba65c','participant file deferred and byte-identical to main');
const notice='Windows는 사내에 배포된 MCP 안내를 따라 설치해요. 링크는 사내 공지·아지트 글에 있어요.';
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const unchanged = {"MC":"294741eb0fa2a415cccba1978a1a4005653c9d587dd4a4bbc1657324ad58ea46","MG":"f259a38f1b20b46a5fd6eb43bada4f8d73fbf6384f1a785aeb72cede9ac08625","WG":"7db4bf7efc0d610e1e8c5d1c54137182284fa8289a7b32f46eb7408c65a50998","sections":"9723f66fea9a6a1c30246767fd590d2077ff3e88b59d56a25a1dae58421bcb56","sectionsByTool":"275fe088230d9bf161c57bdbaff09ada590f4d7bfc3685f2e81bb24bae1dcfbd"};
let server,browser;const rows=[],errors=[],bad=[],external=[];
(async()=>{assert.equal(guide.WC.length,1,'one Windows Claude notice');assert.equal(guide.WC[0].id,'W1');assert.ok(!guide['WC-S'],'retired script branch removed');
for(const key of ['MC','MG','WG'])assert.equal(sha(guide[key]),unchanged[key],key+' data unchanged');
assert.equal(sha(course.steps[3].sections),unchanged.sections);assert.equal(sha(course.steps[3].sectionsByTool),unchanged.sectionsByTool);
assert.ok(Object.values(guide.WC[0]).every(value=>typeof value!=='string'||!/https?:|\[[^\]]*(?:링크|URL)[^\]]*\]|Jamie|jamie/.test(value)));assert.ok(!guide.WC[0].config,'no duplicate Windows installation JSON');
server=http.createServer((req,res)=>{try{let n=new URL(req.url,'http://local').pathname;if(n.endsWith('/'))n+='index.html';const f=path.join(root,n);res.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'text/javascript; charset=utf-8':f.endsWith('.woff2')?'font/woff2':'image/png');res.end(fs.readFileSync(f))}catch{res.statusCode=404;res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
browser=await chromium.launch({channel:'chrome',headless:true});const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.url())});p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url())});
for(const width of [1366,390,320]){await p.setViewportSize({width,height:900});
 for(const route of ['WC/W1','WC/W0',...Array.from({length:10},(_,i)=>'WC/H'+(i+1)),'WC-S/W0',...Array.from({length:5},(_,i)=>'WC-S/S'+(i+1))]){
  await p.goto(origin+'/setup/index.html#'+route);await p.waitForFunction(()=>location.hash==='#WC/W1'&&document.querySelector('.card-number')?.textContent==='W1');const text=await p.locator('main').innerText();assert.ok(text.includes(notice));assert.ok(text.includes('"READ_ONLY_MODE": "true"'));assert.ok(text.includes('만들기·고치기 같은 쓰기 도구가 보이면 멈춰요.'));assert.ok(text.includes('도구 목록에 페이지 만들기·고치기 도구가 없으면 정상이에요'));assert.equal(await p.locator('#script-branch,.placeholder-action,.capture-placeholder,[data-copy-config]').count(),0);assert.equal(await p.locator('#card-jump option').count(),1);assert.ok(!/H1~H10|S1~S5|PowerShell|수동 H 카드|설치 스크립트/.test(text));assert.ok((await p.locator('a').evaluateAll(es=>es.map(e=>e.href))).every(url=>url.startsWith(origin)));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));rows.push({width,route,canonical:'WC/W1'});
 }
 await p.screenshot({path:path.join(out,'guide-WC-'+width+'.png'),fullPage:true});await p.locator('#confirm').check();await p.reload();assert.ok(!await p.locator('#confirm').isChecked());
 await p.goto(origin+'/participant/index.html?os=Windows&tool=Claude#step3/prepare/0');await p.waitForSelector('h1');const link=p.locator('a[href*="../setup/"]');const popup=p.waitForEvent('popup');await link.click();const q=await popup;await q.waitForURL('**#WC/W1');assert.ok((await q.locator('main').innerText()).includes(notice));assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth===innerWidth));await q.close();rows.push({width,unchangedParticipantOpensCurrentGuide:true});
}
assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({rows,errors,bad,external},null,2));console.log(JSON.stringify({screens:rows.length,errors,bad,external}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
