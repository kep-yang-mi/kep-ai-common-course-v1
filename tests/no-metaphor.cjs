// Lead 12/6 18:44: no metaphors on the participant web page — use the terms (프로젝트 / 지침 / 스킬 / MCP·연결).
// Scope: every course-data string and the page's own JS/HTML text.
// Skipped on purpose:
//  - hub.about.house (house plan picture, legend and table) and its legend label in participant.js: waiting on the lead's decision.
//    When it is decided, remove HOLD so the block is covered too.
//  - copy boxes, practice files and their descriptions: protected content (hash-pinned), the names there are the practice characters.
//  - the badge's alt text: the badge's real name.
//  - the first-screen Ryan introduction (cafe picture alt and speaker label): kept until the lead decides.
// The deck (presentation) keeps its metaphor slides (web-only decision), so docs/deck is not checked.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../docs/participant');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),js=fs.readFileSync(path.join(dir,'assets/participant.js'),'utf8');
const data=JSON.parse(html.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g,'</'));
const BAD=/복도|책장|단자|매뉴얼|그라운드룰|집주인|방 규칙|우리 방|내 방|방을 하나|방에서|문에 붙|서류함|바인더|책등|C포트|라이언/;
const HOLD=['hub.about.house'];const PROTECTED=new Set(['copy','copies','files']);
const hits=[];let strings=0;
(function walk(o,p){if(HOLD.includes(p))return;
  if(Array.isArray(o))o.forEach((v,i)=>walk(v,p+'['+i+']'));
  else if(o&&typeof o==='object'){for(const[k,v]of Object.entries(o))if(!PROTECTED.has(k))walk(v,p?p+'.'+k:k);}
  else if(typeof o==='string'){strings++;const m=o.match(BAD);if(m)hits.push(p+': '+m[0]);}})(data,'');
const page=html.replace(/<script id="course-data"[\s\S]*?<\/script>/,'')+js;
const own=page.replace(/alt="라이언 B 육각형 수료인증뱃지"/g,'').replace(/집 도면 번호 범례/g,'')
  .replace('alt="카페 카운터의 신입 라이언"','').replace('<span class="speaker">신입 라이언</span>',''); // first-screen Ryan introduction: kept until the lead decides (PM 12/6 18:39)
for(const m of own.matchAll(new RegExp(BAD.source,'g')))hits.push('page/js: '+own.slice(Math.max(0,m.index-30),m.index+20).replace(/\s+/g,' '));
assert.deepEqual(hits,[],'metaphor wording found');
console.log(JSON.stringify({strings,hits:0,hold:HOLD}));
