[CmdletBinding()]
param(
    [string]$OutputDir = "",
    [string]$WslDistro = "",
    [switch]$BuildWindows = $false,
    [switch]$OnlyWindows = $false,
    [switch]$PackageZip = $false
)

$ErrorActionPreference = "Stop"

$ProjectDir = (Resolve-Path $PSScriptRoot).Path
$CargoTomlPath = "$ProjectDir\Cargo.toml"
$BinaryName = "webservice"
if (Test-Path $CargoTomlPath) {
    $tomlContent = Get-Content $CargoTomlPath -Raw
    if ($tomlContent -match 'name\s*=\s*"([^"]+)"') {
        $BinaryName = $Matches[1]
    }
}
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$WslWorkDir = "/tmp/$BinaryName-export-$Timestamp"

if (-not $OutputDir) {
    $OutputDir = "$ProjectDir\dist"
}

$OutputDirPath = [System.IO.Path]::GetFullPath($OutputDir)
if (-not (Test-Path $OutputDirPath)) {
    New-Item -ItemType Directory -Path $OutputDirPath -Force | Out-Null
}

$CommitHash = git -C "$ProjectDir" rev-parse --short HEAD 2>$null
if (-not $CommitHash) {
    $CommitHash = $Timestamp
}
$CommitSummary = git -C "$ProjectDir" log -1 --format="%h - %s (%cr) <%an>" 2>$null

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host " 📚  School Scheduler (webService) Binary Exporter" -ForegroundColor Cyan
Write-Host " Output: $OutputDirPath" -ForegroundColor Cyan
if ($CommitSummary) {
    Write-Host " Commit: $CommitSummary" -ForegroundColor Cyan
}
Write-Host "================================================================" -ForegroundColor Cyan

function Convert-ToWslPath {
    param([Parameter(Mandatory = $true)][string]$Path)

    if (-not $Path) { return "" }
    if ($Path.StartsWith("/") -or $Path.StartsWith("~")) { return $Path }

    $fullWinPath = if (Test-Path $Path) { (Resolve-Path $Path).Path } else { $Path }
    if ($fullWinPath -match "^([a-zA-Z]):\\?(.*)$") {
        $driveLetter = $Matches[1].ToLower()
        $subPath = $Matches[2] -replace "\\", "/"
        return "/mnt/$driveLetter/$subPath"
    }

    try {
        $wslOut = if ($WslDistro) { & wsl.exe -d $WslDistro -- wslpath -a -u "$fullWinPath" 2>$null } else { & wsl.exe -- wslpath -a -u "$fullWinPath" 2>$null }
        if ($wslOut) { return ($wslOut | Out-String).Trim() }
    }
    catch {}

    throw "Failed to convert path to WSL format: $Path"
}

