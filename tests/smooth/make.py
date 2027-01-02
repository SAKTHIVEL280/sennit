#!/usr/bin/env python3
"""DSN-03, SPC-11, DLY-08: makes one file that measures on a real Windows PC how smooth Sennit is, and how fast and light beside Edge.

  python3 tests/smooth/make.py          writes dist/Sennit-smoothness.cmd
  python3 tests/smooth/make.py --screen [tabs]   the same on the screen of this Linux PC, with its graphics card. A window opens for minutes.
  python3 tests/smooth/make.py --here   runs the same measurement in Firefox for Linux. Its times say nothing about Windows.

On the PC: install Sennit, plug it in, double-click the file and leave mouse and keyboard alone for about fifteen minutes. Then
again on battery. It starts Sennit and Edge with empty profiles of their own and touches nothing in yours. The file sends
nothing, though Edge talks to Microsoft as it always does when it starts. The result is a text file on the desktop. An open Sennit can stay open, but it takes part of the PC's time."""
import json
import sys
import tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'browser'))
import run  # noqa: E402

COUNTS = 1, 20, 100
HEAD = r"""<# :
@echo off
set "SELF=%~f0"
title Sennit smoothness
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-Expression ([IO.File]::ReadAllText($env:SELF, [Text.Encoding]::UTF8))"
pause
exit /b
#>
"""
BODY = r"""
$exe = "$env:ProgramFiles\Sennit\sennit.exe", "$env:LOCALAPPDATA\Sennit\sennit.exe" | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $exe) { 'Sennit is not installed in its usual folder.'; return }
Add-Type -AssemblyName System.Windows.Forms
Add-Type 'using System; using System.Runtime.InteropServices; public class Win { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f); }'
[Win]::SetThreadExecutionState([uint32]2147483651) | Out-Null # The display and the PC stay on until this window closes. Nobody touches them for a quarter of an hour.
'This takes about fifteen minutes. Edge opens too, with an empty profile. Leave the mouse and the keyboard alone, and keep the window of Sennit in front.'
function Get-Tree([int]$Root) { # The process that was started and everything it started. The first one of Sennit may be gone by then.
    $every = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId; $ids = @($Root)
    for ($i = 0; $i -lt $ids.Count; $i++) { $ids += @($every | Where-Object { $_.ParentProcessId -eq $ids[$i] -and $_.ProcessId -notin $ids } | ForEach-Object { [int]$_.ProcessId }) }
    @(Get-Process -Id $ids -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -in 'sennit', 'msedge' })
}
function Stop-Tree([int]$Root) { Get-Tree $Root | ForEach-Object { $_.CloseMainWindow() | Out-Null }; Start-Sleep 3; Get-Tree $Root | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 2 }
function Measure-Speed([string]$Program, [string]$Folder) {
    $sennit = $Program -like '*sennit.exe'; New-Item -ItemType Directory -Force "$Folder\profile" | Out-Null; if ($sennit) { Set-Honest "$Folder\profile" }
    $pages = 1..10 | ForEach-Object { $page = "$Folder\$_.html"; Set-Content $page "<!doctype html><title>Page $_ of ten</title>$('<p>Trials that run for more than one season lose plots at a steady rate.</p>' * 400)"; ([Uri]$page).AbsoluteUri }
    $own = if ($sennit) { '--no-remote', '--profile', "`"$Folder\profile`"" } else { "--user-data-dir=`"$Folder\profile`"", '--no-first-run', '--no-default-browser-check' }
    $starts = foreach ($try in 0..5) {
        $watch = [Diagnostics.Stopwatch]::StartNew(); $root = (Start-Process $Program ($own + $pages[0]) -PassThru).Id; $shown = $false
        while ($watch.Elapsed.TotalSeconds -lt 40 -and -not $shown) { $shown = @(Get-Process -Name sennit, msedge -ErrorAction SilentlyContinue | Where-Object MainWindowTitle -like 'Page 1 of ten*').Count -gt 0; Start-Sleep -Milliseconds 10 }
        if ($try) { [int]$watch.ElapsedMilliseconds }; Start-Sleep 3; Stop-Tree $root # The very first start fills the empty profile and does not count.
    }
    $root = (Start-Process $Program ($own + $pages) -PassThru).Id; Start-Sleep 45
    $before = Get-Tree $root; $memory = ($before | Measure-Object PrivateMemorySize64 -Sum).Sum / 1MB; $work = ($before | Measure-Object CPU -Sum).Sum; Start-Sleep 60
    $idle = ($(Get-Tree $root) | Measure-Object CPU -Sum).Sum - $work; Stop-Tree $root
    '{0,-12}{1,18}{2,22:n0}{3,26:n2}' -f $(if ($sennit) { 'Sennit' } else { 'Edge' }), (($starts | Sort-Object)[2]), $memory, $idle
}
$power = [Windows.Forms.SystemInformation]::PowerStatus
$folder = "$env:TEMP\sennit-smoothness-$(Get-Random)"; $lines = @(); $all = 0; $late = 0; $usual = 0
try {
    Start-Browser $exe $folder | Out-Null
    Send-Command 'Marionette:SetContext' @{ value = 'chrome' } | Out-Null; Send-Command 'WebDriver:SetTimeouts' @{ script = 900000 } | Out-Null
    foreach ($try in 1..40) { $browser.Refresh(); $window = (Get-Process sennit | Where-Object { $_.MainWindowTitle -and $_.StartTime -ge $browser.StartTime.AddSeconds(-1) } | Select-Object -First 1).MainWindowHandle; if ($window) { break }; Start-Sleep -Milliseconds 500 }
    if ($window) { [Win]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [Win]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); [Win]::ShowWindow($window, 3) | Out-Null; [Win]::SetForegroundWindow($window) | Out-Null }
    Start-Sleep 5
    $about = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ args = @(); script = 'arguments[arguments.length - 1](`${Services.prefs.getStringPref("sennit.version", "unknown")}, window ${window.outerWidth} by ${window.outerHeight} at ${Math.round(window.devicePixelRatio * 100)}%`);' }).value
    foreach ($count in COUNTS) {
        "with $count tabs ..."
        $answer = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ args = @(); script = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($scripts[$count])) }).value
        if ($answer.Count -ne 1) { $lines += "", "With $count tabs it stopped: $answer"; continue }
        $result = $answer[0] | ConvertFrom-Json
        $usual = [Math]::Max($usual, $result.usual)
        $lines += '', "With $count tabs. The display showed a new picture about every $($result.usual) ms.", ('{0,-40}{1,8}{2,12}{3,14}{4,14}' -f 'Movement', 'Frames', 'Longest ms', 'Over 25 ms', 'Late here')
        foreach ($line in $result.lines) { $all += $line.frames; $late += $line.slow; $lines += '{0,-40}{1,8}{2,12}{3,14}{4,14}' -f $line.name, $line.frames, $line.longest, $line.slow, $line.late; if ($line.moved -lt $line.runs) { $lines += "    moved in $($line.moved) of $($line.runs) runs" } }
        if ($result.wrong) { $lines += "    also: $($result.wrong -join '; ')" }
    }
} catch { $lines += '', "It stopped: $_" } finally {
    try { Stop-Browser } catch { $browser | Stop-Process -Force -ErrorAction SilentlyContinue }
    Start-Sleep 2; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
}
"beside Edge ..."
$lines += '', 'Beside Edge, both with an empty profile. The start is the middle of five.', ('{0,-12}{1,18}{2,22}{3,26}' -f '', 'Start, ms', '10 pages, MB', 'Idle minute, CPU seconds')
foreach ($program in $exe, "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe") {
    try { $lines += Measure-Speed $program $folder } catch { $lines += "$program stopped: $_" }
    Start-Sleep 2; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
}
$system = Get-CimInstance Win32_OperatingSystem
$top = @("Sennit $about", "$($system.Caption), build $($system.BuildNumber), $([Math]::Round($system.TotalVisibleMemorySize / 1MB)) GB of memory", "Graphics: $((Get-CimInstance Win32_VideoController | ForEach-Object { "$($_.Name) at $($_.CurrentRefreshRate) Hz" }) -join ', ')", "Power: $($power.PowerLineStatus) when it began, battery $([Math]::Round($power.BatteryLifePercent * 100))%", '',
    $(if (-not $all) { 'Nothing was measured.' } elseif ($usual -gt 20) { "NOTHING CAN BE SAID: this display shows a new picture only every $usual ms, so 60 a second are impossible here." } elseif (-not $late) { "SMOOTH: none of $all frames stood longer than 25 ms, so 60 pictures a second were never missed." } else { "NOT SMOOTH EVERYWHERE: $late of $all frames stood longer than 25 ms. The table says where." }),
    'Late here counts frames that missed the rhythm of this display, which is stricter on a fast one.')
$file = "$([Environment]::GetFolderPath('Desktop'))\Sennit smoothness $(Get-Date -Format 'yyyy-MM-dd HH.mm').txt"
[IO.File]::WriteAllLines($file, [string[]]($top + $lines)); "Written to $file"
if (-not $env:SENNIT_QUIET) { Start-Process notepad "`"$file`"" }
"""


