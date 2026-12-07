// QA 12/7: an old prepare-page link without the environment in the address (e.g. #prepare/build/1 = 프로젝트 만들기)
// must land on that section after choosing Mac · Claude, not at the top. With the environment in the address it is unchanged.
const assert=require('assert/strict'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const page='file://'+path.resolve(__dirname,'../docs/participant/index.html');
const near=async(p,id)=>p.waitForFunction(id=>{const e=document.getElementById(id);if(!e)return false;const t=e.getBoundingClientRect().top;return t>=-2&&t<innerHeight/2;},id,{timeout:3000}).then(()=>true,()=>false);
(async()=>{const b=await chromium.launch({channel:'chrome'});const rows=[];
try{
  for(const [hash,id] of [['prepare/build/1','prep-project'],['prepare/build/0','prep-account'],['prepare/verify/0','prep-check']])
  for(const [os,tool] of [['Mac','Claude'],['Windows','ChatGPT']]){
    // no environment in the address: choose it on the welcome screen
    const ctx=await b.newContext({viewport:{width:390,height:800}});const p=await ctx.newPage();
    await p.goto(page+'#'+hash);await p.locator('[data-choice="'+os+'"]').click();await p.locator('[data-choice="'+tool+'"]').click();
    await p.locator('#'+id).waitFor();assert.ok(await near(p,id),hash+' → '+id+' after choosing '+os+' '+tool);
    assert.equal(await p.evaluate(()=>location.hash),'#prepare/prepare/0');rows.push(hash+' '+os+tool);await ctx.close();
    // environment already in the address: same section (unchanged behaviour)
    const c2=await b.newContext({viewport:{width:390,height:800}});const q=await c2.newPage();
    await q.goto(page+'?os='+os+'&tool='+tool+'#'+hash);await q.locator('#'+id).waitFor();assert.ok(await near(q,id),'with env '+hash);await c2.close();}
  console.log(JSON.stringify({ok:rows.length}));
}finally{await b.close();}})().catch(e=>{console.error(e.message||e);process.exit(1);});
