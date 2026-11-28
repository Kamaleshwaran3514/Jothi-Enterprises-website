# Deploys the built websites to Firebase Hosting. REQUIRES user approval before running.
# Prerequisites: firebase CLI installed, `firebase login`, and both Hosting sites created in the project.

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Push-Location $repo
firebase deploy --only hosting:customer,hosting:admin --project jothi-enterprises-7f60d
if ($LASTEXITCODE -ne 0) { throw 'Firebase Hosting deployment failed' }
Pop-Location
Write-Host 'Hosting deployment complete. Verify with scripts\deploy\verify-production.ps1'
