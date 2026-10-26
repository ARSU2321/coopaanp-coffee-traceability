# Proyecto COOPAANP — Memoria de estado y registro de lo construido

**Ruta del proyecto:** `C:\Proyecto-Cafe\coopaanp-coffee-traceability`  
**Fecha del informe:** 26 de octubre de 2026  
**Repositorio Git:** inicializado dentro de `coopaanp-coffee-traceability`  
**Commit base:** `13e8484` — *feat: initial commit of COOPAANP APEC traceability and 3D immersive platform* (21/10/2026)  
**Estado general:** prototipo funcional / demostrador navegable, con datos simulados y componentes de backend y base de datos aún no conectados.

> **Actualización posterior (26/10/2026):** las secciones 5.1 y 10 de este informe describen el motor Canvas 2D, que fue **reemplazado** por un gemelo digital Mapbox GL JS 3D conectado a PostGIS mediante `GET /api/parcelas-geojson`. El estado vigente de esa migración se detalla en el **Anexo 15** y en el `README.md`.

---

## 1. Resumen ejecutivo

Se construyó una plataforma web demostrativa para la **Cooperativa Agraria Andes del Norte del Perú (COOPAANP)**, en el marco del **Proyecto Piloto APEC CTI 207 2023A** y la metodología **GS1 Perú**.

La plataforma integra, en una sola aplicación web:

- Un **visor 3D del páramo andino** con modelo de elevación, curvas de nivel, puntos de interés y parcelas georreferenciadas.
- Una **fototeca de 19 evidencias de campo**.
- Un módulo de **telemetría IoT simulada** con variables agronómicas y firmas criptográficas.
- Un **perfil de catación SCA** con 87.50 puntos y gráfico radar.
- Un **LMS** con 3 ejes de capacitación, 9 cursos, quizzes y certificado digital.
- Un **simulador fintech** de crédito de cosecha y Agro-Score.
- Un **chatbot “Apu Páramo AI”** con motor local y conexión opcional a DeepSeek.
- Un módulo de **trazabilidad GS1 2D Digital Link / EPCIS 2.0** para el lote `LOT-2026-PAC-SHIL-088`.

Además, se prepararon:

- Un **esquema PostgreSQL/PostGIS** con 16 tablas, RLS, cifrado de datos sensibles y cadena de hashes SHA-256.
- Un **validador IoT en Python** con HMAC-SHA256, control de nonces, límites agronómicos y generación de eventos EPCIS 2.0.
- Una **suite de pruebas de seguridad** con 6 pruebas, todas aprobadas.
- Documentación de arquitectura, seguridad y material de entrenamiento APEC/GS1.

**Conclusión:** el proyecto tiene una cobertura funcional y narrativa muy amplia como demostrador, pero **no está listo para producción**: la mayoría de datos son estáticos, no hay base de datos conectada, la autenticación es de demostración y varias capacidades descritas en la documentación son visión de futuro, no implementación real.

---

## 2. Contexto del proyecto

| Elemento | Detalle |
|---|---|
| Cooperativa | COOPAANP — Cooperativa Agraria Andes del Norte del Perú |
| Territorio | Pacaipampa (Ayabaca) y Shilcaya (Huancabamba), Piura, Perú |
| Altitud | 2,150–3,120 m s. n. m. |
| Área | 85 ha certificadas orgánicamente |
| Beneficiarios | 75 familias socias caficultoras |
| Coordenadas centrales | `-4.9518° S, -79.7194° W` |
| Café | Geisha, Bourbon Amarillo, Typica, Caturra, Catimor |
| Estándares | GS1 EPCIS 2.0, GS1 2D Digital Link, EUDR UE 2023/1115 |
| Metodología | APEC CTI 207 2023A / GS1 Perú |
| Propuesta de valor | Venta directa, recuperación del +15% del margen, trazabilidad E2E, crédito justo y relevo generacional |

---

## 3. Estado del repositorio y cronología

### 3.1. Historial Git

| Fecha | Hecho |
|---|---|
| 21/10/2026 | Commit inicial `13e8484` con 11 archivos y 3,242 líneas: README, esquema SQL, arquitectura, entrenamiento APEC, handler IoT, suite de seguridad, servidor y dashboard inicial. |
| 22/10/2026 | Se amplía el proyecto: nuevos módulos JS, CSS, 19 fotografías, proxy DeepSeek, README reescrito y dashboard SPA extendido. |
| 26/10/2026 | Revisión completa, ejecución de pruebas y verificación del servidor. |

### 3.2. Cambios pendientes de commit

Actualmente el repositorio tiene trabajo **sin confirmar**:

```text
 M README.md
 M server.js
 M web/index.html
?? img/
?? web/css/
?? web/img/
?? web/js/
```

Esto significa que un clon del repositorio únicamente obtendría la versión inicial; **no se han subido todavía** los módulos JS, el CSS, las imágenes ni la ampliación del dashboard.

### 3.3. Diferencias principales frente al commit inicial

