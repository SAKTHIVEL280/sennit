# ENG-06: Windows shows a scheduled alert while Sennit is open and while it is closed, and never after canceling or
# with notifications off. Run eng-01.ps1 first. Takes about eight minutes. A sleeping PC has to be tried on a real one.
. \\host.lan\Data\sennit\browser.ps1
$failed = 0
function Check([string]$What, $Found, $Wanted) {
    if ("$Found" -ceq "$Wanted") { "ok   $What = $Found" } else { "FAIL $What = $Found, wanted $Wanted"; $script:failed++ }
}
$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = New-PSDrive HKCR Registry HKEY_CLASSES_ROOT
$exe, $folder = "$env:ProgramFiles\Sennit\sennit.exe", "$env:TEMP\eng-06-$(Get-Random)"
$app = (Get-ChildItem 'HKCR:\AppUserModelId' | Where-Object { $_.PSChildName -like 'SennitToast-*' -and "$($_.GetValue('IconUri'))".StartsWith((Split-Path $exe)) }).PSChildName
"Windows knows the app as $app"
$setting = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Notifications\Settings\$app"
# Windows Settings tells this service about a change. A script has to start it again.
function Update-Windows { Get-Service 'WpnUserService_*' | Restart-Service -Force; Start-Sleep 4 }
function Set-Alerts([int]$On) {
    if (-not (Test-Path $setting)) { New-Item $setting -Force | Out-Null }
    Set-ItemProperty $setting Enabled $On -Type DWord
    Update-Windows
}
Set-Alerts 1
$history = [Windows.UI.Notifications.ToastNotificationManager]::History
function Get-Shown { (@($history.GetHistory($app)) | ForEach-Object Tag | Sort-Object) -join ' ' }
function Use-Alerts([string]$Script) { Invoke-Script -Chrome "const alerts = Cc['@sennit/alerts;1'].getService(Ci.nsISennitAlerts); $Script" }
function Add-Alert([string]$Tag, [int]$Seconds) { Use-Alerts "alerts.schedule('$Tag', 'Reminder', Date.now() + $Seconds * 1000); return 1" | Out-Null }
$waiting = 'return alerts.waiting().sort().join(" ")'
$history.Clear($app)

# The copy of eng-01.ps1 never shows an alert, so Windows has no setting for it.
$allowed = 'try { return alerts.allowed } catch (e) { return e.name }'
Start-Browser 'C:\Sennit-test\browser\sennit.exe' "$folder-new" | Out-Null
Check 'Windows allows alerts before the first one' (Use-Alerts $allowed) 'True'
Stop-Browser

Start-Browser $exe $folder | Out-Null
foreach ($old in (Use-Alerts $waiting) -split ' ' -ne '') { Use-Alerts "return alerts.cancel('$old')" | Out-Null }
Add-Alert 'open' 120; Add-Alert 'canceled' 120; Add-Alert 'moved' 900; Add-Alert 'moved' 120
Check 'waiting in Windows, one per tag' (Use-Alerts $waiting) 'canceled moved open'
Check 'cancel' (Use-Alerts 'return alerts.cancel("canceled")') 'True'
Check 'cancel again' (Use-Alerts 'return alerts.cancel("canceled")') 'False'
$refused = 'try { alerts.schedule(TAG, "Reminder", Date.now() + WHEN); return "accepted" } catch (e) { return "refused" }'
Check 'a time in the past' (Use-Alerts $refused.Replace('TAG', '"past"').Replace('WHEN', '-1000')) 'refused'
Check 'a tag that is too long' (Use-Alerts $refused.Replace('TAG', '"x".repeat(65)').Replace('WHEN', '60000')) 'refused'
Start-Sleep 100
Check 'nothing shown early' (Get-Shown) ''
foreach ($try in 1..60) { if (Get-Shown) { break }; Start-Sleep 1 }
Save-Screen 'eng-06-open'
Start-Sleep 30
Check 'shown while open' (Get-Shown) 'moved open'
Check 'still waiting' (Use-Alerts $waiting) ''
Check 'Windows allows alerts after the first one' (Use-Alerts $allowed) 'True'

$history.Clear($app)
Add-Alert 'closed' 120; Add-Alert 'closed-canceled' 120
Use-Alerts 'return alerts.cancel("closed-canceled")' | Out-Null
Stop-Browser
Check 'the browser is closed' @(Get-Process sennit -ErrorAction SilentlyContinue).Count 0
foreach ($try in 1..150) { if (Get-Shown) { break }; Start-Sleep 1 }
Save-Screen 'eng-06-closed'
Start-Sleep 20
Check 'shown while closed' (Get-Shown) 'closed'

$history.Clear($app)
Set-Alerts 0
Start-Browser $exe $folder | Out-Null
Check 'Windows allows alerts when they are turned off' (Use-Alerts $allowed) 'False'
"scheduling while off: $(Use-Alerts $refused.Replace('TAG', '"off"').Replace('WHEN', '60000'))"
Start-Sleep 90
Check 'shown while turned off' (Get-Shown) ''
Set-Alerts 1
Stop-Browser
"$failed failed"
if ($failed) { exit 1 }
