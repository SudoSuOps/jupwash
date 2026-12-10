#!/usr/bin/env python3
"""Cache-bust local CSS/JS: rewrite every /css/*.css and /js/*.js reference in the
site's HTML to carry ?v=<first 10 hex of the file's SHA-256>.

Run from the repo root after editing any stylesheet or script:
    python3 scripts/version_assets.py
A test (tests/site-content.test.mjs) fails if a tag is missing or stale.
build_neighborhoods.py runs this automatically at the end.
"""
import hashlib
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.git', 'node_modules', 'worker', 'tests', 'scripts'}
REF = re.compile(r'(?P<attr>(?:href|src)=")(?P<path>/(?:css|js)/[A-Za-z0-9_./-]+\.(?:css|js))(?:\?v=[0-9a-f]*)?(?=")')


def asset_hash(path):
    with open(os.path.join(ROOT, path.lstrip('/')), 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:10]


def html_files():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if name.endswith('.html'):
                yield os.path.join(dirpath, name)


def main():
    cache, changed = {}, 0
    for path in html_files():
        with open(path, encoding='utf-8') as f:
            src = f.read()

        def sub(m):
            p = m.group('path')
            if p not in cache:
                cache[p] = asset_hash(p)
            return f"{m.group('attr')}{p}?v={cache[p]}"

        out = REF.sub(sub, src)
        if out != src:
            with open(path, 'w', encoding='utf-8') as f:
                f.write(out)
            changed += 1
    print(f'versioned {len(cache)} assets across {changed} changed HTML files')


if __name__ == '__main__':
    main()