| Archivo | Cambio |
|---|---|
| `README.md` | Reescrito: de visión general a guía funcional con credenciales, DeepSeek y estructura de módulos. |
| `server.js` | Se añadió proxy `/api/chat` para DeepSeek, MIME `jpeg/webp/fuentes`, CSP ampliada y mensajes de inicio. |
| `web/index.html` | Creció de 1,065 a 1,425 líneas; se separaron datos y lógica en 9 módulos JS; se añadieron LMS, Fintech, Fototeca, Chatbot, GS1 y nuevos modales. |
| `web/js/` | Nuevos módulos: DEM 3D, POIs, parcelas, telemetría, LMS, fintech, chatbot, trazabilidad y fotos. |
| `web/css/` | Nueva hoja de estilos glassmorphism de 649 líneas. |
| `img/` y `web/img/` | 19 fotografías de campo, logo y copia de trabajo. |

---

## 4. Arquitectura implementada

```text
┌──────────────────────────────────────────────────────────────┐
│  NAVEGADOR                                                   │
│  SPA vanilla HTML + CSS + JavaScript                         │
│  ├─ Canvas 2D con proyección 3D propia (DEM del páramo)      │
│  ├─ Panel lateral dinámico + modales                         │
│  ├─ Módulos JS de datos y lógica                             │
│  └─ localStorage: sesión LMS y API Key DeepSeek              │
└──────────────────────────┬───────────────────────────────────┘
                           │ HTTP
┌──────────────────────────▼───────────────────────────────────┐
│  SERVIDOR NODE.JS (`server.js`, puerto 3000)                 │
│  ├─ Servidor estático de `web/`                              │
│  ├─ Protección básica contra path traversal                  │
│  ├─ Headers de seguridad                                     │
│  └─ Proxy POST `/api/chat` → api.deepseek.com                │
└──────────────────────────┬───────────────────────────────────┘
                           │ HTTPS
┌──────────────────────────▼───────────────────────────────────┐
│  DEEPSEEK API (opcional)                                     │
│  Modelo `deepseek-chat`, fallback a motor local              │
└──────────────────────────────────────────────────────────────┘

COMPONENTES PREPARADOS PERO NO CONECTADOS:
├─ PostgreSQL 15 + PostGIS + pgcrypto (schema.sql)
├─ TimescaleDB (mencionado, no habilitado)
├─ IoT Python (telemetry_handler.py)
└─ Suite de seguridad Python
```

**Características técnicas:**

- Sin framework frontend, sin bundler y sin dependencias npm.
- Aplicación de una sola página con navegación por JavaScript.
- Three.js se carga desde CDN, pero **el motor 3D actual no lo utiliza**: dibuja con `CanvasRenderingContext2D`.
- Los datos de POIs, parcelas, fotos, cursos, lotes y telemetría están en archivos JS estáticos.
- No hay API de datos, ni persistencia real de telemetría, ni backend de trazabilidad.

---

## 5. Módulos y funcionalidades

### 5.1. Visor DEM 3D del páramo

Archivo: `web/js/dem-3d.js` (521 líneas)

- Clase `Paramo3DEngine`.
- Malla procedural de **40 × 40 puntos** con relieve inspirado en la Cordillera de Huancabamba.
- Cálculo de altitud real simulada entre aproximadamente 2,050 y 3,120 m s. n. m.
- Proyección 3D a 2D con rotación, inclinación, zoom y paneo.
- Colores hipsométricos por franja altitudinal.
- Curvas de nivel cada 100 m.
- Rotación automática, vista superior 2D, centrado y restauración de cámara.
- Hover y clic sobre POIs y parcelas.
- HUD inferior con coordenadas y elevación aproximadas bajo el cursor.
- Efectos de niebla/partículas y cambio de fondo según clima.
- Conexión reactiva con el motor de telemetría.

**Limitación:** no usa WebGL ni Three.js pese a la referencia del README; es un motor propio de Canvas 2D.

### 5.2. Puntos de interés (POI)

Archivo: `web/js/points-of-interest.js` (364 líneas)

Seis procesos con coordenadas, ícono, insignia, fotos, protocolo paso a paso e informe técnico:

| POI | Dato destacado |
|---|---|
| Secado Solar & Acopio | Humedad 11.2%, 18 días, aw 0.58 |
| Beneficio Húmedo | pH 6.12 → 4.15 en 36 h, 3.1 L/kg |
| Cosecha Selectiva | 23.5° Brix, parcela El Mirador |
| Estación LoRaWAN | Nodo a 2,350 m s. n. m., RSSI -82 dBm |
| Laboratorio Q-Grader | SCA 87.50 pts, catadora CQI #88412 |
| Vivero Comunal | 15,500 plantones/año, EUDR |

Cada POI abre un modal con galería, pasos del proceso y reporte técnico.

### 5.3. Parcelas y cultivos

Archivo: `web/js/parcels.js` (212 líneas)

Seis fichas georreferenciadas:

