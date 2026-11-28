# Stops only the development services owned by these ports. Does not touch MySQL or other processes.

$ports = @(1025, 8080, 4200, 4201, 4202)
foreach ($port in $ports) {
  $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $conns) { Write-Host "${port}: not running"; continue }
  foreach ($procId in ($conns | Select-Object -ExpandProperty OwningProcess -Unique)) {
    try {
      Stop-Process -Id $procId -Force -ErrorAction Stop
      Write-Host "${port}: stopped process $procId"
    } catch {
      Write-Error "Could not stop process $procId on port ${port} : $($_.Exception.Message)"
    }
  }
}

