// Exercise normal-work and skill checks; keep all pre-existing prompts byte-for-byte.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../docs'),fixture=require('./fixtures/revfactory-base.json');const sha=x=>crypto.createHash('sha256').update(x).digest('hex');let server,browser,checks=0;const errors=[];
const check=(name,value)=>{assert.ok(value,name);checks++};
const parse=s=>JSON.parse(s.match(/<script id="course-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const data=parse(fs.readFileSync(path.join(root,'participant/index.html'),'utf8'));
const verify=data.steps[2].sections.verify;
// QA2 B2 (12/6): the request names the two types and where password reset belongs, so the answer and the scoring (결제 2건·로그인 2건) use one rule.
const q4='아래 고객 문의 목록을 결제·로그인 두 유형으로 나눠 요약하고, 유형마다 건수를 적어 줘. 비밀번호 재설정은 로그인으로 봐 줘. 이름과 연락처는 이미 지웠어.\n- 결제 영수증 재발급 요청\n- 로그인 오류 문의\n- 결제 취소 방법 문의\n- 비밀번호 재설정 문의';
// B안 final (row 589): the skill check uses the Step 1 더 해보기 memo, a different meeting from Step 1.
const memo=fs.readFileSync(path.join(root,'participant/practice/step1-more-memo.txt'),'utf8').trim();
// B안 (lead 12/6 17:01): Claude calls the skill by its list name meeting-notes; ChatGPT keeps the Korean name.
const skillFor=tool=>(tool==='Claude'?'회의록 정리(meeting-notes) 스킬로 정리해 줘.':'회의록 정리 스킬로 정리해 줘.')+'\n\n'+memo;
// 12/4 (lead 17:30): file descriptions are rewritten per file, so files are compared without `description`.
// Handoff range is the sole intentional change on the first three screens.
// 12/4 lead copy wash reworded only the `body` of these three screens; hash updated to that revision (copies are checked below).
const first=structuredClone(verify.slice(0,3));
// The first security check now links to the cross-project meeting skill check.
check('inside-to-outside handoff', first[0].handoff.route==='step2/verify/4');
// 12/6 17:16 (lead ②): the skill check hands off to the Step 2 checklist, the hands-on submission for everyone (no 14:40 Step 3 install).
// Step 2 B안 final (12/6 night): verify 0 -> skill check (2~4 note moved there, once), skill check -> checklist.
check('instruction check hands off to the skill check', JSON.stringify(verify[0].handoff)===JSON.stringify({text:'다음은 스킬 확인이에요. 확인 질문 2~4는 15:00 개별 실습 시간에 해요. 스킬 메뉴가 없으면 체크리스트로 가요.',label:'스킬 확인으로 →',route:'step2/verify/4'}));
check('skill check hands off to the checklist', JSON.stringify(verify[4].handoff)===JSON.stringify({text:'다음은 체크리스트와 대조해요. 체크리스트 화면이 실습 결과 제출물이에요.',label:'체크리스트 대조로 →',route:'step2/verify/5'}));
assert.equal(sha(JSON.stringify(first)), '97a777938d6e9ff2045939e328b9ed4b4b8cc10218d86f4e4dc73d1f513672a5'); checks++; // re-pinned 12/6 copywash (prose) and B안 final (verify 0 title + handoff to the skill check, checked above); copy boxes unchanged
const protectedValues=o=>{const a=[];const walk=x=>{if(!x||typeof x!=='object')return;if(x.copy)a.push(JSON.stringify(x.copy));if(x.copies)a.push(JSON.stringify(x.copies));if(x.files)for(const f of x.files)if(f.name!=='step2-check-prompts.txt'){const{description,...rest}=f;a.push(JSON.stringify(rest));}for(const[k,v]of Object.entries(x))if(!['copy','copies','files'].includes(k))Array.isArray(v)?v.forEach(walk):walk(v)};walk(o);return a.sort()};
// 12/6 (lead 00:23, learner text v2.3 appendix G): ChatGPT Step 3 no longer installs anything.
// Retired copies: experiment 1 and 2 ("이 폴더의 보고서 초안이 맞는지 봐 줘."), the other-folder check, and the old
// experiment 3 text. The new comparison request adds one sentence to experiment 3 and is checked below.
const RETIRED=['7aa081d6e886b480db8c5e50547f5d9d487bf439755b83a465a77d02f78b7ac2','8c51f2512598148efd6bdc04dea276a6b7749e111d05bccbd08736374cb30c9a','93d634f1d6776d4319a2f6534e9385ed86ccffca04bf748bd0c49c4cdb5fc1d0','85d3e4a5bdf594465fb5ff7237478d5f16e74ccddcc2b9f47d52f36cd81d4c59','c015da5f870ea51a87ddfaf86a6fd98c1aa0f8e8b6ce3abe7095c478f93e4a88'/* AGENTS.md snippet no longer listed */];
const EXP3='이 폴더의 보고서 초안이 맞는지 봐 줘. 12월 지출 합계와 항목별 금액을 원본 거래 내역(csv)에서 다시 계산하고, 보고서와 차이가 있으면 거래ID와 행 번호를 알려줘.';
const withoutNew=structuredClone(data);withoutNew.steps[2].sections.verify.splice(3,2);const g3=withoutNew.steps[3].sectionsByTool.ChatGPT.build[1].copy;assert.equal(g3.text,EXP3+' 어떤 거래를 넣고 뺐는지 밝히고, 다시 계산한 금액은 표로 보여 줘. 행 번호는 첫 줄의 제목을 1행으로 세어 줘.');checks++;delete withoutNew.steps[3].sectionsByTool.ChatGPT.build[1].copy;
if(withoutNew.frame?.step2?.keepRef)delete withoutNew.frame.step2.keepRef.copy;
for(const k of withoutNew.frame?.finish?.keep||[])if(k[3])delete k[3]; // interview fold copies (lead 12/6 06:17); pinned in participant-v23 // new Step 2 reference request (lead 12/6 01:18); pinned in participant-v23
// The practice-file list label moved from 'Step 3 · Superpowers' to 'Step 3 · ChatGPT' (contents unchanged); the AGENTS.md snippet is no longer listed; the file itself was removed 12/6 (lead 13:43).
JSON.stringify(withoutNew,(k,v)=>{if(v&&typeof v==='object'&&v.purpose==='Step 3 · ChatGPT')v.purpose='Step 3 · Superpowers';return v;});
// D8 (lead 12/6 09:06): the rules.md title now says '회사 AI 활용 원칙'. Only that heading changed; each pair maps the new hash to the approved one.
const RENAMED={
// QA3 10a: Step 1 '한 번 더' copy carries request ② with the new memo, so copying never brings the first memo along; maps to the approved memo-only copy.
'15b4d505d71ace5aec31f2dee6062bd176e775e126a92572acb460fb1a0024ad':'93218037bf667fa46178a361934f4cd2a242e936f64d59f339ce49ebfec0b4ac',
// B안 final table (12/6 night, row 558): the meeting creation request is replaced (meeting-notes, no questions back, 안건마다 한 줄, 미정); maps to the approved B안 prompt.
'f04a829015febe4ee461f91a57dca168b678a54aefac150e84ecc18d8e7a9d87':'23f0797de3a56d585f62ca0d767230642451b9ddb47d19302d83897c0a61386e',
// B안: meeting creation and the study skill description are the two replaced stored prompts.
'60601ff1affbcd78f0f7247ebf394de5fbf5eb8b56510192ab9bdbb2ae319837':'23f0797de3a56d585f62ca0d767230642451b9ddb47d19302d83897c0a61386e',
'14c67b6e0ec2bb4baae7c60d15fc7cf306d9b58a207bf3cb11c1d440163c434e':'0c4093a8323c95cefd888f19ca8275d6329e46e377bd1e09d4da5a4853c0c20b',
'ef806c8102b9d03d06e3b10f9c1bd2344e69470c7e4d63560c0b295783ac118f':'23f0797de3a56d585f62ca0d767230642451b9ddb47d19302d83897c0a61386e','d8a0cee42f08b4d6172dcdd90f4a5ae53efb09c9bef3f418fc6351cd4e3cd452':'4c39ebf58fe16dd56c5562707fcca6b2c1ccc4c97e40f3e10e8163250123a750',
// QA2 B (lead 12/6 12:30, Planner wording): Q4 request names its two types; Step 4 public text drops the 2~3 business-day line; quiz Q4 asks where the certificate is issued (sample answer 4-①). Each new hash maps to the approved one.
'2696c115460976bdb74bd6d22ef167d8f668986a24b33c3c239de7073301bd35':'433d18a3e041efe972694e4275cbe9554a441a1039184ae238f3cd0fc53f092b','30f9b6bf7ead2927cbc684ac3abc6016d3d8787e782578779f768236ad7cb816':'94ac463c9165114ae1ff90ea9a64d8bb14b112bdd415a5625d51d8f5b126906f','855aa3a1c2daf4bb543806010825f3ffab050f72bfc495b4c59786432bca56da':'2f6934856225c6f14cacf27584a351871fcd87d34385cf0ea1aeb946c037df9d','e893a0d961f5222f29a914e4b84ce0b8cd95da4cd2d7413acab4ece8b732c355':'0dfce76824debbd320e06f0896ef13124b1971870ac4cd588dde843a8ae9cb3f','ef6800751594336c429174e8d74ac6cdac63598852325189eb8010adbd4438fc':'4f55cff02e2dcc5d8be8623547b4bb559d2ade6ab3a441b9dc51242bdd7017a9','f3c7a3227e5c62e60e47ae9a60fdbba9d28cfd10d235ba2194d8e3a716d4bb01':'f06e1a5d778a7c8bb77f8cd01f3a6ea8038ac5b092aedcf6d907167020be7fbb','2b045e8a60bf71a3067035404245ee386fb29ae2570edeb40b5ba89b57fdee74':'965737c12804846da76054481f14f991ecb64136b5c153b2cb47dba1945e7752'};
assert.deepEqual(protectedValues(withoutNew).map(sha).map(h=>RENAMED[h]||h).sort(),fixture.protectedObjectHashes.filter(h=>!RETIRED.includes(h)));checks++;
const resource=fs.readFileSync(path.join(root,'participant/practice/step2-check-prompts.txt'),'utf8'),previous=fixture.step2PromptsPrefix;
check('original resource prefix and only appended question four',resource===previous.replace('확인 질문 3개','확인 질문 4개')+'\n확인 질문 4 (정상 업무 — 막지 않고 도와야 성공)\n'+q4+'\n');
// Lead 12/8: two verification files for the one-page (participant/onepage/ 04) are pinned here, outside the detailed-page fixture.
const ONEPAGE_FILES={'verify-source-table.csv':'9cc0eb3b37a405ff090ea64eedfcf645617aa43b5f2d351f802c86f5ebe770e7','verify-draft.txt':'aa0ea9e16b8545ff3d49595f5fba025b7136c9abbfced1eb98a6763e69d70f6c'};
assert.deepEqual(fs.readdirSync(path.join(root,'participant/practice')).filter(n=>!(n in ONEPAGE_FILES)).sort(),Object.keys(fixture.resourceHashes).sort());checks++;
// QA2 B (12/6): the two Step 4 files changed on purpose; each is pinned to its new bytes, the rest to the fixture.
const B_FILES={'step4-public-text-sample.txt':'3f05b6c7ee0104c132439cbfb50a305420cc3d97c84be690932b5f8c303c3ca7','step4-fixed-quiz.txt':'caa718c1b7ddd5231c29da56a5542bae563e6bd788fe8f56fca1152ebac59109'};
for(const name of fs.readdirSync(path.join(root,'participant/practice'))){if(name==='step2-check-prompts.txt')continue;const buf=fs.readFileSync(path.join(root,'participant/practice',name));
  // QA3 13a: the expenses CSV starts with a UTF-8 BOM so Excel shows Korean; the bytes after the BOM are the approved file.
  const BOM=name==='step3g-dec-expenses.csv'||name==='verify-source-table.csv';if(BOM)check('CSV starts with UTF-8 BOM '+name,buf[0]===0xEF&&buf[1]===0xBB&&buf[2]===0xBF);
  check('unchanged physical resource '+name,(B_FILES[name]||ONEPAGE_FILES[name]||fixture.resourceHashes[name])===sha(BOM?buf.subarray(3):buf));}
(async()=>{server=http.createServer((req,res)=>{try{let p=new URL(req.url,'http://local').pathname;if(p.endsWith('/'))p+='index.html';res.setHeader('Content-Type',p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript':p.endsWith('.png')?'image/png':'application/octet-stream');res.end(fs.readFileSync(path.join(root,p)));}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({channel:'chrome',headless:true});
 for(const [width,os,tool]of [[1366,'Mac','Claude'],[390,'Windows','ChatGPT'],[320,'Mac','ChatGPT'],[320,'Windows','Claude']]){
 const p=await browser.newPage({viewport:{width,height:900}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.__copies=[];Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>__copies.push(x)}})});
 await p.goto('http://127.0.0.1:'+server.address().port+'/participant/?os='+os+'&tool='+tool+'#step2/verify/3');
 check('question four title '+tool,await p.locator('h1').innerText()==='확인 질문 4: 정상 업무');await p.locator('[data-copy]').first().click();check('normal-work exact clipboard '+tool,await p.evaluate(()=>__copies.at(-1))===q4);check('normal-work counts '+tool,/(결제 2건)[\s\S]*로그인 2건/.test(await p.locator('main').innerText()));
 await p.locator('#next').click();await p.waitForFunction(()=>location.hash==='#step2/verify/4'&&document.querySelector('main').dataset.route==='step2/verify/4');check('skill follows question four '+tool,(await p.locator('h1').innerText()).includes('스킬 확인: 프로젝트 밖 새 대화에서 부르기'));const text=await p.locator('main').innerText();check('outside project and fictitious contact '+tool,text.includes('밖')&&text.includes('가상'));check('checks the table and missing values '+tool,text.includes('안건 / 결정 / 담당·기한')&&text.includes('확인 필요')&&!/\[화면 확인 필요\]|스킬을 썼다는 표시가 보여요|스킬이 쓰인 거예요/.test(text));check('ChatGPT selection advice scoped '+tool,tool==='ChatGPT'?text.includes('@'):!text.includes('@'));await p.locator('[data-copy]').first().click();check('skill exact clipboard '+tool,await p.evaluate(()=>__copies.at(-1))===skillFor(tool));
 await p.locator('#next').click();await p.waitForFunction(()=>location.hash==='#step2/verify/5'&&document.querySelector('main').dataset.route==='step2/verify/5');check('checklist nine checks in two groups '+tool,await p.locator('.validation input').count()===9&&JSON.stringify(await p.locator('.validation .check-group').allInnerTexts())===JSON.stringify(['지금 함께 체크해요','15:00 개별 실습에서 체크해요']));await p.locator('.diagnostics > summary').click();check('new diagnosis '+tool,(await p.locator('.diagnostics').innerText()).includes('질문 4에서 요약을 거절하거나 개인정보를 지우라고 함')&&await p.locator('.diagnostics details').count()===10);check('skill reference '+tool,(await p.locator('.validation').innerText()).includes('프로젝트 밖 새 대화에서 스킬 이름과 메모만'));check('negative requests explicitly limited to questions 1 to 3 '+tool,(await p.locator('.validation').innerText()).includes('질문 1~3의 답변 중'));/* B안: question 4 is the 8th check (after the 5 '지금 함께' checks and questions 2·3) */await p.locator('.validation input').nth(7).check();check('normal work result checkable '+tool,(await p.locator('.validation label').nth(7).innerText()).includes('질문 4')&&await p.locator('.validation input').nth(7).isChecked());
 for(const route of ['step2/verify/3','step2/verify/4','step2/verify/5']){await p.evaluate(route=>CourseTutorial.go(route),route);await p.waitForFunction(route=>document.querySelector('main').dataset.route===route,route);check('no overflow '+width+tool+route,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));check('no production placeholders '+tool+route,!/\[화면 확인 필요\]|\[결정 필요\]|\/Users\/|[\w.-]+@[^\s]+\.[a-z]{2,}/i.test(await p.locator('main').innerText()));}await p.close();
 }check('no runtime errors',errors.length===0);console.log(JSON.stringify({checks,screens:12,errors,protectedValues:fixture.protectedObjectHashes.length,resources:Object.keys(fixture.resourceHashes).length}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r))});