- Parcela El Mirador — Don Juan Huamán — 3.5 ha.
- Finca La Esperanza — Rosa Neyra — 2.8 ha.
- Parcela Los Cedros — Ing. Carlos Maza — 4.2 ha.
- Parcela San Antonio — Don Segundo Calle — 3.1 ha.
- Parcela El Roble — Doña Luz Huamán — 2.4 ha.
- Reserva Comunal Páramo Shilcaya — 45 ha.

Cada ficha incluye GLN, coordenadas, polígono, certificaciones, tipo de suelo, riego, cultivos con porcentajes y pronóstico de cosecha. Las seis fichas suman 61 ha; no representan las 85 ha completas, sino una muestra del territorio.

### 5.4. Fototeca de campo

Archivos: `web/js/photos.js` (162 líneas), `img/`, `web/img/`

- Catálogo de **19 imágenes** con título, categoría, etapa y descripción.
- Incluye logo, catación SCA, análisis físico, germinadores, vivero, faenas comunales, cosecha, acopio y FICAFE.
- Galería con lightbox y ampliación.
- Las fotos se reutilizan en POIs, parcelas, LMS y trazabilidad.

**Observación:** la carpeta raíz `img/` conserva los originales, incluida una imagen de WhatsApp; `web/img/` es la copia servida, con `img1.jpeg` como equivalente de esa imagen.

### 5.5. Telemetría IoT simulada

Archivo: `web/js/telemetry.js` (145 líneas)

- Variables: temperatura ambiente, humedad relativa, radiación solar, presión, viento, humedad de suelo, temperatura de suelo, temperatura de fermentación, pH, humedad de grano, actividad de agua y batería.
- Presets climáticos: niebla, soleado, lluvia y noche.
- Oscilación automática cada 3.5 segundos.
- Sliders para humedad de grano, pH y radiación.
- Cálculo derivado de `aw` a partir de la humedad del grano.
- Firma pseudo-HMAC, nonce y drift simulados para el HUD.
- Actualización reactiva de la vista 3D.

**Limitación:** los valores y firmas son simulados en el navegador; no provienen de sensores ni de una API.

### 5.6. Cata SCA

- Perfil sensorial de 10 atributos.
- Puntaje total: **87.50 / 100**.
- Gráfico radar dibujado en Canvas.
- Predicción “IA ML”: 87.42 pts.
- Notas: jazmín, melocotón, lima dulce, miel de páramo, panela.
- Ficha del lote con proceso, EUDR, polígono WKT y cadena de custodia.

### 5.7. LMS

Archivos: `web/js/lms.js` (352 líneas), `web/index.html`

- 3 usuarios demostrativos:

| Usuario | Clave | Rol |
|---|---|---|
| `juan.huaman@coopaanp.org` | `agro2026` | Productor socio |
| `carmen.agronomo@coopaanp.org` | `tecnico2026` | Joven agrónoma digital |
| `admin@coopaanp.org` | `admin2026` | Administración |

- 3 ejes: Comercial, Financiero y Digital.
- 9 cursos y 19 lecciones reales cargadas.
- 9 quizzes con corrección automática.
- Persistencia de sesión en `localStorage`.
- +300 XP por curso completado.
- Insignias, progreso y certificado digital APEC-COOPAANP.

**Observación:** la duración declarada de varios cursos dice “3 lecciones”, pero el contenido cargado tiene 2; el progreso inicial de los usuarios no coincide exactamente con la fórmula de cursos completados.

### 5.8. Fintech

Archivo: `web/js/fintech.js` (97 líneas)

- Simulador de crédito de **S/ 2,000 a S/ 40,000** y **4 a 12 meses**.
- Tasa cooperativa: **0.95% mensual / 11.4% TEA**.
- Tasa bancaria comparativa: **3.50% mensual / 42.0% TEA**.
- Destinos: jornales, fertilización orgánica, secadores solares, renovación de cafetales.
- Cálculo de cuota, interés total y ahorro.
- Agro-Score: calidad SCA, EUDR, LMS y telemetría.
- Categorías AAA/AA/A y límite pre-aprobado.
- Solicitud simulada con código `CRED-2026-PAC-XXX`.

**Observación:** el cálculo usa interés simple, no amortización francesa, aunque el comentario del código menciona esta última.

### 5.9. Chatbot “Apu Páramo AI”

Archivo: `web/js/chatbot.js` (169 líneas)

- Motor local experto con respuestas sobre:
  - Fototeca.
  - Secado solar.
  - Fermentación y pH.
  - Parcelas y cultivos.
  - Coordenadas y terroir.
  - Crédito y fintech.
  - LMS.
  - Trazabilidad GS1/EUDR.
  - Configuración de DeepSeek.
- Integración con DeepSeek mediante `/api/chat` o llamada directa.
- API Key guardada en `localStorage`.
- Fallback automático al motor local si no hay clave o falla la API.
- Interfaz flotante con indicador de estado.

### 5.10. Trazabilidad GS1 2D / EPCIS 2.0

Archivo: `web/js/traceability.js` (129 líneas)

Lote demostrativo:

