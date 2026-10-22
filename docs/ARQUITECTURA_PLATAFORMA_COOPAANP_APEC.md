# PROYECTO APEC CTI 207 2023A -- GS1 PERÚ
# PLATAFORMA DE TRAZABILIDAD INTELIGENTE, INMERSIVA Y CREDENCIALES ESG
## Cooperativa Agraria Andes del Norte del Perú (COOPAANP) -- Sierra Piurana

---

## 1. Resumen Ejecutivo y Marco Institucional

El presente documento técnico formula la arquitectura, el modelo de datos, la integración de Internet de las Cosas (IoT) y el marco de gobernanza y seguridad para la plataforma digital de la **Cooperativa Agraria Andes del Norte del Perú (COOPAANP)**. La cooperativa opera sobre **85 hectáreas certificadas orgánicamente** ubicadas en los distritos de **Pacaipampa (Provincia de Ayabaca)** y el sector **Shilcaya (Provincia de Huancabamba)** en el departamento de Piura, beneficiando de forma directa a **75 familias socias caficultoras**.

El proyecto adopta como marco metodológico y operacional el estándar del **Proyecto Piloto APEC CTI 207 2023A**: *"Mejorando la transparencia de las cadenas de suministro mediante el intercambio digital de información de trazabilidad y credenciales ESG (Ambientales, Sociales y de Gobernanza) para facilitar los flujos comerciales en APEC"*, impulsado por GS1 Perú.

### Objetivos Estratégicos
1. **Desintermediación y Rescate del Margen Económico:** Recuperar el **15% del valor comercial** retenido históricamente por acopiadores intermediarios mediante la venta directa y verificable a tostadores y compradores gourmet de economías APEC (Europa y Asia).
2. **Relevo Generacional y Dinamización Juvenil:** Empoderar a los jóvenes rurales de Ayabaca y Huancabamba como **Agrónomos Digitales y Gestores de Exportación**, dotándolos de herramientas móviles offline-first para el registro de eventos y telemetría.
3. **Trazabilidad End-to-End (E2E) con Estándares Globales GS1:** Identificación granular de unidades de producto, unidades logísticas y ubicaciones físicas mediante códigos GTIN, GLN, SSCC y EPCIS 2.0, accesibles universalmente a través del estándar **GS1 2D Digital Link**.
4. **Verificación de Credenciales ESG:** Cumplimiento anticipado del Reglamento Europeo contra la Deforestación (**EUDR - Reglamento UE 2023/1115**) mediante polígonos georreferenciados de las 85 ha, auditoría de huella hídrica en eco-beneficio y certificaciones de comercio justo (Fairtrade FLO y SPP).
5. **Seguridad y Resiliencia para Auditorías de Penetración:** Diseño Zero-Trust con hardware criptográfico en nodos IoT (ATECC608A / mTLS), encadenamiento inmutable de hashes SHA-256 en eventos de trazabilidad, cifrado a nivel de columna (AES-256) y cumplimiento estricto de OWASP ASVS v4.0.

---

## 2. Mapa de Procesos de la Cadena de Café de Especialidad (CTE / KDE)

Siguiendo el modelo de mapa de procesos de GS1 Perú para café orgánico en el marco APEC, la cadena de COOPAANP se estructura en seis (6) macro-etapas y sus respectivos **Eventos Críticos de Seguimiento (Critical Tracking Events - CTE)** y **Elementos de Datos Clave (Key Data Elements - KDE)**:

```
[ PRE-COSECHA ] ──────> [ COSECHA ] ──────> [ BENEFICIO HÚMEDO ] ──────> [ SECADO SOLAR ]
  Actividades             Cerezas             Despulpado y                Camas africanas
  Agronómicas y           Selectivas          Fermentación                Túneles de Páramo
  Bioinsumos              (Grados Brix)       (Monitoreo pH/Temp)         (Humedad 10-12%)
       │                       │                      │                          │
       └───────────────────────┼──────────────────────┴──────────────────────────┘
                               ▼
     [ ACOPIO LOCAL & LOGÍSTICA PRIMARIA ] ──────> [ TRILLA & CATACIÓN SCA ] ──────> [ EMPAQUE & EXPORTACIÓN ]
       Pacaipampa y Shilcaya                         Laboratorio Q-Grader              Sacos 69kg / Pallets
       Guías SUNAT / Liquidación Directa             Gradient Boosting ML              GS1 2D Digital Link / SSCC
```

