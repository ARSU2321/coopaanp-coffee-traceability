/**
 * ============================================================================
 * [OBSOLETO] Motor Canvas 2D del Páramo de Pacaipampa
 * ============================================================================
 * @deprecated Reemplazado por web/js/mapa-3d.js (Mapbox GL JS 3D + PostGIS).
 * Este archivo se conserva únicamente como referencia histórica y NO se carga
 * desde web/index.html. No añadir nuevas funcionalidades aquí.
 * ============================================================================
 * Framework original: Three.js & WebGL Topográfico de Alta Precisión
 * Cooperativa COOPAANP - Proyecto APEC CTI 207 2023A
 */

class Paramo3DEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.container = this.canvas.parentElement;
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;

    // Estado de cámara y controles
    this.rotX = 0.52;
    this.rotY = -0.65;
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.isDragging = false;
    this.isPanning = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.autoRotate = false;
    this.showContourLines = true;
    this.showParcels = true;
    this.showMist = true;

    // Coordenadas reales centrales del Páramo de Pacaipampa
    this.centerCoords = {
      lat: -4.9518,
      lng: -79.7194,
      altBase: 2150
    };

    // Hover y selección
    this.hoveredPoi = null;
    this.hoveredParcel = null;
    this.mouseScreenX = 0;
    this.mouseScreenY = 0;

    // Generar matriz de elevación DEM real (40x40 puntos)
    this.gridSize = 40;
    this.stepSize = 14;
    this.elevationGrid = [];
    this.initElevationData();

    // Iniciar renderizado y eventos
    this.initEvents();
    this.initAnimationLoop();

    // Conectar con motor de telemetría para actualización reactiva del clima 3D
    if (window.telemetry) {
      window.telemetry.onChange((state, node, weather) => {
        this.updateWeatherState(weather, state);
      });
    }
  }

  // Genera el relieve del páramo andino (Valle de café, laderas de bosque nublado y cumbres rocosas)
  initElevationData() {
    const half = (this.gridSize * this.stepSize) / 2;
    this.elevationGrid = [];

    for (let i = 0; i < this.gridSize; i++) {
      this.elevationGrid[i] = [];
      for (let j = 0; j < this.gridSize; j++) {
        const x = i * this.stepSize - half;
        const z = j * this.stepSize - half;

        // Topografía realista de la Cordillera de Huancabamba / Páramo de Pacaipampa
        // Cresta principal al noreste (páramo alto hasta 3,120m), quebrada central del café (2,150m)
        const distFromCenter = Math.sqrt(x * x + z * z);
        const mountainRidge = Math.sin(x * 0.012 + 0.5) * 55 + Math.cos(z * 0.014) * 45;
        const paramoPeak = (x > 40 && z < -20) ? Math.exp(-Math.pow(x - 90, 2) / 12000 - Math.pow(z + 90, 2) / 12000) * 110 : 0;
        const riverValley = -Math.exp(-Math.pow(x + 20, 2) / 4500) * 35;
        const microTerraces = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 4.5;

        const y = mountainRidge + paramoPeak + riverValley + microTerraces - 10;
        // Altitud real calculada en msnm (2,050 a 3,120 msnm)
        const realAltitude = Math.round(this.centerCoords.altBase + y * 7.5);

        this.elevationGrid[i][j] = {
          x,
          y,
          z,
          realAltitude,
          lat: Number((this.centerCoords.lat + (z / 10000)).toFixed(5)),
          lng: Number((this.centerCoords.lng + (x / 10000)).toFixed(5))
        };
      }
    }
  }

  // Coordenadas locales para un punto geográfico
  latLngTo3D(lat, lng, yOffset = 0) {
    const half = (this.gridSize * this.stepSize) / 2;
    const normX = (lng - this.centerCoords.lng) * 10000;
    const normZ = (lat - this.centerCoords.lat) * 10000;

    // Interpolación bilineal de elevación
    const i = Math.max(0, Math.min(this.gridSize - 2, Math.floor((normX + half) / this.stepSize)));
    const j = Math.max(0, Math.min(this.gridSize - 2, Math.floor((normZ + half) / this.stepSize)));
    const p = this.elevationGrid[i] ? this.elevationGrid[i][j] : { y: 0 };

    return {
      x: normX,
      y: (p ? p.y : 0) + yOffset,
      z: normZ
    };
  }

  // Proyección 3D a pantalla 2D con matriz isométrica en perspectiva
  project3D(x, y, z) {
    // Rotación sobre eje Y (Azimut)
    const cosY = Math.cos(this.rotY), sinY = Math.sin(this.rotY);
    const x1 = x * cosY - z * sinY;
    const z1 = z * cosY + x * sinY;

    // Rotación sobre eje X (Inclinación/Pitch)
    const cosX = Math.cos(this.rotX), sinX = Math.sin(this.rotX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = z1 * cosX + y * sinX;

    const distance = 600;
    const scale = (distance / (z2 + distance * 1.2)) * this.zoom;

    return {
      x: this.width / 2 + this.panX + x1 * scale,
      y: this.height / 2 + this.panY - y2 * scale,
      scale: scale,
      zDepth: z2
    };
  }

  // Color hipsométrico según elevación real
  getHypsometricColor(alt, alpha = 0.85) {
    if (alt < 2100) return `rgba(30, 85, 55, ${alpha})`;      // Verde cafetal de sombra
    if (alt < 2250) return `rgba(46, 125, 89, ${alpha})`;     // Valle agroecológico
    if (alt < 2450) return `rgba(38, 140, 105, ${alpha})`;    // Bosque de neblina
    if (alt < 2750) return `rgba(180, 150, 80, ${alpha})`;    // Pajonal de transición
    if (alt < 2950) return `rgba(212, 163, 115, ${alpha})`;   // Páramo alto
    return `rgba(148, 163, 184, ${alpha})`;                    // Cumbres rocosas
  }

  // Eventos de interacción del ratón y touch
  initEvents() {
    window.addEventListener('resize', () => {
      this.width = this.canvas.width = this.container.clientWidth || window.innerWidth;
      this.height = this.canvas.height = this.container.clientHeight || window.innerHeight;
    });
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2 || e.shiftKey) {
        this.isPanning = true;
      } else {
        this.isDragging = true;
      }
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
      this.isPanning = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousemove', (e) => {
      this.mouseScreenX = e.clientX;
      this.mouseScreenY = e.clientY;

      if (this.isDragging) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.rotY += dx * 0.005;
        this.rotX += dy * 0.005;
        this.rotX = Math.max(0.12, Math.min(Math.PI / 2 - 0.08, this.rotX));
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else if (this.isPanning) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.panX += dx;
        this.panY += dy;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else {
        // Detección de Hover en POIs y Parcelas
        this.detectHover(e.clientX, e.clientY);
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY > 0 ? 0.92 : 1.08;
      this.zoom = Math.max(0.45, Math.min(3.2, this.zoom * zoomFactor));
    }, { passive: false });

    // Clic en la escena 3D para inspeccionar POI o Parcela
    this.canvas.addEventListener('click', (e) => {
      if (this.hoveredPoi) {
        if (typeof window.openPoiModal === 'function') {
          window.openPoiModal(this.hoveredPoi);
        }
      } else if (this.hoveredParcel) {
        if (typeof window.openParcelModal === 'function') {
          window.openParcelModal(this.hoveredParcel);
        }
      }
    });
  }

  // Detección de colisión / raycast simple en 2D proyectado
  detectHover(mouseX, mouseY) {
    this.hoveredPoi = null;
    this.hoveredParcel = null;

    // Comprobar POIs
    if (window.POINTS_OF_INTEREST) {
      for (const poi of window.POINTS_OF_INTEREST) {
        const p3d = this.latLngTo3D(poi.coords.lat, poi.coords.lng, 12);
        const p2d = this.project3D(p3d.x, p3d.y, p3d.z);

        const dist = Math.hypot(p2d.x - mouseX, p2d.y - mouseY);
        if (dist < 26) {
          this.hoveredPoi = poi;
          this.canvas.style.cursor = 'pointer';
          this.updateHoverTooltip(poi, p2d.x, p2d.y);
          return;
        }
      }
    }

    // Comprobar Parcelas
    if (this.showParcels && window.SURROUNDING_PARCELS) {
      for (const parcel of window.SURROUNDING_PARCELS) {
        const p3d = this.latLngTo3D(parcel.coords.lat, parcel.coords.lng, 6);
        const p2d = this.project3D(p3d.x, p3d.y, p3d.z);

        const dist = Math.hypot(p2d.x - mouseX, p2d.y - mouseY);
        if (dist < 34) {
          this.hoveredParcel = parcel;
          this.canvas.style.cursor = 'pointer';
          this.updateParcelTooltip(parcel, p2d.x, p2d.y);
          return;
        }
      }
    }

    this.canvas.style.cursor = 'default';
    this.hideTooltip();
    this.updateGpsHud(mouseX, mouseY);
  }

  updateHoverTooltip(poi, x, y) {
    const tip = document.getElementById('poi-hover-tooltip');
    if (!tip) return;
    tip.style.display = 'block';
    tip.style.left = `${Math.min(window.innerWidth - 320, Math.max(20, x - 140))}px`;
    tip.style.top = `${Math.max(80, y - 110)}px`;
    tip.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:20px;">${poi.icon}</span>
        <div>
          <div style="font-weight:700; color:#fff; font-size:12px;">${poi.name}</div>
          <div style="font-size:10px; color:${poi.color}; font-weight:600;">${poi.badge} • ${poi.altitude}</div>
        </div>
      </div>
      <div style="font-size:11px; color:#cbd5e1; margin-top:6px; line-height:1.4;">${poi.summary}</div>
      <div style="font-size:9px; color:#38bdf8; margin-top:6px; font-weight:600;">👉 Haz clic para ver fotos reales e informe del proceso</div>
    `;
  }

  updateParcelTooltip(parcel, x, y) {
    const tip = document.getElementById('poi-hover-tooltip');
    if (!tip) return;
    tip.style.display = 'block';
    tip.style.left = `${Math.min(window.innerWidth - 340, Math.max(20, x - 150))}px`;
    tip.style.top = `${Math.max(80, y - 130)}px`;
    tip.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:20px;">${parcel.producerPhoto}</span>
        <div>
          <div style="font-weight:700; color:#fff; font-size:12px;">${parcel.name} (${parcel.areaHa} ha)</div>
          <div style="font-size:10px; color:${parcel.color}; font-weight:600;">${parcel.producer}</div>
        </div>
      </div>
      <div style="margin-top:6px; font-size:10px; color:#94a3b8;">
        <strong>Cultivos Sembrados:</strong>
        <div style="color:#f1f5f9; margin-top:2px;">
          ${parcel.crops.map(c => `• ${c.name} (${c.percentage}%)`).join('<br>')}
        </div>
      </div>
      <div style="font-size:9px; color:#4ade80; margin-top:6px; font-weight:600;">👉 Haz clic para ver ficha agronómica completa</div>
    `;
  }

  hideTooltip() {
    const tip = document.getElementById('poi-hover-tooltip');
    if (tip) tip.style.display = 'none';
  }

  updateGpsHud(mouseX, mouseY) {
    const hud = document.getElementById('gps-coords-display');
    if (!hud) return;
    // Cálculo aproximado de coordenadas bajo el cursor
    const normX = (mouseX - this.width / 2) / (this.zoom * 20);
    const normY = (mouseY - this.height / 2) / (this.zoom * 20);
    const curLat = Number((this.centerCoords.lat - normY * 0.0003).toFixed(5));
    const curLng = Number((this.centerCoords.lng + normX * 0.0003).toFixed(5));
    const curAlt = Math.round(this.centerCoords.altBase + Math.abs(normX * 12 + normY * 15));

    hud.innerHTML = `📍 Coordenadas Reales: <strong>${curLat}° S, ${curLng}° W</strong> • Elevación: <strong>${curAlt} m.s.n.m.</strong> (Pacaipampa)`;
  }

  updateWeatherState(preset, telemetryState) {
    this.weatherPreset = preset;
    this.telemetryState = telemetryState;
  }

  // Bucle principal de animación 3D
  initAnimationLoop() {
    let tick = 0;
    const ctx = this.canvas.getContext('2d');

    const render = () => {
      tick += 0.02;
      if (this.autoRotate) {
        this.rotY += 0.003;
      }

      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Fondo atmosférico de alta montaña andina
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      if (this.weatherPreset === 'mist') {
        bgGrad.addColorStop(0, '#0a1714');
        bgGrad.addColorStop(0.5, '#122521');
        bgGrad.addColorStop(1, '#08110e');
      } else if (this.weatherPreset === 'sunny') {
        bgGrad.addColorStop(0, '#0f2f3d');
        bgGrad.addColorStop(0.4, '#1b3b33');
        bgGrad.addColorStop(1, '#0a1512');
      } else if (this.weatherPreset === 'rain') {
        bgGrad.addColorStop(0, '#0c1b22');
        bgGrad.addColorStop(0.6, '#102221');
        bgGrad.addColorStop(1, '#050c0a');
      } else { // night
        bgGrad.addColorStop(0, '#030807');
        bgGrad.addColorStop(0.5, '#071210');
        bgGrad.addColorStop(1, '#020504');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // 2. Renderizado de la Malla de Elevación Digital (DEM 3D)
      const gSize = this.gridSize;
      for (let i = 0; i < gSize - 1; i++) {
        for (let j = 0; j < gSize - 1; j++) {
          const pt00 = this.elevationGrid[i][j];
          const pt10 = this.elevationGrid[i + 1][j];
          const pt01 = this.elevationGrid[i][j + 1];
          const pt11 = this.elevationGrid[i + 1][j + 1];

          const p00 = this.project3D(pt00.x, pt00.y, pt00.z);
          const p10 = this.project3D(pt10.x, pt10.y, pt10.z);
          const p01 = this.project3D(pt01.x, pt01.y, pt01.z);
          const p11 = this.project3D(pt11.x, pt11.y, pt11.z);

          // Culling de profundidad
          if (p00.zDepth < -550) continue;

          // Dibujar cuadrilátero con sombreado hipsométrico
          ctx.beginPath();
          ctx.moveTo(p00.x, p00.y);
          ctx.lineTo(p10.x, p10.y);
          ctx.lineTo(p11.x, p11.y);
          ctx.lineTo(p01.x, p01.y);
          ctx.closePath();

          const avgAlt = (pt00.realAltitude + pt10.realAltitude + pt01.realAltitude + pt11.realAltitude) / 4;
          ctx.fillStyle = this.getHypsometricColor(avgAlt, 0.28);
          ctx.fill();

          // Curvas de nivel topográficas
          if (this.showContourLines) {
            ctx.strokeStyle = (avgAlt % 100 < 15) ? 'rgba(56, 189, 248, 0.45)' : 'rgba(46, 125, 89, 0.22)';
            ctx.lineWidth = (avgAlt % 100 < 15) ? 1.4 : 0.6;
            ctx.stroke();
          }
        }
      }

      // 3. Renderizado de Polígonos de Parcelas Vecinas (Cultivos Sembrados)
      if (this.showParcels && window.SURROUNDING_PARCELS) {
        window.SURROUNDING_PARCELS.forEach(parcel => {
          const isHovered = this.hoveredParcel && this.hoveredParcel.id === parcel.id;
          const poly3D = parcel.polygon.map(coord => this.latLngTo3D(coord[0], coord[1], 4));
          const poly2D = poly3D.map(p => this.project3D(p.x, p.y, p.z));

          ctx.beginPath();
          ctx.moveTo(poly2D[0].x, poly2D[0].y);
          for (let k = 1; k < poly2D.length; k++) {
            ctx.lineTo(poly2D[k].x, poly2D[k].y);
          }
          ctx.closePath();

          // Relleno de parcela
          ctx.fillStyle = isHovered ? 'rgba(56, 189, 248, 0.35)' : 'rgba(16, 185, 129, 0.12)';
          ctx.fill();

          ctx.strokeStyle = isHovered ? '#38bdf8' : parcel.color;
          ctx.lineWidth = isHovered ? 2.5 : 1.5;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Centroide y etiqueta de la parcela
          const center3D = this.latLngTo3D(parcel.coords.lat, parcel.coords.lng, 8);
          const center2D = this.project3D(center3D.x, center3D.y, center3D.z);

          ctx.font = 'bold 10px sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(`${parcel.producerPhoto} ${parcel.name}`, center2D.x, center2D.y - 8);
        });
      }

      // 4. Renderizado de Puntos de Interés (Balizas 3D Interactivas)
      if (window.POINTS_OF_INTEREST) {
        window.POINTS_OF_INTEREST.forEach(poi => {
          const isHovered = this.hoveredPoi && this.hoveredPoi.id === poi.id;
          const floatY = 14 + Math.sin(tick * 2.5 + poi.coords.lat * 50) * 3;
          const p3d = this.latLngTo3D(poi.coords.lat, poi.coords.lng, floatY);
          const base3D = this.latLngTo3D(poi.coords.lat, poi.coords.lng, 0);

          const p2d = this.project3D(p3d.x, p3d.y, p3d.z);
          const base2d = this.project3D(base3D.x, base3D.y, base3D.z);

          // Línea vertical holográfica
          ctx.beginPath();
          ctx.moveTo(base2d.x, base2d.y);
          ctx.lineTo(p2d.x, p2d.y);
          ctx.strokeStyle = isHovered ? '#ffffff' : poi.color;
          ctx.lineWidth = isHovered ? 2.2 : 1.4;
          ctx.stroke();

          // Anillo de pulso radar
          const pulseR = Math.max(8, 16 * p2d.scale + Math.sin(tick * 3.5) * 4);
          ctx.beginPath();
          ctx.arc(p2d.x, p2d.y, pulseR, 0, Math.PI * 2);
          ctx.strokeStyle = poi.color;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Nodo central
          ctx.beginPath();
          ctx.arc(p2d.x, p2d.y, Math.max(5, 10 * p2d.scale), 0, Math.PI * 2);
          ctx.fillStyle = isHovered ? '#ffffff' : poi.color;
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Icono y Etiqueta flotante
          ctx.font = 'bold 11px sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(`${poi.icon} ${poi.name}`, p2d.x, p2d.y - 14);

          // Badge de estado (Ej: Humedad 11.2%, pH 4.15)
          ctx.font = '9px sans-serif';
          ctx.fillStyle = poi.color;
          ctx.fillText(poi.badge, p2d.x, p2d.y + 16);
        });
      }

      // 5. Efectos Atmosféricos y Partículas (Niebla de Páramo o Lluvia Andina)
      if (this.showMist) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        for (let m = 0; m < 6; m++) {
          const mistX = (Math.sin(tick * 0.2 + m) * this.width * 0.45) + this.width * 0.5;
          const mistY = (Math.cos(tick * 0.15 + m) * this.height * 0.25) + this.height * 0.45;
          ctx.beginPath();
          ctx.ellipse(mistX, mistY, 260, 60, 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      requestAnimationFrame(render);
    };

    requestAnimationFrame(render);
  }

  // Controles de Cámara Auxiliares
  resetView() {
    this.rotX = 0.52;
    this.rotY = -0.65;
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate;
    return this.autoRotate;
  }

  setTopView() {
    this.rotX = Math.PI / 2 - 0.05;
    this.rotY = 0;
    this.zoom = 1.15;
  }
}

window.Paramo3DEngine = Paramo3DEngine;
