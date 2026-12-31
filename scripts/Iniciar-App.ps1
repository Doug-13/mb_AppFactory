param(
 [ValidateSet('orcamento-pro','pdf-pocket','image-tools','minha-rotina','focus-time','estuda-facil','construcalc','compra-inteligente','minhas-horas','worship-pads','treino-pro')]
 [string]$App = 'orcamento-pro',
 [switch]$LimparCache
)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot "..\apps\$App")
if ($LimparCache) { npx.cmd expo start --clear } else { npx.cmd expo start }
if ($LASTEXITCODE -ne 0) { throw 'Falha ao iniciar o Expo.' }
