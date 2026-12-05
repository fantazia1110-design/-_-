#!/usr/bin/env python3
"""Replace exact hardcoded hex colors with the unified CSS tokens in UI styling files.
Only src/screens, src/ui, src/App.tsx. Skips game data, themes, art, json."""
import re, sys, pathlib

MAP = {
    '#fff': '--c-white', '#ffffff': '--c-white',
    '#000': '--c-black', '#000000': '--c-black',
    '#1b1147': '--c-ink',
    '#1d2a8a': '--c-panel',
    '#2b2670': '--c-panel2',
    '#ffd23f': '--c-gold',
    '#ffc928': '--c-gold2',
    '#ffe27a': '--c-gold-soft',
    '#e9c25b': '--c-gold-deep',
    '#f5b700': '--c-gold-deep2',
    '#fff8e8': '--c-cream',
    '#d6334a': '--c-red',
    '#13803a': '--c-green',
    '#1c9a49': '--c-green2',
    '#6b5fa3': '--c-violet',
    '#6a3df0': '--c-violet2',
    '#e3dcf5': '--c-lav',
    '#3a2200': '--c-brown',
    '#ff9a1f': '--c-orange',
    '#2a1a3a': '--c-dark2',
    '#1a1428': '--c-dark3',
    '#ce1126': '--c-eg-red',
    '#007a3d': '--c-eg-green',
}
# longest first so #ffffff matches before #fff
keys = sorted(MAP, key=len, reverse=True)
rx = re.compile('|'.join(re.escape(k) + r'(?![0-9a-fA-F])' for k in keys), re.IGNORECASE)

roots = ['src/screens', 'src/ui', 'src/App.tsx']
SKIP = {'src/ui/FireCanvas.tsx'}  # canvas fillStyle لا يفهم var()
changed = {}
for root in roots:
    p = pathlib.Path(root)
    files = [p] if p.is_file() else sorted(p.rglob('*'))
    for f in files:
        if f.suffix not in ('.tsx', '.ts', '.css'):
            continue
        src = f.read_text(encoding='utf-8')
        n = 0
        def rep(m):
            global n
            tok = MAP[m.group(0).lower()]
            n += 1
            return f'var({tok})'
        out = rx.sub(rep, src)
        if n:
            f.write_text(out, encoding='utf-8')
            changed[str(f)] = n
for f, n in sorted(changed.items()):
    print(f'{n:4d}  {f}')
print('TOTAL', sum(changed.values()))
