param([ValidateSet('orcamento-pro','treino-pro')][string]$App = 'orcamento-pro', [switch]$Confirmar)
$ErrorActionPreference = 'Stop'
if (-not $Confirmar) { throw 'AAB apenas apos validar o app em Android real e configurar identificador definitivo, icones, privacidade e monetizacao. Execute com -Confirmar para prosseguir.' }
Set-Location (Join-Path $PSScriptRoot "..\apps\$App")
npx.cmd eas-cli build --platform android --profile production
if ($LASTEXITCODE -ne 0) { throw 'Falha no build AAB.' }