- Lote: `LOT-2026-PAC-SHIL-088`
- GTIN: `07751234560100`
- Serie: `SER-042-EXPORT-2026`
- GLN parcela: `7751234501015`
- GLN instalación: `7751234500018`
- Digital Link: `https://id.coopaanp.org.pe/01/07751234560100/21/SER-042?lot=LOT-2026-PAC-SHIL-088`

Incluye:

- Ficha del productor y la parcela.
- Botánica, sombra, suelo, cosecha y salario.
- Proceso: fermentación 36 h, pH 6.12 → 4.15, secado 18 días, humedad 11.2%, aw 0.58.
- Cata SCA 87.50 y notas sensoriales.
- EUDR: cero deforestación, Sentinel-2, línea base 31/12/2020, huella de carbono negativa.
- Cadena de 6 eventos con hashes SHA-256.
- QR decorativo SVG, copia de URL y simulador de escaneo móvil.

**Limitación:** el QR es un SVG ilustrativo, no un QR codificado real; los hashes son de demostración y la URL no resuelve a un servicio activo.

### 5.11. Interfaz y experiencia

Archivo: `web/css/styles.css` (649 líneas)

- Estética glassmorphism oscura con acentos verde, dorado, cian y violeta.
- Fondo 3D, cabecera HUD, barra lateral, panel de detalle y barra GPS.
- Modales para POIs, parcelas, cursos, certificado, DeepSeek, QR móvil y lightbox.
- Sliders, tarjetas estadísticas, timeline y badges.
- Tipografías del sistema y modo monoespaciado para datos técnicos.

**Limitación:** no se encontraron `@media` queries; la adaptación a móvil está pendiente.

---

## 6. Backend, base de datos, IoT y seguridad

### 6.1. Servidor Node.js

Archivo: `server.js` (131 líneas)

