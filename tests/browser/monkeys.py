"""Many monkeys (monkey.js), each with its own order of actions, side by side:

  python3 tests/browser/monkeys.py 1-40      # seeds 1 to 40, eight at a time
  python3 tests/browser/monkeys.py 7 19      # only these two

Each one gets a network of its own, so it runs on Linux alone.
"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

here = Path(__file__).resolve().parent
script = (here / 'monkey.js').read_text(encoding='utf8')
seeds = []
for word in sys.argv[1:] or ['1-10']:
    first, _, last = word.partition('-')
    seeds += range(int(first), int(last or first) + 1)


def run(seed):
    copy = here / f'monkey-{seed}.js'
    copy.write_text(script.replace('SEED = 1,', f'SEED = {seed},', 1), encoding='utf8')
    try:
        command = f'ip link set lo up; {sys.executable} {here / "run.py"} {copy.stem}'
        return subprocess.run(['unshare', '-rn', 'sh', '-c', command], capture_output=True, text=True).stdout
    finally:
        copy.unlink()


with ThreadPoolExecutor(8) as pool:
    results = list(pool.map(run, seeds))
print('\n'.join(text.strip() for text in results if not text.startswith('PASS')))
good = sum(text.startswith('PASS') for text in results)
print(f'{good} of {len(results)} pass')
sys.exit(good < len(results))
