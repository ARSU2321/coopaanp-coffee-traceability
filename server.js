/**
 * Servidor Web Seguro para la Plataforma Inmersiva de COOPAANP
 * Proyecto: APEC CTI 207 2023A
 *
 * - Sirve la SPA y los assets de web/
 * - Proxy seguro para DeepSeek AI (/api/chat)
 * - Endpoint espacial PostGIS (/api/parcelas-geojson)
 * - Preflight del estado de teselas satelitales Mapbox (/api/mapbox-satellite-status)
 * - Headers de seguridad (CSP, X-Content-Type-Options, X-Frame-Options)
 *
 * Variables de entorno:
 *   PORT           Puerto HTTP (default 3000)
 *   DATABASE_URL   postgresql://usuario:clave@host:5432/coopaanp
 *   PGSSL          "true" | "require" para exigir TLS
 *   DEEPSEEK_API_KEY  Clave del chatbot (opcional)
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const WEB_DIR = path.join(__dirname, 'web');

// Driver pg: se carga de forma tolerante para que la SPA siga funcionando
// aunque todavía no se haya ejecutado `npm install`.
let Pool = null;
try {
  ({ Pool } = require('pg'));
} catch (err) {
  console.warn('[COOPAANP] Driver "pg" no instalado. Ejecuta: npm install');
}

let dbPool = null;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.geojson': 'application/geo+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

// ---------------------------------------------------------------------------
// PostgreSQL / PostGIS
// ---------------------------------------------------------------------------

/**
 * La FeatureCollection se construye íntegramente en PostgreSQL con
 * jsonb_build_object + jsonb_agg + ST_AsGeoJSON. Node solo reenvía el texto.
 *
 * Nota: la columna real del esquema es farm_plots.polygon_boundary
 * (no polygon_coordinates).
 */
const PARCELAS_GEOJSON_SQL = `
  SELECT jsonb_build_object(
    'type', 'FeatureCollection',
    'name', 'COOPAANP · coopaanp_trace.farm_plots',
    'features', COALESCE(jsonb_agg(feature ORDER BY plot_name), '[]'::jsonb)
  )::text AS geojson
  FROM (
    SELECT
      fp.plot_name,
      jsonb_build_object(
        'type', 'Feature',
        'geometry', ST_AsGeoJSON(fp.polygon_boundary)::jsonb,
        'properties', jsonb_build_object(
          'id', fp.id,
          'plot_name', fp.plot_name,
          'plot_gln', fp.plot_gln,
          'producer_id', fp.producer_id,
          'producer_code', p.producer_code,
          'producer_name', p.full_name,
          'altitude_masl', fp.altitude_masl,
          'total_area_ha', fp.total_area_ha,
          'coffee_area_ha', fp.coffee_area_ha,
          'conservation_area_ha', fp.conservation_area_ha,
          'organic_certification_id', fp.organic_certification_id,
          'eudr_compliance_status', fp.eudr_compliance_status,
          'centroid', ST_AsGeoJSON(fp.centroid_coords)::jsonb
        )
      ) AS feature
    FROM coopaanp_trace.farm_plots fp
    INNER JOIN coopaanp_trace.producers p ON p.id = fp.producer_id
    WHERE fp.polygon_boundary IS NOT NULL
  ) AS parcels;
`;

function getPool() {
  if (dbPool) return dbPool;

  if (!Pool) return null;
  if (!process.env.DATABASE_URL) return null;

  const sslMode = String(process.env.PGSSL || process.env.PGSSLMODE || '').toLowerCase();
  const useSsl = sslMode === 'true' || sslMode === '1' || sslMode === 'require';

  dbPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    max: Number(process.env.PG_POOL_MAX || 5),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT_MS || 5000),
    application_name: 'coopaanp-web'
  });

  dbPool.on('error', (err) => {
    console.error('[COOPAANP] Error inesperado en el pool PostgreSQL:', err.message);
  });

  return dbPool;
}

function databaseConfigHint() {
  if (!Pool) {
    return 'El driver pg no está instalado. Ejecuta: npm install';
  }
  if (!process.env.DATABASE_URL) {
    return 'Define DATABASE_URL=postgresql://usuario:clave@localhost:5432/coopaanp antes de iniciar el servidor.';
  }
  return 'Revisa la conexión PostgreSQL/PostGIS y los permisos de lectura sobre coopaanp_trace.';
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

async function handleParcelasGeojson(res) {
  const pool = getPool();

  if (!pool) {
    sendJson(res, 503, {
      error: 'Endpoint PostGIS no configurado',
      hint: databaseConfigHint()
    });
    return;
  }

  try {
    const result = await pool.query(PARCELAS_GEOJSON_SQL);
    const geojson =
      result.rows.length > 0 && result.rows[0].geojson
        ? result.rows[0].geojson
        : '{"type":"FeatureCollection","features":[]}';

    res.writeHead(200, {
      'Content-Type': 'application/geo+json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Length': Buffer.byteLength(geojson)
    });
    res.end(geojson);
  } catch (err) {
    console.error('[COOPAANP] Error consultando parcelas PostGIS:', err);
    sendJson(res, 500, {
      error: 'Error consultando las parcelas en PostGIS',
      code: err.code || 'POSTGIS_QUERY_ERROR',
      hint: databaseConfigHint()
    });
  }
}

// ---------------------------------------------------------------------------
// Preflight de teselas satelitales de Mapbox
// ---------------------------------------------------------------------------

let satelliteStatusCache = { at: 0, available: null, status: null };

function getMapboxPublicToken() {
  try {
    const html = fs.readFileSync(path.join(WEB_DIR, 'index.html'), 'utf8');
    const match = html.match(/<meta\s+name="mapbox-access-token"\s+content="([^"]+)"/i);
    return match ? match[1].trim() : null;
  } catch (err) {
    return null;
  }
}

