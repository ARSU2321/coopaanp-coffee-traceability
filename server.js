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
 * Variables de entorno (archivo .env en la raíz del proyecto o shell):
 *   PORT           Puerto HTTP (default 3000)
 *   DATABASE_URL   postgresql://usuario:clave@host:5432/coopaanp
 *   PGSSL          "true" | "require" para exigir TLS
 *   DEEPSEEK_API_KEY  Clave del chatbot (opcional; en el cliente se escribe a mano)
 *   MAPBOX_PUBLIC_TOKEN     Token público pk. servido vía /api/mapbox-token
 *   MAPBOX_ALLOWED_ORIGINS  Orígenes separados por coma permitidos para el endpoint ("*" = todos)
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const WEB_DIR = path.join(__dirname, 'web');

/**
 * Carga .env (raíz del proyecto) sin dependencias externas. No sobreescribe
 * variables ya definidas en el entorno real: allí siempre tiene prioridad.
 */
function loadDotEnv() {
  try {
    const envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) return 0;

    const raw = fs.readFileSync(envPath, 'utf8');
    let count = 0;

    raw.split(/\r?\n/).forEach((line) => {
      const clean = line.trim();
      if (!clean || clean.startsWith('#')) return;
      const eq = clean.indexOf('=');
      if (eq <= 0) return;

      const key = clean.slice(0, eq).trim();
      let value = clean.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
        (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
      ) {
        value = value.slice(1, -1);
      }
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) return;

      if (process.env[key] === undefined || process.env[key] === '') {
        process.env[key] = value;
        count += 1;
      }
    });

    return count;
  } catch (err) {
    console.warn('[COOPAANP] No se pudo leer .env:', err.message);
    return 0;
  }
}

const loadedEnvVars = loadDotEnv();
const PORT = process.env.PORT || 3000;

// Microservicio ML agronómico (FASE 1.1). Si está caído, server.js responde
// con la heurística fisiológica nativa: la UI nunca queda sin predicción.
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:5057/predict';
const ML_REQUEST_TIMEOUT_MS = Number(process.env.ML_REQUEST_TIMEOUT_MS || 2500);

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
  '.webmanifest': 'application/manifest+json',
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

function isValidPublicMapboxToken(token) {
  return typeof token === 'string' && /^pk\.[A-Za-z0-9._-]{20,}$/.test(token.trim());
}

/**
 * Fuente única del token público: MAPBOX_PUBLIC_TOKEN (.env / entorno).
 * El escaneo del meta tag de index.html queda como respaldo para despliegues
 * estáticos antiguos; el placeholder TU_TOKEN_AQUI ya no es válido.
 */
function getMapboxPublicToken() {
  const fromEnv = process.env.MAPBOX_PUBLIC_TOKEN || '';
  if (isValidPublicMapboxToken(fromEnv)) return fromEnv.trim();

  try {
    const html = fs.readFileSync(path.join(WEB_DIR, 'index.html'), 'utf8');
    const match = html.match(/<meta\s+name="mapbox-access-token"\s+content="([^"]+)"/i);
    const fromMeta = match ? match[1].trim() : '';
    return isValidPublicMapboxToken(fromMeta) ? fromMeta : null;
  } catch (err) {
    return null;
  }
}

function getAllowedMapboxOrigins() {
  const raw = String(process.env.MAPBOX_ALLOWED_ORIGINS || '').trim();
  if (raw === '*') return ['*'];
  const explicit = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (explicit.length) return explicit;
  // Deriva localhost:PORT SYN si no se configuró nada (desarrollo).
  return ['http://localhost:' + PORT, 'http://127.0.0.1:' + PORT];
}

/**
 * Servidor el token público (pk.) al navegador desde aquí en lugar de que
 * vaya embebido en el HTML. El token pk. sigue siendo público por diseño de
 * Mapbox: la protección real es la restricción de URLs/origenes del token
 * configurada en account.mapbox.com.
 */
function handleMapboxToken(req, res) {
  const token = getMapboxPublicToken();
  const originHeader = req.headers.origin || '';

  if (!token) {
    sendJson(res, 404, {
      error: 'Token de Mapbox no configurado en el servidor',
      hint: 'Define MAPBOX_PUBLIC_TOKEN=pk.eyJ1... en .env o en las variables de entorno.'
    });
    return;
  }

  const originAllowed = originHeader === '' || getAllowedMapboxOrigins().includes(originHeader)
    ? true
    : getAllowedMapboxOrigins().includes('*');

  if (!originAllowed) {
    console.warn('[COOPAANP] /api/mapbox-token bloqueado para Origin:', originHeader);
    sendJson(res, 403, { error: 'Origin no permitido para el endpoint del token' });
    return;
  }

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
    'Content-Length': 0
  };
  if (originHeader) headers['Access-Control-Allow-Origin'] = originHeader;

  const body = JSON.stringify({ token, source: 'server-env' });
  headers['Content-Length'] = Buffer.byteLength(body);
  res.writeHead(200, headers);
  res.end(body);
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
// Predicción agronómica (FASE 1.1): proxy ML + fallback nativo
// ---------------------------------------------------------------------------

