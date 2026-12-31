# Runs Sennit's test scripts inside the Windows test VM. Start it once per VM session:
#   powershell -ExecutionPolicy Bypass -File \\host.lan\Data\sennit\runner.ps1
# tests/windows/vm.py on Linux leaves a script in the shared folder as job-<number>.ps1 and reads the results.
# Windows keeps the contents of a file it has read, and does not see that Linux changed it: it ran an older script or half
# of a new one. No setting stops that, but a new name is always read right. So every run gives its files new names.
$share = Split-Path -Parent $PSCommandPath
# The list of names must not be kept either.
try { Set-SmbClientConfiguration -FileInfoCacheLifetime 0 -FileNotFoundCacheLifetime 0 -DirectoryCacheLifetime 0 -OplocksDisabled $false -Force } catch { Write-Host "Windows keeps the list of files: $_" }
$host.UI.RawUI.WindowTitle = 'Sennit test runner'
Set-Content "$share\ready" (Get-Date -Format o)
while ($true) {
    $job = [IO.Directory]::GetFiles($share, 'job-*.ps1') | Select-Object -First 1
    if ($job) {
        $number = [IO.Path]::GetFileNameWithoutExtension($job).Substring(4)
        $script = "$env:TEMP\sennit-job.ps1"
        [IO.File]::WriteAllText($script, [IO.File]::ReadAllText($job), [Text.UTF8Encoding]::new($true))
        Remove-Item $job -Force
        Write-Host "$(Get-Date -Format T) running a test script"
        & powershell -NoProfile -ExecutionPolicy Bypass -File $script *> "$env:TEMP\sennit-job.txt"
        $code = $LASTEXITCODE
        Get-Content "$env:TEMP\sennit-job.txt" | Out-File "$share\output.txt" -Encoding utf8
        Set-Content "$share\exit.txt" "$code $number"  # written last, so its presence means finished
    }
    Start-Sleep -Milliseconds 500
}
