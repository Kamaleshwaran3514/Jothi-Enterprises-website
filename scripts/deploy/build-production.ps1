# Builds all production artifacts. Does not deploy anything.

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$node = 'C:\Program Files\nodejs\npm.cmd'
$env:NG_CLI_ANALYTICS = 'false'
$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot'
$env:Path = "D:\opencode\tools\apache-maven-3.9.9\bin;$env:JAVA_HOME\bin;C:\Program Files\nodejs;$env:Path"

Write-Host '== Backend =='
Push-Location (Join-Path $repo 'backend')
& mvn clean package -DskipTests
if ($LASTEXITCODE -ne 0) { throw 'Backend build failed' }
Pop-Location

foreach ($app in @('customer-web','admin-web','mobile')) {
  Write-Host "== $app =="
  Push-Location (Join-Path $repo "apps\$app")
  & $node run build
  if ($LASTEXITCODE -ne 0) { throw "$app build failed" }
  Pop-Location
}

Write-Host 'All production artifacts built successfully.'
Write-Host 'Customer: apps/customer-web/dist/customer-web/browser'
Write-Host 'Admin:    apps/admin-web/dist/admin-web/browser'
Write-Host 'Mobile:   apps/mobile/dist/mobile/browser'
