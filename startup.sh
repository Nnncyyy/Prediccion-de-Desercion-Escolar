#!/usr/bin/env bash
set -Eeuo pipefail

# Usar la carpeta real del despliegue; Azure puede extraerlo fuera de wwwroot.
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

# Evitar que una variable ausente cree una SQLite distinta en Azure.
case "${DATABASE_URL:-}" in
  postgresql+psycopg://*) ;;
  *)
    echo 'Configura DATABASE_URL con la conexión postgresql+psycopg:// de Neon en App settings.' >&2
    exit 1
    ;;
esac

# El modelo se genera en el despliegue mediante POST_BUILD_COMMAND.
python - <<'PY'
import os
from pathlib import Path

model = Path(os.environ.get('MODEL_PATH', 'ml/artifacts/dropout_model.joblib'))
for artifact in (model, model.with_name('feature_schema.json')):
    if not artifact.is_file():
        raise SystemExit(
            f'Falta {artifact}. Configura POST_BUILD_COMMAND=python ml/training/train.py '
            'y vuelve a desplegar.'
        )
PY

cd backend
python -m alembic upgrade head
exec python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
