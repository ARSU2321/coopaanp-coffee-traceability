-- ==============================================================================
-- Inicialización mínima del esquema coopaanp_trace y farm_plots (DEMO)
-- ==============================================================================
-- Objetivo:
--   Crear el mínimo necesario para que GET /api/parcelas-geojson devuelva datos:
--     organizations -> producers -> farm_plots (geometrías PostGIS)
--
-- Requisitos:
--   PostgreSQL 15+ con PostGIS 3.x y pgcrypto instalados.
--   El usuario debe poder ejecutar CREATE EXTENSION (superusuario o equivalente).
--
-- Uso:
--   psql -U postgres -d coopaanp -f database/init_farm_plots_demo.sql
--
-- Notas:
--   * Es idempotente: CREATE ... IF NOT EXISTS + ON CONFLICT DO NOTHING.
--   * Si necesita el modelo completo de 16 tablas (EPCIS, CTE, IoT, ESG),
--     use database/schema.sql y luego database/seed_demo.sql.
--   * No usar en producción: la clave de cifrado es de demostración.
-- ==============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE SCHEMA IF NOT EXISTS coopaanp_trace;
SET search_path TO coopaanp_trace, public;

-- ------------------------------------------------------------------------------
-- 1. Organizaciones (GLN GS1)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gln VARCHAR(13) UNIQUE NOT NULL CHECK (gln ~ '^[0-9]{13}$'),
    business_name VARCHAR(120) NOT NULL,
    trade_name VARCHAR(120) NOT NULL,
    tax_id VARCHAR(20) NOT NULL,
    role_type VARCHAR(50) NOT NULL,
    region VARCHAR(50) NOT NULL DEFAULT 'Piura',
    province VARCHAR(50) NOT NULL,
    district VARCHAR(50) NOT NULL,
    sector VARCHAR(80) NOT NULL,
    contact_email VARCHAR(100) NOT NULL,
    contact_phone VARCHAR(25) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 2. Productores
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS producers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    producer_code VARCHAR(20) UNIQUE NOT NULL,
    encrypted_national_id BYTEA NOT NULL,
    national_id_hash VARCHAR(64) UNIQUE NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    gender VARCHAR(20) NOT NULL,
    birth_date DATE NOT NULL,
    is_youth_producer BOOLEAN GENERATED ALWAYS AS (birth_date >= '1995-01-01') STORED,
    appagrop_org_id UUID NOT NULL REFERENCES organizations(id),
    encrypted_banking_data BYTEA,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 3. Parcelas georreferenciadas
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS farm_plots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    plot_gln VARCHAR(13) UNIQUE NOT NULL CHECK (plot_gln ~ '^[0-9]{13}$'),
    plot_name VARCHAR(80) NOT NULL,
    altitude_masl NUMERIC(6,2) NOT NULL CHECK (altitude_masl >= 1200 AND altitude_masl <= 3200),
    total_area_ha NUMERIC(6,2) NOT NULL CHECK (total_area_ha > 0),
    coffee_area_ha NUMERIC(6,2) NOT NULL CHECK (coffee_area_ha <= total_area_ha),
    conservation_area_ha NUMERIC(6,2) DEFAULT 0,
    centroid_coords GEOMETRY(Point, 4326) NOT NULL,
    polygon_boundary GEOMETRY(Polygon, 4326) NOT NULL,
    organic_certification_id VARCHAR(50) NOT NULL,
    eudr_compliance_status VARCHAR(30) NOT NULL DEFAULT 'VALIDATED_NO_DEFORESTATION',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_farm_plots_centroid ON farm_plots USING GIST(centroid_coords);
CREATE INDEX IF NOT EXISTS idx_farm_plots_polygon  ON farm_plots USING GIST(polygon_boundary);

-- ------------------------------------------------------------------------------
-- 4. Datos de prueba
-- ------------------------------------------------------------------------------
INSERT INTO organizations (
    id, gln, business_name, trade_name, tax_id, role_type,
    region, province, district, sector, contact_email, contact_phone
) VALUES (
    '11111111-1111-4111-8111-111111111111',
    '7751234500001',
    'Cooperativa Agraria Andes del Norte del Perú',
    'COOPAANP',
    '20481234567',
    'COOPERATIVA_MATRIZ',
    'Piura',
    'Ayabaca',
    'Pacaipampa',
    'Shilcaya',
    'contacto@coopaanp.org.pe',
    '+51999999999'
) ON CONFLICT DO NOTHING;

