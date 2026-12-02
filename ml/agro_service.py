"""
============================================================================
Microservicio Predictivo Agronómico - COOPAANP (FASE 1.1)
============================================================================
Servicio standalone (stdlib de Python, sin dependencias obligatorias) que
expone:

  GET  /health    -> { status, model, model_version }
  POST /predict   -> riesgo plagas/helada + rendimiento estimado por parcela

Estrategia de modelo:
  1) Si existen `xgboost`, `joblib` y `ml/agro_model.joblib`, usa el modelo
     XGBoost entrenado (modelo real, mejor confianza).
  2) Si no, aplica el scorer heurístico fisiológico (baseline explicable),
     idéntico al fallback de Node: la UI nunca queda sin predicción.

Entrenar el modelo real:
  python ml/train_model.py          (requiere: pip install xgboost joblib)

Ejecutar el servicio:
  python ml/agro_service.py           # escucha en 127.0.0.1:5057
  ML_PORT=5057 python ml/agro_service.py

Contrato POST /predict:
{
  "epoch": { "temperature": 18.6, "humidity": 82, "rainMm": 0,
             "soilMoisture": 34.5, "soilTemp": 16.8, "radiation": 840,
             "windSpeed": 3.4, "weatherPreset": "sunny" },
  "plots": [ { "id": "plot-mirador", "altitudeMasl": 2165,
               "coffeeFraction": 0.8, "variety": "Geisha" } ]
}
← 200 { "source": "xgboost" | "heuristic", "model_version": "...",
        "predictions": { "<id>": { brocaPct, royaPct, frostPct, yieldKgHa,
                                    confidence, factors, recommendations } } }
============================================================================
"""

import json
import math
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DEFAULT_PORT = int(os.environ.get('ML_PORT', '5057'))
MODEL_VERSION = 'agro-heuristic-v1'
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'agro_model.joblib')

_model = None


# ---------------------------------------------------------------------------
# Física/biología simplificada: curvas textuales para Pacaipampa (2000-3200 msnm)
# ---------------------------------------------------------------------------

def clamp01(value):
    if value is None or not math.isfinite(value):
        return 0.0
    if value < 0.0:
        return 0.0
    if value > 1.0:
        return 1.0
    return float(value)


def bell(value, mu, sigma):
    if value is None or not math.isfinite(value):
        return 0.0
    d = (value - mu) / sigma
    return math.exp(-0.5 * d * d)


def to_float(value, default):
    try:
        parsed = float(value)
        return parsed if math.isfinite(parsed) else default
    except (TypeError, ValueError):
        return default


def normalize_conditions(raw):
    raw = raw or {}
    return {
        'temperature': to_float(raw.get('temperature'), 18.6),
        'humidity': to_float(raw.get('humidity'), 82.0),
        'rainMm': max(0.0, to_float(raw.get('rainMm'), 0.0)),
        'soilMoisture': to_float(raw.get('soilMoisture'), 34.5),
        'soilTemp': to_float(raw.get('soilTemp'), 16.8),
        'radiation': to_float(raw.get('radiation'), 840.0),
        'windSpeed': max(0.0, to_float(raw.get('windSpeed'), 3.4)),
        'weatherPreset': str(raw.get('weatherPreset') or 'sunny')
    }


def normalize_plot(raw, index):
    raw = raw or {}
    return {
        'id': str(raw.get('id') or ('plot-' + str(index + 1))),
        'altitudeMasl': to_float(raw.get('altitudeMasl'), 2165),
        'coffeeFraction': clamp01(to_float(raw.get('coffeeFraction'), 0.8)),
        'variety': str(raw.get('variety') or 'Bourbon')
    }


def recommend_for_broca(broca_pct, rain_mm):
    if broca_pct >= 66:
        return 'Inspección fenológica semanal + capturas TRAP; sanidad de frutos remanentes post-cosecha.'
    if broca_pct >= 40 and rain_mm < 6:
        return 'Programar revisión de contenedores broca loca en fruto cp-3 antes del pico de infestación.'
    return 'Sanidad de frutos + monitoreo quincenal con trampa puerto-inyección.'


