// A participant chooses Mac/ChatGPT, reads the top controls and opens progress.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(process.env.PARTICIPANT_ROOT||path.join(__dirname,'../docs/participant'));
const out=process.env.FONT_EVIDENCE||fs.mkdtempSync(path.join(require('os').tmpdir(),'participant-font-'));
fs.mkdirSync(out,{recursive:true});
const captureOnly=process.argv.includes('--capture-only'),rows=[],errors=[];let count=0;
function check(name,value){assert.ok(value,name);count++;}
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
for(const [width,height]of[[1366,900],[390,844],[320,640]]){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+path.join(root,'index.html'));
 await p.locator('#os').selectOption('Mac');await p.locator('#tool').selectOption('ChatGPT');
 await p.evaluate(()=>CourseTutorial.go('overview'));await p.evaluate(()=>document.fonts.ready);
 const c=await p.context().newCDPSession(p);await c.send('DOM.enable');await c.send('CSS.enable');
 const {root:documentRoot}=await c.send('DOM.getDocument');
 const controls=[];
 for(const selector of ['.login','#os','#tool']){
  const {nodeId}=await c.send('DOM.querySelector',{nodeId:documentRoot.nodeId,selector});
  const {fonts}=await c.send('CSS.getPlatformFontsForNode',{nodeId});
  const metrics=await p.locator(selector).evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();const range=document.createRange();range.selectNodeContents(e);return{font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,lineHeight:s.lineHeight,rect:r.toJSON(),textRect:range.getBoundingClientRect().toJSON(),whiteSpace:s.whiteSpace};});
  controls.push({selector,...metrics,fonts});
 }
 await p.locator('header').screenshot({path:path.join(out,'topbar-'+width+'.png')});
 rows.push({width,controls});
 if(!captureOnly){
  for(const x of controls){check(width+' '+x.selector+' matching type',x.size==='14px'&&x.weight==='400');check(width+' '+x.selector+' height',Math.abs(x.rect.height-44)<=1);check(width+' '+x.selector+' font loaded',x.fonts.length>0&&x.fonts.every(f=>f.isCustomFont));check(width+' '+x.selector+' fits',x.rect.left>=0&&x.rect.right<=width);}
  const login=controls[0];check(width+' login text not clipped',login.textRect.left>=login.rect.left&&login.textRect.right<=login.rect.right);check(width+' login single line',login.textRect.height<=parseFloat(login.lineHeight)*1.2);
  if(width===1366)check('desktop vertical centers match',controls.every(x=>Math.abs((x.rect.top+x.rect.bottom)/2-(login.rect.top+login.rect.bottom)/2)<=1));
  check(width+' no document overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('.login').click();check(width+' login action remains available',await p.locator('dialog').isVisible());await p.keyboard.press('Escape');check(width+' focus returns to login',await p.locator('.login').evaluate(e=>e===document.activeElement));
 }
 await p.close();
}
if(!captureOnly)check('no JS errors',errors.length===0);
const result={sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'index.html'))).digest('hex'),captureOnly,checks:count,rows,errors};
fs.writeFileSync(path.join(out,'topbar.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({checks:count,captureOnly,evidence:out,sha256:result.sha256}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