- Puerto `3000` o variable `PORT`.
- Sirve archivos estáticos desde `web/`.
- MIME types para HTML, CSS, JS, JSON, imágenes y fuentes.
- Sanitización de URL y comprobación de path traversal.
- Headers:
  - `Content-Type`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Content-Security-Policy` amplia.
- Proxy `POST /api/chat` hacia `api.deepseek.com` con `Authorization: Bearer`.
- Acepta clave enviada por el cliente o `DEEPSEEK_API_KEY` del entorno.

**Limitaciones de seguridad:** no hay HSTS, rate limiting, autenticación, límite de tamaño de body ni validación de origen; la CSP permite `unsafe-inline`, `unsafe-eval`, `https:`, `blob:` y `data:`.

### 6.2. Esquema PostgreSQL

Archivo: `database/schema.sql` (422 líneas)

- PostgreSQL 15+.
- Extensiones: `uuid-ossp`, `postgis`, `pgcrypto`.
- Esquema `coopaanp_trace`.
- 2 enums: `user_role`, `cte_type`.
- 16 tablas:
  - Maestros: `organizations`, `producers`, `farm_plots`, `products`.
  - Trazabilidad: `epcis_events`.
  - CTE: `cte_pre_harvest`, `cte_harvest`, `cte_wet_milling`, `cte_drying`, `cte_collection`, `cte_cupping_sensory`, `cte_export_packaging`.
  - IoT: `iot_devices`, `iot_agrometeorological_telemetry`, `iot_processing_telemetry`.
  - ESG: `esg_credentials`.
- 6 índices, incluidos GiST geoespaciales.
- RLS en `producers`, `epcis_events` y `cte_collection`.
- Política pública de lectura para compradores en `epcis_events`.
- Función `verify_event_hash_chain()` y trigger `trg_verify_epcis_hash` para validar la cadena SHA-256 en inserts.
- Cifrado previsto de DNI y datos bancarios con `pgcrypto`.

**Limitaciones:** el esquema no se ha ejecutado; no se crea la extensión TimescaleDB ni hypertables reales; el trigger solo cubre `INSERT`, no `UPDATE`/`DELETE`; solo existe una política RLS explícita; el hash del trigger SQL no coincide exactamente con el formato del handler Python.

### 6.3. Handler IoT en Python

Archivo: `iot/telemetry_handler.py` (185 líneas)

- Keystore de 3 dispositivos.
- Verificación HMAC-SHA256 con serialización canónica.
- Ventana de tiempo de ±120 segundos.
- Caché de nonces con TTL de 300 segundos.
- Detección de replay attacks.
- Validación de rangos agronómicos:
  - Temperatura: 4–36 °C.
  - Humedad: 15–100%.
  - Radiación: 0–1,400 W/m².
  - Fermentación: 10–42 °C.
  - pH: 3.5–6.8.
  - Humedad de grano: 9–60%.
- Generador de `TransformationEvent` EPCIS 2.0 en JSON-LD.
- Cadena de integridad SHA-256 con hash previo.
- Autotest ejecutable con `python iot/telemetry_handler.py`.

### 6.4. Documento de seguridad

Archivo: `security/SECURITY_AND_TESTING_SPEC.md` (61 líneas)

- Modelo de amenazas STRIDE.
- Matriz de controles OWASP Top 10 2021 y API Top 10.
- Controles descritos: mTLS, ATECC608A, JWT RS256, AES-256, RLS, rate limiting, TLS 1.3, HSTS, WAF, MFA, SIEM.
- Lista de pruebas previstas.

**Importante:** este documento describe la arquitectura objetivo; la mayoría de esos controles no están implementados en el prototipo.

### 6.5. Suite de pruebas

Archivo: `security/test_security_suite.py` (134 líneas)

Cubre:

1. Firma válida aceptada.
2. Payload manipulado rechazado.
3. Replay attack rechazado.
4. Timestamp expirado rechazado.
5. Valores agronómicos fuera de rango rechazados.
6. Integridad de la cadena de hashes EPCIS.

**Resultado de la ejecución:** `Ran 6 tests — OK`.

---

## 7. Documentación y material de entrenamiento

| Documento | Contenido |
|---|---|
| `README.md` (109 líneas) | Visión, inicio rápido, credenciales LMS, configuración DeepSeek y estructura de módulos. |
| `docs/ARQUITECTURA_PLATAFORMA_COOPAANP_APEC.md` (310 líneas) | Resumen ejecutivo, mapa de procesos CTE/KDE, claves GS1, Digital Link, arquitectura tecnológica, IoT, ESG, diccionario de datos, seguridad y roadmap de 5 fases. |
| `Entrenamiento_APEC_Trazabilidad_ESG.md` (747 líneas) | Transcripción y síntesis del PDF de entrenamiento de GS1 Perú, 32 páginas, con fecha 26/09/2026: antecedentes, piloto APEC, espárrago, café, madera, textiles, roadmap, cuestionario y contactos. |
| `security/SECURITY_AND_TESTING_SPEC.md` (61 líneas) | Modelo STRIDE, OWASP y plan de pruebas. |

---

## 8. Inventario de archivos

| Archivo | Líneas | Rol |
|---|---:|---|
| `README.md` | 109 | Guía principal |
| `server.js` | 131 | Servidor estático + proxy DeepSeek |
| `package.json` | 28 | Scripts npm |
| `database/schema.sql` | 422 | Esquema PostgreSQL/PostGIS |
| `docs/ARQUITECTURA...md` | 310 | Arquitectura y gobernanza |
| `Entrenamiento...md` | 747 | Material APEC/GS1 |
| `iot/telemetry_handler.py` | 185 | Validación IoT y EPCIS |
| `security/SECURITY...md` | 61 | Especificación de seguridad |
| `security/test_security_suite.py` | 134 | 6 pruebas de seguridad |
| `web/index.html` | 1,425 | SPA y lógica de vistas |
| `web/css/styles.css` | 649 | Estilos glassmorphism |
| `web/js/dem-3d.js` | 521 | Motor DEM 3D en Canvas |
| `web/js/points-of-interest.js` | 364 | 6 POIs y reportes |
| `web/js/parcels.js` | 212 | 6 parcelas georreferenciadas |
| `web/js/lms.js` | 352 | LMS, cursos y usuarios |
| `web/js/fintech.js` | 97 | Crédito y Agro-Score |
| `web/js/chatbot.js` | 169 | Chatbot local + DeepSeek |
| `web/js/photos.js` | 162 | Catálogo de 19 fotos |
| `web/js/telemetry.js` | 145 | Telemetría simulada |
| `web/js/traceability.js` | 129 | Dossier GS1/EPCIS |

Además: 19 imágenes de campo + logo en `img/` y `web/img/`.

---

## 9. Verificación técnica realizada

| Prueba | Resultado |
|---|---|
| Suite de seguridad Python | **6/6 OK** |
| Autotest del handler IoT | **OK**, genera evento EPCIS 2.0 |
| Chequeo de sintaxis JS de los 9 módulos | **OK** |
| Chequeo de sintaxis de `server.js` | **OK** |
| Arranque del servidor y petición a `/` | **HTTP 200**, 76,719 bytes |
| Entorno | Node.js v24.19.0 · Python 3.13.14 |
| Pruebas de navegador / E2E | No realizadas |
| Pruebas contra base de datos real | No realizadas |
| Pruebas contra DeepSeek real | No realizadas |

---

## 10. Qué está implementado, qué es simulado y qué falta

| Capacidad | Estado |
|---|---|
| Dashboard SPA navegable | Implementado |
| Visor DEM 3D | Implementado en Canvas 2D |
| POIs, parcelas y fotos | Implementado con datos estáticos |
| Telemetría | Simulada en el navegador |
| Firma HMAC y nonces | Simulados en frontend; validación real solo en Python |
| LMS, quizzes y certificado | Implementado en frontend con `localStorage` |
| Usuarios y contraseñas | Demostrativos, en texto plano dentro del JS |
| Fintech y Agro-Score | Simulador funcional |
| Chatbot local | Implementado |
| Integración DeepSeek | Implementada, pero no probada con clave real |
| Trazabilidad GS1 | Dossier estático y QR decorativo |
| Base de datos | Esquema preparado, no ejecutado ni conectado |
| API de trazabilidad / telemetría | No existe |
| WebXR / VR / AR | Visión en documentación, no implementado |
| Three.js | Cargado desde CDN, pero no utilizado por el motor actual |
| Responsive móvil | Sin `@media` queries; pendiente |
| Seguridad de producción | Parcial: headers y path traversal básicos |
| Tests de integración / E2E | Pendientes |
| Commit del trabajo reciente | Pendiente |

---

## 11. Hallazgos y riesgos técnicos

### Críticos

1. **Trabajo sin commit.** Los módulos JS, CSS, imágenes y la ampliación del dashboard no están versionados. Si se pierde la carpeta, se pierde la mayor parte del avance.
2. **No hay persistencia real.** Todo el sistema vive en archivos estáticos y `localStorage`; no hay API ni base de datos conectada.
3. **Autenticación de demostración.** Las credenciales LMS están en el código del cliente y no hay sesión segura, hash de contraseñas ni control de acceso real.
4. **Manejo de la API Key de DeepSeek.** Se guarda en `localStorage` y se envía desde el navegador; el proxy acepta claves del cliente. Para producción debe usarse una clave solo del servidor, con autenticación y rate limiting.
5. **Trazabilidad no verificable.** El QR es un SVG decorativo y los hashes son ilustrativos; no hay resolución GS1 Digital Link ni EPCIS real.

### Medios

6. **El “3D” es Canvas 2D.** No hay WebGL/Three.js/WebXR; la dependencia CDN cargada no se usa.
7. **Documentación optimista.** README y documentos describen controles y capacidades que el prototipo no implementa (mTLS, JWT, HSTS, WAF, RLS completa, WebXR, TimescaleDB).
8. **Base de datos incompleta.** No se habilita TimescaleDB ni se crean hypertables; el trigger anti-tampering solo cubre inserts; el hash SQL y el Python no son idénticos.
9. **Sin diseño responsive.** No hay breakpoints; la interfaz está pensada para escritorio.
10. **Pruebas limitadas.** Solo hay pruebas unitarias de seguridad e IoT; no hay pruebas de UI, integración, base de datos ni API.

### Menores

11. **Inconsistencias de datos:** las fichas de parcelas suman 61 ha, no 85; varias duraciones de cursos dicen 3 lecciones pero tienen 2; el progreso inicial del LMS no coincide con la fórmula; el Agro-Score tiende a dar 100/100.
12. **Fotos duplicadas:** `img/` y `web/img/` mantienen copias; la imagen de WhatsApp se convirtió en `img1.jpeg` solo en `web/img/`.
13. **Cálculo fintech:** se presenta como amortización, pero usa interés simple.
14. **CSP permisiva:** `unsafe-inline`, `unsafe-eval` y comodines `https:`, `blob:` y `data:` reducen la protección real.
15. **Dependencia de CDN:** Three.js se carga desde `cdnjs`; el motor actual no lo necesita, pero la etiqueta sigue ahí.

---

## 12. Próximos pasos recomendados

### Prioridad 0 — Asegurar el trabajo

1. Hacer commit de todos los cambios y activos:
   ```bash
   git add README.md server.js web/ img/
   git commit -m "feat: complete COOPAANP platform modules and assets"
   ```
2. Definir si el objetivo es **demostrador comercial** o **producto real**. El alcance cambia radicalmente.

### Prioridad 1 — Convertirlo en sistema real

3. Implementar API backend para:
   - Autenticación y sesiones.
   - Lotes, eventos EPCIS y parcelas.
   - Telemetría IoT.
   - Cursos y progreso LMS.
   - Solicitudes fintech.
4. Ejecutar y validar el esquema PostgreSQL en un entorno real; habilitar PostGIS, pgcrypto y TimescaleDB.
5. Sustituir datos estáticos por consultas a la base de datos.
6. Generar QR reales con la URL GS1 Digital Link y un endpoint de resolución.
7. Integrar el handler Python con el backend y un broker MQTT/LoRaWAN.

### Prioridad 2 — Seguridad y calidad

8. Mover la API Key de DeepSeek al servidor y eliminar su exposición en el cliente.
9. Implementar autenticación real, hash de contraseñas, RBAC y sesiones seguras.
10. Endurecer headers: HSTS, CSP estricta, `X-Frame-Options: DENY`, rate limiting y límite de body.
11. Añadir pruebas de integración, E2E y de base de datos.
12. Implementar diseño responsive y accesibilidad.

### Prioridad 3 — Producto y narrativa

13. Completar las 85 ha y las 75 familias en el mapa, no solo la muestra actual.
14. Validar y documentar la procedencia de las 19 fotografías.
15. Implementar WebXR/Three.js si se quiere cumplir la promesa inmersiva.
16. Añadir exportación de dossier PDF, certificados verificables y multiidioma.

---

## 13. Cómo ejecutar el proyecto

### Requisitos

- Node.js 18 o superior.
- Python 3.x solo para las pruebas.
- Navegador moderno.
- Conexión a internet si se quiere cargar Three.js desde CDN o usar DeepSeek.

### Arranque

```bash
cd C:\Proyecto-Cafe\coopaanp-coffee-traceability
npm start
```

Abrir:

```text
http://localhost:3000
```

### Pruebas

```bash
npm test
```

Equivale a:

```bash
python security/test_security_suite.py
python iot/telemetry_handler.py
```

### Credenciales LMS

| Usuario | Clave |
|---|---|
| `juan.huaman@coopaanp.org` | `agro2026` |
| `carmen.agronomo@coopaanp.org` | `tecnico2026` |
| `admin@coopaanp.org` | `admin2026` |

### DeepSeek

1. Abrir el botón **🔑 DeepSeek API**.
2. Pegar una clave `sk-...`.
3. Guardar.
4. Sin clave, el chatbot usa el motor local.

---

## 14. Conclusión

El proyecto ha avanzado desde un commit inicial de documentación y esquema hasta un **demostrador web amplio y visualmente cuidado**, con una narrativa de negocio coherente y una cobertura funcional que abarca terroir, trazabilidad, IoT, capacitación, finanzas y sostenibilidad.

Lo construido es valioso para presentaciones, validación conceptual y levantamiento de requisitos. Sin embargo, **la brecha entre el demostrador y un sistema operativo real sigue siendo significativa**: falta persistencia, API, autenticación segura, QR reales, integración IoT, pruebas de extremo a extremo y el commit del trabajo reciente.

La recomendación principal es **asegurar el versionado ahora** y, antes de añadir más funcionalidades, decidir el alcance: mantenerlo como demo comercial o iniciar la fase de backend y datos reales.

---

*Documento generado a partir de la revisión completa del repositorio el 26/10/2026.*

---

## Anexo 15. Migración a WebGIS 3D real (Mapbox GL JS + PostGIS)

**Fecha de ejecución:** 26/10/2026  
**Objetivo:** sustituir el motor Canvas 2D simulado por un motor cartográfico 3D conectado a la base de datos espacial.

### 15.1. Cambios implementados

| Componente | Cambio |
|---|---|
| `web/js/mapa-3d.js` | **Nuevo.** Clase `CoopaanpMap`: inicialización de Mapbox, token público, terreno 3D, sky, hillshade, parcelas GeoJSON, marcadores POI, popups glass, GS1 Digital Link, HUD GPS, clima, cámara y estados de error. |
| `web/index.html` | Se eliminó el CDN de Three.js y el `<canvas>` del DEM. Se añadieron CSS/JS de Mapbox GL JS v2.15.0, `<meta name="mapbox-access-token">`, `#map-container` y la inicialización `new CoopaanpMap(...)`. |
| `web/css/styles.css` | Se reemplazó `#canvas-container` por `#map-container`; se añadieron estilos para popups glass, marcadores POI, controles Mapbox, HUD de estado y errores. |
| `web/js/dem-3d.js` | **Obsoleto.** Se conserva solo como referencia histórica y ya no se carga. |
| `server.js` | Se agregó el pool `pg`, la consulta PostGIS y la ruta `GET /api/parcelas-geojson`. Se reforzó la comprobación anti path traversal y la CSP para workers de Mapbox. |
| `package.json` | Se agregó la dependencia `pg` (^8.23.1). |
| `README.md` | Se documentaron el token de Mapbox, `DATABASE_URL`, `PGSSL` y la nueva estructura. |
| `security/test_security_suite.py` | Se corrigió una colisión de nonces en `setUp` que hacía intermitente el test de replay. |

