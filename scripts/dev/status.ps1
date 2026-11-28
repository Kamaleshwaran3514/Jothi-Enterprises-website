# Reports the state of the development stack.

foreach ($port in @(1025, 8080, 4200, 4201, 4202, 3306)) {
  $listening = [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
  Write-Host "$port listening=$listening"
}
try {
  $health = Invoke-RestMethod 'http://localhost:8080/api/v1/health' -TimeoutSec 4
  Write-Host "api=$($health.data.status)"
} catch { Write-Host 'api=DOWN' }
try {
  $fb = Invoke-RestMethod 'http://localhost:8080/api/v1/config/firebase' -TimeoutSec 4
  Write-Host "firebaseEnabled=$($fb.data.enabled) project=$($fb.data.projectId)"
} catch { Write-Host 'firebaseConfig=DOWN' }
Write-Host 'MySQL: not installed locally; app currently uses file-backed H2 (backend/data/jothi-local.mv.db)'
