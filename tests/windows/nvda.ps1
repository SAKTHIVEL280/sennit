# DLY-07: the main tasks with the keyboard only, while NVDA is running, and what it says at each step. NVDA is a copy without
# installation and without sound, and writes its words into its log. Put its program from https://github.com/nvaccess/nvda/releases
# into the shared folder as nvda.exe first. Tried with 2026.3.3. Narrator keeps no such log, so a person has to listen to it.
param([string]$Exe = 'C:\Program Files\Sennit\sennit.exe')
. \\host.lan\Data\sennit\browser.ps1
Add-Type 'using System; using System.Runtime.InteropServices; public class Front { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra); }'
$failed, $place, $log = 0, 'C:\Sennit-test\nvda', 'C:\Sennit-test\nvda-words.log'
if (-not (Test-Path "$place\nvda.exe")) {
    Copy-Item "$share\nvda.exe" "$env:TEMP\nvda-setup.exe" -Force
    Start-Process "$env:TEMP\nvda-setup.exe" "--create-portable-silent --portable-path=`"$place`"" -Wait
}
New-Item -ItemType Directory -Force "$place\userConfig" | Out-Null
Set-Content "$place\userConfig\nvda.ini" @'
schemaVersion = 13
[general]
	showWelcomeDialogAtStartup = False
	playStartAndExitSounds = False
[update]
	autoCheck = False
	askedAllowUsageStats = True
	allowUsageStats = False
[speech]
	synth = silence
[braille]
	display = noBraille
'@ -Encoding utf8
Remove-Item $log -ErrorAction SilentlyContinue
$folder = "$env:TEMP\nvda-$(Get-Random)"; $at = 0
function Get-Words { # What it said since the last time.
    $stream = [IO.File]::Open($log, 'Open', 'Read', 'ReadWrite'); $stream.Position = $script:at; $text = [IO.StreamReader]::new($stream, [Text.Encoding]::UTF8).ReadToEnd(); $script:at = $stream.Length; $stream.Close()
    @([regex]::Matches($text, 'Speaking \[(.*?)\]\r?\n') | ForEach-Object { ([regex]::Matches($_.Groups[1].Value, "'((?:[^'\\]|\\.)*)'|`"((?:[^`"\\]|\\.)*)`"") | ForEach-Object { "$($_.Groups[1].Value)$($_.Groups[2].Value)" } | Where-Object { $_.Trim() -and $_ -ne 'en' -and $_ -ne 'en_US' }) -join ' ' }) -join ' / '
}
# Real key presses. NVDA swallows the Tab of SendKeys in a page.
$codes = @{ tab = 9; esc = 0x1B; down = 0x28; f6 = 0x75; f10 = 0x79; comma = 0xBC; shift = 0x10; ctrl = 0x11 }
function Press([string]$Keys) {
    $list = @($Keys.Split('+') | ForEach-Object { if ($codes[$_]) { $codes[$_] } else { [int][char]$_.ToUpper() } })
    foreach ($code in $list) { [Front]::keybd_event($code, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 40 }
    [array]::Reverse($list); foreach ($code in $list) { [Front]::keybd_event($code, 0, 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 40 }
}
function Step([string]$What, [string]$Keys, [string]$Wanted, [int]$Rest = 1500) {
    foreach ($one in $Keys.Split(' ')) { Press $one }; Start-Sleep -Milliseconds $Rest; $said = Get-Words
    if ($said -match $Wanted) { "ok   $What`: $said" } else { $script:failed++; "FAIL $What`: said `"$said`", wanted $Wanted" }
}
try {
    Start-Browser $Exe $folder | Out-Null; Start-Sleep 3
    Invoke-Script -Chrome 'for (const n of ["Beans", "Seeds"]) { gBrowser.addTrustedTab(`data:text/html,<title>${n}</title><h1>${n}</h1><p>Sow in <a href="about:blank">spring</a>.`); } return "";' | Out-Null
    $window = (Get-Process sennit | Where-Object MainWindowTitle | Select-Object -First 1).MainWindowHandle
    $nvda = Start-Process "$place\nvda.exe" "--log-file=`"$log`" --log-level=12 --minimal --disable-addons" -PassThru
    foreach ($try in 1..40) { if ((Test-Path $log) -and (Select-String -Path $log -Pattern 'NVDA initialized' -Quiet)) { break }; Start-Sleep 1 }
    [Front]::ShowWindow($window, 3) | Out-Null; [Front]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [Front]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); <# Windows gives the front only to a program that has just had a key. #> [Front]::SetForegroundWindow($window) | Out-Null; Start-Sleep 3; "--- at first: $(Get-Words)"
    Step 'the address' 'ctrl+l' 'address'
    Step 'words in the address' 'b e a n s' 'b|e|a|n|s'
    Step 'closing the list' 'esc esc' '.*'
    Step 'the next tab' 'ctrl+tab' 'Beans|Seeds'
    Step 'another tab' 'ctrl+tab' 'Beans|Seeds'
    Step 'a new tab' 'ctrl+t' 'address'
    Step 'Home' 'f6' 'Home'
    foreach ($n in 1..12) { Step "Home, Tab $n" 'tab' '\w' 900 }
    Step 'the menu of a page' 'ctrl+tab shift+f10' 'menu'
    Step 'down in it' 'down' '\w'
    Step 'out of it' 'esc' '.*'
    Step 'closing a tab' 'ctrl+w' '\w'
    Step 'bringing it back' 'ctrl+shift+t' 'Beans|Seeds|Home|New Tab'
    Step 'the side panel' 'ctrl+b' 'Side panel' 2500
    Step 'in it' 'tab' 'bookmarks'
    Step 'closing it' 'ctrl+b' '.*' 1500
    Invoke-Script -Chrome 'openPreferences("sennitLook"); return "";' | Out-Null; Start-Sleep 4; "--- settings: $(Get-Words)"
    foreach ($n in 1..25) { Step "settings, Tab $n" 'tab' '\w' 900 }
} finally {
    if ($nvda) { Stop-Process -Id $nvda.Id -Force -ErrorAction SilentlyContinue }
    Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
}
"$failed failed"
if ($failed) { exit 1 }
