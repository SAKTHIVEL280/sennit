# DLY-11: a crash of a page and one of the whole browser. Each is recorded on this PC, the window after it says so and shows what
# is in the report, and nothing asks the network for anything. Firefox has two addresses that crash on purpose.
. \\host.lan\Data\sennit\browser.ps1
$failed = 0
function Check([string]$What, $Found, $Wanted) {
    if ("$Found" -ceq "$Wanted") { "ok   $What" } else { "FAIL $What`n     found:  $Found`n     wanted: $Wanted"; $script:failed++ }
}
$exe, $profile, $reports = "$env:ProgramFiles\Sennit\sennit.exe", "C:\Sennit-test\crash-$(Get-Random)", "$env:APPDATA\Sennit\Crash Reports"
function Get-Reports { @(Get-ChildItem "$reports\pending" -Filter *.dmp -ErrorAction SilentlyContinue) }
$log = 'Microsoft-Windows-DNS-Client/Operational'
wevtutil set-log $log /enabled:true /quiet:true; wevtutil clear-log $log; ipconfig /flushdns | Out-Null
$before = (Get-Reports).Count

Start-Browser $exe $profile | Out-Null
# A word in a note, a task and a tab. No report may name it, see docs/engineering/leaks.md.
Invoke-Script 'const word = ["zebra", "quartz"].join(""), { store } = gSennit.library; await store.add("note", { text: `${word} note` }); await store.add("task", { title: `${word} task` }); gBrowser.addTrustedTab(`data:text/html,<title>${word}</title>`); return "";' -Chrome | Out-Null
Invoke-Script 'gBrowser.selectedTab = gBrowser.addTrustedTab("about:crashcontent"); await new Promise(r => setTimeout(r, 12000)); return "";' -Chrome | Out-Null
Save-Screen 'crash-page'
Check 'the crash of a page is recorded' (Get-Reports).Count ($before + 1)
Check 'its page offers nothing to send' (Invoke-Script 'const d = gBrowser.selectedBrowser.contentDocument, seen = [...d.querySelectorAll("button, input, label, a")].filter(e => { const b = e.getBoundingClientRect(); return b.width * b.height > 0; }).map(e => e.textContent.trim()).join(" | "); return `${/send|submit|report/i.test(seen)}`;' -Chrome) 'false'
Check 'no window of the crash program' @(Get-Process crashreporter -ErrorAction SilentlyContinue | Where-Object MainWindowTitle).Count 0
Invoke-Script 'await gSennit.crashReports.open(); await new Promise(r => setTimeout(r, 800)); return "";' -Chrome | Out-Null
Save-Screen 'crash-list'
Check 'Sennit lists it' (Invoke-Script 'return `${[...document.querySelectorAll("#sennit-sheet li .cut")].some(e => e.textContent == "A page")}`;' -Chrome) 'true'
Invoke-Script 'gSennit.spaces.closeForm(); return "";' -Chrome | Out-Null

# The whole browser. The test interface ends with it.
try { Invoke-Script 'setTimeout(() => openTrustedLinkIn("about:crashparent", "current"), 300); return "";' -Chrome | Out-Null } catch { }
Start-Sleep 12
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$all = [Windows.Automation.Condition]::TrueCondition
$program = Get-Process crashreporter -ErrorAction SilentlyContinue | Select-Object -First 1
$ids = @($program.Id)
function Get-Parts { @([Windows.Automation.AutomationElement]::RootElement.FindAll('Children', $all) | Where-Object { $_.Current.ProcessId -eq $program.Id } | ForEach-Object { $_; $_.FindAll('Descendants', $all) }) }
function Push-Button([string]$Name) { $button = Get-Parts | Where-Object { $_.Current.Name -eq $Name -and $_.Current.ControlType -eq [Windows.Automation.ControlType]::Button } | Select-Object -First 1; if (-not $button) { throw "No button $Name" }; $button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke() }
Save-Screen 'crash-browser'
$words = @(Get-Parts | ForEach-Object { $_.Current.Name }) -join ' | '
"--- the window says: $words"
Check 'the window says what happened' ($words -match 'Sennit had a problem and closed' -and $words -match 'Nothing was sent') 'True'
Check 'it names nobody else and offers no sending' ($words -match 'Mozilla|Firefox|Send|Submit') 'False'
Check 'the crash of the browser is recorded' (Get-Reports).Count ($before + 2)
try { Push-Button 'What is in the report'; Start-Sleep 3; Save-Screen 'crash-inside'; Push-Button 'OK'; Start-Sleep 1 } catch { Check 'the report can be read' "$_" '' }
try { Push-Button 'Start Sennit again' } catch { Check 'it can start again' "$_" '' }
Start-Sleep 20
Save-Screen 'crash-again'
Check 'Sennit is open again' ([bool](Get-Process sennit -ErrorAction SilentlyContinue | Where-Object MainWindowTitle)) 'True'
Check 'the window is gone' ([bool](Get-Process -Id $program.Id -ErrorAction SilentlyContinue)) 'False'
Check 'the report stays' (Get-Reports).Count ($before + 2)
$new = @(Get-Reports | Sort-Object LastWriteTime | Select-Object -Last 2)
Check 'no report names a word of a note, a task or a tab' (@($new | Where-Object { [IO.File]::ReadAllText([IO.Path]::ChangeExtension($_.FullName, 'extra')) -match 'zebraquartz' }).Count) 0
"--- pictures of the memory with the word in them: $(@($new | Where-Object { $bytes = [IO.File]::ReadAllBytes($_.FullName); [Text.Encoding]::GetEncoding(28591).GetString($bytes) -match 'zebraquartz|z\0e\0b\0r\0a\0q\0u' }).Count) of $($new.Count)"

# What the crash program and Sennit asked for.
$names = @(Get-WinEvent -FilterHashtable @{ LogName = $log; Id = 3006 } -ErrorAction SilentlyContinue | Where-Object { [int]$_.ProcessId -in $ids } | ForEach-Object { $_.Properties[0].Value } | Sort-Object -Unique)
Check 'the crash program asked the network for nothing' ($names -join ', ') ''
$wide = @(Get-WinEvent -FilterHashtable @{ LogName = $log; Id = 3006 } -ErrorAction SilentlyContinue | ForEach-Object { $_.Properties[0].Value } | Where-Object { $_ -match 'crash|telemetry|incoming' } | Sort-Object -Unique)
Check 'and nothing on this PC asked for a place for reports' ($wide -join ', ') ''
wevtutil set-log $log /enabled:false /quiet:true
Get-Process sennit, crashreporter -ErrorAction SilentlyContinue | Stop-Process -Force
"$failed failed"
if ($failed) { exit 1 }
