# Starts the backend using real SMS/email credentials from the current environment.
# Set the variables first (see docs/environment-variables.md), then run this script.
# No credentials are stored in this file.

$ErrorActionPreference = 'Stop'

$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot'
$env:Path = "D:\opencode\tools\apache-maven-3.9.9\bin;$env:JAVA_HOME\bin;$env:Path"

$required = @('SMS_PROVIDER', 'MSG91_AUTH_KEY', 'MSG91_TEMPLATE_ID', 'MSG91_SENDER_ID')
foreach ($name in $required) {
  $value = [Environment]::GetEnvironmentVariable($name, 'User')
  if (-not $value) { $value = [Environment]::GetEnvironmentVariable($name, 'Process') }
  if (-not $value) { throw "Missing environment variable: $name" }
}

Write-Host "Using SMS provider: $([Environment]::GetEnvironmentVariable('SMS_PROVIDER','User'))"
if ([Environment]::GetEnvironmentVariable('OTP_EMAIL_ENABLED','User') -eq 'true') {
  Write-Host 'Email OTP enabled via configured SMTP'
} else {
  Write-Host 'Email OTP disabled (SMS only)'
}

Set-Location 'D:\opencode\jothi-enterprises\backend'
mvn spring-boot:run '-Dspring-boot.run.profiles=local'
