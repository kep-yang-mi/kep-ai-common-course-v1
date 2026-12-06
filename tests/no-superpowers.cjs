// Lead 12/6 13:43 "수퍼파워 지워주세요": no Superpowers wording on anything the public site serves, nor in README.
// docs/deck/ is skipped until the deck PR (PR ③) lands; after that, remove 'deck' from SKIP so the deck is covered too.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),docs=path.join(root,'docs');
const SKIP=new Set(['deck']);const TEXT=/\.(html|js|css|md|txt|json|csv|svg)$/i;const BAD=/superpowers|수퍼파워|슈퍼파워/i;
const hits=[];let files=0;
(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory()){if(!(dir===docs&&SKIP.has(e.name)))walk(f);continue;}
  if(!TEXT.test(e.name))continue;files++;const t=fs.readFileSync(f,'utf8').replace(/base64,[A-Za-z0-9+/=]+/g,'');const m=t.match(BAD);if(m)hits.push(path.relative(root,f)+': '+m[0]);}})(docs);
for(const f of ['README.md']){files++;const m=fs.readFileSync(path.join(root,f),'utf8').match(BAD);if(m)hits.push(f+': '+m[0]);}
for(const gone of ['docs/participant/practice/step3g-agents-md-snippet.txt','docs/assets/wrapup/codex-install.png','docs/assets/wrapup/codex-installed.png','docs/assets/wrapup/codex-new-chat.png'])assert.ok(!fs.existsSync(path.join(root,gone)),'removed: '+gone);
assert.deepEqual(hits,[],'Superpowers wording found');
console.log(JSON.stringify({checked:'docs/** (except deck) + README.md',files,hits:0}));