### Detalle de Eventos Críticos de Seguimiento (CTE):

1. **CTE-1: Pre-Harvest (Pre-cosecha y Manejo de Páramo)**
   - *Actividad:* Labores culturales (poda, deshierbe manual, regulación de sombra con especies nativas altoandinas), fertilización con guano de islas y compost certificado orgánico.
   - *KDEs Clave:* GLN de parcela, polígono GPS, tipo de biofertilizante, dosis, cuaderno digital de campo del agrónomo junior.
2. **CTE-2: Harvest (Cosecha Selectiva de Cerezas Maduras)**
   - *Actividad:* Recolección manual en grano cereza al punto óptimo de madurez.
   - *KDEs Clave:* Fecha de recolección, variedad (Bourbon, Typica, Geisha, Caturra), volumen (kg / latas), refracción en grados Brix (°Bx), porcentaje de descarte, certificación laboral justa.
3. **CTE-3: Wet Milling (Beneficio Húmedo y Fermentación Asistida)**
   - *Actividad:* Despulpado ecológico sin agua, fermentación en tanques cerrados/anaeróbicos y lavado ecológico.
   - *KDEs Clave:* Identificador de tina/tanque (GRAI), curva horaria de temperatura interna (°C), evolución de pH (descenso controlado hasta 4.0 - 4.2), consumo hídrico (<5 L/kg pergamino), tratamiento de aguas mieles.
4. **CTE-4: Solar Drying (Secado Solar en Camas Africanas de Páramo)**
   - *Actividad:* Secado lento bajo túneles solares para preservar compuestos aromáticos volátiles.
   - *KDEs Clave:* Identificador de cama, días de secado (12-20 días), curva de temperatura ambiental vs. lecho de secado, medición final de humedad del grano (10.0% - 12.0%), actividad de agua ($a_w \le 0.65$).
5. **CTE-5: Collecting & Primary Logistics (Acopio en Pacaipampa y Shilcaya)**
   - *Actividad:* Pesaje, liquidación de compra electrónica y consolidación en sacos de café pergamino de 55 kg.
   - *KDEs Clave:* GLN de centro de acopio, ID del productor, N° liquidación de compra, rendimiento físico proyectado, precio pagado por quintal (reflejando el +15% de margen directo), placa de transporte, Guía de Remisión Electrónica remitente y transportista.
6. **CTE-6: Dry Milling & Specialty Cupping (Trilla, Clasificación y Catación SCA)**
   - *Actividad:* Descascarillado, zarandas granulométricas, selección densimétrica, catación física y sensorial por Q-Grader con scoring SCA.
   - *KDEs Clave:* N° de Lote de trilla, peso neto café verde oro, factor de rendimiento, defectos físicos por 350g, puntuación SCA de taza (Aroma, Sabor, Acidez, Cuerpo, Balance, Taza Limpia, Dulzor), predicción organoléptica asistida por Gradient Boosting.
7. **CTE-7: Export Packaging & Dispatch (Ensacado de Exportación y Embarque)**
   - *Actividad:* Ensacado en sacos de yute de 69 kg con bolsa GrainPro de alta barrera, consolidación en pallets, asignación de código SSCC y contenedor de exportación hacia Hamburgo, Tokio o Shanghái.
   - *KDEs Clave:* Lote exportación, GTIN-14, SSCC del pallet, precinto aduanero, N° contenedor, certificado fitosanitario SENASA, certificado de origen, URL de GS1 Digital Link.

---

## 3. Adaptación de la Metodología y Estándares GS1 para COOPAANP

La plataforma implementa la arquitectura integral de identificación y comunicación global de GS1:

### 3.1. Estructura de Claves de Identificación GS1

