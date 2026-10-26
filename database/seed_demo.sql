-- ==============================================================================
-- Seed de demostración COOPAANP — SOLO PARA DESARROLLO / PRUEBAS
-- ==============================================================================
-- Inserta una organización, un productor y dos parcelas georreferenciadas
-- alrededor de Pacaipampa (-79.7194, -4.9518) para validar el endpoint PostGIS
-- y el gemelo digital Mapbox.
--
-- Uso:
--   psql -U postgres -d coopaanp -f database/seed_demo.sql
--
-- Es idempotente: usa UUID fijos y ON CONFLICT DO NOTHING.
-- ==============================================================================

BEGIN;

SET search_path TO coopaanp_trace, public;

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
    '33333333-3333-4333-8333-333333333331',
    '22222222-2222-4222-8222-222222222222',
    '7751234501015',
    'Parcela El Mirador',
    2165.00, 3.50, 2.80, 0.70,
    ST_SetSRID(ST_MakePoint(-79.7195, -4.95175), 4326),
    ST_GeomFromText(
        'POLYGON((-79.7210 -4.9530, -79.7180 -4.9530, -79.7180 -4.9505, -79.7210 -4.9505, -79.7210 -4.9530))',
        4326
    ),
    'CERES-ORG-2026-001',
    'VALIDATED_NO_DEFORESTATION'
) ON CONFLICT DO NOTHING;

INSERT INTO farm_plots (
    id, producer_id, plot_gln, plot_name, altitude_masl,
    total_area_ha, coffee_area_ha, conservation_area_ha,
    centroid_coords, polygon_boundary,
    organic_certification_id, eudr_compliance_status
) VALUES (
    '33333333-3333-4333-8333-333333333332',
    '22222222-2222-4222-8222-222222222222',
    '7751234501022',
    'Finca La Esperanza',
    2210.00, 2.80, 2.40, 0.40,
    ST_SetSRID(ST_MakePoint(-79.7225, -4.95475), 4326),
    ST_GeomFromText(
        'POLYGON((-79.7240 -4.9560, -79.7210 -4.9560, -79.7210 -4.9535, -79.7240 -4.9535, -79.7240 -4.9560))',
        4326
    ),
    'CERES-ORG-2026-002',
    'VALIDATED_NO_DEFORESTATION'
) ON CONFLICT DO NOTHING;

COMMIT;
