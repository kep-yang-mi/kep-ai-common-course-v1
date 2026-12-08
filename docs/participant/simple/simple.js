// 심플 버전 페이지 3(원스톱). 데이터: index.html 의 #simple-data (content.json + 자세한 버전에서 가져온 복사·체크리스트 문장).
// 환경은 주소 ?os=&tool= 에 둔다(자세한 버전과 같은 형식). 체크 상태는 화면 메모리에만 둔다(저장·전송 없음).
(function () {
  'use strict';
  var DATA = JSON.parse(document.getElementById('simple-data').textContent);
  var C = DATA.content, S = DATA.shared;
  var OS = ['Mac', 'Windows'], TOOLS = ['Claude', 'ChatGPT'];
  var CODE = { 'Mac|Claude': 'MC', 'Windows|Claude': 'WC', 'Mac|ChatGPT': 'MG', 'Windows|ChatGPT': 'WG' };
  var LABEL = { MC: 'Mac · Claude', WC: 'Windows · Claude', MG: 'Mac · ChatGPT', WG: 'Windows · ChatGPT', Claude: 'Claude', ChatGPT: 'ChatGPT', Mac: 'Mac', Windows: 'Windows' };
  var ORDER = ['MC', 'MG', 'WC', 'WG'];  // 본문 환경 캐러셀 순서
  var DEFAULT = { os: 'Mac', tool: 'Claude' };  // 처음 열면 Mac · Claude(팀장 12/8)
  var env = readEnv();
  var checks = {}; // 체크 상태: 화면 메모리만
  var main = document.getElementById('main');
  var status = document.getElementById('status');

  function readEnv() {
    var q = new URLSearchParams(location.search);
    var os = OS.indexOf(q.get('os')) >= 0 ? q.get('os') : null;
    var tool = TOOLS.indexOf(q.get('tool')) >= 0 ? q.get('tool') : null;
    if (!os && !tool) return { os: DEFAULT.os, tool: DEFAULT.tool };
    return { os: os || DEFAULT.os, tool: tool || DEFAULT.tool };
  }
  function envCode() { return env.os && env.tool ? CODE[env.os + '|' + env.tool] : null; }
  function envQuery() {
    var q = new URLSearchParams();
    if (env.os) q.set('os', env.os);
    if (env.tool) q.set('tool', env.tool);
    var s = q.toString();
    return s ? '?' + s : '';
  }
  /** 자세한 버전 링크에 같은 환경을 붙인다: "../#a/b/0" → "../?os=..&tool=..#a/b/0" */
  function withEnv(href) {
    var i = href.indexOf('#');
    var base = i < 0 ? href : href.slice(0, i), hash = i < 0 ? '' : href.slice(i);
    return base.split('?')[0] + envQuery() + hash;
  }

  // 환경별 값: 문자열이면 그대로. 객체면 OS+도구 코드 → 도구 → OS 순으로 고른다. 못 고르면 null.
  function pick(v) {
    if (v == null || typeof v === 'string' || Array.isArray(v)) return v;
    var code = envCode();
    if (code && v[code] != null) return v[code];
    if (env.tool && v[env.tool] != null) return v[env.tool];
    if (env.os && v[env.os] != null) return v[env.os];
    return null;
  }
  /** 이 값이 지금 환경에 해당하는가(환경 전용 키만 있는 객체는 그 환경에서만 보인다). */
  function applies(v) {
    if (v == null || typeof v === 'string' || Array.isArray(v)) return true;
    return pick(v) != null;
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /** 문장 안의 `메뉴 이름`만 코드 글꼴로. 나머지는 글자 그대로. */
  /** 문장 안의 `단축키`는 코드 글꼴, [버튼·메뉴]는 굵게(괄호는 그대로 보인다). 「이름」은 글자 그대로. */
  function inline(s) { return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]<]+)\]/g, '<span class="ui">[$1]</span>'); }
  function lis(arr) { return arr.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join(''); }
  /** 환경별 번호 목록(한 단계 한 동작). 환경을 골랐으면 그 갈래 하나. */
  function envList(v, tag) {
    tag = tag || 'ol';
    var cls = tag === 'ol' ? 'actions' : 'keys';
    var one = pick(v);
    if (one != null) return '<' + tag + ' class="' + cls + '"' + (Array.isArray(v) ? '' : ' data-env-branch') + '>' + lis(one) + '</' + tag + '>';
    var keys = Object.keys(v).filter(function (k) { return k.charAt(0) !== '_'; });
    return '<details class="envs"><summary>환경별 안내 보기</summary><dl>' + keys.map(function (k) {
      return '<dt>' + esc(LABEL[k] || k) + '</dt><dd><' + tag + ' class="' + cls + '">' + lis(v[k]) + '</' + tag + '></dd>';
    }).join('') + '</dl></details>';
  }

  function envLink(v) {
    if (!v) return '';
    var one = pick(v);
    var list = one ? [one] : Object.keys(v).map(function (k) { return v[k]; });
    return '<p class="dl">' + list.map(function (x) {
      return '<a href="' + esc(x.href) + '" target="_blank" rel="noopener">' + esc(x.label) + ' ↗<span class="sr"> 새 탭에서 열림</span></a>';
    }).join(' · ') + '</p>';
  }

  var copySeq = 0;
  function copyBox(label, key, opts) {
    opts = opts || {};
    var text = S.copies[key].text;
    var id = 'copy-' + (++copySeq);
    var long = text.split('\n').length > 3;
    return '<div class="copy' + (long ? ' is-long' : '') + (opts.small ? ' small' : '') + '" data-copy="' + key + '">' +
      '<div class="copy-head"><span class="copy-title">' + esc(label) + '</span>' +
      (long ? '<button type="button" class="ghost copy-toggle" aria-expanded="false" aria-controls="' + id + '">펼치기</button>' : '') +
      '<button type="button" class="copy-btn" data-copy-btn aria-describedby="' + id + '-t">전체 복사</button></div>' +
      '<span class="sr" id="' + id + '-t">' + esc(label) + '</span>' +
      '<pre class="copy-body' + (long ? ' collapsed' : '') + '" id="' + id + '" tabindex="0">' + esc(text) + '</pre></div>';
  }
  // ----- ③④ 사진 캐러셀(Designer 12/8 규격, 12/7 캐러셀 조작 규격 재사용) -----
  var CAP = C.captures || { byEnv: {}, info: {} };
  function capKeys(slot) { var e = CAP.byEnv[envCode()]; return (e && e[slot]) || []; }
  /** 본문 첫 번째로 나오는 단어 한 곳에 강조. HTML 태그 밖 글자만 본다. */
  function markFirst(html, word) {
    if (!word) return html;
    var w = esc(word), done = false;
    return html.replace(/(<[^>]*>)|([^<]+)/g, function (m, tag, txt) {
      if (tag || done) return m;
      var i = txt.indexOf(w); if (i < 0) return m;
      done = true; return txt.slice(0, i) + '<mark>' + w + '</mark>' + txt.slice(i + w.length);
    });
  }
  /** 사진에 맞춰 강조할 수 있는 행동 문장(환경을 골랐을 때만). */
  function actionText(v, keys) {
    var raw = pick(v);
    if (raw == null || !keys.length) return envList(v);
    var word = (CAP.info[keys[0]] || [])[0];
    return '<ol class="actions" data-env-branch data-hl="' + esc(JSON.stringify(raw)) + '">' + markFirst(lis(raw), word) + '</ol>';
  }
  function carousel(keys, slot) {
    if (!keys.length) return '';  // 실물 캡처가 없는 환경: 0장 규칙대로 프레임·조작을 숨긴다
    var info = keys.map(function (k) { return CAP.info[k]; });
    var low = info.every(function (x) { return x[3]; });
    var src = function (k) { return 'captures/' + k + '.png'; };
    var paging = keys.length > 1 ? '<div class="paging">' +
      '<button type="button" data-move="-1" aria-label="이전 이미지" disabled><span aria-hidden="true">‹</span></button>' +
      keys.map(function (k, i) { return '<button type="button" class="dot" data-slide="' + i + '" aria-label="전체 ' + keys.length + '장 중 ' + (i + 1) + '번째 이미지"' + (i ? '' : ' aria-current="true"') + '><span></span></button>'; }).join('') +
      '<button type="button" data-move="1" aria-label="다음 이미지"><span aria-hidden="true">›</span></button></div>' : '';
    return '<div class="carousel' + (low ? ' low' : '') + '" role="group" aria-roledescription="사진 캐러셀" aria-label="' + (slot === 'rules' ? '④' : '③') + ' 화면 사진" data-keys="' + keys.join(',') + '" data-index="0">' +
      '<a class="photo" href="' + src(keys[0]) + '" target="_blank" rel="noopener"><img src="' + src(keys[0]) + '" alt="' + esc(info[0][1]) + '" style="--photo-limit:' + info[0][2] + 'px"></a>' +
      '<div class="carousel-controls"><a class="zoom" href="' + src(keys[0]) + '" target="_blank" rel="noopener">이미지 크게 보기 <span aria-hidden="true">↗</span><span class="sr"> 새 탭에서 열림</span></a>' + paging + '</div></div>';
  }
  function slide(frame, index, announce) {
    var keys = frame.dataset.keys.split(',');
    if (index < 0 || index >= keys.length) return;
    var k = keys[index], info = CAP.info[k], src = 'captures/' + k + '.png';
    var img = frame.querySelector('img');
    img.src = src; img.alt = info[1]; img.style.setProperty('--photo-limit', info[2] + 'px');
    frame.querySelectorAll('a').forEach(function (a) { a.href = src; });
    frame.dataset.index = index;
    frame.querySelectorAll('[data-slide]').forEach(function (b) { if (+b.dataset.slide === index) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    var prev = frame.querySelector('[data-move="-1"]'), next = frame.querySelector('[data-move="1"]');
    if (prev) {
      var f = document.activeElement;
      prev.disabled = index === 0; next.disabled = index === keys.length - 1;
      if ((f === prev || f === next) && f.disabled) frame.querySelector('[data-slide="' + index + '"]').focus({ preventScroll: true });
    }
    var p = frame.closest('.step').querySelector('[data-hl]');
    if (p) p.innerHTML = markFirst(lis(JSON.parse(p.dataset.hl)), info[0]);
    if (announce) say((index + 1) + ' / ' + keys.length + ' ' + info[1]);
  }

  // ----- ①~⑥ 바로가기 -----
  var STEPS = [['s1', '①', C.setup.steps[0].title], ['s2', '②', C.setup.steps[1].title]].concat(C.steps.map(function (st) { return [st.id, st.n, st.title]; }));
  var current = 'project';
  function progressNav(cls) {
    return '<nav class="' + cls + '" aria-label="원스톱 실습 단계">' + STEPS.map(function (s) {
      return '<a href="#' + s[0] + '" data-go="' + s[0] + '"' + (s[0] === current ? ' aria-current="step"' : '') + '><span class="p-num" aria-hidden="true">' + s[1] + '</span><span class="p-title">' + esc(s[2]) + '</span><span class="sr">' + s[1] + ' ' + esc(s[2]) + '</span></a>';
    }).join('') + '</nav>';
  }
  function setCurrent(id) {
    current = id;
    document.querySelectorAll('[data-go]').forEach(function (a) { if (a.dataset.go === id) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    main.querySelectorAll('.step,.sub').forEach(function (sec) { sec.classList.toggle('current', sec.id === id); });
  }

  var LB = C.labels;
  var DO = '<span class="field-label">' + esc(LB.do) + '</span>';
  function check(text) { return '<div class="check"><div><b>' + esc(LB.check) + '</b><p>' + inline(text) + '</p></div></div>'; }
  /** [증상, 할 일] 쌍은 "증상 → 할 일" 한 줄, 문자열은 그대로. */
  function stuckLine(x) { return Array.isArray(x) ? '<b>' + inline(x[0]) + '</b> <span aria-hidden="true">→</span><span class="sr">:</span> ' + inline(x[1]) : inline(x); }
  function stuck(list, summary) {
    var items = [];
    (list || []).forEach(function (x) {
      if (applies(x)) { items.push('<li>' + stuckLine(pick(x)) + '</li>'); return; }
      // 환경 전용 문장(예: Windows · Claude 만): 환경을 고르기 전에는 갈래 이름을 붙여 보여 주고, 다른 환경을 골랐으면 숨긴다.
      if (!envCode()) Object.keys(x).forEach(function (k) { items.push('<li><span class="tag">' + esc(LABEL[k] || k) + '</span> ' + stuckLine(x[k]) + '</li>'); });
    });
    if (!items.length) return '';
    return '<details class="help"><summary><span aria-hidden="true">👉 </span>' + esc(summary || LB.stuck) + '</summary><ul>' + items.join('') + '</ul></details>';
  }
  function notes(list) {
    if (!list || !list.length) return '';
    return '<div class="warn"><b><span aria-hidden="true">⚠️ </span>' + esc(LB.warn) + '</b><ul>' + lis(list) + '</ul></div>';
  }
  function secTitle(id, text, extra) {
    return '<h2 class="sec-title" id="' + id + '"><span class="tick" aria-hidden="true">✔</span> ' + esc(text) + (extra ? ' <span class="sec-env">(' + esc(extra) + ')</span>' : '') + '</h2>';
  }
  /** 4환경 캐러셀: 한 번에 한 환경. ‹ › 로 넘기고 점 4개로 바로 고른다. */
  function envCarousel() {
    var code = envCode(), i = ORDER.indexOf(code);
    return '<div class="env-car" role="group" aria-roledescription="환경 캐러셀" aria-label="내 환경 고르기">' +
      '<span class="env-car-k">내 환경</span>' +
      '<div class="env-car-row"><button type="button" class="env-move" data-env-move="-1" aria-label="이전 환경"><span aria-hidden="true">‹</span></button>' +
      '<b class="env-now">' + esc(LABEL[code]) + '</b>' +
      '<button type="button" class="env-move" data-env-move="1" aria-label="다음 환경"><span aria-hidden="true">›</span></button></div>' +
      '<div class="env-dots">' + ORDER.map(function (c, j) {
        return '<button type="button" class="dot" data-env-pick="' + c + '" aria-label="' + esc(LABEL[c]) + ' (' + (j + 1) + '/4)"' + (j === i ? ' aria-current="true"' : '') + '><span></span></button>';
      }).join('') + '</div></div>';
  }
  function setEnvCode(c, focusSel) {
    var k = Object.keys(CODE).filter(function (x) { return CODE[x] === c; })[0].split('|');
    env = { os: k[0], tool: k[1] };
    history.replaceState(null, '', location.pathname + envQuery() + location.hash);
    render();
    if (focusSel) { var f = main.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
    say('환경을 ' + LABEL[c] + '(으)로 바꿨어요. 이 환경 안내만 보여요.');
  }

  function render() {
    var code = envCode();
    var title = C.decisions.title;
    var h = [];
    h.push('<article class="page" data-page="p3">');
    var br = C.decisions.titleBreakAfter;
    var h1 = br && title.indexOf(br) === 0 && title.length > br.length
      ? esc(br) + '<br class="desktop-break"> ' + esc(title.slice(br.length).replace(/^\s+/, '')) : esc(title);
    h.push('<p class="kicker">3 · 실습</p><h1 tabindex="-1">' + h1 + '</h1>');
    h.push('<p class="goal">' + inline(C.goal) + '</p>');
    h.push(progressNav('m-progress'));
    h.push(envCarousel());

    // ✔ 사전 준비 + ①·② 접힘
    var su = C.setup;
    h.push('<section class="prep" aria-labelledby="prep-h">' + secTitle('prep-h', C.prep.title) +
      '<p>' + inline(C.prep.need) + '</p><p class="warn-line"><span aria-hidden="true">⚠️ </span>' + inline(C.prep.warn) + '</p>');
    h.push('<details class="setup"><summary><span class="s-text"><b>' + esc(su.summary) + '</b><span>' + inline(su.lead) + '</span></span></summary><div class="setup-body">');
    su.steps.forEach(function (st, i) {
      h.push('<section class="sub" id="s' + (i + 1) + '"><h4 tabindex="-1">' + esc(st.n + ' ' + st.title) + '</h4>' + envList(st.actions) + envLink(st.download) + check(st.check) + '</section>');
    });
    h.push(stuck(su.stuck) + '</div></details></section>');

    // ✔ 무엇을 하게 되나: 항목: 한 줄 설명
    h.push('<section class="about" aria-labelledby="about-h">' + secTitle('about-h', C.about.title) + '<ul class="concept">' + C.about.items.map(function (x) {
      return '<li><strong>' + esc(x[0]) + '</strong>: ' + inline(x[1]) + '</li>';
    }).join('') + '</ul></section>');

    // ✔ 사용 방법 (환경별): ③~⑥ 번호 1~N
    h.push(secTitle('howto-h', C.howto.title, code ? LABEL[code] : C.howto.noEnv));
    C.steps.forEach(function (st) {
      h.push('<section class="step" id="' + st.id + '" aria-labelledby="' + st.id + '-h"><h3 id="' + st.id + '-h" tabindex="-1"><span class="num">' + esc(st.n) + '</span> ' + esc(st.title) + '</h3>');
      if (st.id === 'project') {
        var pv = st.variants[C.decisions.project] || st.variants.A;
        var pk = capKeys(C.decisions.project === 'B' ? 'projectB' : 'projectA');
        h.push('<div class="do">' + DO + actionText(pv.actions, pk) + '</div>' + carousel(pk, 'project') + check(pv.check) + stuck(st.stuck));
      } else if (st.id === 'rules') {
        var rk = capKeys('rules');
        h.push('<div class="do">' + DO + actionText(st.actions, rk) + '</div>' + copyBox(st.copy.label, st.copy.from));
        if (C.decisions.project === 'B') h.push('<p class="alt"><b>공유 프로젝트 지침이 읽기 전용이면</b> ' + inline(st.doReadonlyB) + '</p>');
        h.push(carousel(rk, 'rules') + check(st.check) + stuck(st.stuck));
      } else if (st.id === 'verify') {
        h.push('<div class="do">' + DO + envList(st.actions) + '</div>' + copyBox(st.copy.label, st.copy.from) + check(st.check) + notes(st.notes));
        h.push('<details class="help more"><summary>' + esc(st.more.summary) + '</summary>' + st.more.items.map(function (it) {
          return copyBox(it.label, it.from) + check(it.check);
        }).join('') + '</details>');
        var df = st.different;
        h.push('<details class="help"><summary><span aria-hidden="true">👉 </span>' + esc(df.summary) + '</summary><ul>' + df.lines.map(function (x) { return '<li>' + stuckLine(x) + '</li>'; }).join('') + '</ul>' +
          df.addLines.map(function (a) { return copyBox(a.label, a.from, { small: true }); }).join('') + '</details>');
      } else if (st.id === 'checklist') {
        h.push('<div class="do">' + DO + envList(st.actions) + '</div>');
        h.push(checklistBox(st));
        h.push('<div class="after"><p class="label">' + esc(st.shortcutLabel) + '</p>' + envList(st.shortcut, 'ul') +
          '<ol class="actions" start="' + (st.actions.length + 1) + '"><li>' + inline(st.submit) + '</li></ol><p><a class="primary-link" data-detail href="' + esc(C.links.submit) + '">' + esc(st.submitLabel) + '</a></p></div>');
        h.push(notes(st.notes) + stuck(st.stuck));
      }
      h.push('</section>');
    });

    var L = C.links;
    h.push('<footer class="page-foot"><p class="detail-links">처음이라 막히면 → 자세한 버전 ' +
      '<a data-detail href="' + esc(L.detailPrepare) + '">①~③ 준비</a> · <a data-detail href="' + esc(L.detailRules) + '">④ 지침 넣기</a> · ' +
      '<a data-detail href="' + esc(L.detailVerify) + '">⑤ 확인 질문</a> · <a data-detail href="' + esc(L.detailChecklist) + '">⑥ 같은 체크리스트</a></p>' +
      '<a class="next" data-detail href="' + esc(L.next) + '">' + esc(L.nextLabel) + '</a></footer>');
    h.push('</article>');
    main.innerHTML = h.join('');

    // 자세한 버전 링크에 지금 환경을 붙인다.
    main.querySelectorAll('a[data-detail]').forEach(function (a) { a.setAttribute('href', withEnv(a.getAttribute('href'))); });
    // 환경은 헤더 버튼 하나로 고른다(PRD "상단에서 한 번"). 고르기 전에는 버튼을 노랑으로 강조한다(대화상자 자동 열기는 하지 않음 — 읽기를 막지 않게).
    document.querySelectorAll('[data-env-label]').forEach(function (el) { el.textContent = code ? LABEL[code] : '고르기'; });
    var hb = document.querySelector('header [data-env-open]');
    hb.classList.toggle('needs-env', !code);
    hb.setAttribute('aria-label', code ? '내 환경 ' + LABEL[code] + ', 바꾸기' : '내 환경 고르기. 고르면 내 환경 안내만 보여요');
    main.querySelectorAll('input[data-check]').forEach(function (cb) { cb.checked = !!checks[cb.dataset.check]; });
    var rail = document.getElementById('rail');
    if (rail) rail.innerHTML = progressNav('progress');
    setCurrent(current);
  }

  function checklistBox(st) {
    var code = envCode();
    var row = function (text, key) {
      return '<li><label><input type="checkbox" data-check="' + key + '"><span>' + inline(text) + '</span></label></li>';
    };
    return '<figure class="cl-box" id="checklist-box" aria-labelledby="cl-title">' +
      '<figcaption><b id="cl-title">' + esc(st.boxTitle) + '</b><span class="cl-env">내 환경: ' + esc(code ? LABEL[code] : '고르지 않음') + '</span></figcaption>' +
      '<ul class="cl">' + S.checklist.main.map(function (t, i) { return row(t, 'm' + i); }).join('') + '</ul>' +
      '<details class="cl-skill"><summary>' + esc(st.skillSummary) + '</summary><ul class="cl">' +
      S.checklist.skill.map(function (t, i) { return row(t, 's' + i); }).join('') + '</ul></details></figure>';
  }

  // ----- 동작 -----
  function say(msg) { status.textContent = ''; setTimeout(function () { status.textContent = msg; }, 30); }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? res() : rej(new Error('copy'));
    });
  }

  main.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy-btn]');
    if (btn) {
      var box = btn.closest('[data-copy]');
      var text = S.copies[box.dataset.copy].text;
      copyText(text).then(function () {
        btn.textContent = '복사됨'; btn.classList.add('done');
        say(box.querySelector('.copy-title').textContent + ' 전체를 복사했어요.');
        setTimeout(function () { btn.textContent = '전체 복사'; btn.classList.remove('done'); }, 2000);
      }, function () {
        var pre = box.querySelector('.copy-body'); setOpen(box, true);
        var r = document.createRange(); r.selectNodeContents(pre); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        say('자동 복사가 안 돼요. 펼친 글을 선택해 두었으니 직접 복사해요.');
      });
      return;
    }
    var tg = e.target.closest('.copy-toggle');
    if (tg) { var b = tg.closest('[data-copy]'); setOpen(b, tg.getAttribute('aria-expanded') !== 'true'); return; }
    if (e.target.closest('[data-env-open]')) openEnv(e.target.closest('[data-env-open]'));
    var em = e.target.closest('[data-env-move]');
    if (em) { var n = ORDER.length, c = ORDER[(ORDER.indexOf(envCode()) + +em.dataset.envMove + n) % n]; setEnvCode(c, '[data-env-move="' + em.dataset.envMove + '"]'); return; }
    var ep = e.target.closest('[data-env-pick]');
    if (ep) { setEnvCode(ep.dataset.envPick, '[data-env-pick="' + ep.dataset.envPick + '"]'); return; }
    var mv = e.target.closest('[data-move],[data-slide]');
    if (mv) { var fr = mv.closest('.carousel'); slide(fr, mv.dataset.slide === undefined ? +fr.dataset.index + +mv.dataset.move : +mv.dataset.slide, true); }
  });
  // ①~⑥ 바로가기(본문 위 6칸·오른쪽 단계 열 공용): ①·②는 묶음을 먼저 열고, 해당 제목으로 이동·초점
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-go]'); if (!a) return;
    e.preventDefault();
    var id = a.dataset.go, sec = document.getElementById(id);
    if (!sec) return;
    if (id === 's1' || id === 's2') main.querySelector('.setup').open = true;
    setCurrent(id);
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    sec.querySelector('h3,h4').focus({ preventScroll: true });
  });
  main.addEventListener('keydown', function (e) {
    if (e.target.closest('.env-car') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); var n = ORDER.length; setEnvCode(ORDER[(ORDER.indexOf(envCode()) + (e.key === 'ArrowLeft' ? -1 : 1) + n) % n], '[data-env-move="' + (e.key === 'ArrowLeft' ? -1 : 1) + '"]'); return; }
    var fr = e.target.closest('.carousel');
    if (fr && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); slide(fr, +fr.dataset.index + (e.key === 'ArrowLeft' ? -1 : 1), true); }
  });
  var touch = null;
  main.addEventListener('touchstart', function (e) { if (e.target.closest('.carousel')) touch = e.changedTouches[0]; }, { passive: true });
  main.addEventListener('touchend', function (e) {
    var fr = e.target.closest('.carousel'); if (!fr || !touch) return;
    var t = e.changedTouches[0], dx = t.clientX - touch.clientX, dy = t.clientY - touch.clientY; touch = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) >= Math.abs(dy) * 1.5) slide(fr, +fr.dataset.index + (dx < 0 ? 1 : -1), true);
  }, { passive: true });
  // 스크롤 위치로 현재 단계 갱신(보이는 단계 중 제목이 위쪽 190px 안에 든 마지막 것). 체크 기록과는 별개.
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var hit = null;
      STEPS.forEach(function (s) { var el = document.getElementById(s[0]); if (!el || !el.offsetParent) return; var r = el.getBoundingClientRect(); if (r.top < 190 && r.bottom > 80) hit = s[0]; });
      if (hit && hit !== current) setCurrent(hit);
    });
  }, { passive: true });
  main.addEventListener('change', function (e) {
    var cb = e.target.closest('input[data-check]');
    if (cb) checks[cb.dataset.check] = cb.checked;
  });
  function setOpen(box, open) {
    var tg = box.querySelector('.copy-toggle'), pre = box.querySelector('.copy-body');
    if (!tg) return;
    tg.setAttribute('aria-expanded', open ? 'true' : 'false'); tg.textContent = open ? '접기' : '펼치기';
    pre.classList.toggle('collapsed', !open);
  }

  // 환경 대화상자(헤더 버튼·본문 버튼 공용). 닫으면 연 버튼으로 초점을 돌린다.
  var dlg = document.getElementById('env-dialog');
  var opener = null;
  function openEnv(btn) {
    opener = btn;
    dlg.querySelectorAll('input[name=os]').forEach(function (r) { r.checked = r.value === env.os; });
    dlg.querySelectorAll('input[name=tool]').forEach(function (r) { r.checked = r.value === env.tool; });
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  document.querySelector('header [data-env-open]').addEventListener('click', function (e) { openEnv(e.currentTarget); });
  dlg.addEventListener('close', function () {
    if (dlg.returnValue === 'ok') {
      var os = dlg.querySelector('input[name=os]:checked'), tool = dlg.querySelector('input[name=tool]:checked');
      env = { os: os ? os.value : env.os, tool: tool ? tool.value : env.tool };
      history.replaceState(null, '', location.pathname + envQuery() + location.hash);
      render();
      opener = document.querySelector('header [data-env-open]');
      say('환경을 ' + (envCode() ? LABEL[envCode()] : [env.os, env.tool].filter(Boolean).join(' · ')) + '(으)로 바꿨어요.');
    }
    if (opener) opener.focus();
  });

  render();
})();
