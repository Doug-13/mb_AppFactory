$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
node .\scripts\scaffold.cjs
if ($LASTEXITCODE -ne 0) { throw 'Falha ao gerar estruturas.' }
Write-Host 'Estruturas do catalogo verificadas; arquivos existentes preservados. Para novos apps, edite scripts/catalog.json e execute novamente.' -ForegroundColor Green
