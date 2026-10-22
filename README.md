# Plataforma de Trazabilidad Inteligente, Inmersiva 3D y Credenciales ESG
## Cooperativa Agraria Andes del Norte del Perú (COOPAANP) -- Sierra Piurana
### Proyecto Piloto APEC CTI 207 2023A | Metodología GS1 Perú

[![APEC Project](https://img.shields.io/badge/APEC-CTI%20207%202023A-blue.svg)](https://www.apec.org)
[![GS1 Standard](https://img.shields.io/badge/GS1-EPCIS%202.0%20%26%20Digital%20Link-orange.svg)](https://www.gs1pe.org)
[![Security Standard](https://img.shields.io/badge/Security-OWASP%20ASVS%20v4.0%20Ready-emerald.svg)](security/SECURITY_AND_TESTING_SPEC.md)
[![EUDR Compliance](https://img.shields.io/badge/EUDR-Zero%20Deforestation%20(Reg.%20UE%202023%2F1115)-success.svg)](database/schema.sql)
[![Security Tests](https://img.shields.io/badge/Security%20Tests-6%2F6%20Passed-brightgreen.svg)](security/test_security_suite.py)

---

## 📌 1. Visión del Proyecto

La transformación digital y comercial de la caficultura altoandina constituye un imperativo estratégico para erradicar las fallas estructurales de mercado que asolan a los pequeños productores de la sierra piurana. En este corredor biológico de alta agrobiodiversidad, las familias caficultoras enfrentan una intermediación forzosa que absorbe sus márgenes de ganancia y degrada la visibilidad del origen de sus cafés de especialidad.

Esta solución integra:
- **Cobertura Territorial:** **85 hectáreas certificadas orgánicamente** en los distritos de **Pacaipampa (Ayabaca)** y el sector **Shilcaya (Huancabamba)**, departamento de Piura, Perú.
- **Beneficiarios:** **75 familias socias caficultoras**, posicionando a los jóvenes rurales como dinamizadores del relevo generacional (*Agrónomos Digitales*).
- **Recuperación de Valor:** Rescate del **15% del margen económico** retenido históricamente por acopiadores intermediarios mediante venta directa y verificable a compradores de Europa y Asia.
- **Tecnologías 4.0:** Algoritmos de optimización mediante gradiente (*Gradient Boosting*), nodos sensoriales IoT con chip criptográfico de hardware, motor inmersivo WebXR (VR/AR) y GS1 2D Digital Link.

---

## 🚀 2. Arquitectura del Sistema

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        CAPA DE EXPERIENCIA E INTERACCIÓN                               │
│  ┌───────────────────────┐  ┌──────────────────────┐  ┌───────────────────────────────┐ │
│  │ App Móvil Agrónomos   │  │ Portal Web B2B / ERP │  │ Visor Inmersivo WebXR (VR/AR) │ │
│  │ Jóvenes (Offline PWA) │  │ Cooperativa COOPAANP │  │ Tostadores Europa / Asia      │ │
│  └───────────┬───────────┘  └──────────┬───────────┘  └───────────────┬───────────────┘ │
└──────────────┼─────────────────────────┼──────────────────────────────┼─────────────────┘
               │                         │                              │
               ▼                         ▼                              ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        API GATEWAY SEGURO & ZERO TRUST PROXY                           │
│  - Terminación TLS 1.3 | WAF OWASP ModSecurity | Rate Limiter (Token Bucket)           │
│  - OAuth 2.0 / OpenID Connect (JWT RS256) | mTLS para Gateways IoT                     │
└────────────────────────────────────────┬───────────────────────────────────────────────┘
                                         │
┌────────────────────────────────────────┴───────────────────────────────────────────────┐
│                           CAPA DE MICROSERVICIOS DE NEGOCIO                            │
│  ┌────────────────────────┐ ┌─────────────────────────┐ ┌────────────────────────────┐ │
│  │ Ingestión Telemetría   │ │ Núcleo EPCIS 2.0 &      │ │ Motor Analítico IA         │ │
│  │ IoT (MQTT/mTLS Bridge) │ │ GS1 Digital Link Server │ │ (Gradient Boosting Modelo) │ │
│  └───────────┬────────────┘ └───────────┬─────────────┘ └─────────────┬──────────────┘ │
│  ┌───────────┴────────────┐ ┌───────────┴─────────────┐ ┌─────────────┴──────────────┐ │
│  │ Módulo Fintech &       │ │ Validador ESG &         │ │ Módulo Inmersivo 3D        │ │
│  │ Liquidación Justa +15% │ │ Compliance EUDR Polygons│ │ (Digital Twin de Páramo)   │ │
│  └────────────────────────┘ └─────────────────────────┘ └────────────────────────────┘ │
└────────────────────────────────────────┬───────────────────────────────────────────────┘
                                         │
┌────────────────────────────────────────┴───────────────────────────────────────────────┐
│                               CAPA DE PERSISTENCIA SEGURA                              │
│  ┌─────────────────────────────────────┐  ┌──────────────────────────────────────────┐ │
│  │ PostgreSQL 15+ & PostGIS            │  │ TimescaleDB (Hypertable)                 │ │
│  │ - Cifrado AES-256 (pgcrypto)        │  │ - Series de tiempo IoT (pH, Temp, Hum)   │ │
│  │ - Row Level Security (RLS)          │  │ - Compresión columnar optimizada         │ │
│  │ - Hash Chaining SHA-256 Anti-Fraude │  │ - Firma digital por bloque temporal      │ │
│  └─────────────────────────────────────┘  └──────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📦 3. Estructura del Repositorio

- [`database/schema.sql`](database/schema.sql): Esquema DDL en PostgreSQL con PostGIS, TimescaleDB, Row Level Security (RLS), cifrado de datos sensibles con `pgcrypto` (AES-256) y validación criptográfica anti-manipulación (*Hash Chaining* SHA-256).
- [`docs/ARQUITECTURA_PLATAFORMA_COOPAANP_APEC.md`](docs/ARQUITECTURA_PLATAFORMA_COOPAANP_APEC.md): Documento maestro de arquitectura y gobernanza bajo el estándar oficial Markdown del Proyecto APEC CTI 207 2023A.
- [`iot/telemetry_handler.py`](iot/telemetry_handler.py): Microservicio en Python para verificación de firmas HMAC-SHA256, mitigación de ataques de repetición (*Replay Attacks*) y generador de eventos JSON-LD compatibles con **EPCIS 2.0**.
- [`security/SECURITY_AND_TESTING_SPEC.md`](security/SECURITY_AND_TESTING_SPEC.md): Especificación de seguridad integral, modelo de amenazas **STRIDE** y matriz de mitigación de controles **OWASP Top 10**.
- [`security/test_security_suite.py`](security/test_security_suite.py): Suite de pruebas automatizadas que validan resistencia a manipulación, inyección de datos fuera de rango y ruptura de hashes.
- [`web/index.html`](web/index.html): Plataforma inmersiva 3D WebXR del páramo andino con simulación de terroir, cata SCA con radar chart, telemetría IoT y resolución GS1 2D Digital Link.
- [`server.js`](server.js): Servidor seguro en Node.js con cabeceras de endurecimiento (*Content-Security-Policy, X-Frame-Options, HSTS*) y prevención de *Path Traversal*.

---

## 🛠️ 4. Guía de Inicio Rápido (Quick Start)

### Prerrequisitos
- **Node.js** v18+ (probado en v26.2.0)
- **Python** 3.10+ (probado en 3.11.6)
- **Git** v2.30+

### Paso 1: Ejecutar la Suite de Pruebas de Seguridad
Verifica que todos los controles de ciberseguridad, firmas HMAC y cadenas inmutables estén operativos:
```bash
npm run test:security
```
*Salida esperada:*
```text
Ran 6 tests in 0.002s
OK
```

### Paso 2: Iniciar la Plataforma Inmersiva 3D
Inicia el servidor web seguro local:
```bash
npm start
```
Abre tu navegador en:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 🌐 5. Cómo Subir este Proyecto a GitHub

Sigue estos sencillos pasos en tu terminal para publicar el repositorio en tu cuenta de GitHub:

### 1. Crear un nuevo repositorio en GitHub
1. Ingresa a [github.com/new](https://github.com/new).
2. Asigna un nombre al repositorio, por ejemplo: `coopaanp-coffee-traceability`.
3. Selecciona **Public** o **Private**.
4. **No** inicialices con README, .gitignore ni licencia (ya están creados y configurados en este proyecto).
5. Haz clic en **Create repository**.

### 2. Vincular el repositorio local y subir los cambios
Ejecuta los siguientes comandos en la raíz del proyecto (`ProyectoCafe`):

```bash
# 1. Asegurar que la rama principal se llame 'main'
git branch -M main

# 2. Agregar tu repositorio remoto de GitHub (reemplaza TU_USUARIO y TU_REPOSITORIO)
git remote add origin https://github.com/TU_USUARIO/coopaanp-coffee-traceability.git

# 3. Subir el código a GitHub
git push -u origin main
```

*(Si utilizas autenticación por SSH, el comando remoto es: `git remote add origin git@github.com:TU_USUARIO/coopaanp-coffee-traceability.git`)*

---

## 🔒 6. Cumplimiento de Estándares Internacionales

1. **APEC CTI 207 2023A:** Adopción del marco de gobernanza digital para trazabilidad transfronteriza y credenciales ESG en micro y pequeñas empresas agroindustriales (MSMEs).
2. **GS1 Global Standards:**
   - **GLN (Global Location Number):** Identificación inequívoca de las 75 parcelas y centros de acopio.
   - **GTIN (Global Trade Item Number):** Identificación de sacos de exportación de 69kg y café pergamino de 55kg.
   - **SSCC (Serial Shipping Container Code):** Agrupación logística de pallets consolidados para Europa y Asia.
   - **GS1 2D Digital Link:** Enlace universal B2B / B2C mediante código bidimensional.
3. **Reglamento UE 2023/1115 (EUDR):** Cero deforestación auditada mediante polígonos satelitales WGS84 sobre las 85 ha con fecha de corte de diciembre de 2020.
4. **OWASP ASVS v4.0:** Protección Zero-Trust contra inyección SQL, ataques de repetición, escalamiento de privilegios y fuga de información sensible de productores.

---
*Desarrollado para la Cooperativa Agraria Andes del Norte del Perú (COOPAANP) y el Proyecto APEC CTI 207 2023A.*
