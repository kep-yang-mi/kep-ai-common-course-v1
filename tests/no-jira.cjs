// Lead 12/6 16:42: Jira is not mentioned anywhere public (settings example, guide text, diagnoses).
// docs/deck/ is skipped until the deck PR (PR ③) lands; after that, remove 'deck' from SKIP so the deck is covered too.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),docs=path.join(root,'docs');
const SKIP=new Set(['deck']);const TEXT=/\.(html|js|css|md|txt|json|csv|svg)$/i;const BAD=/jira/i;
const hits=[];let files=0;
(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory()){if(!(dir===docs&&SKIP.has(e.name)))walk(f);continue;}
  if(!TEXT.test(e.name))continue;files++;const t=fs.readFileSync(f,'utf8').replace(/base64,[A-Za-z0-9+/=]+/g,'');const m=t.match(BAD);if(m)hits.push(path.relative(root,f)+': '+m[0]);}})(docs);
for(const f of ['README.md']){files++;const m=fs.readFileSync(path.join(root,f),'utf8').match(BAD);if(m)hits.push(f+': '+m[0]);}
assert.deepEqual(hits,[],'Jira wording found');
console.log(JSON.stringify({checked:'docs/** (except deck) + README.md',files,hits:0}));
