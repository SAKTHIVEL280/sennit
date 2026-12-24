#!/usr/bin/env python3
"""Uses Sennit in the Windows VM like a person, with the real mouse and keyboard, and saves a picture of the screen.

hand.py install             installs the build in dist/ and opens it, maximized, with a new profile
hand.py restart             closes Sennit the way a person does and opens it again with the same profile
hand.py PICTURE.png step …  c:x,y click   r:x,y right click   s:x,y Shift+click   m:x,y move
                            t:text   k:{ENTER} keys in the form of SendKeys   w:2 wait for seconds

The VM must be open and runner.ps1 running in it. Coordinates are those of the picture."""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHARED = Path.home() / 'Windows/sennit'
START = r'''Start-Process 'C:\Program Files\Sennit\sennit.exe' '--no-remote --profile "C:\Sennit-test\hand"' -WindowStyle Maximized
Start-Sleep 12
Add-Type 'using System; using System.Runtime.InteropServices; public class W { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); }'
$w = Get-Process sennit | Where-Object MainWindowTitle | Select-Object -First 1
[W]::ShowWindow($w.MainWindowHandle, 3) | Out-Null; [W]::SetForegroundWindow($w.MainWindowHandle) | Out-Null
'''
INSTALL = r'''Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1
Copy-Item '\\host.lan\Data\sennit\installer.exe' "$env:TEMP\installer.exe" -Force
$run = Start-Process "$env:TEMP\installer.exe" '/S /InstallDirectoryName=Sennit' -PassThru -Wait
"exit $($run.ExitCode), build $((Select-String '^BuildID=(.*)' 'C:\Program Files\Sennit\application.ini').Matches[0].Groups[1].Value)"
Remove-Item -Recurse -Force 'C:\Sennit-test\hand' -ErrorAction SilentlyContinue; New-Item -ItemType Directory -Force 'C:\Sennit-test\hand' | Out-Null
'''
CLOSE = r'''Get-Process sennit | Where-Object MainWindowTitle | ForEach-Object { $_.CloseMainWindow() | Out-Null }
Start-Sleep 5; "still running: $(@(Get-Process sennit -ErrorAction SilentlyContinue).Count)"
'''
MOUSE = r'''Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type 'using System; using System.Runtime.InteropServices; public class M { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, IntPtr e); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, IntPtr e); }'
function Click($x, $y, $down, $up) {
    [M]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 150
    [M]::mouse_event($down, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 60
    [M]::mouse_event($up, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 500
}
function Keys($text) { [Windows.Forms.SendKeys]::SendWait($text); Start-Sleep -Milliseconds 500 }
'''
PICTURE = r'''$a = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = [Drawing.Bitmap]::new($a.Width, $a.Height)
[Drawing.Graphics]::FromImage($b).CopyFromScreen($a.Location, [Drawing.Point]::Empty, $a.Size); $b.Save('\\host.lan\Data\sennit\hand.png')
'''


def quoted(text):
    return "'" + text.replace("'", "''") + "'"


def line(step):
    kind, _, value = step.partition(':')
    if kind in ('c', 'r', 's', 'm'):
        x, y = (int(n) for n in value.split(','))
    match kind:
        case 'c':
            return f'Click {x} {y} 2 4'
        case 'r':
            return f'Click {x} {y} 8 16'
        case 's':
            return f'[M]::keybd_event(16, 0, 0, [IntPtr]::Zero); Click {x} {y} 2 4; [M]::keybd_event(16, 0, 2, [IntPtr]::Zero)'
        case 'm':
            return f'[M]::SetCursorPos({x}, {y}) | Out-Null; Start-Sleep -Milliseconds 150'
        case 't':
            return 'Keys ' + quoted(''.join(f'{{{c}}}' if c in '+^%~(){}[]' else c for c in value))
        case 'k':
            return 'Keys ' + quoted(value)
        case 'w':
            return f'Start-Sleep -Milliseconds {int(float(value) * 1000)}'
    sys.exit(f'unknown step {step}')


def run(script):
    with tempfile.TemporaryDirectory() as folder:
        file = Path(folder) / 'hand.ps1'
        file.write_text(script, encoding='utf-8-sig')
        code = subprocess.run([sys.executable, Path(__file__).with_name('vm.py'), file, '170']).returncode
    if code:
        sys.exit(code)


if len(sys.argv) < 2:
    sys.exit(__doc__)
what, *steps = sys.argv[1:]
if what == 'install':
    shutil.copy(max((ROOT / 'dist').glob('*.installer.exe'), key=lambda f: f.stat().st_mtime), SHARED / 'installer.exe')
    run(INSTALL + START)
elif what == 'restart':
    run(CLOSE + START)
else:
    run(MOUSE + '\n'.join(map(line, steps)) + '\n' + PICTURE)
    shutil.move(SHARED / 'hand.png', what)
