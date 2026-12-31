"""List every place in a built installer that still names Firefox, Mozilla or Nightly. ENG-02.

python3 tests/names.py dist/sennit-....installer.exe

Shows file names, Windows text inside programs (names, publishers, messages) and interface texts.
Settings, code and web addresses are not listed: nobody sees them. Needs 7z.
"""
from pathlib import Path
import re
import subprocess
import sys
import tempfile

NAME = re.compile('Firefox|Mozilla|Nightly')
WIDE = re.compile(rb'(?:[\x20-\x7e\xa9\xae]\x00){4,}')


def windows_text(data):
    return sorted({t for t in (m.group().decode('utf-16-le') for m in WIDE.finditer(data)) if NAME.search(t)})


def interface_text(file):
    # Firefox puts the table of contents first, for speed, and Python's zipfile refuses that. 7z warns and unpacks it.
    with tempfile.TemporaryDirectory() as folder:
        subprocess.run(['7z', 'x', '-y', f'-o{folder}', file], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        inside = {str(f.relative_to(folder)): f for f in sorted(Path(folder).rglob('*')) if f.is_file()}
        assert len(inside) > 100, f'{file} could not be unpacked'
        for name, place in inside.items():
            if re.search(r'\.(ftl|properties|dtd)$', name) and not re.search(r'/locales/(?!en-US)|/locale/(?!en-US)', name):
                entry = ''
                for line in place.read_text(encoding='utf8', errors='replace').split('\n'):
                    entry = line.split('=')[0].strip() if re.match(r'[-\w]+ *=', line) else entry
                    text = line.partition('=')[2] or line
                    if not line.startswith('#') and NAME.search(re.sub(r'https?://\S+|<a [^>]*>', '', text)):
                        yield f'{name} {entry}: {text.strip()[:160]}'


with tempfile.TemporaryDirectory() as folder:
    installer, folder = Path(sys.argv[1]).resolve(), Path(folder)
    subprocess.run(['7z', 'x', '-y', f'-o{folder}', installer], check=True, stdout=subprocess.DEVNULL)
    data = installer.read_bytes()
    found = [f'installer program: {t}' for t in windows_text(data[:data.index(b"7z\xbc\xaf'\x1c")])]
    for file in sorted(f for f in folder.rglob('*') if f.is_file()):
        name = str(file.relative_to(folder))
        if NAME.search(name.title()):
            found.append(f'file name: {name}')
        if file.suffix in ('.exe', '.dll'):
            found += [f'{name}: {t[:200]}' for t in windows_text(file.read_bytes())]
        if file.name == 'omni.ja':
            found += interface_text(file)
        if file.suffix in ('.ini', '.xml') and NAME.search(file.read_text(encoding='utf8', errors='replace')):
            found += [f'{name}: {line}' for line in file.read_text(encoding='utf8').splitlines() if NAME.search(line)]
print('\n'.join(found))
print(len(found), 'places')
