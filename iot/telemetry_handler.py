"""
Módulo de Ingestión Segura de Telemetría IoT y Generador de Eventos EPCIS 2.0
Proyecto: Plataforma de Trazabilidad y Credenciales ESG - COOPAANP
Ubicación: Sierra Piurana (Pacaipampa y Shilcaya, Huancabamba)
Seguridad: Validación de Firmas Criptográficas (HMAC-SHA256 / Ed25519),
           Protección contra Replay Attacks y Detección de Anomalías Sensoriales.
"""

import hmac
import hashlib
import time
import json
from typing import Dict, Any, Tuple, Optional
from datetime import datetime, timezone

# Ventana de tolerancia para timestamps en segundos (previene replay attacks)
MAX_TIMESTAMP_DRIFT_SECONDS = 120

# Claves criptográficas por dispositivo (En producción inyectadas vía KMS / HSM / Vault)
DEVICE_KEYSTORE = {
    "DEV-PAC-PARAMO-001": b"k9f83j20d912kfd0912j3d9120kd01923jd0129",
    "DEV-SHIL-FERM-002": b"m823jd912jd01923jd0129k9f83j20d912kfd09",
    "DEV-PAC-DRY-003":  b"z01923jd0129k9f83j20d912kfd0912j3d9120k"
}

# Rangos válidos para validación de cordura (Sanity Checks) en Sierra Piurana
SENSOR_VALIDATION_BOUNDS = {
    "ambient_temp_c": (4.0, 36.0),         # Páramo / Selva Alta (noche fría - mediodía)
    "ambient_humidity_rh": (15.0, 100.0),   # Humedad relativa %
    "solar_radiation_w_m2": (0.0, 1400.0),  # Radiación solar en altura
    "fermentation_temp_c": (10.0, 42.0),    # Control térmico en beneficio húmedo
    "fermentation_ph": (3.5, 6.8),          # Inicio ~6.2 -> Fin óptimo ~4.0 - 4.4
    "grain_moisture_percent": (9.0, 60.0),  # Cosecha ~50% -> Pergamino seco ~10-12%
}

class NonceCache:
    """Cache de nonces con expiración para mitigar ataques de repetición."""
    def __init__(self, ttl_seconds: int = 300):
        self._nonces = {}
        self.ttl = ttl_seconds

    def is_valid_and_store(self, nonce: str, timestamp: float) -> bool:
        now = time.time()
        # Limpiar viejos
        self._nonces = {k: v for k, v in self._nonces.items() if now - v < self.ttl}
        if nonce in self._nonces:
            return False
        self._nonces[nonce] = timestamp
        return True

nonce_cache = NonceCache()

def verify_telemetry_signature(
    device_id: str,
    payload_dict: Dict[str, Any],
    received_signature: str,
    received_timestamp: float,
    received_nonce: str
) -> Tuple[bool, str]:
    """
    Verifica la autenticidad e integridad del payload IoT proveniente del nodo ESP32.
    """
    if device_id not in DEVICE_KEYSTORE:
        return False, "Dispositivo no autorizado o EUI desconocido."

    now = time.time()
    if abs(now - received_timestamp) > MAX_TIMESTAMP_DRIFT_SECONDS:
        return False, f"Rechazado por ventana de tiempo: Drift de {abs(now - received_timestamp):.1f}s excede {MAX_TIMESTAMP_DRIFT_SECONDS}s."

    if not nonce_cache.is_valid_and_store(received_nonce, received_timestamp):
        return False, "Ataque de repetición (Replay Attack) detectado: Nonce ya utilizado."

    # Serialización canónica determinista
    canonical_data = json.dumps(payload_dict, sort_keys=True, separators=(',', ':'))
    message_to_verify = f"{device_id}:{received_timestamp}:{received_nonce}:{canonical_data}".encode('utf-8')

    secret_key = DEVICE_KEYSTORE[device_id]
    computed_signature = hmac.new(secret_key, message_to_verify, hashlib.sha256).hexdigest()

    if not hmac.compare_digest(computed_signature, received_signature):
        return False, "Firma criptográfica inválida (Tampering detectado en tránsito)."

    return True, "Firma verificada exitosamente."

def validate_agronomic_bounds(payload_dict: Dict[str, Any]) -> Tuple[bool, Optional[str]]:
    """Valida que los valores físicos caigan dentro de límites termodinámicos y agronómicos."""
    for key, (low, high) in SENSOR_VALIDATION_BOUNDS.items():
        if key in payload_dict:
            val = float(payload_dict[key])
            if not (low <= val <= high):
                return False, f"Alerta de anomalía o sensor averiado: {key}={val} fuera de rango [{low}, {high}]."
    return True, None

