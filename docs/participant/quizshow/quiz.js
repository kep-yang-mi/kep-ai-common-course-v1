// Daymon과 함께 퀴즈퀴즈쇼 — the lead's 10 OX questions (12/9).
// Nothing is saved and nothing is sent anywhere: a reload starts over.
const ABA = 'https://www.americanbar.org/groups/litigation/resources/newsletters/appellate-practice/hallucinations-keep-happening/';
const QUESTIONS = [
  { q: '비밀번호나 보안 키(API 키)를 AI 채팅창에 그대로 붙여넣어도 안전하다.', a: 'X',
    explain: '비밀번호·키·주민번호 같은 <b>민감정보는 넣기 전에 지웁니다.</b> AI에 넣는 순간 내 손을 떠날 수 있어요. 「넣기 전」 점검이 첫 번째 원칙입니다.',
    sources: [{ t: 'AI 사용 5대 질문(②민감정보 지웠나 ③필요한 자료만) · 일반 보안 상식' }] },
  { q: 'AI도 사실이 아닌 내용을 사실처럼 그럴듯하게 지어낼 때가 있다(할루시네이션).', a: 'O',
    explain: '네, 있습니다. 이걸 <b>할루시네이션(환각)</b>이라고 해요. AI는 «그럴듯한 말»을 잘 만들지, «사실»을 보장하진 않습니다. 그래서 <b>공유 전 원문 대조</b>가 필요합니다.',
    sources: [{ t: '미국 변호사협회(ABA) — 법정 제출 AI 허위 인용 사례 다수', u: ABA }] },
  { q: 'AI가 대신 써주거나 보냈더라도, 그 결과에 대한 책임은 (도구가 아니라) 사람에게 있다.', a: 'O',
    explain: '맞습니다. 책임은 <b>도구에 떠넘길 수 없어요.</b> AI는 초안을 돕지만, 보낸 결과의 책임은 <b>사람에게</b> 있습니다. 오늘의 한 줄 — <b>「판단은 내가 해요.」</b>',
    sources: [{ t: 'AI 사용 원칙(세 시점 「공유 전 — 게시·전송은 사람이 확인」)' }] },
  { q: 'AI 에이전트는 사람이 매 단계 지시하지 않아도, 여러 단계를 스스로 이어서 수행할 수 있다.', a: 'O',
    explain: '네. 한 번 묻고 한 번 답하는 챗봇과 달리, <b>에이전트</b>는 목표를 받아 «계획 → 실행 → 결과 확인»을 <b>여러 단계 스스로</b> 돕니다. 단, 중요한 승인은 사람에게 확인받도록 설계하는 게 좋아요.',
    sources: [{ t: 'Microsoft Learn — What is an AI agent', u: 'https://learn.microsoft.com/en-us/training/modules/develop-ai-enabled-apps-using-github-copilot-sdk/2-what-ai-agent' }] },
  { q: 'AI가 근거라며 제시한 출처(링크·논문·판례)는 실제로 존재하지 않는 가짜일 수 있다.', a: 'O',
    explain: '네. AI는 <b>그럴듯한 가짜 출처</b>를 지어내기도 합니다. 실제로 변호사들이 AI가 만든 <b>가짜 판례</b>를 법원에 냈다가 제재·벌금을 받은 사례가 다수예요. <b>출처는 꼭 원문을 눌러 확인</b>하세요.',
    why: '«출처까지 달려 있으면 믿을 만하겠지»가 함정. 출처 형식이 곧 사실은 아닙니다.',
    sources: [{ t: 'Bloomberg Law', u: 'https://news.bloomberglaw.com/us-law-week/fake-ai-citations-produce-fines-for-california-alabama-lawyers' }, { t: 'ABA', u: ABA }] },
  { q: '웹페이지나 문서 안에 숨겨둔 문장이, 그걸 읽은 AI의 행동을 몰래 조종할 수 있다(프롬프트 인젝션).', a: 'O',
    explain: '네. 사람 눈엔 안 보이게 숨긴 글(흰 글씨·메타데이터 등)을 AI는 <b>보통 텍스트로 읽어</b> 그대로 따를 수 있습니다. 이게 <b>프롬프트 인젝션</b>이고, OWASP가 꼽은 <b>LLM 위험 1위</b>예요. 그래서 «아무 자료나 AI에 통째로 먹이기»가 위험합니다.',
    why: '«나만 보는 화면인데 누가 조종해?»가 함정. AI가 읽는 자료 속에 공격이 숨습니다.',
    sources: [{ t: 'OWASP LLM01: Prompt Injection', u: 'https://genai.owasp.org/llm01/' }] },
  { q: 'AI가 아주 자신 있고 매끄럽게 답하면, 그만큼 사실일 가능성이 높다.', a: 'X',
    explain: '아니요. AI의 <b>말투의 확신</b>과 <b>내용의 정확성</b>은 <b>별개</b>입니다. 틀린 답도 아주 당당하게 합니다. 그래서 «확신에 찬 말투»가 아니라 <b>원문 대조</b>로 판단하세요.',
    why: '사람은 «당당하게 말하면 맞겠지»라고 느끼는데, AI에겐 이 신호가 통하지 않습니다.',
    sources: [{ t: 'AI 사용 원칙(「공유 전 — 숫자·인용 원본 대조」)' }, { t: '할루시네이션 사례(ABA)', u: ABA }] },
  { q: 'AI에 자료를 넣을 때, 어떻게 정리해서 넣느냐가 많이 넣느냐보다 정답 정확도에 더 중요하다.', a: 'O',
    explain: '맞습니다. <b>«양»보다 «질(정리)»</b>입니다. 핵심만 골라 정돈해 넣은 자료가, 잔뜩 넣은 것보다 더 정확한 답을 만들어요. AI는 입력이 많고 어수선하면 핵심을 놓칩니다. 오늘의 원칙 — <b>「필요한 자료만.」</b>',
    why: '«자료는 많이 넣을수록 좋겠지»가 함정 → 그래서 X를 고르면 틀립니다. 실제론 정리된 핵심 &gt; 많은 양.',
    sources: [{ t: 'Lost in the Middle, TACL 2024', u: 'https://arxiv.org/abs/2307.03172' }, { t: 'AI 사용 5대 질문 ③「필요한 자료만」' }] },
  { q: '대화형 AI에 똑같은 질문을 다시 물으면, 답이 매번 조금씩 달라질 수 있다.', a: 'O',
    explain: '네. AI는 다음 단어를 <b>확률적으로</b> 고르며 답을 «생성»합니다 — 계산기처럼 정해진 값을 꺼내는 게 아니에요. 그래서 같은 질문에도 표현·내용이 조금씩 달라질 수 있습니다. <b>배움 포인트 — «한 번 잘 나온 답»이 «항상 그렇다»는 뜻은 아니다.</b> 중요하면 한 번 더 확인하세요.',
    why: '«컴퓨터니까 같은 질문엔 같은 답»이 함정. AI는 생성형이라 매번 조금씩 다를 수 있습니다.',
    sources: [{ t: 'Non-Determinism of Deterministic LLM Settings, arXiv 2408.04667', u: 'https://arxiv.org/pdf/2408.04667' }] },
  { q: 'MCP는 AI 모델을 더 똑똑하게(성능을 높게) 만들어 주는 기술이다.', a: 'X',
    explain: '아니요. <b>MCP는 «연결 표준»</b>입니다 — AI를 사내 위키·DB·도구에 <b>꽂아주는 «USB-C 단자»</b> 같은 것. 모델 머리를 좋게 하는 게 아니라, AI가 <b>바깥 자료를 읽고 쓰게</b> 연결해 줍니다(우리 실습의 「MCP로 위키 연결」이 그 예).',
    why: '«새 AI 기술 = 더 똑똑한 모델»이라는 뭉뚱그림이 함정. 성능(모델)과 연결(MCP)은 다른 층입니다.',
    sources: [{ t: 'Anthropic — Introducing the Model Context Protocol', u: 'https://www.anthropic.com/news/model-context-protocol' }] },
];

