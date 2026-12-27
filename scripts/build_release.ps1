param(
    [string]$Python = "",
    [switch]$SkipZip
)

$ErrorActionPreference = "Stop"

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$ScriptsDir = Join-Path $RepoRoot "scripts"
$EntryScript = Join-Path $ScriptsDir "sync_gui.py"
$ReleaseDir = Join-Path $RepoRoot "dist\release"
$WorkDir = Join-Path $RepoRoot "build\pyinstaller"

if (-not $Python) {
    $VenvPy = Join-Path $RepoRoot ".venv\Scripts\python.exe"
    if (Test-Path -LiteralPath $VenvPy) {
        $Python = $VenvPy
    } else {
        $Python = "python"
    }
}

Write-Host "Using Python: $Python"
& $Python -c "import PySide6, PyInstaller" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Error "Missing PySide6 or PyInstaller in '$Python'. Install with: uv sync --frozen --extra gui --extra build"
    exit 1
}

if (Test-Path -LiteralPath $ReleaseDir) {
    Remove-Item -LiteralPath $ReleaseDir -Recurse -Force
}
if (Test-Path -LiteralPath $WorkDir) {
    Remove-Item -LiteralPath $WorkDir -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $ReleaseDir, $WorkDir | Out-Null

$AppName = "SkillAgentsSync"

# $Mode is "onedir" (folder, opens in ~1s) or "onefile" (single exe, unpacks ~100 MB to %TEMP% on every start).
function Build-App([string]$Mode) {
    & $Python -m PyInstaller `
        --noconfirm `
        --clean `
        --windowed `
        "--$Mode" `
        --name $AppName `
        --collect-data certifi `
        --paths $ScriptsDir `
        --distpath $ReleaseDir `
        --workpath (Join-Path $WorkDir $Mode) `
        --specpath (Join-Path $WorkDir $Mode) `
        $EntryScript
    if ($LASTEXITCODE -ne 0) {
        throw "PyInstaller ($Mode) failed with exit code $LASTEXITCODE"
    }
}

# onedir first: it creates dist\release\SkillAgentsSync\ ; onefile then adds dist\release\SkillAgentsSync.exe
Build-App "onedir"
Build-App "onefile"

$ExePath = Join-Path $ReleaseDir "$AppName.exe"
$FolderPath = Join-Path $ReleaseDir $AppName
foreach ($Expected in @($ExePath, (Join-Path $FolderPath "$AppName.exe"))) {
    if (-not (Test-Path -LiteralPath $Expected)) {
        throw "Expected output not found: $Expected"
    }
}

$Artifacts = @($ExePath)
if (-not $SkipZip) {
    # Recommended download: unzip, then open SkillAgentsSync\SkillAgentsSync.exe
    $ZipPath = Join-Path $ReleaseDir "$AppName-windows-x64.zip"
    Compress-Archive -Path $FolderPath -DestinationPath $ZipPath -Force
    $Artifacts += $ZipPath
}

$ChecksumFile = Join-Path $ReleaseDir "SHA256SUMS.txt"
$ChecksumLines = foreach ($File in $Artifacts) {
    $Hash = (Get-FileHash -Path $File -Algorithm SHA256).Hash.ToLowerInvariant()
    "$Hash  $(Split-Path -Leaf $File)"
}
Set-Content -Path $ChecksumFile -Value $ChecksumLines -Encoding UTF8

Write-Host "`nRelease artifacts created in ${ReleaseDir}:"
Get-ChildItem -LiteralPath $ReleaseDir | ForEach-Object {
    $Size = if ($_.PSIsContainer) { (Get-ChildItem -LiteralPath $_.FullName -Recurse -File | Measure-Object Length -Sum).Sum } else { $_.Length }
    Write-Host "  - $($_.Name) ($([Math]::Round($Size / 1MB, 2)) MB)"
}