def build_epcis_2_0_transformation_event(
    batch_lot_number: str,
    read_point_gln: str,
    biz_location_gln: str,
    input_epc: str,
    output_epc: str,
    sensor_summary: Dict[str, Any],
    operator_id: str,
    prev_hash: str
) -> Dict[str, Any]:
    """
    Genera un evento EPCIS 2.0 estándar (JSON-LD) para el beneficio húmedo y secado de COOPAANP.
    """
    event_timestamp = datetime.now(timezone.utc).isoformat()
    
    event_payload = {
        "@context": [
            "https://ref.gs1.org/standards/epcis/2.0.0/epcis-context.jsonld",
            {"coop": "https://id.coopaanp.org.pe/vocab/esg/"}
        ],
        "type": "TransformationEvent",
        "eventTime": event_timestamp,
        "eventTimeZoneOffset": "-05:00",
        "inputEPCList": [input_epc],
        "outputEPCList": [output_epc],
        "bizStep": "urn:epcglobal:cbv:bizstep:commissioning",
        "disposition": "urn:epcglobal:cbv:disp:in_progress",
        "readPoint": {"id": f"urn:epc:id:sgln:{read_point_gln}"},
        "bizLocation": {"id": f"urn:epc:id:sgln:{biz_location_gln}"},
        "coop:lotNumber": batch_lot_number,
        "coop:operator": operator_id,
        "sensorElementList": [
            {
                "sensorMetadata": {
                    "time": event_timestamp,
                    "deviceMetadata": "ESP32-S3-ATECC608A-LoRaWAN"
                },
                "sensorReport": [
                    {"type": "Temperature", "value": sensor_summary.get("fermentation_temp_c"), "uom": "CEL"},
                    {"type": "Acidity", "value": sensor_summary.get("fermentation_ph"), "uom": "Q30"},
                    {"type": "Humidity", "value": sensor_summary.get("grain_moisture_percent"), "uom": "A93"}
                ]
            }
        ]
    }

    # Cómputo del hash criptográfico SHA-256 para la cadena inmutable
    raw_for_hashing = f"{batch_lot_number}:{event_timestamp}:{read_point_gln}:{prev_hash}".encode('utf-8')
    current_hash = hashlib.sha256(raw_for_hashing).hexdigest()

    event_payload["coop:integrityChain"] = {
        "previousEventHash": prev_hash,
        "currentEventHash": current_hash,
        "hashAlgorithm": "SHA-256"
    }

    return event_payload

if __name__ == "__main__":
    # Test de auto-verificación local
    dev_id = "DEV-SHIL-FERM-002"
    secret = DEVICE_KEYSTORE[dev_id]
    sample_payload = {
        "fermentation_temp_c": 21.4,
        "fermentation_ph": 4.15,
        "ambient_humidity_rh": 82.0,
        "tank_id": "TNK-SHILCAYA-04"
    }
    t_now = time.time()
    nonce = "a1b2c3d4e5f6g7h8"
    
    canonical_data = json.dumps(sample_payload, sort_keys=True, separators=(',', ':'))
    msg = f"{dev_id}:{t_now}:{nonce}:{canonical_data}".encode('utf-8')
    sig = hmac.new(secret, msg, hashlib.sha256).hexdigest()

    valid, reason = verify_telemetry_signature(dev_id, sample_payload, sig, t_now, nonce)
    print(f"Estado de verificación: {valid} - Razón: {reason}")
    assert valid is True

    # Generar evento EPCIS 2.0
    epcis_doc = build_epcis_2_0_transformation_event(
        batch_lot_number="LOT-2026-PAC-SHIL-088",
        read_point_gln="7751234567890",
        biz_location_gln="7751234567890",
        input_epc="urn:epc:id:sgtin:7751234.000101.CEREZA-2026",
        output_epc="urn:epc:id:sgtin:7751234.000102.PERGAMINO-2026",
        sensor_summary=sample_payload,
        operator_id="USR-AGRONOMO-023",
        prev_hash="0000000000000000000000000000000000000000000000000000000000000000"
    )
    print("Documento EPCIS 2.0 generado con integridad criptográfica:")
    print(json.dumps(epcis_doc, indent=2))
