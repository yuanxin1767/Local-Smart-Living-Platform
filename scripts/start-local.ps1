param(
    [switch]$SyncDemoData,
    [switch]$NoBrowser,
    [string]$OpenUrl = "http://localhost:5173/"
)

$ErrorActionPreference = "Stop"

$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$EnvFile = Join-Path $Root ".env.local"

if (-not (Test-Path -LiteralPath $EnvFile)) {
    Write-Host ".env.local was not found. Create it from .env.example and fill your local settings first." -ForegroundColor Red
    Write-Host "Expected file: $EnvFile"
    exit 1
}

function Start-ProjectWindow {
    param(
        [string]$Title,
        [string]$ScriptPath
    )

    $Command = @"
`$Host.UI.RawUI.WindowTitle = '$Title'
Set-Location -LiteralPath '$Root'
& '$ScriptPath'
Write-Host ''
Write-Host '$Title exited. Press Enter to close this window.' -ForegroundColor Yellow
Read-Host | Out-Null
"@

    Start-Process powershell.exe -ArgumentList @(
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-NoExit",
        "-Command",
        $Command
    )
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

function Wait-LocalPort {
    param(
        [string]$Name,
        [string]$HostName,
        [int]$Port,
        [int]$TimeoutSeconds
    )

    Write-Host "Waiting for $Name at ${HostName}:${Port} ..." -ForegroundColor Cyan
    $Deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $Deadline) {
        if (Test-TcpPort -HostName $HostName -Port $Port) {
            Write-Host "$Name is ready at ${HostName}:${Port}." -ForegroundColor Green
            return $true
        }
        Start-Sleep -Seconds 1
    }

    Write-Host "$Name did not become ready within ${TimeoutSeconds}s. Check the $Name PowerShell window for logs." -ForegroundColor Yellow
    return $false
}

function Test-HttpOk {
    param(
        [string]$Url,
        [string]$Accept = "*/*"
    )

    try {
        $Response = Invoke-WebRequest -UseBasicParsing -Uri $Url -Headers @{ Accept = $Accept } -TimeoutSec 3
        return $Response.StatusCode -ge 200 -and $Response.StatusCode -lt 400
    }
    catch {
        return $false
    }
}

function Wait-HttpUrl {
    param(
        [string]$Name,
        [string]$Url,
        [int]$TimeoutSeconds,
        [string]$Accept = "*/*"
    )

    Write-Host "Waiting for $Name page at $Url ..." -ForegroundColor Cyan
    $Deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $Deadline) {
        if (Test-HttpOk -Url $Url -Accept $Accept) {
            Write-Host "$Name page is ready: $Url" -ForegroundColor Green
            return $true
        }
        Start-Sleep -Seconds 1
    }

    Write-Host "$Name page did not become ready within ${TimeoutSeconds}s. Browser will still open the target URL." -ForegroundColor Yellow
    return $false
}

Set-Location $Root

Write-Host "Starting Docker services ..." -ForegroundColor Cyan
& (Join-Path $PSScriptRoot "docker-up-local.ps1")

if ($SyncDemoData) {
    Write-Host "Syncing local demo data ..." -ForegroundColor Cyan
    # Keep demo data in the same MySQL instance configured for the backend.
    & (Join-Path $PSScriptRoot "sync-local-demo-data-mysql.ps1")
}

Write-Host "Checking backend and frontend ..." -ForegroundColor Cyan
$BackendHealthUrl = "http://localhost:8083/shop-type/list"
if (Test-HttpOk -Url $BackendHealthUrl -Accept "application/json") {
    Write-Host "Backend is already running; reusing it." -ForegroundColor Green
}
elseif (Test-TcpPort -HostName "localhost" -Port 8083) {
    Write-Host "Port 8083 is occupied, but the CityAIHub backend health check failed." -ForegroundColor Red
    Write-Host "Close the process using port 8083, then run this script again."
    exit 1
}
else {
    Start-ProjectWindow -Title "CityAIHub Backend" -ScriptPath (Join-Path $PSScriptRoot "run-backend-local.ps1")
    Start-Sleep -Seconds 2
}

if (Test-HttpOk -Url "http://localhost:5173/" -Accept "text/html") {
    Write-Host "Frontend is already running; reusing it." -ForegroundColor Green
}
elseif (Test-TcpPort -HostName "localhost" -Port 5173) {
    Write-Host "Port 5173 is occupied, but the CityAIHub frontend health check failed." -ForegroundColor Red
    Write-Host "Close the process using port 5173, then run this script again."
    exit 1
}
else {
    Start-ProjectWindow -Title "CityAIHub Frontend" -ScriptPath (Join-Path $PSScriptRoot "run-frontend-local.ps1")
}

if (-not $NoBrowser) {
    Wait-LocalPort -Name "Backend" -HostName "localhost" -Port 8083 -TimeoutSeconds 90 | Out-Null
    Wait-HttpUrl -Name "Backend API" -Url $BackendHealthUrl -TimeoutSeconds 90 -Accept "application/json" | Out-Null
    Wait-LocalPort -Name "Frontend" -HostName "localhost" -Port 5173 -TimeoutSeconds 30 | Out-Null
    Wait-HttpUrl -Name "Frontend" -Url $OpenUrl -TimeoutSeconds 30 -Accept "text/html" | Out-Null
    Write-Host "Opening $OpenUrl ..." -ForegroundColor Cyan
    Start-Process $OpenUrl
}

Write-Host ""
Write-Host "Startup commands have been launched." -ForegroundColor Green
Write-Host "Keep the backend and frontend PowerShell windows open while using the project."
Write-Host "Frontend: $OpenUrl"
Write-Host "Backend:  http://localhost:8083"
