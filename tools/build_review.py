"""Build Sennit-review.html from README.md, docs/*.md and tools/review/.

  python3 tools/build_review.py          write Sennit-review.html
  python3 tools/build_review.py --check  fail if it is out of date
  python3 tools/build_review.py --zip    also write Sennit-review.zip

Needs the markdown-it-py package.
"""
from pathlib import Path
import re
import sys
import zipfile

from markdown_it import MarkdownIt

root = Path(__file__).resolve().parents[1]
# Reading order. A new docs/*.md file must be added here.
ORDER = ['README', 'beta', 'owner-answers', 'motion', 'audit', 'identity', 'personalization', 'resilience', 'layouts', 'product',
         'customization', 'home', 'perspectives', 'privacy', 'delivery', 'installing', 'field-tests',
         'research', 'design', 'requirements', 'windows']
PACKAGE = ['*.md', 'LICENSE', 'engine.json', '.github/*.md', 'Sennit-review.html', 'docs/**/*.md', 'design/*.*', 'design/logo/*', 'checks/*.*',
           'prototype/*.py', 'tools/*.py', 'tools/review/*.html']
render = MarkdownIt('commonmark').enable('table').render


def link(match):
    """Point links at chapters. Files outside the review keep their text only."""
    target, text = match[1], match[2]
    if target.startswith('https://'):
        return match[0]
    path, _, anchor = target.partition('#')
    stem = Path(path).stem
    if stem == 'Sennit-review':
        return f'<a href="#{anchor or "setup"}">{text}</a>'
    if stem in ORDER and Path(path).parent.name in ('', '..', 'docs'):
        return f'<a href="#{anchor or stem}">{text}</a>'
    return text


def article(number, stem):
    source = root / ('README.md' if stem == 'README' else f'docs/{stem}.md')
    body = render(source.read_text(encoding='utf8'))
    body = re.sub(r'<a href="([^"]+)">(.*?)</a>', link, body, flags=re.S)
    body = re.sub(r'<picture>.*?</picture>', '', body, flags=re.S)  # the review page is one offline file
    body = re.sub(r'<p><img [^>]*></p>\n?', '', body)
    body = body.replace('<table>', '<div><table>').replace('</table>', '</table></div>')
    label = f'<small>Chapter {number}</small>' if number else ''
    if stem == 'README':
        demos = (root / 'tools/review/demos.html').read_text(encoding='utf8')
        marker = '<h2>Start here if you want to build or change it</h2>'
        if body.count(marker) != 1:
            raise SystemExit('README.md needs exactly one "Start here if you want to build or change it" heading')
        body = body.replace(marker, demos + marker)
    return f'<article id="{stem}">{label}{body}</article>'


def build():
    missing = {p.stem for p in (root / 'docs').glob('*.md')} ^ (set(ORDER) - {'README'})
    if missing:
        raise SystemExit(f'ORDER and docs/ disagree: {sorted(missing)}')
    head = (root / 'tools/review/head.html').read_text(encoding='utf8')
    return head + ''.join(article(i, s) for i, s in enumerate(ORDER)) + '</main></html>'


if __name__ == '__main__':
    output = root / 'Sennit-review.html'
    html = build()
    if '--check' in sys.argv:
        if output.read_text(encoding='utf8') != html:
            raise SystemExit('Sennit-review.html is out of date. Run python3 tools/build_review.py')
    else:
        output.write_text(html, encoding='utf8')
    if '--zip' in sys.argv:
        files = sorted({p for pattern in PACKAGE for p in root.glob(pattern)})
        with zipfile.ZipFile(root / 'Sennit-review.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
            for path in files:
                archive.write(path, path.relative_to(root))
