// A participant follows one card at a time, changes environment and returns to Step 3.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../docs'),out=process.env.SETUP_EVIDENCE||fs.mkdtempSync(path.join(require('os').tmpdir(),'setup-guide-'));fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(root,'setup/index.html'),'utf8');
const data=JSON.parse(html.match(/<script id="guide-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const rows=[],errors=[],network=[],checks=[];let browser,server;
function check(name,value){assert.ok(value,name);checks.push(name);}
(async()=>{
server=http.createServer((req,res)=>{try{const file=path.join(root,new URL(req.url,'http://local').pathname);res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css':file.endsWith('.woff2')?'font/woff2':'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1366,height:1000},reducedMotion:'reduce'});
const installURL='https://chatgpt.com/download/';
await page.context().route(installURL,r=>r.fulfill({status:200,contentType:'text/html',body:'<title>Official download link test</title>'}));
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url()!==origin+'/setup/index.html'&&!Object.values(data).flat().flatMap(c=>c.images||[]).some(image=>[image.src,image.preview?.src].filter(Boolean).some(src=>new URL(src,origin+'/setup/index.html').href===r.url()))/* 12/7: carousel shows the preview copy */)network.push(r.url());});
if(process.env.SETUP_VERIFY!=='links'){
await page.goto(origin+'/setup/index.html');await page.locator('[data-env]').first().waitFor();
check('four environment choices',await page.locator('[data-env]').count()===4);
check('no account input',await page.locator('input').count()===0);
await page.screenshot({path:path.join(out,'entry-1366.png'),fullPage:true});
// One complete path for each distinct card sequence; the same G cards render per OS.
for(const key of ['MC','WC','MG','WG']){
await page.goto(origin+'/setup/index.html#'+key+'/'+data[key][0].id);
for(let i=0;i<data[key].length;i++){
 const c=data[key][i];await page.waitForFunction(id=>document.querySelector('.card-number')?.textContent===id,c.id);
 const text=await page.locator('main').textContent();
 check(key+'/'+c.id+' correct capture slots',await page.locator('.capture-placeholder').count()===(!c.internalGuide&&!c.exampleConfig&&(!c.images?.length||c.keepPlaceholder)?1:0)&&await page.locator('.capture-real').count()===(c.images?.length||0));
 check(key+'/'+c.id+' pending placeholder is one line, no red-box wording',await page.locator('.red-box').count()===0&&await page.locator('.capture-placeholder').count()===(!c.internalGuide&&!c.exampleConfig&&(!c.images?.length||c.keepPlaceholder)?1:0)&&!(await page.locator('main').innerText()).includes('빨간 표시'));
 check(key+'/'+c.id+' focus heading',await page.locator('h1').evaluate(e=>e===document.activeElement));
 check(key+'/'+c.id+' expected screen',text.includes(c.after));
 check(key+'/'+c.id+' stop condition',!c.stop||await page.locator('.stop').count()===1);
 check(key+'/'+c.id+' fits',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 check(key+'/'+c.id+' no review markers',!/\[확인 필요\]|검토용 틀/.test(text));
 check(key+'/'+c.id+' installation fallback',await page.locator('.context .notice').innerText()===(key.endsWith('G')?'ChatGPT 앱 안의 Codex를 회사 계정으로 열어 봐요. 이번 과정에서는 따로 설치하지 않아요.':'회사 계정에서 설치가 막혀 있으면 진행자 시연으로 봐요.'));
 if(c.action&&key.endsWith('G')&&c.id==='G1'){
  const link=page.locator('.placeholder-action a');check(key+' official download link',await link.getAttribute('href')===installURL&&await link.getAttribute('target')==='_blank'&&(await link.getAttribute('rel')).includes('noopener')&&await link.isEnabled());
  const [popup]=await Promise.all([page.waitForEvent('popup'),link.click()]);await popup.waitForLoadState();check(key+' download opens safely',popup.url()===installURL&&await popup.evaluate(()=>window.opener===null));await popup.close();
 }else if(c.config)check(key+'/'+c.id+' verified readonly config copy',await page.locator('[data-copy-config]').isEnabled());
 else if(c.action)check(key+'/'+c.id+' unconfirmed action is hidden (12/4 QA)',await page.locator('.placeholder-action').count()===0&&!(await page.locator('main').innerText()).includes('· 준비 중'));
 if(key.endsWith('G'))check(key+'/'+c.id+' no Claude flow',!/atlassian|MCP|위키|토큰 만들기/i.test(text));
 if(key.endsWith('G'))// QA3 6a·6c (12/6): the ChatGPT desktop app is required, so its official download page is the one external link allowed; Codex itself is never installed.
 if(key.endsWith('G'))check(key+'/'+c.id+' no install on the ChatGPT path (lead 12/6)',!/Codex 앱|Superpowers|플러그인|설치하세요/i.test(text)&&await page.locator('.placeholder-action').count()===0&&(await page.locator('a[href^="http"]').evaluateAll(a=>a.map(x=>x.href))).every(h=>h==='https://chatgpt.com/download/'));
 rows.push({key,id:c.id});
 if(i<data[key].length-1)await page.locator('#next').click();
}
}
// Keyboard navigation, screen-only checks, safe jump and matching environment return.
await page.goto(origin+'/setup/index.html#MC/M3');await page.locator('#confirm').check();
check('screen check updates progress',(await page.locator('.progress').innerText()).includes('1개 확인'));
await page.locator('#next').click();await page.waitForURL('**#MC/M4');await page.locator('#previous').click();await page.waitForURL('**#MC/M3');await page.waitForFunction(()=>document.querySelector('.card-number')?.textContent==='M3');
check('check survives navigation',await page.locator('#confirm').isChecked());
await page.reload();check('check resets on reload',!(await page.locator('#confirm').isChecked()));
await page.locator('.skip').focus();await page.keyboard.press('Enter');check('skip preserves selected card',await page.locator('.card-number').innerText()==='M3');
check('skip focuses main',await page.locator('main').evaluate(e=>e===document.activeElement));
await page.locator('#presenter').click();check('large mode',(await page.locator('#presenter').getAttribute('aria-pressed'))==='true');
check('large card number',await page.locator('.card-number').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=90));
check('draft banner remains in large mode',await page.locator('.notice').isVisible());
await page.screenshot({path:path.join(out,'MC-M3-large-1366.png'),fullPage:true});
await page.locator('#presenter').click();await page.locator('#card-jump').selectOption('M8');await page.waitForURL('**#MC/M8');
check('existing settings stop',(await page.locator('.stop').innerText()).includes('mcpServers'));
await page.screenshot({path:path.join(out,'MC-M8-1366.png'),fullPage:true});
await page.goto(origin+'/setup/index.html#WC-S/S1');await page.waitForURL('**#WC/W1');check('legacy script opens internal notice',(await page.locator('main').innerText()).includes('Windows는 사내에 배포된 MCP 안내로 설치해요.')); /* QA3 2b (12/6): notice wording points to the 아지트 공지 */check('Windows has no script branch or download',await page.locator('#script-branch,.placeholder-action,a[download]').count()===0);
for(const [key,id]of [['MC','M10'],['WC','W1'],['MG','G2'],['MG','G1'],['WG','G1']]){
await page.goto(origin+'/setup/index.html#'+key+'/'+id);await page.setViewportSize({width:390,height:844});
await page.screenshot({path:path.join(out,key+'-'+id+'-390.png'),fullPage:true});
check(key+' mobile no overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.setViewportSize({width:320,height:640});check(key+' 320px no overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.screenshot({path:path.join(out,key+'-'+id+'-320.png'),fullPage:true});
}
await page.goto(origin+'/setup/index.html#MG/G2');await page.locator('#presenter').click();
check('G approval banner in large mode',await page.locator('.context .notice').isVisible()&&(await page.locator('.context .notice').innerText()).includes('회사 계정'));
await page.setViewportSize({width:1366,height:900});await page.evaluate(()=>document.documentElement.dir='rtl');
check('RTL no overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.evaluate(()=>document.documentElement.dir='ltr');
await page.evaluate(()=>{const nodes=[...document.querySelectorAll('main *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));const sizes=nodes.map(e=>getComputedStyle(e).fontSize);nodes.forEach((e,i)=>e.style.fontSize=(parseFloat(sizes[i])*2)+'px');});check('200 percent text resize no overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
check('guide zero extra HTTP requests',network.length===0);check('guide no JS errors',errors.length===0);
// The guide also opens as a standalone local file, with no sibling assets.
const local=await browser.newPage();await local.goto('file://'+path.join(root,'setup/index.html')+'#WG/G2');check('standalone file opens',await local.locator('.card-number').innerText()==='G2');await local.close();
}
// Integration follows the actual participant flow and keeps selected environment on return.
const integration=await browser.newPage({viewport:{width:1366,height:900}});
// v2.3 (lead 12/6): ChatGPT Step 3 has no install, so its Codex screen links no install guide.
for(const type of ['MG','WG']){await integration.goto(origin+'/participant/index.html?setup='+type+'#step3/prepare/0');await integration.waitForSelector('main h1');check(type+' Step 3 links no install guide',await integration.locator('a[href*="../setup/index.html"]').count()===0);}
for(const [type,os,tool]of [['MC','Mac','Claude'],['WC','Windows','Claude']]){
await integration.goto(origin+'/participant/index.html?setup='+type+'#step3/prepare/0');
await integration.locator('.notice a[href*="../setup/index.html"]').waitFor();
check(type+' participant selected environment',await integration.evaluate(()=>CourseTutorial.state().type)===type);
await integration.locator('.confirm [data-check]').check();
const [guide]=await Promise.all([integration.context().waitForEvent('page'),integration.locator('.notice a[href*="../setup/index.html"]').click()]);
await guide.waitForURL('**/setup/index.html#'+type+'/*');
check(type+' original tab retains progress',await integration.locator('.confirm [data-check]').isChecked());
check(type+' original route retained',integration.url().endsWith('#step3/prepare/0'));
check(type+' noopener',await guide.evaluate(()=>window.opener===null));
if(type.endsWith('G'))await guide.locator('#next').click();else if(type!=='WC')await guide.locator('#test-card').click();else check('WC has one confirmation card',await guide.locator('#card-jump option').count()===1);
await guide.locator('#back-course').waitFor();
check(type+' original tab instruction above the button',await guide.locator('.notice').last().isVisible()&&(await guide.locator('.notice').last().innerText()).includes('실습 탭이 열려 있으면 그 탭으로 돌아가')&&await guide.evaluate(()=>!!(document.querySelectorAll('.notice')[document.querySelectorAll('.notice').length-1].compareDocumentPosition(document.getElementById('back-course'))&Node.DOCUMENT_POSITION_FOLLOWING)));
await guide.locator('#back-course').click();await guide.waitForURL(u=>u.pathname.endsWith('/participant/index.html')&&u.searchParams.get('os')===os&&u.searchParams.get('tool')===tool&&u.hash===(tool==='ChatGPT'?'#step3/prepare/0':'#step3/build/0'));
check(type+' return environment',await guide.evaluate(()=>CourseTutorial.state().type)===type);
check(type+' original progress unchanged after fresh link',await integration.locator('.confirm [data-check]').isChecked());
await guide.close();
}
// QA3 6b (12/6): company login and workspace check come first (G1), then Codex (G2).
check('G2 names the confirmed Codex entry (lead capture 12/6)',['MG','WG'].every(k=>data[k][1].id==='G2'&&data[k][1].target==="왼쪽 위 ‘ChatGPT ⌄’ → ‘Codex’"&&data[k][0].id==='G1'&&data[k][0].title.includes('회사 워크스페이스')));
check('ChatGPT path is two no-install cards (lead 12/6)',['MG','WG'].every(k=>data[k].map(c=>c.id).join()==='G1,G2'&&!/Codex 앱|Superpowers|플러그인|AGENTS/i.test(JSON.stringify(data[k]))));
// QA2 D (12/6): M1 gains the official download link and M3 the install command + uv guide; everything else in MC/WC must stay as before.
{const m1=data.MC.find(c=>c.id==='M1'),m3=data.MC.find(c=>c.id==='M3');check('M1 official download link',m1.link?.href==='https://claude.ai/download');check('M3 links the official uv guide, no embedded command',!('command' in m3)&&m3.link?.href==='https://docs.astral.sh/uv/getting-started/installation/');}
const baseMC=structuredClone(data.MC).map(c=>{const{link,...rest}=c;if(c.id==='M1')rest.note='앱이 없다면 내려받기 안내를 보세요.';if(c.id==='M3')rest.note='';return rest;});
check('Claude paths unchanged',crypto.createHash('sha256').update(JSON.stringify([baseMC,data.WC])).digest('hex')==='e427a11c2d132f9753df797b97ea1cf34cbf1c61dfc333726881beb43e76e366'); // 12/7: only image display fields changed in MC/WC (captions removed, preview copies and width caps added, minScale removed; checked against main) (checked against main with captions stripped). Before: MC/WC data after QA3 (12/6): M8 three-case check, M9 config+wiki address first, M10 token last with expiry/revoke, M12/W1 three-step check, Step 3 optional labels — update when the Claude path changes on purpose
check('no unattended installation commands',!/curl\s|winget\s|brew install/.test(html));
check('readonly config only on verified cards',Object.entries(data).flatMap(([key,list])=>list.filter(c=>c.config).map(c=>key+'/'+c.id)).sort().join(',')==='MC/M9'); // QA3 4a: config moved to M9, before the token
// QA2 D (12/6): the two official Mac·Claude links (app download, uv guide) join the ChatGPT download URL; no other address.
check('only verified public download URL',(html.match(/https?:\/\/[^"'<>`\s]+/g)||[]).every(u=>[installURL,'https://claude.ai/download','https://docs.astral.sh/uv/getting-started/installation/','https://chatgpt.com/download/','https://confluence.atlassian.com/enterprise/using-personal-access-tokens-1026032365.html'].includes(u))); // QA3 6c·4c: ChatGPT app download, Atlassian token create/revoke
check('participant revision has no role name',!/planner|designer|developer|by pm/i.test(await integration.evaluate(()=>CourseTutorial.revision)));
const result={sha256:crypto.createHash('sha256').update(html).digest('hex'),checks:checks.length,checkNames:checks,visited:rows,errors,guideExtraHttpRequests:network};
fs.writeFileSync(path.join(out,process.env.SETUP_VERIFY==='links'?'verification-links.json':'verification.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({checks:checks.length,cards:rows.length,errors,guideExtraHttpRequests:network,sha256:result.sha256}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