| Estándar GS1 | Nombre del Estándar | Aplicación Específica en COOPAANP | Ejemplo de Identificador |
| :--- | :--- | :--- | :--- |
| **GLN** | Global Location Number | Identificación inequívoca de sedes, centros de acopio y cada una de las parcelas de los 75 productores (asociadas a su polígono WGS84). | `7751234500018` (Sede Central COOPAANP)<br>`7751234500100` (Acopio Pacaipampa)<br>`7751234500200` (Acopio Shilcaya)<br>`7751234501015` (Parcela Juan Huamán) |
| **GTIN-13 / GTIN-14** | Global Trade Item Number | Identificación de presentaciones de café de especialidad (consumo minorista y bultos comerciales). | `7751234560012` (Bolsa Retail Café Especial 250g)<br>`17751234560019` (Caja máster de 24 bolsas retail)<br>`97751234560100` (Saco Exportación Café Verde 69kg) |
| **SSCC** | Serial Shipping Container Code | Identificador de unidad logística terciaria (pallets de exportación con 10 o 20 sacos de 69kg). | `377512345000000015` (Pallet consolidado con destino a puerto de Yokohama, Japón) |
| **GRAI / GIAI** | Global Returnable Asset Identifier | Identificación de activos físicos reutilizables: tinas de fermentación, camas de secado y nodos sensores IoT. | `urn:epc:id:grai:7751234.FERM.004`<br>`urn:epc:id:giai:7751234.IOT.PAC.001` |

### 3.2. Estándar GS1 2D Digital Link

Se abandona el código de barras unidimensional lineal tradicional para adoptar el estándar **GS1 2D Digital Link** mediante códigos bidimensionales (QR / GS1 DataMatrix). Esto permite que el mismo código físico impreso en el saco de café cumpla simultáneamente dos funciones:
1. **Escaneo B2B (Logístico y Aduanero):** Lectores industriales en aduanas y almacenes capturan el GTIN, lote (`AI 10`), fecha de caducidad (`AI 17`) y número de serie (`AI 21`) para alimentar sistemas ERP y manifiestos de carga.
2. **Escaneo B2C / Tostador Gourmet:** La cámara de cualquier smartphone redirige a una experiencia web inmersiva con resolución contextual de enlaces basada en el encabezado `Accept-Language` o `User-Agent`.

#### Estructura URI del Digital Link de COOPAANP:
```
https://id.coopaanp.org.pe/01/07751234560100/21/SER-2026-PAC-042?10=LOT-PAC-SHIL-88&15=261021
```
*Donde:*
- `/01/07751234560100` $\rightarrow$ Clave GTIN-14 del saco de exportación de 69kg.
- `/21/SER-2026-PAC-042` $\rightarrow$ Número de serie individual del saco con precinto.
- `?10=LOT-PAC-SHIL-88` $\rightarrow$ Número de lote de beneficio y trilla.
- `?15=261021` $\rightarrow$ Fecha de ensacado y control de calidad (21 de octubre de 2026).

#### Resolución Contextual de Enlaces (Link Resolution Engine):
- **Consumidor Europeo/Asiático (Navegador Móvil Estándar):** Redirige a la aplicación WebXR inmersiva donde sobrevuela en 3D el páramo de Pacaipampa, conoce al productor, visualiza el perfil de cata SCA (87.5 pts) y valida las credenciales de comercio justo y deforestación cero.
- **Tostador Especializado / Importador Registrado (Autenticado):** Accede a la ficha técnica descargable, curva de secado y fermentación IoT, espectro de humedad y registro de huella de carbono.
- **Auditor Fitosanitario / Aduanas (SUNAT / SENASA / FDA / EU Customs):** Despliega el resumen de eventos certificados EPCIS 2.0 y el hash SHA-256 inmutable asociado a las autorizaciones fitosanitarias.

---

## 4. Arquitectura Tecnológica de la Plataforma

La arquitectura de la solución se fundamenta en un modelo desacoplado de microservicios contenerizados y nativos en la nube, operando bajo directrices de **Edge Computing** para mitigar la baja conectividad en los páramos andinos.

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

