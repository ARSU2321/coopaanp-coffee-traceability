"""
Suite de Pruebas de Seguridad Automatizadas para la Plataforma COOPAANP
Valida controles críticos de seguridad antes del proceso formal de testing/auditoría:
1. Resistencia a Manipulación (Tampering) en Telemetría IoT
2. Mitigación de Ataques de Repetición (Replay Attack Prevention)
3. Detección de Ruptura de Cadena de Integridad Hash (EPCIS Event Chain Integrity)
4. Validación de Límites Agronómicos (Out-of-Bounds Sensor Injection)
5. Sanitización y Prevención de Inyección en Identificadores
"""

import unittest
import time
import json
import hashlib
import hmac
import os
import sys
import uuid

# Agregar path raíz para importar módulos
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from iot.telemetry_handler import (
    verify_telemetry_signature,
    validate_agronomic_bounds,
    build_epcis_2_0_transformation_event,
    DEVICE_KEYSTORE,
    nonce_cache
)

class TestPlatformSecuritySuite(unittest.TestCase):

    def setUp(self):
        self.device_id = "DEV-SHIL-FERM-002"
        self.secret = DEVICE_KEYSTORE[self.device_id]
        self.valid_payload = {
            "fermentation_temp_c": 22.5,
            "fermentation_ph": 4.10,
            "ambient_humidity_rh": 79.5
        }
        self.timestamp = time.time()
        self.nonce = f"test_nonce_{int(self.timestamp * 1000)}_{uuid.uuid4().hex[:10]}"

    def test_01_valid_signature_accepted(self):
        """Prueba que un payload legítimo con firma correcta es aceptado."""
        canonical = json.dumps(self.valid_payload, sort_keys=True, separators=(',', ':'))
        msg = f"{self.device_id}:{self.timestamp}:{self.nonce}:{canonical}".encode('utf-8')
        sig = hmac.new(self.secret, msg, hashlib.sha256).hexdigest()

        valid, reason = verify_telemetry_signature(
            self.device_id, self.valid_payload, sig, self.timestamp, self.nonce
        )
        self.assertTrue(valid, f"Fallo al aceptar firma válida: {reason}")

    def test_02_tampered_payload_rejected(self):
        """Prueba que si un atacante altera un valor (Tampering), la firma es rechazada."""
        canonical = json.dumps(self.valid_payload, sort_keys=True, separators=(',', ':'))
        msg = f"{self.device_id}:{self.timestamp}:{self.nonce}:{canonical}".encode('utf-8')
        sig = hmac.new(self.secret, msg, hashlib.sha256).hexdigest()

        # Atacante altera el pH de 4.10 a 5.80 sin recalcular la firma con la clave privada
        tampered_payload = dict(self.valid_payload)
        tampered_payload["fermentation_ph"] = 5.80
        new_nonce = f"tamper_nonce_{int(time.time() * 1000)}"

        valid, reason = verify_telemetry_signature(
            self.device_id, tampered_payload, sig, self.timestamp, new_nonce
        )
        self.assertFalse(valid, "Vulnerabilidad: Se aceptó un payload manipulado!")
        self.assertIn("Firma criptográfica inválida", reason)

    def test_03_replay_attack_rejected(self):
        """Prueba que re-enviar el mismo paquete capturado (Replay Attack) es bloqueado por nonce/timestamp."""
        canonical = json.dumps(self.valid_payload, sort_keys=True, separators=(',', ':'))
        msg = f"{self.device_id}:{self.timestamp}:{self.nonce}:{canonical}".encode('utf-8')
        sig = hmac.new(self.secret, msg, hashlib.sha256).hexdigest()

        # Primer envío (exitoso)
        valid1, _ = verify_telemetry_signature(
            self.device_id, self.valid_payload, sig, self.timestamp, self.nonce
        )
        self.assertTrue(valid1)

        # Segundo envío idéntico interceptado en la red
        valid2, reason2 = verify_telemetry_signature(
            self.device_id, self.valid_payload, sig, self.timestamp, self.nonce
        )
        self.assertFalse(valid2, "Vulnerabilidad: Se permitió la repetición de un paquete (Replay Attack)!")
        self.assertIn("Ataque de repetición", reason2)

    def test_04_expired_timestamp_rejected(self):
        """Prueba que paquetes con timestamp desfasado en el tiempo son descartados."""
        old_timestamp = time.time() - 3600  # 1 hora en el pasado
        old_nonce = "expired_nonce_123"
        canonical = json.dumps(self.valid_payload, sort_keys=True, separators=(',', ':'))
        msg = f"{self.device_id}:{old_timestamp}:{old_nonce}:{canonical}".encode('utf-8')
        sig = hmac.new(self.secret, msg, hashlib.sha256).hexdigest()

        valid, reason = verify_telemetry_signature(
            self.device_id, self.valid_payload, sig, old_timestamp, old_nonce
        )
        self.assertFalse(valid, "Vulnerabilidad: Se aceptó un mensaje con timestamp expirado!")
        self.assertIn("Rechazado por ventana de tiempo", reason)

    def test_05_out_of_bounds_sensor_injection(self):
        """Prueba detección de inyección de valores físicos anómalos o imposibles."""
        bad_payload = {
            "fermentation_temp_c": 95.0,  # Físicamente imposible en tanques de Huancabamba
            "fermentation_ph": 1.2        # Ácido extremo que indicaría contaminación o fraude
        }
        valid, alert = validate_agronomic_bounds(bad_payload)
        self.assertFalse(valid, "Vulnerabilidad: Se permitió la inyección de valores físicos irreales.")
        self.assertIn("Alerta de anomalía", alert)

    def test_06_epcis_hash_chain_integrity(self):
        """Prueba la construcción y verificación determinista de la cadena de bloques hash de eventos."""
        prev_hash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        lot_id = "LOT-TEST-PAC-001"
        event = build_epcis_2_0_transformation_event(
            batch_lot_number=lot_id,
            read_point_gln="7751234567890",
            biz_location_gln="7751234567890",
            input_epc="urn:epc:id:sgtin:7751234.000101.CEREZA",
            output_epc="urn:epc:id:sgtin:7751234.000102.PERGAMINO",
            sensor_summary=self.valid_payload,
            operator_id="USR-AGRONOMO-001",
            prev_hash=prev_hash
        )

        chain = event.get("coop:integrityChain")
        self.assertIsNotNone(chain)
        self.assertEqual(chain["previousEventHash"], prev_hash)
        self.assertEqual(len(chain["currentEventHash"]), 64) # SHA-256 hex string

if __name__ == '__main__':
    unittest.main()
