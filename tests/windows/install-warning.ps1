# DLY-09: what Windows says when a person opens the unsigned installer after downloading it. Pictures for the page that tells testers in advance.
# The file gets the mark that a browser gives a download, and is opened through Explorer as with a double click. Nothing is installed.
. \\host.lan\Data\sennit\browser.ps1
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$all = [Windows.Automation.Condition]::TrueCondition
$file = "$env:USERPROFILE\Downloads\sennit-setup.exe"
Copy-Item "$share\installer.exe" $file -Force
Set-Content $file -Stream Zone.Identifier -Value "[ZoneTransfer]`r`nZoneId=3`r`nHostUrl=https://example.org/sennit-setup.exe"
"signature: $((Get-AuthenticodeSignature $file).Status)"
$before = @(Get-Process | ForEach-Object Id)
function Show-New([string]$When) {
    foreach ($process in Get-Process | Where-Object { $_.Id -notin $before }) { "$When  new program: $($process.ProcessName) '$($process.MainWindowTitle)'" }
    foreach ($window in [Windows.Automation.AutomationElement]::RootElement.FindAll('Children', $all)) {
        if ($window.Current.ProcessId -in $before -and $window.Current.Name -notmatch 'SmartScreen|protected|Security') { continue }
        "$When  window '$($window.Current.Name)': " + (@($window.FindAll('Descendants', $all) | ForEach-Object { $_.Current.Name } | Where-Object { $_ }) -join ' | ')
    }
}
Start-Process explorer.exe "`"$file`""; Start-Sleep 12
Show-New 'opened'; Save-Screen 'install-warning'
$more = foreach ($window in [Windows.Automation.AutomationElement]::RootElement.FindAll('Children', $all)) { $window.FindAll('Descendants', $all) | Where-Object { $_.Current.Name -match '^More info' } }
if ($more) {
    try { ($more | Select-Object -First 1).GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke() } catch { "More info: $_" }
    Start-Sleep 3; Show-New 'more'; Save-Screen 'install-warning-more'
}
Get-Process | Where-Object { $_.Id -notin $before -and $_.ProcessName -match 'smartscreen|sennit-setup|setup|consent' } | Stop-Process -Force -ErrorAction SilentlyContinue
Remove-Item $file -Force -ErrorAction SilentlyContinue
"left in Downloads: $(Test-Path $file)"