### 15.2. Flujo de datos

```text
Navegador (Mapbox GL JS 3D)
   │  fetch('/api/parcelas-geojson')
   ▼
Node.js (server.js, pool pg)
   │  JSONB ya serializado por PostgreSQL
   ▼
PostgreSQL + PostGIS
   └─ coopaanp_trace.farm_plots
      └─ ST_AsGeoJSON(polygon_boundary)
```

### 15.3. Contrato del endpoint

`GET /api/parcelas-geojson`

- **200** `application/geo+json`: FeatureCollection con las parcelas.
- **503** `application/json`: falta `DATABASE_URL` o el driver `pg`.
- **500** `application/json`: error de conexión/consulta PostGIS.

La consulta usa `jsonb_build_object`, `jsonb_agg` y `ST_AsGeoJSON(fp.polygon_boundary)::jsonb`, y se entrega como texto (`::text`) para que Node no reconstruya el JSON.

### 15.4. Configuración

1. **Mapbox:** completar `web/index.html`:
   ```html
   <meta name="mapbox-access-token" content="pk.eyJ1...">
   ```
   o abrir `http://localhost:3000/?mapbox_token=pk.eyJ1...`.

2. **PostGIS:**
   ```powershell
   $env:DATABASE_URL = "postgresql://usuario:clave@localhost:5432/coopaanp"
   $env:PGSSL = "true"   # solo si el proveedor exige TLS
   npm start
   ```