function Invoke-WSL {
    param([Parameter(Mandatory = $true)][string]$Command)

    $envSetup = "[ -f `"`$HOME/.cargo/env`" ] && . `"`$HOME/.cargo/env`"; export PATH=`"`$HOME/.cargo/bin:`$PATH`""
    $fullScript = "set -e`n$envSetup`n$Command"

    $processInfo = New-Object System.Diagnostics.ProcessStartInfo
    $processInfo.FileName = "wsl.exe"
    if ($WslDistro) {
        $processInfo.Arguments = "-d $WslDistro -- bash -s"
    } else {
        $processInfo.Arguments = "-- bash -s"
    }
    $processInfo.RedirectStandardInput = $true
    $processInfo.UseShellExecute = $false

    $process = [System.Diagnostics.Process]::Start($processInfo)
    $writer = [System.IO.StreamWriter]$process.StandardInput
    $writer.Write($fullScript)
    $writer.Close()
    $process.WaitForExit()

    if ($process.ExitCode -ne 0) {
        throw "WSL command failed with exit code $($process.ExitCode)"
    }
}

$succeeded = $false

try {
    # 1. Linux release binary build (WSL)
    if (-not $OnlyWindows) {
        Write-Host "`n[1/3] Building Linux release binary in WSL..." -ForegroundColor Yellow
        $wslProjectPath = Convert-ToWslPath -Path $ProjectDir
        $wslOutputPath = Convert-ToWslPath -Path $OutputDirPath

        $wslLines = @(
            "if ! command -v cargo >/dev/null 2>&1; then",
            "    echo '[ERROR] Rust/Cargo is not installed or not in PATH in WSL.' >&2",
            "    exit 127",
            "fi",
            "rm -rf '$WslWorkDir'",
            "mkdir -p '$WslWorkDir'",
            "cd '$wslProjectPath'",
            "if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then",
            "    git archive HEAD | tar -xf - -C '$WslWorkDir'",
            "else",
            "    cp -r . '$WslWorkDir'",
            "fi",
            "cd '$WslWorkDir'",
            "cargo build --release --bin '$BinaryName'",
            "mkdir -p '$wslOutputPath'",
            "cp '$WslWorkDir/target/release/$BinaryName' '$wslOutputPath/$BinaryName'",
            "chmod +x '$wslOutputPath/$BinaryName'"
        )

        Invoke-WSL ($wslLines -join "`n")
        Write-Host "  -> Linux binary exported: $OutputDirPath\$BinaryName (Linux x86_64 compatible)" -ForegroundColor Green
    }
    else {
        Write-Host "`n[1/3] Skipping Linux binary build (-OnlyWindows specified)" -ForegroundColor Gray
    }

    # 2. Windows release binary build
    if ($BuildWindows -or $OnlyWindows) {
        Write-Host "`n[2/3] Building Windows release binary ($BinaryName.exe)..." -ForegroundColor Yellow
        cargo build --release --bin $BinaryName
        Copy-Item "$ProjectDir\target\release\$BinaryName.exe" "$OutputDirPath\$BinaryName.exe" -Force
        Write-Host "  -> Windows binary exported: $OutputDirPath\$BinaryName.exe" -ForegroundColor Green
    }
    else {
        Write-Host "`n[2/3] Skipping Windows binary build (use -BuildWindows or -OnlyWindows to enable)" -ForegroundColor Gray
    }

    # 3. Distribution Packaging
    if ($PackageZip) {
        Write-Host "`n[3/3] Packaging distribution archive..." -ForegroundColor Yellow
        $pkgDir = "$OutputDirPath\webservice-package"
        if (Test-Path $pkgDir) { Remove-Item $pkgDir -Recurse -Force }
        New-Item -ItemType Directory -Path $pkgDir -Force | Out-Null

        if (Test-Path "$OutputDirPath\$BinaryName") {
            Copy-Item "$OutputDirPath\$BinaryName" "$pkgDir\$BinaryName" -Force
        }
        if (Test-Path "$OutputDirPath\$BinaryName.exe") {
            Copy-Item "$OutputDirPath\$BinaryName.exe" "$pkgDir\$BinaryName.exe" -Force
        }
        if (Test-Path "$ProjectDir\static") {
            Copy-Item "$ProjectDir\static" "$pkgDir\static" -Recurse -Force
        }
        if (Test-Path "$ProjectDir\migrations") {
            Copy-Item "$ProjectDir\migrations" "$pkgDir\migrations" -Recurse -Force
        }
        if (Test-Path "$ProjectDir\.env.example") {
            Copy-Item "$ProjectDir\.env.example" "$pkgDir\.env.example" -Force
        }
        if (Test-Path "$ProjectDir\README.md") {
            Copy-Item "$ProjectDir\README.md" "$pkgDir\README.md" -Force
        }

        $zipPath = "$OutputDirPath\webservice-$CommitHash.zip"
        if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
        Compress-Archive -Path "$pkgDir\*" -DestinationPath $zipPath -Force
        Remove-Item $pkgDir -Recurse -Force

        Write-Host "  -> Distribution ZIP created: $zipPath" -ForegroundColor Green
    }
    else {
        Write-Host "`n[3/3] Skipping ZIP packaging (use -PackageZip to enable)" -ForegroundColor Gray
    }

    $succeeded = $true
}
catch {
    Write-Host "`n[ERROR] Export failed: $_" -ForegroundColor Red
    throw
}
finally {
    if (-not $OnlyWindows) {
        try {
            Invoke-WSL "rm -rf '$WslWorkDir'"
        }
        catch {}
    }

    if ($succeeded) {
        Write-Host "`n================================================================" -ForegroundColor Cyan
        Write-Host " 📚  Binaries successfully exported to: $OutputDirPath" -ForegroundColor Cyan
        Get-ChildItem -Path $OutputDirPath | Format-Table Name, Length, LastWriteTime -AutoSize
        Write-Host "================================================================" -ForegroundColor Cyan
    }
}
