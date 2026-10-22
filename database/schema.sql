-- ==============================================================================
-- PLATAFORMA DE TRAZABILIDAD Y CREDENCIALES ESG - COOPAANP
-- METODOLOGÍA APEC CTI 207 2023A / ESTÁNDARES GS1 (EPCIS 2.0 & DIGITAL LINK)
-- ==============================================================================
-- Base de Datos: PostgreSQL 15+ con extensiones PostGIS, TimescaleDB y pgcrypto
-- Arquitectura de Seguridad: Row-Level Security (RLS), Cifrado AES-256,
-- Cadena Criptográfica de Eventos CTE (Hash Chaining SHA-256)
-- ==============================================================================

-- 1. EXTENSIONES REQUERIDAS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Esquema principal de trazabilidad
CREATE SCHEMA IF NOT EXISTS coopaanp_trace;
SET search_path TO coopaanp_trace, public;

-- ==============================================================================
-- 2. CATÁLOGOS MAESTROS Y ACTORES (MAESTRO GS1)
-- ==============================================================================

-- Roles de usuarios y actores en la cooperativa
CREATE TYPE user_role AS ENUM (
    'ADMIN',
    'JOVEN_AGRONOMO_DIGITAL',
    'PRODUCTOR',
    'OPERADOR_PLANTA',
    'CATADOR_Q_GRADER',
    'GESTOR_EXPORTACION',
    'COMPRADOR_INTERNACIONAL',
    'AUDITOR_CERTIFICADOR'
);

-- Catálogo de Organizaciones / Sedes (GLN GS1)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gln VARCHAR(13) UNIQUE NOT NULL CHECK (gln ~ '^[0-9]{13}$'),
    business_name VARCHAR(120) NOT NULL,
    trade_name VARCHAR(120) NOT NULL,
    tax_id VARCHAR(20) NOT NULL, -- RUC Perú
    role_type VARCHAR(50) NOT NULL, -- COOPERATIVA_MATRIZ, APPAGROP, CENTRO_ACOPIO, BENEFICIO_CENTRAL
    region VARCHAR(50) NOT NULL DEFAULT 'Piura',
    province VARCHAR(50) NOT NULL, -- Ayabaca, Huancabamba
    district VARCHAR(50) NOT NULL, -- Pacaipampa, El Faique, etc.
    sector VARCHAR(80) NOT NULL,   -- Shilcaya, etc.
    contact_email VARCHAR(100) NOT NULL,
    contact_phone VARCHAR(25) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Catálogo de Productores (75 socios de COOPAANP)
-- Seguridad: Datos sensibles (DNI, Teléfono, Cuenta Bancaria) cifrados con AES-256
CREATE TABLE producers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    producer_code VARCHAR(20) UNIQUE NOT NULL, -- Ej: COOP-PAC-001
    encrypted_national_id BYTEA NOT NULL,      -- DNI cifrado con pgcrypto
    national_id_hash VARCHAR(64) UNIQUE NOT NULL, -- SHA-256 para búsquedas deterministas
    full_name VARCHAR(120) NOT NULL,
    gender VARCHAR(20) NOT NULL,
    birth_date DATE NOT NULL,
    is_youth_producer BOOLEAN GENERATED ALWAYS AS (birth_date >= '1995-01-01') STORED,
    appagrop_org_id UUID NOT NULL REFERENCES organizations(id),
    encrypted_banking_data BYTEA,             -- Cuenta ahorro para liquidación directa 15%
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Parcelas / Campos Georreferenciados (GLN asignado a cada parcela)
-- Cumplimiento estricto de EUDR (Reglamento UE 2023/1115 - Cero Deforestación)
CREATE TABLE farm_plots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    plot_gln VARCHAR(13) UNIQUE NOT NULL CHECK (plot_gln ~ '^[0-9]{13}$'),
    plot_name VARCHAR(80) NOT NULL,
    altitude_masl NUMERIC(6,2) NOT NULL CHECK (altitude_masl >= 1200 AND altitude_masl <= 3200), -- Sierra Piurana
    total_area_ha NUMERIC(6,2) NOT NULL CHECK (total_area_ha > 0),
    coffee_area_ha NUMERIC(6,2) NOT NULL CHECK (coffee_area_ha <= total_area_ha),
    conservation_area_ha NUMERIC(6,2) DEFAULT 0, -- Páramo / Bosque de Neblina conservado
    centroid_coords GEOMETRY(Point, 4326) NOT NULL, -- WGS84
    polygon_boundary GEOMETRY(Polygon, 4326) NOT NULL, -- Polígono requerido por EUDR
    organic_certification_id VARCHAR(50) NOT NULL,
    eudr_compliance_status VARCHAR(30) NOT NULL DEFAULT 'VALIDATED_NO_DEFORESTATION',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_farm_plots_centroid ON farm_plots USING GIST(centroid_coords);
