// A text-only help entry must not prevent any keyword card from rendering.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let server,browser,checks=0;const errors=[];
const check=(name,v)=>{assert.ok(v,name);checks++;};
(async()=>{
 server=http.createServer((req,res)=>{try{let p=new URL(req.url,'http://local').pathname;if(p.endsWith('/'))p+='index.html';let body=fs.readFileSync(path.join(root,p));
  if(p==='/assets/wrapup-release.js')body=Buffer.from(body.toString().replace('enabled: false','enabled: true'));
  if(p==='/wrapup/content.js')body=Buffer.from(body.toString()+"\nWrapupContent.cards[1].help.push({title:'Text-only help fixture',text:'Help remains available without an image.'});");
  res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.woff2')?'font/woff2':'image/png');res.end(body);
 }catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({channel:'chrome',headless:true});
 const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/wrapup/');
 check('initial cards survive a help item without image',await p.locator('.keyword').count()===3);
 for(const width of [1366,390,320])for(const tool of ['Claude','ChatGPT']){
  await p.setViewportSize({width,height:900});await p.selectOption('#tool',tool);
  check('all three cards survive text-only help '+width+tool,await p.locator('.keyword').count()===3);
  const skill=p.locator('.keyword').nth(1);await skill.locator('summary').click();
  const help=skill.locator('.help-item').filter({hasText:'Text-only help fixture'});
  check('help text visible '+width+tool,await help.isVisible()&&(await help.innerText()).includes('Help remains available'));
  check('unavailable image action omitted '+width+tool,await help.locator('button,img').count()===0);
  check('all today images retained '+width+tool,await p.locator('.today .zoom').count()===3);
  const image=p.locator('.today .zoom').first();await image.click();check('existing image dialog opens '+width+tool,await p.locator('#image-dialog').isVisible());await p.keyboard.press('Escape');check('image focus restores '+width+tool,await image.evaluate(e=>e===document.activeElement));
  check('no page overflow '+width+tool,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 check('no runtime errors',errors.length===0);console.log(JSON.stringify({checks,errors}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
