"""Check every text codepoint against the actual external or embedded WOFF2 cmap.

The full HTML is a conservative superset of rendered text: it includes static
labels, JSON, script templates, CSS content and decoded character references.
Only the explicit emoji/icon characters below use the system fallback.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
import argparse
import base64
import html
import io
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
FALLBACK = {0x2610: 'checkbox icon', 0x270B: 'stop hand emoji',
            0x1F4A1: 'idea emoji', 0x1F3AF: 'target emoji',
            0x2304: 'menu caret as shown in the ChatGPT app (not in Pretendard)'}
DATA_URL = re.compile(r'data:font/woff2;base64,([A-Za-z0-9+/=]+)')


def text_codepoints(source):
    source = DATA_URL.sub('', source)
    # JSON/JavaScript may escape a visible glyph instead of storing UTF-8 text.
    source = re.sub(r'\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})',
                    lambda m: chr(int(m[1] or m[2], 16)), source)
    return {ord(c) for c in html.unescape(source)
            if not c.isspace() and ord(c) >= 32}


def inspect(file, font_file=None):
    source = file.read_text()
    # The participant page loads its script and styles from assets/ (12/6); their text renders too.
    for name in ('assets/participant.js', 'assets/participant.css'):
        extra = file.parent / name
        if extra.exists():
            source += extra.read_text()
    embedded = DATA_URL.search(source)
    if font_file:
        font = TTFont(font_file)
    elif embedded:
        font = TTFont(io.BytesIO(base64.b64decode(embedded[1])))
    else:
        font = TTFont(file.parent / 'assets/PretendardCourse.woff2')
    cmap = font.getBestCmap()
    chars = text_codepoints(source)
    missing = sorted(chars - set(cmap) - set(FALLBACK))
    return {'html': str(file), 'required': len(chars), 'cmap': len(cmap),
            'missing': [{'char': chr(c), 'codepoint': f'U+{c:04X}'} for c in missing],
            'intentionalFallback': [{'char': chr(c), 'reason': FALLBACK[c]}
                                    for c in sorted(chars & set(FALLBACK))]}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, action='append')
    parser.add_argument('--font', type=Path, help='Override font for a regression/mutation check')
    args = parser.parse_args()
    files = args.html or [ROOT / 'docs/participant/index.html']
    optional_guide = ROOT / 'docs/setup/index.html'
    if not args.html and optional_guide.exists():
        files.append(optional_guide)
    results = [inspect(p, args.font) for p in files]
    print(json.dumps(results, ensure_ascii=False, indent=2))
    sys.exit(1 if any(r['missing'] for r in results) else 0)