const form = document.querySelector('#quiz-form');
const list = document.querySelector('#questions');
const remaining = document.querySelector('#remaining');
const submitBtn = document.querySelector('#submit-btn');
const result = document.querySelector('#result');
const reviews = document.querySelector('#reviews');

list.innerHTML = QUESTIONS.map((item, i) => `
  <li class="question" id="q${i + 1}"><fieldset>
    <legend><span class="q-number">${i + 1}</span><span class="q-text">${item.q}</span></legend>
    <div class="ox" role="radiogroup" aria-label="${i + 1}번 답 고르기">
      <label><input type="radio" name="q${i + 1}" value="O"><span>O</span></label>
      <label><input type="radio" name="q${i + 1}" value="X"><span>X</span></label>
    </div>
  </fieldset></li>`).join('');

const answers = () => QUESTIONS.map((_, i) => form.querySelector(`input[name="q${i + 1}"]:checked`)?.value || '');

function update() {
  const picked = answers();
  const left = picked.map((v, i) => (v ? 0 : i + 1)).filter(Boolean);
  submitBtn.disabled = left.length > 0;
  remaining.innerHTML = left.length
    ? `<b>${QUESTIONS.length - left.length}/${QUESTIONS.length}</b> 골랐어요 · 남은 문항 ${left.map((n) => `<a href="#q${n}">${n}번</a>`).join(' ')}`
    : `<b>${QUESTIONS.length}/${QUESTIONS.length}</b> 모두 골랐어요 · 제출해 주세요`;
  list.querySelectorAll('.question').forEach((li, i) => li.classList.toggle('done', !!picked[i]));
}
form.addEventListener('change', update);

