"""Make and sign an update for Sennit (DLY-10).

  python3 tools/updates.py keys <folder>              two new keys, a first and a spare one. Never in this repository.
  python3 tools/updates.py pack <address> <folder>    the last build as an update, for the web folder at that address, which is
                                                      https://github.com/SAKTHIVEL280/sennit/releases/download/<tag>
  python3 tools/updates.py check <file.mar>           does a key that Sennit trusts fit this file?

`pack` writes two files: the update itself and update.xml, which tells every older Sennit about it. Both go into the release on
GitHub. The address in engine.json leads to the update.xml of the latest public one. It signs with <first.pem> in engine/update-keys, or in the folder that SENNIT_UPDATE_KEYS names.

A browser installs nothing that its keys do not fit. Whoever has the private key can give every person an update, so it stays
offline, and the spare one somewhere else. Needs openssl, xz and a finished build."""
from pathlib import Path
import configparser
import hashlib
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from xml.sax.saxutils import quoteattr

root = Path(__file__).resolve().parents[1]
engine = root / 'engine'
KIND = 2  # RSA with SHA-384 (modules/libmar/src/mar.h)
SIZE = 512  # of a signature with a key of 4096 bits


def keys(folder):
    folder = Path(folder)
    if list(folder.glob('*.pem')):
        sys.exit(f'{folder} has keys already. A lost key cannot be made again, so nothing is replaced.')
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    for name in 'first', 'spare':
        private = folder / f'{name}.pem'
        with os.fdopen(os.open(private, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'wb') as out:
            out.write(subprocess.run(['openssl', 'genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:4096'],
                                     check=True, capture_output=True).stdout)
        subprocess.run(['openssl', 'req', '-x509', '-new', '-key', private, '-sha384', '-days', '7300', '-subj',
                        f'/CN=Sennit updates, {name} key', '-outform', 'DER', '-out', folder / f'{name}.der'], check=True)
    print(f'Two keys in {folder}. The .der files may be public, the .pem files never.')


def signed(plain, private):
    """A copy of an unsigned .mar file with one signature. The places in its list move by the size of that signature."""
    name, index, total, count = struct.unpack('>4sIQI', plain[:20])
    if name != b'MAR1' or total != len(plain) or count:
        raise ValueError('not an unsigned .mar file')
    more = 8 + SIZE
    size, = struct.unpack('>I', plain[index:index + 4])
    entries, at, end = b'', index + 4, index + 4 + size
    while at < end:
        place, length, flags = struct.unpack('>III', plain[at:at + 12])
        stop = plain.index(b'\0', at + 12) + 1
        entries += struct.pack('>III', place + more, length, flags) + plain[at + 12:stop]
        at = stop
    head = struct.pack('>4sIQI', name, index + more, total + more, 1) + struct.pack('>II', KIND, SIZE)
    rest = plain[20:index] + plain[index:index + 4] + entries
    with tempfile.NamedTemporaryFile() as data:  # Everything counts but the signature itself.
        data.write(head + rest)
        data.flush()
        seal = subprocess.run(['openssl', 'dgst', '-sha384', '-sign', private, data.name], check=True, capture_output=True).stdout
    if len(seal) != SIZE:
        raise ValueError('the key must have 4096 bits')
    return head + seal + rest


def trusted(update, certificate):
    """Whether the first signature of this file was made with the key of this certificate."""
    if update[:4] != b'MAR1' or struct.unpack('>I', update[16:20])[0] < 1 or struct.unpack('>II', update[20:28]) != (KIND, SIZE):
        return False
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        (folder / 'data').write_bytes(update[:28] + update[28 + SIZE:])
        (folder / 'seal').write_bytes(update[28:28 + SIZE])
        (folder / 'key').write_bytes(subprocess.run(['openssl', 'x509', '-inform', 'DER', '-in', certificate, '-pubkey', '-noout'],
                                                    check=True, capture_output=True).stdout)
        return not subprocess.run(['openssl', 'dgst', '-sha384', '-verify', folder / 'key', '-signature', folder / 'seal',
                                   folder / 'data'], capture_output=True).returncode


def pack(address, folder):
    built = engine / 'obj/dist/sennit'
    about = configparser.ConfigParser()
    about.read(built / 'application.ini', encoding='utf8')
    version, build = about['App']['Version'], about['App']['BuildID']
    words, = re.findall(r'"sennit\.version", "([^"(]+) \(', (engine / 'firefox/browser/branding/sennit/pref/firefox-branding.js').read_text(encoding='utf8'))
    private = Path(os.environ.get('SENNIT_UPDATE_KEYS', engine / 'update-keys')) / 'first.pem'
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=engine, prefix='update-') as work:
        work = Path(work)
        shutil.copytree(built, work / 'sennit')  # Mozilla's script writes beside the folder it packs.
        subprocess.run(['bash', engine / 'firefox/tools/update-packaging/make_full_update.sh', '-q', work / 'plain.mar', work / 'sennit'],
                       check=True, stdout=subprocess.DEVNULL, env=os.environ | {
                           'MAR': str(engine / 'obj/dist/host/bin/mar'), 'MOZ_PRODUCT_VERSION': version, 'MAR_CHANNEL_ID': 'sennit'})
        update = signed((work / 'plain.mar').read_bytes(), private)
    if not trusted(update, private.with_suffix('.der')):
        sys.exit('The signature does not fit its own key. Nothing was written.')
    file = folder / f'sennit-{build}.mar'
    file.write_bytes(update)
    a = quoteattr
    (folder / 'update.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<updates>\n'
        f'  <update type="minor" displayVersion={a(words)} appVersion={a(version)} platformVersion={a(version)} buildID={a(build)}>\n'
        f'    <patch type="complete" URL={a(address.rstrip("/") + "/" + file.name)} hashFunction="sha512" '
        f'hashValue="{hashlib.sha512(update).hexdigest()}" size="{len(update)}"/>\n  </update>\n</updates>\n', encoding='utf8')
    print(f'{file} and update.xml, {len(update) / 1e6:.0f} MB')


def check(file):
    sys.path.insert(0, str(root / 'tools'))
    import build
    fits = [name for name, key in build.update_keys().items() if trusted(Path(file).read_bytes(), key)]
    sys.exit(None if fits else 'No key of Sennit fits this file.')


if __name__ == '__main__':
    commands = {'keys': (keys, 1), 'pack': (pack, 2), 'check': (check, 1)}
    if len(sys.argv) < 2 or sys.argv[1] not in commands or len(sys.argv) != 2 + commands[sys.argv[1]][1]:
        sys.exit(__doc__)
    commands[sys.argv[1]][0](*sys.argv[2:])
