# Configure free email delivery for OTP codes and magic links.
# Prompts for credentials and stores them in the current Windows user's environment.
# Nothing is written into the repository, and the values are never printed.

$ErrorActionPreference = 'Stop'

Write-Host 'Free SMTP setup (Brevo free tier, Gmail app password, Zoho, etc.)'
Write-Host 'Stored as user environment variables. Press Enter to keep a default.'

$hostValue = Read-Host 'SMTP host [smtp.example.com]'
if ([string]::IsNullOrWhiteSpace($hostValue)) { $hostValue = 'smtp.example.com' }

$portValue = Read-Host 'SMTP port [587]'
if ([string]::IsNullOrWhiteSpace($portValue)) { $portValue = '587' }

$userValue = Read-Host 'SMTP username / email'
$passValue = Read-Host 'SMTP password (app password)' -AsSecureString
$passPlain = [System.Net.NetworkCredential]::new('', $passValue).Password

$fromValue = Read-Host 'From address [no-reply@jothienterprises.example]'
if ([string]::IsNullOrWhiteSpace($fromValue)) { $fromValue = 'no-reply@jothienterprises.example' }

$appUrl = Read-Host 'Public website URL [http://localhost:4200]'
if ([string]::IsNullOrWhiteSpace($appUrl)) { $appUrl = 'http://localhost:4200' }

setx OTP_EMAIL_ENABLED 'true' | Out-Null
setx SMTP_HOST $hostValue | Out-Null
setx SMTP_PORT $portValue | Out-Null
setx SMTP_USERNAME $userValue | Out-Null
setx SMTP_PASSWORD $passPlain | Out-Null
setx SMTP_AUTH 'true' | Out-Null
setx SMTP_STARTTLS 'true' | Out-Null
setx OTP_EMAIL_FROM $fromValue | Out-Null
setx PUBLIC_APP_URL $appUrl | Out-Null

$passPlain = $null
Write-Host 'Done. Open a NEW terminal, restart the backend, then test:'
Write-Host '  customer site -> /free-login -> Email link'
