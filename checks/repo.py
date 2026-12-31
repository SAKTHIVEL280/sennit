"""Check documents, feature IDs, design tokens, leaks and the generated review page.

Run from any directory. Needs the markdown-it-py package.
"""
from pathlib import Path
import re
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
STATUSES = {'Not started', 'In progress', 'In test', 'Accepted', 'Blocked'}
SURFACES = ['frame', 'surface', 'hover', 'frame-hover', 'selected']
# (foreground, background, minimum contrast)
PAIRS = [(text, on, 4.5) for on in SURFACES for text in ('text', 'text-muted')]
PAIRS += [(text, on, 4.5) for on in ('frame', 'surface') for text in ('accent', 'warning', 'danger')]
PAIRS += [(line, on, 3) for on in SURFACES for line in ('control-border', 'focus-ring')]
PAIRS += [('on-action', 'action', 4.5), ('action', 'surface', 3), ('text', 'action-soft', 4.5), ('text', 'raised', 4.5)]
PAIRS += [('hover', 'surface', 1.1), ('frame-hover', 'frame', 1.1)]  # Otherwise nobody sees the pointer arrive.
RAW_VALUE = re.compile(r'#[0-9a-fA-F]{3,8}\b(?=[^{}]*[;}])|\b(?:rgba?|hsla?|oklch|cubic-bezier|steps|linear)\('
                       r'|(?<![\w.-])\d*\.?\d+m?s\b|(?<![\w-])(?:ease|ease-in|ease-out|ease-in-out|linear)(?![\w(-])')

# Effects the design rules ban. Reasons: docs/engineering/design-system.md.
BANNED = re.compile(r'gradient\((?!\$\{\[where, \.\.\.ends)|backdrop-filter|\bblur\(|drop-shadow\(|text-shadow|background-clip:\s*text'
                    r'|text-transform:\s*uppercase|transition(?:-property)?:\s*all\b|outline:\s*(?:none|0)\b')
# Windows says "requested" in the browser's own window (UpdateForcedColors in nsPresContext.cpp), so "active" never matches.
CONTRAST = re.compile(r'forced-colors:\s*active')

LEAKS = {
    'private key': r'-----BEGIN [A-Z ]*PRIVATE KEY',
    'access token': r'\b(?:gh[pousr]_|github_pat_|xox[abprs]-|sk-|AKIA)[A-Za-z0-9_-]{16,}',
    'password': r'(?i)\b(?:password|passwd|secret|api_?key)\b["\']?\s*[:=]\s*["\'][^"\'\s]{6,}["\']',
    'personal folder': r'(?:/home/|/Users/|[A-Z]:\\Users\\)[A-Za-z0-9_]',
}


def links(files):
    for path in files:
        text = re.sub(r'```.*?```', '', path.read_text(encoding='utf8'), flags=re.S)
        for target in re.findall(r'\]\(([^)]+)\)', text):
            if not target.startswith(('https://', '#')):
                if not (path.parent / target.partition('#')[0]).is_file():
                    yield f'{path.relative_to(root)}: broken link {target}'


def features(markdown):
    rows = re.findall(r'^\| ([A-Z]{3}-\d\d) \|.*\| ([^|]+) \|$', markdown, flags=re.M)
    ids = [name for name, _ in rows]
    if not ids:
        yield 'beta.md: no features found'
    for name in sorted({i for i in ids if ids.count(i) > 1}):
        yield f'beta.md: duplicate {name}'
    for name, status in rows:
        if status not in STATUSES:
            yield f'beta.md: {name} has unknown status "{status}"'


def unknown_features(text, name, markdown):
    known = set(re.findall(r'^\| ([A-Z]{3}-\d\d) \|', markdown, flags=re.M))
    for found in sorted(set(re.findall(r'\b[A-Z]{3}-\d\d\b', text)) - known):
        yield f'{name}: {found} is not in the feature list'


def luminance(color):
    channels = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    high, low = sorted((luminance(a), luminance(b)), reverse=True)
    return (high + 0.05) / (low + 0.05)


