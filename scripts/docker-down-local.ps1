$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

function Invoke-LocalCompose {
    param([string[]]$ComposeArgs)

    & docker compose version *> $null
    if ($LASTEXITCODE -eq 0) {
        & docker compose @ComposeArgs
        return
    }

    & docker-compose @ComposeArgs
}

Set-Location $Root
Invoke-LocalCompose @("--env-file", ".env.local", "down")
