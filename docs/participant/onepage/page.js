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
    'claude-skill': '회사 규칙 스킬을 선택한 Claude 새 대화',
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
    box.querySelector('.copy-destination').textContent = `붙여넣을 곳 · ${location}`;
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
focusDestination();
