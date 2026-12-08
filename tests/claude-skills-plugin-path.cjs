// 12/8 (lead, Mac Claude app): skills now live under [플러그인] › [Skills] › [추가]. Public pages must not send
// people to the old '사용자 지정 › Skills' path, and the Claude skill picture must be the new plugin screen.
// ChatGPT paths are untouched. Run: node tests/claude-skills-plugin-path.cjs
'use strict';
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const D = path.resolve(__dirname, '../docs');
const read = f => fs.readFileSync(path.join(D, f), 'utf8');
const pages = ['participant/index.html', 'participant/simple/index.html', 'wrapup/content.js'];
let checks = 0;
for (const f of pages) {
  // 예외: claude-b01-skill-list 그림의 대체 글은 그 그림(옛 화면)을 그대로 설명한다. 그림 교체 때 같이 바꾼다(보고 [확인 필요]).
  const s = read(f).replace(/"alt":"Claude의 사용자 지정 › Skills › 내가 만듦에 meeting-notes가 보인다\./, '');
  assert.ok(!/사용자 지정 › Skills/.test(s), f + ': 옛 경로 사용자 지정 › Skills 없음'); checks++;
  assert.ok(!s.includes('+ 추가 › Claude로 만들기'), f + ': 옛 + 추가 표기 없음'); checks++;
}
const P = read('participant/index.html');
assert.equal((P.match(/플러그인 › Skills › 추가 › Claude로 만들기/g) || []).length, 4, '자세한 버전 새 경로 4곳'); checks++;
assert.ok(P.includes('`플러그인 › Skills`를 열 수 있어요'), '준비 체크 줄'); checks++;
assert.ok(P.includes('"MC-A5":[{"src":"../assets/claude-mac-captures/ai-v1_MC-A5b_plugins-skills-add.png"'), 'MC-A5 자리에 새 플러그인 화면'); checks++;
assert.ok(read('wrapup/content.js').includes("'IMG-S1': {src:'../claude-mac-captures/ai-v1_MC-A5b_plugins-skills-add.png'"), '마무리 IMG-S1 새 그림'); checks++;
assert.ok(P.includes('Skills에서 채팅으로 만들기(Create with chat)를 선택해요.'), 'ChatGPT 경로 그대로'); checks++;
for (const f of ['assets/claude-mac-captures/ai-v1_MC-A5b_plugins-skills-add.png', 'assets/previews/claude-mac-captures/ai-v1_MC-A5b_plugins-skills-add-preview.png']) {
  const b = fs.readFileSync(path.join(D, f));
  assert.equal(b.toString('ascii', 1, 4), 'PNG', f); checks++;
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  assert.deepEqual([w, h], f.includes('preview') ? [832, 481] : [2198, 1271], f + ' 크기'); checks++;
}
console.log(JSON.stringify({ checks }));
