#!/usr/bin/env python3
"""Runs the browser tests of tests/browser in the Sennit that is installed in the Windows VM.

  python3 tests/windows/browser_tests.py                 every test
  python3 tests/windows/browser_tests.py spaces align    some tests
  python3 tests/windows/browser_tests.py --pictures rest  and their pictures, in ~/Windows/sennit/tests/pictures
  python3 tests/windows/browser_tests.py --scale=1.5 corner  as on a screen that Windows shows at 150%

The VM must be open and runner.ps1 running in it. The tests are the same files as on Linux. Here they meet the real build:
its window buttons, fonts, menus and compiled code. The screen of the VM limits the size of a window, so a test for a wider
one can fail here for that reason alone. name.other.js needs a second profile and runs on Linux only."""
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests/browser'))
import run  # noqa: E402

SHARED = Path.home() / 'Windows/sennit'
SETTINGS = run.SETTINGS | {'marionette.port': 2828}
JOB = r'''. \\host.lan\Data\sennit\browser.ps1
# The pages of tests/browser/run.py: /Any title?color, /to/address, /slow, /late-icon and /seen-requests.
Add-Type -ReferencedAssemblies System.Web -TypeDefinition @'
using System; using System.Collections.Generic; using System.IO; using System.Net; using System.Net.Sockets; using System.Text; using System.Threading; using System.Web;
public static class Pages {
  static readonly List<string> seen = new List<string>();
  public static void Clear() { lock (seen) seen.Clear(); }
  public static void Start(int port) {
    var listener = new TcpListener(IPAddress.Loopback, port); listener.Start();
    var loop = new Thread(() => { while (true) { var one = listener.AcceptTcpClient(); var answer = new Thread(() => { try { Answer(one); } catch { } finally { one.Close(); } }); answer.IsBackground = true; answer.Start(); } });
    loop.IsBackground = true; loop.Start();
  }
  static void Answer(TcpClient client) {
    var stream = client.GetStream(); var reader = new StreamReader(stream, Encoding.ASCII); var first = reader.ReadLine(); if (first == null) return;
    int length = 0; for (string line; !string.IsNullOrEmpty(line = reader.ReadLine());) if (line.StartsWith("Content-Length:", StringComparison.OrdinalIgnoreCase)) length = int.Parse(line.Substring(15));
    for (; length > 0; length--) reader.Read();
    var path = first.Split(' ')[1]; string kind = "text/html", status = "200 OK", more = "Cache-Control: no-store\r\n", body = "";
    if (path.StartsWith("/to/")) { status = "302 Found"; more += "Location: " + Uri.UnescapeDataString(path.Substring(4)) + "\r\n"; }
    else if (path == "/seen-requests") { kind = "application/json"; lock (seen) { body = "[" + string.Join(",", seen.ConvertAll(p => HttpUtility.JavaScriptStringEncode(p, true))) + "]"; seen.Clear(); } }
    else if (path == "/late-icon") { Thread.Sleep(1000); more = ""; kind = "image/svg+xml"; body = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><circle cx='8' cy='8' r='7' fill='teal'/></svg>"; }
    else if (path == "/favicon.ico") status = "404 Not Found";
    else {
      if (path == "/slow") Thread.Sleep(60000);
      lock (seen) seen.Add(path);
      var cut = path.IndexOf('?'); var title = HttpUtility.HtmlEncode(Uri.UnescapeDataString((cut < 0 ? path : path.Substring(0, cut)).Substring(1)));
      var color = cut < 0 || cut == path.Length - 1 ? "teal" : HttpUtility.HtmlEncode(path.Substring(cut + 1));
      var icon = color == "late" ? "/late-icon" : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='" + color + "'/%3E%3C/svg%3E";
      body = "<!doctype html><title>" + title + "</title><link rel=icon href=\"" + icon + "\"><style>body{font:18px serif;margin:32px 48px}</style><h1>" + title + "</h1><p>Trials that run for more than one season lose plots at a steady rate.<script>if (location.hash) (0, eval)(decodeURIComponent(location.hash.slice(1)))</script>";
    }
    var data = Encoding.UTF8.GetBytes(body); var head = Encoding.ASCII.GetBytes("HTTP/1.1 " + status + "\r\nContent-Type: " + kind + "; charset=utf-8\r\n" + more + "Content-Length: " + data.Length + "\r\nConnection: close\r\n\r\n");
    stream.Write(head, 0, head.Length); stream.Write(data, 0, data.Length); stream.Flush();
  }
}
'@
[Pages]::Start(PORT)
Add-Type -AssemblyName System.Windows.Forms; $area = [Windows.Forms.Screen]::PrimaryScreen.Bounds
[Windows.Forms.Cursor]::Position = [Drawing.Point]::new($area.Width - 1, $area.Height - 60) # A pointer that rests on a tab opens its preview.
$user = [IO.File]::ReadAllText("$share\RUN\user.js")
function Set-Honest([string]$Profile) { [IO.File]::WriteAllText("$Profile\user.js", $user) }
$failed = 0; Set-Content "$share\tests\results.txt" '' -Encoding utf8
foreach ($name in [IO.File]::ReadAllLines("$share\RUN\names.txt")) {
    [Pages]::Clear(); $folder = "$env:TEMP\browser-test-$(Get-Random)"; $wrong = @()
    foreach ($kind in '', '.after') {
        $file = "$share\RUN\$name$kind.js"; if (-not [IO.File]::Exists($file)) { continue }
        try {
            $script:socket = $null; Start-Browser 'C:\Program Files\Sennit\sennit.exe' $folder | Out-Null
            Send-Command 'Marionette:SetContext' @{ value = 'chrome' } | Out-Null; Send-Command 'WebDriver:SetTimeouts' @{ script = 120000 } | Out-Null
            $answer = Send-Command 'WebDriver:ExecuteAsyncScript' @{ args = @(); script = [IO.File]::ReadAllText($file) }
            $wrong += @($answer.value | Where-Object { $_ } | ForEach-Object { "$name$kind.js: $_" })
            if (-not $kind -and [IO.File]::Exists("$share\RUN\$name.after.js")) { Stop-Browser }
        } catch { $wrong += "$name$kind.js: $_" }
    }
    Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep -Milliseconds 700
    Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
    $line = if ($wrong) { $failed++; "FAIL $name`n  " + ($wrong -join "`n  ") } else { "PASS $name" }
    $line; Add-Content "$share\tests\results.txt" $line -Encoding utf8
}
exit [int]($failed -gt 0)
'''


