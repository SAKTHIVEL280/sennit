# ENG-02: Sennit beside an installed Firefox. Each keeps its own profile, taskbar identity and default-app entry,
# nothing is reported to Mozilla, and removing Sennit leaves Firefox as it was. Put stock Firefox in the share as firefox.exe.
. \\host.lan\Data\sennit\browser.ps1
$failed = 0
function Check([string]$What, $Found, $Wanted) {
    if ("$Found" -ceq "$Wanted") { "ok   $What = $Found" } else { "FAIL $What = $Found, wanted $Wanted"; $script:failed++ }
}
function Install([string]$File, [string]$Name) {
    Copy-Item "$share\$File" "$env:TEMP\$File" -Force
    $run = Start-Process "$env:TEMP\$File" '/S' -PassThru -Wait
    Check "$Name installer exit code" $run.ExitCode 0
    if ($run.ExitCode) { throw "$Name did not install." }
}
# Entries under Installed apps, Default apps and the taskbar, as Windows keeps them.
function Get-Entries([string]$Name) {
    $apps = Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue | Where-Object DisplayName -like "*$Name*"
    foreach ($app in $apps) { "installed app: $($app.DisplayName) | $($app.DisplayVersion) | $($app.Publisher) | $($app.URLInfoAbout)" }
    foreach ($hive in 'HKLM', 'HKCU') {
        $list = Get-Item "${hive}:\Software\RegisteredApplications" -ErrorAction SilentlyContinue
        if ($list) { $list.Property | Where-Object { $_ -like "$Name*" } | ForEach-Object {
            $about = Get-ItemProperty "${hive}:\$($list.GetValue($_))" -ErrorAction SilentlyContinue
            "default app: $_ | $($about.ApplicationName) | $($about.ApplicationDescription)" } }
        $ids = Get-Item "${hive}:\Software\Mozilla\$Name\TaskBarIDs" -ErrorAction SilentlyContinue
        if ($ids) { $ids.Property | ForEach-Object { "taskbar: $_ | $($ids.GetValue($_))" } }
    }
    Get-ChildItem "$env:ProgramData\Microsoft\Windows\Start Menu\Programs", "$env:APPDATA\Microsoft\Windows\Start Menu\Programs", "$env:PUBLIC\Desktop", "$env:USERPROFILE\Desktop" -Recurse -Filter "*$Name*.lnk" -ErrorAction SilentlyContinue | ForEach-Object { "shortcut: $($_.FullName)" }
}

# The first start makes the browser's own profile. Its first windows are looked at in a picture.
function New-DefaultProfile([string]$Exe, [string]$Profiles) {
    $name = [IO.Path]::GetFileNameWithoutExtension($Exe)
    Start-Process $Exe; Start-Sleep 20
    Save-Screen "eng-02-first-$name"
    Get-Process $name | Where-Object MainWindowHandle -ne 0 | ForEach-Object { $_.CloseMainWindow() | Out-Null }; Start-Sleep 6
    Get-Process $name -ErrorAction SilentlyContinue | Stop-Process -Force
    Get-ChildItem $Profiles -Directory | ForEach-Object { Set-Honest $_.FullName }
}

$firefox, $sennit = "$env:ProgramFiles\Mozilla Firefox\firefox.exe", "$env:ProgramFiles\Sennit\sennit.exe"
$read = 'return Services.prefs.getStringPref("test.marker", "none") + " | " + PathUtils.profileDir'

# The installer updates a Sennit it finds, and eng-01.ps1 leaves one in its own folder.
$old = 'C:\Sennit-test\browser\uninstall\helper.exe'
if (Test-Path $old) { Start-Process $old '/S' -Wait; Start-Sleep 8 }

Install 'firefox.exe' 'Firefox'
New-DefaultProfile $firefox "$env:APPDATA\Mozilla\Firefox\Profiles"
Start-Browser $firefox | Out-Null
Invoke-Script -Chrome 'Services.prefs.setStringPref("test.marker", "firefox"); Services.prefs.savePrefFile(null); return 1' | Out-Null
$before = Invoke-Script -Chrome $read
Stop-Browser
$entries = Get-Entries 'Firefox'
"--- Firefox before Sennit: $before"; $entries

