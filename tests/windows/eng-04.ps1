# ENG-04: full uBlock Origin does every operation of the extension test (docs/privacy.md) in Sennit and in stock Firefox.
# Put the official package in the share as ublock.xpi. The test pages are served from this PC to made-up *.localhost names.
. \\host.lan\Data\sennit\browser.ps1
Copy-Item "$share\ublock.xpi" "$env:TEMP\ublock.xpi" -Force
$id = 'uBlock0@raymondhill.net'
$server = Start-Server {
    $listener = [Net.HttpListener]::new(); $listener.Prefixes.Add('http://+:8124/'); $listener.Start(); $version = 1
    while ($true) {
        $context = $listener.GetContext(); $reply = $context.Response; $path = $context.Request.Url.AbsolutePath; $type = 'text/html'
        $body = switch -Wildcard ($path) {
            '/ran.js' { $type = 'text/javascript'; "window.ran = (window.ran || []).concat(document.currentScript.dataset.name);" }
            '/list.txt' { $type = 'text/plain'; "! Title: Test list`n! Expires: 1 day`nnews.localhost##.list-v$version`n" }
            '/new-list' { $version = 2; 'changed' }
            '/old-list' { $version = 1; 'changed' }
            default { '<!doctype html><title>news</title><h1>News</h1><p class="sponsor">sponsor</p><p class="list-v1">one</p><p class="list-v2">two</p><p id="picked" class="picked-box" style="position:absolute;left:0;top:300px;width:300px;height:80px;margin:0;background:#ccc">pick me</p>
<script src="http://ads.localhost:8124/ran.js" data-name="ads"></script><script src="http://cdn.localhost:8124/ran.js" data-name="cdn"></script>
<script src="https://static.criteo.net/js/ld/ld.js" onload="window.real=`loaded`" onerror="window.real=`stopped`"></script>' }
        }
        $bytes = [Text.Encoding]::UTF8.GetBytes($body); $reply.ContentType = $type; $reply.Headers.Add('Cache-Control', 'no-store')
        try { $reply.OutputStream.Write($bytes, 0, $bytes.Length); $reply.Close() } catch { }
    }
}
$news = 'http://news.localhost:8124/'
$results = [ordered]@{}
function Check([string]$What, $Found, $Wanted) {
    $good = "$Found" -ceq "$Wanted"
    if (-not $results[$What]) { $results[$What] = @() }
    $results[$What] += if ($good) { 'pass' } else { 'FAIL' }
    if ($good) { "ok   $What" } else { "FAIL $What = $Found, wanted $Wanted" }
}
function New-Tab([string]$Url, [string]$Type = 'tab') {
    $tab = (Send-Command 'WebDriver:NewWindow' @{ type = $Type; focus = $true }).handle
    Send-Command 'WebDriver:SwitchToWindow' @{ handle = $tab; focus = $true } | Out-Null
    Open-Page $Url
    $tab
}
function Use-Tab([string]$Handle) { Send-Command 'WebDriver:SwitchToWindow' @{ handle = $Handle; focus = $true } | Out-Null }
# What the news page shows now: scripts that ran, then the paragraphs still visible.
function Read-News { Open-Page $news; Start-Sleep 2; Invoke-Script 'const seen = q => { const e = document.querySelector(q); return !!e && getComputedStyle(e).display != "none"; }; return [(window.ran || []).join("+") || "none", ...[".sponsor", ".list-v1", ".list-v2", ".picked-box"].filter(seen)].join(" ")' }
# Sends the message uBlock Origin's own pages send.
function Send-Ublock([string]$Channel, [string]$Message) { Use-Tab $control; Invoke-Script "return JSON.stringify(await vAPI.messaging.send('$Channel', $Message) ?? null)" }
function Wait-Ready { foreach ($try in 1..60) { if ((Send-Ublock 'default' '{ what: "readyToFilter" }') -eq 'true') { return }; Start-Sleep 1 }; throw 'uBlock Origin never became ready.' }
function Open-Control { $uuid = Invoke-Script -Chrome "return WebExtensionPolicy.getByID('$id').mozExtensionHostname"; $script:base = "moz-extension://$uuid"; $script:control = New-Tab "$base/dashboard.html" }

function Test-Ublock([string]$Exe) {
    $folder = "$env:TEMP\eng-04-$(Get-Random)"
    # Stock Firefox asks new people to accept its terms, and no tab can be changed while it asks. Sennit never asks.
    New-Item -ItemType Directory -Force $folder | Out-Null
    Set-Content "$folder\prefs.js" 'user_pref("termsofuse.bypassNotification", true);' -Encoding ascii
    $about = Start-Browser $Exe $folder
    "=== $Exe, $($about.browserVersion), build $($about.'moz:buildID')"
    $page = New-Tab $news
    Check 'control: everything shows without the extension' (Read-News) 'ads+cdn .sponsor .list-v1 .list-v2 .picked-box'
    $real = Invoke-Script 'return window.real'
    Send-Command 'Addon:Install' @{ path = "$env:TEMP\ublock.xpi"; temporary = $false } | Out-Null
    Invoke-Script -Chrome "const a = await AddonManager.getAddonByID('$id'); return [a.name, a.version, 'signed ' + a.signedState, 'active ' + a.isActive, 'updates ' + a.applyBackgroundUpdates].join(', ')"
    Open-Control; Wait-Ready
    foreach ($try in 1..60) { $count = Invoke-Script 'const l = await vAPI.messaging.send("dashboard", { what: "getLists" }); return l.netFilterCount'; if ($count -gt 10000) { break }; Start-Sleep 2 }
    "built-in network rules: $count"
    Use-Tab $page; Read-News | Out-Null
    Check 'standard filtering: a real ad script is stopped' "$real, $(Invoke-Script 'return window.real')" 'loaded, stopped'

    Send-Ublock 'dashboard' '{ what: "writeUserFilters", content: "||ads.localhost^$script\nnews.localhost##.sponsor", enabled: true, trusted: false }' | Out-Null
    Send-Ublock 'default' '{ what: "reloadAllFilters" }' | Out-Null
    Use-Tab $page
    Check 'own network rule and cosmetic rule' (Read-News) 'cdn .list-v1 .list-v2 .picked-box'

    Use-Tab $page; Open-Page "${news}old-list" # The browser tested before this one left the new list behind.
    Send-Ublock 'default' "{ what: 'applyFilterListSelection', toImport: '${news}list.txt' }" | Out-Null
    Send-Ublock 'default' '{ what: "reloadAllFilters" }' | Out-Null; Start-Sleep 3
    Use-Tab $page
    Check 'custom list' (Read-News) 'cdn .list-v2 .picked-box'
    Open-Page "${news}new-list"
    Send-Ublock 'dashboard' "{ what: 'listsUpdateNow', assetKeys: ['${news}list.txt'], preferOrigin: true }" | Out-Null
    Use-Tab $page
    # It applies the new list once every list waiting for an update is done, which takes minutes on a new profile.
    foreach ($try in 1..80) { $found = Read-News; if ($found -like '*.list-v1*') { break }; Start-Sleep 3 }
    Check 'custom list refresh' $found 'cdn .list-v1 .picked-box'

    Use-Tab $control
    $tab = Invoke-Script 'return (await browser.tabs.query({})).find(t => t.url.startsWith("http://news.localhost")).id'
    $logger = New-Tab "$base/logger-ui.html"; Start-Sleep 2
    Use-Tab $page; Read-News | Out-Null
    Use-Tab $logger; Start-Sleep 2
    Check 'logger shows the stopped script' (Invoke-Script 'return document.body.textContent.includes("ads.localhost")') 'True'
    Send-Command 'WebDriver:CloseWindow' | Out-Null; Use-Tab $page

    $popup = New-Tab "$base/popup-fenix.html?tabId=$tab"; Start-Sleep 2
    Invoke-Script 'document.querySelector("#switch").click(); return 1' | Out-Null; Start-Sleep 1
    Use-Tab $page
    Check 'exception for one site, switched off in the popup' (Read-News) 'ads+cdn .sponsor .list-v1 .list-v2 .picked-box'
    Use-Tab $popup; Open-Page "$base/popup-fenix.html?tabId=$tab"; Start-Sleep 2
    Invoke-Script 'document.querySelector("#switch").click(); return 1' | Out-Null; Start-Sleep 1
    Use-Tab $page
    Check 'exception taken back' (Read-News) 'cdn .list-v1 .picked-box'
    Use-Tab $popup; Send-Command 'WebDriver:CloseWindow' | Out-Null; Use-Tab $page

    Send-Ublock 'default' '{ what: "userSettings", name: "advancedUserEnabled", value: true }' | Out-Null
    Send-Ublock 'popupPanel' "{ what: 'toggleFirewallRule', tabId: $tab, srcHostname: 'news.localhost', desHostname: 'cdn.localhost', requestType: '*', action: 1, persist: true }" | Out-Null
    Use-Tab $page
    Check 'dynamic filtering' (Read-News) 'none .list-v1 .picked-box'

    Send-Ublock 'default' "{ what: 'launchElementPicker', tabId: $tab, targetURL: '', zap: false }" | Out-Null
    Use-Tab $page; Start-Sleep 3
    $move = @{ type = 'pointer'; id = 'mouse'; parameters = @{ pointerType = 'mouse' }; actions = @(@{ type = 'pointerMove'; x = 100; y = 330; duration = 100; origin = 'viewport' }, @{ type = 'pause'; duration = 500 }, @{ type = 'pointerDown'; button = 0 }, @{ type = 'pointerUp'; button = 0 }) }
    Send-Command 'WebDriver:PerformActions' @{ actions = @($move) } | Out-Null; Start-Sleep 2
    Save-Screen "eng-04-picker-$([IO.Path]::GetFileNameWithoutExtension($Exe))"
    try {
        Send-Command 'WebDriver:SwitchToFrame' @{ id = 0 } | Out-Null
        Invoke-Script 'document.querySelector("#create").click(); return 1' | Out-Null
    } catch { "picker frame: $_" }
    Start-Sleep 2; Send-Command 'WebDriver:SwitchToFrame' @{ } | Out-Null
    Check 'element picker makes a lasting rule' (Read-News) 'none .list-v1'

    $grant = 'const { ExtensionPermissions } = ChromeUtils.importESModule("resource://gre/modules/ExtensionPermissions.sys.mjs"); const a = await AddonManager.getAddonByID("' + $id + '"); const p = { permissions: ["internal:privateBrowsingAllowed"], origins: [] };'
    $open = 'const w = OpenBrowserWindow({ private: true }); await new Promise(r => w.addEventListener("load", r, { once: true })); return 1'
    foreach ($allowed in $false, $true) {
        if ($allowed) { Invoke-Script -Chrome "$grant await ExtensionPermissions.add('$id', p); await a.reload(); return 1" | Out-Null; Start-Sleep 6 }
        $before = @(Send-Command 'WebDriver:GetWindowHandles')
        Invoke-Script -Chrome $open | Out-Null; Start-Sleep 3
        Use-Tab "$(@(Send-Command 'WebDriver:GetWindowHandles') | Where-Object { $_ -notin $before })"
        $found = Read-News
        if ($allowed) { Check 'private window after permission' $found 'none .list-v1' } else { Check 'private window without permission' $found 'ads+cdn .sponsor .list-v1 .list-v2 .picked-box' }
        Send-Command 'WebDriver:CloseWindow' | Out-Null; Use-Tab $page
    }

    try { Send-Command 'Marionette:Quit' @{ flags = @('eAttemptQuit') } | Out-Null } catch { }
    if (-not $browser.WaitForExit(30000)) { throw 'The browser did not close.' }
    $script:socket = $null
    Start-Browser $Exe $folder | Out-Null
    Open-Control; Wait-Ready; $page = New-Tab $news
    Check 'after a restart' (Read-News) 'none .list-v1'
    Send-Command 'Addon:Uninstall' @{ id = $id } | Out-Null; Start-Sleep 2
    Check 'after removal' (Read-News) 'ads+cdn .sponsor .list-v1 .list-v2 .picked-box'
    Stop-Browser
}
try {
    foreach ($exe in "$env:ProgramFiles\Sennit\sennit.exe", "$env:ProgramFiles\Mozilla Firefox\firefox.exe") {
        try { Test-Ublock $exe } catch { "STOPPED $exe $_ $($_.ScriptStackTrace)"; $stopped = $true; Get-Process sennit, firefox -ErrorAction SilentlyContinue | Stop-Process -Force; $script:socket = $null; Start-Sleep 2 }
    }
} finally { Stop-Process $server -Force }
'--- Sennit, stock Firefox'
$results.GetEnumerator() | ForEach-Object { "$($_.Key): $($_.Value -join ', ')" }
if ($stopped -or ($results.Values | ForEach-Object { $_ }) -contains 'FAIL') { exit 1 }
