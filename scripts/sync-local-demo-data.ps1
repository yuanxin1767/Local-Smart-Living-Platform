$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$SqlFile = Join-Path $Root "scripts\seed-local-demo-data.sql"

if (-not (Test-Path -LiteralPath $SqlFile)) {
    throw "Demo seed SQL was not found: $SqlFile"
}

function Invoke-Docker {
    param([string[]]$DockerArgs)

    & docker @DockerArgs
    if ($LASTEXITCODE -ne 0) {
        throw "Docker command failed: docker $($DockerArgs -join ' ')"
    }
}

Invoke-Docker @("cp", $SqlFile, "cityaihub-mysql:/tmp/seed-local-demo-data.sql")
Invoke-Docker @("exec", "cityaihub-mysql", "sh", "-lc", 'mysql --default-character-set=utf8mb4 -uroot -p"$MYSQL_ROOT_PASSWORD" hm-dianping < /tmp/seed-local-demo-data.sql')
Invoke-Docker @("exec", "cityaihub-redis", "sh", "-lc", 'redis-cli -a "$REDIS_PASSWORD" SET seckill:stock:2 100')

Write-Host "Local demo data synchronized. Voucher 2 is ready for the seckill flow."
Write-Host "Restart the backend after syncing so shop GEO coordinates are rebuilt from MySQL."
