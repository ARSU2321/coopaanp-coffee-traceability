-- ==============================================================================
-- Rol de aplicación web y políticas RLS para el endpoint PostGIS
-- ==============================================================================
-- Requisito previo: crear el rol como superusuario (una sola vez).
-- Sustituye la contraseña por una robusta y no la versiones en Git:
--
--   CREATE ROLE coopaanp_web LOGIN PASSWORD 'CAMBIA_ESTA_CLAVE';
--
-- Ejecutar este script conectado como propietario/superusuario:
--
--   psql -U postgres -d coopaanp -f database/rls_web_user.sql
--
-- Luego configura el servidor con ese rol:
--
--   DATABASE_URL=postgresql://coopaanp_web:CLAVE@localhost:5432/coopaanp
--
-- Nota: si usas el usuario propietario (p. ej. postgres), RLS se omite por
-- diseño. Para producción usa siempre un rol dedicado como coopaanp_web.
-- ==============================================================================

GRANT USAGE ON SCHEMA coopaanp_trace TO coopaanp_web;

-- Concede CONNECT sobre la base actual sin fijar su nombre.
DO $$
BEGIN
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO coopaanp_web', current_database());
END $$;

-- Solo las columnas que necesita /api/parcelas-geojson.
-- No se conceden DNI cifrado, hash ni datos bancarios.
GRANT SELECT (id, producer_code, full_name, status)
    ON coopaanp_trace.producers TO coopaanp_web;

GRANT SELECT (
    id,
    producer_id,
    plot_gln,
    plot_name,
    altitude_masl,
    total_area_ha,
    coffee_area_ha,
    conservation_area_ha,
    centroid_coords,
    polygon_boundary,
    organic_certification_id,
    eudr_compliance_status
) ON coopaanp_trace.farm_plots TO coopaanp_web;

-- RLS defensivo: el endpoint solo necesita lectura.
ALTER TABLE coopaanp_trace.producers ENABLE ROW LEVEL SECURITY;
ALTER TABLE coopaanp_trace.farm_plots ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_policies
        WHERE schemaname = 'coopaanp_trace'
          AND tablename = 'producers'
          AND policyname = 'rls_web_read_producers'
    ) THEN
        CREATE POLICY rls_web_read_producers
            ON coopaanp_trace.producers
            FOR SELECT TO coopaanp_web
            USING (true);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_policies
        WHERE schemaname = 'coopaanp_trace'
          AND tablename = 'farm_plots'
          AND policyname = 'rls_web_read_farm_plots'
    ) THEN
        CREATE POLICY rls_web_read_farm_plots
            ON coopaanp_trace.farm_plots
            FOR SELECT TO coopaanp_web
            USING (true);
    END IF;
END $$;
