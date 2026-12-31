"""Build Sennit for Windows on Linux. See docs/engineering/build.md.

  python3 tools/build.py fetch   download Firefox, check its SHA-256 and unpack it
  python3 tools/build.py patch   apply patches/ and copy sennit/ to it, undoing what changed or left
  python3 tools/build.py build   do both, build in a container and write the installer to dist/
"""
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import re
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
applied = engine / 'applied'  # a copy of every patch that engine/firefox already has


def download(address, sha256, engine=engine):
    archive = engine / address.rpartition('/')[2]
    engine.mkdir(exist_ok=True)
    if not archive.is_file():
        print('Downloading', address, flush=True)
        part = archive.with_name(archive.name + '.part')
        with urllib.request.urlopen(address, timeout=60) as remote, part.open('wb') as local:
            shutil.copyfileobj(remote, local)
        part.rename(archive)
    with archive.open('rb') as file:
        found = hashlib.file_digest(file, 'sha256').hexdigest()
    if found != sha256:
        sys.exit(f'{archive} does not match engine.json, so it was not unpacked.\n'
                 f'  SHA-256 expected {sha256}\n  SHA-256 found    {found}\n'
                 'Delete the file and try again. If it fails twice, do not build.')
    print('SHA-256 matches engine.json', flush=True)
    return archive


def fetch():
    archive = download(pin['source'], pin['sha256'])
    if source.exists():
        sys.exit(f'{source} already exists. Delete it to unpack a fresh copy.')
    # Unpack beside the final name, so an interrupted run is never mistaken for a complete tree.
    fresh = engine / 'firefox.unpacking'
    shutil.rmtree(fresh, ignore_errors=True)
    fresh.mkdir()
    subprocess.run(['tar', '-xf', archive, '--strip-components=1', '-C', fresh], check=True)
    shutil.rmtree(applied, ignore_errors=True)
    origin.write_text(pin['sha256'], encoding='utf8')
    fresh.rename(source)
    print('Unpacked', source)


def fetch_profile():
    """Mozilla's record of which code runs often in this Firefox version, for the compiler. Returns its folder."""
    folder = engine / f'profile-{pin["profile-sha256"][:12]}'
    if not (folder / 'merged.profdata').is_file() or [*folder.glob('*.tar.xz')]:  # The archive goes last, so an interrupted run starts again.
        archive = download(pin['profile'], pin['profile-sha256'], folder)
        subprocess.run(['tar', '-xf', archive, '-C', folder], check=True)
        archive.unlink()
    return folder


def run_patch(file, *flags):
    # Lines may have moved, but the text around a change must match exactly.
    run = subprocess.run(['patch', '-p1', '--fuzz=0', '--forward', '--reject-file=-', '--no-backup-if-mismatch', *flags,
                          '-d', source, '-i', file], capture_output=True, text=True)
    if run.returncode:
        sys.exit(f'{file.name} does not fit this source. Nothing after it was applied.\n{run.stdout}{run.stderr}')


def patch():
    applied.mkdir(exist_ok=True)
    old, new = sorted(applied.glob('*.patch')), sorted((root / 'patches').glob('*.patch'))
    # Leave the unchanged first ones alone, so the build does not recompile what they touch.
    while old and new and old[0].name == new[0].name and old[0].read_bytes() == new[0].read_bytes():
        old, new = old[1:], new[1:]
    for file in reversed(old):
        run_patch(file, '--reverse')
        file.unlink()
    for file in new:
        run_patch(file, '--dry-run')
        run_patch(file)
        shutil.copy(file, applied)
        print('Applied', file.name, flush=True)
    place()


