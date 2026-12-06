// QA3 content checks on course-data (12b, 10a).
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.resolve(__dirname,'../docs/participant/index.html'),'utf8');
const data=JSON.parse(html.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g,'</'));
// QA3 12b: Claude Step 3 judges 'all five events somewhere in the note', not a count in the 한 일 column;
// the diagnosis must not call a 3~4-item 한 일 column a failure.
{const st=data.steps[3];for(const secs of [st.sections,st.sectionsByTool.Claude]){for(const scr of [secs.build[1],secs.verify[0]])assert.ok(scr.checklist[1].startsWith('메모의 5가지 일이 노트에 빠짐없이 있어요'),'12b checklist');
 const d=secs.verify[0].diagnoses[2];assert.ok(!/3~4개만/.test(d.symptom)&&d.where.includes('한 일 칸이 3~4개여도 나머지가 할 일 칸에 있으면 맞아요'),'12b diagnosis');}}
// QA3 10a: Step 1 '한 번 더' copy is request ② plus the new memo only (the first meeting memo is not in it).
{const v=data.steps[1].sections.verify;const ex=v[2].extra.copy.text;assert.ok(ex.startsWith(v[1].copy.text.split('\n\n')[0]+'\n\n')&&ex.includes('사내 행사 준비 회의')&&!ex.includes('고객지원 3팀 주간회의'),'10a');}
// Operator #50 follow-up (PM 12/6): Step 1 individual practice reads 선택 everywhere, no '권장'; the submission chip has no checklist-number sentence.
{const f=data.frame.step1;assert.equal(f.time[1],'15:00 개별 실습(선택) · 같은 회의 메모에 두 가지 요청을 보내고 답을 비교해요. 이 실습은 수료 조건에 포함되지 않아요.');
 assert.equal(data.steps[1].description,'같은 회의 메모에 두 가지 요청을 보내고 답을 비교해요. 이 실습은 수료 조건에 포함되지 않아요.');
 assert.ok(!/권장/.test(JSON.stringify(f))&&!/권장/.test(data.steps[1].description),'no 권장 in Step 1');
 const js=fs.readFileSync(path.resolve(__dirname,'../docs/participant/assets/participant.js'),'utf8');
 assert.ok(js.includes('실습 결과로 Step 2 체크리스트 화면 1장을 제출하세요. 미션과 제출 방법은 마무리에서 확인해요.')&&!js.includes('체크리스트 항목 번호'),'submission chip');}
// Review page (C): the MCP card is marked 더 배우기(선택), the other two cards are not; the card renders the tag.
{const w={};new Function('window',fs.readFileSync(path.resolve(__dirname,'../docs/wrapup/content.js'),'utf8'))(w);const cards=w.WrapupContent.cards;
 assert.deepEqual(cards.map(c=>c.tag||''),['','','더 배우기(선택)']);
 assert.ok(fs.readFileSync(path.resolve(__dirname,'../docs/wrapup/wrapup.js'),'utf8').includes('class="card-tag"'),'wrapup renders card tag');}
// #51 verify (PM 12/6): submission is the Step 2 checklist screen only — no '체크리스트 번호' anywhere on the participant page;
// the review page's MCP card says Step 3 was optional for both tools.
{const page=fs.readFileSync(path.resolve(__dirname,'../docs/participant/index.html'),'utf8')+fs.readFileSync(path.resolve(__dirname,'../docs/participant/assets/participant.js'),'utf8');
 assert.ok(!page.includes('체크리스트 번호'),'no checklist number request');assert.ok(page.includes(' 핸즈온 결과: Step 2 체크리스트 화면 1장.')&&page.includes('[Step 2 체크리스트 화면](#step2/verify/5) 1장을 제출하세요.'),'submission wording');
 const w={};new Function('window',fs.readFileSync(path.resolve(__dirname,'../docs/wrapup/content.js'),'utf8'))(w);const t=w.WrapupContent.cards[2].today;
 assert.ok(t.Claude.startsWith('Step 3 더 배우기(선택)를 해 봤다면: Claude 앱에 위키 연결(MCP)을 읽기 전용으로 설치하고')&&t.ChatGPT.includes('Step 3 더 배우기(선택)를 해 봤다면: 설치 없이'),'review MCP card');}
console.log(JSON.stringify({qa3:['12b','10a','pr50-followup','wrapup-C'],ok:true}));
