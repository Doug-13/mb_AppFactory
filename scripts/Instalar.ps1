$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Instale Node.js 20.19.4 ou 22 LTS.' }
$version = [version]((node --version).TrimStart('v'))
if ($version -lt [version]'20.19.4') { throw 'Node.js 20.19.4 ou superior necessario.' }
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'npm.cmd nao encontrado.' }
if (Test-Path package-lock.json) { npm.cmd ci --no-audit --no-fund } else { npm.cmd install --no-audit --no-fund }
if ($LASTEXITCODE -ne 0) { throw 'Falha na instalacao.' }
Write-Host 'Dependencias instaladas.' -ForegroundColor Green
