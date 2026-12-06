(() => {
'use strict';
const release=window.WrapupRelease;
// Missing/failed config remains closed; no URL parameter or local clock can open it.
if(!release?.enabled)return;
const content=window.WrapupContent;if(!content)return;
const root=document.getElementById('wrapup'),cards=document.getElementById('cards'),tool=document.getElementById('tool');
const dialog=document.getElementById('image-dialog');let opener;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={folder:'<path d="M4 12h13l4 5h23v26H4z"/><path d="M4 18h40"/>',steps:'<path d="M15 9h29M15 25h29M15 41h29"/><path d="m3 9 3 3 5-6m-8 19 3 3 5-6m-8 19 3 3 5-6"/>',connect:'<rect x="3" y="15" width="14" height="18" rx="4"/><rect x="31" y="15" width="14" height="18" rx="4"/><path d="M17 24h14M10 8v7m0 18v7m28-32v7m0 18v7"/>'};
const visual=img=>`<span class="visual"><span class="image-frame"><img src="../assets/wrapup/${esc(img.src)}" alt="${esc(img.title)}">${img.box?`<i class="highlight" aria-hidden="true" style="left:${img.box[0]}%;top:${img.box[1]}%;width:${img.box[2]}%;height:${img.box[3]}%"></i>`:''}</span></span>`;
const imageButton=id=>{const img=content.images[id];return `<button type="button" class="zoom" data-image="${esc(id)}" aria-label="${esc(img.title)} · 크게 보기">${visual(img)}<span class="zoom-label">${esc(img.title)} · 크게 보기${img.src.endsWith('.svg')?' (설명 그림)':''}${id==='IMG-M1'?'<br>설정을 여는 화면입니다. 연결 여부는 별도로 확인하세요.':''}</span></button>`;};
function render(){
 const current=tool.value;
 cards.innerHTML=content.cards.map(c=>`<article class="keyword" style="--tint:${c.tint};--ink:${c.ink}" aria-labelledby="${c.id}-title"><div class="keyword-head"><svg class="symbol" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[c.icon]}</svg><h2 id="${c.id}-title">${c.number} ${c.name}</h2>${c.tag?`<p class="card-tag">${esc(c.tag)}</p>`:''}<p>${esc(c.meaning)}</p></div><div class="card-body"><div class="today"><h3>실습에서 한 일 · ${esc(current)}</h3><p>${esc(c.today[current])}</p>${imageButton(c.image[current])}</div><div class="tomorrow"><h3>업무에 적용하기</h3><p>${esc(c.tomorrow)}</p></div><details><summary>문제가 있을 때</summary>${c.help.filter(h=>!h.tool||h.tool===current).map(h=>`<div class="help-item"><h3>${esc(h.title)}</h3><p>${esc(h.text)}${current==='ChatGPT'&&h.chatgpt?' '+esc(h.chatgpt):''}</p>${h.image?imageButton(h.image):''}</div>`).join('')}</details></div></article>`).join('');
 cards.querySelectorAll('[data-image]').forEach(b=>b.onclick=()=>{
  const img=content.images[b.dataset.image];opener=b;document.getElementById('image-title').textContent=img.title;document.getElementById('image-content').innerHTML=visual(img);document.getElementById('image-note').textContent=img.note;dialog.showModal();document.getElementById('close-image').focus();
 });
}
const query=new URLSearchParams(location.search),selected=query.get('tool');if(['Claude','ChatGPT'].includes(selected))tool.value=selected;
document.getElementById('environment').onsubmit=e=>e.preventDefault();tool.onchange=()=>{render();document.getElementById('status').textContent=tool.value+' 안내를 표시합니다.';};
dialog.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();document.getElementById('close-image').focus();}});
document.getElementById('close-image').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{document.getElementById('image-content').replaceChildren();opener?.focus();});
render();document.getElementById('closed').hidden=true;root.hidden=false;
})();