# They need something of the Linux runner: a home folder of their own, a second folder for a profile, a kill by the C library.
LINUX_ONLY = {'import', 'library-kill', 'profiles'}


def fresh():
    """A folder with a new name for the files of one run. Windows may keep an older copy of a file it has read, see runner.ps1."""
    folder = SHARED / f'run-{time.time_ns()}'
    folder.mkdir()
    return folder


def main():
    here = ROOT / 'tests/browser'
    every = sorted(f.stem for f in here.glob('*.js') if f.name != 'kit.js' and not f.name.endswith(('.after.js', '.other.js')))
    pictures = '--pictures' in sys.argv
    scale = next((name.partition('=')[2] for name in sys.argv if name.startswith('--scale=')), '')  # such as --scale=1.5
    settings = SETTINGS | ({'layout.css.devPixelsPerPx': scale} if scale else {})
    names = [name for name in sys.argv[1:] if not name.startswith('--')] or [name for name in every if name not in LINUX_ONLY]
    if unknown := set(names) - set(every):
        sys.exit(f'No such test: {", ".join(sorted(unknown))}')
    (SHARED / 'tests/pictures').mkdir(parents=True, exist_ok=True)
    folder = fresh()
    for name in names:
        for kind in ('', '.after'):
            step = here / f'{name}{kind}.js'
            if step.exists():
                (folder / step.name).write_text(run.wrapped(step.read_text(encoding='utf8'), r'\\host.lan\Data\sennit\tests\pictures' if pictures else None), encoding='utf8')
    (folder / 'names.txt').write_text('\n'.join(names), encoding='utf8')
    (folder / 'user.js').write_text(run.lines(settings), encoding='utf8')
    job = folder / 'job-browser-tests.ps1'
    job.write_text(JOB.replace('PORT', str(run.PAGES)).replace('RUN', folder.name), encoding='utf8')
    code = subprocess.run([sys.executable, ROOT / 'tests/windows/vm.py', job, str(60 + 45 * len(names))]).returncode
    shutil.rmtree(folder)
    sys.exit(code)


if __name__ == '__main__':
    main()