function sendSatelliteStatus(res, payload) {
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

/**
 * Comprueba una tesela representativa desde el servidor. Así el navegador no
 * dispara decenas de 429 cuando Mapbox limita temporalmente la cuota ráster.
 * Si no hay certeza (sin token o sin red), se devuelve available:true para no
 * forzar el respaldo innecesariamente.
 */
function handleSatelliteStatus(res) {
  const now = Date.now();
  const ttl = satelliteStatusCache.available === false ? 300000 : 120000;
  if (satelliteStatusCache.available !== null && now - satelliteStatusCache.at < ttl) {
    sendSatelliteStatus(res, {
      available: satelliteStatusCache.available,
      status: satelliteStatusCache.status,
      cached: true
    });
    return;
  }

  const token = getMapboxPublicToken();
  if (!token) {
    sendSatelliteStatus(res, { available: true, status: null, reason: 'token-not-found' });
    return;
  }

  const tileUrl =
    'https://api.mapbox.com/v4/mapbox.satellite/14/4563/8417.webp?access_token=' + encodeURIComponent(token);
  const request = https.get(tileUrl, { timeout: 6000 }, (apiRes) => {
    apiRes.resume();
    const available = apiRes.statusCode === 200;
    satelliteStatusCache = { at: Date.now(), available, status: apiRes.statusCode };
    sendSatelliteStatus(res, { available, status: apiRes.statusCode, cached: false });
  });

  request.on('timeout', () => request.destroy(new Error('timeout')));
  request.on('error', () => {
    sendSatelliteStatus(res, { available: true, status: null, reason: 'unreachable' });
  });
}

// ---------------------------------------------------------------------------
// Servidor HTTP
// ---------------------------------------------------------------------------

const server = http.createServer((req, res) => {
  const safeUrl = (req.url || '/').split('?')[0];

  // Endpoint espacial: PostgreSQL devuelve la FeatureCollection ya serializada
  if (req.method === 'GET' && safeUrl === '/api/parcelas-geojson') {
    handleParcelasGeojson(res);
    return;
  }

  // Preflight de cuota satelital: el navegador decide si usar Mapbox Satellite
  // o el respaldo diurno sin generar errores 429 visibles.
  if (req.method === 'GET' && safeUrl === '/api/mapbox-satellite-status') {
    handleSatelliteStatus(res);
    return;
  }

  // Proxy del chatbot DeepSeek (evita CORS en el navegador)
  if (req.method === 'POST' && safeUrl === '/api/chat') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const apiKey = payload.apiKey || process.env.DEEPSEEK_API_KEY;
        if (!apiKey) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Falta la API Key de DeepSeek.' }));
          return;
        }

        const deepseekPayload = JSON.stringify({
          model: payload.model || 'deepseek-chat',
          messages: payload.messages || [],
          temperature: payload.temperature !== undefined ? payload.temperature : 0.7,
          max_tokens: payload.max_tokens || 1024
        });

        const options = {
          hostname: 'api.deepseek.com',
          port: 443,
          path: '/chat/completions',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'Content-Length': Buffer.byteLength(deepseekPayload)
          }
        };

        const apiReq = https.request(options, (apiRes) => {
          let apiData = '';
          apiRes.on('data', (chunk) => { apiData += chunk; });
          apiRes.on('end', () => {
            res.writeHead(apiRes.statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(apiData);
          });
        });

        apiReq.on('error', (err) => {
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Error al comunicarse con la API de DeepSeek: ' + err.message }));
        });

        apiReq.write(deepseekPayload);
        apiReq.end();
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Payload JSON inválido: ' + err.message }));
      }
    });
    return;
  }

  // Manejo de URL y sanitización contra Path Traversal
  let targetPath = safeUrl === '/' ? path.join(WEB_DIR, 'index.html') : path.join(WEB_DIR, safeUrl);

  // Normalizar y verificar que no escape del directorio web
  const normalizedPath = path.normalize(targetPath);
  const relativePath = path.relative(WEB_DIR, normalizedPath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Prohibido: Acceso a ruta no autorizada.');
    return;
  }

  fs.stat(normalizedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 No Encontrado');
      return;
    }

    const ext = path.extname(normalizedPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Headers de Seguridad OWASP con soporte para Mapbox GL JS (workers/raster-dem)
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self' 'unsafe-inline' 'unsafe-eval' https: blob: data:; " +
        "connect-src 'self' https://api.deepseek.com https://api.mapbox.com https://events.mapbox.com https://*.tiles.mapbox.com https: blob: data:; " +
        "worker-src 'self' blob:; child-src 'self' blob:; " +
        "img-src 'self' data: https: blob:; font-src 'self' https: data:;"
    );

    const stream = fs.createReadStream(normalizedPath);
    stream.pipe(res);
  });
});

server.listen(PORT, () => {
  console.log('================================================================');
  console.log('☕ Plataforma Inmersiva COOPAANP iniciada con éxito.');
  console.log(`🌐 Acceso local: http://localhost:${PORT}`);
  console.log('🗺️  Gemelo Digital 3D Mapbox GL JS + parcelas PostGIS.');
  if (!process.env.DATABASE_URL) {
    console.warn('⚠️  DATABASE_URL no configurada: /api/parcelas-geojson responderá 503.');
  }
  console.log('🛡️  Headers de seguridad y protecciones OWASP activadas.');
  console.log('================================================================');
});
