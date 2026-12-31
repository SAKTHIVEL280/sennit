"""Run a PowerShell test script inside the Windows test VM and print its output.

  python3 tests/windows/vm.py script.ps1 [seconds to wait, 120 by default]

The VM must be on, with tests/windows/runner.ps1 started in it. See docs/engineering/build.md.
"""
from pathlib import Path
import sys
import time

if len(sys.argv) not in (2, 3):
    sys.exit(__doc__)
share = Path.home() / 'Windows/sennit'
if not (share / 'ready').exists():
    sys.exit('The runner is not started in the VM.')
number = str(time.time_ns())
job, output, done = share / f'job-{number}.ps1', share / 'output.txt', share / 'exit.txt'
if list(share.glob('job-*.ps1')):
    sys.exit('Another test script is still waiting.')
done.unlink(missing_ok=True)
text = Path(sys.argv[1]).read_text(encoding='utf-8-sig')
# The helpers go into the script itself, because Windows may keep an older copy of a file it has read. See runner.ps1.
text = text.replace(r'. \\host.lan\Data\sennit\browser.ps1', Path(__file__).with_name('browser.ps1').read_text(encoding='utf8'))
(share / 'job.part').write_text(text, encoding='utf8')
(share / 'job.part').rename(job)
deadline = time.monotonic() + float(sys.argv[2] if len(sys.argv) == 3 else 120)

def answer():
    """The exit code of this very job. An answer to an older one does not count."""
    code, _, of = done.read_text(encoding='utf-8-sig').strip().partition(' ') if done.exists() else ('', '', '')
    return int(code or 0) if of == number else None


while (code := answer()) is None:
    if time.monotonic() > deadline:
        # The script may still finish. Without a fresh runner its late answer would pass for the next test's.
        job.unlink(missing_ok=True)
        (share / 'ready').unlink()
        sys.exit('No answer from the VM in time. Start the runner in the VM again.')
    time.sleep(0.5)
time.sleep(0.2)
print(output.read_text(encoding='utf-8-sig'), end='')
sys.exit(code)
