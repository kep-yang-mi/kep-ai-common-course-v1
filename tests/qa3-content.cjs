// QA3 content checks on course-data (12b, 10a).
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.resolve(__dirname,'../docs/participant/index.html'),'utf8');
const data=JSON.parse(html.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g,'</'));
// QA3 12b (Planner plan): Claude Step 3 judges 'all five events somewhere in the note', not a count in the 한 일 column;
// the diagnosis must not call a 3~4-item 한 일 column a failure.
{const st=data.steps[3];for(const secs of [st.sections,st.sectionsByTool.Claude]){for(const scr of [secs.build[1],secs.verify[0]])assert.ok(scr.checklist[1].startsWith('메모의 5가지 일이 노트에 빠짐없이 있어요'),'12b checklist');
 const d=secs.verify[0].diagnoses[2];assert.ok(!/3~4개만/.test(d.symptom)&&d.where.includes('한 일 칸이 3~4개여도 나머지가 할 일 칸에 있으면 맞아요'),'12b diagnosis');}}
// QA3 10a: Step 1 '한 번 더' copy is request ② plus the new memo only (the first meeting memo is not in it).
{const v=data.steps[1].sections.verify;const ex=v[2].extra.copy.text;assert.ok(ex.startsWith(v[1].copy.text.split('\n\n')[0]+'\n\n')&&ex.includes('사내 행사 준비 회의')&&!ex.includes('고객지원 3팀 주간회의'),'10a');}
console.log(JSON.stringify({qa3:['12b','10a'],ok:true}));
