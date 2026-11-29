$ErrorActionPreference = 'Stop'
$Proyecto = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$PythonSIPDE = Join-Path $Proyecto 'backend/.venv/Scripts/python.exe'
if (-not (Test-Path $PythonSIPDE)) { throw 'Ejecuta primero la instalacion descrita en INICIAR_AQUI_NANCY.md.' }
Push-Location (Join-Path $Proyecto 'backend')
try { & $PythonSIPDE -m uvicorn app.main:app --host 127.0.0.1 --port 8000 }
finally { Pop-Location }
