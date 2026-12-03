#!/usr/bin/env python3
"""docs/participant/index.html 을 Apps Script 용 apps-script/index.html 로 복사한다.

- 원본 페이지는 바꾸지 않는다.
- </body> 앞에 로그인 계정 표시 스크립트를 넣는다. Apps Script 밖(GitHub Pages)에서는 아무 일도 하지 않는다.
사용: python3 scripts/build_apps_script.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "docs" / "participant" / "index.html"
DST = ROOT / "apps-script" / "index.html"

SNIPPET = """<style>#viewer{font-size:.8em;opacity:.7;margin-left:.75em;white-space:nowrap}@media (max-width:640px){#viewer{display:none}}</style>
<script>
(function(){
  if (!(window.google && google.script && google.script.run)) return;
  google.script.run.withSuccessHandler(function(email){
    if (!email) return;
    var box = document.querySelector('header .context');
    if (!box) return;
    var s = document.createElement('span');
    s.id = 'viewer';
    s.textContent = email;
    s.title = '로그인한 계정';
    box.appendChild(s);
  }).getViewer();
})();
</script>
"""

def main():
    html = SRC.read_text(encoding="utf-8")
    if html.count("</body>") != 1:
        raise SystemExit("원본에서 </body> 를 하나만 찾아야 합니다.")
    if "<?" in html:
        raise SystemExit("원본에 '<?' 가 있어 Apps Script 템플릿과 충돌할 수 있습니다.")
    DST.write_text(html.replace("</body>", SNIPPET + "</body>"), encoding="utf-8")
    print(f"{DST.relative_to(ROOT)} 생성 ({DST.stat().st_size:,} bytes)")

if __name__ == "__main__":
    main()
