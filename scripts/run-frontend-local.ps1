$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$EnvFile = Join-Path $Root ".env.local"
$FrontendDir = Join-Path $Root "frontend-vue"

function Import-DotEnv {
    param([string]$Path)

    Get-Content -LiteralPath $Path | ForEach-Object {
        $Line = $_.Trim()
        if ($Line.Length -eq 0 -or $Line.StartsWith("#")) {
            return
        }

        $EqualsIndex = $Line.IndexOf("=")
        if ($EqualsIndex -le 0) {
            return
        }

        $Name = $Line.Substring(0, $EqualsIndex).Trim()
        $Value = $Line.Substring($EqualsIndex + 1).Trim()
        if (($Value.StartsWith('"') -and $Value.EndsWith('"')) -or ($Value.StartsWith("'") -and $Value.EndsWith("'"))) {
            $Value = $Value.Substring(1, $Value.Length - 2)
        }

        [Environment]::SetEnvironmentVariable($Name, $Value, "Process")
    }
}

if (Test-Path -LiteralPath $EnvFile) {
    Import-DotEnv -Path $EnvFile
}

Set-Location $FrontendDir

if (-not (Test-Path -LiteralPath (Join-Path $FrontendDir "node_modules"))) {
    Write-Host "Installing frontend dependencies ..." -ForegroundColor Cyan
    & npm.cmd install --cache .npm-cache
}

Write-Host "Starting frontend dev server ..." -ForegroundColor Cyan
& npm.cmd run dev
