# Plataforma de Trazabilidad Inteligente, WebGIS 3D, LMS, Fintech & Credenciales ESG
## Cooperativa Agraria Andes del Norte del Perú (COOPAANP) -- Sierra Piurana
### Proyecto Piloto APEC CTI 207 2023A | Metodología GS1 Perú

[![APEC Project](https://img.shields.io/badge/APEC-CTI%20207%202023A-blue.svg)](https://www.apec.org)
[![GS1 Standard](https://img.shields.io/badge/GS1-EPCIS%202.0%20%26%20Digital%20Link-orange.svg)](https://www.gs1pe.org)
[![Security Standard](https://img.shields.io/badge/Security-OWASP%20ASVS%20v4.0%20Ready-emerald.svg)](security/SECURITY_AND_TESTING_SPEC.md)
[![EUDR Compliance](https://img.shields.io/badge/EUDR-Zero%20Deforestation%20(Reg.%20UE%202023%2F1115)-success.svg)](database/schema.sql)
[![DeepSeek AI](https://img.shields.io/badge/AI%20Chatbot-DeepSeek%20V3%20Ready-purple.svg)](web/js/chatbot.js)

---

## 📌 1. Visión y Alcance del Proyecto

La plataforma digital de **COOPAANP** integra tecnologías 4.0 para transformar la cadena de valor del café de especialidad de alta montaña en la sierra piurana:
- **Ecosistema & Terroir:** **85 hectáreas orgánicas** en **Pacaipampa y Shilcaya** (Piura, Perú) entre los **2,150 y 3,120 m.s.n.m.** en la cuenca de recarga del Río Quiroz. Coordenadas reales: `-4.9518° S, -79.7194° W`.
- **Gemelo Digital 3D (Mapbox GL JS + PostGIS):** Mapa satelital 3D por defecto (`satellite-streets-v12`) con terreno (`raster-dem` de Mapbox Terrain), capa de cielo, hillshade y polígonos de parcelas consultados en vivo desde `coopaanp_trace.farm_plots`. Centro en Pacaipampa, Piura (`-79.7194, -4.9518`) con pitch de 62°.
- **Puntos de Proceso & Fotografías:** Inspección detallada con galerías fotográficas en alta resolución, protocolos paso a paso e informes técnicos para:
  1. *Secado Solar (Camas Africanas / Marquesinas)*: Humedad al 11.2%, actividad de agua $a_w = 0.58$, volteos horarios.
  2. *Beneficio Húmedo & Fermentación Anaeróbica*: Biorreactores sellados inox, curva cinética de descenso de pH a 4.15 en 36h, huella hídrica < 3.2 L/kg.
  3. *Cosecha Selectiva de Altura*: Recolección manual a 23.5° Brix bajo dosel de Romerillo y Aliso.
  4. *Estación Meteorológica LoRaWAN*: Nodo solar autónomo a 2,350 msnm con piranómetro PAR y termohigrómetro.
  5. *Centro de Acopio & Catación Q-Grader*: Protocolo SCA con 87.50 puntos de taza extraordinaria.
  6. *Vivero Forestal de Páramo*: 15,500 plantones nativos anuales para regeneración y amortiguamiento EUDR.
- **Mapeo de Parcelas Vecinas & Cultivos Sembrados:** Mapeo satelital y ficha técnica de qué han sembrado los socios vecinos (Café Geisha, Bourbon, Typica, Maíz nativo, Granadilla andina, Aguaymanto y Reserva Comunal de Páramo virgen).
- **Telemetría Dinámica en Tiempo Real:** Oscilación y sliders de control manual de temperatura, humedad, pH y radiación solar con firmas criptográficas por hardware ATECC608A / HMAC-SHA256.
- **Sistema LMS de Gestión de Aprendizaje:** Autenticación con usuarios y contraseñas, 3 ejes de capacitación (Comercial, Financiero y Digital), lecciones interactivas, quizzes con auto-calificación y emisión de Certificado Digital de Competencias APEC-COOPAANP.
- **Módulo Fintech Agro-Cooperativo:** Simulador de financiamiento de cosechas con tasa preferencial del 0.95% mensual (11.4% TEA) vs 3.5% de la banca tradicional, Agro-Score de confianza digital y solicitud inmediata.
- **Chatbot Inteligente "Apu Páramo AI":** Soporte directo para **DeepSeek API** (DeepSeek-Chat V3 / Reasoner) con botón de configuración de API Key en la interfaz, más un motor de conocimiento agronómico local offline.
- **Trazabilidad QR GS1 2D Completa:** Código bidimensional estándar GS1 Digital Link, ficha exhaustiva de lote, cadena criptográfica SHA-256 de eventos EPCIS 2.0 y simulador de escaneo en smartphone.

---

## 🛠️ 2. Guía de Ejecución Rápida

> **Demostración, no producción.** Los usuarios del LMS, la telemetría, las
> predicciones agronómicas y los cálculos financieros son ejemplos; no deben
> usarse para decisiones reales ni como evidencia de certificación o cumplimiento.
> El LMS no proporciona autenticación segura para un despliegue público.

### Prueba sin configuración adicional

Con Node.js 18 o superior, ejecuta `npm install` y después `npm start`.
Abre <http://localhost:3000> y explora los módulos. En pantallas pequeñas,
elige un módulo para abrir su contenido y usa **Módulos** para volver al menú.

- Sin token de Mapbox, los módulos siguen disponibles, pero el mapa 3D no se muestra.
- Sin PostgreSQL/PostGIS no se cargan parcelas desde la base de datos; las
  fichas demostrativas locales siguen disponibles.
- Sin DeepSeek se utiliza el asistente local. Sin el servicio Python, las
  predicciones agronómicas usan una heurística integrada en Node.js.
- Algunas bibliotecas y funciones visuales requieren conexión a internet.

Ejecuta `npm test` para las pruebas incluidas. Para un uso público real se
necesitan autenticación, protección de servicios, datos verificados y una
revisión independiente de seguridad y cumplimiento.

### Compartir la demostración con Render

El archivo `render.yaml` configura un servicio Node para la demostración. GitHub
Pages por sí solo no ejecuta el servidor ni sus API.

1. Inicia sesión en [Render](https://dashboard.render.com/) y conecta la cuenta
   de GitHub que tenga acceso a este repositorio (puede permanecer privado).
2. Crea un **Blueprint** desde el repositorio y la rama `main`.
3. Cuando Render solicite `MAPBOX_PUBLIC_TOKEN`, introduce un token público
   `pk.`; no lo subas a Git ni uses un token secreto `sk.`.
4. Finalizado el despliegue, comparte la URL HTTPS `*.onrender.com` que Render
   proporcione. Restringe el token en Mapbox a esa URL y a tus dominios locales
   de desarrollo. Si configuras `MAPBOX_ALLOWED_ORIGINS`, incluye la URL HTTPS
   de Render sin barra final.

Sin `DATABASE_URL` el mapa no cargará parcelas de PostGIS. Sin el servicio ML,
se usa la heurística local. El plan gratuito puede suspenderse por inactividad;
la primera visita posterior puede tardar en responder. No configures una clave
de DeepSeek compartida en una demo pública: el proxy no tiene autenticación ni
limitación de uso. Esta configuración es solo para demostración.

### Prerrequisitos
- **Node.js** v18+ (instalado en el sistema)
- Navegador web moderno (Chrome, Edge, Firefox, Safari)

### Iniciar el Servidor Web
En la carpeta raíz del proyecto, ejecuta:
```bash
npm install
npm start
```
O directamente con Node.js:
```bash
node server.js
```

Abre tu navegador en:
👉 **[http://localhost:3000](http://localhost:3000)**

### Configurar Mapbox y PostgreSQL/PostGIS

1. **Token público de Mapbox** (empieza por `pk.`, nunca uses un token `sk.`):
   - Genera uno en [account.mapbox.com/access-tokens](https://account.mapbox.com/access-tokens/) y **restringe las URLs permitidas** del token a tu dominio en el Dashboard de Mapbox.
   - Copia `.env.example` a `.env` y complétalo: el token **NO va en el HTML**; el servidor lo entrega vía `GET /api/mapbox-token` (con filtro de orígenes vía `MAPBOX_ALLOWED_ORIGINS`).
   - Alternativa local sin servidor: abre `http://localhost:3000/?mapbox_token=pk.eyJ1...` (el token queda en `localStorage`).
   - Sin token, el mapa muestra un aviso glassmorphism explicativo en lugar de fallar.

2. **Secretos en `.env`** (no commit): `DATABASE_URL`, `PGSSL`, `DEEPSEEK_API_KEY`, `MAPBOX_PUBLIC_TOKEN`, `MAPBOX_ALLOWED_ORIGINS`. `server.js` los carga automáticamente (parser propio, sin `dotenv`); ver modelo en `.env.example`.

3. **PWA / Service Worker** (`web/sw.js`): precachea assets propios y librerías CDN versionadas; images/panoramas 360° se cachean al primer uso (`cache-first`); `/api/parcelas-geojson` usa `stale-while-revalidate` (respuesta instantánea + refresco). Las teselas, estilos y sprites de Mapbox **nunca** se cachean (ToS de Mapbox); el alivio del 429 lo aporta el preflight del servidor. Para forzar una nueva versión incrementa `CACHE_VERSION` en `sw.js`.

4. **Crear la base y cargar el esquema** (PostgreSQL 15+ con PostGIS):
   ```bash
   createdb -U postgres coopaanp
   psql -U postgres -d coopaanp -f database/schema.sql
   ```
   El esquema instala PostGIS, `pgcrypto` y `uuid-ossp`. Si tu instalación no incluye PostGIS, instala el bundle oficial para tu versión de PostgreSQL antes de cargarlo.

5. **(Opcional) Datos de demostración** para probar el mapa sin esperar la carga real:
   ```bash
   psql -U postgres -d coopaanp -f database/seed_demo.sql
   ```
   Inserta una organización, un productor y dos parcelas georreferenciadas alrededor de Pacaipampa. Es idempotente y está pensado solo para desarrollo.

6. **Crear el rol web y aplicar RLS** (recomendado para producción):
   ```sql
   CREATE ROLE coopaanp_web LOGIN PASSWORD 'CAMBIA_ESTA_CLAVE';
   ```
   ```bash
   psql -U postgres -d coopaanp -f database/rls_web_user.sql
   ```
   El script concede solo las columnas que necesita el endpoint y crea políticas de lectura para `producers` y `farm_plots`. Esto es importante: `producers` tiene RLS activo y, sin una política de `SELECT`, el `INNER JOIN` del endpoint devuelve **0 parcelas**.

7. **Conectar el servidor** con el rol web:
   ```powershell
   $env:DATABASE_URL = "postgresql://coopaanp_web:CAMBIA_ESTA_CLAVE@localhost:5432/coopaanp"
   $env:PGSSL = "true"   # solo si el proveedor exige TLS
   npm start
   ```
   Para una prueba rápida puedes usar el propietario (`postgres`), que omite RLS por diseño; no lo uses en producción.

8. **Verificar el endpoint**:
   ```powershell
   curl.exe -i http://localhost:3000/api/parcelas-geojson
   ```
   Debe responder `200 application/geo+json` con una `FeatureCollection`. El endpoint construye el GeoJSON íntegramente en PostgreSQL con `jsonb_build_object`, `jsonb_agg` y `ST_AsGeoJSON(polygon_boundary)`. Si aún no hay filas en `farm_plots`, responde con `features: []` y la UI muestra un aviso.

---

## 🔑 3. Credenciales Pre-configuradas para el LMS

El sistema LMS cuenta con cuentas demostrativas para probar los diferentes perfiles:

| Perfil | Usuario / Correo | Contraseña | Rol en la Cooperativa |
| :--- | :--- | :--- | :--- |
| **Don Juan Huamán** | `juan.huaman@coopaanp.org` | `agro2026` | Productor Socio • Parcela El Mirador |
| **Carmen Jiménez** | `carmen.agronomo@coopaanp.org` | `tecnico2026` | Joven Agrónoma Digital • Sector Shilcaya |
| **Dirección Técnica** | `admin@coopaanp.org` | `admin2026` | Administrador de Capacitación Agraria |

---

## 🤖 4. Configuración del Chatbot DeepSeek

1. En la barra superior o en la cabecera del chat, haz clic en el botón de la llave **🔑 DeepSeek API**.
2. Pega tu API Key de DeepSeek (`sk-...`) y haz clic en **Guardar y Activar DeepSeek**.
3. El chatbot se conectará directamente a los modelos avanzados de DeepSeek para razonar sobre los lotes de café, curvas de secado, financiamiento y cursos.
4. Si no cuentas con una API Key, el chatbot funciona automáticamente con su **motor experto local** pre-cargado con todo el conocimiento territorial de COOPAANP.

---

## 📂 5. Estructura de Módulos Creados

```
coopaanp-coffee-traceability/
├── database/
│   ├── schema.sql                  # DDL PostgreSQL, PostGIS, pgcrypto, RLS
│   ├── seed_demo.sql               # Datos demo: 1 productor + 2 parcelas Pacaipampa
│   └── rls_web_user.sql            # Rol coopaanp_web, grants mínimos y políticas RLS
├── docs/
│   └── ARQUITECTURA_PLATAFORMA_COOPAANP_APEC.md
├── iot/
│   └── telemetry_handler.py        # Validador de telemetría IoT y firmas HMAC
├── security/
│   ├── SECURITY_AND_TESTING_SPEC.md
│   └── test_security_suite.py      # Pruebas de seguridad automatizadas
├── web/
│   ├── css/
│   │   └── styles.css              # Glassmorphism, modales, responsive UI
│   ├── js/
│   │   ├── mapa-3d.js              # Gemelo digital Mapbox GL JS + PostGIS + POIs
│   │   ├── dem-3d.js               # [Obsoleto] Motor Canvas 2D, ya no se carga
│   │   ├── points-of-interest.js   # POIs (Secado, Fermentación, etc.) y Reportes
│   │   ├── parcels.js              # Parcelas vecinas y cultivos sembrados
│   │   ├── telemetry.js            # Telemetría IoT reactiva y oscilación
│   │   ├── lms.js                  # LMS con usuarios, cursos, quizzes y certificados
│   │   ├── fintech.js              # Simulador de microcréditos y Agro-Score
│   │   ├── chatbot.js              # Apu Páramo AI (DeepSeek + Motor local)
│   │   ├── traceability.js         # GS1 2D Digital Link & Dossier de lote
│   │   └── photos.js               # Galería fotográfica e infografías HD
│   └── index.html                  # Dashboard SPA integrado
├── package.json
├── server.js                       # Servidor HTTP seguro + proxy DeepSeek + API PostGIS
└── README.md
```

---
*Desarrollado para la Cooperativa Agraria de Productores Agroecológicos del Norte del Perú (COOPAANP) y el Proyecto APEC CTI 207 2023A.*
