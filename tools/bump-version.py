"""Stamps a version number on every script link so browsers (especially
iPhones) load the new files after an update instead of old cached copies.
Run from the repo root after changing any script: python3 tools/bump-version.py
"""
import re, pathlib, time

version = time.strftime('%Y%m%d%H%M')
files = list(pathlib.Path('scripts').rglob('*.js')) + [pathlib.Path('index.html')]
for f in files:
    s = f.read_text()
    new = re.sub(r"""((?:from|import)\s*\(?\s*['"]\.{1,2}/[\w./-]+?\.js)(\?v=[\w]+)?(['"])""", rf"\1?v={version}\3", s)
    new = re.sub(r'(src="scripts/main\.js)(\?v=[\w]+)?(")', rf'\1?v={version}\3', new)
    new = re.sub(r'(href="styles/game\.css)(\?v=[\w]+)?(")', rf'\1?v={version}\3', new)
    if new != s:
        f.write_text(new)
print('version', version)
