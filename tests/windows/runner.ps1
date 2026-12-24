# Runs Sennit's test scripts inside the Windows test VM. Start it once per VM session:
#   powershell -ExecutionPolicy Bypass -File \\host.lan\Data\sennit\runner.ps1
# tests/windows/vm.py on Linux leaves a script in the shared folder as job.ps1 and reads the results.
# Files are opened by a fixed name, because Windows caches folder listings and misses what Linux adds.
$share = Split-Path -Parent $PSCommandPath
$host.UI.RawUI.WindowTitle = 'Sennit test runner'
Set-Content "$share\ready" (Get-Date -Format o)
while ($true) {
    if ([IO.File]::Exists("$share\job.ps1")) {
        $script = "$env:TEMP\sennit-job.ps1"
        Move-Item "$share\job.ps1" $script -Force
        Write-Host "$(Get-Date -Format T) running a test script"
        & powershell -NoProfile -ExecutionPolicy Bypass -File $script *> "$env:TEMP\sennit-job.txt"
        $code = $LASTEXITCODE
        Get-Content "$env:TEMP\sennit-job.txt" | Out-File "$share\output.txt" -Encoding utf8
        Set-Content "$share\exit.txt" $code   # written last, so its presence means finished
    }
    Start-Sleep -Milliseconds 500
}
