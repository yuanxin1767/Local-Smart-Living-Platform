$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$EnvFile = Join-Path $Root ".env.local"
$SqlFile = Join-Path $Root "scripts\seed-local-demo-data.sql"

if (-not (Test-Path -LiteralPath $EnvFile)) {
    throw ".env.local was not found. Create it from .env.example first."
}

if (-not (Test-Path -LiteralPath $SqlFile)) {
    throw "Demo seed SQL was not found: $SqlFile"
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

function Get-MysqlConnection {
    $HostName = "localhost"
    $Port = 3306
    $Database = "hm-dianping"

    if ($env:MYSQL_URL -and $env:MYSQL_URL -match "jdbc:mysql://(?<host>[^:/?]+)(:(?<port>\d+))?/(?<database>[^?]+)") {
        $HostName = $Matches["host"]
        if ($Matches["port"]) {
            $Port = [int]$Matches["port"]
        }
        if ($Matches["database"]) {
            $Database = $Matches["database"]
        }
    }
    elseif ($env:MYSQL_PORT) {
        $Port = [int]$env:MYSQL_PORT
    }

    return @{
        Host = $HostName
        Port = $Port
        Database = $Database
        User = if ($env:MYSQL_USERNAME) { $env:MYSQL_USERNAME } else { "root" }
        Password = if ($env:MYSQL_PASSWORD) { $env:MYSQL_PASSWORD } else { throw "Set MYSQL_PASSWORD before running this script." }
    }
}

Import-DotEnv -Path $EnvFile
$Mysql = Get-MysqlConnection
$MysqlExe = (Get-Command mysql.exe -ErrorAction Stop).Source

$PreviousMysqlPwd = $env:MYSQL_PWD
$MysqlInputFile = $null
try {
    $env:MYSQL_PWD = $Mysql.Password

    # Let mysql read the UTF-8 file directly. Windows PowerShell 5 native
    # pipelines otherwise transcode Chinese text through the active code page.
    # A temporary ASCII-only path also avoids mysql SOURCE issues with Chinese paths.
    $MysqlInputFile = New-TemporaryFile
    Copy-Item -LiteralPath $SqlFile -Destination $MysqlInputFile.FullName -Force
    $MysqlSqlFile = $MysqlInputFile.FullName.Replace("\", "/")
    $SourceCommand = "source $MysqlSqlFile"
    & $MysqlExe --default-character-set=utf8mb4 -h $Mysql.Host -P $Mysql.Port -u $Mysql.User --execute=$SourceCommand
    if ($LASTEXITCODE -ne 0) {
        throw "mysql import failed with exit code $LASTEXITCODE"
    }

    $CheckSql = "SELECT type_id, COUNT(*) FROM ``$($Mysql.Database)``.tb_shop GROUP BY type_id ORDER BY type_id;"
    $Counts = $CheckSql | & $MysqlExe --default-character-set=utf8mb4 -h $Mysql.Host -P $Mysql.Port -u $Mysql.User -N
    if ($LASTEXITCODE -ne 0) {
        throw "mysql verification failed with exit code $LASTEXITCODE"
    }

    $MapCheckSql = @"
SELECT 'generated_shop_count', COUNT(*) FROM ``$($Mysql.Database)``.tb_shop WHERE id >= 1000;
SELECT 'generated_type_count', COUNT(DISTINCT type_id) FROM ``$($Mysql.Database)``.tb_shop WHERE id >= 1000;
SELECT 'missing_coordinate_count', COUNT(*) FROM ``$($Mysql.Database)``.tb_shop WHERE id >= 1000 AND (x IS NULL OR y IS NULL);
SELECT 'mojibake_text_count', COUNT(*) FROM ``$($Mysql.Database)``.tb_shop
WHERE id >= 1000 AND (name LIKE '%?%' OR area LIKE '%?%' OR address LIKE '%?%');
SELECT 'max_city_offset_degree', ROUND(MAX(GREATEST(ABS(shop.x - city.x), ABS(shop.y - city.y))), 6)
FROM ``$($Mysql.Database)``.tb_shop shop
JOIN (
  SELECT 1000 + city.city_order * 100 + seed.type_id * 10 + seed.seed_order AS id, city.x, city.y
  FROM (
    SELECT 0 AS city_order, 116.4074 AS x, 39.9042 AS y
    UNION ALL SELECT 1, 121.4737, 31.2304
    UNION ALL SELECT 2, 113.2644, 23.1291
    UNION ALL SELECT 3, 114.0579, 22.5431
    UNION ALL SELECT 4, 120.1551, 30.2741
  ) city
  CROSS JOIN (
    SELECT 1 AS type_id, 1 AS seed_order
    UNION ALL SELECT 1, 2
    UNION ALL SELECT 2, 1
    UNION ALL SELECT 2, 2
    UNION ALL SELECT 3, 1
    UNION ALL SELECT 3, 2
    UNION ALL SELECT 4, 1
    UNION ALL SELECT 4, 2
    UNION ALL SELECT 5, 1
    UNION ALL SELECT 5, 2
    UNION ALL SELECT 6, 1
    UNION ALL SELECT 6, 2
    UNION ALL SELECT 7, 1
    UNION ALL SELECT 7, 2
    UNION ALL SELECT 8, 1
    UNION ALL SELECT 8, 2
    UNION ALL SELECT 9, 1
    UNION ALL SELECT 9, 2
    UNION ALL SELECT 10, 1
    UNION ALL SELECT 10, 2
  ) seed
) city ON city.id = shop.id
WHERE shop.id >= 1000;
"@
    $MapChecks = $MapCheckSql | & $MysqlExe --default-character-set=utf8mb4 -h $Mysql.Host -P $Mysql.Port -u $Mysql.User -N
    if ($LASTEXITCODE -ne 0) {
        throw "mysql map verification failed with exit code $LASTEXITCODE"
    }

    Write-Host "Local MySQL demo data synchronized."
    Write-Host "Shop counts by type:"
    $Counts | ForEach-Object { Write-Host "  $_" }
    Write-Host "Map coordinate checks:"
    $MapChecks | ForEach-Object { Write-Host "  $_" }
    Write-Host "Restart the backend so Redis GEO and Bloom filter are rebuilt from MySQL."
}
finally {
    $env:MYSQL_PWD = $PreviousMysqlPwd
    if ($MysqlInputFile -and (Test-Path -LiteralPath $MysqlInputFile.FullName)) {
        Remove-Item -LiteralPath $MysqlInputFile.FullName -Force
    }
}
