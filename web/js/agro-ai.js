/**
 * ============================================================================
 * IA Agronómica Predictiva (FASE 1.1) - COOPAANP
 * ============================================================================
 * Conecta el panel de "Parcelas Vecinas & Cultivos" con /api/agro-prediction
 * (microservicio XGBoost en Python; si está caído, Node responde con la
 * heurística fisiológica nativa). Vanilla JS, sin frameworks.
 *
 * Contrato: ver ml/README.md. La respuesta siempre trae
 * { source, model_version, predictions: {<id>: {...}} }.
 * ============================================================================
 */

(function (global) {
  'use strict';

  const PENDING_LABEL = '🧠 Calculando riesgo agronómico…';

  function riskTone(pct) {
    if (pct >= 66) return { color: '#f87171', label: 'alto' };
    if (pct >= 40) return { color: '#fbbf24', label: 'medio' };
    return { color: '#34d399', label: 'bajo' };
  }

  function chipHtml(pct, icon, title, caption) {
    const tone = riskTone(pct);
    return (
      '<span class="agro-risk__chip" style="border-color:' + tone.color + '66;">' +
      '<strong style="color:' + tone.color + ';">' + icon + ' ' + Math.round(pct) + '%</strong> ' +
      '<span>' + title + '</span>' +
      '<em>' + (caption || tone.label) + '</em>' +
      '</span>'
    );
  }

  function predictionHtml(id, prediction) {
    const pred = prediction || null;
    if (!pred) {
      return '<div class="agro-risk agro-risk--empty">⚠️ Sin predicción para esta parcela</div>';
    }

    const sourceLabel = pred.confidence >= 0.7 ? 'XGBoost' : 'heurística';
    const topRecommendation = (pred.recommendations && pred.recommendations[0]) || '';

    return (
      '<div class="agro-risk">' +
      chipHtml(pred.brocaPct, '🐛', 'Broca') +
      chipHtml(pred.royaPct, '🍂', 'Roya') +
      chipHtml(pred.frostPct, '❄️', 'Helada') +
      '<span class="agro-risk__chip agro-risk__chip--yield" style="border-color:#d4a37366;">' +
      '<strong style="color:#d4a373;">⚖️ ~' + pred.yieldKgHa + '</strong> <span>kg/ha</span>' +
      '</span>' +
      '</div>' +
      (topRecommendation
        ? '<p class="agro-risk__note">💡 ' + escapeHtml(String(topRecommendation)) +
          ' <em>(Fuente: ' + sourceLabel + ' · ' + Math.round(pred.confidence * 100) + '%)</em></p>'
        : '')
    );
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseAltitude(text) {
    const parsed = parseFloat(String(text || '').replace(/[.,]/g, '.'), 10);
    return Number.isFinite(parsed) ? parsed : 2165;
  }

  function buildPayload() {
    const parcels = global.SURROUNDING_PARCELS || [];
    const telemetry = global.telemetry && global.telemetry.state ? global.telemetry.state : {};
    const preset = (global.telemetry && global.telemetry.weatherPreset) || 'sunny';
    const rainByPreset = { sunny: 0, mist: 2.5, rain: 18, night: 0 };

    const plots = parcels.map((p) => ({
      id: p.id,
      altitudeMasl: parseAltitude(p.altitude),
      coffeeFraction: (p.crops || []).reduce(
        (acc, c) => acc + (/café|coffee/i.test(String(c.name)) ? Number(c.percentage || 0) / 100 : 0),
        0
      ) || 0.8,
      variety: (p.crops && p.crops[0] && p.crops[0].variety) || 'Bourbon'
    }));

    return {
      epoch: {
        temperature: telemetry.ambientTemp,
        humidity: telemetry.humidityRh,
        rainMm: rainByPreset[preset] || 0,
        soilMoisture: telemetry.soilMoisture,
        soilTemp: telemetry.soilTemp,
        radiation: telemetry.solarRadiation,
        windSpeed: telemetry.windSpeed,
        weatherPreset: preset
      },
      plots: plots
    };
  }

  function paintPrediction(id, prediction) {
    const slot = document.getElementById('agro-risk-slot-' + id);
    if (!slot) return;
    slot.innerHTML = predictionHtml(id, prediction);
  }

  function paintAll(predictions, sourceLabel) {
    const chipLabel = document.getElementById('agro-ia-chip-label');
    if (chipLabel && sourceLabel) chipLabel.textContent = sourceLabel;

    (global.SURROUNDING_PARCELS || []).forEach((p) => {
      paintPrediction(p.id, predictions ? predictions[p.id] : null);
    });
  }

  async function fetchAgroPredictions() {
    const parcels = global.SURROUNDING_PARCELS || [];
    if (!parcels.length) return;

    // Estado de la IA (XGBoost en vivo vs heurística local) en la cabecera.
    global
      .fetch('/api/agro-status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((status) => {
        const label = document.getElementById('agro-ia-chip-label');
        if (!label) return;
        if (status && status.pythonService && status.source === 'xgboost') {
          label.textContent = 'XGBoost activo';
        } else if (status && status.pythonService) {
          label.textContent = 'Servicio ML (heurística)';
        } else {
          label.textContent = 'heurística local';
        }
      })
      .catch(() => {});

    // Esqueleto mientras llega la predicción.
    parcels.forEach((p) => {
      const slot = document.getElementById('agro-risk-slot-' + p.id);
      if (slot) slot.innerHTML = '<div class="agro-risk is-loading">' + PENDING_LABEL + '</div>';
    });

    try {
      const response = await global.fetch('/api/agro-prediction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload())
      });
      if (!response.ok) throw new Error('agro-status-' + response.status);
      const data = await response.json();
      paintAll(
        data && data.predictions,
        data && data.source === 'xgboost' ? 'XGBoost activo' :
        data && data.source === 'heuristic' ? 'Servicio ML (heurística)' :
        'heurística local'
      );
    } catch (err) {
      paintAll(null, 'sin predicción');
      console.warn('[COOPAANP AGRO] No se pudo calcular el riesgo:', err && err.message);
    }
  }

  global.fetchAgroPredictions = fetchAgroPredictions;
})(window);
