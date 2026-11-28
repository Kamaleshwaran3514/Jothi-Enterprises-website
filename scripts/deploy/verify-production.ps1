param([Parameter(Mandatory=$true)][string]$BackendUrl)

$ErrorActionPreference = 'Stop'
$base = $BackendUrl.TrimEnd('/') + '/api/v1'

try {
  $health = Invoke-RestMethod "$base/health" -TimeoutSec 10
  Write-Host "health=$($health.data.status)"
} catch { throw "Health check failed: $($_.Exception.Message)" }

$fb = Invoke-RestMethod "$base/config/firebase" -TimeoutSec 10
Write-Host "firebaseEnabled=$($fb.data.enabled) project=$($fb.data.projectId)"
if (-not $fb.data.enabled) { throw 'Firebase is not enabled in production' }

$products = Invoke-RestMethod "$base/products?page=0&size=1" -TimeoutSec 10
Write-Host "catalogueProducts=$($products.data.totalElements)"

Write-Host 'Production API verification passed.'
Write-Host 'Next: open the hosting URLs and verify Google sign-in, profile, cart and checkout in a real browser.'
