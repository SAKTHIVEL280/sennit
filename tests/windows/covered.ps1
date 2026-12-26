# Sennit starts maximized behind another window, is never seen and is closed. Its tabs must still be there afterwards.
# Firefox reads the session into a window at its first paint, and a covered window does not paint.
param([string]$Exe = 'C:\Program Files\Sennit\sennit.exe')
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type 'using System; using System.Runtime.InteropServices; public class Win { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); }'
$folder = "$env:TEMP\covered-$(Get-Random)"; $page = "$folder\rota.html"; $name = [IO.Path]::GetFileNameWithoutExtension($Exe)
New-Item -ItemType Directory "$folder\profile" | Out-Null
Set-Content $page '<!doctype html><title>Greenhouse rota</title><h1>Greenhouse rota</h1>' -Encoding ascii
Set-Content "$folder\profile\user.js" 'user_pref("browser.startup.page", 3);', 'user_pref("browser.aboutwelcome.enabled", false);', 'user_pref("termsofuse.bypassNotification", true);' -Encoding ascii
$before = @(Get-Process $name -ErrorAction SilentlyContinue | ForEach-Object Id)
# The first process only starts the real one, so it is found by its window.
function Open-Window([int]$Seconds, [string]$Address) {
    Start-Process $Exe "--no-remote --profile `"$folder\profile`" $Address"; Wait-Drawing $Seconds
    Get-Process $name | Where-Object { $_.MainWindowHandle -ne 0 -and $_.Id -notin $before } | Select-Object -First 1
}
function Wait-Drawing([int]$Seconds) { $end = (Get-Date).AddSeconds($Seconds); while ((Get-Date) -lt $end) { [Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 50 } }
function Close-Window($Window) { $title = $Window.MainWindowTitle; $Window.CloseMainWindow() | Out-Null; $Window.WaitForExit(20000) | Out-Null; Start-Sleep 2; $title }

$window = Open-Window 8 "`"$page`""; [Win]::ShowWindow($window.MainWindowHandle, 3) | Out-Null; Start-Sleep 2; $window.Refresh()
"open:      $(Close-Window $window)"
$cover = [Windows.Forms.Form]@{ FormBorderStyle = 'None'; WindowState = 'Maximized'; TopMost = $true; BackColor = 'DarkSeaGreen' }
$cover.Show(); Wait-Drawing 1
"covered:   $(Close-Window (Open-Window 25))"
$cover.Close(); Wait-Drawing 1
# Nothing may cover the last one, or it proves nothing: another window that was already open did once.
(New-Object -ComObject Shell.Application).MinimizeAll(); Wait-Drawing 2
$after = Close-Window (Open-Window 10)
"afterward: $after"
Remove-Item $folder -Recurse -Force
if ($after -like 'Greenhouse rota*') { 'PASS the tabs are still there'; exit 0 }
'FAIL the tabs are lost'; exit 1
