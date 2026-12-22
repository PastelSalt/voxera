<#
Connects the deployed API to its Neon database. Run it yourself: the two connection strings are hidden as
you paste them, they go straight to Vercel, and nothing is written to a file.

    pwsh -File scripts\connect-database.ps1

It sets APP_KEY (only if Vercel has none), DATABASE_URL and MIGRATION_DATABASE_URL for production, then
offers to create or update the tables. Redeploy afterwards with: vercel deploy --prod
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$server = Join-Path $root 'server'

# Without -Replace, Vercel refuses to overwrite a variable that already exists.
function Set-ProductionSecret([string]$Name, [string]$Value, [switch]$Replace) {
    $overwrite = if ($Replace) { '--force' }
    vercel env add $Name production --value $Value --sensitive --yes $overwrite | Out-Null
    if ($LASTEXITCODE) { throw "Vercel did not accept $Name." }
    Write-Host "Saved $Name."
}

if (-not (Test-Path "$server\vendor")) { throw 'Run "composer install" in server first.' }

Push-Location $root
try {
    $names = vercel env ls --environment production
    if ($LASTEXITCODE) { throw 'Vercel could not list the variables. Run "vercel login" and "vercel link" first.' }

    Write-Host 'In the Neon console, open the voxera project and press Connect.'
    $pooled = (Read-Host -MaskInput 'Paste the connection string with "Connection pooling" ON').Trim()
    $direct = (Read-Host -MaskInput 'Paste the connection string with "Connection pooling" OFF').Trim()
    if ($pooled -notmatch '^postgres(ql)?://\S+-pooler\.') { throw 'The first one is not a pooled connection string. Nothing was changed.' }
    if ($direct -notmatch '^postgres(ql)?://\S+$' -or $direct -match '-pooler\.') { throw 'The second one is not a direct connection string. Nothing was changed.' }

    # Replacing the key would make everything already encrypted with it unreadable.
    if ($names -match '^\s*APP_KEY\s') {
        Write-Host 'APP_KEY is already set. It was left as it is.'
    } else {
        Push-Location $server
        try { $key = php artisan key:generate --show } finally { Pop-Location }
        if ($LASTEXITCODE -or $key -notmatch '^base64:') { throw 'Could not make an APP_KEY.' }
        Set-ProductionSecret 'APP_KEY' $key
        Set-Clipboard $key
        Write-Host 'APP_KEY is also on your clipboard. Save it in your password manager: Vercel will not show it again.'
        Read-Host 'Press Enter once it is saved'
        Set-Clipboard ' '
    }
    Set-ProductionSecret 'DATABASE_URL' $pooled -Replace
    Set-ProductionSecret 'MIGRATION_DATABASE_URL' $direct -Replace

    if ((Read-Host 'Create or update the tables in this Neon database now? (y/N)') -ne 'y') {
        Write-Host 'The tables were not touched.'
        return
    }
    $previous = @{ DB_CONNECTION = $env:DB_CONNECTION; DATABASE_URL = $env:DATABASE_URL; DB_URL = $env:DB_URL }
    Push-Location $server
    try {
        # A cached configuration would ignore these variables and migrate the local database instead.
        php artisan config:clear | Out-Null
        $env:DB_CONNECTION = 'pgsql'
        $env:DATABASE_URL = $direct
        $env:DB_URL = $direct
        php artisan migrate --force
        if ($LASTEXITCODE) { throw 'The migration failed. The message above says why.' }
    } finally {
        foreach ($name in $previous.Keys) { [Environment]::SetEnvironmentVariable($name, $previous[$name]) }
        Pop-Location
    }
    Write-Host 'Done. Redeploy so the site picks up the new values: vercel deploy --prod'
} finally {
    Pop-Location
}