def place():
    """Copy our own parts into the source. Unchanged files keep their time, so they are not compiled again."""
    ours, target = root / 'sennit', source / 'browser/components/sennit'
    wanted = {f.relative_to(ours): f for f in ours.rglob('*') if f.is_file() and f.relative_to(ours).parts[0] not in ('branding', 'updates')}
    wanted[Path('content/tokens.css')] = root / 'design/tokens.css'
    for old in [f for f in target.rglob('*') if f.is_file() and f.relative_to(target) not in wanted]:
        old.unlink()
    for name, file in update_keys().items():
        wanted[Path('../../../toolkit/mozapps/update/updater') / name] = file
    for name, file in wanted.items():
        if not (target / name).is_file() or (target / name).read_bytes() != file.read_bytes():
            (target / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(file, target / name)


def update_keys():
    """The two keys an update must be signed with, the first or the spare one. Without the ones for releases in sennit/updates
    a pair for tests is made here, so that Mozilla's never count."""
    folder = root / 'sennit/updates'
    if not (folder / 'first.der').is_file():
        folder = engine / 'update-keys'
        if not (folder / 'first.der').is_file():
            subprocess.run([sys.executable, root / 'tools/updates.py', 'keys', folder], check=True)
    return {'dep1.der': folder / 'first.der', 'dep2.der': folder / 'spare.der'}


def version():
    """What About says: the last version, the changes since then and the commit, as in "0.1.0 alpha 3 + 17 changes (f9b3c9b)"."""
    name, later, commit = subprocess.check_output(['git', 'describe', '--tags', '--long', '--match', 'v*'], cwd=root, text=True).strip().rsplit('-', 2)
    since = '' if later == '0' else ' + 1 change' if later == '1' else f' + {later} changes'
    return f"{re.sub(r'-(alpha|beta)[.]', r' \1 ', name[1:])}{since} ({commit[1:]})"


def check_styles():
    """A CSS variable that Firefox renamed does nothing and says nothing, so its own colors come back unseen."""
    def read(folder, *kinds):
        return '\n'.join(f.read_text(encoding='utf8', errors='ignore') for f in folder.rglob('*') if f.suffix in kinds and f.is_file())

    files = [read(source / name, '.css', '.js', '.mjs', '.xhtml', '.html') for name in ('browser', 'toolkit')]
    used = set(re.findall(r'(?:var\(\s*|["\'`])(--[\w-]+)', '\n'.join(files)))
    styles = re.sub(r'/\*.*?\*/', '', read(root / 'sennit', '.css'), flags=re.S)
    if unknown := set(re.findall(r'(?<![\w-])(--[a-z][\w-]*)\s*:', styles)) - used:
        sys.exit(f'Nothing in Firefox or Sennit reads {", ".join(sorted(unknown))}. Look up the new names.')


def build():
    if not source.is_dir():
        fetch()
    if not origin.is_file() or origin.read_text(encoding='utf8') != pin['sha256']:
        sys.exit(f'{source} came from an older engine.json. Delete it and run build again.')
    profile = fetch_profile()
    free = shutil.disk_usage(engine).free // 10**9
    if free < 20:
        sys.exit(f'Only {free} GB of disk is free. Stop below 20 GB, see R-14 in docs/engineering/risks.md.')
    patch()
    check_styles()
    (engine / 'home').mkdir(exist_ok=True)
    output = engine / 'obj/dist'
    for old in output.glob('*.installer.exe'):
        old.unlink()
    subprocess.run(['podman', 'build', '--tag', image, '--file', root / 'tools/Containerfile', root / 'tools'], check=True)
    # Every tool, cache and result stays in engine/, so deleting that folder gives a clean start.
    subprocess.run(['nice', 'podman', 'run', '--rm', '--userns=keep-id', '--workdir=/engine/firefox',
                    f'--volume={engine}:/engine', f'--volume={root}:/sennit:ro',
                    '--env=HOME=/engine/home', '--env=CARGO_HOME=/engine/home/.cargo',
                    # One build ID for every part. Otherwise mach makes a new one when it packages.
                    f'--env=MOZ_BUILD_DATE={datetime.now(timezone.utc):%Y%m%d%H%M%S}',
                    f'--env=SENNIT_VERSION={version()}',
                    f'--env=SENNIT_PROFILE=/engine/{profile.name}',
                    *([f'--env=SENNIT_UPDATE_ADDRESS={pin["updates"]}'] if pin.get('updates') else []),
                    '--env=MOZBUILD_STATE_PATH=/engine/mozbuild', '--env=MOZCONFIG=/sennit/tools/mozconfig',
                    image, 'sh', '-ec', 'python3 /sennit/tools/brand.py && ./mach --no-interactive build && ./mach --no-interactive package'], check=True)
    installer, = output.glob('*.installer.exe')
    (root / 'dist').mkdir(exist_ok=True)
    print('Installer:', shutil.copy(installer, root / 'dist'))


if __name__ == '__main__':
    commands = {'fetch': fetch, 'patch': patch, 'build': build}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit(__doc__)
    commands[sys.argv[1]]()