def tokens(css, motion):
    light, separator, rest = css.partition('@media (prefers-color-scheme: dark)')
    dark = rest.partition(':root[sennit-density')[0]
    color = r'--sennit-color-([\w-]+): (#[0-9a-f]{6});'
    base = dict(re.findall(color, light))
    override = dict(re.findall(color, dark))
    if not separator or base.keys() != override.keys():
        yield 'tokens.css: light and dark must define the same colors'
        return
    for theme, values in (('light', base), ('dark', override)):
        if values['selected'] != values['surface']:
            yield f'tokens.css: {theme} selected tab must match the surface it joins'
        for front, back, minimum in PAIRS:
            ratio = contrast(values[front], values[back])
            if ratio < minimum:
                yield f'tokens.css: {theme} {front} on {back} is {ratio:.2f}, needs {minimum}'
    curves = re.findall(r'(--sennit-ease-[\w-]+): cubic-bezier\(([^)]+)\);', css)
    durations = re.findall(r'(--sennit-duration-[\w-]+): (\d+)ms;', css)
    if not curves or not durations:
        yield 'tokens.css: motion tokens missing'
    for name, points in curves:
        if not all(0 <= float(p) <= 1 for p in points.split(',')):
            yield f'tokens.css: {name} can overshoot'
        if f'| `{name}` | `cubic-bezier({points})` |' not in motion:
            yield f'motion.md: {name} differs from tokens.css'
    for name, value in durations:
        if int(value) > 320:
            yield f'tokens.css: {name} is longer than 320 ms'
        if f'| `{name}` | {value} ms |' not in motion:
            yield f'motion.md: {name} differs from tokens.css'


def raw_values(css, name):
    css = re.sub(r'/\*.*?\*/', lambda m: '\n' * m[0].count('\n'), css, flags=re.S)
    for number, line in enumerate(css.splitlines(), 1):
        for found in RAW_VALUE.finditer(line.partition(':')[2] if ':' in line else ''):
            yield f'{name}:{number}: use a design token instead of {found[0]}'


def banned(css, name):
    for number, line in enumerate(css.splitlines(), 1):
        for found in BANNED.finditer(line):
            yield f'{name}:{number}: {found[0]} is banned by the design rules'


def screens(html, css):
    """The clickable designs must use the current tokens and work without a network."""
    if f'<style id="tokens">\n{css}</style>' not in html:
        yield 'screens.html: its copy of the tokens differs from design/tokens.css'
    for found in re.finditer(r'<link\b|@import|\b(?:src|href)="(?!data:|\$|#)|url\((?!data:)', html):
        yield f'screens.html: {found[0]} would load another file'


def unshipped(names, jar):
    """The browser tests read the folder, so only this notices a file that the build leaves out."""
    for name in names:
        if f'(content/{name})' not in jar:
            yield f'sennit/content/{name}: not listed in sennit/jar.mn'


def modules(names, build):
    """Mozilla's build stops at a list out of order, and the browser tests read the folder instead of the list."""
    listed = re.findall(r'"modules/([^"]+)"', build)
    if listed != sorted(names, key=str.lower):
        yield 'sennit/moz.build: list every file of sennit/modules once, in alphabetical order'


def leaks(text, name):
    for kind, pattern in LEAKS.items():
        for found in re.finditer(pattern, text):
            yield f'{name}:{text.count(chr(10), 0, found.start()) + 1}: possible {kind}'


def staged_leaks():
    """Scan exactly what Git would commit, which can differ from the files on disk."""
    count, found = 0, []
    with tempfile.TemporaryDirectory() as folder:
        subprocess.run(['git', 'checkout-index', '--all', f'--prefix={folder}/'], cwd=root, check=True)
        for path in Path(folder).rglob('*'):
            if path.is_file():
                count += 1
                found += leaks(path.read_text(encoding='utf8', errors='replace'), path.relative_to(folder))
    return count, found


