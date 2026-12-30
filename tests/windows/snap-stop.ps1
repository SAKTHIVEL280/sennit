# DLY-04: one turn of the wheel or one swipe on a touchpad moves one step where a page says it must stop, as YouTube Shorts does.
# With real wheel turns and Firefox's own touchpad events, with movement and without. On 30 December 2026 a long swipe moved Firefox 7 steps.
param([string]$Exe = 'C:\Program Files\Sennit\sennit.exe')
. \\host.lan\Data\sennit\browser.ps1
Add-Type -AssemblyName System.Windows.Forms
Add-Type 'using System; using System.Runtime.InteropServices; public class Wheel { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, int d, IntPtr e); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); }'
[Wheel]::SetProcessDPIAware() | Out-Null; $failed = 0; $folder = "$env:TEMP\snap-$(Get-Random)"; New-Item -ItemType Directory $folder | Out-Null
function Is($what, $got, $want) { if ("$got" -eq "$want") { "ok   $what" } else { $script:failed++; "FAIL $what`: got $got, wanted $want" } }
Set-Content "$folder\page.html" '<!doctype html><title>Steps</title><style>body{margin:0}#list{height:100vh;overflow-y:scroll;scroll-snap-type:y mandatory}section{height:100vh;scroll-snap-align:start;scroll-snap-stop:always}</style><div id="list"></div><script>for(let i=0;i<80;i++)list.append(Object.assign(document.createElement("section"),{textContent:i}));list.onscroll=()=>document.title="Step "+Math.round(list.scrollTop/innerHeight*100)/100</script>' -Encoding ascii
Start-Browser $Exe "$folder\profile" | Out-Null; Start-Sleep 6
Invoke-Script -Chrome "window.maximize(); gBrowser.selectedTab = gBrowser.addTrustedTab('file:///$("$folder\page.html".Replace('\', '/'))'); return 1" | Out-Null; Start-Sleep 3
$window = Get-Process sennit | Where-Object MainWindowTitle | Select-Object -First 1; [Wheel]::SetForegroundWindow($window.MainWindowHandle) | Out-Null
$screen = [Windows.Forms.Screen]::PrimaryScreen.Bounds; [Wheel]::SetCursorPos($screen.Width / 2, $screen.Height / 2) | Out-Null; Start-Sleep 1
function Step { Start-Sleep 3; [double]((Invoke-Script -Chrome 'return gBrowser.selectedTab.label') -replace '^\D+$', '0' -replace '^Step ') }
function Swipe($count, $by) {
  Invoke-Script -Chrome "const u = window.windowUtils, r = gBrowser.selectedBrowser.getBoundingClientRect(), d = devicePixelRatio, x = Math.round((mozInnerScreenX + r.left + r.width / 2) * d), y = Math.round((mozInnerScreenY + r.top + r.height / 2) * d), wait = t => new Promise(k => setTimeout(k, t)); u.sendNativeTouchpadPan(0, x, y, 0, 0, 0); for (let i = 0; i < $count; i++) { await wait(12); u.sendNativeTouchpadPan(1, x, y, 0, $by, 0); } await wait(12); u.sendNativeTouchpadPan(2, x, y, 0, 0, 0); return 1".Replace('const u', 'return (async () => { const u').Replace('return 1', 'return 1; })()') | Out-Null
}
$at = 0
foreach ($motion in 0, 1) {
  Invoke-Script -Chrome "Services.prefs.setIntPref('ui.prefersReducedMotion', $motion); return 1" | Out-Null; Start-Sleep 1
  $how = @('with movement', 'without movement')[$motion]
  foreach ($turn in @(1, 0), @(3, 40), @(6, 40), @(12, 25)) { 1..$turn[0] | ForEach-Object { [Wheel]::mouse_event(0x0800, 0, 0, -120, 0); Start-Sleep -Milliseconds $turn[1] }; $at++; Is "$how, wheel, $($turn[0]) notches: one step" (Step) $at }
  foreach ($swipe in @(5, 40), @(20, 100), @(60, 100)) { Swipe @swipe; $at++; Is "$how, touchpad, $($swipe[0] * $swipe[1]) px: one step" (Step) $at }
  Swipe 60 -100; $at--; Is "$how, touchpad, back: one step" (Step) $at
  1..3 | ForEach-Object { [Wheel]::mouse_event(0x0800, 0, 0, -120, 0); Start-Sleep -Milliseconds 900 }; $at += 3; Is "$how, three turns with a pause: three steps" (Step) $at
}
Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
if ($failed) { "FAIL $failed"; exit 1 }
'PASS one gesture, one step'