def script(count, times=10):
    return run.wrapped((here / 'measure.js').read_text(encoding='utf8').replace('TABS', str(count)).replace('TIMES', str(times)), None)


def in_linux(screen=False, counts=COUNTS[:2], times=2):
    plain = run.unpack()
    with tempfile.TemporaryDirectory(dir=run.engine, prefix='trial-') as folder:
        work = Path(folder)
        run.put_together(plain, work)
        (work / 'profile').mkdir(), (work / 'home').mkdir()
        run.write_settings(work / 'profile', run.shipped() | run.SETTINGS)
        with (work / 'log').open('w') as log:
            window = run.Browser(work / 'firefox/firefox', work / 'profile', work / 'home', log, 1, screen)
            try:
                window.ask('WebDriver:SetTimeouts', script=140_000 if not screen else 600_000)
                if screen:
                    print(window.ask('WebDriver:ExecuteAsyncScript', args=[], script='const done = arguments[0]; setTimeout(() => done([`${innerWidth}x${innerHeight} at ${devicePixelRatio}, ${window.windowUtils.layerManagerType}, ${Cc["@mozilla.org/gfx/info;1"].getService(Ci.nsIGfxInfo).adapterDescription}`]), 4000)')['value'][0], flush=True)
                for count in counts:
                    answer = window.ask('WebDriver:ExecuteAsyncScript', args=[], script=script(count, times))['value']
                    result = json.loads(answer[0])
                    print(*answer[1:], result['tabs'], 'tabs, every', result['usual'], 'ms', *result['wrong'])
                    for line in result['lines']:
                        print('  ', line)
                    if still := [line['name'] for line in result['lines'] if line['moved'] < line['runs']]:
                        sys.exit(f'Nothing moved: {", ".join(still)}')
            finally:
                window.stop()


def main():
    if '--here' in sys.argv:
        in_linux()
        return
    if '--screen' in sys.argv:
        in_linux(True, [int(n) for n in sys.argv[2:]] or COUNTS, 10)
        return
    import base64
    helpers = (here.parent / 'windows/browser.ps1').read_text(encoding='utf8')
    kill = next(line for line in helpers.splitlines() if line.startswith('Get-Process firefox, sennit'))
    helpers = helpers.replace(kill, '')  # On a person's own PC nothing of theirs is closed.
    scripts = '\n'.join(f"$scripts[{n}] = '{base64.b64encode(script(n).encode()).decode()}'" for n in COUNTS)
    target = here.parents[1] / 'dist/Sennit-smoothness.cmd'
    target.parent.mkdir(exist_ok=True)
    text = f"{HEAD}{helpers}\n$scripts = @{{}}\n{scripts}\n{BODY.replace('COUNTS', ', '.join(map(str, COUNTS)))}"
    target.write_bytes(text.replace('\n', '\r\n').encode())
    print(target)


if __name__ == '__main__':
    main()
