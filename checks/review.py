"""Run from any directory with Python 3 and Node.js. No external packages."""
from pathlib import Path
from html.parser import HTMLParser
import re
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
class Review(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.links, self.articles = set(), set(), set()
    def handle_starttag(self,tag,attrs):
        a = dict(attrs)
        if 'id' in a:
            if a['id'] in self.ids:
                raise ValueError('Duplicate ID '+a['id'])
            self.ids.add(a['id'])
        if tag == 'article':
            self.articles.add(a['id'])
        if tag == 'a':
            self.links.add(a['href'])

review = Review()
review.feed((root/'Sennit-review.html').read_text(encoding='utf8'))
docs = [root/'README.md', *sorted((root/'docs').glob('*.md'))]
if review.articles != {p.stem for p in docs}:
    raise ValueError('Missing or extra review chapters')
for link in review.links:
    if not link.startswith('https://') and not (link.startswith('#') and link[1:] in review.ids):
        raise ValueError('Broken internal link '+link)
for p in docs:
    content = p.read_text(encoding='utf8')
    for target in re.findall(r'\]\(([^)]+)\)',content):
        if target.startswith('https://'):
            continue
        name,_,anchor=target.partition('#')
        if not (p.parent/name).is_file() or (anchor and anchor not in review.ids):
            raise ValueError(f'{p}: {target}')
    for stale in ('If an exact address is already open in this profile, offer to focus it.',
                  'Mark the task done to archive it','If rendering fails, revert the changed fields',
                  'Once the local save succeeds, offer **Close saved tabs**',
                  'The engine decision remains open','Engine selection remains open'):
        if stale in content:
            raise ValueError('Retired rule in '+p.name+': '+stale)
print('PASS chapter coverage, internal links and retired wording checks',flush=True)
# The browser drops a script with a syntax error without a word that a test would see.
for script in sorted([*(root/'checks'/'design').glob('*.cjs'),*(root/'sennit').rglob('*.js'),*(root/'sennit').rglob('*.mjs')]):
    subprocess.run(['node','--check',script],check=True)
subprocess.run(['node','checks/preview.cjs'],cwd=root,check=True)
subprocess.run([sys.executable,'checks/concept.py'],cwd=root,check=True)
subprocess.run([sys.executable,'checks/spec.py'],cwd=root,check=True)
subprocess.run([sys.executable,'-B','checks/storage.py'],cwd=root,check=True)
subprocess.run([sys.executable,'-B','checks/build.py'],cwd=root,check=True)
subprocess.run([sys.executable,'-B','tests/updates.py'],cwd=root,check=True)
for test in sorted((root/'tests').glob('*.mjs')):
    subprocess.run(['node',test],cwd=root,check=True)