def recommend_for_roya(roya_pct):
    if roya_pct >= 60:
        return 'Riesgo de roya alto: manejo preventivo orgánico (cobre neutro) en la próxima ventana seca.'
    if roya_pct >= 40:
        return 'Muestreo de % de infección en hojas y control de dosel/sombra.'
    return 'Condiciones fuera de la ventana favorable a Hemileia vastatrix; muestreo mensual suficiente.'


def recommend_for_frost(frost_pct):
    if frost_pct >= 45:
        return 'Preparar manejo anti-helada: barreras vivas al norte, cobertura de suelo y monitoreo nocturno.'
    if frost_pct >= 25:
        return 'Vigilar noches frías en la cima del páramo; la cobertura orgánica suaviza el bache térmico nocturno.'
    return 'Sin riesgo de helada para los próximos días.'


def recommend_for_yield(yield_kg_ha, soil_moisture):
    if soil_moisture < 26:
        return 'Humedad radical baja: mulching con raquis y bloque de riego por goteo.'
    if yield_kg_ha >= 3400:
        return 'Condiciones óptimas: mantener plan de fertilización orgánica fraccionada y renovación Geisha/Bourbon.'
    return 'Programa de nutrición fraccionado por fase fenológica: revisar entrega en floración.'


def heuristics(conditions, plot):
    """Baseline explicable: mismas fórmulas que el fallback de Node."""
    t = conditions['temperature']
    rh = conditions['humidity']
    rain = conditions['rainMm']
    soil = conditions['soilMoisture']
    rad = conditions['radiation']
    wind = conditions['windSpeed']
    alt = plot['altitudeMasl']
    night = conditions['weatherPreset'] == 'night'

    broca_menu = 0.10 + (max(0.0, t - 17.0) / 14.0) - 0.35 * (1 if rain > 8 else 0) + 0.18 * (1 if soil < 28 else 0) - 0.20 * (1 if rh > 88 else 0)
    broca_pct = 100 * clamp01(broca_menu)

    roya_menu = 0.08 + 0.6 * clamp01((rh - 78) / 20) * bell(t, 21, 4) - 0.25 * (1 if wind > 4 else 0) - 0.3 * (1 if night else 0)
    roya_pct = 100 * clamp01(roya_menu)

    frost_menu = 0.02 + 0.55 * clamp01((alt - 2450) / 750) + 0.30 * (1 if night else 0) * clamp01((24 - t) / 10) + 0.12 * clamp01((840 - rad) / 700)
    frost_pct = 100 * clamp01(frost_menu)

    yield_kg_ha = (
        3400
        * (0.75 + 0.35 * clamp01((soil - 18) / 25))
        * (0.85 + 0.20 * bell(rad, 750, 260))
        * (1 - 0.10 * (roya_pct / 100) - 0.08 * (broca_pct / 100))
        * (1 - 0.05 * clamp01((alt - 2400) / 800))
    )

    factors = [
        {'name': 'temperatura_media', 'value': round(t, 1)},
        {'name': 'humedad_relativa', 'value': round(rh, 1)},
        {'name': 'lluvia_24h_mm', 'value': round(rain, 1)},
        {'name': 'humedad_suelo_pct', 'value': round(soil, 1)},
        {'name': 'radiacion_wm2', 'value': round(rad, 0)},
        {'name': 'altitud_msnm', 'value': round(alt, 0)}
    ]

    return {
        'brocaPct': round(broca_pct, 1),
        'royaPct': round(roya_pct, 1),
        'frostPct': round(frost_pct, 1),
        'yieldKgHa': max(0, round(yield_kg_ha)),
        'confidence': 0.62,
        'factors': factors,
        'recommendations': [
            recommend_for_broca(broca_pct, rain),
            recommend_for_roya(roya_pct),
            recommend_for_frost(frost_pct),
            recommend_for_yield(yield_kg_ha, soil)
        ]
    }