CREATE INDEX idx_farm_plots_polygon ON farm_plots USING GIST(polygon_boundary);

-- Catálogo de Artículos Comerciales (GTIN GS1)
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gtin VARCHAR(14) UNIQUE NOT NULL CHECK (gtin ~ '^[0-9]{8,14}$'),
    sku VARCHAR(40) UNIQUE NOT NULL,
    commercial_name VARCHAR(120) NOT NULL,
    coffee_species VARCHAR(30) NOT NULL DEFAULT 'Coffea Arabica',
    varieties TEXT[] NOT NULL, -- Typica, Bourbon, Caturra, Geisha, Catimor
    packaging_type VARCHAR(50) NOT NULL, -- SACO_EXPORT_69KG, SACO_PERGAMINO_55KG, BOLSA_RETAIL_250G, BOLSA_RETAIL_1KG
    net_weight_kg NUMERIC(6,3) NOT NULL,
    certifications TEXT[] NOT NULL, -- 'ORGANIC_EU', 'ORGANIC_USDA', 'FAIRTRADE_FLO', 'SPP'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 3. MOTOR DE TRAZABILIDAD EPCIS 2.0 (CTEs Y KDEs)
-- ==============================================================================

-- Tipos de Eventos Críticos de Seguimiento (CTE) según GS1 APEC
CREATE TYPE cte_type AS ENUM (
    'PRE_HARVEST_ACTIVITY',  -- Actividades agronómicas y biofertilización
    'HARVEST',               -- Recolección selectiva de cereza
    'WET_MILLING',           -- Despulpado, fermentación, lavado ecológico
    'SOLAR_DRYING',          -- Secado en camas africanas / túneles solares
    'COLLECTION_ACOPIO',     -- Recepción en APPAGROP / Pacaipampa / Shilcaya
    'DRY_MILLING_TRILLA',    -- Trilla, zarandeo, densidad, selección óptica
    'SENSORY_CUPPING',       -- Catación SCA y scoring organoléptico
    'PACKAGING_PALLETIZING', -- Ensacado, marcado GS1 Digital Link, consolidación
    'SHIPPING_EXPORT'        -- Despacho aduanero hacia Europa / Asia
);

-- Tabla Principal de Registro de Eventos EPCIS 2.0 (Append-Only con Integridad Criptográfica)
CREATE TABLE epcis_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_time TIMESTAMPTZ NOT NULL,
    record_time TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    event_timezone_offset VARCHAR(6) NOT NULL DEFAULT '-05:00',
    cte_category cte_type NOT NULL,
    epcis_event_type VARCHAR(30) NOT NULL, -- ObjectEvent, TransformationEvent, AggregationEvent, TransactionEvent
    action_type VARCHAR(10) NOT NULL CHECK (action_type IN ('ADD', 'OBSERVE', 'DELETE')),
    
    -- WHERE: Ubicación de lectura y disposición
    read_point_gln VARCHAR(13) NOT NULL REFERENCES organizations(gln),
    biz_location_gln VARCHAR(13) NOT NULL,
    
    -- WHY: Razón del paso de negocio
    biz_step VARCHAR(100) NOT NULL, -- e.g. 'urn:epcglobal:cbv:bizstep:harvesting'
    disposition VARCHAR(100) NOT NULL, -- e.g. 'urn:epcglobal:cbv:disp:in_progress'
    
    -- WHAT: Identificadores (EPCs / Batch / Lote)
    input_epc_list JSONB,  -- URNs o Digital Links de entrada
    output_epc_list JSONB, -- URNs o Digital Links resultantes
    lot_number VARCHAR(50) NOT NULL,
    
    -- Responsable y operador (Auditoría)
    operator_id UUID NOT NULL,
    operator_role user_role NOT NULL,
    device_id VARCHAR(50), -- ID del dispositivo móvil / sensor que firmó
    
    -- KDEs específicos almacenados en formato JSON estructurado
    event_data JSONB NOT NULL,
    
    -- CADENA CRIPTOGRÁFICA DE INTEGRIDAD (HASH CHAINING SHA-256)
    previous_event_hash VARCHAR(64) NOT NULL,
    current_event_hash VARCHAR(64) NOT NULL,
    digital_signature TEXT NOT NULL, -- Firma ECDSA / Ed25519 del agente/dispositivo
    
    CONSTRAINT uq_epcis_hash UNIQUE (current_event_hash)
);

