"""Try Sennit's window in Firefox for Linux: seconds instead of a Windows build.

  python3 tests/browser/run.py                       every test
  python3 tests/browser/run.py spaces align          some tests
  python3 tests/browser/run.py --pictures out align  also save the pictures the tests take
  python3 tests/browser/run.py --scale 1.25          as with 125% size in Windows

Firefox comes from engine.json. Our files and every patch for its scripts are put into a copy, and each test gets a new
profile. There is no way out to the internet, only invented pages on 127.0.0.1:8765. This proves nothing about Windows.

A test is JavaScript that runs in the browser window. `kit.js` gives it its helpers. name.after.js runs after name.js and
a restart, name.other.js in the first profile that name.js made. A test fails when a check fails, when it stops early, when it returns anything, or when one of our files reports
an error.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse
import argparse
import html
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time

here = Path(__file__).resolve().parent
root = here.parents[1]
sys.path.insert(0, str(root / 'tools'))
import build  # noqa: E402

# Work trees share the engine folder of the main one.
shared = subprocess.run(['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'],
                        cwd=root, capture_output=True, text=True, check=True).stdout.strip()
engine = Path(shared).parent / 'engine'
PORT, PAGES = 2929, 8765

# Quiet and repeatable. Everything else is what Sennit ships.
SETTINGS = {
    'app.normandy.enabled': False,
    'app.update.disabledForTesting': True,  # No test asks GitHub. updates-seen.js and about.js turn it off.
    'browser.dom.window.dump.enabled': True,
    'browser.newtabpage.enabled': False,
    'browser.shell.checkDefaultBrowser': False,
    'browser.startup.homepage': 'about:blank',
    'browser.tabs.inTitlebar': 1,
    'browser.theme.native-theme': False,
    'browser.toolbars.bookmarks.visibility': 'never',
    'datareporting.policy.dataSubmissionEnabled': False,
    'devtools.console.stdout.chrome': True,
    'marionette.port': PORT,
    'remote.prefs.recommended': False,
    'sennit.ready.tabs': 0,  # Pages that load by themselves would disturb the other tests. ready-tabs.js turns it on.
    'sennit.motion.told': True,  # The same. arrive.js shows it.
    'sennit.setup.asked': True,  # The same. setup.js opens it.
    'sennit.corner.told': True,  # The note would cover a part of the page. window-corner.js shows it.
    'sennit.layout': '{"edge":"left"}',
    'ui.prefersReducedMotion': 1,
    'ui.systemUsesDarkTheme': 0,
}


def unpack():
    """Firefox and its two packages of scripts, unpacked once for each version."""
    plain = engine / f'linux-{build.pin["linux-sha256"][:12]}'
    if not plain.exists():
        archive = build.download(build.pin['linux'], build.pin['linux-sha256'], engine)
        fresh = plain.with_name(plain.name + '.unpacking')
        shutil.rmtree(fresh, ignore_errors=True)
        fresh.mkdir()
        subprocess.run(['tar', '-xf', archive, '-C', fresh], check=True)
        for name, package in PACKAGES.items():
            # Mozilla orders these zip files for speed. unzip reads them and says so with exit code 1 or 2, but zip
            # damages them when it replaces a file, so each is packed again in the usual order.
            package = fresh / 'firefox' / package
            run = subprocess.run(['unzip', '-q', package, '-d', fresh / name], capture_output=True)
            if run.returncode > 2:
                sys.exit(f'{package} cannot be unpacked: {run.stderr.decode()}')
            package.unlink()
            subprocess.run(['zip', '-q', '-0', '-r', '-D', '-X', package, '.'], cwd=fresh / name, check=True)
        fresh.rename(plain)
    return plain


PACKAGES = {'browser': 'browser/omni.ja', 'toolkit': 'omni.ja'}


def packaged(plain, path):
    """Where a script, window or page ends up in the packages. None for everything else, which only a real build shows."""
    if not path.endswith(('.js', '.mjs', '.xhtml', 'aboutLogins.html')):
        return None
    name = path.rpartition('/')[2].replace('.in.', '.')  # Firefox writes X.sys.mjs from X.in.sys.mjs.
    found = [(package, file) for package in PACKAGES for file in (plain / package).rglob(name)]
    if len(found) > 1:  # "tabs.js" exists in several parts of Firefox. The folder says which one is meant.
        found = [(package, file) for package, file in found if f'/{file.parent.name}/content/{name}' in path]
    if len(found) != 1:
        sys.exit(f'{path} was found {len(found)} times in Firefox for Linux, expected once')
    return found[0][0], found[0][1].relative_to(plain / found[0][0])


def put_together(plain, work):
    """A copy of Firefox with our files and patches in it."""
    shutil.copytree(plain / 'firefox', work / 'firefox', symlinks=True, copy_function=copy)
    changed = {package: set() for package in PACKAGES}

    def place(package, file, data):
        target = work / package / file
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        changed[package].add(str(file))

    for patch in sorted((root / 'patches').glob('*.patch')):
        for part in re.split(r'^(?=--- a/)', patch.read_text(encoding='latin-1'), flags=re.M)[1:]:
            place_of = packaged(plain, re.match(r'--- a/(\S+)', part)[1])
            if not place_of:
                continue
            package, file = place_of
            if str(file) not in changed[package]:
                place(package, file, (plain / package / file).read_bytes())
            run = subprocess.run(['patch', '--no-backup-if-mismatch', work / package / file], input=part.encode('latin-1'),
                                 capture_output=True)
            if run.returncode:
                sys.exit(f'{patch.name} does not fit {file}\n{run.stdout.decode()}')
    ours = Path('chrome/browser/content/browser/sennit')
    for file in (root / 'sennit/content').rglob('*'):
        if file.is_file():
            place('browser', ours / file.relative_to(root / 'sennit/content'), file.read_bytes())
    place('browser', ours / 'tokens.css', (root / 'design/tokens.css').read_bytes())
    for file in (root / 'sennit/modules').glob('*.mjs'):
        place('browser', Path('modules/sennit') / file.name, file.read_bytes())
    for package, files in changed.items():
        subprocess.run(['zip', '-q', '-0', '-X', work / 'firefox' / PACKAGES[package], *sorted(files)],
                       cwd=work / package, check=True)


def copy(source, target):
    subprocess.run(['cp', '--reflink=auto', '--preserve=mode', source, target], check=True)


class Pages(BaseHTTPRequestHandler):
    """/Any title?color is a page with that title. The part after # runs as a script of that page.
    /slow answers after a minute, and the icon of a page with the color late takes a second. /to/address sends the browser on to that address. /seen-requests lists what was asked for since the last look."""
    seen = []

    def do_GET(self):
        kind, status = 'text/html', 200
        if self.path.startswith('/to/'):
            self.send_response(302)
            self.send_header('Location', unquote(self.path[4:]))
            self.end_headers()
            return
        if self.path == '/slow':
            time.sleep(60)
        if self.path == '/seen-requests':
            kind, body = 'application/json', json.dumps(self.seen)
            self.seen.clear()
        elif self.path == '/late-icon':
            time.sleep(1)
            kind, body = 'image/svg+xml', "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><circle cx='8' cy='8' r='7' fill='teal'/></svg>"
        elif self.path == '/favicon.ico':
            status, body = 404, ''
        else:
            self.seen.append(self.path)
            address = urlparse(self.path)
            title, color = html.escape(unquote(address.path[1:])), html.escape(address.query or 'teal')
            icon = '/late-icon' if color == 'late' else ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E"
                                                          f"%3Crect width='16' height='16' rx='3' fill='{color}'/%3E%3C/svg%3E")
            body = (f'<!doctype html><title>{title}</title><link rel=icon href="{icon}">'
                    f'<style>body{{font:18px serif;margin:32px 48px}}</style><h1>{title}</h1>'
                    '<p>Trials that run for more than one season lose plots at a steady rate.'
                    '<script>if (location.hash) (0, eval)(decodeURIComponent(location.hash.slice(1)))</script>')
        self.send_response(status)
        self.send_header('Content-Type', f'{kind}; charset=utf-8')
        if self.path != '/late-icon':  # Firefox saves no icon that may not be stored.
            self.send_header('Cache-Control', 'no-store')  # so that every load shows up in the list
        self.end_headers()
        self.wfile.write(body.encode())

    do_POST = do_GET

    def log_message(self, *_):
        pass


def wrapped(script, pictures):
    """A test with its helpers around it. tests/windows/browser_tests.py uses it too."""
    kit = (here / 'kit.js').read_text(encoding='utf8').replace('PICTURES', json.dumps(pictures))
    return ('const [done] = arguments;' + kit + '(async () => { await until("Spaces start", () => S.row);' + script + '\n})()'
            '.catch(e => `${e} ${e.stack}`).then(result => done(result === undefined ? bad : [...bad, result]));')


class Browser:
    """One run of Firefox, driven through its own test interface."""

    def __init__(self, program, profile, home, log, scale, screen=False):
        environment = {name: value for name, value in os.environ.items() if not name.startswith('XDG_') or screen and name == 'XDG_RUNTIME_DIR'}
        environment |= {'HOME': str(home), 'MOZ_GTK_TITLEBAR_DECORATION': 'client', 'MOZ_HEADLESS_WIDTH': f'{1280 * scale:.0f}',
                        'MOZ_HEADLESS_HEIGHT': f'{768 * scale:.0f}'}
        self.process = subprocess.Popen(
            [program, *([] if screen else ['--headless']), '--no-remote', '--purgecaches', '--marionette', '--remote-allow-system-access',
             '--profile', profile], stdout=log, stderr=log, env=environment)
        self.count = 0
        for _ in range(120):
            try:
                wire = socket.create_connection(('127.0.0.1', PORT), 1)
                wire.settimeout(620 if screen else 150)
                self.wire = wire.makefile('rwb')
                break
            except OSError:
                time.sleep(.25)
        else:
            self.stop()
            raise TimeoutError('the browser did not start')
        self.read()
        self.ask('WebDriver:NewSession', capabilities={})
        self.ask('Marionette:SetContext', value='chrome')
        self.ask('WebDriver:SetTimeouts', script=120_000)

    def read(self):
        size = b''
        while (character := self.wire.read(1)) != b':':
            if not character:
                raise ConnectionError('the browser closed')
            size += character
        return json.loads(self.wire.read(int(size)))

    def ask(self, name, **values):
        self.count += 1
        message = json.dumps([0, self.count, name, values]).encode()
        self.wire.write(b'%d:%s' % (len(message), message))
        self.wire.flush()
        _, _, error, result = self.read()
        if error:
            raise RuntimeError(error['message'])
        return result

    def run(self, script, pictures):
        return self.ask('WebDriver:ExecuteAsyncScript', args=[], script=wrapped(script, pictures))['value']

    def quit(self):
        self.ask('Marionette:Quit', flags=['eAttemptQuit'])
        self.process.wait(30)

    def stop(self):
        self.process.terminate()
        self.process.wait(20)


def run_test(name, program, work, settings, pictures, scale):
    """Returns what went wrong."""
    profile = Path(tempfile.mkdtemp(dir=work))
    home = Path(f'{profile}-home')  # An empty one, because Firefox offers to import from every browser it finds.
    (home / '.mozilla/firefox').mkdir(parents=True)
    (home / '.mozilla/firefox/profiles.ini').write_text(  # Only a listed profile can make others.
        f'[Profile0]\nName=default\nIsRelative=0\nPath={profile}\nDefault=1\n\n[General]\nStartWithLastProfile=1\nVersion=2\n', encoding='utf8')
    log_file = work / f'{name}.log'
    wrong = []
    with log_file.open('w', encoding='utf8') as log:
        steps = [step for kind in ('', '.after', '.other') if (step := here / f'{name}{kind}.js').exists()]
        for step in steps:
            if step.name.endswith('.other.js'):
                made = sorted(home.glob('.mozilla/firefox/*/times.json'), key=lambda file: file.stat().st_mtime)
                if not made:
                    wrong.append(f'{step.name}: there is no second profile')
                    break
                profile = made[0].parent
            write_settings(profile, settings)
            browser = None
            try:
                browser = Browser(program, profile, home, log, scale)
                wrong += [f'{step.name}: {text}' for text in browser.run(step.read_text(encoding='utf8'), pictures)]
                if step != steps[-1]:
                    browser.quit()
            except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
                last = log_file.read_text(encoding='utf8', errors='replace').strip().splitlines()[-5:]
                wrong += [f'{step.name}: {error}. The end of its log:', *last]
            finally:
                if browser:
                    browser.stop()
    # Firefox's own: settings that open before its new tab part is ready lack a page that Sennit does not show.
    ours = re.compile(r'^JavaScript error: (?!.*Setting group "customHomepage" not found).*/(?:sennit|preferences)/.*', re.M)
    return wrong + sorted(set(ours.findall(log_file.read_text(encoding='utf8', errors='replace'))))


def lines(settings):
    return ''.join(f'user_pref({json.dumps(name)}, {json.dumps(value)});\n' for name, value in settings.items())


def write_settings(profile, settings):
    (profile / 'user.js').write_text(lines(settings), encoding='utf8')


def shipped():
    """What Sennit sets for everybody. A real build has it inside."""
    found = re.findall(r'^pref\("([^"]+)", (.+)\);', (root / 'sennit/branding/pref/firefox-branding.js').read_text(encoding='utf8'), re.M)
    return {name: json.loads(value) for name, value in found}


def main():
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument('tests', nargs='*')
    options.add_argument('--pictures', type=Path, help='folder for pictures')
    options.add_argument('--scale', type=float, default=1, help='size of everything, for example 1.25')
    asked = options.parse_args()
    every = sorted(f.stem for f in here.glob('*.js') if f.name != 'kit.js' and not f.name.endswith(('.after.js', '.other.js')))
    if unknown := set(asked.tests) - set(every):
        sys.exit(f'No such test: {", ".join(sorted(unknown))}. There are {", ".join(every)}.')
    plain = unpack()
    if 'SENNIT_SEALED' not in os.environ:
        # Everything after this line runs in a network of its own, which has nothing but this computer in it.
        os.execvpe('unshare', ['unshare', '--user', '--map-root-user', '--net', 'sh', '-c',
                               'ip link set lo up && exec "$@"', 'sh', sys.executable, *sys.argv],
                   os.environ | {'SENNIT_SEALED': '1'})
    pictures = str(asked.pictures.resolve()) if asked.pictures else None
    if pictures:
        asked.pictures.mkdir(parents=True, exist_ok=True)
    settings = shipped() | SETTINGS
    if asked.scale != 1:
        settings['layout.css.devPixelsPerPx'] = str(asked.scale)
    threading.Thread(target=ThreadingHTTPServer(('127.0.0.1', PAGES), Pages).serve_forever, daemon=True).start()
    failed = False
    with tempfile.TemporaryDirectory(dir=engine, prefix='trial-') as folder:
        work = Path(folder)
        put_together(plain, work)
        for name in asked.tests or every:
            Pages.seen.clear()
            wrong = run_test(name, work / 'firefox/firefox', work, settings, pictures, asked.scale)
            print('\n  '.join([f'FAIL {name}', *wrong]) if wrong else f'PASS {name}', flush=True)
            failed |= bool(wrong)
    sys.exit(failed)


if __name__ == '__main__':
    main()
