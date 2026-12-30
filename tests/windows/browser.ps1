# Starts a built browser and drives it through Marionette, Firefox's own test interface.
# vm.py puts this file beside the runner. Test scripts load it with:  . \\host.lan\Data\sennit\browser.ps1
$ErrorActionPreference = 'Stop'
$share = '\\host.lan\Data\sennit'
# A test that stopped early leaves its browser open, and the next test would talk to that one.
Get-Process firefox, sennit -ErrorAction SilentlyContinue | Stop-Process -Force

# The test interface quietly turns off background connections and other defaults. This keeps the real ones.
function Set-Honest([string]$Profile) { Set-Content "$Profile\user.js" 'user_pref("remote.prefs.recommended", false); user_pref("sennit.setup.asked", true);' -Encoding ascii }

# Without a profile folder it starts the way a person starts it, with the browser's own profile.
function Start-Browser([string]$Exe, [string]$Profile, [string[]]$Arguments = @()) {
    if ($Profile) {
        New-Item -ItemType Directory -Force $Profile | Out-Null
        Set-Honest $Profile
        $Arguments = @('--no-remote', '--profile', "`"$Profile`"") + $Arguments
    }
    $script:browser = Start-Process $Exe (@('--marionette', '--remote-allow-system-access') + $Arguments) -PassThru
    foreach ($try in 1..120) {
        try { $script:socket = [Net.Sockets.TcpClient]::new('127.0.0.1', 2828); break } catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $socket) { throw 'The browser did not answer on its test port.' }
    $script:stream = $socket.GetStream()
    $script:next = 0
    Read-Message | Out-Null
    $script:session = Send-Command 'WebDriver:NewSession' @{ capabilities = @{ alwaysMatch = @{ acceptInsecureCerts = $false; pageLoadStrategy = 'normal' } } }
    $session.capabilities
}

function Read-Message {
    $length = ''
    while (($byte = $stream.ReadByte()) -ne 58) { if ($byte -lt 0) { throw 'The browser closed the connection.' }; $length += [char]$byte }
    $buffer = [byte[]]::new([int]$length)
    for ($got = 0; $got -lt $buffer.Length) { $got += $stream.Read($buffer, $got, $buffer.Length - $got) }
    [Text.Encoding]::UTF8.GetString($buffer)
}

function Send-Command([string]$Name, [hashtable]$Parameters = @{}) {
    $body = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json @(0, (++$script:next), $Name, $Parameters) -Depth 12 -Compress))
    $frame = [Text.Encoding]::ASCII.GetBytes("$($body.Length):") + $body
    $stream.Write($frame, 0, $frame.Length)
    $answer = Read-Message | ConvertFrom-Json
    if ($answer[2]) { throw "$Name failed: $($answer[2].error) $($answer[2].message)" }
    $answer[3]
}

function Open-Page([string]$Url) { Send-Command 'WebDriver:Navigate' @{ url = $Url } | Out-Null }

# Runs JavaScript in the page, or in the browser itself with -Chrome, and returns its value.
function Invoke-Script([string]$Script, [switch]$Chrome) {
    Send-Command 'Marionette:SetContext' @{ value = if ($Chrome) { 'chrome' } else { 'content' } } | Out-Null
    $result = Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = "const done = arguments[arguments.length - 1]; (async () => { $Script })().then(done, e => done('ERROR ' + e));"; args = @() }
    Send-Command 'Marionette:SetContext' @{ value = 'content' } | Out-Null
    if ("$($result.value)".StartsWith('ERROR ')) { throw $result.value }
    $result.value
}

function Stop-Browser {
    try { Send-Command 'Marionette:Quit' @{ flags = @('eForceQuit') } | Out-Null } catch { }
    $socket.Close(); $script:socket = $null
    if (-not $browser.WaitForExit(30000)) { throw 'The browser did not close.' }
}

# Pictures the whole Windows screen, so it also shows what is around the page.
function Save-Screen([string]$Name) {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $area = [Windows.Forms.Screen]::PrimaryScreen.Bounds
    $picture = [Drawing.Bitmap]::new($area.Width, $area.Height)
    [Drawing.Graphics]::FromImage($picture).CopyFromScreen($area.Location, [Drawing.Point]::Empty, $area.Size)
    $picture.Save("$share\$Name.png")
}

# Runs a small web server for a test in its own process. End it with Stop-Process, because Stop-Job waits for a request.
function Start-Server([scriptblock]$Server) {
    $code = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes("$Server"))
    Start-Process powershell "-NoProfile -EncodedCommand $code" -WindowStyle Hidden -PassThru
    Start-Sleep 2
}
