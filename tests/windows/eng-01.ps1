# ENG-01: the installed build starts, reports its version and opens ten sites.
. \\host.lan\Data\sennit\browser.ps1
$installer = "$env:TEMP\installer.exe"
Copy-Item "$share\installer.exe" $installer -Force
$folder = 'C:\Sennit-test\browser'
$run = Start-Process $installer "/S /InstallDirectoryPath=$folder" -PassThru -Wait
"installer exit code $($run.ExitCode)"
if ($run.ExitCode) { throw 'The installer failed, so anything in the folder is an older build.' }
$exe = (Get-ChildItem $folder -Filter *.exe | Where-Object Name -in 'firefox.exe', 'sennit.exe').FullName
$about = Start-Browser $exe "$env:TEMP\eng-01-$(Get-Random)"
"started $exe"
"$($about.browserName) $($about.browserVersion), build $($about.'moz:buildID')"
$written = (Select-String '^BuildID=(.*)' "$folder\application.ini").Matches[0].Groups[1].Value
if ($written -ne $about.'moz:buildID') { throw "application.ini says build $written, so the parts of this build do not match." }
$sites = 'https://example.com', 'https://en.wikipedia.org/wiki/Sennit', 'https://www.bbc.com', 'https://github.com',
    'https://www.youtube.com', 'https://duckduckgo.com', 'https://www.w3.org', 'https://www.openstreetmap.org',
    'https://archive.org', 'https://developer.mozilla.org'
$opened = 0
foreach ($site in $sites) {
    try {
        Open-Page $site
        $page = Invoke-Script 'return [document.title, document.body.innerText.length, location.protocol].join(" | ")'
        "ok   $site  $page"
        $opened++
    } catch { "FAIL $site  $_" }
    if ($site -match 'wikipedia|openstreetmap') { Start-Sleep 2; Save-Screen "eng-01-$opened" }
}
"$opened of $($sites.Count) sites opened"
Stop-Browser
if ($opened -ne $sites.Count) { exit 1 }
