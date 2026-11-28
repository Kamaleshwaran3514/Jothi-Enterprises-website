# Stores Firebase Auth configuration in the current Windows user's environment.
# The service account private key is referenced by file path and is never printed or copied here.

$ErrorActionPreference = 'Stop'
Write-Host 'Firebase Authentication setup (Google Sign-In + Phone OTP)'
Write-Host 'Create the Firebase project first — see docs/firebase-authentication.md.'

$apiKey = Read-Host 'Web API key'
$authDomain = Read-Host 'Auth domain [project.firebaseapp.com]'
$projectId = Read-Host 'Project ID'
$appId = Read-Host 'Web app ID'
$bucket = Read-Host 'Storage bucket [project.firebasestorage.app]'
$sender = Read-Host 'Messaging sender ID'
$saFile = Read-Host 'Full path to service-account JSON (stored outside this repository)'

if (-not (Test-Path $saFile)) { throw "Service-account file not found: $saFile" }

setx FIREBASE_ENABLED 'true' | Out-Null
setx FIREBASE_API_KEY $apiKey | Out-Null
setx FIREBASE_AUTH_DOMAIN $authDomain | Out-Null
setx FIREBASE_PROJECT_ID $projectId | Out-Null
setx FIREBASE_APP_ID $appId | Out-Null
setx FIREBASE_STORAGE_BUCKET $bucket | Out-Null
setx FIREBASE_MESSAGING_SENDER_ID $sender | Out-Null
setx FIREBASE_SERVICE_ACCOUNT_FILE $saFile | Out-Null

Write-Host 'Done. Open a new terminal, restart the backend, then check:'
Write-Host '  Invoke-RestMethod http://localhost:8080/api/v1/config/firebase'
