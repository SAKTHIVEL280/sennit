# M0 baselines "Speed" and "Memory", for Sennit and stock Firefox on this PC. Takes about twelve minutes.
# Run eng-02.ps1 or eng-04.ps1 first, which install Firefox. A virtual machine shows a difference, not real speed.
. \\host.lan\Data\sennit\browser.ps1
$server = Start-Server {
    $listener = [Net.HttpListener]::new(); $listener.Prefixes.Add('http://127.0.0.1:8766/'); $listener.Start()
    while ($true) {
        $context = $listener.GetContext()
        $rows = (1..400 | ForEach-Object { "<p>Row $_ of $($context.Request.RawUrl): trials that run for more than one season lose plots at a steady rate.</p>" }) -join ''
        $body = [Text.Encoding]::UTF8.GetBytes("<!doctype html><title>Page</title>$rows")
        $context.Response.ContentType = 'text/html'; $context.Response.OutputStream.Write($body, 0, $body.Length); $context.Response.Close()
    }
}
function Get-Megabytes([string]$Name) { [Math]::Round((Get-Process $Name | Measure-Object PrivateMemorySize64 -Sum).Sum / 1MB) }
try {
    foreach ($exe in "$env:ProgramFiles\Sennit\sennit.exe", "$env:ProgramFiles\Mozilla Firefox\firefox.exe") {
        $name = [IO.Path]::GetFileNameWithoutExtension($exe)
        $folder = "$env:TEMP\speed-$name-$(Get-Random)"
        # The first start makes the profile. It is not one of the five.
        $about = Start-Browser $exe $folder; Start-Sleep 20; Stop-Browser
        "$name $($about.browserVersion), build $($about.'moz:buildID')"
        $runs = foreach ($run in 1..5) {
            Start-Sleep 5
            Start-Browser $exe $folder | Out-Null; Start-Sleep 6
            $times = Invoke-Script -Chrome 'const i = Services.startup.getStartupInfo(); return [i.firstPaint - i.process, i.sessionRestored - i.process].join()'
            Stop-Browser
            "  run ${run}: first paint and ready, in ms: $times" | Out-Host
            , [int[]]($times -split ',')
        }
        "  middle of five: first paint $(($runs | ForEach-Object { $_[0] } | Sort-Object)[2]) ms, ready $(($runs | ForEach-Object { $_[1] } | Sort-Object)[2]) ms"

        Start-Browser $exe $folder | Out-Null; Start-Sleep 60
        $before = Get-Megabytes $name
        Invoke-Script -Chrome 'window.many = []; for (let i = 0; i < 100; i++) many.push(gBrowser.addTrustedTab(`http://127.0.0.1:8766/${i}`)); return 1' | Out-Null
        foreach ($try in 1..120) { if ((Invoke-Script -Chrome 'return many.filter(t => t.label == "Page").length') -eq 100) { break }; Start-Sleep 1 }
        "  pages opened: $(Invoke-Script -Chrome 'return many.filter(t => t.label == "Page").length')"
        $open = Get-Megabytes $name
        Invoke-Script -Chrome 'gBrowser.removeTabs(many, { animate: false, skipPermitUnload: true }); delete window.many; return 1' | Out-Null
        Start-Sleep 60
        "  memory in MB: $before before, $open with 100 tabs, $(Get-Megabytes $name) one minute after closing them; tabs left $(Invoke-Script -Chrome 'return gBrowser.tabs.length')"
        Stop-Browser
    }
} finally { $server | Stop-Process -Force }
