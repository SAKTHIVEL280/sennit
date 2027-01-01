"""Rehearse updates in the Windows test VM (DLY-10).

  python3 tests/windows/updates.py keep    the last build is the older one from now on
  python3 tests/windows/updates.py run     the last build is the update to it, with one changed on the way and one of a stranger

Build, keep, build again, run. The runner must be started in the VM. The keys are the ones for tests, see tools/updates.py."""
from pathlib import Path
import configparser
import hashlib
import os
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / 'tools'))
import updates  # noqa: E402

shared = Path.home() / 'Windows/sennit/updates'
WEB = 'http://127.0.0.1:8143'


def build_id():
    about = configparser.ConfigParser()
    about.read(root / 'engine/obj/dist/sennit/application.ini', encoding='utf8')
    return about['App']['BuildID']


def make(name, change=None):
    """An update in the shared folder under this name. A change is made after signing, and update.xml describes the changed file."""
    with tempfile.TemporaryDirectory(dir=root / 'engine', prefix='update-') as folder:
        folder = Path(folder)
        updates.pack(f'{WEB}/latest', folder)
        file, = folder.glob('*.mar')
        plain = file.read_bytes()
        data = change(plain) if change else plain
        words = (folder / 'update.xml').read_text(encoding='utf8').replace(file.name, f'{name}.mar')
        words = words.replace(hashlib.sha512(plain).hexdigest(), hashlib.sha512(data).hexdigest())
    (shared / f'{name}.mar').write_bytes(data)
    (shared / f'{name}.xml').write_text(words, encoding='utf8')


def flipped(data):
    middle = len(data) // 2
    return data[:middle] + bytes([data[middle] ^ 1]) + data[middle + 1:]


def main(what):
    shared.mkdir(exist_ok=True)
    if what == 'keep':
        installer, = (root / 'dist').glob('sennit-*installer.exe')
        shutil.copy(installer, shared / 'old.exe')
        (shared / 'old.txt').write_text(build_id())
        return print('Kept', build_id())
    if (shared / 'old.txt').read_text() == build_id():
        sys.exit('This is the build that was kept. Build again first.')
    (shared / 'new.txt').write_text(build_id())
    make('good')
    make('changed', flipped)
    shutil.copy(shared / 'good.mar', shared / 'older.mar')
    (shared / 'older.xml').write_text((shared / 'good.xml').read_text(encoding='utf8').replace(f'buildID="{build_id()}"', 'buildID="20260101000000"'), encoding='utf8')
    with tempfile.TemporaryDirectory() as folder:
        updates.keys(Path(folder) / 'stranger')
        os.environ['SENNIT_UPDATE_KEYS'] = str(Path(folder) / 'stranger')
        make('stranger')
    sys.exit(subprocess.run([sys.executable, root / 'tests/windows/vm.py', root / 'tests/windows/updates.ps1', '1500']).returncode)


if __name__ == '__main__':
    if sys.argv[1:] not in (['keep'], ['run']):
        sys.exit(__doc__)
    main(sys.argv[1])
