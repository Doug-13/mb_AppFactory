param([ValidateSet('orcamento-pro','treino-pro')][string]$App = 'orcamento-pro')
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot "..\apps\$App")
Write-Host 'A compilacao EAS usa sua conta Expo e pode consumir a cota de builds.' -ForegroundColor Yellow
npx.cmd eas-cli build --platform android --profile preview
if ($LASTEXITCODE -ne 0) { throw 'Falha no build APK.' }
