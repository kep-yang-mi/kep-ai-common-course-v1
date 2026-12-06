const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict'),crypto=require('crypto');
const docs=path.resolve(__dirname,'../docs'),out=process.env.FILES_EVIDENCE||fs.mkdtempSync(path.join(require('os').tmpdir(),'participant-files-'));fs.mkdirSync(out,{recursive:true});
const report={screens:[],actions:0,errors:[],bad:[]},sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{const server=http.createServer((req,res)=>{try{let name=new URL(req.url,'http://local').pathname;if(name.endsWith('/'))name+='index.html';const f=path.join(docs,name);res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.txt':'text/plain; charset=utf-8','.csv':'text/plain; charset=utf-8'})[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({channel:'chrome',headless:true});
try{for(const width of [320,390])for(const os of ['Windows','Mac'])for(const tool of ['Claude','ChatGPT']){
 const ctx=await b.newContext({viewport:{width,height:844},acceptDownloads:true,reducedMotion:'reduce'});await ctx.addInitScript(()=>{window.__copied=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.__copied.push(s)}});});const p=await ctx.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)report.bad.push(r.url());});
 await p.goto(origin+'/participant/#welcome');await p.locator('[data-choice='+os+']').click();await p.locator('[data-choice='+tool+']').click();await p.locator('#enter').click();await p.waitForSelector('.hub .cards');
 for(const route of ['prepare/prepare/0','finish/build/0']){
  await p.evaluate(r=>CourseTutorial.go(r),route);await p.waitForFunction(r=>document.querySelector('main').dataset.route===r,route);
  assert(await p.locator('.resource-table').evaluate(e=>e.scrollWidth<=e.clientWidth&&e.scrollLeft===0),'table needs horizontal scrolling');
  const rows=p.locator('.resource-table tbody tr');for(let i=0;i<await rows.count();i++){
   const row=rows.nth(i);await row.scrollIntoViewIfNeeded();assert(await row.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}),'card outside viewport');
   for(const sel of ['[data-preview]','[data-download]'])assert(await row.locator(sel).evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=44&&e.scrollWidth<=e.clientWidth;}),'button clipped');
   const name=(await row.locator('th').innerText()).trim(),expected=fs.readFileSync(path.join(docs,'participant','practice',name));
   // QA3 13a: the expenses CSV file has a UTF-8 BOM for Excel; the preview and its copy show the text without it, the download keeps it.
   const text=expected.toString().replace(/^\ufeff/,'');if(name==='step3g-dec-expenses.csv')assert(expected[0]===0xEF,'CSV keeps its BOM');
   const before=p.url();await row.locator('[data-preview]').click();await p.waitForSelector('#file-preview[open]');assert.equal(await p.locator('#file-preview-text').textContent(),text,'preview shows file');assert(await p.locator('#file-preview').evaluate(d=>{const r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}),'preview inside viewport');report.actions++;
   const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#preview-download').click()]);assert.equal(await download.failure(),null);assert.equal(sha(fs.readFileSync(await download.path())),sha(expected));report.actions++;
   await p.locator('#preview-copy').click();assert.equal(await p.evaluate(()=>__copied.at(-1)),text);report.actions++;
   await p.keyboard.press('Escape');await p.waitForSelector('#file-preview:not([open])',{state:'attached'});assert.equal(p.url(),before,'preview keeps page');assert(await row.locator('[data-preview]').evaluate(e=>document.activeElement===e),'focus returns to preview button');report.actions++;
   const [rowDownload]=await Promise.all([p.waitForEvent('download'),row.locator('[data-download]').click()]);assert.equal(await rowDownload.failure(),null);assert.equal(sha(fs.readFileSync(await rowDownload.path())),sha(expected));report.actions++;
   assert.equal(await p.locator('.resource-table').evaluate(e=>e.scrollLeft),0,'actions caused horizontal scrolling');
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));report.screens.push({width,os,tool,route,files:await rows.count()});await p.screenshot({path:path.join(out,[width,os,tool,route.replaceAll('/','-')].join('-')+'.png'),fullPage:true});
 }await ctx.close();
}assert.deepEqual(report.errors,[]);assert.deepEqual(report.bad,[]);fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({screens:report.screens.length,actions:report.actions,errors:report.errors,bad:report.bad}));
}finally{await b.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
