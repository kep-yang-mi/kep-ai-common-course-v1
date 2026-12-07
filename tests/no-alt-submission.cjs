// QA 12/7: the hands-on submission is one Step 2 checklist screen. Step 3 is optional and has nothing to do with
// submitting, so no public page or guide offers a "substitute" submission or asks for checklist numbers.
// design/v23-form-upload-help.md keeps the old wording on purpose under a "지난 원고" header.
const assert=require('assert/strict'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const files=[];(function walk(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else if(/\.(html|js|md|json|csv|txt)$/.test(f.name))files.push(p);}})(path.join(root,'docs'));
files.push(path.join(root,'site/axs-tf-kit.html'),path.join(root,'README.md'));
const BAD=/대신 제출|대체 제출|맞은 (체크리스트 )?번호|Step 3을 (직접 )?못 (하면|했다면)/;
const hits=[];for(const f of files){const s=fs.readFileSync(f,'utf8').replace(/base64,[A-Za-z0-9+/=]+/g,'');const m=s.match(new RegExp(BAD.source,'g'));if(m)hits.push(path.relative(root,f)+': '+m.join(', '));}
assert.deepEqual(hits,[],'old substitute-submission wording');
const v23=fs.readFileSync(path.join(root,'design/v23-form-upload-help.md'),'utf8');assert.ok(v23.includes('**지난 원고**'),'v23 upload help marked as an old draft');
console.log(JSON.stringify({files:files.length,hits:0}));
