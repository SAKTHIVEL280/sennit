# TIM-03: the two nights when the clocks change. A reminder for every day at 2:30 comes once in each: at 3:00 in March, when there is
# no 2:30, and at the first 2:30 in October, when there are two.
# It sets the clock and the time zone of the VM and puts both back. Run with: python3 tests/windows/vm.py tests/windows/clock-changes.ps1 500
. \\host.lan\Data\sennit\browser.ps1
Add-Type 'using System; using System.Runtime.InteropServices; public class Clock { [StructLayout(LayoutKind.Sequential)] public struct ST { public ushort y, m, wd, d, h, mi, s, ms; } [DllImport("kernel32.dll", SetLastError=true)] static extern bool SetSystemTime(ref ST t); public static bool Set(DateTime u) { ST t = new ST(); t.y=(ushort)u.Year; t.m=(ushort)u.Month; t.d=(ushort)u.Day; t.h=(ushort)u.Hour; t.mi=(ushort)u.Minute; t.s=(ushort)u.Second; return SetSystemTime(ref t); } }'
# The clock of a virtual machine can slip back right after it was set, so this looks again until it stays.
function Set-Utc($text) {
    $time = [DateTime]::Parse($text, $null, 'AdjustToUniversal')
    foreach ($try in 1..8) {
        if (-not [Clock]::Set($time)) { throw 'The clock cannot be set.' }
        Start-Sleep 2; if ([Math]::Abs(([DateTime]::UtcNow - $time).TotalSeconds - 2) -lt 3) { return }
    }
    throw "The clock does not stay at $text."
}
$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = New-PSDrive HKCR Registry HKEY_CLASSES_ROOT -ErrorAction SilentlyContinue
$app = (Get-ChildItem 'HKCR:\AppUserModelId' | Where-Object { $_.PSChildName -like 'SennitToast-*' -and "$($_.GetValue('IconUri'))".StartsWith('C:\Program Files\Sennit') } | Select-Object -First 1).PSChildName
function Get-Shown { @([Windows.UI.Notifications.ToastNotificationManager]::History.GetHistory($app) | Where-Object { $_.Tag -like "$own-*" }) }
function Get-Planned { @([Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app).GetScheduledToastNotifications() | Where-Object { $_.Tag -like "$own-*" } | ForEach-Object { $_.DeliveryTime.UtcDateTime.ToString('yyyy-MM-ddTHH:mm') } | Sort-Object) }
$failed = 0
function Test-Same($what, $got, $want) { if ("$got" -eq "$want") { "ok    $what" } else { "WRONG $what`: got '$got', wanted '$want'"; $script:failed++ } }
$zone = (Get-TimeZone).Id; $began = [DateTime]::UtcNow; $watch = [Diagnostics.Stopwatch]::StartNew(); $service = Get-Service W32Time; $status = $service.Status; $start = $service.StartType
$folder = "$env:TEMP\clocks-$(Get-Random)"
try {
    Set-Service W32Time -StartupType Disabled; Stop-Service W32Time -Force # Only stopped, it starts again after a minute and corrects the clock.
    Set-TimeZone 'W. Europe Standard Time'; Set-Utc '2027-03-27T10:00:00Z'
    Start-Browser 'C:\Program Files\Sennit\sennit.exe' $folder | Out-Null
    $own = Invoke-Script -Chrome @'
const { LibraryStore } = ChromeUtils.importESModule("resource:///modules/sennit/Library.sys.mjs");
const answer = await LibraryStore.add("task", { title: "Turn the compost", remind: { at: "2027-03-27T02:30", zone: "Europe/Berlin", repeat: "day", told: Date.now() } });
Services.wm.getMostRecentWindow("navigator:browser").minimize(); // In front, Sennit shows its own list and takes the alert back.
await new Promise(done => setTimeout(done, 3000));
return Services.prefs.getStringPref("sennit.reminders", "") || JSON.stringify(answer);
'@
    "own name: $own"
    Test-Same 'March, planned: 3:00 that night, then 2:30 every day' ((Get-Planned | Select-Object -First 2) -join ' ') '2027-03-28T01:00 2027-03-29T00:30'
    Set-Utc '2027-03-28T00:59:50Z'; Start-Sleep 25
    Test-Same 'March: one alert at 3:00' (Get-Shown).Count 1
    [Windows.UI.Notifications.ToastNotificationManager]::History.Clear($app)
    Set-Utc '2027-10-30T10:00:00Z'; Start-Sleep 75 # Sennit looks at the clock once a minute.
    [Windows.UI.Notifications.ToastNotificationManager]::History.Clear($app)
    Test-Same 'October, planned: 2:30 the first time that night, then 2:30 every day' ((Get-Planned | Select-Object -First 2) -join ' ') '2027-10-31T00:30 2027-11-01T01:30'
    Set-Utc '2027-10-31T00:29:50Z'; Start-Sleep 25
    Test-Same 'October: one alert at the first 2:30' (Get-Shown).Count 1
    Get-Shown | ForEach-Object { "      it says: $((($_.Content.GetElementsByTagName('text')) | ForEach-Object { $_.InnerText }) -join ' | ')" }
    Set-Utc '2027-10-31T01:29:50Z'; Start-Sleep 80
    Test-Same 'October: none at the second 2:30' (Get-Shown).Count 1
    Test-Same 'October: the next one is planned for the day after' (Get-Planned | Select-Object -First 1) '2027-11-01T01:30'
    'in Sennit: ' + (Invoke-Script -Chrome 'const { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs"); return JSON.stringify(Reminders.due ?? null);')
    Set-Utc '2027-11-01T01:29:50Z'; Start-Sleep 25
    Test-Same 'October: one more on the day after' (Get-Shown).Count 2
} catch { "WRONG $_"; $failed++ } finally {
    if ($own) { $notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app); $notifier.GetScheduledToastNotifications() | Where-Object { $_.Tag -like "$own-*" } | ForEach-Object { $notifier.RemoveFromSchedule($_) } }
    Get-Process sennit -ErrorAction SilentlyContinue | Stop-Process -Force
    Set-TimeZone $zone; [Clock]::Set($began + $watch.Elapsed) | Out-Null
    Set-Service W32Time -StartupType $start; if ($status -eq 'Running') { Start-Service W32Time -ErrorAction SilentlyContinue }
    Start-Sleep 1; Remove-Item $folder -Recurse -Force -ErrorAction SilentlyContinue
    "clock and zone are back: $((Get-TimeZone).Id), $([DateTime]::UtcNow.ToString('s'))Z"
}
exit [int]($failed -gt 0)
