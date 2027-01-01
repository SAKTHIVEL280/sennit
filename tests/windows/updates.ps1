# DLY-10: an update is installed, one that was changed on the way is refused, and after a bad one the older Sennit comes back
# with everything the person made. The web folder is on this PC and Sennit is told its address by a policy, as a company would do it.
# tests/windows/updates.py puts the two builds and the updates in the shared folder first.
. \\host.lan\Data\sennit\browser.ps1
$failed = 0
function Check([string]$What, $Found, $Wanted) {
    if ("$Found" -ceq "$Wanted") { "ok   $What" } else { "FAIL $What`n     found:  $Found`n     wanted: $Wanted"; $script:failed++ }
}
$from, $web = "$share\updates", 'C:\Sennit-test\updates-web'
$folder, $exe, $profile = "$env:ProgramFiles\Sennit", "$env:ProgramFiles\Sennit\sennit.exe", "C:\Sennit-test\updates-$(Get-Random)"
$old, $new = (Get-Content "$from\old.txt"), (Get-Content "$from\new.txt")
function Get-Build { (Select-String '^BuildID=(.*)' "$folder\application.ini").Matches[0].Groups[1].Value }
function Install-Old { Copy-Item "$from\old.exe" "$env:TEMP\old.exe" -Force; (Start-Process "$env:TEMP\old.exe" '/S /InstallDirectoryName=Sennit' -PassThru -Wait).ExitCode }
# What the person made: a Space, a note in the library and a bookmark, all invented.
$made = @'
await window.gBrowserInit?.delayedStartupFinished; const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs"); const { library } = window.gSennit;
'@
$look = "$made const all = await library.store.list('note'); return JSON.stringify([Spaces.all.map(s => s.name), all.map(n => n.text), !!(await PlacesUtils.bookmarks.fetch({ url: 'https://garden.example/seeds' })), Services.appinfo.appBuildID]);"
# Looks for an update as the About window does, and waits for what comes of it.
$seek = @'
const { AppUpdater } = ChromeUtils.importESModule("resource://gre/modules/AppUpdater.sys.mjs"); const updater = new AppUpdater(), names = Object.fromEntries(Object.entries(AppUpdater.STATUS).map(([k, v]) => [v, k])), seen = []; let end; const ended = new Promise(r => (end = r));
const last = ["READY_FOR_RESTART", "NO_UPDATES_FOUND", "DOWNLOAD_FAILED", "CHECKING_FAILED", "INTERNAL_ERROR", "UPDATE_DISABLED_BY_POLICY", "NO_UPDATER", "MANUAL_UPDATE"];
const listen = status => { const name = names[status]; if (seen.at(-1) != name) seen.push(name); if (name == "DOWNLOAD_AND_INSTALL") updater.allowUpdateDownload(); if (last.includes(name)) end(); };
updater.addListener(listen); updater.check(); await Promise.race([ended, new Promise(r => setTimeout(r, 150000))]); updater.removeListener(listen); return seen.join(" ");
'@
function Get-Update([string]$Which) { Copy-Item "$from\$Which.mar", "$from\$Which.xml" $web -Force; Copy-Item "$web\$Which.xml" "$web\update.xml" -Force }
function Start-Again { Stop-Browser; Start-Sleep 3; Start-Browser $exe $profile | Out-Null }

