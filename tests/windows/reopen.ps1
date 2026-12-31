# DLY-08: what the owner saw. A YouTube Short in front and four other sites open, the browser is closed and opened again, and after
# ten seconds the other tabs are clicked one after another. The same in Sennit, Zen and Firefox, by turns, each with a profile of its own.
# It opens public websites without signing in. Run with: python3 tests/windows/vm.py tests/windows/reopen.ps1 2400
. \\host.lan\Data\sennit\browser.ps1
$env:MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = "1" # Zen does not know the switch on the command line.
$browsers = [ordered]@{ Sennit = "$env:ProgramFiles\Sennit\sennit.exe"; Sennit16GB = "$env:ProgramFiles\Sennit\sennit.exe"; # as on a PC with 16 GB, where five tabs load ahead
    Zen = "$env:ProgramFiles\Zen Browser\zen.exe"; Firefox = "$env:ProgramFiles\Mozilla Firefox\firefox.exe" }
$root = "$env:TEMP\reopen-$(Get-Random)"; $rounds = 3; $wait = 10000; $seen = @{}
function Say([string]$Line) { $Line; Add-Content "$share\reopen.txt" $Line } # Each line at once, because this takes long.
Set-Content "$share\reopen.txt" ''
function Set-Honest([string]$Profile) {
    Set-Content "$Profile\user.js" "user_pref('sennit.ready.tabs', $(if ($Profile -like '*16GB') { 5 } else { -1 }));" -Encoding ascii
    Add-Content "$Profile\user.js" 'user_pref("remote.prefs.recommended", false); user_pref("sennit.setup.asked", true); user_pref("zen.welcome-screen.seen", true); user_pref("browser.startup.page", 3); user_pref("media.autoplay.default", 0); user_pref("browser.shell.checkDefaultBrowser", false); user_pref("browser.aboutwelcome.enabled", false); user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);' -Encoding ascii
}
$kit = @'
const wait = time => new Promise(done => setTimeout(done, time)), pages = () => [...gBrowser.tabs].filter(t => /youtube|wikipedia|github|stackoverflow/.test(t.linkedBrowser.currentURI.spec));
/** What the page itself says: when it first showed something, and when its video began, both as clock times. */
const ask = browser => new Promise(done => { const mm = browser.messageManager, name = `reopen-${Math.random()}`; const end = data => { mm.removeMessageListener(name, got); done(data); }; const got = ({ data }) => end(data); mm.addMessageListener(name, got); setTimeout(() => end(null), 400);
  mm.loadFrameScript(`data:,${encodeURIComponent(`{ const { performance: p, document: d } = content, v = d.querySelector("video"), f = p.getEntriesByName("first-contentful-paint")[0]; sendAsyncMessage("${name}", { url: d.URL, shown: f ? p.timeOrigin + f.startTime : 0, plays: v && v.currentTime > 0 && !v.paused ? Date.now() - v.currentTime * 1000 : 0 }); }`)}`, false); });
const until = async (test, time = 25000) => { const end = Date.now() + time; while (Date.now() < end) { const found = await test(); if (found) return found; await wait(20); } return null; };
'@
try {
    foreach ($name in $browsers.Keys) {
        Start-Browser $browsers[$name] "$root\$name" | Out-Null; Send-Command 'WebDriver:SetTimeouts' @{ script = 120000 } | Out-Null
        $made = Invoke-Script -Chrome ($kit + @'
for (const url of ["https://www.youtube.com/", "https://en.wikipedia.org/wiki/Garden", "https://github.com/mozilla", "https://stackoverflow.com/questions", "https://www.youtube.com/shorts"]) { const tab = gBrowser.addTrustedTab(url); gBrowser.selectedTab = tab; await until(async () => (await ask(tab.linkedBrowser))?.shown); await wait(5000); }
for (const tab of [...gBrowser.tabs]) if (!pages().includes(tab) && !tab.hasAttribute("zen-empty-tab")) gBrowser.removeTab(tab); /* welcome pages */ gBrowser.selectedTab = pages().find(t => /shorts/.test(t.linkedBrowser.currentURI.spec)); await wait(2000);
return pages().map(t => t.linkedBrowser.currentURI.spec.slice(0, 50)).join(" ");
'@)
        Say "$name has: $made"; try { Send-Command 'Marionette:Quit' @{ flags = @('eAttemptQuit') } | Out-Null } catch { }; $socket.Close(); $script:socket = $null; $browser.WaitForExit(30000) | Out-Null; Start-Sleep 3
    }
    foreach ($round in 1..$rounds) { foreach ($name in $browsers.Keys) {
        $began = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); Start-Browser $browsers[$name] "$root\$name" | Out-Null; Send-Command 'WebDriver:SetTimeouts' @{ script = 120000 } | Out-Null
        $line = Invoke-Script -Chrome ($kit + @"
const began = $began; let last; const front = await until(async () => { last = await ask(gBrowser.selectedBrowser); return last?.shown && /shorts/.test(last.url) && last; }, 8000); const video = await until(async () => (await ask(gBrowser.selectedBrowser))?.plays, 12000);
await wait(Math.max(0, began + $wait - Date.now())); const clicks = [];
for (const tab of pages().filter(t => !t.selected).sort((a, b) => b.lastAccessed - a.lastAccessed)) { const asleep = tab.hasAttribute("pending"); await wait(1500); const click = Date.now(); const there = new Promise(done => gBrowser.addEventListener("TabSwitched", () => done(Date.now()), { once: true })); gBrowser.selectedTab = tab; const switched = await Promise.race([there, wait(20000)]); const said = await until(async () => { const one = await ask(tab.linkedBrowser); return one?.shown && one; }); clicks.push({ site: new URL(said?.url ?? "about:none").host, asleep, took: said ? Math.round(Math.max(switched ?? 0, said.shown) - click) : null }); }
gBrowser.selectedTab = pages().find(t => /shorts/.test(t.linkedBrowser.currentURI.spec)); await wait(3000); // in front again for the next round
return JSON.stringify({ front: front ? Math.round(front.shown - began) : null, video: video ? Math.round(video - began) : null, clicks });
"@)
        $got = $line | ConvertFrom-Json; Say ("$round $name`: Short shown after $($got.front) ms, plays after $($got.video) ms, then " + (($got.clicks | ForEach-Object { "$($_.site) $($_.took)$(if ($_.asleep) { ' (asleep)' })" }) -join ', '))
        if (-not $seen[$name]) { $seen[$name] = @{ front = @(); video = @(); clicks = @() } }; $seen[$name].front += $got.front; $seen[$name].video += $got.video; $seen[$name].clicks += $got.clicks.took
        try { Send-Command 'Marionette:Quit' @{ flags = @('eAttemptQuit') } | Out-Null } catch { }; $socket.Close(); $script:socket = $null; $browser.WaitForExit(30000) | Out-Null; Start-Sleep 3
    } }
    function Middle($List) { $sorted = @($List | Where-Object { $_ -ne $null } | Sort-Object); if ($sorted) { $sorted[[Math]::Floor($sorted.Count / 2)] } }
    Say ('{0,-12}{1,20}{2,20}{3,24}' -f '', 'Short shown, ms', 'Short plays, ms', 'click on another tab, ms')
    foreach ($name in $browsers.Keys) { Say ('{0,-12}{1,20}{2,20}{3,24}' -f $name, (Middle $seen[$name].front), (Middle $seen[$name].video), (Middle $seen[$name].clicks)) }
} finally { Get-Process sennit, zen, firefox -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2; Remove-Item $root -Recurse -Force -ErrorAction SilentlyContinue }
