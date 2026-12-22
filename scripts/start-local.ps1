<#
Starts Voxera on this computer with demo data: API, queue worker, scheduler, Reverb and the web client.
Database, mail, file and broadcast settings are all set here, so a hosted service named in server\.env is
never used. Press Ctrl+C to stop everything.

    pwsh -File scripts\start-local.ps1
    pwsh -File scripts\start-local.ps1 -DatabaseUrl postgres://postgres@127.0.0.1:5432/voxera_local

Without -DatabaseUrl the data is kept in server\database\local.sqlite.
#>
param([string]$DatabaseUrl)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$server = Join-Path $root 'server'
$client = Join-Path $root 'client'

if (-not (Test-Path "$server\vendor")) { throw 'Run "composer install" in server first.' }
if (-not (Test-Path "$client\node_modules")) { throw 'Run "npm ci" in client first.' }
foreach ($port in 8000, 8080, 5173) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) { throw "Port $port is already in use." }
}
$php = & php -r 'echo PHP_BINARY;'
$node = (Get-Command node).Source

# 'null' is how Laravel reads "not set", and it wins over a value in server\.env.
$env:DB_URL = 'null'
$env:DATABASE_URL = 'null'
if ($DatabaseUrl) {
    if (([uri]$DatabaseUrl).Host -notin '127.0.0.1', 'localhost') { throw 'Only a database on this computer is allowed.' }
    $env:DB_CONNECTION = 'pgsql'
    $env:DATABASE_URL = $DatabaseUrl
    $env:DB_SSLMODE = 'disable'
} else {
    $env:DB_CONNECTION = 'sqlite'
    $env:DB_DATABASE = Join-Path $server 'database\local.sqlite'
    if (-not (Test-Path $env:DB_DATABASE)) { New-Item -ItemType File $env:DB_DATABASE | Out-Null }
}

$env:APP_ENV = 'local'
$env:APP_DEBUG = 'false'
$env:APP_URL = 'http://127.0.0.1:8000'
$env:FRONTEND_URL = 'http://127.0.0.1:5173'
$env:TRUSTED_PROXIES = 'null'
$env:LOG_CHANNEL = 'single'
$env:MAIL_MAILER = 'log'
$env:VOXERA_DISK = 'local'
$env:QUEUE_CONNECTION = 'database'
$env:CACHE_STORE = 'database'
$env:SESSION_DRIVER = 'database'
$env:BROADCAST_CONNECTION = 'reverb'
$env:REVERB_APP_ID = 'voxera-local'
$env:REVERB_APP_KEY = 'voxera-local-public'
$env:REVERB_APP_SECRET = [guid]::NewGuid().ToString('N')
$env:REVERB_HOST = '127.0.0.1'
$env:REVERB_PORT = '8080'
$env:REVERB_SCHEME = 'http'
$env:REVERB_ALLOWED_ORIGINS = '127.0.0.1,localhost'
$env:VITE_API_BASE_URL = '/api'
$env:VOXERA_DEV_API_TARGET = 'http://127.0.0.1:8000'
$env:VITE_REVERB_APP_KEY = $env:REVERB_APP_KEY
$env:VITE_REVERB_HOST = '127.0.0.1'
$env:VITE_REVERB_PORT = '8080'
$env:VITE_REVERB_SCHEME = 'http'
$env:VITE_E2EE_ENABLED = 'false'

Push-Location $server
try {
    if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env'; & $php artisan key:generate --force }
    # A cached configuration would ignore everything set above.
    & $php artisan config:clear
    & $php artisan migrate --force
    if ($LASTEXITCODE) { throw 'Migration failed.' }
    & $php artisan db:seed --class=DemoDataSeeder --force
    if ($LASTEXITCODE) { throw 'Demo data could not be added.' }
} finally { Pop-Location }

function Start-Part([string]$program, [string]$folder, [string[]]$arguments) {
    Start-Process -FilePath $program -WorkingDirectory $folder -ArgumentList $arguments -NoNewWindow -PassThru
}
$parts = @()
try {
    # The upload limits are PHP's, and its default of 2 MB is below the 10 MB the app accepts.
    $parts += Start-Part $php "$server\public" '-d', 'upload_max_filesize=11M', '-d', 'post_max_size=12M', '-S', '127.0.0.1:8000', '../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php'
    $parts += Start-Part $php $server 'artisan', 'queue:work', '--queue=default,exports', '--sleep=1'
    $parts += Start-Part $php $server 'artisan', 'schedule:work'
    $parts += Start-Part $php $server 'artisan', 'reverb:start', '--host=127.0.0.1', '--port=8080'
    $parts += Start-Part $node $client 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173', '--strictPort'

    Write-Host "`nVoxera: http://127.0.0.1:5173"
    Write-Host 'Demo sign-in: creator@demo.voxera.test or admin@demo.voxera.test, password VoxeraDemo123!'
    Write-Host "Mail is written to server\storage\logs\laravel.log. Ctrl+C stops everything.`n"
    while (-not ($parts | Where-Object HasExited)) { Start-Sleep -Seconds 1 }
    Write-Warning 'One part stopped, so the rest are being stopped too.'
} finally {
    $parts | Where-Object { -not $_.HasExited } | ForEach-Object { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }
}
