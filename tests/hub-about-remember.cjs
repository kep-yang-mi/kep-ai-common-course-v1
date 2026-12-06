// The hub introduction must not end with an empty dash. remember has one item since #50, and the screen used to print
// "<item> —" with nothing after it. Checked on the rendered hub for every environment.
const assert=require('assert/strict');const path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});const errors=[];
try{for(const os of ['Mac','Windows'])for(const tool of ['Claude','ChatGPT']){
  const p=await b.newPage({viewport:{width:1280,height:900}});p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(__dirname,'../docs/participant/index.html')+`?os=${os}&tool=${tool}#overview`);
  await p.waitForSelector('.about-remember');
  const r=await p.evaluate(()=>({line:document.querySelector('.about-remember').innerText.trim(),about:document.querySelector('.about').innerText.trim(),data:JSON.parse(document.getElementById('course-data').textContent).hub.about.remember}));
  assert.ok(!/[—–-]\s*$/.test(r.line),`${os}/${tool}: remember line ends with a dash: ${r.line}`);
  assert.ok(!/[—–-]\s*$/.test(r.about),`${os}/${tool}: hub introduction ends with a dash`);
  if(r.data.length===1)assert.equal(r.line,r.data[0],'one item: the sentence only');
  await p.close();}
  assert.deepEqual(errors,[]);console.log('PASS hub-about-remember');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
