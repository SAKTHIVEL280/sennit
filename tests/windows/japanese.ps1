# LAY-12: Microsoft's own Japanese input in the address and in a note, with real keys. Windows needs the language once:
#   Add-WindowsCapability -Online -Name (Get-WindowsCapability -Online -Name 'Language.Basic~~~ja-JP*').Name
. \\host.lan\Data\sennit\browser.ps1
Add-Type 'using System; using System.Runtime.InteropServices; public class Hand { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); [DllImport("user32.dll")] public static extern uint MapVirtualKey(uint k, uint t); [DllImport("user32.dll")] public static extern IntPtr GetKeyboardLayout(uint t); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, IntPtr p); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); }'
$failed = 0
function Is([string]$What, $Got, $Want) { if ("$Got" -ceq "$Want") { "ok   $What" } else { $script:failed++; "FAIL $What`: got $Got, wanted $Want" } }
function Press([int[]]$Keys) { foreach ($k in $Keys) { [Hand]::keybd_event($k, [Hand]::MapVirtualKey($k, 0), 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 40 }; [array]::Reverse($Keys); foreach ($k in $Keys) { [Hand]::keybd_event($k, [Hand]::MapVirtualKey($k, 0), 2, [UIntPtr]::Zero); Start-Sleep -Milliseconds 40 } }
function Send-Word([string]$Text) { foreach ($c in $Text.ToUpper().ToCharArray()) { Press @([int]$c) } ; Start-Sleep -Milliseconds 700 }
$enter, $space, $escape, $on = 0x0D, 0x20, 0x1B, 0x16
$before, $folder = @((Get-WinUserLanguageList).LanguageTag), "$env:TEMP\japanese-$(Get-Random)"
$hiragana, $word = "$([char]0x306B)$([char]0x307B)$([char]0x3093)$([char]0x3054)", "$([char]0x65E5)$([char]0x672C)$([char]0x8A9E)"
try {
    $list = New-WinUserLanguageList en-US; $list.Add('ja'); Set-WinUserLanguageList $list -Force
    Start-Sleep 3
    foreach ($place in 'bar', 'column') {
        Start-Browser "$env:ProgramFiles\Sennit\sennit.exe" "$folder-$place" | Out-Null; Start-Sleep 3
        Invoke-Script -Chrome "Services.prefs.setStringPref('sennit.layout', JSON.stringify({ edge: 'left', address: '$place' })); Services.prefs.setBoolPref('keyword.enabled', false); Services.prefs.setBoolPref('browser.search.suggest.enabled', false); return '';" | Out-Null # No word goes to a search engine.
        $window = (Get-Process sennit | Where-Object MainWindowTitle | Select-Object -First 1).MainWindowHandle
        Press @(0x12, 0xE8); [Hand]::ShowWindow($window, 3) | Out-Null; [Hand]::SetForegroundWindow($window) | Out-Null; Start-Sleep 2
        $value, $where = 'return gURLBar.value;', 'return `${gBrowser.currentURI.spec} ${gBrowser.tabs.length}`;'
        foreach ($try in 1..3) { # Windows keeps the last input method until somebody presses Win and Space.
            $layout = [Hand]::GetKeyboardLayout([Hand]::GetWindowThreadProcessId([Hand]::GetForegroundWindow(), [IntPtr]::Zero)).ToInt64() -band 0xFFFF
            if ($layout -eq 0x411) { break }; Press @(0x5B, 0x20); Start-Sleep 2
        }
        Is "$place, Windows writes Japanese" ('{0:x}' -f $layout) '411'; Is "$place, Sennit is in front" ([Hand]::GetForegroundWindow() -eq $window) 'True'
        Press @(0x11, 0x4C); Start-Sleep 1; Press @($on); Start-Sleep 1; $was = Invoke-Script -Chrome $where
        Send-Word 'nihongo'; Is "$place, typed" (Invoke-Script -Chrome $value) $hiragana; Save-Screen "japanese-$place"
        Press @($space); Start-Sleep 1; Is "$place, Space changes it to a word" (Invoke-Script -Chrome $value) $word; Save-Screen "japanese-$place-word"
        Press @($enter); Start-Sleep 1; Is "$place, Enter takes the word" (Invoke-Script -Chrome $value) $word; Is "$place, and goes nowhere" (Invoke-Script -Chrome $where) $was
        Is "$place, the address still has the keyboard" (Invoke-Script -Chrome 'return `${gURLBar.focused}`;') 'true'
        Send-Word 'nihongo'; Press @($escape); Start-Sleep -Milliseconds 700; Is "$place, the first Escape is for the word, and the address stays open" (Invoke-Script -Chrome 'return `${gURLBar.focused}`;') 'true'
        Press @($escape); Press @($escape); Start-Sleep 1
        Invoke-Script -Chrome 'if (document.getElementById("sennit-home").hidden) BrowserCommands.home(); await new Promise(r => setTimeout(r, 900)); document.querySelector("#sennit-home textarea").focus(); return "";' | Out-Null; Start-Sleep 1
        Press @($on); Start-Sleep -Milliseconds 500; Send-Word 'nihongo'; Press @($space); Start-Sleep -Milliseconds 700; Press @($enter); Start-Sleep 3
        Is "$place, a note is saved as it was typed" (Invoke-Script -Chrome 'return (await gSennit.library.store.list("note")).map(n => n.text).join("|");') $word
        Save-Screen "japanese-$place-note"; Stop-Browser
    }
} catch { $failed++; "FAIL $_" } finally {
    Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force
    $list = Get-WinUserLanguageList; @($list) | Where-Object LanguageTag -notin $before | ForEach-Object { $list.Remove($_) | Out-Null }; Set-WinUserLanguageList $list -Force; Start-Sleep 2; Remove-Item "$folder-*" -Recurse -Force -ErrorAction SilentlyContinue
}
"languages: $((Get-WinUserLanguageList).LanguageTag -join ', ')"; "$failed failed"
if ($failed) { exit 1 }
