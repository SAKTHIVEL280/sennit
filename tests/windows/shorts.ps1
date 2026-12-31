# DLY-04: real YouTube Shorts in Sennit, Zen and Firefox. How many videos one gesture moves, from one notch of the wheel to a hard swipe.
# It opens YouTube without signing in. On 31 December 2026 Sennit moved 1 each time, Zen and Firefox 8 after the hardest swipe.
$env:MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = "1"
. \\host.lan\Data\sennit\browser.ps1
Add-Type -AssemblyName System.Windows.Forms
Add-Type 'using System; using System.Runtime.InteropServices; public class Wheel { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, int d, IntPtr e); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); }'
[Wheel]::SetProcessDPIAware() | Out-Null; $screen = [Windows.Forms.Screen]::PrimaryScreen.Bounds
function Set-Honest([string]$Profile) { Set-Content "$Profile\user.js" 'user_pref("remote.prefs.recommended", false); user_pref("sennit.setup.asked", true); user_pref("zen.welcome-screen.seen", true); user_pref("browser.aboutwelcome.enabled", false); user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true); user_pref("sennit.layout", "{\"motion\":\"full\"}"); user_pref("ui.prefersReducedMotion", 0);' -Encoding ascii }
function Swipe($count, $by) {
  Invoke-Script -Chrome "const u = window.windowUtils, r = gBrowser.selectedBrowser.getBoundingClientRect(), d = devicePixelRatio, x = Math.round((mozInnerScreenX + r.left + r.width / 2) * d), y = Math.round((mozInnerScreenY + r.top + r.height / 2) * d), wait = t => new Promise(k => setTimeout(k, t)); u.sendNativeTouchpadPan(0, x, y, 0, 0, 0); for (let i = 0; i < $count; i++) { await wait(12); u.sendNativeTouchpadPan(1, x, y, 0, $by, 0); } await wait(12); u.sendNativeTouchpadPan(2, x, y, 0, 0, 0); return 1".Replace('const u', 'return (async () => { const u').Replace('return 1', 'return 1; })()') | Out-Null
}

function Place { [double](Invoke-Script -Chrome @'
return await new Promise(done => { const mm = gBrowser.selectedBrowser.messageManager, name = `short-${Math.random()}`; mm.addMessageListener(name, m => done(m.data)); setTimeout(() => done(-1), 3000);
mm.loadFrameScript(`data:,${encodeURIComponent(`{ let best = null; for (const e of content.document.querySelectorAll("*")) if (e.scrollHeight > e.clientHeight * 1.5 && e.clientHeight > 300 && /scroll|auto/.test(content.getComputedStyle(e).overflowY) && (!best || e.scrollHeight > best.scrollHeight)) best = e; const one = content.document.querySelector("ytd-reel-video-renderer, .reel-video-in-sequence-new, .reel-video-in-sequence"); sendAsyncMessage("${name}", best && one ? best.scrollTop / one.getBoundingClientRect().height : -1); }`)}`, false); });
'@) }
foreach ($exe in "$env:ProgramFiles\Sennit\sennit.exe", "$env:ProgramFiles\Zen Browser\zen.exe", "$env:ProgramFiles\Mozilla Firefox\firefox.exe") {
  $name = [IO.Path]::GetFileNameWithoutExtension($exe); $folder = "$env:TEMP\shorts-$(Get-Random)"
  try {
    Start-Browser $exe $folder | Out-Null; Start-Sleep 5; Invoke-Script -Chrome 'window.maximize(); gBrowser.selectedTab = gBrowser.addTrustedTab("https://www.youtube.com/shorts"); return 1' | Out-Null; Start-Sleep 12
    $window = Get-Process $name | Where-Object MainWindowTitle | Select-Object -First 1
  } catch { }
  try {
    [Wheel]::SetForegroundWindow($window.MainWindowHandle) | Out-Null; [Wheel]::SetCursorPos($screen.Width / 2, $screen.Height / 2) | Out-Null; Start-Sleep 1
    $before = Place; $line = "$name from $([Math]::Round($before, 2)):"
    foreach ($g in @('wheel 1', 1, 0), @('wheel 3', 3, 40), @('wheel 6', 6, 40), @('wheel 12', 12, 25), @('swipe 200', 5, 40), @('swipe 2000', 20, 100), @('swipe 6000', 60, 100)) {
      if ($g[0] -like 'wheel*') { 1..$g[1] | ForEach-Object { [Wheel]::mouse_event(0x0800, 0, 0, -120, 0); Start-Sleep -Milliseconds $g[2] } } else { Swipe $g[1] $g[2] }
      Start-Sleep 4; $now = Place; $line += " $($g[0]) -> $([Math]::Round($now - $before, 2)),"; $before = $now
    }
    $line; Save-Screen "shorts-$name"
  } catch { "$name stopped: $_" } finally { Get-Process $name -ErrorAction SilentlyContinue | Stop-Process -Force; $script:socket = $null; Start-Sleep 2; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue }
}
