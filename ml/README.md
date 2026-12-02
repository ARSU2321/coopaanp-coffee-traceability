# AgroML — Microservicio predictivo agronómico (FASE 1.1)

Servicio standalone en Python **solo stdlib** (sin dependencias obligatorias) para
la plataforma COOPAANP. Node (`server.js`) actúa como proxy y, si este servicio
está caído, responde automáticamente con una heurística fisiológica nativa
idéntica: la UI nunca queda sin predicción.

## Ejecutar

```powershell
python ml/agro_service.py          # escucha en http://127.0.0.1:5057
# puerto alternativo:
$env:ML_PORT = "5058"; python ml/agro_service.py
```

Opcional (modelo XGBoost real): primero entrena y reinicia el servicio.

```powershell
pip install -r ml/requirements.txt
python ml/train_model.py           # genera ml/agro_model.joblib
python ml/agro_service.py          # ahora reporta model: xgboost
```

## Endpoints

### `GET /health`

```json
{ "status": "ok", "model": "heuristic", "model_version": "agro-heuristic-v1" }
```

### `POST /predict`

Body:

```json
{
  "epoch": {
    "temperature": 18.6, "humidity": 82, "rainMm": 0,
    "soilMoisture": 34.5, "soilTemp": 16.8, "radiation": 840,
    "windSpeed": 3.4, "weatherPreset": "sunny"
  },
  "plots": [
    { "id": "plot-mirador", "altitudeMasl": 2165,
      "coffeeFraction": 0.8, "variety": "Geisha" }
  ]
}
```

Respuesta (200):

```json
{
  "source": "heuristic",
  "model_version": "agro-heuristic-v1",
  "generated_at": "2026-11-02T12:00:00Z",
  "predictions": {
    "plot-mirador": {
      "brocaPct": 38.4, "royaPct": 21.7, "frostPct": 6.2,
      "yieldKgHa": 3050, "confidence": 0.62,
      "factors": [{ "name": "temperatura_media", "value": 18.6 }],
      "recommendations": ["Sanidad de frutos + monitoreo quincenal…"]
    }
  }
}
```

- `source` = `xgboost` (modelo entrenado, confidence 0.78) o `heuristic`
  (baseline explicable, confidence 0.62). Máximo 48 parcelas por request.
- El frontend (`web/js/agro-ai.js`) consume esto vía el proxy Node
  `POST /api/agro-prediction` — nunca llama a Python directamente.

## Variables de entorno (lado Node, en `.env`)

- `ML_SERVICE_URL` — URL del endpoint `/predict` (default `http://127.0.0.1:5057/predict`).
- `ML_REQUEST_TIMEOUT_MS` — timeout del proxy (default 2500 ms).
- `ML_PORT` — puerto de escucha del microservicio Python (default 5057).

> Nota Windows: el servicio reconfigura stdout a UTF-8 para evitar
> `UnicodeEncodeError` en consolas cp1252. La salida de arranque es ASCII puro.