New-Item -ItemType Directory -Force $web | Out-Null
$server = Start-Server {
    $listener = [Net.HttpListener]::new(); $listener.Prefixes.Add('http://127.0.0.1:8143/'); $listener.Start()
    while ($true) {
        $context = $listener.GetContext(); $answer = $context.Response
        if ($context.Request.Url.AbsolutePath -match '^/(latest|download)/') { # GitHub answers with two redirects and calls every file a plain one.
            $answer.Redirect('http://127.0.0.1:8143/' + $(if ($Matches[1] -eq 'latest') { 'download/' } else { '' }) + [IO.Path]::GetFileName($context.Request.Url.AbsolutePath)); $answer.Close(); continue
        }
        Add-Content 'C:\Sennit-test\updates-asked.txt' $context.Request.RawUrl
        $file = 'C:\Sennit-test\updates-web\' + [IO.Path]::GetFileName($context.Request.Url.AbsolutePath)
        if ([IO.File]::Exists($file)) {
            $bytes = [IO.File]::ReadAllBytes($file); $first = 0; $last = $bytes.Length - 1
            if ($context.Request.Headers['Range'] -match 'bytes=(\d+)-(\d*)') { $first = [int]$Matches[1]; if ($Matches[2]) { $last = [Math]::Min($last, [int]$Matches[2]) }; $answer.StatusCode = 206; $answer.Headers['Content-Range'] = "bytes $first-$last/$($bytes.Length)" }
            $answer.Headers['Accept-Ranges'] = 'bytes'; $answer.ContentType = 'application/octet-stream'
            $answer.ContentLength64 = $last - $first + 1
            try { if ($context.Request.HttpMethod -ne 'HEAD') { $answer.OutputStream.Write($bytes, $first, $last - $first + 1) } } catch { }
        } else { $answer.StatusCode = 404 }
        try { $answer.Close() } catch { }
    }
}
Set-Content 'C:\Sennit-test\updates-asked.txt' ''
try {
    Check 'the older one is installed' "$(Install-Old) $(Get-Build)" "0 $old"
    Start-Browser $exe $profile | Out-Null
    $asleep = -not (Invoke-Script 'return Services.appinfo.updateURL;' -Chrome)
    if ($asleep) { # Builds up to alpha 12 have no address. There is nothing to see then and nothing to ask.
    Check 'no address, no updates' (Invoke-Script 'const s = Cc["@mozilla.org/updates/update-service;1"].getService(Ci.nsIApplicationUpdateService); return `${s.disabled} ${Services.appinfo.updateURL}`;' -Chrome) 'true '
    Invoke-Script 'window.openAboutDialog(); await new Promise(r => setTimeout(r, 3000)); const about = Services.wm.getMostRecentWindow("Browser:About"); return "";' -Chrome | Out-Null
    Save-Screen 'updates-about-asleep'
    Check 'About says nothing of updates' (Invoke-Script 'const about = Services.wm.getMostRecentWindow("Browser:About"), d = about.document, seen = id => { const b = d.getElementById(id).getBoundingClientRect(); return b.width * b.height > 0; }; const r = ["updateDeck", "updateIcon", "currentChannelText", "aboutDialogHelpLink", "submit-feedback"].filter(seen).join(); about.close(); return r;' -Chrome) ''
    }
    Invoke-Script "$made Spaces.change(() => (Spaces.all[0].name = 'Garden')); await library.store.add('note', { text: 'Water the beans' }); await PlacesUtils.bookmarks.insert({ parentGuid: 'unfiled_____', url: 'https://garden.example/seeds', title: 'Seeds' }); return '';" -Chrome | Out-Null
    $before = Invoke-Script $look -Chrome
    "--- made: $before"
    Stop-Browser

    New-Item -ItemType Directory -Force "$folder\distribution" | Out-Null
    Set-Content "$folder\distribution\policies.json" '{ "policies": { "AppUpdateURL": "http://127.0.0.1:8143/latest/update.xml" } }' -Encoding ascii

    Get-Update 'changed'
    Start-Browser $exe $profile | Out-Null
    "--- changed on the way: $(Invoke-Script $seek -Chrome)"
    Start-Again; Start-Sleep 5
    Check 'an update that was changed is refused' (Get-Build) $old
    Check 'and Sennit still has everything' (Invoke-Script $look -Chrome) $before
    Invoke-Script 'const m = Cc["@mozilla.org/updates/update-manager;1"].getService(Ci.nsIUpdateManager); await m.cleanupActiveUpdates?.(); return "";' -Chrome | Out-Null

    Get-Update 'stranger'
    "--- signed by somebody else: $(Invoke-Script $seek -Chrome)"
    Start-Again; Start-Sleep 5
    Check 'an update signed by somebody else is refused' (Get-Build) $old

    Get-Update 'good'
    $seen = Invoke-Script $seek -Chrome
    Check 'a good one is ready' ($seen -split ' ')[-1] 'READY_FOR_RESTART'
    "--- steps: $seen"
    Invoke-Script 'window.openAboutDialog(); await new Promise(r => setTimeout(r, 4000)); return "";' -Chrome | Out-Null
    Save-Screen 'updates-ready'
    Stop-Browser; Start-Sleep 2
    # The first start puts it in place and starts again by itself, which the test interface does not survive.
    Start-Process $exe "--no-remote --profile `"$profile`""
    foreach ($try in 1..90) { if ((Get-Build) -eq $new) { break }; Start-Sleep 1 }
    Start-Sleep 15; Save-Screen 'updates-installed'
    Check 'a good update is installed' (Get-Build) $new
    Get-Process sennit -ErrorAction SilentlyContinue | Where-Object MainWindowHandle -ne 0 | ForEach-Object { $_.CloseMainWindow() | Out-Null }; Start-Sleep 6
    Get-Process sennit, updater -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1
    Start-Browser $exe $profile | Out-Null
    Check 'nothing the person made is lost' (Invoke-Script $look -Chrome) ($before -replace $old, $new)
    Check 'there is no newer one now' ((Invoke-Script $seek -Chrome) -split ' ')[-1] 'NO_UPDATES_FOUND'
    Remove-Item "$web\update.xml"
    Check 'without a public release nothing has failed' ((Invoke-Script $seek -Chrome) -split ' ')[-1] 'NO_UPDATES_FOUND'
    Get-Update 'older'
    Check 'an older build is no update' ((Invoke-Script $seek -Chrome) -split ' ')[-1] 'NO_UPDATES_FOUND'
    Stop-Browser

    # Say the new one is bad: the older installer goes over it, as the page of releases tells people.
    Check 'the older one goes back over it' "$(Install-Old) $(Get-Build)" "0 $old"
    Start-Browser $exe $profile | Out-Null
    Check 'and still opens everything' (Invoke-Script $look -Chrome) $before
    Save-Screen 'updates-back'
    Stop-Browser
} finally {
    Stop-Process -Id $server.Id -Force
    Get-Process sennit, updater -ErrorAction SilentlyContinue | Stop-Process -Force
    Remove-Item "$folder\distribution\policies.json" -ErrorAction SilentlyContinue
}
"--- asked for: $((Get-Content 'C:\Sennit-test\updates-asked.txt' | Where-Object { $_ } | Sort-Object -Unique) -join ', ')"
Get-ChildItem "$env:ProgramData\Sennit-*\updates\*\updates\*.log", "$env:ProgramData\Sennit-*\updates\*\updates\*\update.status" -ErrorAction SilentlyContinue | ForEach-Object { "--- $($_.Name)"; Get-Content $_ -Tail 6 }
Check 'nothing in a folder of Mozilla' (@(Get-ChildItem $env:ProgramData -Filter 'Mozilla*' | Where-Object { Get-ChildItem $_.FullName -Recurse -ErrorAction SilentlyContinue | Where-Object LastWriteTime -gt (Get-Process -Id $PID).StartTime }).Name -join ', ') ''
Copy-Item "$share\installer.exe" "$env:TEMP\installer.exe" -Force
$run = Start-Process "$env:TEMP\installer.exe" '/S /InstallDirectoryName=Sennit' -PassThru -Wait
"the newest build is back: $($run.ExitCode) $(Get-Build)"
"$failed failed"
if ($failed) { exit 1 }
