# DLY-09: installing Sennit changes no default app, and removing it leaves nothing behind except what the person made in it.
# It removes the installed Sennit, installs and starts it as a new one, removes it again, and puts it back at the end.
. \\host.lan\Data\sennit\browser.ps1
$failed = 0
function Check([string]$What, $Found, $Wanted) {
    if ("$Found" -ceq "$Wanted") { "ok   $What" } else { "FAIL $What`n     found:  $Found`n     wanted: $Wanted"; $script:failed++ }
}
$setup, $remove, $exe = "$env:TEMP\installer.exe", "$env:ProgramFiles\Sennit\uninstall\helper.exe", "$env:ProgramFiles\Sennit\sennit.exe"
$own = "$env:APPDATA\Sennit", "$env:LOCALAPPDATA\Sennit"

# What opens links, pages and PDF files, as Windows keeps the person's choice.
function Get-Defaults {
    $ids = foreach ($kind in 'http', 'https', 'mailto') { "$kind=" + (Get-ItemProperty "HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\$kind\UserChoice" -ErrorAction SilentlyContinue).ProgId }
    $ids += foreach ($kind in '.htm', '.html', '.pdf', '.svg', '.webp') { "$kind=" + (Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\$kind\UserChoice" -ErrorAction SilentlyContinue).ProgId }
    $ids -join '; '
}

# Every place that carries the name, apart from the person's own data and the lists in which Windows notes what ever ran.
function Get-Traces {
    $notes = 'MuiCache|\\RADAR\\|BagMRU|\\Bags\\|UserAssist|\\bam\\|AppCompatFlags|FeatureUsage|RecentDocs|RecentApps|Search\\|\\Notifications\\|CloudStore|SessionInfo|TypedPaths|Prefetcher|JumplistData|\\Diagnostics|\\Tracing\\|Installer\\UserData|AppModel|Schedule\\TaskCache|DiagTrack|CapabilityAccessManager|WindowsSelfHost|Explorer\\StartupApproved|Windows Error Reporting|\\AppHost\\|\\DefaultSecurityUtility|Explorer\\FileExts\\\.[a-z]+\\OpenWithList'
    foreach ($root in 'HKLM\Software', 'HKCU\Software', 'HKLM\SYSTEM\CurrentControlSet\Services') {
        $key = ''
        foreach ($line in reg.exe query $root /s /f sennit 2>$null) {
            if ($line -match '^HKEY_') { $key = $line; if ($line -match 'sennit' -and $line -notmatch $notes) { "key   $line" } }
            elseif ($line -match 'sennit' -and $key -notmatch $notes) { "value $key :: $($line.Trim())" }
        }
    }
    foreach ($place in $env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:ProgramData, "$env:APPDATA\Microsoft\Windows\Start Menu", "$env:APPDATA\Microsoft\Internet Explorer\Quick Launch", "$env:PUBLIC\Desktop", "$env:USERPROFILE\Desktop") {
        Get-ChildItem $place -Recurse -Force -Filter '*sennit*' -ErrorAction SilentlyContinue | Where-Object FullName -notmatch 'Windows Defender|\\WER\\' | ForEach-Object { "file  $($_.FullName)" }
    }
    Get-ScheduledTask -ErrorAction SilentlyContinue | Where-Object { "$($_.TaskPath)$($_.TaskName)" -match 'sennit' } | ForEach-Object { "task  $($_.TaskPath)$($_.TaskName)" }
    Get-NetFirewallRule -ErrorAction SilentlyContinue | Where-Object DisplayName -match 'sennit' | ForEach-Object { "wall  $($_.DisplayName)" }
}
function Remove-Sennit { if (Test-Path $remove) { $run = Start-Process $remove '/S' -PassThru -Wait; Start-Sleep 10; $run.ExitCode } else { 'not there' } }

Copy-Item "$share\installer.exe" $setup -Force
# As with a Sennit from before the end of December 2026, whose shortcuts are noted where this one does not look: they stay, and the new one has to take them along.
Remove-Item "$env:ProgramFiles\Sennit\uninstall\shortcuts_log.ini" -Force -ErrorAction SilentlyContinue
"removing the one that is there: $(Remove-Sennit)"
$old = @(Get-Traces)
"--- traces before the new one, most of older tests in C:\Sennit-test: $($old.Count)"
$defaults = Get-Defaults
"--- defaults: $defaults"
$kept = @($own | Where-Object { Test-Path $_ })

$run = Start-Process $setup '/S' -PassThru -Wait
Check 'installer exit code' $run.ExitCode 0
Check 'installing changes no default app' (Get-Defaults) $defaults
Start-Process $exe; Start-Sleep 25
Save-Screen 'clean-uninstall-first'
Get-Process sennit | Where-Object MainWindowHandle -ne 0 | ForEach-Object { $_.CloseMainWindow() | Out-Null }; Start-Sleep 8
Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force
Check 'the first start changes no default app' (Get-Defaults) $defaults
"--- made by installing and one start: $(@(Get-Traces | Where-Object { $_ -notin $old }).Count)"

$about = (Get-ItemProperty 'HKLM:\Software\Clients\StartMenuInternet\Sennit-*\Capabilities').ApplicationDescription
Check 'Windows describes Sennit in its own words' ($about -match 'keeps every project in a Space') 'True'
# The window of the uninstaller as a person sees it: it offers no refresh, which would start with an empty profile. Firefox offers one only for its own folder (common.nsh, FindInstallSpecificProfile).
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Start-Process $remove; Start-Sleep 8
Save-Screen 'clean-uninstall-window'
$all = [Windows.Automation.Condition]::TrueCondition
$window = [Windows.Automation.AutomationElement]::RootElement.FindAll('Children', $all) | Where-Object { $_.Current.Name -match 'Sennit.*Uninstall|Uninstall.*Sennit' } | Select-Object -First 1
$words = @(if ($window) { $window.FindAll('Descendants', $all) | ForEach-Object { $_.Current.Name } }) -join ' | '
"--- the uninstaller says: $words"
Check 'the uninstaller is open' ([bool]$words) 'True'
Check 'the uninstaller offers no refresh' ($words -match 'Refresh') 'False'
if ($window) { Stop-Process -Id $window.Current.ProcessId -Force; Start-Sleep 2 }

Check 'uninstaller exit code' (Remove-Sennit) 0
# An earlier removal leaves the same things, so nothing is taken for old here. These few small notes stay, and open nothing.
$known = 'Classes\\CLSID\\\{1814CEEB|Software\\(WOW6432Node\\)?Mozilla\\Sennit(\\(TaskBarIDs|Launcher|DllPrefetchExperiment|PreXULSkeletonUISettings))?( ::|$)|PushNotifications\\Backup|Windows Script\\Settings|_shortcuts\.ini$|Programs\\Sennit Web Apps$'
$left = @(Get-Traces | Where-Object { $_ -notmatch 'C:\\Sennit-test|RunMRU' })
"--- small notes that stay"; $left | Where-Object { $_ -match $known }
Check 'nothing else left' (@($left | Where-Object { $_ -notmatch $known }) -join "`n             ") ''
Check 'the program folder is gone' (Test-Path "$env:ProgramFiles\Sennit") 'False'
Check 'defaults after removing' (Get-Defaults) $defaults
"--- the person's own data stays: $(@($own | Where-Object { Test-Path $_ }) -join ', ')  (before: $($kept -join ', '))"

$run = Start-Process $setup '/S' -PassThru -Wait
Check 'it is back for the next test' "$($run.ExitCode) $(Test-Path $exe)" '0 True'
"$failed failed"
if ($failed) { exit 1 }
