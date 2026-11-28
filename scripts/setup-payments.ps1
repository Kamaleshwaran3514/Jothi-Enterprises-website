# Stores Razorpay credentials in the current Windows user's environment.
# Nothing is written to the repository. Run from a normal PowerShell, then restart the backend
# from a NEW PowerShell window so the process inherits the values.

$ErrorActionPreference = 'Stop'
Write-Host 'Razorpay setup — test or live keys.'

$enabled = Read-Host 'Enable real payments? (y/N)'
if ($enabled -match '^[yY]') {
  $keyId = Read-Host 'Razorpay key ID'
  $keySecret = Read-Host 'Razorpay key secret' -AsSecureString
  $webhook = Read-Host 'Razorpay webhook secret' -AsSecureString
  $secretPlain = [System.Net.NetworkCredential]::new('', $keySecret).Password
  $webhookPlain = [System.Net.NetworkCredential]::new('', $webhook).Password

  setx RAZORPAY_ENABLED 'true' | Out-Null
  setx RAZORPAY_KEY_ID $keyId | Out-Null
  setx RAZORPAY_KEY_SECRET $secretPlain | Out-Null
  setx RAZORPAY_WEBHOOK_SECRET $webhookPlain | Out-Null
  $secretPlain = $null; $webhookPlain = $null
  Write-Host 'Razorpay enabled. Configure the webhook URL in Razorpay dashboard to:'
  Write-Host '  http://<your-domain>/api/v1/payments/webhook'
} else {
  setx RAZORPAY_ENABLED 'false' | Out-Null
  Write-Host 'Razorpay disabled. Orders stay PENDING_PAYMENT and no payment success is claimed.'
}
