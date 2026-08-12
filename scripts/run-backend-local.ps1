$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$EnvFile = Join-Path $Root ".env.local"
$ExampleEnvFile = Join-Path $Root ".env.example"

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
    if (-not $Url) {
        return @{ Host = "localhost"; Port = 3306 }
    }

    if ($Url -match "jdbc:mysql://(?<host>[^:/?]+)(:(?<port>\d+))?") {
        $Port = 3306
        if ($Matches["port"]) {
            $Port = [int]$Matches["port"]
        }
        return @{ Host = $Matches["host"]; Port = $Port }
    }

    return @{ Host = "localhost"; Port = 3306 }
}

if (-not (Test-Path -LiteralPath $EnvFile)) {
    if (Test-Path -LiteralPath $ExampleEnvFile) {
        Copy-Item -LiteralPath $ExampleEnvFile -Destination $EnvFile
    }
    Write-Host "Created .env.local. Please edit MYSQL_PASSWORD and other local settings, then run this script again." -ForegroundColor Yellow
    Write-Host "Config file: $EnvFile"
    exit 1
}

Import-DotEnv -Path $EnvFile

$UploadDir = $env:HMDP_IMAGE_UPLOAD_DIR
if (-not $UploadDir) {
    $UploadDir = "uploads/imgs"
}
if (-not [System.IO.Path]::IsPathRooted($UploadDir)) {
    $UploadDir = Join-Path $Root $UploadDir
}
New-Item -ItemType Directory -Path $UploadDir -Force | Out-Null

$Mysql = Get-MysqlHostPort
if (-not (Test-TcpPort -HostName $Mysql.Host -Port $Mysql.Port)) {
    Write-Host "MySQL is not reachable at $($Mysql.Host):$($Mysql.Port)." -ForegroundColor Red
    Write-Host "Start MySQL, create/import the database, then run this script again."
    Write-Host "Import files:"
    Write-Host "  src/main/resources/db/hmdp.sql"
    Write-Host "  src/main/resources/db/ai-agent.sql"
    exit 1
}

$RedisHost = if ($env:REDIS_HOST) { $env:REDIS_HOST } else { "localhost" }
$RedisPort = if ($env:REDIS_PORT) { [int]$env:REDIS_PORT } else { 6379 }
if (-not (Test-TcpPort -HostName $RedisHost -Port $RedisPort)) {
    Write-Host "Redis is not reachable at ${RedisHost}:${RedisPort}." -ForegroundColor Red
    Write-Host "Docker example:"
    Write-Host "  docker run --name cityai-redis -p 6379:6379 -d redis:7"
    exit 1
}

$RocketMqNameServer = if ($env:ROCKETMQ_NAME_SERVER) { $env:ROCKETMQ_NAME_SERVER } else { "localhost:9876" }
$RocketMqHost = $RocketMqNameServer
$RocketMqPort = 9876
if ($RocketMqNameServer -match "^(?<host>[^:]+):(?<port>\d+)$") {
    $RocketMqHost = $Matches["host"]
    $RocketMqPort = [int]$Matches["port"]
}
if (-not (Test-TcpPort -HostName $RocketMqHost -Port $RocketMqPort)) {
    Write-Host "RocketMQ NameServer is not reachable at ${RocketMqHost}:${RocketMqPort}." -ForegroundColor Red
    Write-Host "Run scripts/docker-up-local.ps1 or scripts/start-local.cmd to start local Docker services."
    exit 1
}

$MilvusHost = if ($env:SPRING_AI_MILVUS_HOST) { $env:SPRING_AI_MILVUS_HOST } else { "localhost" }
$MilvusPort = if ($env:SPRING_AI_MILVUS_PORT) { [int]$env:SPRING_AI_MILVUS_PORT } else { 19530 }
if (-not (Test-TcpPort -HostName $MilvusHost -Port $MilvusPort)) {
    Write-Host "Milvus is not reachable at ${MilvusHost}:${MilvusPort}." -ForegroundColor Yellow
    Write-Host "Starting backend with Milvus/RAG vector search disabled; core shop, blog, coupon, order, and payment APIs remain available." -ForegroundColor Yellow
    [Environment]::SetEnvironmentVariable("AI_AGENT_RAG_MILVUS_ENABLED", "false", "Process")
    [Environment]::SetEnvironmentVariable("SPRING_AI_VECTORSTORE_TYPE", "none", "Process")
    [Environment]::SetEnvironmentVariable("AI_AGENT_BOOTSTRAP_ENABLED", "false", "Process")
}

Set-Location $Root
Write-Host "Starting backend with .env.local ..." -ForegroundColor Cyan
& mvn.cmd "-Dmaven.test.skip=true" spring-boot:run
