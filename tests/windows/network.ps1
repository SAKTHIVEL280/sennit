# M0 baseline: every address the browser asks for from its first launch and while idle, as Windows saw it.
# Started without the test interface, because that turns connections off. Set the minutes and browser below.
. \\host.lan\Data\sennit\browser.ps1
$minutes = 60
$exe = "$env:ProgramFiles\Sennit\sennit.exe"
$name = [IO.Path]::GetFileNameWithoutExtension($exe)
$log = 'Microsoft-Windows-DNS-Client/Operational'
wevtutil set-log $log /enabled:true /maxsize:104857600 /quiet:true
wevtutil clear-log $log
ipconfig /flushdns | Out-Null
$folder = "$env:TEMP\network-$name-$(Get-Random)"
New-Item -ItemType Directory $folder | Out-Null
$start = Get-Date
Start-Process $exe "--no-remote --profile `"$folder`""
$ids, $seen = @{}, @{}
while ((Get-Date) -lt $start.AddMinutes($minutes)) {
    foreach ($process in Get-Process $name -ErrorAction SilentlyContinue) { $ids[$process.Id] = $true }
    foreach ($line in Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $ids[[int]$_.OwningProcess] -and $_.RemoteAddress -notin '127.0.0.1', '::1', '0.0.0.0', '::' }) {
        $key = "$($line.RemoteAddress):$($line.RemotePort)"
        if (-not $seen[$key]) { $seen[$key] = [Math]::Round(((Get-Date) - $start).TotalSeconds) }
    }
    Start-Sleep -Milliseconds 700
}
Save-Screen "network-$name"
"$name, $minutes minutes from $($start.ToString('o')), $($ids.Count) processes"
'--- names asked for: first second, times, name'
Get-WinEvent -FilterHashtable @{ LogName = $log; Id = 3006 } | Where-Object { $ids[[int]$_.ProcessId] } | Group-Object { $_.Properties[0].Value } | ForEach-Object {
    '{0,5} {1,4}  {2}' -f [Math]::Round((($_.Group | Sort-Object TimeCreated)[0].TimeCreated - $start).TotalSeconds), $_.Count, $_.Name
} | Sort-Object
'--- connections: first second, address, name that led there if known'
$names = @{}
Get-WinEvent -FilterHashtable @{ LogName = $log; Id = 3008 } | Where-Object { $ids[[int]$_.ProcessId] } | ForEach-Object { $asked = $_.Properties[0].Value; foreach ($ip in "$($_.Properties[4].Value)" -split ';') { $names[$ip.Trim() -replace '^::ffff:'] = $asked } }
$seen.GetEnumerator() | Sort-Object Value | ForEach-Object { '{0,5}  {1}  {2}' -f $_.Value, $_.Key, $names[($_.Key -replace ':\d+$')] }
Get-Process $name -ErrorAction SilentlyContinue | Stop-Process -Force
wevtutil set-log $log /enabled:false /quiet:true