3. Cargar el esquema:
   ```bash
   psql -U postgres -d coopaanp -f database/schema.sql
   ```

### 15.5. Verificación ejecutada

| Prueba | Resultado |
|---|---|
| Sintaxis de `mapa-3d.js`, `server.js` y módulos JS | OK |
| `npm test` (seguridad + IoT) | 6/6 OK; autotest EPCIS OK |
| Suite de seguridad 5 ejecuciones consecutivas | OK |
| Endpoint sin `DATABASE_URL` | HTTP 503 JSON con hint |
| Endpoint con credenciales inválidas | HTTP 500 JSON, sin caída del servidor |
| SPA y assets (`/`, CSS, `mapa-3d.js`) | HTTP 200 |
| Path traversal (`/../server.js`) | HTTP 403 |
| Parseo SQL del query PostGIS | OK (`pgsql-ast-parser`) |
| Prueba de humo del módulo con Mapbox simulado | 2 parcelas, 2 marcadores, popups GS1 OK |
| PostgreSQL 18.4 + PostGIS 3.6.2 en clúster aislado | OK (instalación portátil, sin tocar la base del usuario) |
| Carga de `database/schema.sql` con `ON_ERROR_STOP=1` | OK (exit 0) |
| Carga de `database/seed_demo.sql` | OK: 1 organización, 1 productor, 2 parcelas |
| Geometrías del seed | `ST_IsValid = true`, SRID 4326 |
| Endpoint con rol propietario | HTTP 200, 2 features, `Polygon`, UTF-8 correcto |
| Endpoint con rol `coopaanp_web` + RLS | HTTP 200, 2 features |
| RLS de `producers` sin política | 0 productores y 0 filas en el join (bloqueo esperado) |
| RLS con `rls_web_read_producers` | 1 productor y 2 filas en el join |
| Acceso a columnas sensibles (`encrypted_national_id`) | Permiso denegado al rol web |
| Aviso sin token en Edge headless | OK (captura 1440×900; mensaje glass y HUD visibles) |
| Validación visual con token Mapbox real | OK: 1440×900, WebGL SwiftShader, 2 parcelas, 6 POIs, terreno/sky/hillshade |
| Peticiones a Mapbox durante la captura final | 61/61 HTTP 200/204; sin fallos de red |
| Warnings/errores de consola de Mapbox | 0 (overlay fuera de `#map-container` y fuente DEM independiente para hillshade) |
| Popup de parcela | OK: nombre, productor, altitud, áreas y GS1 Digital Link |
| Popup de POI | OK: ficha, foto y GS1 Digital Link |
| Payload con 2 parcelas | 1.515 B; 660 B/parcela; p50 1,8 ms |
| Payload con 75 parcelas | 53.995 B; 663 B/parcela (escenario de 75 socios) |
| Payload con 500 parcelas | 357.781 B; 659 B/parcela; p50 23,3 ms; máx 24,8 ms |
| Compresión HTTP | No configurada; los tamaños son sin gzip |

