const environment = document.querySelector('#environment');
const envButton = document.querySelector('.env-btn');
const osSelect = document.querySelector('#os');
const toolSelect = document.querySelector('#tool');
const status = document.querySelector('#status');
let selection = { os: '', tool: 'Claude' };

// QA 1-4·2-4: 체크 상태는 도구별로 따로 두고(처음 고른 도구는 빈 상태), 선택 환경·도구·도구별 체크를 이 브라우저에 저장한다.
const STORE_KEY = 'kep-onepage-progress-v1';
const TOOLS = ['Claude', 'ChatGPT'];
const checkboxes = [...document.querySelectorAll('#submit-check input[type="checkbox"]')];
let checks = { Claude: [], ChatGPT: [] };

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (!saved) return;
    if (TOOLS.includes(saved.tool)) selection = { os: ['Mac', 'Windows'].includes(saved.os) ? saved.os : '', tool: saved.tool };
    TOOLS.forEach((tool) => { if (Array.isArray(saved.checks?.[tool])) checks[tool] = saved.checks[tool].map(Boolean); });
  } catch { /* 저장소를 못 쓰면 저장 없이 동작 */ }
}
function saveProgress() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ os: selection.os, tool: selection.tool, checks })); } catch { /* 무시 */ }
}
function showChecks() {
  const state = checks[selection.tool] || [];
  checkboxes.forEach((box, i) => { box.checked = Boolean(state[i]); });
}
checkboxes.forEach((box, i) => box.addEventListener('change', () => {
  const state = checks[selection.tool];
  state.length = checkboxes.length;
  for (let k = 0; k < checkboxes.length; k += 1) state[k] = Boolean(state[k]);
  state[i] = box.checked;
  saveProgress();
}));
loadProgress();

function pasteLocation(destination, tool) {
  return {
    chat: `${tool} 새 대화`,
    project: `${tool}의 「공통과정」 프로젝트 안 새 대화`,
    'claude-skill': 'Claude 새 대화 입력창',
    instructions: `${tool}의 「공통과정」 프로젝트 지침 칸`,
    checklist: `${tool}에서 자주 쓰는 프로젝트의 지침 칸`,
  }[destination];
}

function applySelection() {
  const label = [selection.os, selection.tool].filter(Boolean).join(' · ');
  envButton.textContent = `${selection.tool} 안내를 보고 있어요 · 바꾸기`;
  document.querySelector('#capture-env').textContent = label;
  showChecks();
  document.querySelectorAll('[data-branch]').forEach((node) => {
    node.hidden = node.dataset.branch !== selection.tool;
  });
  document.querySelectorAll('[data-choice]').forEach((details) => {
    const axis = details.dataset.choice;
    if (!selection[axis]) return;
    details.open = true;
    details.classList.add('has-choice');
    details.querySelectorAll(`[data-${axis}]`).forEach((node) => {
      node.hidden = node.dataset[axis] !== selection[axis];
    });
  });
  document.querySelectorAll('.copy[data-paste]').forEach((box) => {
    const location = pasteLocation(box.dataset.paste, selection.tool);
    const destination = box.querySelector('.copy-destination');
    if (destination) destination.textContent = `붙여 넣을 곳 · ${location}`;
    const button = box.querySelector('.copy-btn');
    clearTimeout(button.copyReset);
    button.textContent = '전체 복사';
  });
  return label;
}

envButton.addEventListener('click', () => {
  osSelect.value = selection.os || 'Mac';
  toolSelect.value = selection.tool;
  environment.showModal();
});
environment.addEventListener('close', () => {
  if (environment.returnValue === 'apply') {
    selection = { os: osSelect.value, tool: toolSelect.value };
    status.textContent = `${applySelection()} 환경을 적용했어요.`;
    saveProgress();
  } else if (environment.returnValue === 'reset') {
    selection = { os: '', tool: 'Claude' };
    checks = { Claude: [], ChatGPT: [] };
    try { localStorage.removeItem(STORE_KEY); } catch { /* 무시 */ }
    applySelection();
    status.textContent = '처음 상태로 돌렸어요. 선택한 환경과 체크를 모두 지웠어요.';
  }
  environment.returnValue = '';
  envButton.focus();
});
applySelection();

