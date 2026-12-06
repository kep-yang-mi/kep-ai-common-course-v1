// Lead 12/6 09:06 (D8): public pages show no company or organization name.
// Scans every text file under docs/ that the public site serves, except the internal CEO report.
// Base64 data (fonts, inline images) is stripped first; text inside images is checked by the Designer.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','docs');
const SKIP=new Set(['ceo-report']);
const BAD=/카카오엔터프라이즈|kakaocloud-corp|kep-ai-rules/i; // kep-ai-rules: company short name (D9)
const hits=[];
(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory()){if(!SKIP.has(e.name))walk(f);continue;}
if(!/\.(html|js|css|md|txt|json|csv|svg)$/i.test(e.name))continue;
const text=fs.readFileSync(f,'utf8').replace(/base64,[A-Za-z0-9+/=]+/g,'');
const m=text.match(new RegExp(BAD.source,'gi'));if(m)hits.push(path.relative(root,f)+': '+m.length);}})(root);
if(hits.length){console.error('company names on public pages:\n'+hits.join('\n'));process.exit(1);}
console.log(JSON.stringify({checked:'docs/** (except ceo-report)',hits:0}));