const AGRO_BODY_LIMIT = 64 * 1024;

function readJsonBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    let body = '';
    let overflow = false;
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > limitBytes) {
        overflow = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (overflow) {
        reject(new Error('payload-too-large'));
        return;
      }
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(new Error('payload-json-invalid'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Llamada interna al microservicio Python en localhost (nunca HTTPS).
 */
function httpJson(url, method, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const payload = body === undefined ? null : JSON.stringify(body);
    const request = http.request(
      {
        hostname: target.hostname,
        port: target.port || 80,
        path: target.pathname + (target.search || ''),
        method: method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {}
      },
      (response) => {
        let data = '';
        response.on('data', (chunk) => { data += chunk; });
        response.on('end', () => {
          if (response.statusCode < 200 || response.statusCode >= 300) {
            reject(new Error('ml-status-' + response.statusCode));
            return;
          }
          try {
            resolve(JSON.parse(data));
          } catch (err) {
            reject(new Error('ml-json-invalid'));
          }
        });
      }
    );
    request.setTimeout(timeoutMs, () => request.destroy(new Error('ml-timeout')));
    request.on('error', reject);
    if (payload) request.write(payload);
    request.end();
  });
}

function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function bell(value, mu, sigma) {
  if (!Number.isFinite(value)) return 0;
  const d = (value - mu) / sigma;
  return Math.exp(-0.5 * d * d);
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

function normalizeConditions(raw) {
  const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
  return {
    temperature: clamp(num(raw.temperature, 18.6), -10, 45),
    humidity: clamp(num(raw.humidity, 82), 0, 100),
    rainMm: Math.max(0, num(raw.rainMm, 0)),
    soilMoisture: num(raw.soilMoisture, 34.5),
    soilTemp: num(raw.soilTemp, 16.8),
    radiation: Math.max(0, num(raw.radiation, 840)),
    windSpeed: Math.max(0, num(raw.windSpeed, 3.4)),
    weatherPreset: String(raw.weatherPreset || 'sunny')
  };
}

function normalizeAgroPlot(raw, index) {
  const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
  return {
    id: String((raw && raw.id) || 'plot-' + (index + 1)),
    altitudeMasl: num(raw && raw.altitudeMasl, 2165),
    coffeeFraction: clamp01(num(raw && raw.coffeeFraction, 0.8)),
    variety: String((raw && raw.variety) || 'Bourbon')
  };
}

/**
 * Scorer heurístico idéntico al de ml/agro_service.py (curvas fisiológicas
 * para el rango altitudinal 2000-3200 msnm de Pacaipampa/Shilcaya).
 */
function computeAgroHeuristics(conditions, plot) {
  const t = conditions.temperature;
  const rh = conditions.humidity;
  const rain = conditions.rainMm;
  const soil = conditions.soilMoisture;
  const rad = conditions.radiation;
  const wind = conditions.windSpeed;
  const alt = plot.altitudeMasl;
  const night = conditions.weatherPreset === 'night';

  const broca = clamp01(
    0.10 + Math.max(0, t - 17) / 14 - (rain > 8 ? 0.35 : 0) + (soil < 28 ? 0.18 : 0) - (rh > 88 ? 0.2 : 0)
  ) * 100;
  const roya = clamp01(
    0.08 + 0.6 * clamp01((rh - 78) / 20) * bell(t, 21, 4) - (wind > 4 ? 0.25 : 0) - (night ? 0.3 : 0)
  ) * 100;
  const frost = clamp01(
    0.02 + 0.55 * clamp01((alt - 2450) / 750) + (night ? 0.3 : 0) * clamp01((24 - t) / 10) + 0.12 * clamp01((840 - rad) / 700)
  ) * 100;
  const yieldKgHa = Math.max(
    0,
    Math.round(
      3400 *
        (0.75 + 0.35 * clamp01((soil - 18) / 25)) *
        (0.85 + 0.2 * bell(rad, 750, 260)) *
        (1 - 0.10 * (roya / 100) - 0.08 * (broca / 100)) *
        (1 - 0.05 * clamp01((alt - 2400) / 800))
    )
  );

  const recommendations = [];
  if (broca >= 66) recommendations.push('Inspección fenológica semanal + capturas TRAP; sanidad de frutos remanentes post-cosecha.');
  else if (broca >= 40 && rain < 6) recommendations.push('Programar revisión de contenedores broca loca ~fruto cp-3 antes del pico.');
  else recommendations.push('Sanidad de frutos + monitoreo quincenal con trampa puerto-inyección.');
  if (roya >= 60) recommendations.push('Riesgo de roya alto: manejo preventivo orgánico (cobre neutro) en la próxima ventana seca.');
  else if (roya >= 40) recommendations.push('Muestreo de % infección en hojas y control de dosel/sombra.');
  if (frost >= 45) recommendations.push('Preparar manejo anti-helada: barreras vivas al norte, cobertura de suelo y monitoreo nocturno.');
  if (soil < 26) recommendations.push('Humedad radical baja: mulching con raquis y bloque de riego por goteo.');

  return {
    brocaPct: Math.round(broca * 10) / 10,
    royaPct: Math.round(roya * 10) / 10,
    frostPct: Math.round(frost * 10) / 10,
    yieldKgHa: yieldKgHa,
    confidence: 0.62,
    factors: [
      { name: 'temperatura_media', value: Math.round(t * 10) / 10 },
      { name: 'humedad_relativa', value: Math.round(rh * 10) / 10 },
      { name: 'lluvia_24h_mm', value: Math.round(rain * 10) / 10 },
      { name: 'humedad_suelo_pct', value: Math.round(soil * 10) / 10 },
      { name: 'radiacion_wm2', value: Math.round(rad) },
      { name: 'altitud_msnm', value: Math.round(alt) }
    ],
    recommendations: recommendations
  };
}

function computeAgroFallback(payload) {
  const conditions = normalizeConditions((payload && payload.epoch) || {});
  const rawPlots = payload && Array.isArray(payload.plots) ? payload.plots : [];
  const predictions = {};
  rawPlots.slice(0, 48).forEach((plot, index) => {
    const normalized = normalizeAgroPlot(plot, index);
    predictions[normalized.id] = computeAgroHeuristics(conditions, normalized);
  });

  return {
    source: 'node-fallback',
    model_version: 'agro-heuristic-v1',
    note: 'Servicio ML Python no disponible en este momento; respuesta de heurística fisiológica local.',
    generated_at: new Date().toISOString(),
    predictions: predictions
  };
}

async function handleAgroPrediction(req, res) {
  let payload = null;
  try {
    payload = await readJsonBody(req, AGRO_BODY_LIMIT);
  } catch (err) {
    sendJson(res, 400, { error: 'Payload JSON inválido o demasiado grande: ' + err.message });
    return;
  }

  // Primer cold-start del microservicio puede superar el timeout: reintentamos
  // una vez antes de degradarnos a la heurística local.
  let result = null;
  try {
    result = await httpJson(ML_SERVICE_URL, 'POST', payload, ML_REQUEST_TIMEOUT_MS);
  } catch (firstErr) {
    try {
      result = await httpJson(ML_SERVICE_URL, 'POST', payload, ML_REQUEST_TIMEOUT_MS);
    } catch (err) {
      console.warn('[COOPAANP] ML service no disponible (' + err.message + '); respondiendo fallback.');
      sendJson(res, 200, computeAgroFallback(payload));
      return;
    }
  }
  sendJson(res, 200, result);
}

async function handleAgroStatus(res) {
  const healthUrl = ML_SERVICE_URL.replace(/\/predict\/?$/, '/health');
  try {
    const result = await httpJson(healthUrl, 'GET', undefined, Math.min(ML_REQUEST_TIMEOUT_MS, 1500));
    sendJson(res, 200, {
      pythonService: true,
      source: result.model || 'heuristic',
      model_version: result.model_version,
      url: healthUrl
    });
  } catch (err) {
    sendJson(res, 200, {
      pythonService: false,
      source: 'node-fallback',
      model_version: 'agro-heuristic-v1',
      url: healthUrl
    });
  }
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

  // Entrega segura del token público de Mapbox desde .env (no va en el HTML).
  if (req.method === 'GET' && safeUrl === '/api/mapbox-token') {
    handleMapboxToken(req, res);
    return;
  }

  // FASE 1.1: estado y predicción agronómica (XGBoost vía Python, con
  // fallback de heurística nativa si el microservicio no está disponible).
  if (req.method === 'GET' && safeUrl === '/api/agro-status') {
    handleAgroStatus(res);
    return;
  }
  if (req.method === 'POST' && safeUrl === '/api/agro-prediction') {
    handleAgroPrediction(req, res);
    return;
  }

  // Proxy del chatbot DeepSeek (evita CORS en el navegador)
  if (req.method === 'POST' && safeUrl === '/api/chat') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        // La clave del servidor (.env) tiene prioridad: así la key del propio
        // DeepSeek nunca depende de que el usuario la pegue en la UI.
        const apiKey = process.env.DEEPSEEK_API_KEY || payload.apiKey;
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
  if (loadedEnvVars > 0) {
    console.log(`⚙️  Variables .env cargadas: ${loadedEnvVars}`);
  } else {
    console.warn('⚠️  No se encontró .env: usa variables de entorno o crea un archivo .env (ver README).');
  }
  if (process.env.MAPBOX_PUBLIC_TOKEN) {
    console.log('🔐 Token Mapbox servido vía /api/mapbox-token (no embebido en el HTML).');
  }
  if (!process.env.DATABASE_URL) {
    console.warn('⚠️  DATABASE_URL no configurada: /api/parcelas-geojson responderá 503.');
  }
  console.log('🛡️  Headers de seguridad y protecciones OWASP activadas.');
  console.log('================================================================');
});
