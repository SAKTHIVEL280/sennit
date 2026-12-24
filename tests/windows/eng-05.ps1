# ENG-05: two invented accounts on one site in two containers stay apart, before and after a restart and a sign-out.
. \\host.lan\Data\sennit\browser.ps1
$failed = 0
function Check([string]$What, $Found, $Wanted) {
    if ("$Found" -ceq "$Wanted") { "ok   $What = $Found" } else { "FAIL $What = $Found, wanted $Wanted"; $script:failed++ }
}
$site = 'http://localhost:8123'
$server = Start-Server {
    $listener = [Net.HttpListener]::new(); $listener.Prefixes.Add('http://localhost:8123/'); $listener.Start()
    while ($true) {
        $context = $listener.GetContext(); $reply = $context.Response; $type = 'text/html'
        $cookie = $context.Request.Cookies['account']
        $body = switch ($context.Request.Url.AbsolutePath) {
            '/signin' { $reply.AppendHeader('Set-Cookie', "account=$($context.Request.QueryString['as']); HttpOnly; Path=/; Max-Age=86400"); '<title>signed in</title>' }
            '/signout' { $reply.AppendHeader('Set-Cookie', 'account=; HttpOnly; Path=/; Max-Age=0'); '<title>signed out</title>' }
            '/who' { $type = 'text/plain'; if ($cookie) { $cookie.Value } else { 'nobody' } }
            '/worker.js' { $type = 'text/javascript'; 'onfetch = e => { if (e.request.url.endsWith("/from-worker")) e.respondWith(caches.open("a").then(c => c.match("/kept")).then(r => r || new Response("nothing"))); }; oninstall = () => skipWaiting(); onactivate = e => e.waitUntil(clients.claim());' }
            default { '<title>test site</title>' }
        }
        $bytes = [Text.Encoding]::UTF8.GetBytes($body); $reply.ContentType = $type; $reply.Headers.Add('Cache-Control', 'no-store')
        $reply.OutputStream.Write($bytes, 0, $bytes.Length); $reply.Close()
    }
}
$save = @'
const who = "ACCOUNT";
localStorage.setItem("account", who);
sessionStorage.setItem("account", who);
await new Promise((ok, no) => { const r = indexedDB.open("a", 1); r.onupgradeneeded = () => r.result.createObjectStore("s"); r.onerror = no;
  r.onsuccess = () => { const t = r.result.transaction("s", "readwrite"); t.objectStore("s").put(who, "account"); t.oncomplete = ok; }; });
await (await caches.open("a")).put("/kept", new Response(who));
await navigator.serviceWorker.register("/worker.js"); await navigator.serviceWorker.ready;
return who;
'@
$load = @'
const db = await new Promise((ok, no) => { const r = indexedDB.open("a", 1); r.onupgradeneeded = () => r.result.createObjectStore("s"); r.onerror = no;
  r.onsuccess = () => { const g = r.result.transaction("s").objectStore("s").get("account"); g.onsuccess = () => ok(g.result || "nothing"); }; });
const workers = (await navigator.serviceWorker.getRegistrations()).length;
if (workers && !navigator.serviceWorker.controller) await new Promise(r => { navigator.serviceWorker.addEventListener("controllerchange", r); setTimeout(r, 3000); });
return [await (await fetch("/who")).text(), localStorage.getItem("account") || "nothing", db, workers ? await (await fetch("/from-worker")).text() : "no worker"].join(" ");
'@
# Opens the site in a new tab of a container (0 is none) and makes it the tab the next commands act on.
function Open-Container([int]$Container, [string]$Path) {
    $before = @(Send-Command 'WebDriver:GetWindowHandles')
    Invoke-Script -Chrome @"
const tab = gBrowser.addTab('$site$Path', { userContextId: $Container, triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
gBrowser.selectedTab = tab;
while (tab.linkedBrowser.currentURI.spec != '$site$Path' || tab.linkedBrowser.webProgress.isLoadingDocument) await new Promise(r => setTimeout(r, 100));
return 1
"@ | Out-Null
    $new = @(Send-Command 'WebDriver:GetWindowHandles') | Where-Object { $_ -notin $before }
    Send-Command 'WebDriver:SwitchToWindow' @{ handle = "$new"; focus = $true } | Out-Null
}
function Get-Account([int]$Container) { Open-Container $Container '/'; Invoke-Script $load }

try {
    $exe = (Get-ChildItem 'C:\Program Files\Sennit\sennit.exe', 'C:\Program Files\Mozilla Firefox\firefox.exe', 'C:\Sennit-test\browser\*.exe' -ErrorAction SilentlyContinue | Where-Object Name -in 'sennit.exe', 'firefox.exe')[0].FullName
    "testing $exe"
    $folder = "$env:TEMP\eng-05-$(Get-Random)"
    Start-Browser $exe $folder | Out-Null
    Invoke-Script -Chrome 'Services.prefs.setBoolPref("privacy.userContext.enabled", true); Services.prefs.setBoolPref("privacy.userContext.ui.enabled", true); return 1' | Out-Null
    # Number 1 belongs to Firefox itself in Sennit (patch 0007) and is wiped when the browser closes, so the test makes its own.
    $one, $two, $three = Invoke-Script -Chrome 'const { ContextualIdentityService: made } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs"); return ["One", "Two", "Three"].map(name => made.create(name, "fingerprint", "gray").userContextId)'
    foreach ($account in @($one, 'mira'), @($two, 'ravi')) {
        Open-Container $account[0] "/signin?as=$($account[1])"
        Invoke-Script $save.Replace('ACCOUNT', $account[1]) | Out-Null
    }
    Check 'container 1' (Get-Account $one) 'mira mira mira mira'
    Check 'container 2' (Get-Account $two) 'ravi ravi ravi ravi'
    Check 'no container' (Get-Account 0) 'nobody nothing nothing no worker'
    Check 'a third container' (Get-Account $three) 'nobody nothing nothing no worker'
    Save-Screen 'eng-05-containers'
    # An ordinary quit, so everything is saved as it is for a person.
    try { Send-Command 'Marionette:Quit' @{ flags = @('eAttemptQuit') } | Out-Null } catch { }
    if (-not $browser.WaitForExit(30000)) { throw 'The browser did not close.' }
    $script:socket = $null

    Start-Browser $exe $folder | Out-Null
    Check 'container 1 after a restart' (Get-Account $one) 'mira mira mira mira'
    Check 'container 2 after a restart' (Get-Account $two) 'ravi ravi ravi ravi'
    Check 'no container after a restart' (Get-Account 0) 'nobody nothing nothing no worker'
    Open-Container $one '/signout'
    Check 'container 1 signed out' ((Get-Account $one) -split ' ')[0] 'nobody'
    Check 'container 2 still signed in' (Get-Account $two) 'ravi ravi ravi ravi'
    Stop-Browser
} finally { Stop-Process $server -Force }
"$failed failed"
if ($failed) { exit 1 }
