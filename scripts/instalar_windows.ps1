param([switch]$ConDemo)
$ErrorActionPreference = 'Stop'
$Proyecto = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $Proyecto
try {
    if (-not (Test-Path 'backend/.venv/Scripts/python.exe')) {
        if (Get-Command py -ErrorAction SilentlyContinue) { py -3 -m venv backend/.venv }
        else { python -m venv backend/.venv }
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear el entorno virtual.' }
    }
    $PythonSIPDE = Join-Path $Proyecto 'backend/.venv/Scripts/python.exe'
    & $PythonSIPDE -m pip install -r backend/scripts/requirements-instalacion.txt
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron instalar las dependencias.' }
    if (-not (Test-Path 'backend/.env')) {
        & $PythonSIPDE backend/scripts/generar_env.py
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear backend/.env.' }
    }
    Write-Host 'Se conserva backend/.env. Guarda en privado las credenciales mostradas por el generador.'
    & $PythonSIPDE ml/training/train.py
    if ($LASTEXITCODE -ne 0) { throw 'El entrenamiento no termino correctamente.' }
    Push-Location backend
    try {
        & $PythonSIPDE -m alembic upgrade head
        if ($LASTEXITCODE -ne 0) { throw 'La migracion fallo. Conserva la BD y consulta INICIAR_AQUI_NANCY.md.' }
        if ($ConDemo) {
            & $PythonSIPDE -m app.seed
            if ($LASTEXITCODE -ne 0) { throw 'No se pudieron cargar los datos de demostracion.' }
        }
    } finally { Pop-Location }
    if (-not (Test-Path 'frontend/.env')) { Copy-Item frontend/.env.example frontend/.env }
    Push-Location frontend
    try {
        npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci fallo.' }
        npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw 'La compilacion del frontend fallo.' }
    } finally { Pop-Location }
    Write-Host 'Instalacion terminada. Abre una terminal para backend y otra para frontend.'
} finally { Pop-Location }