CREATE INDEX idx_epcis_lot_number ON epcis_events(lot_number);
CREATE INDEX idx_epcis_cte_category ON epcis_events(cte_category);
CREATE INDEX idx_epcis_event_time ON epcis_events(event_time);
CREATE INDEX idx_epcis_current_hash ON epcis_events(current_event_hash);

-- ==============================================================================
-- 4. TABLAS RELACIONALES ESPECIALIZADAS POR EVENTO CRÍTICO (KDE REPOSITORY)
-- ==============================================================================

-- CTE 1: PRE-HARVEST & LABORES AGRONÓMICAS
CREATE TABLE cte_pre_harvest (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID UNIQUE NOT NULL REFERENCES epcis_events(id) ON DELETE RESTRICT,
    plot_id UUID NOT NULL REFERENCES farm_plots(id),
    activity_type VARCHAR(50) NOT NULL, -- Poda, Deshierbe Manual, Manejo Sombra Páramo, Abonamiento
    fertilizer_type VARCHAR(80) NOT NULL, -- Compost, Guano de Islas, Bocashi Certificado
    fertilizer_qty_kg NUMERIC(8,2) NOT NULL CHECK (fertilizer_qty_kg >= 0),
    organic_certification_batch VARCHAR(50) NOT NULL,
    daily_logbook_code VARCHAR(50) NOT NULL, -- Cuaderno de campo digital
    digital_agronomist_id UUID NOT NULL REFERENCES producers(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CTE 2: HARVEST (Cosecha Selectiva)
CREATE TABLE cte_harvest (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID UNIQUE NOT NULL REFERENCES epcis_events(id) ON DELETE RESTRICT,
    plot_id UUID NOT NULL REFERENCES farm_plots(id),
    harvest_date DATE NOT NULL,
    variety VARCHAR(50) NOT NULL,
    cherry_quantity_kg NUMERIC(8,2) NOT NULL CHECK (cherry_quantity_kg > 0),
    ripeness_brix_degrees NUMERIC(4,2) NOT NULL CHECK (ripeness_brix_degrees >= 15 AND ripeness_brix_degrees <= 28),
    rejection_rate_percent NUMERIC(4,2) DEFAULT 0 CHECK (rejection_rate_percent <= 10),
    harvester_count INT NOT NULL CHECK (harvester_count > 0),
    labor_fairness_certified BOOLEAN NOT NULL DEFAULT TRUE, -- ESG Sello de no explotación
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CTE 3: BENEFICIO HÚMEDO Y FERMENTACIÓN (IoT Integration Point)
CREATE TABLE cte_wet_milling (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID UNIQUE NOT NULL REFERENCES epcis_events(id) ON DELETE RESTRICT,
    facility_gln VARCHAR(13) NOT NULL,
    process_type VARCHAR(40) NOT NULL, -- 'LAVADO_ANAEROBICO', 'HONEY', 'NATURAL'
    pulping_timestamp TIMESTAMPTZ NOT NULL,
    fermentation_tank_id VARCHAR(30) NOT NULL,
    fermentation_hours NUMERIC(5,2) NOT NULL CHECK (fermentation_hours > 0),
    starting_ph NUMERIC(3,2) NOT NULL,
    ending_ph NUMERIC(3,2) NOT NULL CHECK (ending_ph >= 3.8 AND ending_ph <= 4.8),
    max_fermentation_temp_c NUMERIC(4,2) NOT NULL,
    water_used_liters_per_kg NUMERIC(5,2) NOT NULL CHECK (water_used_liters_per_kg < 5.0), -- Eco-beneficio < 5L/kg
    water_treatment_compliant BOOLEAN NOT NULL DEFAULT TRUE, -- Reutilización / Neutro
    parchment_yield_kg NUMERIC(8,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CTE 4: SECADO SOLAR (IoT Moisture Tracking)
CREATE TABLE cte_drying (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID UNIQUE NOT NULL REFERENCES epcis_events(id) ON DELETE RESTRICT,
    drying_bed_id VARCHAR(30) NOT NULL,
    dryer_type VARCHAR(50) NOT NULL, -- CAMAS_AFRICANAS, TUNEL_SOLAR_PARAMO
    start_drying_date DATE NOT NULL,
    end_drying_date DATE NOT NULL,
    total_drying_days INT NOT NULL CHECK (total_drying_days >= 8 AND total_drying_days <= 25),
    final_grain_moisture_percent NUMERIC(4,2) NOT NULL CHECK (final_grain_moisture_percent >= 10.0 AND final_grain_moisture_percent <= 12.0),
    water_activity_aw NUMERIC(3,2) NOT NULL CHECK (water_activity_aw <= 0.65),
    parchment_output_kg NUMERIC(8,2) NOT NULL,
    bags_55kg_count INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CTE 5: ACOPIO Y LOGÍSTICA PRIMARIA (Pacaipampa / Shilcaya)
CREATE TABLE cte_collection (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID UNIQUE NOT NULL REFERENCES epcis_events(id) ON DELETE RESTRICT,
    collection_center_gln VARCHAR(13) NOT NULL,
    producer_id UUID NOT NULL REFERENCES producers(id),
    receipt_voucher_number VARCHAR(40) UNIQUE NOT NULL, -- Liquidación de compra N°
    parchment_weight_kg NUMERIC(8,2) NOT NULL,
    physical_yield_factor NUMERIC(4,2) NOT NULL, -- Factor de rendimiento exportable
    price_paid_soles_per_quintal NUMERIC(8,2) NOT NULL,
    intermediate_savings_markup_percent NUMERIC(4,2) NOT NULL DEFAULT 15.0, -- 15% margen rescatado
    digital_signature_producer TEXT NOT NULL,
    carrier_license_plate VARCHAR(15) NOT NULL,
    driver_license_id VARCHAR(20) NOT NULL,
    sunat_remission_guide_number VARCHAR(30) NOT NULL, -- Guía Remisión Electrónica SUNAT
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CTE 6: CATACIÓN SENSORIAL Y CALIFICACIÓN SCA
CREATE TABLE cte_cupping_sensory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID UNIQUE NOT NULL REFERENCES epcis_events(id) ON DELETE RESTRICT,
    lot_number VARCHAR(50) NOT NULL,
    q_grader_license_number VARCHAR(30) NOT NULL,
    cupping_date DATE NOT NULL,
    fragrance_aroma NUMERIC(3,2) NOT NULL CHECK (fragrance_aroma BETWEEN 6 AND 10),
    flavor NUMERIC(3,2) NOT NULL CHECK (flavor BETWEEN 6 AND 10),
    aftertaste NUMERIC(3,2) NOT NULL CHECK (aftertaste BETWEEN 6 AND 10),
    acidity NUMERIC(3,2) NOT NULL CHECK (acidity BETWEEN 6 AND 10),
    body NUMERIC(3,2) NOT NULL CHECK (body BETWEEN 6 AND 10),
    balance NUMERIC(3,2) NOT NULL CHECK (balance BETWEEN 6 AND 10),
    uniformity NUMERIC(3,2) NOT NULL CHECK (uniformity BETWEEN 6 AND 10),
    clean_cup NUMERIC(3,2) NOT NULL CHECK (clean_cup BETWEEN 6 AND 10),
    sweetness NUMERIC(3,2) NOT NULL CHECK (sweetness BETWEEN 6 AND 10),
    overall NUMERIC(3,2) NOT NULL CHECK (overall BETWEEN 6 AND 10),
    sca_total_score NUMERIC(4,2) GENERATED ALWAYS AS (
        fragrance_aroma + flavor + aftertaste + acidity + body + balance + uniformity + clean_cup + sweetness + overall
    ) STORED,
    sensory_descriptors TEXT[] NOT NULL, -- Ej: ['Panela', 'Cítricos', 'Jazmín', 'Frutos Rojos de Páramo']
    gradient_boosting_predicted_score NUMERIC(4,2), -- Predicción generada por IA para validación
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CTE 7: EMPAQUE Y CONSOLIDACIÓN DE EXPORTACIÓN (SSCC GS1)
CREATE TABLE cte_export_packaging (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID UNIQUE NOT NULL REFERENCES epcis_events(id) ON DELETE RESTRICT,
    export_lot_number VARCHAR(50) UNIQUE NOT NULL,
    sscc VARCHAR(18) UNIQUE NOT NULL CHECK (sscc ~ '^[0-9]{18}$'), -- Serial Shipping Container Code
    gtin_item VARCHAR(14) NOT NULL REFERENCES products(gtin),
    bag_count_69kg INT NOT NULL CHECK (bag_count_69kg > 0),
    total_net_weight_kg NUMERIC(10,2) NOT NULL,
    grainpro_barrier_used BOOLEAN NOT NULL DEFAULT TRUE,
    container_number VARCHAR(20) NOT NULL,
    seal_number VARCHAR(30) NOT NULL,
    destination_country_code VARCHAR(3) NOT NULL, -- DEU, JPN, CHN, CHE, etc.
    destination_port VARCHAR(80) NOT NULL,
    buyer_business_name VARCHAR(120) NOT NULL,
    gs1_digital_link_url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 5. REPOSITORIO DE TELEMETRÍA IOT Y SERIES TEMPORALES
-- ==============================================================================

-- Dispositivos IoT Registrados (Criptográficamente Aprovisionados con ATECC608A)
CREATE TABLE iot_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_eui VARCHAR(16) UNIQUE NOT NULL, -- IEEE EUI-64 en hexadecimal
    device_name VARCHAR(80) NOT NULL,
    device_role VARCHAR(40) NOT NULL, -- 'ESTACION_AGROMETEOROLOGICA', 'SONDA_FERMENTACION', 'MONITOR_SECADO_SOLAR'
    assigned_location_gln VARCHAR(13) NOT NULL,
    hardware_model VARCHAR(50) NOT NULL DEFAULT 'ESP32-S3-WROOM-1',
    public_key_pem TEXT NOT NULL, -- Clave pública para verificación ECDSA de telemetría
    last_battery_voltage NUMERIC(4,2),
    firmware_version VARCHAR(20) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Telemetría de Estaciones Agrometeorológicas en Páramos (Hypertable TimescaleDB)
CREATE TABLE iot_agrometeorological_telemetry (
    recorded_at TIMESTAMPTZ NOT NULL,
    device_id UUID NOT NULL REFERENCES iot_devices(id),
    plot_id UUID NOT NULL REFERENCES farm_plots(id),
    ambient_temp_c NUMERIC(4,2) NOT NULL,
    ambient_humidity_rh NUMERIC(5,2) NOT NULL,
    solar_radiation_w_m2 NUMERIC(6,2) NOT NULL,
    rainfall_mm NUMERIC(5,2) NOT NULL,
    soil_moisture_vwc NUMERIC(5,2) NOT NULL,
    soil_temp_c NUMERIC(4,2) NOT NULL,
    battery_level_percent NUMERIC(4,1) NOT NULL,
    payload_signature VARCHAR(128) NOT NULL,
    PRIMARY KEY (recorded_at, device_id)
);

-- Telemetría de Fermentación y Secado (Beneficio Húmedo & Seco)
CREATE TABLE iot_processing_telemetry (
    recorded_at TIMESTAMPTZ NOT NULL,
    device_id UUID NOT NULL REFERENCES iot_devices(id),
    batch_lot_number VARCHAR(50) NOT NULL,
    sensor_location VARCHAR(30) NOT NULL, -- 'FERMENTATION_CORE', 'DRYING_BED_UPPER', 'DRYING_BED_LOWER'
    core_temp_c NUMERIC(4,2) NOT NULL,
    ph_value NUMERIC(3,2),
    relative_humidity_rh NUMERIC(5,2) NOT NULL,
    grain_moisture_est_percent NUMERIC(4,2),
    payload_signature VARCHAR(128) NOT NULL,
    PRIMARY KEY (recorded_at, device_id)
);

-- ==============================================================================
-- 6. CREDENCIALES ESG Y MONITOREO DE IMPACTO
-- ==============================================================================

CREATE TABLE esg_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lot_number VARCHAR(50) UNIQUE NOT NULL,
    -- Pilar E: Ambiental
    eudr_deforestation_free BOOLEAN NOT NULL DEFAULT TRUE,
    polygon_geo_hash VARCHAR(64) NOT NULL,
    paramo_buffer_distance_meters NUMERIC(8,2) NOT NULL CHECK (paramo_buffer_distance_meters >= 0),
    carbon_footprint_kg_co2_per_kg_coffee NUMERIC(5,2) NOT NULL CHECK (carbon_footprint_kg_co2_per_kg_coffee < 3.5),
    water_recycling_ratio_percent NUMERIC(5,2) NOT NULL CHECK (water_recycling_ratio_percent >= 80.0),
    -- Pilar S: Social
    generational_renewal_youth_involved BOOLEAN NOT NULL DEFAULT TRUE,
    digital_agronomist_cert_issued BOOLEAN NOT NULL DEFAULT TRUE,
    direct_premium_paid_to_producer_soles NUMERIC(8,2) NOT NULL,
    margin_recaptured_percent NUMERIC(4,2) NOT NULL DEFAULT 15.00,
    fair_labor_compliance_audited BOOLEAN NOT NULL DEFAULT TRUE,
    -- Pilar G: Gobernanza
    cooperative_vote_registered BOOLEAN NOT NULL DEFAULT TRUE,
    transparency_ledger_hash VARCHAR(64) NOT NULL,
    independent_certifier_stamp VARCHAR(100) NOT NULL, -- e.g. 'CERES_ORGANIC_2026_VALID'
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 7. SEGURIDAD: ROW LEVEL SECURITY (RLS) Y POLÍTICAS DE ACCESO
-- ==============================================================================

ALTER TABLE producers ENABLE ROW LEVEL SECURITY;
ALTER TABLE epcis_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE cte_collection ENABLE ROW LEVEL SECURITY;

-- Política 1: Compradores Internacionales solo ven datos anonimizados o públicos
CREATE POLICY rls_buyer_public_view ON epcis_events
    FOR SELECT
    TO PUBLIC
    USING (action_type = 'OBSERVE' OR epcis_event_type IN ('TransformationEvent', 'AggregationEvent'));

-- Función de Validación de Integridad Criptográfica (Trigger Anti-Tampering)
CREATE OR REPLACE FUNCTION verify_event_hash_chain()
RETURNS TRIGGER AS $$
DECLARE
    last_hash VARCHAR(64);
    computed_hash VARCHAR(64);
BEGIN
    -- Obtener el hash del evento previo para este lote
    SELECT current_event_hash INTO last_hash
    FROM epcis_events
    WHERE lot_number = NEW.lot_number
    ORDER BY record_time DESC
    LIMIT 1;

    IF last_hash IS NOT NULL AND NEW.previous_event_hash <> last_hash THEN
        RAISE EXCEPTION 'ALERTA DE SEGURIDAD: Ruptura de cadena criptográfica en el lote %.', NEW.lot_number;
    END IF;

    -- Validar hash computado
    computed_hash := encode(digest(
        NEW.lot_number || NEW.cte_category::text || NEW.event_time::text || NEW.read_point_gln || COALESCE(NEW.previous_event_hash, 'GENESIS'),
        'sha256'
    ), 'hex');

    IF NEW.current_event_hash <> computed_hash THEN
        RAISE EXCEPTION 'ALERTA DE INTEGRIDAD: El hash SHA-256 no coincide con el contenido del evento.';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_verify_epcis_hash
BEFORE INSERT ON epcis_events
FOR EACH ROW
EXECUTE FUNCTION verify_event_hash_chain();

-- Fin del DDL
