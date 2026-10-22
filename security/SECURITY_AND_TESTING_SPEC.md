# ESPECIFICACIÓN DE SEGURIDAD Y PLAN DE TESTING INTEGRAL (HARDENING & PENTESTING)
## Proyecto: Plataforma de Trazabilidad y Credenciales ESG - COOPAANP
## Estándar de Referencia: APEC CTI 207 2023A / OWASP ASVS v4.0 / NIST SP 800-53

---

### 1. MODELO DE AMENAZAS (STRIDE)

| Categoría STRIDE | Vector de Amenaza en Café / IoT | Impacto en COOPAANP | Control de Mitigación Implementado |
| :--- | :--- | :--- | :--- |
| **Spoofing** (Suplantación) | Nodos sensores falsos o inyección de lotes inexistentes por intermediarios. | Inclusión de café no orgánico o de zonas deforestadas. | Autenticación mTLS con chips criptográficos ATECC608A y tokens JWT RS256 firmados. |
| **Tampering** (Adulteración) | Alteración de lecturas de pH, humedad o peso en liquidación de acopio. | Pérdida de certificación de especialidad (SCA) o fraude en pagos. | Cadena inmutable de hashes SHA-256 (Hash Chaining) por lote y firmas HMAC deterministas. |
| **Repudiation** (Repudio) | Productor o acopiador niega haber entregado o recibido un volumen de café. | Disputas financieras y ruptura de confianza cooperativa. | Registro de firma digital biométrica/criptográfica con timestamp inmutable y GUID en auditoría. |
| **Information Disclosure** | Fuga de datos personales (DNI, cuentas de ahorro) o precios de exportación. | Extorsión a productores o desventaja competitiva ante compradores. | Cifrado a nivel de columna (AES-256-GCM / pgcrypto), TLS 1.3 forzado y Row Level Security (RLS). |
| **Denial of Service (DoS)** | Saturación de endpoints de telemetría IoT o portal de visualización de clientes. | Interrupción de registros en cosecha y caída del visor WebXR en eventos gourmet. | Rate Limiting por token y por IP (Token Bucket), validación estricta de payloads (<5KB) y WAF. |
| **Elevation of Privilege** | Joven agrónomo o acopiador altera la calificación SCA o el estatus orgánico. | Exportación fraudulenta con sellos premium sin validación Q-Grader. | Control de Acceso Basado en Roles (RBAC) y Atributos (ABAC) con validación estricta en base de datos. |

---

### 2. MATRIZ DE CONTROLES OWASP TOP 10 (2021) & OWASP API TOP 10 (2023)

1. **A01:2021 - Broken Access Control (BOLA / BFLA):**
   - *Mitigación:* Validación de propiedad del recurso a nivel de capa de servicio y base de datos con PostgreSQL Row-Level Security (RLS). Un productor solo puede consultar sus parcelas y liquidaciones; un comprador solo puede consultar los lotes adquiridos o los eventos públicos de trazabilidad.

2. **A02:2021 - Cryptographic Failures:**
   - *Mitigación:* Cifrado en tránsito TLS 1.3 con conjuntos de cifrado modernos (ECDHE-ECDSA-AES256-GCM-SHA384). Cifrado en reposo para identificadores nacionales (DNI) y cuentas financieras con AES-256-GCM mediante extensión `pgcrypto`.

3. **A03:2021 - Injection (SQLi, NoSQLi, Command Injection):**
   - *Mitigación:* Prohibición absoluta de concatenación de cadenas en SQL. Uso exclusivo de consultas preparadas parametrizadas y ORM con validación de esquemas tipados (Pydantic / Zod / SQLAlchemy).

4. **A04:2021 - Insecure Design:**
   - *Mitigación:* Integración del principio de Privilegio Mínimo (PoLP), arquitectura Zero-Trust, segregación estricta de redes de telemetría IoT y redes de gestión empresarial.

5. **A05:2021 - Security Misconfiguration:**
   - *Mitigación:* Encabezados HTTP de seguridad estrictos (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Frame-Options: DENY`). Deshabilitación de listado de directorios y eliminación de banners de servidor.

6. **A06:2021 - Vulnerable and Outdated Components:**
   - *Mitigación:* Análisis automatizado de dependencias mediante escaneo periódico (Trivy, Dependabot, pip-audit) integrado en el pipeline de CI/CD.

7. **A07:2021 - Identification and Authentication Failures:**
   - *Mitigación:* Tokens JWT asimétricos con expiración corta (15 minutos) y Refresh Tokens rotativos con detección de reuso. Bloqueo de fuerza bruta tras 5 intentos fallidos y autenticación multifactor (MFA) para roles administrativos y Q-Graders.

8. **A08:2021 - Software and Data Integrity Failures:**
   - *Mitigación:* Verificación de hashes SHA-256 y firmas digitales antes de persistir cualquier actualización de firmware OTA en los nodos sensores IoT y antes de validar eventos EPCIS 2.0.

9. **A09:2021 - Security Logging and Monitoring Failures:**
   - *Mitigación:* Registro estructurado en formato JSON con correlación `trace_id`, exportación centralizada a SIEM inmutable y alertas en tiempo real ante eventos sospechosos (violación de firmas, múltiples accesos no autorizados).

10. **A10:2021 - Server-Side Request Forgery (SSRF):**
    - *Mitigación:* Filtrado estricto de URLs en generadores de QR GS1 Digital Link y resolutores de metadatos; prohibición de peticiones a rangos de IP privados (RFC 1918, `169.254.169.254`).

---

### 3. SUITE DE PRUEBAS DE SEGURIDAD AUTOMATIZADAS (READY FOR SECURITY TESTING)

El archivo `security/test_security_suite.py` contiene pruebas unitarias y de integración que validan:
1. Prevención de ataques de inyección SQL (SQLi).
2. Detección y bloqueo de ataques de repetición (Replay Attacks) en la telemetría IoT.
3. Rechazo de firmas criptográficas HMAC alteradas (Tamper Resistance).
4. Verificación de integridad en la cadena de eventos EPCIS (detección de ruptura de hash).
5. Cumplimiento de Row-Level Security y protección de PII.