const quizButtons = [...document.querySelectorAll('.quiz-buttons button')];
quizButtons.forEach((button) => button.addEventListener('click', () => {
  quizButtons.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === button)));
  document.querySelector('#quiz-answer').open = true;
}));

async function copyText(button) {
  const box = button.closest('.copy');
  const payload = box.querySelector('pre');
  try {
    await navigator.clipboard.writeText(payload.textContent);
    button.textContent = `복사됨 · 이제 ${selection.tool}에 붙여 넣으세요`;
    status.textContent = `${box.querySelector('strong').textContent} 복사됨. ${pasteLocation(box.dataset.paste, selection.tool)}에 붙여 넣으세요.`;
    clearTimeout(button.copyReset);
    button.copyReset = setTimeout(() => { button.textContent = '전체 복사'; }, 3500);
  } catch {
    payload.focus();
    const range = document.createRange();
    range.selectNodeContents(payload);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = '전문을 선택했어요. 복사 단축키를 눌러 주세요.';
  }
}
document.querySelectorAll('.copy-btn').forEach((button) => {
  button.addEventListener('click', () => copyText(button));
});

function focusDestination() {
  const id = window.location.hash.slice(1);
  if (!id) return;
  const target = document.getElementById(id + '-title');
  target?.focus({ preventScroll: true });
  const section = target?.closest('.block');
  document.querySelectorAll('.chips a').forEach((link) => {
    if (section && link.hash === '#' + section.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', focusDestination);
// 목차 칩: 브라우저 기본 이동에 맡기지 않고 직접 그 구역 제목으로 옮긴다(같은 칩을 다시 눌러도 이동, 도착 구역 잠깐 표시).
document.querySelectorAll('.chips a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const section = document.querySelector(link.hash);
    if (!section) return;
    event.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = section.getBoundingClientRect().top + window.scrollY - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
    if (window.location.hash !== link.hash) history.pushState(null, '', link.hash);
    focusDestination();
    section.classList.remove('arrived');
    void section.offsetWidth;
    section.classList.add('arrived');
    setTimeout(() => section.classList.remove('arrived'), 2000);
  });
});
focusDestination();

// 제출 링크는 여기 한 곳에만 둔다(팀장이 나중에 줌). 값을 넣으면 그 버튼이 링크로 열리고 「확인 필요」 배지가 사라진다.
const SUBMIT_LINKS = {
  practice: 'https://docs.google.com/forms/d/e/1FAIpQLSfHPrf3B1769ZXgyrkOJngTicUG-_tQHS4ojVtW1fNXz1UcJQ/viewform', // 5 실습 과제 제출하기 · ① 실습 결과 제출 (lead 12/9)
  survey: 'https://docs.google.com/forms/d/e/1FAIpQLSeDeZBOUn5xxiHpyeBOnNkCnZyzuy-6N65Fs0EPh2eB94LX6A/viewform', // 6 AI 활용 현황 및 교육 니즈 설문하기 (lead 12/9)
  mission: 'https://docs.google.com/forms/d/e/1FAIpQLScEk4xYKVsTNf6PGjj32QM4MzmzKS_WFx1cTDqxpXeHQjuj1g/viewform', // 7 테이크아웃 미션 제출하기 · 미션 제출 (lead 12/9)
};
Object.entries(SUBMIT_LINKS).forEach(([key, href]) => {
  if (!href) return;
  const button = document.querySelector(`[data-submit="${key}"]`);
  if (!button) return;
  const link = document.createElement('a');
  link.className = 'submit-link submit-btn';
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener';
  link.dataset.submit = key;
  link.textContent = button.textContent;
  button.replaceWith(link);
  document.querySelector(`[data-submit-pending="${key}"]`)?.remove();
});