### Componentes Especiales de la Arquitectura:

1. **Edge Ingestion & Offline-First Mobile App:**
   - La conectividad en Shilcaya y Pacaipampa es intermitente. La aplicación de los jóvenes agrónomos digitales utiliza arquitectura **PWA con IndexedDB y base de datos local SQLite con cifrado SQLCipher**.
   - Los registros de campo se firman criptográficamente localmente con la clave privada del operador almacenada en el hardware Keystore/Keyring del dispositivo Android/iOS. Al detectar conexión satelital o celular en el pueblo, sincroniza mediante cola transaccional idempotente.

2. **Motor de Inteligencia Artificial (Gradient Boosting Analytics):**
   - Implementa algoritmos de potenciación de gradiente (**XGBoost / LightGBM**) entrenados para predecir y optimizar la correlación entre:
     - Factores de entrada: Altitud (1,800 - 2,400 msnm), variedad botánica, horas de radiación solar acumulada, grados Brix de cosecha, curva de pH/temperatura en fermentación.
     - Salidas objetivo: Puntuación de cata SCA (Target $\ge 86.5$ pts), perfil organoléptico (notas florales/jazmín y acidez málica) y rendimiento físico de trilla.
   - Detecta anomalías en tiempo real durante la fermentación, enviando alertas push a los jóvenes agrónomos cuando la tasa de caída del pH amenaza con sobre-fermentar el lote.

3. **Motor Inmersivo de Realidad Virtual (VR) y Aumentada (AR):**
   - Desarrollado en **WebXR y Three.js**, embebido directamente en la landing page del GS1 Digital Link.
   - Permite a los compradores en Tokio o Frankfurt colocarse un visor VR o utilizar su móvil para recorrer una réplica tridimensional fotogramétrica (Digital Twin) de la parcela en el páramo andino de Pacaipampa, observando las condiciones de biodiversidad, flora nativa y las familias que cultivaron su microlote.

4. **Módulo Fintech y Finanzas Colaborativas:**
   - Implementa un libro mayor transparente de liquidación que calcula el costo FOB de exportación y desglosa el **15% de margen recuperado** directamente a la cuenta de ahorros de los 75 productores, eliminando la retención opaca de los intermediarios de valle.

---

## 5. Diseño del Sistema IoT para Trazabilidad y Credenciales ESG

### 5.1. Arquitectura de Hardware y Nodos Sensores

Se despliegan tres tipologías de nodos sensoriales autónomos de ultra-bajo consumo energético, adaptados a la humedad extrema y niebla de los páramos de Ayabaca y Huancabamba:

| Nodo Tipo | Ubicación | Sensores Integrados | Microcontrolador & Seguridad | Conectividad & Alimentación |
| :--- | :--- | :--- | :--- | :--- |
| **Nodo 1: Estación Agrometeorológica de Páramo** | Zonas de cultivo en Pacaipampa y Shilcaya (1 por microcuenca). | - Temperatura y Humedad Ambiente (Sensirion SHT45 - precisión $\pm 0.1^\circ\text{C}$).<br>- Piranómetro de Radiación Solar PAR.<br>- Pluviómetro de balancín óptico.<br>- Sonda de Humedad y Temperatura de Suelo FMC (TDR volumétrico). | ESP32-S3 con Secure Boot habilitado + Chip criptográfico **Microchip ATECC608A** (almacenamiento seguro de clave privada ECC P-256). | LoRaWAN Clase A (915 MHz) hacia Gateway satelital / 4G solar en la cooperativa.<br>Panel solar monocristalino 15W + Batería LiFePO4 de 12,000 mAh (autonomía 25 días sin sol). |
| **Nodo 2: Sonda Sumergible de Fermentación Húmeda** | Tanques de fermentación de microlotes en el beneficio de la cooperativa. | - Termopar de inserción de acero inoxidable 316L (DS18B20 resistente a ácidos orgánicos).<br>- Electrodo de pH de grado industrial sumergible con compensación automática de temperatura (ATC). | STM32L4+ ultra low-power MCU con cifrado AES por hardware. | Bluetooth Low Energy 5.3 (BLE) para lectura local por el agrónomo joven + LoRaWAN.<br>Batería recargable sellada IP68. |
| **Nodo 3: Monitor de Camas Africanas y Secado Solar** | Túneles y tarimas de secado en altura. | - Termohigrómetro de lecho de café.<br>- Sensor capacitivo de humedad relativa de grano (calibrado para café pergamino de 10% a 55%).<br>- Sensor de radiación UV. | ESP32-C3 RISC-V con arranque seguro. | LoRaWAN punto a punto.<br>Micro-panel solar 5W. |

