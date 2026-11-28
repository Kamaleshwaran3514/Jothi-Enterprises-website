# Stores MSG91 credentials in the current Windows user's environment.
# No secrets are written to the repository. Restart the backend from a NEW PowerShell afterwards.

$ErrorActionPreference = 'Stop'
Write-Host 'MSG91 SMS setup for OTP delivery.'

$useReal = Read-Host 'Use real MSG91 SMS? (y/N)'
if ($useReal -match '^[yY]') {
  $authKey = Read-Host 'MSG91 auth key' -AsSecureString
  $templateId = Read-Host 'DLT-approved OTP template ID'
  $senderId = Read-Host 'Approved sender ID'
  $authPlain = [System.Net.NetworkCredential]::new('', $authKey).Password
  setx SMS_PROVIDER 'msg91' | Out-Null
  setx MSG91_AUTH_KEY $authPlain | Out-Null
  setx MSG91_TEMPLATE_ID $templateId | Out-Null
  setx MSG91_SENDER_ID $senderId | Out-Null
  $authPlain = $null
  Write-Host 'MSG91 enabled. Ensure the DLT template contains ##OTP##.'
} else {
  setx SMS_PROVIDER 'dev' | Out-Null
  Write-Host 'Dev mode: no SMS sent; OTPs are written to backend/target/dev-sms-otps.log.'
}