def model_predict(conditions, plot):
    """Constante si hay modelo XGBoost entrenado; None si no está disponible."""
    global _model
    if _model is None:
        try:
            import joblib  # type: ignore
            _model = joblib.load(MODEL_PATH)
        except Exception as err:
            sys.stderr.write('[ML] Modelo XGBoost no disponible: %s\n' % err)
            _model = False  # marca 'no disponible' para no reintentar por petición
    if not _model:
        return None

    try:
        features = [[
            conditions['temperature'], conditions['humidity'], conditions['rainMm'],
            conditions['soilMoisture'], conditions['soilTemp'], conditions['radiation'],
            conditions['windSpeed'], plot['altitudeMasl'], plot['coffeeFraction'],
            1.0 if conditions['weatherPreset'] == 'night' else 0.0
        ]]
        import numpy  # type: ignore
        matrix = numpy.asarray(features)
        values = _model.predict(matrix)[0]
        return {
            'brocaPct': round(clamp01(float(values[0])) * 100, 1),
            'royaPct': round(clamp01(float(values[1])) * 100, 1),
            'frostPct': round(clamp01(float(values[2])) * 100, 1),
            'yieldKgHa': max(0, round(float(values[3]))),
            'confidence': 0.78,
            'factors': [],
            'recommendations': []
        }
    except Exception as err:
        sys.stderr.write('[ML] predicción con modelo falló: %s\n' % err)
        return None


# ---------------------------------------------------------------------------
# HTTP estándar (sin dependencias)
# ---------------------------------------------------------------------------

MODEL_TEXT = 'xgboost' if os.path.isfile(MODEL_PATH) else 'heuristic'


class AgroHandler(BaseHTTPRequestHandler):
    server_version = 'CoopaanpAgroML/1.1'

    def _send(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith('/health'):
            self._send(200, {
                'status': 'ok',
                'model': MODEL_TEXT,
                'model_version': MODEL_VERSION
            })
            return
        self._send(404, {'error': 'not-found'})

    def do_POST(self):
        if not self.path.startswith('/predict'):
            self._send(404, {'error': 'not-found'})
            return

        length = int(self.headers.get('Content-Length') or 0)
        if length <= 0 or length > 256 * 1024:
            self._send(400, {'error': 'payload-invalid'})
            return

        try:
            payload = json.loads(self.rfile.read(length).decode('utf-8'))
        except Exception:
            self._send(400, {'error': 'payload-invalid'})
            return

        conditions = normalize_conditions(payload.get('epoch'))
        plots = payload.get('plots')
        if not isinstance(plots, list) or not plots:
            self._send(400, {'error': 'plots-required'})
            return
        plots = [normalize_plot(p, i) for i, p in enumerate(plots[:48])]

        predictions = {}
        source = 'heuristic'
        for i, plot in enumerate(plots):
            predicted = model_predict(conditions, plot) or heuristics(conditions, plot)
            if predicted['confidence'] >= 0.7:
                source = 'xgboost'
            predictions[plot['id']] = predicted

        self._send(200, {
            'source': source,
            'model_version': MODEL_VERSION if source == 'heuristic' else 'agro-xgb-v1',
            'generated_at': __import__('datetime').datetime.utcnow().isoformat(timespec='seconds') + 'Z',
            'predictions': predictions
        })


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except (AttributeError, ValueError, OSError):
        pass
    port = DEFAULT_PORT
    server = ThreadingHTTPServer(('127.0.0.1', port), AgroHandler)
    print('[ML] AgroML COOPAANP escuchando en http://127.0.0.1:%d  (modelo: %s)' % (port, MODEL_TEXT))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()


if __name__ == '__main__':
    main()
