/**
 * ============================================================================
 * Motor Cartográfico 3D y Gemelo Digital - COOPAANP
 * ============================================================================
 * Proyecto Piloto APEC CTI 207 2023A / GS1 Perú
 *
 * Sustituye el antiguo motor Canvas 2D (dem-3d.js) por Mapbox GL JS v2:
 *   - Estilo satelital híbrido diurno mapbox://styles/mapbox/satellite-streets-v12
 *   - Terreno 3D real (raster-dem) + capa sky + hillshade con iluminación de día
 *   - Parcelas GeoJSON servidas por PostGIS en /api/parcelas-geojson
 *   - Marcadores HTML para los POI del proyecto
 *   - Popups glassmorphism con enlaces GS1 2D Digital Link
 *
 * Configuración del token público (NO usar tokens secretos sk.):
 *   1. <meta name="mapbox-access-token" content="pk.eyJ1..."> en web/index.html
 *   2. O bien abrir la app con ?mapbox_token=pk.eyJ1...
 * El token se guarda en localStorage si llega por query string.
 * ============================================================================
 */

// Instancia global del visor equirectangular de Pannellum.
let panoramaViewer = null;

(function (global) {
  'use strict';

  const DEFAULT_CENTER = [-79.7194, -4.9518];
  const DEFAULT_ZOOM = 14.6;
  const DEFAULT_PITCH = 62; // Inclinación 3D para perspectiva del relieve montañoso (60° a 65°)
  const DEFAULT_BEARING = -18;

  // Estilo satelital híbrido con relieve 3D por defecto
  const STYLE_IMMERSIVE = 'mapbox://styles/mapbox/satellite-streets-v12';
  const STYLE_2D = 'mapbox://styles/mapbox/outdoors-v12';
  const STYLE_2D_API = 'https://api.mapbox.com/styles/v1/mapbox/outdoors-v12';

  // Vista en primera persona: descenso a la parcela El Mirador y retorno panorámico.
  const IMMERSIVE_CENTER = [-79.7194, -4.9518];
  const IMMERSIVE_ZOOM = 17.5;
  const IMMERSIVE_PITCH = 82;
  const IMMERSIVE_EYE_HEIGHT = 20; // Evita el recorte de la cámara contra el DEM.
  const IMMERSIVE_GROUND_FALLBACK = 2650;
  const IMMERSIVE_LANDING_RATIO = 0.55;
  const IMMERSIVE_RETURN_CLEARANCE = 250;
  const IMMERSIVE_RETURN_ASCENT_MS = 900;
  const IMMERSIVE_RETURN_ZOOM = 12;
  const IMMERSIVE_RETURN_PITCH = 65;
  const IMMERSIVE_DESCENT_MS = 5200;
  const IMMERSIVE_RETURN_MS = 4200;
  const IMMERSIVE_ROTATION_DEG_PER_MS = 0.006;

  const PARCELS_ENDPOINT = '/api/parcelas-geojson';
  const GS1_LOCATION_BASE = 'https://id.coopaanp.org.pe';
  const FALLBACK_LOT_LINK =
    'https://id.coopaanp.org.pe/01/07751234560100/21/SER-042?lot=LOT-2026-PAC-SHIL-088';

  const EMPTY_FEATURE_COLLECTION = { type: 'FeatureCollection', features: [] };

  const POI_SHORT_LABELS = {
    drying: 'Secado Solar',
    wet_mill: 'Beneficio Húmedo',
    harvest: 'Cosecha Selectiva',
    iot: 'Estación LoRaWAN',
    cupping_lab: 'Lab Q-Grader',
    nursery: 'Vivero Comunal'
  };

  const WEATHER_PRESETS = {
    mist: {
      skyColor: 'rgba(203, 213, 225, 0.8)',
      haloColor: 'rgba(241, 245, 249, 0.6)',
      sun: [35, 55],
      sunIntensity: 8,
      fog: {
        color: 'rgba(226, 232, 240, 0.55)',
        'high-color': '#cbd5e1',
        'space-color': '#e2e8f0',
        'horizon-blend': 0.2,
        'star-intensity': 0
      },
      exaggeration: 1.15
    },
    sunny: {
      skyColor: '#a3dcff',
      haloColor: 'rgba(255, 255, 255, 0.65)',
      sun: [0, 90],
      // Mapbox GL JS limita la intensidad solar a 0–100; 100 es el máximo diurno.
      sunIntensity: 100,
      fog: {
        color: 'rgba(216, 242, 255, 0.7)',
        'high-color': '#a3dcff',
        'horizon-blend': 0.15,
        'space-color': '#e1f5fe',
        'star-intensity': 0
      },
      exaggeration: 1.2
    },
    rain: {
      skyColor: 'rgba(148, 163, 184, 0.85)',
      haloColor: 'rgba(203, 213, 225, 0.55)',
      sun: [280, 45],
      sunIntensity: 5,
      fog: {
        color: 'rgba(148, 163, 184, 0.75)',
        'high-color': '#94a3b8',
        'space-color': '#cbd5e1',
        'horizon-blend': 0.24,
        'star-intensity': 0
      },
      exaggeration: 1.15
    },
    night: {
      skyColor: 'rgba(15, 23, 42, 0.9)',
      haloColor: 'rgba(56, 189, 248, 0.25)',
      sun: [210, -8],
      sunIntensity: 0.6,
      fog: {
        color: 'rgba(15, 23, 42, 0.85)',
        'high-color': 'rgba(2, 6, 23, 0.9)',
        'space-color': 'rgba(2, 6, 10, 1)',
        'horizon-blend': 0.3,
        'star-intensity': 0.35
      },
      exaggeration: 1.2
    }
  };

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function num(value, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function formatNumber(value, decimals) {
    const parsed = num(value, null);
    if (parsed === null) return 's/d';
    return parsed.toLocaleString('es-PE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function isUsablePublicToken(token) {
    if (typeof token !== 'string') return false;
    const clean = token.trim();
    if (!/^pk\.[A-Za-z0-9._-]{20,}$/.test(clean)) return false;
    return !/^pk\.(tu|your|replace|xxx|demo)/i.test(clean);
  }

  // ---------------------------------------------------------------------------
  // Visor inmersivo 360° (Pannellum) — panoramas equirectangulares locales
  // ---------------------------------------------------------------------------

  function open360Viewer(rutaPano) {
    const modal = document.getElementById('modal-360');
    const container = document.getElementById('panorama-viewer');
    if (!modal || !container || !rutaPano) return false;

    if (!global.pannellum || typeof global.pannellum.viewer !== 'function') {
      console.warn('[COOPAANP Map] Pannellum no está disponible.');
      return false;
    }

    // Libera cualquier visor anterior antes de montar el nuevo panorama.
    close360Viewer();

    const mapApp = global.mapa3D;
    if (mapApp && mapApp.popup) {
      try {
        mapApp.popup.remove();
      } catch (err) {
        /* el popup ya podía estar cerrado */
      }
    }

    modal.style.display = 'flex';
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-360-open');
    container.innerHTML = '';

    try {
      panoramaViewer = global.pannellum.viewer('panorama-viewer', {
        type: 'equirectangular',
        panorama: rutaPano,
        autoLoad: true,
        compass: true
      });
    } catch (err) {
      console.error('[COOPAANP Map] No se pudo iniciar el visor 360°:', err.message);
      close360Viewer();
      return false;
    }

    const closeButton = document.getElementById('btn-close-360');
    if (closeButton) closeButton.focus();
    return true;
  }

  function close360Viewer() {
    if (panoramaViewer) {
      try {
        panoramaViewer.destroy();
      } catch (err) {
        console.warn('[COOPAANP Map] No se pudo destruir el visor 360°:', err.message);
      }
      panoramaViewer = null;
    }

    const container = document.getElementById('panorama-viewer');
    if (container) container.innerHTML = '';

    const modal = document.getElementById('modal-360');
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('modal-360-open');
    return true;
  }

  // Delegación: cualquier botón .btn-inmersivo abre su panorama desde data-pano.
  document.addEventListener('click', function (event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    const trigger = target.closest('.btn-inmersivo');
    if (!trigger) return;

    event.preventDefault();
    event.stopPropagation();
    const rutaPano = trigger.getAttribute('data-pano');
    if (rutaPano) open360Viewer(rutaPano);
  });

  const close360Button = document.getElementById('btn-close-360');
  if (close360Button) {
    close360Button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      close360Viewer();
    });
  }

  // ---------------------------------------------------------------------------
  // Clase principal
  // ---------------------------------------------------------------------------

  class CoopaanpMap {
    constructor(containerId, options) {
      this.containerId = containerId || 'map-container';
      this.options = Object.assign(
        {
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          pitch: DEFAULT_PITCH,
          bearing: DEFAULT_BEARING
        },
        options || {}
      );

      this.container = document.getElementById(this.containerId);
      this.statusEl = document.getElementById('map-status');
      this.gpsEl = document.getElementById('gps-coords-display');

      this.map = null;
      this.popup = null;
      this.markers = new Map();
      this.parcelsLoaded = false;
      this.activeModule = 'overview';
      this.styleMode = 'immersive';
      this._currentStyle = STYLE_IMMERSIVE;
      this._styleApplied = STYLE_IMMERSIVE;
      this._style2DObject = null;
      this._stylePromise = null;
      this._poisVisible = true;
      this._poisDetached = false;
      this._poisReattachTimer = null;
      this._poiMarkersScheduled = false;
      this._parcelsGeoJSON = null;
      this._parcelsPromise = null;
      this._fincasGeoJSON = null;
      this._fincasBound = false;
      this._sensorGeoJSON = null;
      this._sensorsBound = false;
      this._parcelInteractionsBound = false;
      this._immersiveBusy = false;
      this._immersiveExitTimer = null;
      this._terrainActive = false;
      this.weatherPreset = (global.telemetry && global.telemetry.weatherPreset) || 'sunny';
      this.autoRotate = false;
      this.autoRotateTimer = null;
      this.isImmersive = false;
      this.immersiveFrame = null;
      this.immersiveFlyToken = 0;
      this.immersiveBearing = 0;
      this.immersiveReturnFrame = null;
      this.immersiveReturnToken = 0;
      this.btnImmersive = null;
      this._onImmersiveClick = null;
      this.isTopView = false;
      this.hoveredParcelId = null;
      this.gpsFrame = null;
      this.statusTimer = null;
      this.loadGuard = null;
      this._loaded = false;
      this._sceneReady = false;
      this._satelliteFallbackActive = false;
      this._satelliteUnavailable = false;
      this._pendingSatelliteFallback = false;
      this._rateLimitWarnings = 0;

      if (!this.container) {
        console.error('[COOPAANP Map] No existe el contenedor #' + this.containerId);
        return;
      }

      this.bindTelemetry();
      this.bindImmersiveControl();
      this.accessToken = this.resolveToken();
      this.bootstrap();
    }

    /**
     * Arranque asíncrono: si no hay token local (query/localStorage/meta),
     * lo pide al proxy del servidor (/api/mapbox-token). Así el token público
     * ya no viaja embebido en el HTML.
     */
    async bootstrap() {
      if (!this.accessToken) {
        this.accessToken = await this.fetchServerToken();
      }

      if (!global.mapboxgl) {
        this.showFatal(
          'Mapbox GL JS no está disponible',
          'No se pudo cargar el CDN de Mapbox GL JS v2.15.0. Revisa la conexión a internet o los bloqueadores de scripts.'
        );
        return;
      }

      if (!this.accessToken) {
        this.showFatal(
          'Modo demostración · mapa 3D no configurado',
          'Puedes explorar los módulos de la plataforma sin el mapa. Para activar el gemelo digital, define <code>MAPBOX_PUBLIC_TOKEN=pk.eyJ1...</code> en el archivo <code>.env</code> ' +
            'o abre la aplicación con <code>?mapbox_token=pk.eyJ1...</code>. ' +
            'Genera un token público gratuito en <a href="https://account.mapbox.com/access-tokens/" target="_blank" rel="noopener noreferrer">account.mapbox.com/access-tokens</a>.'
        );
        return;
      }

      let webglSupported = true;
      try {
        webglSupported = typeof global.mapboxgl.supported !== 'function' || global.mapboxgl.supported();
      } catch (err) {
        webglSupported = false;
      }

      if (!webglSupported) {
        this.showFatal(
          'WebGL no disponible',
          'El navegador no puede inicializar WebGL. Habilita la aceleración por hardware o usa un navegador actualizado.'
        );
        return;
      }

      this.initMap();
    }

    /**
     * Pide el token público al proxy del servidor con un timeout corto. Un
     * fallo (despliegue estático, red) se degrada sin romper la app: el mapa
     * mostrará el aviso de token ausente.
     */
    async fetchServerToken() {
      try {
        const controller = new global.AbortController();
        const timer = global.setTimeout(() => controller.abort(), 3000);
        const response = await global.fetch('/api/mapbox-token', {
          cache: 'no-store',
          signal: controller.signal
        });
        global.clearTimeout(timer);
        if (!response.ok) return null;

        const data = await response.json();
        const token = data && typeof data.token === 'string' ? data.token.trim() : '';
        return isUsablePublicToken(token) ? token : null;
      } catch (err) {
        return null;
      }
    }

    // -------------------------------------------------------------------------
    // Token y estado
    // -------------------------------------------------------------------------

    resolveToken() {
      const params = new URLSearchParams(global.location.search);
      const fromQuery = params.get('mapbox_token') || params.get('mapboxToken');
      if (isUsablePublicToken(fromQuery)) {
        try {
          global.localStorage.setItem('coopaanp_mapbox_token', fromQuery.trim());
        } catch (err) {
          /* localStorage puede estar bloqueado */
        }
        return fromQuery.trim();
      }

      let fromStorage = null;
      try {
        fromStorage = global.localStorage.getItem('coopaanp_mapbox_token');
      } catch (err) {
        fromStorage = null;
      }

      const meta = document.querySelector('meta[name="mapbox-access-token"]');
      const fromMeta = meta ? meta.getAttribute('content') : '';
      if (isUsablePublicToken(fromMeta)) return fromMeta.trim();

      if (isUsablePublicToken(global.MAPBOX_ACCESS_TOKEN)) {
        return global.MAPBOX_ACCESS_TOKEN.trim();
      }

      if (isUsablePublicToken(fromStorage)) return fromStorage.trim();

      return null;
    }

    showFatal(title, htmlMessage) {
      this.setStatus('error', title, htmlMessage, { raw: true, persistent: true });
      console.warn('[COOPAANP Map] ' + title);
    }

    setStatus(kind, title, message, options) {
      const opts = options || {};
      const el = this.statusEl || document.getElementById('map-status');
      if (!el) return;

      this.statusEl = el;
      global.clearTimeout(this.statusTimer);

      const icons = { loading: '⏳', ok: '✅', warning: '⚠️', error: '⛔' };
      const body = opts.raw ? message : escapeHtml(message);

      el.hidden = false;
      el.className = 'map-status map-status--' + kind;
      el.innerHTML =
        '<div class="map-status__icon">' +
        (opts.spinner ? '<span class="map-status__spinner" aria-hidden="true"></span>' : icons[kind] || 'ℹ️') +
        '</div>' +
        '<div class="map-status__copy"><strong>' +
        escapeHtml(title) +
        '</strong><span>' +
        body +
        '</span></div>' +
        (opts.retry
          ? '<button type="button" class="map-status__retry" data-map-retry>Reintentar</button>'
          : '');

      const retry = el.querySelector('[data-map-retry]');
      if (retry) {
        retry.addEventListener('click', () => this.refreshParcels());
      }

      if (opts.autoHide) {
        this.statusTimer = global.setTimeout(() => {
          if (el.classList.contains('map-status--' + kind)) el.hidden = true;
        }, opts.autoHide);
      }
    }

    bindTelemetry() {
      if (!global.telemetry || typeof global.telemetry.onChange !== 'function') return;
      const self = this;
      global.telemetry.onChange(function (state, node, weather) {
        if (weather && weather !== self.weatherPreset) {
          self.setWeatherPreset(weather);
        }
      });
    }

    bindImmersiveControl() {
      this.btnImmersive = document.getElementById('btn-immersive');
      if (!this.btnImmersive) return;

      this._onImmersiveClick = () => this.toggleImmersiveView();
      this.btnImmersive.addEventListener('click', this._onImmersiveClick);
      this.setImmersiveButtonState(false);
    }

    setImmersiveButtonState(active) {
      const button = this.btnImmersive || document.getElementById('btn-immersive');
      if (!button) return;

      this.btnImmersive = button;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.setAttribute('aria-label', active ? 'Volver al mapa 2D' : 'Activar vista inmersiva');
      button.title = active
        ? 'Volver al mapa 2D y liberar el relieve 3D'
        : 'Activar relieve 3D y texturas de alta resolución';

      const icon = button.querySelector('[data-immersive-icon]');
      const label = button.querySelector('[data-immersive-label]');
      if (icon) icon.textContent = active ? '✕' : '🚁';
      if (label) label.textContent = active ? 'Salir' : 'Inmersiva';
    }

    // -------------------------------------------------------------------------
    // Inicialización
    // -------------------------------------------------------------------------

    async prepare2DStyle() {
      if (this._style2DObject) return this._style2DObject;

      try {
        const url = STYLE_2D_API + '?access_token=' + encodeURIComponent(this.accessToken);
        const response = await fetch(url, { cache: 'force-cache' });
        if (!response.ok) throw new Error('HTTP ' + response.status);

        const style = await response.json();
        if (!style || !Array.isArray(style.layers)) {
          throw new Error('El estilo no contiene capas válidas.');
        }

        delete style.fog;
        this._style2DObject = style;
        return style;
      } catch (err) {
        console.warn('[COOPAANP Map] No se pudo preparar el estilo 2D sin niebla:', err.message);
        this._style2DObject = null;
        return null;
      }
    }

    async initMap() {
      global.mapboxgl.accessToken = this.accessToken;

      // Comprobación previa en el servidor: evita que el navegador reciba
      // decenas de 429 si Mapbox limitó temporalmente las teselas satelitales.
      // Si el endpoint no existe (sitio estático), se continúa normalmente.
      try {
        const controller = new global.AbortController();
        const timer = global.setTimeout(() => controller.abort(), 1800);
        const response = await global.fetch('/api/mapbox-satellite-status', {
          cache: 'no-store',
          signal: controller.signal
        });
        global.clearTimeout(timer);
        if (response.ok) {
          const status = await response.json();
          this._satelliteUnavailable = status && status.available === false;
        }
      } catch (err) {
        this._satelliteUnavailable = false;
      }

      // Si el preflight detectó el límite de Mapbox Satellite, las teselas de
      // ese source se redirigen a World Imagery antes del primer render. Así
      // se conserva el estilo híbrido (vías/etiquetas) y no se generan 429.
      const useSatelliteProxy = this._satelliteUnavailable;

      const mapOptions = {
        container: this.container,
        style: STYLE_IMMERSIVE,
        center: this.options.center,
        zoom: this.options.zoom,
        pitch: this.options.pitch || DEFAULT_PITCH,
        bearing: this.options.bearing || DEFAULT_BEARING,
        maxPitch: 85,
        antialias: true,
        attributionControl: !useSatelliteProxy
      };

      if (useSatelliteProxy) {
        mapOptions.transformRequest = (url) => {
          const match = String(url).match(/mapbox\.satellite\/(\d+)\/(\d+)\/(\d+)\.(?:webp|png|jpe?g)/i);
          if (!match) return { url };
          const z = match[1];
          const x = match[2];
          const y = match[3];
          return {
            url:
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' +
              z + '/' + y + '/' + x
          };
        };
      }

      this._satelliteProxyActive = useSatelliteProxy;
      this.map = new global.mapboxgl.Map(mapOptions);

      if (useSatelliteProxy) {
        this.map.addControl(
          new global.mapboxgl.AttributionControl({
            compact: false,
            customAttribution: 'Imagery © Esri, Maxar, Earthstar Geographics'
          }),
          'bottom-right'
        );
      }

      this.map.addControl(
        new global.mapboxgl.NavigationControl({ visualizePitch: true, showCompass: true }),
        'top-left'
      );
      this.map.addControl(new global.mapboxgl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-right');

      this.popup = new global.mapboxgl.Popup({
        className: 'coopaanp-popup',
        closeButton: true,
        closeOnClick: true,
        closeOnMove: false,
        focusAfterOpen: false,
        maxWidth: '340px',
        offset: 18
      });

      const onStyleReady = () => {
        if (!this.map) return;

        if (!this._sceneReady) {
          if (!this.map.isStyleLoaded()) return;
          this._sceneReady = true;
          this._loaded = true;
          global.clearTimeout(this.loadGuard);

          try {
            if (this._satelliteProxyActive) this.applySatelliteTone();
            this.onLoad();
          } catch (err) {
            console.error('[COOPAANP Map] Error al preparar el mapa:', err);
            this.setStatus(
              'error',
              'No se pudo preparar la escena 3D',
              'Revisa la consola del navegador. Detalle: ' + (err && err.message ? err.message : err),
              { persistent: true }
            );
          }
          return;
        }

        // Cambio de estilo posterior (2D <-> inmersiva): Mapbox elimina las
        // fuentes y capas personalizadas. No se debe condicionar a
        // isStyleLoaded(), que puede seguir devolviendo false dentro del
        // propio evento style.load.
        this.restoreCustomLayers();
      };

      // La escena se registra cuando el estilo está listo. El listener
      // 'style.load' también se encarga de los cambios de estilo posteriores.
      this.map.on('style.load', onStyleReady);
      this.map.once('load', onStyleReady);

      this.map.on('move', () => this.scheduleGpsUpdate());
      this.map.on('zoomend', () => {
        this.scheduleGpsUpdate();
        this.updatePoiCompactMode();
      });

      this.map.on('dragstart', () => {
        if (this.autoRotate) {
          this.stopAutoRotate();
          const button = document.getElementById('btn-autorotate');
          if (button) {
            button.classList.remove('active');
            button.setAttribute('aria-pressed', 'false');
            button.title = 'Activar rotación continua';
          }
        }
      });

      this.map.on('error', (event) => {
        const err = event && event.error;
        const rawMessage = err && err.message ? err.message : 'Error desconocido de Mapbox GL JS';
        const message = String(rawMessage).replace(/access_token=[^&\s]+/gi, 'access_token=***');
        const status = err && (err.status || err.statusCode);
        const errorUrl = (err && err.url) || (event && (event.url || event.sourceId)) || '';
        const satelliteFailure =
          /mapbox\.satellite/i.test(String(errorUrl)) ||
          /mapbox\.satellite/i.test(message) ||
          (event && event.sourceId === 'mapbox-satellite');

        if (status === 429 || /429|too many requests|rate limit/i.test(message)) {
          if (satelliteFailure) {
            this.enableSatelliteFallback('Mapbox Satellite 429');
          } else if (this._rateLimitWarnings < 2) {
            this._rateLimitWarnings += 1;
            console.warn('[COOPAANP Map] Límite temporal de teselas de Mapbox:', message);
          }
          return;
        }

        console.warn('[COOPAANP Map]', message);
        if (/access token|401|403|unauthorized|forbidden/i.test(message)) {
          this.setStatus(
            'error',
            'Token de Mapbox inválido o sin permisos',
            'Verifica que el token público <code>pk.</code> sea válido y tenga acceso a estilos y tiles. Detalle: ' +
              '<code>' +
              escapeHtml(message) +
              '</code>',
            { raw: true, persistent: true }
          );
        }
      });

      this.scheduleGpsUpdate();

      this.loadGuard = global.setTimeout(() => {
        if (!this._sceneReady) {
          this.setStatus(
            'warning',
            'El mapa está tardando en cargar',
            'Verifica la conexión, el token público de Mapbox y las restricciones de URL del token. La capa de parcelas se seguirá intentando cargar en segundo plano.',
            { persistent: true }
          );
        }
      }, 15000);
    }

    onLoad() {
      this.registerTerrain();
      this.applyWeatherPreset(this.weatherPreset);
      if (this._satelliteProxyActive) this.applySatelliteTone();

      this.registerParcelLayers();
      this.schedulePoiMarkers();
      this.bindParcelInteractions();
      this.applyModuleVisibility();
      this.syncModeButtons();
      this.scheduleGpsUpdate();

      // Carga diferida: las capas de datos sólo se solicitan cuando el módulo
      // correspondiente está activo.
      if (this.activeModule === 'parcels') {
        this.ensureParcels();
        this.ensureFincasLayers();
      }
      if (this.activeModule === 'telemetry') this.ensureSensorLayers();

      if (this._pendingSatelliteFallback) this.enableSatelliteFallback('style.load');

      this.setStatus(
        'ok',
        'Vista satelital 3D lista',
        'Relieve 3D de terreno activo con perspectiva montañosa.',
        { autoHide: 3200 }
      );
    }

    restoreCustomLayers() {
      if (!this.map) return;
      try {
        this._styleApplied = this._currentStyle;
        this.registerParcelLayers();
        if (this._currentStyle === STYLE_2D) {
          this.apply2DTone();
        }

        if (this.activeModule === 'parcels' || this._fincasGeoJSON) {
          this.ensureFincasLayers();
        }

        if (this.activeModule === 'telemetry' || this._sensorGeoJSON) {
          this.ensureSensorLayers();
        }

        if (this._currentStyle === STYLE_IMMERSIVE) {
          this.registerTerrain();
          this.applyWeatherPreset(this.weatherPreset);
          if (this._satelliteProxyActive) this.applySatelliteTone();
        }

        if (this._satelliteFallbackActive && this._currentStyle === STYLE_IMMERSIVE) {
          // El cambio de estilo eliminó la fuente ráster de respaldo.
          this._satelliteFallbackActive = false;
          this.enableSatelliteFallback('style.load', { notify: false });
        }

        if (this._currentStyle === STYLE_2D) this.reattachPoiMarkers();
        this.applyModuleVisibility();
        this.syncModeButtons();
        this.scheduleGpsUpdate();
      } catch (err) {
        console.warn('[COOPAANP Map] No se pudieron restaurar las capas:', err.message);
      }
    }

    apply2DTone() {
      if (!this.map || this._currentStyle !== STYLE_2D) return;

      // El estilo Outdoors trae niebla propia. En 2D se usa la variante sin
      // `fog` preparada en prepare2DStyle() para evitar el bug de Mapbox GL JS
      // 2.15 al consultar la opacidad de fog desde los marcadores HTML.
      try {
        if (this.map.getLayer('background')) {
          this.map.setPaintProperty('background', 'background-color', '#dcefe4');
        }
      } catch (err) {
        /* El ajuste de fondo es opcional. */
      }
    }

    // -------------------------------------------------------------------------
    // Terreno 3D, colina sombreada y cielo
    // -------------------------------------------------------------------------

    registerTerrain() {
      if (!this.map || this._currentStyle !== STYLE_IMMERSIVE) return;

      // Mapbox Terrain DEM nativo con respaldo abierto Terrarium (Mapzen/AWS)
      // para garantizar relieve 3D continuo en todo momento.
      const demSpec = () => {
        if (this.accessToken && this.accessToken.startsWith('pk.')) {
          return {
            type: 'raster-dem',
            url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
            tileSize: 512,
            maxzoom: 14
          };
        }
        return {
          type: 'raster-dem',
          tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
          encoding: 'terrarium',
          tileSize: 256,
          maxzoom: 15,
          attribution: 'Elevation &copy; Mapzen, AWS'
        };
      };

      if (!this.map.getSource('coopaanp-dem')) {
        this.map.addSource('coopaanp-dem', demSpec());
      }

      // Fuente independiente para el hillshade: Mapbox no permite compartir
      // una misma fuente raster-dem entre el terreno y la capa hillshade.
      if (!this.map.getSource('coopaanp-dem-hillshade')) {
        this.map.addSource('coopaanp-dem-hillshade', demSpec());
      }

      try {
        this.map.setTerrain({ source: 'coopaanp-dem', exaggeration: 1.25 });
      } catch (err) {
        console.warn('[COOPAANP Map] setTerrain no disponible:', err.message);
      }

      // Luz natural blanca del sol alto para un entorno diurno y brillante.
      try {
        this.map.setLight({
          anchor: 'viewport',
          color: '#ffffff',
          intensity: 0.85,
          position: [1, 90, 45]
        });
      } catch (err) {
        console.warn('[COOPAANP Map] setLight no disponible:', err.message);
      }

      // Fondo claro mientras llegan las teselas: evita el aspecto nocturno
      // si el proveedor de imágenes responde con límites temporales.
      try {
        if (this.map.getLayer('background')) {
          this.map.setPaintProperty('background', 'background-color', '#dcefe4');
        }
      } catch (err) {
        /* La capa de fondo es opcional. */
      }

      const styleLayers = (this.map.getStyle() && this.map.getStyle().layers) || [];
      const firstSymbol = styleLayers.find((layer) => layer.type === 'symbol');
      const beforeId = firstSymbol ? firstSymbol.id : undefined;

      try {
        if (!this.map.getLayer('coopaanp-hillshade')) {
          this.map.addLayer(
            {
              id: 'coopaanp-hillshade',
              type: 'hillshade',
              source: 'coopaanp-dem-hillshade',
              paint: {
                'hillshade-exaggeration': 0.28,
                'hillshade-shadow-color': 'rgba(15, 23, 42, 0.24)',
                'hillshade-highlight-color': 'rgba(255, 255, 255, 0.18)',
                'hillshade-accent-color': 'rgba(120, 180, 110, 0.18)'
              }
            },
            beforeId
          );
        }
      } catch (err) {
        console.warn('[COOPAANP Map] Hillshade no disponible:', err.message);
      }

      try {
        if (!this.map.getLayer('coopaanp-sky')) {
          this.map.addLayer({
            id: 'coopaanp-sky',
            type: 'sky',
            paint: {
              'sky-type': 'atmosphere',
              // Mapbox GL JS admite 0–100. 100 es el máximo diurno válido
              // (el valor 154 solicitado excede el límite del estilo).
              'sky-atmosphere-sun': [0, 90],
              'sky-atmosphere-sun-intensity': 100,
              'sky-atmosphere-color': '#a3dcff',
              'sky-atmosphere-halo-color': 'rgba(255, 255, 255, 0.65)'
            }
          });
        }
      } catch (err) {
        console.warn('[COOPAANP Map] Cielo atmosférico no disponible:', err.message);
      }

      try {
        this.map.setFog({
          color: 'rgba(216, 242, 255, 0.7)',
          'high-color': '#a3dcff',
          'space-color': '#e1f5fe',
          'horizon-blend': 0.15,
          'star-intensity': 0
        });
      } catch (err) {
        console.warn('[COOPAANP Map] setFog no disponible:', err.message);
      }

      this._terrainActive = true;
    }

    /**
     * Elimina el relieve, el hillshade y la atmósfera. Se llama al volver al
     * modo 2D para liberar memoria de GPU y evitar que el terreno siga
     * deformando la cámara en el estilo vectorial ligero.
     */
    deactivateTerrain() {
      if (!this.map) return;
      this._terrainActive = false;

      // Los marcadores HTML consultan la niebla en cada frame. Si se modifica
      // el estado de fog durante el desmontaje, Mapbox GL JS 2.15 lanza una
      // excepción interna; se desacoplan hasta que el estilo 2D esté listo.
      this.detachPoiMarkers();

      try {
        if (this.map.getLayer('coopaanp-sky')) this.map.removeLayer('coopaanp-sky');
      } catch (err) {
        /* la capa pudo desaparecer con el estilo */
      }

      try {
        if (this.map.getLayer('coopaanp-hillshade')) this.map.removeLayer('coopaanp-hillshade');
      } catch (err) {
        /* idem */
      }

      try {
        this.map.setTerrain(null);
      } catch (err) {
        /* setTerrain puede no existir en navegadores sin WebGL2 */
      }

      try {
        // Los marcadores HTML se han desacoplado arriba; el estilo 2D no
        // contiene fog, por lo que esta limpieza no dispara el bug interno.
        this.map.setFog(null);
      } catch (err) {
        /* setFog puede no existir en versiones antiguas */
      }

      ['coopaanp-dem-hillshade', 'coopaanp-dem'].forEach((id) => {
        try {
          if (this.map.getSource(id)) this.map.removeSource(id);
        } catch (err) {
          /* la fuente puede estar en uso por una capa aún visible */
        }
      });
    }

    // Realce suave de la imagen satelital: levanta las sombras de los bosques
    // sin perder el relieve ni el contraste natural de las laderas.
    applySatelliteTone() {
      if (!this.map || !this._satelliteProxyActive) return;
      const layers = ((this.map.getStyle() && this.map.getStyle().layers) || []).filter(
        (layer) => layer.source === 'mapbox-satellite'
      );

      layers.forEach((layer) => {
        try {
          this.map.setPaintProperty(layer.id, 'raster-brightness-min', 0.07);
          this.map.setPaintProperty(layer.id, 'raster-brightness-max', 0.98);
          this.map.setPaintProperty(layer.id, 'raster-contrast', -0.07);
          this.map.setPaintProperty(layer.id, 'raster-saturation', 0.08);
        } catch (err) {
          /* El ajuste de tono es opcional. */
        }
      });
    }

    // Respaldo diurno si Mapbox Satellite agota o limita su cuota de teselas.
    // Mantiene el estilo híbrido (vías y etiquetas Mapbox) y sustituye solo la
    // imagen ráster por World Imagery de Esri, que no requiere token.
    enableSatelliteFallback(reason, options) {
      const opts = options || {};
      if (!this.map || this._satelliteFallbackActive) return;
      if (!this.map.isStyleLoaded()) {
        this._pendingSatelliteFallback = true;
        return;
      }

      const style = this.map.getStyle() || {};
      const satelliteLayers = (style.layers || []).filter((layer) => layer.source === 'mapbox-satellite');

      try {
        if (!this.map.getSource('coopaanp-satellite-fallback')) {
          this.map.addSource('coopaanp-satellite-fallback', {
            type: 'raster',
            tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
            tileSize: 256,
            maxzoom: 19,
            attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
          });
        }

        if (!this.map.getLayer('coopaanp-satellite-fallback')) {
          this.map.addLayer(
            {
              id: 'coopaanp-satellite-fallback',
              type: 'raster',
              source: 'coopaanp-satellite-fallback',
              paint: {
                'raster-opacity': 1,
                'raster-fade-duration': 250,
                'raster-contrast': 0.06,
                'raster-saturation': 0.08
              }
            },
            satelliteLayers.length ? satelliteLayers[0].id : undefined
          );
        }

        // Ocultar la capa satelital de Mapbox detiene la avalancha de 429.
        satelliteLayers.forEach((layer) => {
          if (this.map.getLayer(layer.id)) {
            this.map.setLayoutProperty(layer.id, 'visibility', 'none');
          }
        });
      } catch (err) {
        console.warn('[COOPAANP Map] No se pudo activar la imagen satelital alternativa:', err.message);
        return;
      }

      this._satelliteFallbackActive = true;
      this._pendingSatelliteFallback = false;
      console.info('[COOPAANP Map] Imagen satelital diurna alternativa activa (' + reason + ').');
      if (opts.notify !== false) {
        this.setStatus(
          'warning',
          'Imagen satelital diurna disponible',
          'Mapbox limitó temporalmente sus teselas satelitales; se muestra World Imagery con las vías y etiquetas de Mapbox.',
          { autoHide: 5200 }
        );
      }
    }

    // -------------------------------------------------------------------------
    // Capas GeoJSON de parcelas (PostGIS)
    // -------------------------------------------------------------------------

    registerParcelLayers() {
      if (!this.map) return;

      // El estilo se reemplaza al entrar/salir de la vista inmersiva, por lo
      // que las fuentes y capas deben poder registrarse de nuevo sin duplicar.
      if (!this.map.getSource('parcelas')) {
        this.map.addSource('parcelas', {
          type: 'geojson',
          data: EMPTY_FEATURE_COLLECTION,
          promoteId: 'plot_gln'
        });
      }

      if (this._parcelsGeoJSON) this.setParcelData(this._parcelsGeoJSON);

      if (!this.map.getLayer('parcelas-fill')) {
        this.map.addLayer({
          id: 'parcelas-fill',
          type: 'fill',
          source: 'parcelas',
          layout: { visibility: this.activeModule === 'parcels' ? 'visible' : 'none' },
          paint: {
            'fill-color': '#00ff88',
            'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.55, 0.34]
          }
        });
      }

      if (!this.map.getLayer('parcelas-outline')) {
        this.map.addLayer({
          id: 'parcelas-outline',
          type: 'line',
          source: 'parcelas',
          paint: {
            'line-color': '#00ff88',
            'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 3.6, 2.4],
            'line-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 1, 0.95]
          },
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
            visibility: this.activeModule === 'parcels' ? 'visible' : 'none'
          }
        });
      }
    }

    setParcelData(geojson) {
      if (!this.map || !geojson) return false;
      const source = this.map.getSource('parcelas');
      if (!source) return false;
      source.setData(geojson);
      this.parcelsLoaded = true;
      return true;
    }

    // -------------------------------------------------------------------------
    // Carga diferida y visibilidad por módulo
    // -------------------------------------------------------------------------

    /**
     * Activa el módulo visible en el menú izquierdo y solicita sólo los datos
     * que ese módulo necesita. Devuelve una promesa para que la UI pueda
     * mantener el skeleton hasta que las capas estén listas.
     */
    setActiveModule(moduleId) {
      this.activeModule = moduleId || 'overview';
      if (!this.map) return Promise.resolve(false);

      const pending = [];
      if (this.activeModule === 'parcels') {
        pending.push(this.ensureParcels());
        pending.push(this.ensureFincasLayers());
      }
      if (this.activeModule === 'telemetry') {
        pending.push(this.ensureSensorLayers());
      }

      this.applyModuleVisibility();

      if (!pending.length) return Promise.resolve(true);
      return Promise.all(pending).then(() => {
        this.applyModuleVisibility();
        return true;
      });
    }

    ensureParcels() {
      if (this._parcelsGeoJSON) {
        this.setParcelData(this._parcelsGeoJSON);
        return Promise.resolve(this._parcelsGeoJSON);
      }
      if (this._parcelsPromise) return this._parcelsPromise;

      this._parcelsPromise = this.loadParcels().then((geojson) => {
        this._parcelsPromise = null;
        if (geojson) this.applyModuleVisibility();
        return geojson;
      }).catch((err) => {
        this._parcelsPromise = null;
        throw err;
      });

      return this._parcelsPromise;
    }

    applyModuleVisibility() {
      if (!this.map) return;
      const isParcels = this.activeModule === 'parcels';
      const isTelemetry = this.activeModule === 'telemetry';
      const isOverview = this.activeModule === 'overview';

      // Capas de polígonos GeoJSON de parcelas (solo en módulo 'parcels')
      ['parcelas-fill', 'parcelas-outline'].forEach((id) => {
        if (!this.map.getLayer(id)) return;
        try {
          this.map.setLayoutProperty(id, 'visibility', isParcels ? 'visible' : 'none');
        } catch (err) {
          /* La capa puede estar siendo reemplazada por un cambio de estilo. */
        }
      });

      // Capas de fincas con clustering nativo (solo en módulo 'parcels')
      ['fincas-clusters', 'fincas-cluster-count', 'fincas-points', 'fincas-labels'].forEach((id) => {
        if (!this.map.getLayer(id)) return;
        try {
          this.map.setLayoutProperty(id, 'visibility', isParcels ? 'visible' : 'none');
        } catch (err) {
          /* Capa en transición */
        }
      });

      // Capas de sensores IoT con clustering nativo (solo en módulo 'telemetry')
      ['iot-clusters', 'iot-cluster-count', 'iot-points'].forEach((id) => {
        if (!this.map.getLayer(id)) return;
        try {
          this.map.setLayoutProperty(id, 'visibility', isTelemetry ? 'visible' : 'none');
        } catch (err) {
          /* idem */
        }
      });

      // Marcadores HTML de puntos de interés: renderizados bajo demanda solo en 'overview'
      this.setPoiVisibility(isOverview);
    }

    setPoiVisibility(visible) {
      this.markers.forEach((entry) => {
        const element = entry.marker && entry.marker.getElement();
        if (!element) return;
        element.classList.toggle('is-hidden', !visible);
        element.setAttribute('aria-hidden', visible ? 'false' : 'true');
      });
      this._poisVisible = visible;
    }

    detachPoiMarkers() {
      if (this._poisReattachTimer) {
        global.clearTimeout(this._poisReattachTimer);
        this._poisReattachTimer = null;
      }
      if (this._poisDetached) return;
      this.markers.forEach((entry) => {
        if (entry.marker) entry.marker.remove();
      });
      this._poisDetached = true;
    }

    reattachPoiMarkers() {
      if (!this.map || !this._poisDetached || this._poisReattachTimer) return;

      const mapAtSchedule = this.map;
      this._poisReattachTimer = global.setTimeout(() => {
        this._poisReattachTimer = null;
        if (!this.map || this.map !== mapAtSchedule || !this._poisDetached) return;

        this.markers.forEach((entry) => {
          if (entry.marker) entry.marker.addTo(this.map);
        });
        this._poisDetached = false;
        this.applyModuleVisibility();
      }, 360);
    }

    // -------------------------------------------------------------------------
    // Fincas y Parcelas: clustering nativo de Mapbox
    // -------------------------------------------------------------------------

    buildFincasGeoJSON() {
      if (this._fincasGeoJSON) return this._fincasGeoJSON;

      const parcels = global.SURROUNDING_PARCELS || [];
      const features = [];

      parcels.forEach((p, idx) => {
        if (!p || !p.coords) return;
        const lng = num(p.coords.lng, null);
        const lat = num(p.coords.lat, null);
        if (lng === null || lat === null) return;

        features.push({
          type: 'Feature',
          id: p.id || ('finca-' + (idx + 1)),
          geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          properties: {
            id: p.id,
            name: p.name || 'Finca COOPAANP',
            producer: p.producer || 'Socio Productor',
            producerRole: p.producerRole || '',
            areaHa: p.areaHa || 0,
            altitude: p.altitude || '2,150 msnm',
            color: p.color || '#10b981',
            gln: p.gln || '',
            variety: (p.crops && p.crops[0] && p.crops[0].name) || 'Café Especial',
            target: (p.harvestForecast && p.harvestForecast.qualityTarget) || 'SCA 86+ pts'
          }
        });
      });

      this._fincasGeoJSON = {
        type: 'FeatureCollection',
        features: features
      };
      return this._fincasGeoJSON;
    }

    ensureFincasLayers() {
      if (!this.map) return Promise.resolve(false);

      const data = this.buildFincasGeoJSON();

      if (!this.map.getSource('fincas-markers')) {
        this.map.addSource('fincas-markers', {
          type: 'geojson',
          data: data,
          cluster: true,
          clusterMaxZoom: 14,
          clusterRadius: 50,
          promoteId: 'id'
        });
      } else {
        this.map.getSource('fincas-markers').setData(data);
      }

      if (!this.map.getLayer('fincas-clusters')) {
        this.map.addLayer({
          id: 'fincas-clusters',
          type: 'circle',
          source: 'fincas-markers',
          filter: ['has', 'point_count'],
          layout: { visibility: this.activeModule === 'parcels' ? 'visible' : 'none' },
          paint: {
            'circle-color': [
              'step',
              ['get', 'point_count'],
              '#10b981',
              3,
              '#059669',
              5,
              '#047857'
            ],
            'circle-radius': ['step', ['get', 'point_count'], 17, 3, 21, 5, 26],
            'circle-opacity': 0.95,
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#ffffff',
            'circle-stroke-opacity': 0.92
          }
        });
      }

      if (!this.map.getLayer('fincas-cluster-count')) {
        this.map.addLayer({
          id: 'fincas-cluster-count',
          type: 'symbol',
          source: 'fincas-markers',
          filter: ['has', 'point_count'],
          layout: {
            visibility: this.activeModule === 'parcels' ? 'visible' : 'none',
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
            'text-size': 11
          },
          paint: {
            'text-color': '#ffffff'
          }
        });
      }

      if (!this.map.getLayer('fincas-points')) {
        this.map.addLayer({
          id: 'fincas-points',
          type: 'circle',
          source: 'fincas-markers',
          filter: ['!', ['has', 'point_count']],
          layout: { visibility: this.activeModule === 'parcels' ? 'visible' : 'none' },
          paint: {
            'circle-color': ['coalesce', ['get', 'color'], '#10b981'],
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 6, 16, 10],
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 0.95
          }
        });
      }

      if (!this.map.getLayer('fincas-labels')) {
        this.map.addLayer({
          id: 'fincas-labels',
          type: 'symbol',
          source: 'fincas-markers',
          filter: ['!', ['has', 'point_count']],
          layout: {
            visibility: this.activeModule === 'parcels' ? 'visible' : 'none',
            'text-field': ['get', 'name'],
            'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Regular'],
            'text-size': 11,
            'text-offset': [0, 1.4],
            'text-anchor': 'top'
          },
          paint: {
            'text-color': '#f8fafc',
            'text-halo-color': 'rgba(6, 17, 12, 0.92)',
            'text-halo-width': 2
          }
        });
      }

      this.bindFincasInteractions();
      this.applyModuleVisibility();
      return Promise.resolve(true);
    }

    bindFincasInteractions() {
      if (!this.map || this._fincasBound) return;
      this._fincasBound = true;

      const clusterLayers = ['fincas-clusters', 'fincas-cluster-count'];

      clusterLayers.forEach((layerId) => {
        this.map.on('click', layerId, (event) => {
          const feature = event.features && event.features[0];
          if (!feature) return;
          const source = this.map.getSource('fincas-markers');
          if (!source || typeof source.getClusterExpansionZoom !== 'function') return;
          const clusterId = feature.properties.cluster_id;
          source
            .getClusterExpansionZoom(clusterId)
            .then((zoom) => {
              this.map.easeTo({
                center: feature.geometry.coordinates,
                zoom: Math.min(zoom, 18),
                duration: 700
              });
            })
            .catch(() => {
              this.map.easeTo({ center: feature.geometry.coordinates, zoom: 16, duration: 700 });
            });
        });

        this.map.on('mouseenter', layerId, () => {
          this.map.getCanvas().style.cursor = 'pointer';
        });
        this.map.on('mouseleave', layerId, () => {
          this.map.getCanvas().style.cursor = '';
        });
      });

      this.map.on('click', 'fincas-points', (event) => {
        const feature = event.features && event.features[0];
        if (!feature) return;
        const parcelId = feature.properties && feature.properties.id;
        if (typeof global.openParcelModalById === 'function' && parcelId) {
          global.openParcelModalById(parcelId);
        } else {
          this.openParcelPopup(feature, event.lngLat);
        }
      });

      this.map.on('mouseenter', 'fincas-points', () => {
        this.map.getCanvas().style.cursor = 'pointer';
      });
      this.map.on('mouseleave', 'fincas-points', () => {
        this.map.getCanvas().style.cursor = '';
      });
    }

    // -------------------------------------------------------------------------
    // Sensores IoT: clustering nativo de Mapbox
    // -------------------------------------------------------------------------

    buildSensorGeoJSON() {
      if (this._sensorGeoJSON) return this._sensorGeoJSON;

      const anchors = (global.POINTS_OF_INTEREST || [])
        .map((poi) => poi && poi.coords)
        .filter((coords) => coords && Number.isFinite(Number(coords.lng)) && Number.isFinite(Number(coords.lat)));

      if (!anchors.length) anchors.push({ lng: DEFAULT_CENTER[0], lat: DEFAULT_CENTER[1] });

      const varieties = ['Geisha', 'Bourbon', 'Caturra', 'Typica', 'Pache', 'Catimor'];
      const features = [];

      for (let i = 0; i < 24; i += 1) {
        const anchor = anchors[i % anchors.length];
        // Distribución determinista en espiral: evita Math.random para que el
        // clustering sea reproducible entre recargas y capturas.
        const angle = (i * 137.508 * Math.PI) / 180;
        const radius = 0.00042 + (i % 5) * 0.00023;
        const lng = Number(anchor.lng) + Math.cos(angle) * radius;
        const lat = Number(anchor.lat) + Math.sin(angle) * radius * 0.72;
        const battery = Math.max(12, 98 - (i % 7) * 9);
        const humidity = Math.round((58 + (i % 9) * 2.4) * 10) / 10;
        const temperature = Math.round((17.5 + (i % 6) * 1.1) * 10) / 10;
        const node = String(i + 1).padStart(2, '0');

        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [lng, lat] },
          properties: {
            id: 'IOT-' + node,
            name: 'Nodo LoRaWAN ' + node,
            plot: 'Parcela Shilcaya ' + String((i % 6) + 1).padStart(2, '0'),
            variety: varieties[i % varieties.length],
            temperature: temperature,
            humidity: humidity,
            battery: battery,
            status: battery > 45 ? 'online' : 'mantenimiento'
          }
        });
      }

      this._sensorGeoJSON = { type: 'FeatureCollection', features: features };
      return this._sensorGeoJSON;
    }

    ensureSensorLayers() {
      if (!this.map) return Promise.resolve(false);

      const data = this.buildSensorGeoJSON();

      if (!this.map.getSource('iot-sensors')) {
        this.map.addSource('iot-sensors', {
          type: 'geojson',
          data: data,
          cluster: true,
          clusterMaxZoom: 15,
          clusterRadius: 54,
          promoteId: 'id'
        });
      } else {
        this.map.getSource('iot-sensors').setData(data);
      }

      if (!this.map.getLayer('iot-clusters')) {
        this.map.addLayer({
          id: 'iot-clusters',
          type: 'circle',
          source: 'iot-sensors',
          filter: ['has', 'point_count'],
          layout: { visibility: this.activeModule === 'telemetry' ? 'visible' : 'none' },
          paint: {
            'circle-color': [
              'step',
              ['get', 'point_count'],
              '#34d399',
              5,
              '#fbbf24',
              10,
              '#d4a373'
            ],
            'circle-radius': ['step', ['get', 'point_count'], 15, 5, 19, 10, 24],
            'circle-opacity': 0.92,
            'circle-stroke-width': 2,
            'circle-stroke-color': 'rgba(6, 24, 18, 0.85)',
            'circle-stroke-opacity': 0.75
          }
        });
      }

      if (!this.map.getLayer('iot-cluster-count')) {
        this.map.addLayer({
          id: 'iot-cluster-count',
          type: 'symbol',
          source: 'iot-sensors',
          filter: ['has', 'point_count'],
          layout: {
            visibility: this.activeModule === 'telemetry' ? 'visible' : 'none',
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
            'text-size': 11
          },
          paint: {
            'text-color': '#052e1b'
          }
        });
      }

      if (!this.map.getLayer('iot-points')) {
        this.map.addLayer({
          id: 'iot-points',
          type: 'circle',
          source: 'iot-sensors',
          filter: ['!', ['has', 'point_count']],
          layout: { visibility: this.activeModule === 'telemetry' ? 'visible' : 'none' },
          paint: {
            'circle-color': [
              'match',
              ['get', 'status'],
              'online',
              '#34d399',
              'mantenimiento',
              '#fbbf24',
              '#94a3b8'
            ],
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 5, 16, 8],
            'circle-stroke-width': 2,
            'circle-stroke-color': 'rgba(255, 255, 255, 0.9)',
            'circle-opacity': 0.95
          }
        });
      }

      this.bindSensorInteractions();
      this.applyModuleVisibility();
      return Promise.resolve(true);
    }

    bindSensorInteractions() {
      if (!this.map || this._sensorsBound) return;
      this._sensorsBound = true;

      const clusterLayers = ['iot-clusters', 'iot-cluster-count'];

      clusterLayers.forEach((layerId) => {
        this.map.on('click', layerId, (event) => {
          const feature = event.features && event.features[0];
          if (!feature) return;
          const source = this.map.getSource('iot-sensors');
          if (!source || typeof source.getClusterExpansionZoom !== 'function') return;
          const clusterId = feature.properties.cluster_id;
          source
            .getClusterExpansionZoom(clusterId)
            .then((zoom) => {
              this.map.easeTo({
                center: feature.geometry.coordinates,
                zoom: Math.min(zoom, 18),
                duration: 700
              });
            })
            .catch(() => {
              this.map.easeTo({ center: feature.geometry.coordinates, zoom: 16, duration: 700 });
            });
        });

        this.map.on('mouseenter', layerId, () => {
          this.map.getCanvas().style.cursor = 'pointer';
        });
        this.map.on('mouseleave', layerId, () => {
          this.map.getCanvas().style.cursor = '';
        });
      });

      this.map.on('click', 'iot-points', (event) => {
        const feature = event.features && event.features[0];
        if (feature) this.openSensorPopup(feature, event.lngLat);
      });

      this.map.on('mouseenter', 'iot-points', () => {
        this.map.getCanvas().style.cursor = 'pointer';
      });
      this.map.on('mouseleave', 'iot-points', () => {
        this.map.getCanvas().style.cursor = '';
      });
    }

    openSensorPopup(feature, lngLat) {
      if (!this.popup || !this.map || !feature) return;
      const props = feature.properties || {};
      const battery = Number(props.battery);
      const batteryTone = battery > 60 ? '#34d399' : battery > 35 ? '#fbbf24' : '#f87171';
      const coordinates = lngLat || (feature.geometry && feature.geometry.coordinates);

      const html =
        '<div class="map-popup map-popup--sensor">' +
        '<div class="map-popup__head">' +
        '<span class="map-popup__kicker">Telemetría IoT · LoRaWAN 915 MHz</span>' +
        '<h3>📡 ' + escapeHtml(props.name || 'Nodo sensor') + '</h3>' +
        '<span class="map-popup__badge">' + escapeHtml(props.status || 'online') + '</span>' +
        '</div>' +
        '<div class="map-popup__body">' +
        '<p class="map-popup__summary">' + escapeHtml(props.plot || 'Parcela COOPAANP') +
        ' · Variedad ' + escapeHtml(props.variety || 's/d') + '</p>' +
        '<div class="map-popup__grid">' +
        '<div><span>Humedad relativa</span><strong>' + escapeHtml(String(props.humidity || '—')) + ' %</strong></div>' +
        '<div><span>Temperatura</span><strong>' + escapeHtml(String(props.temperature || '—')) + ' °C</strong></div>' +
        '<div><span>Batería</span><strong style="color:' + batteryTone + '">' + escapeHtml(String(props.battery || '—')) + ' %</strong></div>' +
        '<div><span>Nodo</span><strong>' + escapeHtml(props.id || '—') + '</strong></div>' +
        '</div>' +
        '<p class="map-popup__note">Lectura simulada del gemelo digital · cifrado AES-128.</p>' +
        '</div>' +
        '</div>';

      this.popup
        .setOffset(14)
        .setLngLat(coordinates)
        .setHTML(html)
        .addTo(this.map);
    }

    bindParcelInteractions() {
      this.map.on('mousemove', 'parcelas-fill', (event) => {
        if (!event.features || !event.features.length) return;
        const id = event.features[0].id;

        if (this.hoveredParcelId !== null && this.hoveredParcelId !== id) {
          this.map.setFeatureState({ source: 'parcelas', id: this.hoveredParcelId }, { hover: false });
        }

        this.hoveredParcelId = id;
        this.map.setFeatureState({ source: 'parcelas', id: id }, { hover: true });
        this.map.getCanvas().style.cursor = 'pointer';
      });

      this.map.on('mouseleave', 'parcelas-fill', () => {
        if (this.hoveredParcelId !== null) {
          this.map.setFeatureState({ source: 'parcelas', id: this.hoveredParcelId }, { hover: false });
          this.hoveredParcelId = null;
        }
        this.map.getCanvas().style.cursor = '';
      });

      this.map.on('click', 'parcelas-fill', (event) => {
        if (!event.features || !event.features.length) return;
        this.openParcelPopup(event.features[0], event.lngLat);
      });
    }

    buildParcelsFallbackGeoJSON() {
      const parcels = global.SURROUNDING_PARCELS || [];
      const features = parcels.map((p, index) => {
        const rawPolygon = p.polygon || [];
        // Coordinates in GeoJSON: [longitude, latitude]
        const ring = rawPolygon.map((pt) => [num(pt[1], 0), num(pt[0], 0)]);
        if (ring.length > 0) {
          const first = ring[0];
          const last = ring[ring.length - 1];
          if (first[0] !== last[0] || first[1] !== last[1]) {
            ring.push([first[0], first[1]]);
          }
        }
        return {
          type: 'Feature',
          id: p.gln || ('PARCEL-' + (index + 1)),
          geometry: {
            type: 'Polygon',
            coordinates: [ring]
          },
          properties: {
            id: p.id,
            plot_name: p.name,
            plot_gln: p.gln,
            producer_name: p.producer,
            producer_role: p.producerRole,
            altitude_masl: parseInt(p.altitude, 10) || 2150,
            total_area_ha: p.areaHa || 3.0,
            coffee_area_ha: Math.round(((p.areaHa || 3.0) * 0.72) * 10) / 10,
            conservation_area_ha: Math.round(((p.areaHa || 3.0) * 0.28) * 10) / 10,
            eudr_compliance_status: 'CERO_DEFORESTACION_VERIFICADA',
            color: p.color || '#10b981'
          }
        };
      });

      return {
        type: 'FeatureCollection',
        features: features
      };
    }

    async loadParcels() {
      if (!this.map || !this.map.getSource('parcelas')) return null;

      this.setStatus('loading', 'Sincronizando parcelas desde PostGIS…', 'Consultando coopaanp_trace.farm_plots', {
        spinner: true
      });

      try {
        const response = await fetch(PARCELS_ENDPOINT, {
          method: 'GET',
          headers: { Accept: 'application/geo+json, application/json' },
          cache: 'no-store'
        });

        if (!response.ok) {
          let detail = 'HTTP ' + response.status;
          try {
            const payload = await response.json();
            detail = payload.error || payload.hint || detail;
          } catch (err) {
            /* respuesta no JSON */
          }
          throw new Error(detail);
        }

        const geojson = await response.json();
        if (!geojson || geojson.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
          throw new Error('La respuesta del endpoint no es una FeatureCollection válida.');
        }

        const count = geojson.features.length;
        if (count === 0) {
          // Si PostGIS respondió vacío, usamos el catálogo local verificado
          const fallback = this.buildParcelsFallbackGeoJSON();
          this._parcelsGeoJSON = fallback;
          this.setParcelData(fallback);
          this.setStatus(
            'ok',
            '6 parcelas georreferenciadas (Caché local)',
            'Polígonos y fincas de Shilcaya & Pacaipampa listos.',
            { autoHide: 3200 }
          );
        } else {
          this._parcelsGeoJSON = geojson;
          this.setParcelData(geojson);
          this.setStatus(
            'ok',
            count + ' parcela' + (count === 1 ? '' : 's') + ' cargada' + (count === 1 ? '' : 's'),
            'Polígonos PostGIS sincronizados. Haz clic en una parcela para ver su ficha.',
            { autoHide: 3200 }
          );
        }

        document.dispatchEvent(new CustomEvent('coopaanp:parcelas-cargadas', { detail: this._parcelsGeoJSON }));
        return this._parcelsGeoJSON;
      } catch (err) {
        console.warn('[COOPAANP Map] PostGIS no disponible (' + (err && err.message ? err.message : err) + '). Usando parcelas locales.');
        const fallback = this.buildParcelsFallbackGeoJSON();
        this._parcelsGeoJSON = fallback;
        this.setParcelData(fallback);

        this.setStatus(
          'ok',
          '6 parcelas georreferenciadas (Modo local)',
          'Parcelas de Shilcaya & Pacaipampa listas.',
          { autoHide: 3200 }
        );

        document.dispatchEvent(new CustomEvent('coopaanp:parcelas-cargadas', { detail: fallback }));
        return fallback;
      }
    }

    // -------------------------------------------------------------------------
    // POI y popups
    // -------------------------------------------------------------------------

    registerPoiMarkers() {
      if (!this.map || this.markers.size > 0) return;
      const pois = global.POINTS_OF_INTEREST || [];

      pois.forEach((poi) => {
        if (!poi || !poi.coords) return;
        const lng = num(poi.coords.lng, null);
        const lat = num(poi.coords.lat, null);
        if (lng === null || lat === null) return;

        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'map-poi';
        el.style.setProperty('--poi-color', poi.color || '#10b981');
        el.setAttribute('aria-label', (poi.name || 'Punto de interés') + ' — abrir ficha');
        el.title = poi.name || 'Punto de interés';
        el.innerHTML =
          '<span class="map-poi__pulse" aria-hidden="true"></span>' +
          '<span class="map-poi__icon" aria-hidden="true">' +
          escapeHtml(poi.icon || '📍') +
          '</span>' +
          '<span class="map-poi__label">' +
          escapeHtml(POI_SHORT_LABELS[poi.id] || poi.name || 'POI') +
          '</span>';

        el.addEventListener('click', (event) => {
          event.stopPropagation();
          this.openPoiPopup(poi);
        });

        const marker = new global.mapboxgl.Marker({ element: el, anchor: 'bottom' }).setLngLat([lng, lat]);
        if (!this._poisDetached) marker.addTo(this.map);

        this.markers.set(poi.id, { marker: marker, poi: poi });
      });

      this.updatePoiCompactMode();
    }

    schedulePoiMarkers() {
      if (!this.map || this._poiMarkersScheduled || this.markers.size > 0) return;
      this._poiMarkersScheduled = true;

      const create = () => {
        if (!this.map) return;
        global.setTimeout(() => {
          if (!this.map || this.markers.size > 0) return;
          this.registerPoiMarkers();
          this.applyModuleVisibility();
        }, 250);
      };

      try {
        if (typeof this.map.loaded === 'function' && this.map.loaded()) {
          create();
        } else {
          this.map.once('idle', create);
        }
      } catch (err) {
        create();
      }
    }

    updatePoiCompactMode() {
      if (!this.map || !this.container) return;
      this.container.classList.toggle('map-pois-compact', this.map.getZoom() < 15.15);
    }

    openPoiById(poiId) {
      const entry = this.markers.get(poiId);
      if (!entry || !this.map) return false;

      this.cancelImmersiveMode();
      const lngLat = entry.marker.getLngLat();
      this.map.flyTo({
        center: [lngLat.lng, lngLat.lat],
        zoom: Math.max(this.map.getZoom(), 16),
        pitch: this.styleMode === 'immersive' ? 58 : 0,
        bearing: this.map.getBearing(),
        duration: 1400,
        essential: true
      });

      this.openPoiPopup(entry.poi);
      return true;
    }

    openPoiPopup(poi) {
      if (!this.popup || !this.map || !poi || !poi.coords) return;

      const lotLink = this.buildPoiDigitalLink(poi);
      const photo = poi.photos && poi.photos.length > 0 ? poi.photos[0] : null;
      const photoHtml = photo
        ? '<div class="map-popup__photo"><img src="' +
          escapeHtml(photo.src || '') +
          '" alt="' +
          escapeHtml(photo.title || poi.name || '') +
          '" loading="lazy"></div>'
        : '';

      const panoImage = typeof poi.panoImage === 'string' ? poi.panoImage.trim() : '';
      const hasPanoImage = panoImage.length > 0 && panoImage !== 'null';
      const panoButtonHtml = hasPanoImage
        ? '<button type="button" class="map-popup__btn map-popup__btn--360 btn-inmersivo" data-pano="' +
          escapeHtml(panoImage) +
          '">👁️ Ver en 360°</button>'
        : '';

      const html =
        '<div class="map-popup">' +
        '<div class="map-popup__head">' +
        '<span class="map-popup__kicker">Punto de interés · ' +
        escapeHtml(poi.altitude || 'Pacaipampa') +
        '</span>' +
        '<h3>' +
        escapeHtml(poi.icon || '📍') +
        ' ' +
        escapeHtml(poi.name || 'POI') +
        '</h3>' +
        (poi.badge ? '<span class="map-popup__badge">' + escapeHtml(poi.badge) + '</span>' : '') +
        '</div>' +
        '<div class="map-popup__body">' +
        photoHtml +
        '<p class="map-popup__summary">' +
        escapeHtml(poi.summary || '') +
        '</p>' +
        '<div class="map-popup__links">' +
        '<a class="map-popup__link map-popup__link--gs1" href="' +
        escapeHtml(lotLink) +
        '" target="_blank" rel="noopener noreferrer">🔗 GS1 2D Digital Link · lote</a>' +
        '</div>' +
        '<p class="map-popup__note">Enlace de simulación GS1 Digital Link / EPCIS 2.0.</p>' +
        '</div>' +
        '<div class="map-popup__actions">' +
        panoButtonHtml +
        '<button type="button" class="map-popup__btn" data-open-poi="' +
        escapeHtml(poi.id) +
        '">Ver ficha técnica completa</button>' +
        '</div>' +
        '</div>';

      this.popup.setOffset(0).setLngLat([poi.coords.lng, poi.coords.lat]).setHTML(html).addTo(this.map);

      const popupEl = this.popup.getElement();
      if (popupEl) {
        const button = popupEl.querySelector('[data-open-poi]');
        if (button) {
          button.addEventListener('click', () => {
            const id = button.getAttribute('data-open-poi');
            const entry = this.markers.get(id);
            this.popup.remove();
            if (entry && typeof global.openPoiModal === 'function') {
              global.openPoiModal(entry.poi);
            }
          });
        }
      }
    }

    openParcelPopup(feature, lngLat) {
      if (!this.popup || !this.map) return;

      const props = (feature && feature.properties) || {};
      const coordinates =
        lngLat ||
        (feature && feature.geometry && feature.geometry.type === 'Point'
          ? feature.geometry.coordinates
          : feature && feature.geometry && feature.geometry.type === 'Polygon'
          ? feature.geometry.coordinates[0][0]
          : this.map.getCenter());

      const gln = String(props.plot_gln || '');
      const glnLink = /^\d{13}$/.test(gln) ? GS1_LOCATION_BASE + '/414/' + gln : '';
      const lotLink = this.getLotDigitalLink();
      const lotNumber = (global.batchDossier && global.batchDossier.lotNumber) || 'LOT-2026-PAC-SHIL-088';

      const eudr = props.eudr_compliance_status
        ? String(props.eudr_compliance_status).replace(/_/g, ' ')
        : 'EUDR sin estado';

      const html =
        '<div class="map-popup">' +
        '<div class="map-popup__head">' +
        '<span class="map-popup__kicker">Parcela COOPAANP · GLN ' +
        escapeHtml(gln || 's/d') +
        '</span>' +
        '<h3>' +
        escapeHtml(props.plot_name || 'Parcela georreferenciada') +
        '</h3>' +
        '<span class="map-popup__badge">' +
        escapeHtml(eudr) +
        '</span>' +
        '</div>' +
        '<div class="map-popup__body">' +
        '<p class="map-popup__summary">Productor: <strong>' +
        escapeHtml(props.producer_name || 'Socio COOPAANP') +
        '</strong></p>' +
        '<div class="map-popup__grid">' +
        '<div><span>Altitud</span><strong>' +
        formatNumber(props.altitude_masl, 0) +
        ' m s.n.m.</strong></div>' +
        '<div><span>Área total</span><strong>' +
        formatNumber(props.total_area_ha, 2) +
        ' ha</strong></div>' +
        '<div><span>Café</span><strong>' +
        formatNumber(props.coffee_area_ha, 2) +
        ' ha</strong></div>' +
        '<div><span>Conservación</span><strong>' +
        formatNumber(props.conservation_area_ha, 2) +
        ' ha</strong></div>' +
        '</div>' +
        '<div class="map-popup__links">' +
        (glnLink
          ? '<a class="map-popup__link map-popup__link--gs1" href="' +
            escapeHtml(glnLink) +
            '" target="_blank" rel="noopener noreferrer">🔗 GS1 Digital Link · ubicación GLN</a>'
          : '') +
        '<a class="map-popup__link" href="' +
        escapeHtml(lotLink) +
        '" target="_blank" rel="noopener noreferrer">🧾 Dossier Digital Link · ' +
        escapeHtml(lotNumber) +
        '</a>' +
        '</div>' +
        '<p class="map-popup__note">Simulación GS1 2D Digital Link · Coordenadas WGS84 / PostGIS.</p>' +
        '</div>' +
        '</div>';

      this.popup.setOffset(18).setLngLat(coordinates instanceof Array ? coordinates : [coordinates.lng, coordinates.lat]).setHTML(html).addTo(this.map);
    }

    getLotDigitalLink() {
      const dossier = global.batchDossier;
      if (dossier && typeof dossier.digitalLinkUri === 'string' && dossier.digitalLinkUri) {
        return dossier.digitalLinkUri;
      }
      return FALLBACK_LOT_LINK;
    }

    buildPoiDigitalLink(poi) {
      const base = this.getLotDigitalLink();
      try {
        const url = new URL(base);
        url.searchParams.set('poi', poi.id || 'poi');
        return url.toString();
      } catch (err) {
        return base;
      }
    }

    // -------------------------------------------------------------------------
    // Clima, cámara y HUD
    // -------------------------------------------------------------------------

    setWeatherPreset(preset) {
      this.weatherPreset = WEATHER_PRESETS[preset] ? preset : 'sunny';
      if (!this.map || !this.map.isStyleLoaded()) return;
      this.applyWeatherPreset(this.weatherPreset);
    }

    applyWeatherPreset(preset) {
      if (!this.map || !this._terrainActive) return;
      if (!this.map.getSource('coopaanp-dem')) return;
      const config = WEATHER_PRESETS[preset] || WEATHER_PRESETS.mist;

      try {
        if (this.map.getLayer('coopaanp-sky')) {
          // El estilo de Mapbox limita la intensidad solar a 0–100.
          const sunIntensity = Math.max(0, Math.min(Number(config.sunIntensity) || 0, 100));
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-color', config.skyColor);
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-halo-color', config.haloColor);
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-sun', config.sun);
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-sun-intensity', sunIntensity);
        }
        this.map.setFog(config.fog);
        this.map.setTerrain({ source: 'coopaanp-dem', exaggeration: config.exaggeration });
      } catch (err) {
        console.warn('[COOPAANP Map] No se pudo aplicar el clima:', err.message);
      }
    }

    // -------------------------------------------------------------------------
    // Conmutación de estilo: 2D ligero <-> vista inmersiva
    // -------------------------------------------------------------------------

    switchStyle(mode) {
      const nextMode = mode === 'immersive' ? 'immersive' : '2d';
      const targetStyle = nextMode === 'immersive' ? STYLE_IMMERSIVE : STYLE_2D;
      this.styleMode = nextMode;
      this._currentStyle = targetStyle;

      if (!this.map) return Promise.resolve(false);

      const applyTarget = async () => {
        if (!this.map) return false;

        // Una petición posterior (por ejemplo, salir mientras se carga la
        // vista inmersiva) invalida ésta.
        if (this._currentStyle !== targetStyle) {
          this.syncModeButtons();
          return false;
        }

        if (this._styleApplied === targetStyle) {
          this.syncModeButtons();
          return true;
        }

        if (nextMode === '2d' && !this._style2DObject) {
          await this.prepare2DStyle();
        }

        return new Promise((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            global.clearTimeout(timer);
            this._styleApplied = targetStyle;
            this.syncModeButtons();
            resolve(true);
          };

          const timer = global.setTimeout(finish, 7000);
          const stylePayload =
            nextMode === '2d' && this._style2DObject ? this._style2DObject : targetStyle;

          try {
            this.map.once('style.load', finish);
            this.map.setStyle(stylePayload, { diff: false });
          } catch (err) {
            console.warn('[COOPAANP Map] No se pudo cambiar el estilo:', err.message);
            finish();
          }
        });
      };

      // Serializa los cambios de estilo para evitar parpadeos y carreras si el
      // usuario pulsa 2D e Inmersiva en rápida sucesión.
      const chained = (this._stylePromise || Promise.resolve()).then(applyTarget, applyTarget);
      this._stylePromise = chained;
      chained.then(() => {
        if (this._stylePromise === chained) this._stylePromise = null;
      });

      return chained;
    }

    syncModeButtons() {
      const button2d = document.getElementById('btn-2d');
      const is2d = this.styleMode === '2d' || this.isTopView;

      if (button2d) {
        button2d.classList.toggle('active', is2d);
        button2d.setAttribute('aria-pressed', String(is2d));
      }

      this.setImmersiveButtonState(this.isImmersive);

      const toolbar = document.getElementById('map-toolbar');
      if (toolbar) toolbar.dataset.mode = this.isImmersive ? 'immersive' : this.styleMode;
    }

    async set2DView() {
      if (!this.map) return false;

      // Si ya está en modo 2D, conmutar de vuelta a vista satelital 3D
      if (this.styleMode === '2d' || this.isTopView) {
        return this.resetView();
      }

      const wasImmersive = this.isImmersive;
      this.cancelImmersiveMode();
      this.deactivateTerrain();
      this.isTopView = true;

      await this.switchStyle('2d');

      if (!this.map) return false;
      this.reattachPoiMarkers();
      this.map.easeTo({
        center: wasImmersive ? this.options.center : this.map.getCenter(),
        zoom: wasImmersive ? this.options.zoom : this.map.getZoom(),
        pitch: 0,
        bearing: 0,
        duration: wasImmersive ? 1500 : 900,
        essential: true
      });

      this.syncModeButtons();
      this.setStatus(
        'ok',
        'Mapa 2D topográfico',
        'Relieve y texturas satelitales desactivados.',
        { autoHide: 2600 }
      );
      return true;
    }

    setTopView() {
      // Compatibilidad con la API anterior.
      return this.set2DView();
    }

    async resetView() {
      if (!this.map) return false;

      this.cancelImmersiveMode();
      this.isTopView = false;

      if (this._currentStyle !== STYLE_IMMERSIVE) {
        await this.switchStyle('immersive');
        if (!this.map) return false;
        this.registerTerrain();
        this.applyWeatherPreset(this.weatherPreset);
        if (this._satelliteProxyActive) this.applySatelliteTone();
      }

      this.reattachPoiMarkers();
      this.map.easeTo({
        center: this.options.center,
        zoom: this.options.zoom,
        pitch: this.options.pitch || DEFAULT_PITCH,
        bearing: this.options.bearing || DEFAULT_BEARING,
        duration: 1500,
        essential: true
      });

      this.syncModeButtons();
      this.setStatus(
        'ok',
        'Vista satelital 3D restablecida',
        'Relieve 3D y perspectiva montañosa activos.',
        { autoHide: 3200 }
      );
      return true;
    }

    // -------------------------------------------------------------------------
    // Sobrevuelo inmersivo (primera persona)
    // -------------------------------------------------------------------------

    async enterImmersiveView() {
      if (!this.map || this.isImmersive) return false;

      this.isImmersive = true;
      this.isTopView = false;
      this.setImmersiveButtonState(true);
      this.syncModeButtons();

      if (this.autoRotate) {
        this.stopAutoRotate();
        const autorotateButton = document.getElementById('btn-autorotate');
        if (autorotateButton) {
          autorotateButton.classList.remove('active');
          autorotateButton.setAttribute('aria-pressed', 'false');
        }
      }

      this.stopImmersiveRotation();
      this.stopImmersiveReturn();
      this.detachPoiMarkers();

      this.setStatus(
        'loading',
        'Activando Vista Inmersiva…',
        'Cargando relieve 3D, hillshade y texturas satelitales de alta resolución.',
        { spinner: true }
      );

      try {
        await this.switchStyle('immersive');

        // El usuario pudo volver a 2D mientras cargaba el estilo.
        if (!this.map || !this.isImmersive || this._currentStyle !== STYLE_IMMERSIVE) {
          return false;
        }

        this.registerTerrain();
        this.applyWeatherPreset(this.weatherPreset);
        this.applyModuleVisibility();
        this.reattachPoiMarkers();

        this.setStatus(
          'ok',
          'Vista inmersiva activa',
          'Relieve 3D y satélite de alta resolución habilitados. Arrastra para mirar alrededor.',
          { autoHide: 3200 }
        );

        const flyToken = ++this.immersiveFlyToken;
        const startBearing = this.map.getBearing();
        this.map.stop();

        // Mapbox recorta el zoom cuando la cámara estándar queda por debajo del
        // terreno a pitch alto. El flyTo hace el descenso y, a mitad de vuelo, la
        // FreeCamera API toma el control para posar la cámara a 20 m del DEM sin
        // que el terreno la empuje de vuelta a la vista aérea.
        this.map.flyTo({
          center: IMMERSIVE_CENTER,
          zoom: IMMERSIVE_ZOOM,
          pitch: IMMERSIVE_PITCH,
          bearing: startBearing,
          duration: IMMERSIVE_DESCENT_MS,
          curve: 1.35,
          essential: true
        });

        this.startImmersiveLanding(flyToken, startBearing);
        return true;
      } catch (err) {
        console.warn('[COOPAANP Map] No se pudo entrar en la vista inmersiva:', err);
        this.isImmersive = false;
        this.syncModeButtons();
        this.setStatus(
          'error',
          'No se pudo activar la vista inmersiva',
          'El estilo satelital o el relieve 3D no están disponibles en este momento.',
          { autoHide: 5200 }
        );
        return false;
      }
    }

    getImmersiveGroundElevation() {
      if (!this.map || typeof this.map.queryTerrainElevation !== 'function') {
        return IMMERSIVE_GROUND_FALLBACK;
      }

      try {
        const elevation = this.map.queryTerrainElevation(IMMERSIVE_CENTER);
        return Number.isFinite(elevation) ? elevation : IMMERSIVE_GROUND_FALLBACK;
      } catch (err) {
        return IMMERSIVE_GROUND_FALLBACK;
      }
    }

    startImmersiveLanding(flyToken, bearing) {
      if (!this.map) return;

      const startedAt = performance.now();
      const landingAt = startedAt + IMMERSIVE_DESCENT_MS * IMMERSIVE_LANDING_RATIO;
      const landingDuration = Math.max(IMMERSIVE_DESCENT_MS * (1 - IMMERSIVE_LANDING_RATIO), 600);
      let landingPose = null;
      let landingStartedAt = 0;
      let landingPitch = IMMERSIVE_PITCH;
      let landingBearing = bearing;

      const step = (now) => {
        if (!this.isImmersive || !this.map || this.immersiveFlyToken !== flyToken) {
          this.immersiveFrame = null;
          return;
        }

        if (!landingPose) {
          if (now < landingAt) {
            this.immersiveFrame = global.requestAnimationFrame(step);
            return;
          }

          this.map.stop();
          landingPose = this.map.getFreeCameraOptions();
          landingPitch = this.map.getPitch();
          landingBearing = this.map.getBearing();
          landingStartedAt = now;
        }

        const progress = Math.min(Math.max((now - landingStartedAt) / landingDuration, 0), 1);
        const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        const startPosition = landingPose.position;
        const startLngLat = startPosition.toLngLat();
        const startAltitude = startPosition.toAltitude();
        const targetAltitude = this.getImmersiveGroundElevation() + IMMERSIVE_EYE_HEIGHT;
        const lng = startLngLat.lng + (IMMERSIVE_CENTER[0] - startLngLat.lng) * eased;
        const lat = startLngLat.lat + (IMMERSIVE_CENTER[1] - startLngLat.lat) * eased;
        const altitude = startAltitude + (targetAltitude - startAltitude) * eased;

        const camera = this.map.getFreeCameraOptions();
        camera.position = global.mapboxgl.MercatorCoordinate.fromLngLat([lng, lat], altitude);
        camera.setPitchBearing(
          landingPitch + (IMMERSIVE_PITCH - landingPitch) * eased,
          landingBearing
        );
        this.map.setFreeCameraOptions(camera);

        if (progress < 1) {
          this.immersiveFrame = global.requestAnimationFrame(step);
          return;
        }

        this.immersiveFrame = null;
        this.immersiveBearing = landingBearing;
        this.startImmersiveRotation();
      };

      this.immersiveFrame = global.requestAnimationFrame(step);
    }

    async exitImmersiveView() {
      if (!this.map || !this.isImmersive) return false;

      this.cancelImmersiveMode();
      this.map.stop();
      this.stopImmersiveReturn();
      this.isTopView = true;
      this.deactivateTerrain();

      this.setStatus(
        'loading',
        'Volviendo al mapa 2D…',
        'Liberando el relieve 3D y las texturas de alta resolución.',
        { spinner: true }
      );

      await this.switchStyle('2d');
      if (!this.map) return false;

      this.reattachPoiMarkers();
      this.map.easeTo({
        center: this.options.center,
        zoom: this.options.zoom,
        pitch: 0,
        bearing: 0,
        duration: 1500,
        essential: true
      });

      this.syncModeButtons();
      this.setStatus(
        'ok',
        'Mapa 2D ligero',
        'Relieve y texturas de alta resolución desactivados.',
        { autoHide: 2600 }
      );
      return true;
    }

    startImmersiveReturn(token) {
      if (!this.map) return;

      const startedAt = performance.now();
      const startCamera = this.map.getFreeCameraOptions();
      const startLngLat = startCamera.position.toLngLat();
      const startAltitude = startCamera.position.toAltitude();
      const startPitch = this.map.getPitch();
      const startBearing = this.map.getBearing();
      const targetAltitude = Math.max(
        startAltitude,
        this.getImmersiveGroundElevation() + IMMERSIVE_RETURN_CLEARANCE
      );
      const ascentDuration = Math.min(IMMERSIVE_RETURN_ASCENT_MS, IMMERSIVE_RETURN_MS);
      const flightDuration = Math.max(IMMERSIVE_RETURN_MS - ascentDuration, 800);

      const step = (now) => {
        if (!this.map || this.immersiveReturnToken !== token) {
          this.immersiveReturnFrame = null;
          return;
        }

        const progress = Math.min(Math.max((now - startedAt) / ascentDuration, 0), 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const altitude = startAltitude + (targetAltitude - startAltitude) * eased;

        const camera = this.map.getFreeCameraOptions();
        camera.position = global.mapboxgl.MercatorCoordinate.fromLngLat(
          [startLngLat.lng, startLngLat.lat],
          altitude
        );
        camera.setPitchBearing(
          startPitch + (IMMERSIVE_RETURN_PITCH - startPitch) * eased,
          startBearing
        );
        this.map.setFreeCameraOptions(camera);

        if (progress < 1) {
          this.immersiveReturnFrame = global.requestAnimationFrame(step);
          return;
        }

        this.immersiveReturnFrame = null;
        if (this.immersiveReturnToken !== token) return;

        this.map.flyTo({
          center: this.options.center,
          zoom: IMMERSIVE_RETURN_ZOOM,
          pitch: IMMERSIVE_RETURN_PITCH,
          bearing: this.options.bearing,
          duration: flightDuration,
          curve: 1.35,
          essential: true
        });
      };

      this.immersiveReturnFrame = global.requestAnimationFrame(step);
    }

    toggleImmersiveView() {
      return this.isImmersive ? this.exitImmersiveView() : this.enterImmersiveView();
    }

    startImmersiveRotation() {
      if (!this.map || !this.isImmersive) return;

      this.stopImmersiveRotation();
      let lastTimestamp = null;
      this.immersiveBearing = this.map.getBearing();

      const rotate = (timestamp) => {
        if (!this.isImmersive || !this.map) {
          this.immersiveFrame = null;
          return;
        }

        if (lastTimestamp === null) lastTimestamp = timestamp;
        const elapsed = Math.min(timestamp - lastTimestamp, 120);
        lastTimestamp = timestamp;
        this.immersiveBearing = (this.immersiveBearing + elapsed * IMMERSIVE_ROTATION_DEG_PER_MS) % 360;

        // setPitchBearing gira la mirada manteniendo fija la posición de la
        // cámara; setBearing orbitaría alrededor del centro del mapa.
        const camera = this.map.getFreeCameraOptions();
        camera.setPitchBearing(IMMERSIVE_PITCH, this.immersiveBearing);
        this.map.setFreeCameraOptions(camera);
        this.immersiveFrame = global.requestAnimationFrame(rotate);
      };

      this.immersiveFrame = global.requestAnimationFrame(rotate);
    }

    stopImmersiveRotation() {
      if (this.immersiveFrame !== null) {
        global.cancelAnimationFrame(this.immersiveFrame);
        this.immersiveFrame = null;
      }
    }

    stopImmersiveReturn() {
      this.immersiveReturnToken += 1;
      if (this.immersiveReturnFrame !== null) {
        global.cancelAnimationFrame(this.immersiveReturnFrame);
        this.immersiveReturnFrame = null;
      }
    }

    cancelImmersiveMode() {
      const wasActive = this.isImmersive;
      this.isImmersive = false;
      this.immersiveFlyToken += 1;
      this.stopImmersiveRotation();
      this.stopImmersiveReturn();
      if (wasActive) this.setImmersiveButtonState(false);
      return wasActive;
    }

    toggleAutoRotate() {
      if (!this.map) return false;
      if (this.isImmersive) {
        this.exitImmersiveView();
        return false;
      }
      if (this.immersiveReturnFrame !== null) return false;
      if (this.autoRotate) {
        this.stopAutoRotate();
      } else {
        this.startAutoRotate();
      }
      return this.autoRotate;
    }

    startAutoRotate() {
      if (!this.map || this.autoRotate) return;
      this.autoRotate = true;
      this.autoRotateTimer = global.setInterval(() => {
        if (!this.map) return;
        this.map.setBearing((this.map.getBearing() + 0.28) % 360);
      }, 70);
    }

    stopAutoRotate() {
      this.autoRotate = false;
      if (this.autoRotateTimer) {
        global.clearInterval(this.autoRotateTimer);
        this.autoRotateTimer = null;
      }
    }

    scheduleGpsUpdate() {
      if (this.gpsFrame) return;
      this.gpsFrame = global.requestAnimationFrame(() => {
        this.gpsFrame = null;
        this.updateGpsHud();
      });
    }

    updateGpsHud() {
      if (!this.map || !this.gpsEl) return;

      const center = this.map.getCenter();
      let elevation = 2150;

      try {
        if (typeof this.map.queryTerrainElevation === 'function') {
          const terrainElevation = this.map.queryTerrainElevation(center);
          if (Number.isFinite(terrainElevation)) elevation = Math.round(terrainElevation);
        }
      } catch (err) {
        /* el terreno puede no estar listo */
      }

      const lat = Math.abs(center.lat).toFixed(5) + '° ' + (center.lat < 0 ? 'S' : 'N');
      const lng = Math.abs(center.lng).toFixed(5) + '° ' + (center.lng < 0 ? 'W' : 'E');

      this.gpsEl.innerHTML =
        '📍 Centro: <strong>' +
        lat +
        ', ' +
        lng +
        '</strong> • ' +
        (this._terrainActive ? 'Elevación 3D' : 'Altitud') +
        ': <strong>' +
        elevation.toLocaleString('es-PE') +
        ' m.s.n.m.</strong> • Zoom <strong>' +
        this.map.getZoom().toFixed(1) +
        '</strong> • Pitch <strong>' +
        Math.round(this.map.getPitch()) +
        '°</strong>';
    }

    // -------------------------------------------------------------------------
    // API pública adicional
    // -------------------------------------------------------------------------

    flyTo(lng, lat, zoom, pitch) {
      if (!this.map) return false;
      this.cancelImmersiveMode();
      this.map.flyTo({
        center: [lng, lat],
        zoom: zoom !== undefined ? zoom : Math.max(this.map.getZoom(), 15),
        pitch: pitch !== undefined ? pitch : this.styleMode === 'immersive' ? this.options.pitch : 0,
        duration: 1600,
        essential: true
      });
      return true;
    }

    refreshParcels() {
      this._parcelsGeoJSON = null;
      this._parcelsPromise = null;
      return this.ensureParcels();
    }

    destroy() {
      this.stopAutoRotate();
      this.cancelImmersiveMode();
      close360Viewer();
      global.clearTimeout(this.statusTimer);
      global.clearTimeout(this.loadGuard);
      if (this.btnImmersive && this._onImmersiveClick) {
        this.btnImmersive.removeEventListener('click', this._onImmersiveClick);
      }
      this.markers.forEach((entry) => {
        if (entry.marker) entry.marker.remove();
      });
      this.markers.clear();
      this._fincasBound = false;
      this._fincasGeoJSON = null;
      if (this.popup) this.popup.remove();
      if (this.map) this.map.remove();
      this.map = null;
    }
  }

  global.CoopaanpMap = CoopaanpMap;
})(window);
