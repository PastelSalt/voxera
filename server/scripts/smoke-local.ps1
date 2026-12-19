param(
    [Uri]$BaseUrl = 'http://127.0.0.1:8000'
)

$ErrorActionPreference = 'Stop'
if (-not $BaseUrl.IsLoopback -or $BaseUrl.Scheme -notin @('http', 'https')) {
    throw 'This development smoke test only accepts a loopback HTTP address.'
}

$root = $BaseUrl.AbsoluteUri.TrimEnd('/')
$checks = [System.Collections.Generic.List[string]]::new()

function Test-Endpoint {
    param([string]$Path, [int]$Expected = 200, [string]$Method = 'GET', [hashtable]$Headers = @{}, $Body = $null)

    $arguments = @{
        Uri = "$root$Path"
        Method = $Method
        Headers = $Headers
        SkipHttpErrorCheck = $true
        MaximumRedirection = 0
    }
    if ($null -ne $Body) {
        $arguments.ContentType = 'application/json'
        $arguments.Body = $Body | ConvertTo-Json -Depth 10 -Compress
    }
    $response = Invoke-WebRequest @arguments
    if ([int]$response.StatusCode -ne $Expected) {
        throw "$Method $Path returned $($response.StatusCode), expected $Expected."
    }
    $checks.Add("$Method $Path — $Expected")
    if ($response.Content) {
        return $response.Content | ConvertFrom-Json
    }
}

$creatorHeaders = @{}
$adminHeaders = @{}
try {
    $null = Test-Endpoint '/api/health'
    $null = Test-Endpoint '/api/v1/health?deep=1'
    $null = Test-Endpoint '/api/v1/public/assessments/demo-feedback'
    $null = Test-Endpoint '/api/v1/public/events/demo-conference'
    $null = Test-Endpoint '/api/v1/public/live/DEMR23'
    $creator = Test-Endpoint '/api/v1/auth/login' 200 'POST' @{} @{
        email = 'creator@demo.voxera.test'; password = 'VoxeraDemo123!'
    }
    $creatorHeaders = @{ Authorization = "Bearer $($creator.token)" }
    $null = Test-Endpoint '/api/v1/auth/me' 200 'GET' $creatorHeaders
    $null = Test-Endpoint '/api/v1/assessments' 200 'GET' $creatorHeaders
    $null = Test-Endpoint '/api/v1/admin/overview' 403 'GET' $creatorHeaders
    $admin = Test-Endpoint '/api/v1/auth/login' 200 'POST' @{} @{
        email = 'admin@demo.voxera.test'; password = 'VoxeraDemo123!'
    }
    $adminHeaders = @{ Authorization = "Bearer $($admin.token)" }
    $null = Test-Endpoint '/api/v1/admin/overview' 200 'GET' $adminHeaders
} finally {
    if ($creatorHeaders.Count) { $null = Test-Endpoint '/api/v1/auth/logout' 204 'POST' $creatorHeaders }
    if ($adminHeaders.Count) { $null = Test-Endpoint '/api/v1/auth/logout' 204 'POST' $adminHeaders }
}
$checks | ForEach-Object { Write-Output $_ }
Write-Output "Passed $($checks.Count) HTTP checks."
