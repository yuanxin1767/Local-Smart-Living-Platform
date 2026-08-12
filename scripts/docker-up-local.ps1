$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$EnvFile = Join-Path $Root ".env.local"

if (-not (Test-Path -LiteralPath $EnvFile)) {
    throw ".env.local was not found. Create it from .env.example first."
}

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

function Invoke-LocalCompose {
    param([string[]]$ComposeArgs)

    $PreviousErrorActionPreference = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    & docker compose version > $null 2> $null
    $ComposeAvailable = $LASTEXITCODE -eq 0
    $ErrorActionPreference = $PreviousErrorActionPreference

    if ($ComposeAvailable) {
        & docker compose @ComposeArgs
        if ($LASTEXITCODE -ne 0) {
            throw "docker compose failed with exit code ${LASTEXITCODE}: $($ComposeArgs -join ' ')"
        }
        return
    }

    & docker-compose @ComposeArgs
    if ($LASTEXITCODE -ne 0) {
        throw "docker-compose failed with exit code ${LASTEXITCODE}: $($ComposeArgs -join ' ')"
    }
}

function Test-TcpPort {
    param(
        [string]$HostName,
        [int]$Port
    )

    try {
        $Client = New-Object System.Net.Sockets.TcpClient
        $Connect = $Client.BeginConnect($HostName, $Port, $null, $null)
        $Connected = $Connect.AsyncWaitHandle.WaitOne(1000, $false)
        if ($Connected) {
            $Client.EndConnect($Connect)
        }
        $Client.Close()
        return $Connected
    }
    catch {
        return $false
    }
}

function Get-MysqlHostPort {
    $Url = $env:MYSQL_URL
    if ($Url -and $Url -match "jdbc:mysql://(?<host>[^:/?]+)(:(?<port>\d+))?") {
        $Port = 3306
        if ($Matches["port"]) {
            $Port = [int]$Matches["port"]
        }
        return @{ Host = $Matches["host"]; Port = $Port }
    }

    $PortFromEnv = if ($env:MYSQL_PORT) { [int]$env:MYSQL_PORT } else { 3306 }
    return @{ Host = "localhost"; Port = $PortFromEnv }
}

Set-Location $Root
Import-DotEnv -Path $EnvFile

$Mysql = Get-MysqlHostPort
$ComposeServices = @(
    "mysql",
    "redis",
    "rocketmq-namesrv",
    "rocketmq-broker",
    "rocketmq-init",
    "milvus-etcd",
    "milvus-minio",
    "milvus-standalone"
)

if (Test-TcpPort -HostName $Mysql.Host -Port $Mysql.Port) {
    Write-Host "MySQL is already reachable at $($Mysql.Host):$($Mysql.Port); skipping Docker mysql to avoid port conflicts." -ForegroundColor Yellow
    $ComposeServices = $ComposeServices | Where-Object { $_ -ne "mysql" }
}

$UpArgs = @("--env-file", ".env.local", "up", "-d") + $ComposeServices
Invoke-LocalCompose $UpArgs
Invoke-LocalCompose @("--env-file", ".env.local", "ps")
