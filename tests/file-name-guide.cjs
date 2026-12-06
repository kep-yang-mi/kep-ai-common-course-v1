// Lead 12/7 07:36: submitted files are named "이름_제출물". The finish deadline section and the 제출 경로 안내 popup say so,
// and both 15:00 capture notices ask to save the capture with your name.
const assert=require('assert/strict');const fs=require('fs');const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../docs/participant/index.html'),'utf8');
const js=fs.readFileSync(path.join(__dirname,'../docs/participant/assets/participant.js'),'utf8');
const d=JSON.parse(html.match(/<script id="course-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const UP='올리는 파일 이름에 내 이름을 넣어 주세요(예: 라이언_핸즈온.png, 라이언_미션.md).',CAP='캡처 파일 이름에 내 이름을 넣어 저장하세요.';
assert.ok(d.steps.find(s=>s.id==='finish').sections.prepare[0].body.includes(UP),'finish deadline section');
assert.ok(js.includes("화면만 올려 주세요. "+UP+"'"),'제출 경로 안내 popup');
for(const k of ['notice','nextNotice'])assert.equal(d.frame.finish[k].filter(l=>l.includes(CAP)).length,1,k);
console.log('PASS file-name-guide');