La validación PostGIS se ejecutó en un PostgreSQL 18.4 portátil con PostGIS 3.6.2, en un puerto aislado y con datos demo. No se modificó la instalación de PostgreSQL del usuario ni se usaron credenciales ajenas.

La validación visual se ejecutó en Edge headless a 1440×900 con WebGL por software (SwiftShader) y un token público temporal proporcionado por el usuario. El token no se guardó en el repositorio: se validó primero por query string y, en la comprobación final, se inyectó temporalmente en `<meta name="mapbox-access-token">`; después se restauró el placeholder `TU_TOKEN_AQUI` y se eliminó el perfil temporal. La captura final no registró errores ni warnings de consola. Se confirmaron el terreno, la capa `sky`, el hillshade, los 6 marcadores, las 2 parcelas y los popups con GS1. A pitch 65 las parcelas quedan cerca del borde inferior por la elevación del terreno; para la inspección detallada se usó un encuadre a pitch 50 y zoom 15,05, manteniendo el motor 3D.

El script SQL aportado usaba `gln` y `polygon_coordinates`, columnas que no existen en el esquema. Se adaptó a `plot_gln` y `polygon_boundary`, y se completaron `producer_id`, altitud, áreas, centroide y certificación. Las áreas declaradas se recalcularon con `ST_Area(polygon_boundary::geography)` para que la ficha coincida con la geometría (1,20 y 1,23 ha). Las dos geometrías resultantes son válidas (`ST_IsValid = true`, SRID 4326). El payload crece de forma lineal (~660 B por parcela): 75 socios ocupan ~54 KB y 500 parcelas ~358 KB. Las filas sintéticas de 75 y 500 se eliminaron al terminar; la base de prueba quedó con las 2 parcelas solicitadas.

### 15.6. Pendientes para cerrar la migración

1. Cargar las parcelas reales en `coopaanp_trace.farm_plots` de producción con las credenciales reales; el endpoint y RLS ya están validados en el clúster aislado.
2. Aplicar `database/rls_web_user.sql` al rol de conexión de producción.
3. Configurar el token público de Mapbox en `web/index.html` o mediante la URL de despliegue; no versionarlo.
4. Repetir la captura E2E contra el entorno de producción y adjuntarla a la demostración.
