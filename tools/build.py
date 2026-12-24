"""Build Sennit for Windows on Linux. See docs/engineering/build.md.

  python3 tools/build.py fetch   download Firefox, check its SHA-256 and unpack it
  python3 tools/build.py build   build it in a container and write the installer to dist/
"""
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import sys
import urllib.request

root = Path(__file__).resolve().parents[1]
engine = root / 'engine'
source = engine / 'firefox'
image = 'localhost/sennit-build'
pin = json.loads((root / 'engine.json').read_text(encoding='utf8'))
origin = engine / 'firefox.sha256'  # the checksum of the archive that engine/firefox came from


def fetch():
    archive = engine / pin['source'].rpartition('/')[2]
    engine.mkdir(exist_ok=True)
    if not archive.is_file():
        print('Downloading', pin['source'], flush=True)
        part = archive.with_name(archive.name + '.part')
        with urllib.request.urlopen(pin['source'], timeout=60) as remote, part.open('wb') as local:
            shutil.copyfileobj(remote, local)
        part.rename(archive)
    with archive.open('rb') as file:
        found = hashlib.file_digest(file, 'sha256').hexdigest()
    if found != pin['sha256']:
        sys.exit(f'{archive} does not match engine.json, so it was not unpacked.\n'
                 f'  SHA-256 expected {pin["sha256"]}\n  SHA-256 found    {found}\n'
                 'Delete the file and try again. If it fails twice, do not build.')
    print('SHA-256 matches engine.json', flush=True)
    if source.exists():
        sys.exit(f'{source} already exists. Delete it to unpack a fresh copy.')
    # Unpack beside the final name, so an interrupted run is never mistaken for a complete tree.
    fresh = engine / 'firefox.unpacking'
    shutil.rmtree(fresh, ignore_errors=True)
    fresh.mkdir()
    subprocess.run(['tar', '-xf', archive, '--strip-components=1', '-C', fresh], check=True)
    origin.write_text(pin['sha256'], encoding='utf8')
    fresh.rename(source)
    print('Unpacked', source)


def build():
    if not source.is_dir():
        fetch()
    if not origin.is_file() or origin.read_text(encoding='utf8') != pin['sha256']:
        sys.exit(f'{source} came from an older engine.json. Delete it and run build again.')
    free = shutil.disk_usage(engine).free // 10**9
    if free < 20:
        sys.exit(f'Only {free} GB of disk is free. Stop below 20 GB, see R-14 in docs/engineering/risks.md.')
    (engine / 'home').mkdir(exist_ok=True)
    output = engine / 'obj/dist'
    for old in output.glob('*.installer.exe'):
        old.unlink()
    subprocess.run(['podman', 'build', '--tag', image, '--file', root / 'tools/Containerfile', root / 'tools'], check=True)
    # Every tool, cache and result stays in engine/, so deleting that folder gives a clean start.
    subprocess.run(['nice', 'podman', 'run', '--rm', '--userns=keep-id', '--workdir=/engine/firefox',
                    f'--volume={engine}:/engine', f'--volume={root / "tools/mozconfig"}:/mozconfig:ro',
                    '--env=HOME=/engine/home', '--env=CARGO_HOME=/engine/home/.cargo',
                    # One build ID for every part. Otherwise mach makes a new one when it packages.
                    f'--env=MOZ_BUILD_DATE={datetime.now(timezone.utc):%Y%m%d%H%M%S}',
                    '--env=MOZBUILD_STATE_PATH=/engine/mozbuild', '--env=MOZCONFIG=/mozconfig',
                    image, 'sh', '-ec', './mach --no-interactive build && ./mach --no-interactive package'], check=True)
    installer, = output.glob('*.installer.exe')
    (root / 'dist').mkdir(exist_ok=True)
    print('Installer:', shutil.copy(installer, root / 'dist'))


commands = {'fetch': fetch, 'build': build}
if len(sys.argv) != 2 or sys.argv[1] not in commands:
    sys.exit(__doc__)
commands[sys.argv[1]]()