Install 'installer.exe' 'Sennit'
"--- Sennit"; Get-Entries 'Sennit'
Check 'Firefox entries unchanged' ((Get-Entries 'Firefox') -join "`n") ($entries -join "`n")

# Both open at once, each started like a person would.
(New-Object -ComObject Shell.Application).MinimizeAll() # so the test runner's window covers nothing in the pictures
New-DefaultProfile $sennit "$env:APPDATA\Sennit\Profiles"
Start-Process $firefox 'https://example.com'
Start-Sleep 8
$about = Start-Browser $sennit
"$($about.browserName) $($about.browserVersion), build $($about.'moz:buildID')"
$mine = Invoke-Script -Chrome $read
Check 'marker in Sennit' ($mine -split ' \| ')[0] 'none'
Check 'Sennit profile is in its own folder' ($mine -like "*\AppData\Roaming\Sennit\Profiles\*") 'True'
Open-Page 'https://example.com'
Check 'user agent' (Invoke-Script 'return navigator.userAgent') 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:153.0) Gecko/20100101 Firefox/153.0'
$state = Invoke-Script -Chrome @'
const { AppConstants } = ChromeUtils.importESModule("resource://gre/modules/AppConstants.sys.mjs");
const on = name => Services.prefs.getBoolPref(name, false);
return JSON.stringify({
  name: Services.appinfo.name, vendor: Services.appinfo.vendor, title: document.title,
  reporting: [AppConstants.MOZ_TELEMETRY_REPORTING, AppConstants.MOZ_DATA_REPORTING, AppConstants.MOZ_NORMANDY, AppConstants.MOZ_CRASHREPORTER, AppConstants.MOZ_UPDATER].join(),
  on: ["datareporting.healthreport.uploadEnabled", "app.normandy.enabled", "app.shield.optoutstudies.enabled",
    "browser.topsites.contile.enabled", "browser.newtabpage.activity-stream.showSponsored", "browser.newtabpage.activity-stream.showSponsoredTopSites",
    "browser.urlbar.quicksuggest.enabled", "browser.urlbar.suggest.quicksuggest.sponsored", "identity.fxaccounts.enabled"].filter(on),
});
'@
$state
$state = $state | ConvertFrom-Json
Check 'application name' $state.name 'Sennit'
Check 'reports, studies, crash reports and updater in the build' $state.reporting 'false,false,false,false,false'
Check 'settings that should be off but are on' $state.on.Count 0
Get-Process firefox, sennit -ErrorAction SilentlyContinue | Where-Object MainWindowTitle | ForEach-Object { "window: $($_.ProcessName) | $($_.MainWindowTitle) | $($_.Description) | $($_.Company)" }
Save-Screen 'eng-02-both'
Get-Process firefox | Where-Object MainWindowHandle -ne 0 | ForEach-Object { $_.CloseMainWindow() | Out-Null }; Start-Sleep 4
Get-Process firefox -ErrorAction SilentlyContinue | Stop-Process -Force
Invoke-Script -Chrome 'window.openAboutDialog(); await new Promise(r => setTimeout(r, 2500)); return 1' | Out-Null
Save-Screen 'eng-02-about'
Stop-Browser

# Removing Sennit
$run = Start-Process "$env:ProgramFiles\Sennit\uninstall\helper.exe" '/S' -PassThru -Wait
Start-Sleep 8
Check 'uninstaller exit code' $run.ExitCode 0
Check 'Sennit program left' (Test-Path $sennit) 'False'
Check 'Sennit entries left' (@(Get-Entries 'Sennit') -join '; ') ''
Check 'Firefox entries unchanged after removing Sennit' ((Get-Entries 'Firefox') -join "`n") ($entries -join "`n")
Start-Browser $firefox | Out-Null
Check 'Firefox profile after removing Sennit' (Invoke-Script -Chrome $read) $before
Open-Page 'https://example.com'
Check 'Firefox still opens a page' (Invoke-Script 'return document.title') 'Example Domain'
Stop-Browser
"$failed failed"
if ($failed) { exit 1 }
