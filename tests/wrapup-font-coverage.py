from pathlib import Path
import sys,json,importlib.util
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('coverage',root/'tests/font-coverage.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
from fontTools.ttLib import TTFont
font=root/'docs/wrapup/assets/PretendardWrapup.woff2'
files=[root/'docs/wrapup/index.html',*list((root/'docs/wrapup').glob('*.js')),*list((root/'docs/wrapup').glob('*.css')),*list((root/'docs/assets/wrapup').glob('*.svg')),root/'docs/assets/wrapup-release.js']
rows=[m.inspect(p,font) for p in files];missing=[r for r in rows if r['missing']]
print(json.dumps({'files':len(rows),'missing':missing},ensure_ascii=False));sys.exit(bool(missing))
