"""Run a PowerShell test script inside the Windows test VM and print its output.

  python3 tests/windows/vm.py script.ps1 [seconds to wait, 120 by default]

The VM must be on, with tests/windows/runner.ps1 started in it. See docs/engineering/build.md.
"""
from pathlib import Path
import shutil
import sys
import time

if len(sys.argv) not in (2, 3):
    sys.exit(__doc__)
share = Path.home() / 'Windows/sennit'
if not (share / 'ready').exists():
    sys.exit('The runner is not started in the VM.')
job, output, done = share / 'job.ps1', share / 'output.txt', share / 'exit.txt'
if job.exists():
    sys.exit('Another test script is still waiting.')
done.unlink(missing_ok=True)
shutil.copy(Path(__file__).with_name('browser.ps1'), share)
shutil.copy(sys.argv[1], share / 'job.part')
(share / 'job.part').rename(job)
deadline = time.monotonic() + float(sys.argv[2] if len(sys.argv) == 3 else 120)
while not done.exists():
    if time.monotonic() > deadline:
        # The script may still finish. Without a fresh runner its late answer would pass for the next test's.
        job.unlink(missing_ok=True)
        (share / 'ready').unlink()
        sys.exit('No answer from the VM in time. Start the runner in the VM again.')
    time.sleep(0.5)
time.sleep(0.2)
print(output.read_text(encoding='utf-8-sig'), end='')
sys.exit(int(done.read_text(encoding='utf-8-sig').strip() or 0))
