/**
 * ============================================================================
 * Motor Cartográfico 3D y Gemelo Digital - COOPAANP
 * ============================================================================
 * Proyecto Piloto APEC CTI 207 2023A / GS1 Perú
 *
 * Sustituye el antiguo motor Canvas 2D (dem-3d.js) por Mapbox GL JS v2:
 *   - Estilo oscuro oficial mapbox://styles/mapbox/dark-v11
 *   - Terreno 3D real (raster-dem) + capa sky + hillshade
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

(function (global) {
  'use strict';

  const DEFAULT_CENTER = [-79.7194, -4.9518];
  const DEFAULT_ZOOM = 14.6;
  const DEFAULT_PITCH = 65;
  const DEFAULT_BEARING = -18;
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
      skyColor: 'rgba(148, 163, 184, 0.55)',
      haloColor: 'rgba(203, 213, 225, 0.35)',
      sun: [35, 12],
      sunIntensity: 4,
      fog: {
        color: 'rgba(100, 116, 139, 0.55)',
        'high-color': 'rgba(30, 41, 59, 0.65)',
        'space-color': 'rgba(8, 14, 11, 1)',
        'horizon-blend': 0.2,
        'star-intensity': 0
      },
      exaggeration: 1.3
    },
    sunny: {
      skyColor: 'rgba(56, 189, 248, 0.45)',
      haloColor: 'rgba(253, 224, 71, 0.45)',
      sun: [160, 55],
      sunIntensity: 10,
      fog: {
        color: 'rgba(125, 211, 252, 0.22)',
        'high-color': 'rgba(14, 116, 144, 0.35)',
        'space-color': 'rgba(7, 20, 26, 1)',
        'horizon-blend': 0.12,
        'star-intensity': 0
      },
      exaggeration: 1.2
    },
    rain: {
      skyColor: 'rgba(71, 85, 105, 0.6)',
      haloColor: 'rgba(148, 163, 184, 0.28)',
      sun: [280, 8],
      sunIntensity: 2,
      fog: {
        color: 'rgba(51, 65, 85, 0.65)',
        'high-color': 'rgba(15, 23, 42, 0.75)',
        'space-color': 'rgba(5, 10, 9, 1)',
        'horizon-blend': 0.24,
        'star-intensity': 0
      },
      exaggeration: 1.35
    },
    night: {
      skyColor: 'rgba(15, 23, 42, 0.85)',
      haloColor: 'rgba(56, 189, 248, 0.25)',
      sun: [210, -8],
      sunIntensity: 0.6,
      fog: {
        color: 'rgba(15, 23, 42, 0.8)',
        'high-color': 'rgba(2, 6, 23, 0.9)',
        'space-color': 'rgba(2, 6, 10, 1)',
        'horizon-blend': 0.3,
        'star-intensity': 0.35
      },
      exaggeration: 1.25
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
      this.weatherPreset = (global.telemetry && global.telemetry.weatherPreset) || 'mist';
      this.autoRotate = false;
      this.autoRotateTimer = null;
      this.isTopView = false;
      this.hoveredParcelId = null;
      this.gpsFrame = null;
      this.statusTimer = null;
      this.loadGuard = null;
      this._loaded = false;

      if (!this.container) {
        console.error('[COOPAANP Map] No existe el contenedor #' + this.containerId);
        return;
      }

      this.bindTelemetry();
      this.accessToken = this.resolveToken();

      if (!global.mapboxgl) {
        this.showFatal(
          'Mapbox GL JS no está disponible',
          'No se pudo cargar el CDN de Mapbox GL JS v2.15.0. Revisa la conexión a internet o los bloqueadores de scripts.'
        );
        return;
      }

      if (!this.accessToken) {
        this.showFatal(
          'Falta el token público de Mapbox',
          'Agrega <code>&lt;meta name="mapbox-access-token" content="pk.eyJ1..."></code> en <code>web/index.html</code> o abre la aplicación con <code>?mapbox_token=pk.eyJ1...</code>. ' +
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
        retry.addEventListener('click', () => this.loadParcels());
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

    // -------------------------------------------------------------------------
    // Inicialización
    // -------------------------------------------------------------------------

    initMap() {
      global.mapboxgl.accessToken = this.accessToken;

      this.map = new global.mapboxgl.Map({
        container: this.container,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: this.options.center,
        zoom: this.options.zoom,
        pitch: this.options.pitch,
        bearing: this.options.bearing,
        maxPitch: 85,
        antialias: true,
        attributionControl: true
      });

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

      this.map.on('load', () => {
        this._loaded = true;
        global.clearTimeout(this.loadGuard);
        try {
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
      });

      this.map.on('move', () => this.scheduleGpsUpdate());
      this.map.on('zoomend', () => {
        this.scheduleGpsUpdate();
        this.updatePoiCompactMode();
      });

      this.map.on('dragstart', () => {
        if (this.autoRotate) {
          this.stopAutoRotate();
          const button = document.getElementById('btn-autorotate');
          if (button) button.classList.remove('active');
        }
      });

      this.map.on('error', (event) => {
        const err = event && event.error;
        const message = err && err.message ? err.message : 'Error desconocido de Mapbox GL JS';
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
        if (!this._loaded) {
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
      this.registerParcelLayers();
      this.registerPoiMarkers();
      this.bindParcelInteractions();
      this.applyWeatherPreset(this.weatherPreset);
      this.scheduleGpsUpdate();
      this.loadParcels();
    }

    // -------------------------------------------------------------------------
    // Terreno 3D, colina sombreada y cielo
    // -------------------------------------------------------------------------

    registerTerrain() {
      this.map.addSource('coopaanp-dem', {
        type: 'raster-dem',
        url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
        tileSize: 512,
        maxzoom: 14
      });

      // Fuente independiente para el hillshade: Mapbox no permite compartir
      // una misma fuente raster-dem entre el terreno y la capa hillshade.
      this.map.addSource('coopaanp-dem-hillshade', {
        type: 'raster-dem',
        url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
        tileSize: 512,
        maxzoom: 14
      });

      this.map.setTerrain({ source: 'coopaanp-dem', exaggeration: 1.25 });

      const styleLayers = (this.map.getStyle() && this.map.getStyle().layers) || [];
      const firstSymbol = styleLayers.find((layer) => layer.type === 'symbol');
      const beforeId = firstSymbol ? firstSymbol.id : undefined;

      this.map.addLayer(
        {
          id: 'coopaanp-hillshade',
          type: 'hillshade',
          source: 'coopaanp-dem-hillshade',
          paint: {
            'hillshade-exaggeration': 0.45,
            'hillshade-shadow-color': 'rgba(0, 0, 0, 0.65)',
            'hillshade-highlight-color': 'rgba(27, 99, 66, 0.45)',
            'hillshade-accent-color': 'rgba(16, 185, 129, 0.35)'
          }
        },
        beforeId
      );

      this.map.addLayer({
        id: 'coopaanp-sky',
        type: 'sky',
        paint: {
          'sky-type': 'atmosphere',
          'sky-atmosphere-sun': [35, 12],
          'sky-atmosphere-sun-intensity': 4,
          'sky-atmosphere-color': 'rgba(148, 163, 184, 0.55)',
          'sky-atmosphere-halo-color': 'rgba(203, 213, 225, 0.35)'
        }
      });

      try {
        this.map.setFog({
          color: 'rgba(100, 116, 139, 0.55)',
          'high-color': 'rgba(30, 41, 59, 0.65)',
          'space-color': 'rgba(8, 14, 11, 1)',
          'horizon-blend': 0.2,
          'star-intensity': 0
        });
      } catch (err) {
        console.warn('[COOPAANP Map] setFog no disponible:', err.message);
      }
    }

    // -------------------------------------------------------------------------
    // Capas GeoJSON de parcelas (PostGIS)
    // -------------------------------------------------------------------------

    registerParcelLayers() {
      this.map.addSource('parcelas', {
        type: 'geojson',
        data: EMPTY_FEATURE_COLLECTION,
        promoteId: 'plot_gln'
      });

      this.map.addLayer({
        id: 'parcelas-fill',
        type: 'fill',
        source: 'parcelas',
        paint: {
          'fill-color': '#00ff88',
          'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.55, 0.34]
        }
      });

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
          'line-cap': 'round'
        }
      });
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

        const source = this.map.getSource('parcelas');
        if (source) source.setData(geojson);
        this.parcelsLoaded = true;

        const count = geojson.features.length;
        if (count === 0) {
          this.setStatus(
            'warning',
            'Sin parcelas georreferenciadas',
            'La consulta PostGIS respondió correctamente pero no devolvió polígonos. Carga datos en <code>coopaanp_trace.farm_plots</code>.',
            { raw: true, persistent: true }
          );
        } else {
          this.setStatus(
            'ok',
            count + ' parcela' + (count === 1 ? '' : 's') + ' cargada' + (count === 1 ? '' : 's'),
            'Polígonos PostGIS sincronizados con el gemelo digital. Haz clic en una parcela para ver su ficha.',
            { autoHide: 3200 }
          );
        }

        document.dispatchEvent(new CustomEvent('coopaanp:parcelas-cargadas', { detail: geojson }));
        return geojson;
      } catch (err) {
        console.error('[COOPAANP Map] Error al cargar parcelas:', err);
        const source = this.map.getSource('parcelas');
        if (source) source.setData(EMPTY_FEATURE_COLLECTION);

        this.setStatus(
          'error',
          'No se pudieron cargar las parcelas',
          escapeHtml(err && err.message ? err.message : String(err)) +
            '. Verifica <code>DATABASE_URL</code>, que <code>pg</code> esté instalado y que la tabla <code>coopaanp_trace.farm_plots</code> tenga datos.',
          { raw: true, retry: true, persistent: true }
        );
        return null;
      }
    }

    // -------------------------------------------------------------------------
    // POI y popups
    // -------------------------------------------------------------------------

    registerPoiMarkers() {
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

        const marker = new global.mapboxgl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([lng, lat])
          .addTo(this.map);

        this.markers.set(poi.id, { marker: marker, poi: poi });
      });

      this.updatePoiCompactMode();
    }

    updatePoiCompactMode() {
      if (!this.map || !this.container) return;
      this.container.classList.toggle('map-pois-compact', this.map.getZoom() < 15.15);
    }

    openPoiById(poiId) {
      const entry = this.markers.get(poiId);
      if (!entry || !this.map) return false;

      const lngLat = entry.marker.getLngLat();
      this.map.flyTo({
        center: [lngLat.lng, lngLat.lat],
        zoom: Math.max(this.map.getZoom(), 16),
        pitch: 58,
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
        '<button type="button" class="map-popup__btn" data-open-poi="' +
        escapeHtml(poi.id) +
        '">Ver ficha técnica completa</button>' +
        '</div>' +
        '</div>';

      this.popup.setLngLat([poi.coords.lng, poi.coords.lat]).setHTML(html).addTo(this.map);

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
        (feature && feature.geometry && feature.geometry.type === 'Polygon'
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

      this.popup.setLngLat(coordinates instanceof Array ? coordinates : [coordinates.lng, coordinates.lat]).setHTML(html).addTo(this.map);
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
      this.weatherPreset = WEATHER_PRESETS[preset] ? preset : 'mist';
      if (!this.map || !this.map.isStyleLoaded()) return;
      this.applyWeatherPreset(this.weatherPreset);
    }

    applyWeatherPreset(preset) {
      if (!this.map) return;
      if (!this.map.getSource('coopaanp-dem')) return;
      const config = WEATHER_PRESETS[preset] || WEATHER_PRESETS.mist;

      try {
        if (this.map.getLayer('coopaanp-sky')) {
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-color', config.skyColor);
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-halo-color', config.haloColor);
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-sun', config.sun);
          this.map.setPaintProperty('coopaanp-sky', 'sky-atmosphere-sun-intensity', config.sunIntensity);
        }
        this.map.setFog(config.fog);
        this.map.setTerrain({ source: 'coopaanp-dem', exaggeration: config.exaggeration });
      } catch (err) {
        console.warn('[COOPAANP Map] No se pudo aplicar el clima:', err.message);
      }
    }

    setTopView() {
      if (!this.map) return false;
      this.isTopView = !this.isTopView;

      this.map.easeTo({
        pitch: this.isTopView ? 0 : this.options.pitch,
        bearing: this.isTopView ? 0 : this.options.bearing,
        duration: 1400,
        essential: true
      });

      const label = document.getElementById('txt-view-btn');
      if (label) label.textContent = this.isTopView ? 'Vista 3D' : 'Mapa 2D';
      return this.isTopView;
    }

    resetView() {
      if (!this.map) return false;
      this.isTopView = false;

      this.map.easeTo({
        center: this.options.center,
        zoom: this.options.zoom,
        pitch: this.options.pitch,
        bearing: this.options.bearing,
        duration: 1500,
        essential: true
      });

      const label = document.getElementById('txt-view-btn');
      if (label) label.textContent = 'Mapa 2D';
      return true;
    }

    toggleAutoRotate() {
      if (!this.map) return false;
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
        '</strong> • Elevación 3D: <strong>' +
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
      this.map.flyTo({
        center: [lng, lat],
        zoom: zoom !== undefined ? zoom : Math.max(this.map.getZoom(), 15),
        pitch: pitch !== undefined ? pitch : this.options.pitch,
        duration: 1600,
        essential: true
      });
      return true;
    }

    refreshParcels() {
      return this.loadParcels();
    }

    destroy() {
      this.stopAutoRotate();
      global.clearTimeout(this.statusTimer);
      global.clearTimeout(this.loadGuard);
      this.markers.forEach((entry) => {
        if (entry.marker) entry.marker.remove();
      });
      this.markers.clear();
      if (this.popup) this.popup.remove();
      if (this.map) this.map.remove();
      this.map = null;
    }
  }

  global.CoopaanpMap = CoopaanpMap;
})(window);