def self_test():
    """Every rule must reject a deliberately broken example."""
    css = (root / 'design/tokens.css').read_text(encoding='utf8')
    motion = (root / 'docs/motion.md').read_text(encoding='utf8')
    beta = (root / 'docs/beta.md').read_text(encoding='utf8')
    broken = [
        tokens(css.replace('--sennit-color-text-muted: #4d5a56', '--sennit-color-text-muted: #a0b0b0'), motion),
        tokens(css.replace('--sennit-color-selected: #ffffff', '--sennit-color-selected: #f4f4f4'), motion),
        tokens(css.replace('0.22, 1, 0.36, 1', '0.22, 1.4, 0.36, 1'), motion),
        tokens(css.replace('duration-slow: 320ms', 'duration-slow: 500ms'), motion),
        tokens(css, motion.replace('| 160 ms |', '| 200 ms |')),
        features(beta + '\n| LAY-01 | Again | Never | Not started |\n'),
        features(beta.replace('| Not started |', '| Done |', 1)),
        unknown_features('See LAY-99.', 'x', beta),
        raw_values('a { color: #fff; }', 'x'),
        raw_values('a {\n  transition: opacity 200ms ease;\n}', 'x'),
        banned('a { background: linear-gradient(red, blue); }', 'x'),
        banned('a { transition: all 1s; }', 'x'),
        screens('<style id="tokens">\n' + css.replace('#ffffff', '#fffffe') + '</style>', css),
        screens('<style id="tokens">\n' + css + '</style><img src="https://example.com/a.png">', css),
        unshipped(['a.svg'], 'content/browser/sennit/b.svg (content/b.svg)'),
        modules(['a.mjs', 'b.mjs'], '"modules/b.mjs", "modules/a.mjs"'),
        # Joined here so this file does not trip its own check.
        leaks('-----BEGIN ' + 'PRIVATE KEY-----', 'x'),
        leaks('ghp_' + 'a' * 36, 'x'),
        leaks('password = ' + '"hunter2hunter2"', 'x'),
        leaks('/home/' + 'someone/notes', 'x'),
    ]
    for number, problems in enumerate(broken, 1):
        if not list(problems):
            raise SystemExit(f'FAIL self-test {number}: broken example was accepted')
    good = 'a:hover {\n  color: var(--sennit-color-text);\n  transition: opacity var(--sennit-duration-fast) var(--sennit-ease-out);\n}'
    if list(raw_values(good, 'x')) or list(banned(good, 'x')):
        raise SystemExit('FAIL self-test: correct CSS was rejected')
    return len(broken)


documents = [p for p in root.rglob('*.md')
             if not {'engine', 'dist', 'node_modules', '.venv'} & set(p.relative_to(root).parts)]
problems = list(links(documents))
beta = (root / 'docs/beta.md').read_text(encoding='utf8')
problems += features(beta)
for path in documents:
    problems += unknown_features(path.read_text(encoding='utf8'), path.relative_to(root), beta)
problems += tokens((root / 'design/tokens.css').read_text(encoding='utf8'),
                   (root / 'docs/motion.md').read_text(encoding='utf8'))
for sheet in (root / 'sennit').rglob('*.css'):
    problems += raw_values(sheet.read_text(encoding='utf8'), sheet.relative_to(root))
for page in [*(root / 'sennit').rglob('*.css'), *(root / 'design').rglob('*.css'), *(root / 'design').rglob('*.html')]:
    text = page.read_text(encoding='utf8')
    if page.name == 'choices.html':
        text = text.replace('gradient(', '')  # It shows the blends of a Space and a field to pick a color from.
    problems += banned(text, page.relative_to(root))
for path in [root / 'design/tokens.css', *(root / 'sennit').rglob('*.css'), *(root / 'sennit').rglob('*.js')]:
    if CONTRAST.search(path.read_text(encoding='utf8')):
        problems.append(f'{path.relative_to(root)}: write (forced-colors), or a Windows contrast theme is not noticed')
problems += screens((root / 'design/screens.html').read_text(encoding='utf8'),
                    (root / 'design/tokens.css').read_text(encoding='utf8'))
content = root / 'sennit/content'
problems += unshipped([f.relative_to(content).as_posix() for f in content.rglob('*') if f.is_file()],
                      (root / 'sennit/jar.mn').read_text(encoding='utf8'))
problems += modules([f.name for f in (root / 'sennit/modules').glob('*.mjs')], (root / 'sennit/moz.build').read_text(encoding='utf8'))
scanned, found = staged_leaks() if (root / '.git').exists() else (0, [])
problems += found
if problems:
    sys.exit('\n'.join('FAIL ' + p for p in problems))
print(f'PASS links in {len(documents)} documents, feature IDs, token contrast and motion values')
print(f'PASS no secrets or personal paths in {scanned} staged files' if scanned else 'SKIP leak check, not a Git checkout')
print(f'PASS {self_test()} broken examples rejected')
subprocess.run([sys.executable, root / 'tools/build_review.py', '--check'], check=True)
print('PASS review page is up to date')
