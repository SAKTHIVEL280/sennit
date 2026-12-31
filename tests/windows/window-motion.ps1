# DSN-03: Windows itself draws how a window is maximized, restored, minimized and closed. Does it do that for Sennit as for any other program?
# Presses the real buttons with animations on, and counts the different pictures of the screen on the way.
param([string[]]$Exes = @("$env:ProgramFiles\Sennit\sennit.exe"))
. \\host.lan\Data\sennit\browser.ps1
Add-Type 'using System; using System.Collections.Generic; using System.Diagnostics; using System.Runtime.InteropServices; public class Move {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int t, bool draw);
  [StructLayout(LayoutKind.Sequential)] public struct Box { public int Left, Top, Right, Bottom; } [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Box box);
  [StructLayout(LayoutKind.Sequential)] public struct Info { public int Size, On; }
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint a, uint p, ref Info i, uint f); [DllImport("user32.dll", EntryPoint = "SystemParametersInfo")] public static extern bool Get(uint a, uint p, ref int v, uint f);
  [DllImport("user32.dll", EntryPoint = "SystemParametersInfo")] public static extern bool Set(uint a, uint p, IntPtr v, uint f);
  /// Real presses, then small pictures of the screen for a while. Returns "different pictures, milliseconds until the last change, pictures taken".
  public static string Watch(int x, int y, int time) {
    var small = new System.Drawing.Bitmap(240, 135); var full = System.Windows.Forms.Screen.PrimaryScreen.Bounds; var seen = new List<string>(); long last = 0; int taken = 0;
    using (var g = System.Drawing.Graphics.FromImage(small)) using (var screen = new System.Drawing.Bitmap(full.Width, full.Height)) using (var s = System.Drawing.Graphics.FromImage(screen)) {
      g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.NearestNeighbor;
      if (x >= 0) { mouse_event(2, 0, 0, 0, UIntPtr.Zero); mouse_event(4, 0, 0, 0, UIntPtr.Zero); }
      var clock = Stopwatch.StartNew(); string before = "";
      while (clock.ElapsedMilliseconds < time) {
        s.CopyFromScreen(0, 0, 0, 0, screen.Size); g.DrawImage(screen, 0, 0, 240, 135); taken++;
        long sum = 17; for (int j = 0; j < 125; j += 2) for (int i = 0; i < 240; i += 2) sum = unchecked(sum * 31 + small.GetPixel(i, j).ToArgb());
        string now = sum.ToString(); if (now != before) { seen.Add(now); last = clock.ElapsedMilliseconds; before = now; }
      }
    }
    return seen.Count + " different pictures, the last after " + last + " ms, of " + taken;
  } }' -ReferencedAssemblies System.Drawing, System.Windows.Forms -ErrorAction Stop
[Move]::SetProcessDPIAware() | Out-Null
$info = New-Object Move+Info; $info.Size = 8; [Move]::SystemParametersInfo(0x48, 8, [ref]$info, 0) | Out-Null; $window0 = $info.On
$area0 = 0; [Move]::Get(0x1042, 0, [ref]$area0, 0) | Out-Null
"before: windows move $window0, the inside of windows moves $area0"
try {
    $info.On = 1; [Move]::SystemParametersInfo(0x49, 8, [ref]$info, 0) | Out-Null; [Move]::Set(0x1043, 0, [IntPtr]1, 0) | Out-Null
    foreach ($exe in $Exes) {
        $folder = "$env:TEMP\motion-$(Get-Random)"; (New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 1
        Start-Browser $exe $folder | Out-Null; Start-Sleep 5
        $name = [IO.Path]::GetFileNameWithoutExtension($exe); $h = (Get-Process $name | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1).MainWindowHandle
        "--- $name, less movement: $(Invoke-Script -Chrome 'return matchMedia("(prefers-reduced-motion: reduce)").matches')"
        [Move]::ShowWindow($h, 9) | Out-Null; [Move]::MoveWindow($h, 80, 60, 1000, 600, $true) | Out-Null; [Move]::SetForegroundWindow($h) | Out-Null; Start-Sleep 2
        # Where Windows itself sees the button: 8 minimize, 9 maximize, 20 close
        $press = { param($what, $code)
            $b = New-Object Move+Box; [Move]::GetWindowRect($h, [ref]$b) | Out-Null; $y = [Math]::Max($b.Top, 0) + 20
            $x = (($b.Right - 12)..($b.Right - 260)) | Where-Object { [Move]::SendMessage($h, 0x84, [IntPtr]::Zero, [IntPtr](($y -shl 16) -bor $_)).ToInt32() -eq $code } | Select-Object -Skip 12 -First 1
            if (-not $x) { "FAIL no button for $what"; return }
            [Move]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 900
            "$what`: $([Move]::Watch($x, $y, 700))"; Start-Sleep 1 }
        "nothing happens: $([Move]::Watch(-1, 0, 700))"
        & $press 'maximize' 9; & $press 'restore' 9; & $press 'minimize' 8; [Move]::ShowWindow($h, 9) | Out-Null; Start-Sleep 2; & $press 'close' 20
        Get-Process $name -ErrorAction SilentlyContinue | Stop-Process -Force; $script:socket = $null; Start-Sleep 2
    }
} finally { $info.On = $window0; [Move]::SystemParametersInfo(0x49, 8, [ref]$info, 0) | Out-Null; [Move]::Set(0x1043, 0, [IntPtr]$area0, 0) | Out-Null }
