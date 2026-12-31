"""Put Sennit's name and pictures into the Firefox source. tools/build.py runs this inside the container.

Starts from Firefox's unofficial branding folder, adds the text files in sennit/branding/ and draws every
picture from design/logo/. It stops when a file would still be Mozilla's.
"""
from pathlib import Path
import os
import re
import shutil
import struct
import subprocess
import tempfile

repo, source = Path('/sennit'), Path('/engine/firefox')
ours, base, target = repo / 'sennit/branding', source / 'browser/branding/unofficial', source / 'browser/branding/sennit'
logo = repo / 'design/logo'
tokens = dict(re.findall(r'(--sennit-color-[\w-]+): (#\w{6});', (repo / 'design/tokens.css').read_text(encoding='utf8'))[::-1])  # light comes first in the file
FRAME, SURFACE, TEXT, LINE = (tokens['--sennit-color-' + n] for n in ('frame', 'surface', 'text', 'control-border'))


def shapes(name):
    return re.sub(r'^<svg[^>]*>|</svg>\s*$', '', (logo / f'{name}.svg').read_text(encoding='utf8').strip())


def svg(width, height, *parts):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}">{"".join(parts)}</svg>'


def mark(x, y, size, name='mark-light'):
    return f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 48 48">{shapes(name)}</svg>'


def fill(width, height, color, radius=0):
    return f'<rect width="{width}" height="{height}" rx="{radius}" fill="{color}"/>'


# On a taskbar of either color. The logo's own dark green has too little contrast on a dark one (owner decision, 26 December 2026).
def on_taskbar(name):
    return svg(48, 48, shapes(name).replace('#0f6a4c', '#127a57'))


APP = on_taskbar('mark-light')
SMALL = on_taskbar('mark-16-light')  # drawn to the 16 pixel grid, which 32 pixels share
PRIVATE = svg(48, 48, fill(48, 48, TEXT, 10), mark(9, 9, 30, 'mark-dark'))
PAGE = svg(48, 48, f'<path d="M9 3h20l10 10v32H9z" fill="{SURFACE}" stroke="{LINE}" stroke-width="2" stroke-linejoin="round"/>',
           f'<path d="M29 3v10h10" fill="none" stroke="{LINE}" stroke-width="2"/>', mark(14, 19, 20))
PLUS = svg(16, 16, f'<path d="M8 3v10M3 8h10" stroke="{LINE}" stroke-width="2" stroke-linecap="round"/>')
WINDOW = svg(16, 16, f'<path d="M2 3h12v10H2zM2 6h12" fill="none" stroke="{LINE}" stroke-width="1.5" stroke-linejoin="round"/>')
paths = re.findall(r'<path[^>]*/>', shapes('logo-light'))
NAME = re.sub(r' (fill|stroke)="#\w+"', r' \1="context-fill"', svg(138, 48, f'<g transform="translate(-56)">{"".join(paths[4:])}</g>'))
icons = {'firefox': APP, 'firefox64': APP, 'document': PAGE, 'document_pdf': PAGE, 'pbmode': PRIVATE, 'newtab': PLUS, 'newwindow': WINDOW}
vectors = {'about-logo': APP, 'about-wordmark': NAME, 'firefox-wordmark': NAME, 'document_pdf': PAGE}


def picture(name, width, height):
    """The drawing for a bitmap of this name and shape."""
    if name.startswith('default'):
        return SMALL if width in (16, 32) else APP
    if name.startswith('PrivateBrowsing') or 'logo-private' in name:
        return PRIVATE
    if name.startswith('wizHeader'):
        x = 8 if name.endswith('RTL') else width - 8 - 97
        return svg(width, height, fill(width, height, SURFACE), f'<svg x="{x}" y="16" width="97" height="24" viewBox="0 0 194 48">{shapes("logo-light")}</svg>')
    if name in ('wizWatermark', 'background', 'bgstub', 'about'):
        size = min(width, height) * 0.4
        return svg(width, height, fill(width, height, FRAME), mark((width - size) / 2, (height - size) / 2, size))
    size = min(width, height) * (0.6 if width != height or 'Tile' in name or 'VisualElements' in name else 1)
    return svg(width, height, mark((width - size) / 2, (height - size) / 2, size))


def render(drawing, width, height, output, *options):
    with tempfile.TemporaryDirectory() as folder:
        plain = Path(folder) / 'drawing.png'
        subprocess.run(['rsvg-convert', '-w', str(width), '-h', str(height), '-o', plain], input=drawing.encode(), check=True)
        subprocess.run(['convert', plain, '-strip', '-define', 'png:exclude-chunks=date,time', *options, output], check=True)


