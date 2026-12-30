param(
    [string]$Python = "python"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -Path "scripts/validate-all.ps1")) {
    Write-Error "Run this script from the repository root."
    exit 1
}

$checks = @(
    @("validate-tools.ps1"),
    @("validate-toolsets.ps1"),
    @("validate-workflows.ps1"),
    @("validate-skills.ps1"),
    @("validate-skills.ps1", "-Root", "Skill.md"),
    @("validate-skills-index.ps1")
)

# mcp-tools/ is a separate local copy and is not part of this repository.
if (Test-Path -Path "mcp-tools") {
    $checks += , @("test-mcp-tools.ps1", "-Python", $Python)
} else {
    "Skipped MCP tool tests: mcp-tools/ is not present."
}

$failed = @()
foreach ($check in $checks) {
    $script, $scriptArgs = $check
    powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\$script" @scriptArgs
    if ($LASTEXITCODE -ne 0) { $failed += ($check -join " ") }
}

if ($failed.Count -gt 0) {
    "Validation failed: " + ($failed -join ", ")
    exit 1
}

"All validations passed."