INSERT INTO producers (
    id, producer_code, encrypted_national_id, national_id_hash,
    full_name, gender, birth_date, appagrop_org_id, status
) VALUES (
    '22222222-2222-4222-8222-222222222222',
    'COOP-PAC-001',
    pgp_sym_encrypt('12345678', 'coopaanp-demo-key'),
    encode(digest('12345678', 'sha256'), 'hex'),
    'Juan Huamán Córdova',
    'MASCULINO',
    '1980-05-12',
    '11111111-1111-4111-8111-111111111111',
    'ACTIVE'
) ON CONFLICT DO NOTHING;

INSERT INTO farm_plots (
    id, producer_id, plot_gln, plot_name, altitude_masl,
    total_area_ha, coffee_area_ha, conservation_area_ha,
    centroid_coords, polygon_boundary,
    organic_certification_id, eudr_compliance_status
) VALUES (
    '33333333-3333-4333-8333-333333333343',
    '22222222-2222-4222-8222-222222222222',
    '7751234501017',
    'Parcela Nuevo Horizonte',
    2120.00, 5.70, 4.60, 1.10,
    ST_SetSRID(ST_MakePoint(-79.7175, -4.9499), 4326),
    ST_GeomFromText(
        'POLYGON((-79.7188 -4.9508, -79.7162 -4.9508, -79.7162 -4.9490, -79.7188 -4.9490, -79.7188 -4.9508))',
        4326
    ),
    'CERES-ORG-2026-003',
    'VALIDATED_NO_DEFORESTATION'
) ON CONFLICT DO NOTHING;

INSERT INTO farm_plots (
    id, producer_id, plot_gln, plot_name, altitude_masl,
    total_area_ha, coffee_area_ha, conservation_area_ha,
    centroid_coords, polygon_boundary,
    organic_certification_id, eudr_compliance_status
) VALUES (
    '33333333-3333-4333-8333-333333333344',
    '22222222-2222-4222-8222-222222222222',
    '7751234501018',
    'Parcela La Cumbre',
    2190.00, 5.00, 4.10, 0.90,
    ST_SetSRID(ST_MakePoint(-79.7233, -4.94665), 4326),
    ST_GeomFromText(
        'POLYGON((-79.7245 -4.9475, -79.7221 -4.9475, -79.7221 -4.9458, -79.7245 -4.9458, -79.7245 -4.9475))',
        4326
    ),
    'CERES-ORG-2026-004',
    'VALIDATED_NO_DEFORESTATION'
) ON CONFLICT DO NOTHING;

INSERT INTO farm_plots (
    id, producer_id, plot_gln, plot_name, altitude_masl,
    total_area_ha, coffee_area_ha, conservation_area_ha,
    centroid_coords, polygon_boundary,
    organic_certification_id, eudr_compliance_status
) VALUES (
    '33333333-3333-4333-8333-333333333345',
    '22222222-2222-4222-8222-222222222222',
    '7751234501019',
    'Parcela El Roble',
    2085.00, 4.30, 3.50, 0.80,
    ST_SetSRID(ST_MakePoint(-79.7144, -4.9573), 4326),
    ST_GeomFromText(
        'POLYGON((-79.7155 -4.9581, -79.7133 -4.9581, -79.7133 -4.9565, -79.7155 -4.9565, -79.7155 -4.9581))',
        4326
    ),
    'CERES-ORG-2026-005',
    'VALIDATED_NO_DEFORESTATION'
) ON CONFLICT DO NOTHING;

COMMIT;

-- ------------------------------------------------------------------------------
-- 5. Verificación
-- ------------------------------------------------------------------------------
SELECT plot_gln, plot_name, altitude_masl, total_area_ha,
       ST_GeometryType(polygon_boundary) AS geometry_type
FROM coopaanp_trace.farm_plots
ORDER BY plot_name;