def icon(drawing, output):
    with tempfile.TemporaryDirectory() as folder:
        sizes = [Path(folder) / f'{size}.png' for size in (256, 64, 48, 40, 32, 24, 20, 16)]
        for file in sizes:
            size = int(file.stem)
            render(SMALL if drawing is APP and size in (16, 32) else drawing, size, size, file)
        subprocess.run(['convert', *sizes, output], check=True)


def icon_images(data):
    """{size in pixels: picture bytes} of an .ico file."""
    entries = (struct.unpack('<4B2H2I', data[6 + 16 * i:22 + 16 * i]) for i in range(struct.unpack('<H', data[4:6])[0]))
    return {(entry[0] or 256): data[entry[7]:entry[7] + entry[6]] for entry in entries}


def installer_program(output, app_icon):
    """The ready-made program that unpacks the installer carries Mozilla's name and icon. Replace both in place."""
    folder = source / 'other-licenses/7zstub/firefox'
    data = (folder / '7zSD.Win32.sfx').read_bytes()
    new = icon_images(app_icon.read_bytes())
    for size, old in icon_images((folder / 'setup.ico').read_bytes()).items():
        assert data.count(old) == 1 and len(new[size]) <= len(old), f'installer icon {size} does not fit'
        data = data.replace(old, new[size].ljust(len(old), b'\0'))
    for old in ('Mozilla', 'Firefox'):
        assert data.count(old.encode('utf-16-le')) == 2, f'installer program no longer says {old} twice'
        data = data.replace(old.encode('utf-16-le'), 'Sennit\0'.encode('utf-16-le'))
    output.write_bytes(data)


def main():
    with tempfile.TemporaryDirectory() as folder:
        fresh = Path(folder) / 'sennit'
        # Without Mac files, and without the Start menu file that is named after the program.
        shutil.copytree(base, fresh, ignore=shutil.ignore_patterns('*.icns', 'Assets.car', 'dsstore', 'firefox.Visual*'))
        for file in [f for f in fresh.rglob('*') if f.is_file()]:
            kind, name = file.suffix, file.stem
            if kind == '.ico':
                icon(icons[name], file)
            elif kind == '.svg':
                file.write_text(vectors[name], encoding='utf8')
            elif kind in ('.png', '.bmp', '.jpg'):
                width, height = map(int, subprocess.check_output(['identify', '-format', '%w %h', file]).split())
                options = ('-background', 'white', '-flatten', '-type', 'truecolor') if kind != '.png' else ()
                render(picture(name.partition('@')[0], width, height), width, height, f'BMP3:{file}' if kind == '.bmp' else f'PNG32:{file}' if name == 'default32' else file, *options)  # The crash window has this one, in the form of Mozilla's picture there.
        for file in [f for f in ours.rglob('*') if f.is_file()]:
            shutil.copy(file, fresh / file.relative_to(ours))
        with (fresh / 'pref/firefox-branding.js').open('a', encoding='utf8') as prefs:
            prefs.write(f'\npref("sennit.version", "{os.environ["SENNIT_VERSION"]}"); // tools/build.py, version()\n')
        installer_program(fresh / 'setup.sfx', fresh / 'firefox.ico')
        left = [str(f.relative_to(fresh)) for f in fresh.rglob('*') if f.is_file() and (base / f.relative_to(fresh)).is_file()
                and f.read_bytes() == (base / f.relative_to(fresh)).read_bytes() and f.suffix not in ('.build', '.mn', '.css')]
        left += [str(f.relative_to(fresh)) for f in fresh.rglob('*') if f.suffix in ('.nsi', '.ftl', '.properties', '.sh', '.xml')
                 and re.search('Nightly|Mozilla(?! Public)|mozilla\\.org(?!/MPL)|"Firefox', f.read_text(encoding='utf8'))]
        assert not left, f'still Mozilla\'s: {left}'
        # Copy only what changed, so the next build does not repeat finished work.
        for file in [f for f in fresh.rglob('*') if f.is_file()]:
            place = target / file.relative_to(fresh)
            if not place.is_file() or place.read_bytes() != file.read_bytes():
                place.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(file, place)
                if file.suffix == '.ico':  # Firefox's build does not notice a new icon and keeps the resources with the old one.
                    for old in (source.parent / 'obj').rglob('*.res'):
                        old.unlink()
    print('Sennit branding is in place')


main()
