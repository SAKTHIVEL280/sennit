#!/usr/bin/env python3
"""DLY-03: the same extensions in Sennit and in plain Firefox, step by step, and where the two differ.

  python3 tests/extensions/run.py                     Sennit's window in Firefox for Linux, and Firefox for Linux
  python3 tests/extensions/run.py --windows           the Sennit and the Firefox that are installed in the Windows VM
  python3 tests/extensions/run.py darkreader twp      some of them

The packages come from Mozilla's store and are checked against extensions.json. The browsers reach only invented pages of this
computer: on Linux there is no other network, in Windows a proxy that is not there stops everything else. So what an extension
does with its own server stays untested. The result is written to engine/extensions-linux.json or -windows.json."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here.parent / 'browser'), str(here.parents[1] / 'tools')]
import build  # noqa: E402
import run  # noqa: E402

FOLDER = run.engine / 'stock/extensions'
SHARED = Path.home() / 'Windows/sennit'
# No answer from outside, also for Firefox itself.
ALONE = {'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': 9, 'network.proxy.ssl': '127.0.0.1',
         'network.proxy.ssl_port': 9, 'network.proxy.no_proxies_on': 'localhost, 127.0.0.1', 'termsofuse.bypassNotification': True,
         'extensions.update.enabled': False, 'devtools.toolbox.host': 'bottom'}
JOB = r'''. \\host.lan\Data\sennit\browser.ps1
PAGES
$user = [IO.File]::ReadAllText("$share\RUN\user.js")
function Set-Honest([string]$Profile) { [IO.File]::WriteAllText("$Profile\user.js", $user) }
Copy-Item "$share\RUN\*.xpi" $env:TEMP -Force
foreach ($file in [IO.File]::ReadAllLines("$share\RUN\names.txt")) { foreach ($which in 'sennit', 'firefox') {
    $exe = if ($which -eq 'sennit') { 'C:\Program Files\Sennit\sennit.exe' } else { 'C:\Program Files\Mozilla Firefox\firefox.exe' }
    $folder = "$env:TEMP\extension-test-$(Get-Random)"
    foreach ($step in 'install', 'after') { try {
        $script:socket = $null; Start-Browser $exe $folder | Out-Null
        Send-Command 'Marionette:SetContext' @{ value = 'chrome' } | Out-Null; Send-Command 'WebDriver:SetTimeouts' @{ script = 180000 } | Out-Null
        $script = [IO.File]::ReadAllText("$share\RUN\$file-$which-$step.js").Replace('TEMP', $env:TEMP.Replace('\', '\\'))
        $answer = Send-Command 'WebDriver:ExecuteAsyncScript' @{ args = @(); script = $script }
        "RESULT $file $which $step $($answer.value)"
        if ($step -eq 'install') { Stop-Browser }
    } catch { "RESULT $file $which $step {`"ERROR`":$(ConvertTo-Json "$_")}" } }
    Get-Process sennit, firefox -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
} }
'''


def script(one, **more):
    return f'const ONE = {json.dumps(one | more)};\n' + (here / 'check.js').read_text(encoding='utf8')


def on_linux(chosen, pictures):
    threading.Thread(target=ThreadingHTTPServer(('127.0.0.1', run.PAGES), run.Pages).serve_forever, daemon=True).start()
    plain = run.unpack()
    with tempfile.TemporaryDirectory(dir=run.engine, prefix='trial-') as folder:
        work = Path(folder)
        run.put_together(plain, work)
        for one in chosen:
            for browser, program in ('sennit', work / 'firefox/firefox'), ('firefox', plain / 'firefox/firefox'):
                profile, home = work / f'{one["file"]}-{browser}', work / f'{one["file"]}-{browser}-home'
                profile.mkdir(), home.mkdir()
                run.write_settings(profile, (run.shipped() if browser == 'sennit' else {}) | run.SETTINGS | ALONE)
                for step in 'install', 'after':
                    with (work / 'log').open('w') as log:
                        window = run.Browser(program, profile, home, log, 1)
                        try:
                            window.ask('WebDriver:SetTimeouts', script=180_000)
                            text = script(one, path=str(FOLDER / one['file']), step=step, browser=browser, pictures=pictures)
                            yield one, browser, json.loads(window.ask('WebDriver:ExecuteAsyncScript', args=[], script=text)['value'])
                            if step == 'install':
                                window.quit()
                        except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
                            yield one, browser, {'ERROR': str(error)}
                        finally:
                            window.stop()


def in_windows(chosen, pictures):
    sys.path.insert(0, str(here.parent / 'windows'))
    import browser_tests
    (SHARED / 'extensions').mkdir(exist_ok=True)
    folder = browser_tests.fresh()
    for one in chosen:
        (folder / one['file']).write_bytes((FOLDER / one['file']).read_bytes())
        for browser in 'sennit', 'firefox':
            for step in 'install', 'after':
                (folder / f'{one["file"]}-{browser}-{step}.js').write_text(script(
                    one, path=f'TEMP\\{one["file"]}', step=step, browser=browser, pictures=r'\\host.lan\Data\sennit\extensions' if pictures else None), encoding='utf8')
    (folder / 'names.txt').write_text('\n'.join(one['file'] for one in chosen), encoding='utf8')
    (folder / 'user.js').write_text(run.lines(run.SETTINGS | ALONE | {'marionette.port': 2828}), encoding='utf8')
    pages = browser_tests.JOB.split('$failed = 0', 1)[0].split('\n', 1)[1].split('$user =', 1)[0].replace('PORT', str(run.PAGES))
    job = folder / 'job-extensions.ps1'
    job.write_text(JOB.replace('PAGES', pages).replace('RUN', folder.name), encoding='utf8')
    out = subprocess.run([sys.executable, here.parent / 'windows/vm.py', job, str(60 + 240 * len(chosen))], capture_output=True, text=True)
    shutil.rmtree(folder)
    named = {one['file']: one for one in chosen}
    for line in out.stdout.splitlines():
        if line.startswith('RESULT '):
            _, file, browser, _, answer = line.split(' ', 4)
            yield named[file], browser, json.loads(answer)
    if out.returncode:
        sys.exit(out.stdout[-2000:] + out.stderr)


def main():
    words = sys.argv[1:]
    windows, pictures = '--windows' in words, '--pictures' in words
    names = [w for w in words if not w.startswith('--')]
    chosen = [one for one in json.loads((here / 'extensions.json').read_text(encoding='utf8')) if not names or one['file'][:-4] in names]
    FOLDER.mkdir(parents=True, exist_ok=True)
    for one in chosen:
        if not (FOLDER / one['file']).exists():
            build.download(one['url'], one['sha256'], FOLDER).rename(FOLDER / one['file'])
    if not windows and 'SENNIT_SEALED' not in os.environ:
        run.unpack()
        os.execvpe('unshare', ['unshare', '--user', '--map-root-user', '--net', 'sh', '-c', 'ip link set lo up && exec "$@"', 'sh',
                               sys.executable, *sys.argv], os.environ | {'SENNIT_SEALED': '1'})
    shots = FOLDER / 'pictures'
    shots.mkdir(exist_ok=True)
    seen, differs = {}, False
    for one, browser, answer in (in_windows if windows else on_linux)(chosen, str(shots) if pictures else None):
        seen.setdefault(one['name'], {}).setdefault(browser, {}).update(answer)
    for name, both in seen.items():
        print(name)
        for what in dict.fromkeys([*both.get('sennit', {}), *both.get('firefox', {})]):
            a, b = (both.get(browser, {}).get(what, '(nothing)') for browser in ('sennit', 'firefox'))
            differs |= a != b
            print(f'  {"same" if a == b else "DIFFERENT"}  {what}: {a}' + ('' if a == b else f'  |  Firefox: {b}'))
    (run.engine / f'extensions-{"windows" if windows else "linux"}.json').write_text(json.dumps(seen, indent=1), encoding='utf8')
    sys.exit(differs)


if __name__ == '__main__':
    main()
