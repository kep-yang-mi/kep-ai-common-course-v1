const environment = document.querySelector('#environment');
const envButton = document.querySelector('.env-btn');
const osSelect = document.querySelector('#os');
const toolSelect = document.querySelector('#tool');
const status = document.querySelector('#status');
let selection = { os: '', tool: 'Claude' };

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
    if (destination) destination.textContent = `붙여넣을 곳 · ${location}`;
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
    button.textContent = `복사됨 · 이제 ${selection.tool}에 붙여넣으세요`;
    status.textContent = `${box.querySelector('strong').textContent} 복사됨. ${pasteLocation(box.dataset.paste, selection.tool)}에 붙여넣으세요.`;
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