### 5.2. Captura y Verificación de Credenciales ESG

La plataforma computa y almacena indicadores ESG estructurados bajo marcos internacionales:

#### 1. Dimensión Ambiental (E - Environmental)
- **Cumplimiento Estricto EUDR (Reglamento UE 2023/1115):** Validación satelital automática mensual contra mapas de cobertura forestal de referencia (diciembre de 2020) cruzando los polígonos GPS de las 85 ha de COOPAANP. Emisión del Certificado Digital de Cero Deforestación firmado criptográficamente.
- **Eficiencia Hídrica en Eco-Beneficio:** El sensor de caudal volumétrico registra el consumo por quintal de café lavado. La cooperativa garantiza un uso menor a **4.2 litros de agua por kg de café pergamino seco** (frente a los 40 L/kg de métodos tradicionales), complementado con lagunas de neutralización de biomasa de mucílago.
- **Monitoreo de Huella de Carbono y Resiliencia en Páramos:** Registro de biomasa sombreada e inventario de especies nativas de páramo (Romerillo, Aliso, Quinua silvestre) que actúan como sumideros de carbono y reguladores hídricos.

#### 2. Dimensión Social (S - Social)
- **Relevo Generacional:** Registro de los **jóvenes rurales certificados como Agrónomos Digitales**, quienes lideran el uso de las tecnologías 4.0, garantizando la continuidad demográfica del agro andino.
- **Recuperación del 15% del Margen Económico:** Desglose transparente en la liquidación electrónica que demuestra la transferencia íntegra de la prima de especialidad y la reducción del margen absorbido por intermediarios.
- **Protocolo de Trabajo Digno y Cero Trabajo Infantil:** Declaración auditada en cada lote cosechado conforme a los estándares Fairtrade FLO e ISEAL Alliance.

#### 3. Dimensión de Gobernanza (G - Governance)
- **Democracia Cooperativa Transparente:** Registro de votaciones y actas de asambleas de los 75 socios caficultores en libro digital inmutable.
- **Trazabilidad Financiera Abierta para el Comprador:** Los tostadores en Japón o Europa pueden verificar el precio neto pagado en finca (*Farm-gate price*), garantizando el cumplimiento de los principios de comercio transparente y ético.

---

## 6. Diccionario de Datos y Modelo de Base de Datos para Trazabilidad

A partir del mapa de procesos de café orgánico de APEC CTI 207 2023A, se consolida la estructura técnica del repositorio relacional y espacial:

