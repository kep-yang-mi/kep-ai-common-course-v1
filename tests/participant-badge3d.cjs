// Result-screen badge: the progress app's RyanBadge3D, loaded only on that screen (lead 12/4 17:09).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs');let checks=0;const check=(n,v)=>{assert.ok(v,n);checks++;};
(async()=>{const server=http.createServer((q,r)=>{try{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const b=fs.readFileSync(path.join(root,p));r.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':p.endsWith('.woff2')?'font/woff2':'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const o='http://127.0.0.1:'+server.address().port+'/participant/?os=Mac&tool=Claude#';
 const b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errors=[];
 try{
  let ctx=await b.newContext({viewport:{width:1280,height:400}});let p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));const reqs=[];p.on('request',r=>reqs.push(r.url()));
  await p.goto(o+'prepare/prepare/0');await p.waitForTimeout(300);check('not loaded before the result screen',!reqs.some(u=>u.includes('badge3d.js')));
  await p.evaluate(()=>location.hash='#finish/verify/0');await p.waitForSelector('.badge-3d canvas',{state:'attached',timeout:10000});
  check('texture is the same badge PNG',fs.readFileSync(path.join(root,'participant/assets/badge-b.png')).length>0&&reqs.some(u=>u.endsWith('/assets/badge-b.png')));
  await p.locator('.badge-3d').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
  const st=await p.evaluate(()=>{const h=document.querySelector('.badge-3d .bd3d'),c=h.querySelector('canvas').getBoundingClientRect();return {w:c.width,toolbar:getComputedStyle(h.querySelector('.bd3d-toolbar')).display,hint:getComputedStyle(h.querySelector('.bd3d-hint')).display,s:h.badge3d.status()};});
  check('canvas has size',st.w>200);check('toolbar and hint hidden',st.toolbar==='none'&&st.hint==='none');check('webgl rotating',st.s.renderer==='webgl'&&st.s.auto&&st.s.active);
  const y1=await p.evaluate(()=>document.querySelector('.badge-3d .bd3d').badge3d.status().yaw);await p.waitForTimeout(1000);const y2=await p.evaluate(()=>document.querySelector('.badge-3d .bd3d').badge3d.status().yaw);
  const d=((y2-y1)%360+360)%360;check('rotates at about one turn per 6–8 s (headless frames may run slow) '+d.toFixed(1),d>25&&d<=60);
  await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(400);check('pauses off-screen',!(await p.evaluate(()=>document.querySelector('.badge-3d .bd3d').badge3d.status().active)));
  await ctx.close();
  ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});p=await ctx.newPage();await p.goto(o+'finish/verify/0');await p.waitForSelector('.badge-3d .bd3d',{state:'attached',timeout:10000});await p.waitForTimeout(300);
  check('reduced motion shows the front, still',await p.evaluate(()=>{const h=document.querySelector('.badge-3d .bd3d');return h.dataset.static==='true'&&h.badge3d.status().yaw===0&&getComputedStyle(h.querySelector('.bd3d-static')).display==='block';}));await ctx.close();
  ctx=await b.newContext({viewport:{width:1280,height:900}});await ctx.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}});p=await ctx.newPage();await p.goto(o+'finish/verify/0');await p.waitForTimeout(1000);
  check('no WebGL keeps the PNG',await p.locator('.badge-card img[src$="badge-b.png"]').count()===1&&await p.locator('.badge-3d').count()===0);await ctx.close();
  check('no runtime errors',errors.length===0);console.log(JSON.stringify({checks,errors}));
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
