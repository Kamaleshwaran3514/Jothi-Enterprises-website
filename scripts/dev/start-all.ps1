# Starts the full Jothi Enterprises development stack.
# Safe to re-run: services already listening are left untouched.

$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repo = Split-Path -Parent (Split-Path -Parent $dir)
$logs = Join-Path $repo 'logs\dev'
New-Item -ItemType Directory -Force -Path $logs | Out-Null

$services = @(
  @{ name = 'SMTP catcher'; port = 1025; cmd = (Join-Path $dir 'smtp.cmd'); log = 'smtp.out.log' },
  @{ name = 'Backend';      port = 8080; cmd = (Join-Path $dir 'backend.cmd'); log = 'backend.out.log' },
  @{ name = 'Customer web'; port = 4200; cmd = (Join-Path $dir 'customer.cmd'); log = 'customer.out.log' },
  @{ name = 'Admin web';    port = 4201; cmd = (Join-Path $dir 'admin.cmd'); log = 'admin.out.log' },
  @{ name = 'Mobile web';   port = 4202; cmd = (Join-Path $dir 'mobile.cmd'); log = 'mobile.out.log' }
)

foreach ($svc in $services) {
  if (Get-NetTCPConnection -LocalPort $svc.port -State Listen -ErrorAction SilentlyContinue) {
    Write-Host "$($svc.name): already running on $($svc.port)"
    continue
  }
  if (-not (Test-Path $svc.cmd)) { throw "Launcher not found: $($svc.cmd)" }
  Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $svc.cmd -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $logs $svc.log) `
    -RedirectStandardError (Join-Path $logs ($svc.log -replace '\.log$', '.err.log'))
  Write-Host "$($svc.name): starting on $($svc.port) ..."
}

$deadline = (Get-Date).AddSeconds(120)
foreach ($svc in $services) {
  while ((Get-Date) -lt $deadline -and -not (Get-NetTCPConnection -LocalPort $svc.port -State Listen -ErrorAction SilentlyContinue)) {
    Start-Sleep -Milliseconds 800
  }
  if (-not (Get-NetTCPConnection -LocalPort $svc.port -State Listen -ErrorAction SilentlyContinue)) {
    Write-Error "$($svc.name) FAILED to start on port $($svc.port). Check $logs\$($svc.log)"
  } else {
    Write-Host "$($svc.name): UP on port $($svc.port)"
  }
}

try {
  $health = Invoke-RestMethod 'http://localhost:8080/api/v1/health' -TimeoutSec 5
  Write-Host "Backend health: $($health.data.status)"
  $fb = Invoke-RestMethod 'http://localhost:8080/api/v1/config/firebase' -TimeoutSec 5
  Write-Host "Firebase enabled: $($fb.data.enabled)"
} catch {
  Write-Error "Backend health check failed: $($_.Exception.Message)"
}

Write-Host ''
Write-Host 'Customer: http://localhost:4200'
Write-Host 'Admin:    http://localhost:4201'
Write-Host 'Mobile:   http://localhost:4202'
Write-Host 'API:      http://localhost:8080/api/v1'