| Proceso / CTE | Campo de Dato / KDE | Tipo de Dato | Longitud / Restricción | Formato de Captura | Clasificación de Seguridad | Propiedad / Estándar GS1 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Pre-Cosecha** | Tipo de café | Alfanumérico | 20 (`ORGANICO_CERTIFICADO`) | App Móvil / Formulario | Pública | Calidad / Certificación |
| **Pre-Cosecha** | Variedad botánica | Alfanumérico | 50 (Bourbon, Typica, Geisha) | App Móvil / Catálogo | Pública | Calidad / Certificación |
| **Pre-Cosecha** | Nombre del productor | Texto | 120 caracteres | Maestro Productores | Confidencial (PII) | Datos Maestros COOPAANP |
| **Pre-Cosecha** | DNI del productor | Bytea | Cifrado AES-256 (pgcrypto) | Registro Biométrico | **Secreto / PII** | Operaciones / Privado |
| **Pre-Cosecha** | Identificador de Parcela | Numérico | 13 dígitos (`GLN`) | GPS GNSS Alta Precisión | Pública | **GS1 GLN** |
| **Pre-Cosecha** | Coordenadas del Polígono | GeoJSON/WKT | Polígono WGS84 (SRID 4326) | Receptor GNSS / Dron | Pública / Regulatoria | Cumplimiento EUDR |
| **Pre-Cosecha** | Tipo y dosis fertilizante | Alfanumérico | 80 car. / Kg numérico | Cuaderno de Campo Digital | Auditoría | Certificación Orgánica |
| **Pre-Cosecha** | Agrónomo Digital Responsable| UUID | Referencia a Usuarios | Sesión App Móvil (JWT) | Interno | Relevo Generacional |
| **Cosecha** | Fecha y hora de cosecha | Timestamptz | ISO 8601 UTC-5 | Reloj de Sistema NTP | Pública | EPCIS `eventTime` |
| **Cosecha** | Cantidad cosechada | Decimal | 8,2 (kg cereza) | Balanza Digital Bluetooth | Interno | Operaciones de Campo |
| **Cosecha** | Grados Brix de madurez | Decimal | 4,2 (Rango 18.0 - 26.0 °Bx) | Refractómetro Óptico | Pública | Control Calidad SCA |
| **Beneficio** | Método de beneficio | Alfanumérico | 30 (`LAVADO_ANAEROBICO`, etc)| App Móvil / Selector | Pública | Proceso Técnico |
| **Beneficio** | Curva de pH de fermentación | Array/TS | Rango 3.8 a 6.5 | Sonda IoT (DS18B20/pH) | Pública | Telemetría Calidad |
| **Beneficio** | Ratio de consumo hídrico | Decimal | L/kg (Máximo 5.0 L/kg) | Caudalímetro Digital | Pública / ESG | Credencial Ambiental (E) |
| **Secado** | Días y curva de secado | Entero / JSONB| Días (8 a 22) / Temp lecho | Monitor IoT Camas | Pública | Proceso Técnico |
| **Secado** | Humedad final del grano | Decimal | 4,2 (Rango 10.0% a 12.0%) | Sensor Capacitivo Grano | Pública | Estándar Exportación |
| **Acopio** | N° Liquidación de compra | Alfanumérico | 40 caracteres únicos | ERP Cooperativo | Confidencial | Gestión Financiera |
| **Acopio** | Margen adicional liquidado | Decimal | Porcentaje (15.00%) | Motor Fintech | Pública / ESG | Impacto Social (S) |
| **Acopio** | Guía Remisión Electrónica | Alfanumérico | Formato SUNAT (`EG01-XXXXX`) | Integración VUCE/SUNAT | Regulatoria | Cumplimiento Fiscal |
| **Trilla/Cata** | Puntuación total SCA | Decimal | 4,2 (Escala 0 - 100) | Formulario Q-Grader | Pública | Calidad Gourmet SCA |
| **Trilla/Cata** | Predicción Gradient Boosting| Decimal | 4,2 (Predicción IA) | Algoritmo ML Microservicio| Interno | Aseguramiento Calidad |
| **Empaque** | GTIN del producto final | Numérico | 14 dígitos (`GTIN-14`) | Etiquetado GS1 DataMatrix | Pública | **GS1 GTIN** |
| **Empaque** | Lote de exportación | Alfanumérico | 50 caracteres | Marcado Industrial | Pública | GS1 Lote (`AI 10`) |
| **Despacho** | Código SSCC del Pallet | Numérico | 18 dígitos (`SSCC`) | Etiqueta Logística GS1 | Pública | **GS1 SSCC** |
| **Despacho** | Digital Link GS1 | URI Web | URL normalizada GS1 | Marcado QR / RFID | Pública | Acceso Universal |
| **Integridad** | Hash Criptográfico Evento | Hexadecimal | 64 caracteres (SHA-256) | Cómputo Criptográfico | Auditoría / Testing | Inmutabilidad de Datos |

---

## 7. Arquitectura de Seguridad y Preparación para Testing

