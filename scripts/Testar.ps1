$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
npm.cmd run validate
if ($LASTEXITCODE -ne 0) { throw 'Validacao falhou.' }
