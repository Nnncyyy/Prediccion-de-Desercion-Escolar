$ErrorActionPreference = 'Stop'
$Proyecto = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location (Join-Path $Proyecto 'frontend')
try { npm.cmd run dev -- --port 5173 --strictPort }
finally { Pop-Location }