Dado que la plataforma se someterá a rigurosas auditorías de seguridad y pruebas de penetración (Penetration Testing / Ethical Hacking) antes del despliegue en producción, se implementa una arquitectura defensiva en profundidad (**Defense-in-Depth**):

### 7.1. Modelo de Amenazas (STRIDE) y Mitigaciones Implementadas

1. **Spoofing (Suplantación de Identidad):**
   - *Riesgo:* Inyección de telemetría meteorológica falsa o suplantación de identidad de socios de la cooperativa para colar café de acopiadores externos.
   - *Defensa:* Los nodos sensores IoT incorporan hardware criptográfico **Microchip ATECC608A** que autentica cada mensaje mediante **mTLS** con certificados X.509 firmados por la CA privada de la cooperativa. Los agrónomos y operadores utilizan autenticación multifactor (MFA) con tokens JWT firmados asimétricamente vía algoritmo **RS256** (RSA 4096 bits).

2. **Tampering (Manipulación de Datos):**
   - *Riesgo:* Alteración retroactiva de volúmenes de pesaje, humedad o puntajes de catación SCA para comercializar lotes defectuosos como café especial.
   - *Defensa:* Se implementa un **Libro de Eventos Append-Only** en base de datos. Cada evento EPCIS 2.0 calcula un hash SHA-256 que concatena el hash del evento anterior, la marca temporal, el lote y los datos del evento (*Hash Chaining*). Un trigger en PostgreSQL rechaza cualquier actualización (`UPDATE`) o eliminación (`DELETE`), arrojando una excepción de ruptura de cadena de custodia ante cualquier intento de alteración.

3. **Repudiation (Repudio):**
   - *Riesgo:* El comprador o el productor alega no haber pactado el volumen o desconocer el precio pagado.
   - *Defensa:* Toda liquidación de acopio y despacho genera un recibo digital firmado criptográficamente con estampado de tiempo conforme a la Ley de Firmas y Certificados Digitales del Perú.

4. **Information Disclosure (Divulgación de Información Confidencial):**
   - *Riesgo:* Fuga de datos de identidad (DNI de los 75 productores), cuentas bancarias de abono de cosechas o márgenes comerciales.
   - *Defensa:* Cifrado en reposo a nivel de columna con la extensión `pgcrypto` usando el algoritmo **AES-256-GCM**. Implementación de **Row-Level Security (RLS)** en PostgreSQL para garantizar que ningún usuario externo acceda a datos de identidad de los socios, visualizando únicamente identificadores seudonimizados.

5. **Denial of Service (Denegación de Servicio):**
   - *Riesgo:* Ataque distribuido DoS contra el Gateway de telemetría IoT o el servidor de resolución del GS1 Digital Link.
   - *Defensa:* Configuración de Rate Limiting granular basado en algoritmo *Token Bucket* en el API Gateway (máximo 60 peticiones/minuto por IP para consultas públicas, 120 peticiones/minuto por dispositivo IoT). Validación estricta de tamaño máximo de payload (límite de 8 KB en peticiones de telemetría).

6. **Elevation of Privilege (Elevación de Privilegios):**
   - *Riesgo:* Un usuario con rol de agrónomo junior modifica la calificación de cata o declara cumplimiento de deforestación cero sin autorización.
   - *Defensa:* Matriz estricta de Control de Acceso Basado en Roles (**RBAC**) y en Atributos (**ABAC**). Las funciones críticas como aprobación de lote de exportación y registro de puntuación Q-Grader requieren credenciales con firma delegada de auditor.

### 7.2. Controles Específicos para la Suite de Pruebas de Seguridad (Security Testing Ready)

Para asegurar que la plataforma supere las pruebas de seguridad estática (SAST), dinámica (DAST) y de penetración:

