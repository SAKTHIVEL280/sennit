"""An update that was changed on the way, or signed by somebody else, is not trusted (DLY-10). Run by checks/review.py.

The browser's own check is Mozilla's, in modules/libmar. tests/windows/updates.ps1 proves that one in the real browser."""
from pathlib import Path
import struct
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import updates  # noqa: E402


def plain(files):
    """An unsigned .mar file as Mozilla's tool writes it: a head, a block about the product, the files, and a list of them."""
    product = struct.pack('>II', 8 + 14, 1) + b'sennit\0' + b'153.9\0' + b'\0'
    body, places = struct.pack('>I', 1) + product, []
    for name, data in files.items():
        places.append(struct.pack('>III', 20 + len(body), len(data), 0o644) + name.encode() + b'\0')
        body += data
    listed = b''.join(places)
    index = 20 + len(body)
    return struct.pack('>4sIQI', b'MAR1', index, index + 4 + len(listed), 0) + body + struct.pack('>I', len(listed)) + listed


def content(update):
    index, = struct.unpack('>I', update[4:8])
    at, end, found = index + 4, index + 4 + struct.unpack('>I', update[index:index + 4])[0], {}
    while at < end:
        place, length, _ = struct.unpack('>III', update[at:at + 12])
        stop = update.index(b'\0', at + 12)
        found[update[at + 12:stop].decode()] = update[place:place + length]
        at = stop + 1
    return found


files = {'sennit.exe': b'the program' * 50, 'omni.ja': bytes(range(256))}
with tempfile.TemporaryDirectory() as folder:
    folder = Path(folder)
    sys.stdout.write('')
    updates.keys(folder / 'ours')
    updates.keys(folder / 'others')
    update = updates.signed(plain(files), folder / 'ours/first.pem')
    assert content(update) == files, 'the list still points at the files'
    assert struct.unpack('>Q', update[8:16])[0] == len(update), 'the size in the head is right'
    assert updates.trusted(update, folder / 'ours/first.der')
    assert not updates.trusted(update, folder / 'ours/spare.der')
    assert not updates.trusted(update, folder / 'others/first.der')
    assert not updates.trusted(plain(files), folder / 'ours/first.der'), 'one without a signature'
    for place in 9, 600, len(update) - 30:  # the head, a file, the list
        assert not updates.trusted(update[:place] + bytes([update[place] ^ 1]) + update[place + 1:], folder / 'ours/first.der'), place
    assert not updates.trusted(update + b'more', folder / 'ours/first.der')
    try:
        updates.keys(folder / 'ours')
        raise AssertionError('keys were replaced')
    except SystemExit:
        pass
    assert (folder / 'ours/first.pem').stat().st_mode & 0o77 == 0, 'only the owner reads the private key'
print('PASS updates: signed, changed on the way, signed by others, keys never replaced')
