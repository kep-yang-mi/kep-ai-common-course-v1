// A participant reaches wrapup from the finish step, chooses a tool and expands help.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),http=require('http');
const root=path.resolve(__dirname,'../docs'),out=process.env.WRAPUP_EVIDENCE||fs.mkdtempSync('/tmp/wrapup-');
fs.mkdirSync(out,{recursive:true});
let enabled=false,server,browser;const checks=[],errors=[],requests=[];
const check=(name,v)=>{assert.ok(v,name);checks.push(name)};
(async()=>{
assert.ok(fs.existsSync(path.join(root,'wrapup/index.html')),'wrapup page exists');
server=http.createServer((req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://local').pathname);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root+path.sep))throw Error('path');let body=fs.readFileSync(file);if(p==='/assets/wrapup-release.js'&&enabled)body=Buffer.from(body.toString().replace('enabled: false','enabled: true'));res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.js')?'text/javascript; charset=utf-8':p.endsWith('.css')?'text/css; charset=utf-8':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.woff2')?'font/woff2':'image/png');res.end(body)}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))requests.push(r.url())});
await page.goto(origin+'/wrapup/');check('closed direct entry',await page.locator('#closed').isVisible());check('closed content hidden',!(await page.locator('#wrapup').isVisible()));check('no preview query bypass',!(await (await page.goto(origin+'/wrapup/?preview=1')).status()>399)&&!(await page.locator('#wrapup').isVisible()));
await page.screenshot({path:path.join(out,'closed-1440.png'),fullPage:true});
// 12/4 QA: the review-material notice moved off the survey screen (finish/wrap) to the result screen.
await page.goto(origin+'/participant/index.html?setup=MC#finish/verify/0');check('finish has release date',(await page.locator('#wrapup-entry').innerText()).includes('12/10 15:30'));check('closed finish has no link',await page.locator('#wrapup-entry a').count()===0);
enabled=true;
await page.goto(origin+'/participant/index.html?setup=MG#finish/verify/0');check('open finish link',await page.locator('#wrapup-entry a').count()===1);await page.locator('#wrapup-entry a').click();check('tool carried from participant',await page.locator('#tool').inputValue()==='ChatGPT');check('open content visible',await page.locator('#wrapup').isVisible());
check('three keyword cards',await page.locator('.keyword').count()===3);check('headline',await page.locator('#wrapup h1').innerText()==='프로젝트·스킬·MCP 복습');
for(const tool of ['Claude','ChatGPT']){
 await page.selectOption('#tool',tool);await page.evaluate(()=>document.fonts.ready);
 check(tool+' cards have today images',await page.locator('.today .zoom').count()===3);
 await page.evaluate(()=>scrollTo(0,0));check(tool+' cards in first viewport',await page.locator('.keyword').evaluateAll(es=>es.every(e=>e.getBoundingClientRect().top<innerHeight)));
 check(tool+' under three page scrolls',await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight*4));
 check(tool+' images loaded',await page.locator('#wrapup img').evaluateAll(es=>es.every(e=>e.complete&&e.naturalWidth>0)));
 await page.screenshot({path:path.join(out,tool+'-1440.png'),fullPage:true});
 const first=page.locator('.today .zoom').first();await first.click();check('image dialog visible',await page.locator('#image-dialog').isVisible());await page.keyboard.press('Tab');check('dialog focus stays',await page.locator('#image-dialog').evaluate(e=>e.contains(document.activeElement)));await page.keyboard.press('Escape');check('dialog focus restores',await first.evaluate(e=>e===document.activeElement));
 await page.locator('.keyword details summary').first().focus();await page.keyboard.press('Enter');check('keyboard opens help',await page.locator('.keyword details').first().getAttribute('open')!==null);
 await page.screenshot({path:path.join(out,tool+'-help-1440.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});check(tool+' 390 no overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(out,tool+'-390.png'),fullPage:true});
 await page.setViewportSize({width:320,height:640});check(tool+' 320 no overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.setViewportSize({width:1440,height:900});await page.locator('.keyword details summary').first().click();
}
// 12/6 (lead 13:43 '수퍼파워 지워주세요'): the three Superpowers/plugin slots (S2, S4, M2) are gone and ChatGPT's MCP card shows the Codex comparison (C1).
{const src=fs.readFileSync(path.join(root,'wrapup/content.js'),'utf8');global.window={};eval(src);const c=window.WrapupContent,keys=Object.keys(c.images).sort();
check('image slots after the Superpowers removal',keys.join()==='IMG-C1,IMG-M1,IMG-M3,IMG-M4,IMG-P1,IMG-P2,IMG-P3,IMG-S1,IMG-S3');
const used=JSON.stringify(c.cards).match(/IMG-[A-Z]\d/g);check('every referenced image exists',used.every(k=>k in c.images));
check('every image file exists',keys.every(k=>fs.existsSync(path.join(root,'assets/wrapup',c.images[k].src))));}
check('no external requests',requests.length===0);check('no runtime errors',errors.length===0);
const metrics=await page.evaluate(()=>({height:document.documentElement.scrollHeight,viewport:innerHeight,scrolls:(document.documentElement.scrollHeight-innerHeight)/innerHeight}));
const poster=await browser.newPage({viewport:{width:1440,height:810}});await poster.goto(origin+'/assets/wrapup/three-keywords.svg');await poster.evaluate(()=>document.fonts.ready);await poster.screenshot({path:path.join(out,'three-keywords.png')});await poster.close();
fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({checks,errors,requests,metrics},null,2));console.log(JSON.stringify({pass:checks.length,out,metrics}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r))});