- **Prevención Integral de Inyección SQL (SQLi):** Uso exclusivo de consultas preparadas parametrizadas en la capa de persistencia. Prohibición estricta de concatenación dinámica de cadenas SQL en toda la base de código.
- **Defensa contra Ataques de Repetición (Replay Attacks en IoT):** Los payloads IoT incluyen una marca temporal UTC con ventana de validez estricta ($\pm 120$ segundos) y un identificador criptográfico único de un solo uso (*nonce*). Mensajes con nonces duplicados o timestamps desfasados son descartados inmediatamente en el Edge.
- **Validación Fisiológica y Agronómica de Entradas (Sanity Checks):** Antes de persistir cualquier lectura de telemetría, el servicio valida que las variables físicas caigan dentro de límites termodinámicamente válidos para la Sierra Piurana (temperatura entre $4^\circ\text{C}$ y $36^\circ\text{C}$, pH de fermentación entre $3.5$ y $6.8$, humedad entre $9\%$ y $60\%$), alertando sobre posibles sensores averiados o inyecciones maliciosas.
- **Seguridad en Encabezados HTTP y APIs:**
  - `Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-...'`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - Deshabilitación de inspección CORS permisiva (`Access-Control-Allow-Origin` restringido a dominios explícitos autorizados).

---

## 8. Roadmap de Implementación (5 Fases Metodología APEC)

Conforme a la metodología del Proyecto APEC CTI 207 2023A, el despliegue de la plataforma en COOPAANP se ejecuta en cinco (5) fases:

```
┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐
│     FASE 1      │   │     FASE 2      │   │     FASE 3      │   │     FASE 4      │   │     FASE 5      │
│  Preparación y  │──>│ Identificación  │──>│   Registro y    │──>│  Monitoreo y    │──>│ Escalamiento y  │
│   Evaluación    │   │ y Planificación │   │  Documentación  │   │   Validación    │   │ Sostenibilidad  │
│     (Mes 1)     │   │     (Mes 2)     │   │   (Meses 3-5)   │   │     (Mes 6)     │   │   (Continuo)    │
└─────────────────┘   └─────────────────┘   └─────────────────┘   └─────────────────┘   └─────────────────┘
```

1. **Fase 1: Preparación y Evaluación (Mes 1):**
   - Ejecución del cuestionario de diagnóstico de 12 puntos de control de GS1 Perú con los directivos y los 75 socios de COOPAANP en Pacaipampa y Shilcaya.
   - Mapeo de capacidades tecnológicas y selección del grupo piloto de 15 jóvenes rurales para formación como Agrónomos Digitales.
2. **Fase 2: Identificación y Planificación (Mes 2):**
   - Levantamiento topográfico con GNSS diferencial y delimitación de los polígonos de las 85 ha orgánicas para cumplimiento EUDR.
   - Asignación oficial de claves maestras GS1: GLN para sede, parcelas y centros de acopio; GTINs para presentaciones de café; alta en el registro GS1 Perú.
3. **Fase 3: Registro y Documentación Digital (Meses 3 a 5):**
   - Despliegue de nodos sensores IoT en campo (páramo, tinas de fermentación y secado solar).
   - Implementación de la plataforma de visibilidad EPCIS 2.0 y configuración del servidor de resolución GS1 2D Digital Link.
   - Capacitación práctica en campo a los jóvenes en el uso de la App móvil offline y calibración de refractómetros y sondas.
4. **Fase 4: Monitoreo, Simulación y Validación (Mes 6):**
   - Ejecución de auditorías de penetración y escaneos de vulnerabilidades (SAST/DAST) para garantizar resistencia de seguridad.
   - Simulación de escenarios de trazabilidad inversa (retiro preventivo de lote en menos de 10 minutos conforme a estándares internacionales).
   - Pruebas piloto de lectura de GS1 Digital Link y experiencia inmersiva WebXR con tostadores gourmet aliados en Alemania y Japón.
5. **Fase 5: Escalamiento y Sostenibilidad (Continuo):**
   - Integración interoperable con la Ventanilla Única de Comercio Exterior (VUCE), SENASA y Aduanas de economías APEC.
   - Evaluación de KPIs de impacto: porcentaje del margen intermediario recuperado (+15%), prima por calidad SCA (+85 pts) y estabilidad de la cobertura boscosa en los páramos andinos.

---
*Documento estructurado bajo los lineamientos oficiales del Proyecto APEC CTI 207 2023A y GS1 Perú.*
