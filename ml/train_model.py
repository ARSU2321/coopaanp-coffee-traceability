"""
============================================================================
Entrenador del modelo XGBoost agronómico - COOPAANP (opcional)
============================================================================
Genera una base sintética calibrada con la heurística fisiológica v1
(incluye ruido gaussiano y variación de condiciones típicas de Pacaipampa),
entrena un multi-output XGBoost y guarda `ml/agro_model.joblib`.

Requisitos (sisolo):
  pip install xgboost joblib numpy

Uso:
  python ml/train_model.py
  -> ml/agro_model.joblib  (agro_service.py lo detecta automáticamente)
============================================================================
"""

import os
import sys

import numpy as np

MODEL_TARGETS = ('broca', 'roya', 'frost', 'yield')  # outputs del modelo

FEATURE_NAMES = [
    'temperature', 'humidity', 'rainMm', 'soilMoisture', 'soilTemp',
    'radiation', 'windSpeed', 'altitudeMasl', 'coffeeFraction', 'nightFlag'
]


def bell(x, mu, sigma):
    d = (x - mu) / sigma
    return math.exp(-0.5 * d * d)


import math  # noqa: E402  (se importa aquí para agrupar dependencias)


def clamp01(v):
    return 0.0 if not v == v else min(max(v, 0.0), 1.0)


def generate_conditions(rng, n):
    conditions = []
    presets = ['sunny', 'mist', 'rain', 'night']
    for _ in range(n):
        preset = presets[rng.integers(0, 4)]
        base_temp = {'sunny': 20.5, 'mist': 18.0, 'rain': 17.2, 'night': 12.8}[preset]
        rain = 18.0 if preset == 'rain' else (2.5 if preset == 'mist' else 0.0)
        radiation = {'sunny': 880, 'mist': 620, 'rain': 340, 'night': 40}[preset] + rng.normal(0, 60)
        humidity = {'sunny': 72, 'mist': 93, 'rain': 89, 'night': 84}[preset] + rng.normal(0, 6)
        temperature = base_temp + rng.normal(0, 3.0)
        soil = 26 + rng.normal(0, 9) + (2.5 if preset == 'rain' else 0)
        soil_temp = temperature - 1.2 + rng.normal(0, 0.7)
        wind = max(0.2, 3.4 + rng.normal(0, 1.6) + (1.5 if preset == 'mist' else 0))
        conditions.append({
            'preset': preset,
            'temperature': temperature,
            'humidity': humidity,
            'rainMm': rain,
            'soilMoisture': soil,
            'soilTemp': soil_temp,
            'radiation': radiation,
            'windSpeed': wind
        })
    return conditions


def target_from_heuristic(conditions, altitude, coffee_fraction, rng):
    """Replica de las curvas de agro_service.heuristics (etiquetas semisintéticas)."""
    t = conditions['temperature']
    rh = conditions['humidity']
    rain = conditions['rainMm']
    soil = conditions['soilMoisture']
    rad = conditions['radiation']
    wind = conditions['windSpeed']
    night = conditions['preset'] == 'night'

    broca = clamp01(0.10 + (max(0.0, t - 17.0) / 14.0) - 0.35 * (rain > 8) + 0.18 * (soil < 28) - 0.20 * (rh > 88))
    roya = clamp01(0.08 + 0.6 * clamp01((rh - 78) / 20) * bell(t, 21, 4) - 0.25 * (wind > 4) - 0.30 * night)
    frost = clamp01(0.02 + 0.55 * clamp01((altitude - 2450) / 750) + 0.30 * night * clamp01((24 - t) / 10) + 0.12 * clamp01((840 - rad) / 700))
    y = (3400 * (0.75 + 0.35 * clamp01((soil - 18) / 25)) * (0.85 + 0.20 * bell(rad, 750, 260)) *
         (1 - 0.10 * roya - 0.08 * broca) * (1 - 0.05 * clamp01((altitude - 2400) / 800)))

    # ruido de medición/labor de campo
    broca = clamp01(broca + rng.normal(0, 0.03))
    roya = clamp01(roya + rng.normal(0, 0.04))
    frost = clamp01(frost + rng.normal(0, 0.03))
    y = float(y) * float(1 + rng.normal(0, 0.06))

    return [broca, roya, frost, max(0.0, y)]


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except (AttributeError, ValueError, OSError):
        pass
    try:
        import joblib  # type: ignore
        import xgboost as xgb  # type: ignore
    except ImportError as err:
        sys.stderr.write('Faltan dependencias de entrenamiento: %s\n' % err)
        sys.stderr.write('Instala con: pip install xgboost joblib numpy\n')
        sys.exit(1)

    rng = np.random.default_rng(20261022)
    samples = 2400
    conditions_list = generate_conditions(rng, samples)

    X, Y = [], []
    for conditions in conditions_list:
        altitude = float(2100 + rng.integers(0, 1000))          # 2100-3100 msnm
        coffee_fraction = float(0.45 + rng.random() * 0.5)
        X.append([
            conditions['temperature'], conditions['humidity'], conditions['rainMm'],
            conditions['soilMoisture'], conditions['soilTemp'], conditions['radiation'],
            conditions['windSpeed'], altitude, coffee_fraction,
            1.0 if conditions['preset'] == 'night' else 0.0
        ])
        Y.append(target_from_heuristic(conditions, altitude, coffee_fraction, rng))

    X = np.asarray(X, dtype=np.float64)
    Y = np.asarray(Y, dtype=np.float64)

    model = xgb.XGBRegressor(
        n_estimators=280,
        max_depth=4,
        learning_rate=0.06,
        subsample=0.85,
        colsample_bytree=0.85,
        reg_lambda=1.2,
        objective='reg:squarederror',
        n_jobs=2,
        random_state=2026
    )
    model.fit(X, Y, eval_set=[(X[-240:], Y[-240:])], verbose=False)

    mse = float(np.mean((model.predict(X[-480:]) - Y[-480:]) ** 2))
    print('[OK] Entrenado. MSE validacion (4 targets): %.5f' % mse)

    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'agro_model.joblib')
    joblib.dump(model, out_path, compress=3)
    print('Modelo guardado en:', out_path)
    print('   Reinicia ml/agro_service.py para activar el modo xgboost.')


if __name__ == '__main__':
    main()
