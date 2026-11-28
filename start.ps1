<#
.SYNOPSIS
Starts the Jothi Enterprises backend, customer website and admin console in one PowerShell session.
.DESCRIPTION
Uses the project's own Angular/npm and Java commands, reads ports from the project configuration,
checks that those ports are free, streams startup logs, waits for readiness, opens Chrome and keeps
all servers alive until you press Ctrl+C. No secret values are printed.
.PARAMETER NoBrowser
Start the servers without opening Chrome (useful for automation).
#>
param([switch]$NoBrowser)

$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$logs = Join-Path $repo 'logs\start'
New-Item -ItemType Directory -Force -Path $logs | Out-Null

function Get-CommandPath($primary, $fallbackName) {
  if ($primary -and (Test-Path $primary)) { return $primary }
  $cmd = Get-Command $fallbackName -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  throw "Could not find $fallbackName. Install it or adjust start.ps1."
}

function Load-DotEnv($path) {
  if (-not (Test-Path $path)) { return }
  foreach ($line in Get-Content $path) {
    if ($line -match '^\s*#') { continue }
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
      $name = $matches[1]
      $value = $matches[2].Trim().Trim('"').Trim("'")
      [Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
  }
}

function Assert-PortFree($port, $label) {
  $existing = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue |
    Select-Object -First 1
  if ($existing) {
    throw "$label port $port is already in use by PID $($existing.OwningProcess). Stop that service first (scripts\dev\stop-all.cmd)."
  }
}

function Wait-Ready($url, $label, $logPath, $seen, $deadlineSeconds) {
  $deadline = (Get-Date).AddSeconds($deadlineSeconds)
  while ((Get-Date) -lt $deadline) {
    if (Test-Path $logPath) {
      $lines = @(Get-Content $logPath -ErrorAction SilentlyContinue)
      if ($lines.Count -gt $seen.Value) {
        $lines[$seen.Value..($lines.Count - 1)] | ForEach-Object { Write-Host "  [$label] $_" }
        $seen.Value = $lines.Count
      }
    }
    try {
      $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
      if ($response.StatusCode -eq 200) { return $true }
    } catch { }
    Start-Sleep -Milliseconds 900
  }
  return $false
}

function Stop-StartedProcesses($list) {
  foreach ($p in $list) {
    if ($p -and -not $p.HasExited) {
      & taskkill /PID $p.Id /T /F 2>$null | Out-Null
    }
  }
}

# ---- Resolve configuration from the project itself ----
$customerAngular = Join-Path $repo 'apps\customer-web\angular.json'
$customerPort = 4200
if (Test-Path $customerAngular) {
  $cfg = Get-Content $customerAngular -Raw | ConvertFrom-Json
  $serveOptions = $cfg.projects.'customer-web'.architect.serve.options
  if ($serveOptions -and $serveOptions.port) { $customerPort = [int]$serveOptions.port }
}

$adminCmd = Join-Path $repo 'scripts\dev\admin.cmd'
$adminPort = 4201
if (Test-Path $adminCmd) {
  $match = Select-String -Path $adminCmd -Pattern '--port\s+(\d+)' | Select-Object -First 1
  if ($match) { $adminPort = [int]$match.Matches[0].Groups[1].Value }
}

$backendPort = 8080
if ($env:SERVER_PORT) { $backendPort = [int]$env:SERVER_PORT }

$customerUrl = "http://localhost:$customerPort"
$adminUrl = "http://localhost:$adminPort"
$healthUrl = "http://localhost:$backendPort/api/v1/health"

$java = Get-CommandPath (Join-Path $env:JAVA_HOME 'bin\java.exe') 'java.exe'
if (-not (Test-Path $java)) { $java = Get-CommandPath 'C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot\bin\java.exe' 'java.exe' }
$npm = Get-CommandPath 'C:\Program Files\nodejs\npm.cmd' 'npm.cmd'
$jar = Join-Path $repo 'backend\target\jothi-enterprises-backend-0.1.0-SNAPSHOT.jar'
if (-not (Test-Path $jar)) { throw "Backend jar not found: $jar. Build it first with mvn -DskipTests package." }

$chromeCandidates = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$chrome = $chromeCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

# Credentials are read from .env/user environment but never printed.
Load-DotEnv (Join-Path $repo '.env')

Write-Host 'Starting Herbal E-commerce Website...'
Assert-PortFree $backendPort 'Backend'
Assert-PortFree $customerPort 'Customer web'
Assert-PortFree $adminPort 'Admin web'

$started = @()
$backendLog = Join-Path $logs 'backend.log'
$customerLog = Join-Path $logs 'customer.log'
$adminLog = Join-Path $logs 'admin.log'
$seen = @{ backend = 0; customer = 0; admin = 0 }

try {
  Write-Host ''
  Write-Host '[BACKEND]'
  Write-Host 'Starting backend server...'
  $p = Start-Process -FilePath $java `
    -ArgumentList @('-jar', $jar, '--spring.profiles.active=local') `
    -WorkingDirectory (Join-Path $repo 'backend') -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput $backendLog -RedirectStandardError (Join-Path $logs 'backend.err.log')
  $started += $p
  if (-not (Wait-Ready $healthUrl 'BACKEND' $backendLog ([ref]$seen.backend) 180)) {
    throw "Backend failed to become ready. Check $backendLog"
  }
  Write-Host 'Backend running successfully.'

  Write-Host ''
  Write-Host '[FRONTEND]'
  Write-Host 'Starting customer website...'
  $p = Start-Process -FilePath $npm -ArgumentList @('run', 'start') `
    -WorkingDirectory (Join-Path $repo 'apps\customer-web') -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput $customerLog -RedirectStandardError (Join-Path $logs 'customer.err.log')
  $started += $p
  if (-not (Wait-Ready $customerUrl 'CUSTOMER' $customerLog ([ref]$seen.customer) 180)) {
    throw "Customer website failed to become ready. Check $customerLog"
  }
  Write-Host 'Customer website running successfully.'

  Write-Host 'Starting admin console...'
  $p = Start-Process -FilePath $npm -ArgumentList @('run', 'start', '--', '--port', "$adminPort") `
    -WorkingDirectory (Join-Path $repo 'apps\admin-web') -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput $adminLog -RedirectStandardError (Join-Path $logs 'admin.err.log')
  $started += $p
  if (-not (Wait-Ready $adminUrl 'ADMIN' $adminLog ([ref]$seen.admin) 180)) {
    throw "Admin console failed to become ready. Check $adminLog"
  }
  Write-Host 'Admin console running successfully.'

  Write-Host ''
  Write-Host '[BROWSER]'
  if ($NoBrowser) {
    Write-Host 'Browser launch skipped (-NoBrowser).'
  } elseif ($chrome) {
    Write-Host 'Opening Google Chrome...'
    Start-Process -FilePath $chrome -ArgumentList $customerUrl | Out-Null
  } else {
    Write-Host 'Google Chrome was not found; open the URL below manually.'
  }

  Write-Host ''
  Write-Host "Website URL: $customerUrl"
  Write-Host "Admin URL:   $adminUrl"
  Write-Host "API URL:     http://localhost:$backendPort/api/v1"
  Write-Host ''
  Write-Host 'Application is ready! Press Ctrl+C to stop all servers.'
  Write-Host "Logs: $logs"

  # Keep the session alive; Ctrl+C throws and the finally block stops everything.
  while ($true) { Start-Sleep -Seconds 5 }
}
finally {
  Write-Host ''
  Write-Host 'Stopping servers...'
  Stop-StartedProcesses $started
  Write-Host 'All servers stopped.'
}
