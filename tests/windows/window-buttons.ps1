# What Windows takes each spot of the window for (WM_NCHITTEST), while the window buttons are hidden and while they are there.
# Firefox tells Windows the place of a window button when it draws one and never takes it back, so a page under a hidden bar counted as Close.
param([string]$Exe = 'C:\Program Files\Sennit\sennit.exe')
Add-Type -AssemblyName System.Windows.Forms
Add-Type 'using System; using System.Runtime.InteropServices; public class Hit {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct Box { public int Left, Top, Right, Bottom; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Box box); [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int t, bool draw); }'
[Hit]::SetProcessDPIAware() | Out-Null
$name = [IO.Path]::GetFileNameWithoutExtension($Exe); $wide = [Windows.Forms.Screen]::PrimaryScreen.Bounds.Width; $failed = 0
function Go($x, $y) { [Hit]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 1500 }
function At($x, $y) { [Hit]::SendMessage($window, 0x84, [IntPtr]::Zero, [IntPtr](($y -shl 16) -bor $x)).ToInt32() }
function Is($what, $got, $want) { if ("$got" -eq "$want") { "ok   $what" } else { $script:failed++; "FAIL $what`: got $got, wanted $want" } }
$cases = @{
  'corner'        = '{"edge":"left","address":"column"}', ($wide - 1), 0
  'compact, bar'  = '{"edge":"left","compact":true}', 700, 0
  'compact, top'  = '{"edge":"top","compact":true}', 700, 0
  'strip, hidden' = '{"edge":"left","address":"column","buttons":"strip","compact":true}', 700, 0
}
foreach ($case in $cases.Keys) {
  $layout, $x, $y = $cases[$case]; $folder = "$env:TEMP\buttons-$(Get-Random)"; New-Item -ItemType Directory $folder | Out-Null
  Set-Content "$folder\user.js" "user_pref(`"sennit.layout`", $(ConvertTo-Json $layout));", 'user_pref("sennit.corner.told", true);', 'user_pref("sennit.setup.asked", true);', 'user_pref("browser.aboutwelcome.enabled", false);', 'user_pref("termsofuse.bypassNotification", true);' -Encoding ascii
  $before = @(Get-Process $name -ErrorAction SilentlyContinue | ForEach-Object Id)
  (New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 1 # Another window on top would get the pointer.
  Start-Process $Exe "--no-remote --profile `"$folder`"" -WindowStyle Maximized; Start-Sleep 9
  $process = Get-Process $name | Where-Object { $_.MainWindowHandle -ne 0 -and $_.Id -notin $before } | Select-Object -First 1; $window = $process.MainWindowHandle
  [Hit]::ShowWindow($window, 3) | Out-Null; [Hit]::SetForegroundWindow($window) | Out-Null; Go 700 640
  2, 4 | ForEach-Object { [Hit]::mouse_event($_, 0, 0, 0, [UIntPtr]::Zero) }; Start-Sleep 1 # A new window has the cursor in the address, which keeps the bar open.
  $page = { (115, 69, 23 | ForEach-Object { At ($wide - $_) 20 }) -join ' ' }
  Is "$case`: never shown, the page is the page" (& $page) '1 1 1'
  Go $x $y; Is "$case`: shown, Windows knows Minimize, Maximize and Close" (& $page) '8 9 20'
  if ($case -eq 'corner') { Is "$case`: the corner itself is Close" (At ($wide - 1) 0) 20 }
  Go 700 500; Is "$case`: hidden again, the page is the page" (& $page) '1 1 1'
  Go $x $y; Is "$case`: shown a second time" (& $page) '8 9 20'
  if ($case -eq 'corner') { Go 700 500; Is "$case`: the free ground of the column moves the window" (At 120 600) 2; Is "$case`: so does the frame above the page" (At 700 3) 2; Is "$case`: a page does not" (At 700 300) 1 }
  if ($case -eq 'corner') { # Not maximized: the outer edge resizes, the rest of the frame moves, as it does when maximized.
    [Hit]::ShowWindow($window, 9) | Out-Null; Start-Sleep 1; [Hit]::MoveWindow($window, 60, 60, 1000, 600, $true) | Out-Null; Start-Sleep 2; $box = New-Object Hit+Box; [Hit]::GetWindowRect($window, [ref]$box) | Out-Null
    $x = $box.Left + 500; Is "$case`: restored, the outer edge resizes" (At $x $box.Top) 12; Is "$case`: restored, the frame moves the window" (At $x ($box.Top + 5)) 2; Is "$case`: restored, the page does not" (At $x ($box.Top + 200)) 1
    $y = $box.Top + 5 # And a real pull
    [Hit]::SetForegroundWindow($window) | Out-Null; [Hit]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 300; [Hit]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 200
    foreach ($n in 1..10) { [Hit]::SetCursorPos($x + 8 * $n, $y + 6 * $n) | Out-Null; Start-Sleep -Milliseconds 30 }; [Hit]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 1
    $now = New-Object Hit+Box; [Hit]::GetWindowRect($window, [ref]$now) | Out-Null
    Is "$case`: restored, pulling the frame moves it and keeps its size" "$($now.Left - $box.Left) $($now.Top - $box.Top) $(($now.Bottom - $now.Top) - ($box.Bottom - $box.Top))" '80 60 0'
  }
  Stop-Process -Id $process.Id -Force; Start-Sleep 1; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
}
# A real pull at the free part of the upper edge, with the address in the bar and in the first launch, where a popover covers the whole window.
foreach ($case in @('tabs on top', '{"edge":"top"}', 'true', 0.6, 20), @('tabs on the left', '{"edge":"left"}', 'true', 0.35, 20), @('first launch', '{"edge":"top"}', 'false', 0.6, 24)) {
  $name2, $layout, $asked, $part, $down = $case; $folder = "$env:TEMP\buttons-$(Get-Random)"; New-Item -ItemType Directory $folder | Out-Null
  Set-Content "$folder\user.js" "user_pref(`"sennit.layout`", $(ConvertTo-Json $layout));", 'user_pref("sennit.corner.told", true);', "user_pref(`"sennit.setup.asked`", $asked);", 'user_pref("browser.aboutwelcome.enabled", false);', 'user_pref("termsofuse.bypassNotification", true);' -Encoding ascii
  $before = @(Get-Process $name -ErrorAction SilentlyContinue | ForEach-Object Id); (New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 1
  Start-Process $Exe "--no-remote --profile `"$folder`""; Start-Sleep 9
  $process = Get-Process $name | Where-Object { $_.MainWindowHandle -ne 0 -and $_.Id -notin $before } | Select-Object -First 1; $window = $process.MainWindowHandle
  [Hit]::ShowWindow($window, 9) | Out-Null; [Hit]::MoveWindow($window, 60, 60, 1200, 700, $true) | Out-Null; [Hit]::SetForegroundWindow($window) | Out-Null; Start-Sleep 2
  $box = New-Object Hit+Box; [Hit]::GetWindowRect($window, [ref]$box) | Out-Null; $y = $box.Top + $down
  # The free ground is where nothing can be clicked, so look for it from there to the right.
  $x = 0..40 | ForEach-Object { [int]($box.Left + 1200 * $part + 8 * $_) } | Where-Object { (At $_ $y) -eq 2 } | Select-Object -First 1
  Is "$name2`: free ground at the upper edge moves the window" ([bool]$x) True
  if ($x) {
    [Hit]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 300; [Hit]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 200
    foreach ($n in 1..10) { [Hit]::SetCursorPos($x + 8 * $n, $y + 6 * $n) | Out-Null; Start-Sleep -Milliseconds 30 }; [Hit]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 1
    $now = New-Object Hit+Box; [Hit]::GetWindowRect($window, [ref]$now) | Out-Null; Is "$name2`: a pull moves it" "$($now.Left - $box.Left) $($now.Top - $box.Top)" '80 60'
  }
  Stop-Process -Id $process.Id -Force; Start-Sleep 1; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
}
if ($failed) { "FAIL $failed"; exit 1 }
'PASS Windows sees the window buttons only where they are'
