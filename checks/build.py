"""Check that tools/build.py only unpacks and builds Firefox source that matches engine.json.

Uses a tiny invented archive. Needs no network and no Firefox source.
"""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import sys
import tarfile
import tempfile

root = Path(__file__).resolve().parents[1]


def fetch(change_checksum):
    """Run the real command in a throwaway repository. Return (exit code, output, unpacked?)."""
    with tempfile.TemporaryDirectory() as folder:
        repo = Path(folder)
        (repo / 'tools').mkdir()
        shutil.copy(root / 'tools/build.py', repo / 'tools')
        (repo / 'firefox-1.0').mkdir()
        (repo / 'firefox-1.0/mach').write_text('invented\n', encoding='utf8')
        archive = repo / 'firefox-1.0esr.source.tar.xz'
        with tarfile.open(archive, 'w:xz') as tar:
            tar.add(repo / 'firefox-1.0', 'firefox-1.0')
        checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
        if change_checksum:
            checksum = ('1' if checksum[0] == '0' else '0') + checksum[1:]
        (repo / 'engine.json').write_text(json.dumps(
            {'version': '1.0esr', 'source': archive.as_uri(), 'sha256': checksum}), encoding='utf8')
        def command(name):
            # No podman on this path, so a build that is wrongly allowed fails without starting one.
            return subprocess.run([sys.executable, 'tools/build.py', name], cwd=repo, capture_output=True, text=True, env={'PATH': '/nowhere'} if name == 'build' else None)
        run = command('fetch')
        unpacked = (repo / 'engine/firefox/mach').is_file()
        if unpacked:
            # The speed profile goes into the compiler, so a wrong one stops the build too.
            (repo / 'profdata.tar.xz').write_text('something else', encoding='utf8')
            profile = {'profile': (repo / 'profdata.tar.xz').as_uri(), 'profile-sha256': '0' * 64}
            pinned = json.loads((repo / 'engine.json').read_text(encoding='utf8'))
            (repo / 'engine.json').write_text(json.dumps(pinned | profile), encoding='utf8')
            wrong = command('build')
            if 'does not match engine.json' not in wrong.stderr:
                sys.exit(f'FAIL a speed profile with a wrong checksum was not refused\n{wrong.stderr}')
            pin = json.loads((repo / 'engine.json').read_text(encoding='utf8'))
            (repo / 'engine.json').write_text(json.dumps(pin | {'sha256': '0' * 64}), encoding='utf8')
            later = command('build')
            if 'older engine.json' not in later.stderr:
                sys.exit(f'FAIL source from an older engine.json was not refused\n{later.stderr}')
        return run.returncode, run.stdout + run.stderr, unpacked


code, output, unpacked = fetch(change_checksum=False)
if code or not unpacked:
    sys.exit(f'FAIL matching source was not unpacked\n{output}')
code, output, unpacked = fetch(change_checksum=True)
if not code or unpacked or 'SHA-256' not in output:
    sys.exit(f'FAIL source with a wrong checksum was accepted\n{output}')
print('PASS source and speed profile are used only when they match engine.json')

# Patches: applied once, replaced when they change, and refused by name when they do not fit.
with tempfile.TemporaryDirectory() as folder:
    repo = Path(folder)
    for name in ('tools', 'patches', 'engine/firefox', 'design'):
        (repo / name).mkdir(parents=True)
    (repo / 'design/tokens.css').write_text('tokens', encoding='utf8')
    for tool in 'build.py', 'updates.py':
        shutil.copy(root / 'tools' / tool, repo / 'tools')
    (repo / 'engine.json').write_text('{"source": "x/y", "sha256": "0"}', encoding='utf8')
    file, patch = repo / 'engine/firefox/name.txt', repo / 'patches/0001-name.patch'
    file.write_text('one\nFirefox\nthree\n', encoding='utf8')

    def apply(old, new):
        patch.write_text(f'Purpose: test\n\n--- a/name.txt\n+++ b/name.txt\n@@ -1,3 +1,3 @@\n one\n-{old}\n+{new}\n three\n', encoding='utf8')
        run = subprocess.run([sys.executable, 'tools/build.py', 'patch'], cwd=repo, capture_output=True, text=True)
        return run.returncode, run.stdout + run.stderr, file.read_text(encoding='utf8').split()[1]

    for old, new in (('Firefox', 'Sennit'), ('Firefox', 'Sennit'), ('Firefox', 'Braid')):
        code, output, found = apply(old, new)
        if code or found != new:
            sys.exit(f'FAIL patch to {new} left {found}\n{output}')
    code, output, found = apply('Chrome', 'Sennit')
    if not code or '0001-name.patch' not in output or found != 'Firefox':
        sys.exit(f'FAIL a patch that does not fit was not refused cleanly, file says {found}\n{output}')
    patch.unlink()
    # Our own parts are copied beside them, and one that we delete leaves the source too.
    ours, theirs = repo / 'sennit/alerts/a.cpp', repo / 'engine/firefox/browser/components/sennit/alerts/a.cpp'
    ours.parent.mkdir(parents=True)
    ours.write_text('ours', encoding='utf8')
    subprocess.run([sys.executable, 'tools/build.py', 'patch'], cwd=repo, check=True)
    copied = theirs.is_file()
    ours.unlink()
    subprocess.run([sys.executable, 'tools/build.py', 'patch'], cwd=repo, check=True)
    if not copied or theirs.exists():
        sys.exit('FAIL our own parts do not follow the sennit folder')
    if not (repo / 'engine/firefox/browser/components/sennit/content/tokens.css').is_file():
        sys.exit('FAIL the design tokens are not copied')
    # Which keys an update must fit: a pair for tests, until there is one for releases.
    trusts = [repo / 'engine/firefox/toolkit/mozapps/update/updater' / name for name in ('dep1.der', 'dep2.der')]
    if [f.read_bytes() for f in trusts] != [(repo / 'engine/update-keys' / f'{name}.der').read_bytes() for name in ('first', 'spare')]:
        sys.exit('FAIL the build trusts other keys for updates than ours')
    (repo / 'sennit/updates').mkdir()
    for name in 'first', 'spare':
        (repo / f'sennit/updates/{name}.der').write_text(name, encoding='utf8')
    subprocess.run([sys.executable, 'tools/build.py', 'patch'], cwd=repo, check=True)
    if [f.read_text(encoding='utf8') for f in trusts] != ['first', 'spare']:
        sys.exit('FAIL the keys for releases do not win over the ones for tests')
print('PASS patches apply once, follow changes and are refused by name, and our own parts and keys are copied')

# A file of ours that no list names would be missing from the browser without any build error.
lists = (root / 'sennit/jar.mn').read_text(encoding='utf8') + (root / 'sennit/moz.build').read_text(encoding='utf8')
for file in [*(root / 'sennit/content').rglob('*'), *(root / 'sennit/modules').rglob('*')]:
    name = file.relative_to(root / 'sennit').as_posix()
    if file.is_file() and f'({name})' not in lists and f'"{name}"' not in lists:
        sys.exit(f'FAIL {name} is in neither sennit/jar.mn nor sennit/moz.build')
print('PASS every file of the window and its modules is packed')
