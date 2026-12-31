# LAY-08: Windows Snap by keyboard, another display scale while Sennit is open, and a finger and a pen that Windows itself sends.
# The VM has one display. A window that moves to a display with another scale gets the same message as one whose display changes its scale.
param([string]$Exe = 'C:\Program Files\Sennit\sennit.exe')
. \\host.lan\Data\sennit\browser.ps1
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Threading;
public class Hand {
  [StructLayout(LayoutKind.Sequential)] public struct Point { public int X, Y; }
  [StructLayout(LayoutKind.Sequential)] public struct Box { public int Left, Top, Right, Bottom; }
  [StructLayout(LayoutKind.Sequential)] public struct Info { public uint Kind, Id, Frame; public int Flags; public IntPtr Device, Window; public Point At, Metric, Raw, MetricRaw; public uint Time, History; public int Data; public uint Keys; public ulong Count; public int Change; }
  [StructLayout(LayoutKind.Sequential)] public struct Touch { public Info Pointer; public uint Flags, Mask; public Box Contact, ContactRaw; public uint Angle, Pressure; }
  [StructLayout(LayoutKind.Sequential)] public struct Pen { public Info Pointer; public uint Flags, Mask, Pressure, Rotation; public int TiltX, TiltY; }
  [StructLayout(LayoutKind.Explicit)] public struct Any { [FieldOffset(0)] public uint Kind; [FieldOffset(8)] public Touch Touch; [FieldOffset(8)] public Pen Pen; }
  [DllImport("user32.dll", SetLastError = true)] public static extern IntPtr CreateSyntheticPointerDevice(uint kind, uint most, uint feedback);
  [DllImport("user32.dll", SetLastError = true)] public static extern bool InjectSyntheticPointerInput(IntPtr device, Any[] all, uint count);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int t, bool draw);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int what, out Box box, int size);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint what, int number, IntPtr value, uint flags);
  static IntPtr finger, pen;
  const uint TOUCH = 2, PEN = 3;
  static void Send(uint kind, int flags, int x, int y) {
    if (finger == IntPtr.Zero) { finger = CreateSyntheticPointerDevice(TOUCH, 1, 3); pen = CreateSyntheticPointerDevice(PEN, 1, 3); }
    var one = new Any { Kind = kind }; var info = new Info { Kind = kind, Id = 0, Flags = flags, At = new Point { X = x, Y = y } };
    if (kind == TOUCH) one.Touch = new Touch { Pointer = info, Mask = 1 | 4, Contact = new Box { Left = x - 4, Top = y - 4, Right = x + 4, Bottom = y + 4 }, Pressure = 512 };
    else one.Pen = new Pen { Pointer = info, Mask = 1, Pressure = (flags & 4) != 0 ? 512u : 0u };
    if (!InjectSyntheticPointerInput(kind == TOUCH ? finger : pen, new[] { one }, 1)) throw new Exception("Windows refused the touch: " + Marshal.GetLastWin32Error());
  }
  /** From here to there in steps of 15 ms, after resting for a while. */
  public static void Stroke(bool isPen, int x, int y, int toX, int toY, int rest) {
    uint kind = isPen ? PEN : TOUCH;
    Send(kind, 0x10000 | 6, x, y);
    for (int i = 0; i < rest / 15; i++) { Thread.Sleep(15); Send(kind, 0x20000 | 6, x, y); }
    if (x != toX || y != toY) for (int i = 1; i <= 20; i++) { Thread.Sleep(15); Send(kind, 0x20000 | 6, x + (toX - x) * i / 20, y + (toY - y) * i / 20); }
    Thread.Sleep(15); Send(kind, 0x40000, toX, toY);
  }
  public static void Hover(int x, int y) { for (int i = 0; i < 40; i++) { Send(PEN, 0x20000 | 2, x, y); Thread.Sleep(15); } }
  public static void PenAway(int x, int y) { Send(PEN, 0x20000, x, y); }
}
'@
[Hand]::SetProcessDPIAware() | Out-Null
$failed = 0
function Is($what, $got, $want) { if ("$got" -ceq "$want") { "ok   $what" } else { $script:failed++; "FAIL $what`: got $got, wanted $want" } }
function Near($what, $got, $want, $by) { if ([Math]::Abs($got - $want) -le $by) { "ok   $what" } else { $script:failed++; "FAIL $what`: got $got, wanted $want" } }
function Win([byte[]]$keys) { [Hand]::keybd_event(0x5B, 0, 0, [UIntPtr]::Zero); foreach ($k in $keys) { [Hand]::keybd_event($k, 0, 1, [UIntPtr]::Zero); [Hand]::keybd_event($k, 0, 3, [UIntPtr]::Zero); Start-Sleep -Milliseconds 150 }; [Hand]::keybd_event(0x5B, 0, 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 1200 }
# Windows gives the front only to a program that has just had a key.
function Front { [Hand]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [Hand]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); [Hand]::SetForegroundWindow($window) | Out-Null; Start-Sleep -Milliseconds 500 }
function Esc { [Windows.Forms.SendKeys]::SendWait('{ESC}'); Start-Sleep -Milliseconds 700 }
function Get-Box { $box = New-Object Hand+Box; [Hand]::DwmGetWindowAttribute($window, 9, [ref]$box, 16) | Out-Null; $box }
# What must be true at every size: the address, the window buttons and New Tab are inside the window, and nothing lies beside it.
$whole = @'
await new Promise(r => setTimeout(r, 900)); const out = [], seen = (name, e) => { const b = e?.getBoundingClientRect(); if (!b || b.width < 8 || b.height < 8 || b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1) out.push(`${name} ${b ? [b.left, b.top, b.right, b.bottom].map(Math.round) : "is missing"} of ${innerWidth} × ${innerHeight}`); };
seen("address", gURLBar.closest("#nav-bar") ? document.getElementById("urlbar-container") ?? gURLBar : gURLBar); seen("close", [...document.querySelectorAll(".titlebar-close")].find(b => b.getBoundingClientRect().width)); seen("page", gBrowser.selectedBrowser); if (document.documentElement.scrollWidth > innerWidth) out.push("wider than the window"); return out.join("; ");
'@
$folder = "$env:TEMP\hand-$(Get-Random)"
(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 1
$server = Start-Server { $l = [Net.HttpListener]::new(); $l.Prefixes.Add('http://127.0.0.1:8144/'); $l.Start(); while ($true) { $c = $l.GetContext(); $n = $c.Request.Url.AbsolutePath.Trim('/'); $b = [Text.Encoding]::UTF8.GetBytes("<!doctype html><title>$n</title><body style='font:20px sans-serif;height:6000px' onscroll='document.title=""scrolled""'><h1>$n</h1><p>Beans, seeds and paths."); $c.Response.ContentType = 'text/html'; $c.Response.OutputStream.Write($b, 0, $b.Length); $c.Response.Close() } }
try {
    Start-Browser $Exe $folder | Out-Null; Start-Sleep 4
    Invoke-Script -Chrome 'for (const n of ["Beans", "Seeds", "Paths"]) { const t = gBrowser.addTrustedTab("http://127.0.0.1:8144/" + n); await new Promise(r => setTimeout(r, 900)); gBrowser.selectedTab = t; } return "";' | Out-Null
    $window = (Get-Process sennit | Where-Object MainWindowTitle | Select-Object -First 1).MainWindowHandle
    [Hand]::ShowWindow($window, 9) | Out-Null; [Hand]::MoveWindow($window, 80, 60, 1200, 700, $true) | Out-Null; Front; Start-Sleep 2
    $area = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea; $kept = Invoke-Script -Chrome 'return Services.prefs.getStringPref("sennit.layout", "");'
    Is 'the window is in front' ([Hand]::GetForegroundWindow() -eq $window) 'True'
    "--- the work area is $($area.Width) x $($area.Height)"

    # Snap. Esc closes the choice of windows for the other half.
    Win 0x25; Esc; $box = Get-Box; Near 'left half' ($box.Right - $box.Left) ($area.Width / 2) 4; Near 'left half, at the edge' $box.Left 0 2; Is 'left half, all there' (Invoke-Script -Chrome $whole) ''; Save-Screen 'snap-left'
    Win 0x26; Esc; $box = Get-Box; Near 'a quarter' ($box.Bottom - $box.Top) ($area.Height / 2) 4; Is 'a quarter, all there' (Invoke-Script -Chrome $whole) ''; Save-Screen 'snap-quarter'
    Win 0x28; foreach ($n in 1..3) { Win 0x27; Esc; $box = Get-Box; if ([Math]::Abs($box.Right - $area.Width) -le 4) { break } } # From the left half it takes one or two.
    Near 'right half' $box.Right $area.Width 4; Is 'right half, all there' (Invoke-Script -Chrome $whole) ''
    Win 0x5A; Start-Sleep 1; Save-Screen 'snap-choice'; Esc
    Front; [Hand]::ShowWindow($window, 3) | Out-Null; Start-Sleep 1; [Hand]::ShowWindow($window, 9) | Out-Null; [Hand]::MoveWindow($window, 80, 60, 1200, 700, $true) | Out-Null; Start-Sleep 1
    Is 'Snap changes no setting' (Invoke-Script -Chrome 'return Services.prefs.getStringPref("sennit.layout", "");') $kept

    # Display scale, in steps from the one Windows recommends. 100, 125, 150 and 175 percent here.
    $first = [double](Invoke-Script -Chrome 'return `${window.devicePixelRatio}`;')
    foreach ($step in 1, 2, 3, 0) {
        [Hand]::SystemParametersInfo(0x9F, $step, [IntPtr]::Zero, 1) | Out-Null; Start-Sleep 5
        $ratio = [double](Invoke-Script -Chrome 'return `${window.devicePixelRatio}`;')
        if ($step -and $ratio -eq $first) { "--- this Windows does not change its scale for step $step"; continue }
        Is "scale $ratio, all there" (Invoke-Script -Chrome $whole) ''
        Save-Screen "scale-$step"
    }
    Is 'the first scale is back' (Invoke-Script -Chrome 'return `${window.devicePixelRatio}`;') $first
    Is 'the scale changes no setting' (Invoke-Script -Chrome 'return Services.prefs.getStringPref("sennit.layout", "");') $kept

    # Finger and pen. Places come from the window itself, in pixels of the screen.
    [Hand]::ShowWindow($window, 3) | Out-Null; Front; [Hand]::SetCursorPos(900, 500) | Out-Null; Start-Sleep 2
    function Find($what) { @((Invoke-Script -Chrome "const e = $what, b = e.getBoundingClientRect(), d = devicePixelRatio; return [(mozInnerScreenX + b.left + b.width / 2) * d, (mozInnerScreenY + b.top + b.height / 2) * d].map(Math.round).join();") -split ',' | ForEach-Object { [int]$_ }) }
    $tab = { param($name) Find "gBrowser.tabs.find(t => t.linkedBrowser.currentURI.spec.endsWith('$name'))" }
    foreach ($pen in $false, $true) {
        $who = @('finger', 'pen')[[int]$pen]
        Invoke-Script -Chrome 'Services.prefs.setStringPref("sennit.layout", JSON.stringify({ edge: "left", spacing: "touch" })); gBrowser.selectedTab = gBrowser.tabs.find(t => t.linkedBrowser.currentURI.spec.endsWith("Paths")); await new Promise(r => setTimeout(r, 1200)); return "";' | Out-Null
        $x, $y = & $tab 'Beans'; [Hand]::Stroke($pen, $x, $y, $x, $y, 45); Start-Sleep 1
        Is "$who, a tap opens the tab" (Invoke-Script -Chrome 'return gBrowser.currentURI.spec.slice(-5);') 'Beans'
        $x, $y = & $tab 'Seeds'; [Hand]::Stroke($pen, $x, $y, $x, $y, 1500); Start-Sleep 1
        Is "$who, holding opens the menu of the tab" (Invoke-Script -Chrome 'const m = document.getElementById("tabContextMenu"), s = m.state; return s;') 'open'
        Save-Screen "$who-menu"; Invoke-Script -Chrome 'document.getElementById("tabContextMenu").hidePopup(); return "";' | Out-Null; Start-Sleep 1
        $x, $y = Find 'gBrowser.selectedBrowser'; [Hand]::Stroke($pen, $x, ($y + 200), $x, ($y - 200), 0); Start-Sleep 2
        if (-not $pen) { Is "$who, a stroke scrolls the page" (Invoke-Script -Chrome 'return gBrowser.selectedTab.label;') 'scrolled' }
        $x, $y = Find 'gURLBar'; [Hand]::Stroke($pen, $x, $y, $x, $y, 45); Start-Sleep 1
        Is "$who, a tap goes into the address" (Invoke-Script -Chrome 'return `${gURLBar.focused}`;') 'true'; Esc; Esc
        Invoke-Script -Chrome 'Services.prefs.setStringPref("sennit.layout", JSON.stringify({ edge: "left", compact: true })); gBrowser.selectedBrowser.focus(); await new Promise(r => setTimeout(r, 1500)); return "";' | Out-Null
        Is "$who, the tabs are away" (Invoke-Script -Chrome 'return `${gSennit.isShown("tabs")}`;') 'false'
        # A window that reaches the edge of the screen shares it with Windows, which opens its widgets for a finger there. So the window stands free first.
        [Hand]::ShowWindow($window, 9) | Out-Null; [Hand]::MoveWindow($window, 300, 60, 1200, 700, $true) | Out-Null; Front; Start-Sleep 1; $box = Get-Box
        [Hand]::Stroke($pen, ($box.Left + 8), 400, ($box.Left + 160), 406, 0); Start-Sleep 1
        Is "$who, pulling from the edge brings the tabs" (Invoke-Script -Chrome 'return `${gSennit.isShown("tabs")}`;') 'true'; Save-Screen "$who-edge"
        [Hand]::Stroke($pen, 900, 600, 900, 600, 45); Start-Sleep 2
        Is "$who, a tap on the page puts them away" (Invoke-Script -Chrome 'return `${gSennit.isShown("tabs")}`;') 'false'
        [Hand]::ShowWindow($window, 3) | Out-Null; Start-Sleep 1
    }
    # The same with the window over the whole screen: from where Windows takes a finger for its Widgets. From inside out, as they stay open.
    foreach ($at in 60, 48, 40, 32, 26, 22, 18, 10) {
        [Hand]::Stroke($false, 900, 600, 900, 600, 45); Start-Sleep 2; [Hand]::Stroke($false, $at, 500, ($at + 160), 506, 0); Start-Sleep 2
        "--- a finger from pixel $at of the screen: tabs $(Invoke-Script -Chrome 'return `${gSennit.isShown("tabs")}`;'), Sennit in front $([Hand]::GetForegroundWindow() -eq $window)"
        if ([Hand]::GetForegroundWindow() -ne $window) { Save-Screen 'finger-screen'; Esc; Front; break }
    }
    [Hand]::Stroke($false, 900, 600, 900, 600, 45); Start-Sleep 2; [Hand]::Stroke($false, 30, 500, 190, 506, 0); Start-Sleep 2; Is 'finger, 30 pixels inside a full screen' (Invoke-Script -Chrome 'return `${gSennit.isShown("tabs")}`;') 'true'; [Hand]::Stroke($false, 900, 600, 900, 600, 45); Start-Sleep 2
    [Hand]::Hover(0, 500); Start-Sleep -Milliseconds 200
    Is 'pen, resting above the edge brings the tabs' (Invoke-Script -Chrome 'return `${gSennit.isShown("tabs")}`;') 'true'; [Hand]::PenAway(0, 500)
} finally {
    [Hand]::SystemParametersInfo(0x9F, 0, [IntPtr]::Zero, 1) | Out-Null
    Stop-Process -Id $server.Id -Force; Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
}
"$failed failed"
if ($failed) { exit 1 }
