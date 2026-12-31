"""Public websites in Sennit and in Firefox on Windows, compared (DLY-04). No account, nothing typed, a fresh profile for each browser.

  python3 tests/sites/run.py [--pictures] [names]

Unlike every other test it uses the internet, so an answer can change by itself. A difference between the two browsers counts,
a site that treats both the same does not. Pictures go to the shared folder and never into this repository."""
from pathlib import Path
import json
import shutil
import subprocess
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'windows'))
import browser_tests  # noqa: E402

SHARED = Path.home() / 'Windows/sennit'
JOB = r'''. \\host.lan\Data\sennit\browser.ps1
$user = [IO.File]::ReadAllText("$share\RUN\user.js")
function Set-Honest([string]$Profile) { [IO.File]::WriteAllText("$Profile\user.js", $user) }
foreach ($which in 'sennit', 'firefox') {
    $exe = if ($which -eq 'sennit') { "$env:ProgramFiles\Sennit\sennit.exe" } else { "$env:ProgramFiles\Mozilla Firefox\firefox.exe" }
    $folder = "$env:TEMP\sites-test-$(Get-Random)"; $open = $false
    foreach ($number in 0..(COUNT - 1)) { try {
        if (-not $open) { $script:socket = $null; Start-Browser $exe $folder | Out-Null; Send-Command 'Marionette:SetContext' @{ value = 'chrome' } | Out-Null; Send-Command 'WebDriver:SetTimeouts' @{ script = 200000 } | Out-Null; $open = $true }
        "RESULT $which $number $((Send-Command 'WebDriver:ExecuteAsyncScript' @{ args = @(); script = [IO.File]::ReadAllText("$share\RUN\$which-$number.js") }).value)"
    } catch { "RESULT $which $number {`"works`":false,`"failed`":$(ConvertTo-Json "$_")}"; $open = $false; Get-Process sennit, firefox -ErrorAction SilentlyContinue | Stop-Process -Force } }
    Get-Process sennit, firefox -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
}
'''


def main():
    pictures = '--pictures' in sys.argv
    names = [w.lower() for w in sys.argv[1:] if not w.startswith('--')]
    chosen = [one for one in json.loads((here / 'sites.json').read_text(encoding='utf8')) if not names or one['name'].lower() in names]
    if not chosen:
        sys.exit('No such site in sites.json.')
    folder, code = browser_tests.fresh(), (here / 'check.js').read_text(encoding='utf8')
    (SHARED / 'sites').mkdir(exist_ok=True)
    for which in 'sennit', 'firefox':
        for number, one in enumerate(chosen):
            extra = {'pictures': rf'\\host.lan\Data\sennit\sites\{one["name"]}-{which}.png'} if pictures else {}
            (folder / f'{which}-{number}.js').write_text(f'const ONE = {json.dumps(one | extra)};\n{code}', encoding='utf8')
    # Protected video stays as each browser ships it. Everything else is what browser.ps1 sets for every test.
    (folder / 'user.js').write_text('user_pref("remote.prefs.recommended", false);\nuser_pref("sennit.setup.asked", true);\n', encoding='utf8')
    job = folder / 'job-sites.ps1'
    job.write_text(JOB.replace('COUNT', str(len(chosen))).replace('RUN', folder.name), encoding='utf8')
    out = subprocess.run([sys.executable, here.parent / 'windows/vm.py', job, str(120 + 160 * len(chosen))], capture_output=True, text=True)
    shutil.rmtree(folder)
    seen = {}
    for line in out.stdout.splitlines():
        if line.startswith('RESULT '):
            _, which, number, answer = line.split(' ', 3)
            seen.setdefault(int(number), {})[which] = json.loads(answer or '{}')
    differs = 0
    for number, one in enumerate(chosen):
        ours, theirs = (seen.get(number, {}).get(which) for which in ('sennit', 'firefox'))
        same = ours == theirs and ours is not None
        differs += not same
        print('same  ' if same else 'DIFFER', one['kind'], '·', one['name'], json.dumps(ours, ensure_ascii=False), '' if same else f'\n         Firefox: {json.dumps(theirs, ensure_ascii=False)}')
    print(f'{len(chosen)} sites, {differs} different')
    if out.returncode:
        sys.exit(out.stdout[-1500:] + out.stderr)
    sys.exit(bool(differs))


if __name__ == '__main__':
    main()