const sourceHtml = (s) => (s.u ? `<a href="${s.u}" target="_blank" rel="noopener">${s.t}</a>` : s.t);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const picked = answers();
  if (picked.some((v) => !v)) return;
  const score = picked.filter((v, i) => v === QUESTIONS[i].a).length;
  document.querySelector('#result-title').textContent = `${QUESTIONS.length}문제 중 ${score}개 맞혔어요`;
  reviews.innerHTML = QUESTIONS.map((item, i) => {
    const ok = picked[i] === item.a;
    return `<li class="review ${ok ? 'right' : 'wrong'}">
      <p class="review-head"><span class="q-number">${i + 1}</span><span class="mark">${ok ? '맞음' : '틀림'}</span></p>
      <p class="q-text">${item.q}</p>
      <dl class="answer-line"><div><dt>내 답</dt><dd>${picked[i]}</dd></div><div><dt>정답</dt><dd>${item.a}</dd></div></dl>
      <p class="explain">${item.explain}</p>
      ${item.why ? `<p class="why"><b>왜 직관이 틀리나</b> ${item.why}</p>` : ''}
      <p class="source"><b>출처</b> ${item.sources.map(sourceHtml).join(' · ')}</p>
    </li>`;
  }).join('');
  form.hidden = true;
  result.hidden = false;
  window.scrollTo(0, result.offsetTop - 16);
  document.querySelector('#result-title').focus();
});

document.querySelector('#retry-btn').addEventListener('click', () => {
  form.reset();
  update();
  result.hidden = true;
  form.hidden = false;
  window.scrollTo(0, form.offsetTop - 16);
  document.querySelector('#quiz-title').focus();
});

// Hero picture: shown only once the file exists (the Designer delivers it later).
const hero = document.querySelector('.hero-img');
if (hero) {
  const probe = new Image();
  probe.onload = () => { hero.src = probe.src; hero.hidden = false; hero.closest('.hero').classList.remove('no-img'); };
  probe.src = hero.dataset.src;
}

update();
