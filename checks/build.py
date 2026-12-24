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
print('PASS source is unpacked and built only when it matches engine.json')
