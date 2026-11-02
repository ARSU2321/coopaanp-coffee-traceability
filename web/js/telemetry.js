/**
 * Motor Dinámico de Telemetría IoT en Tiempo Real y Criptografía Hardware
 * Plataforma COOPAANP - Red LoRaWAN Pacaipampa & Shilcaya
 */

class TelemetryEngine {
  constructor() {
    this.currentNode = 'DEV-PAC-PARAMO-001';
    this.weatherPreset = 'sunny'; // 'sunny', 'mist', 'rain', 'night'
    this.autoOscillate = true;
    this.listeners = [];

    // Estado actual de sensores multivariables
    this.state = {
      ambientTemp: 18.6,
      humidityRh: 82.0,
      solarRadiation: 840,
      barometricPressure: 785.4,
      windSpeed: 3.4,
      soilMoisture: 34.5,
      soilTemp: 16.8,

      // Beneficio y Secado
      fermentationTemp: 21.4,
      fermentationPh: 4.15,
      grainMoisture: 11.2,
      waterActivityAw: 0.58,

      // Criptografía y hardware
      lastTimestamp: Date.now(),
      lastNonce: 'atecc_' + Math.floor(Math.random() * 1000000),
      lastSignature: '7b29a1f59c884b238a901e...ec4f',
      driftSeconds: 0.2,
      batteryLevel: 98.4
    };

    this.initAutoOscillation();
  }

  // Suscribir escuchadores a cambios de telemetría
  onChange(callback) {
    this.listeners.push(callback);
  }

  notify() {
    this.listeners.forEach(cb => {
      try { cb(this.state, this.currentNode, this.weatherPreset); } catch (e) { console.error(e); }
    });
  }

  // Establecer nodo sensor activo
  setNode(nodeId) {
    this.currentNode = nodeId;
    this.recalculateSignature();
    this.notify();
  }

  // Aplicar presets climáticos del páramo andino
  setWeatherPreset(preset) {
    this.weatherPreset = preset;
    if (preset === 'mist') {
      this.state.ambientTemp = 16.2;
      this.state.humidityRh = 92.5;
      this.state.solarRadiation = 380;
      this.state.grainMoisture = Math.max(11.2, this.state.grainMoisture);
    } else if (preset === 'sunny') {
      this.state.ambientTemp = 24.8;
      this.state.humidityRh = 48.0;
      this.state.solarRadiation = 1140;
      this.state.grainMoisture = 10.8;
    } else if (preset === 'rain') {
      this.state.ambientTemp = 14.5;
      this.state.humidityRh = 98.0;
      this.state.solarRadiation = 190;
      this.state.soilMoisture = 42.0;
    } else if (preset === 'night') {
      this.state.ambientTemp = 8.4;
      this.state.humidityRh = 88.0;
      this.state.solarRadiation = 0;
    }
    this.recalculateSignature();
    this.notify();
  }

  // Actualizar un parámetro específico manualmente
  updateMetric(key, value) {
    if (this.state[key] !== undefined) {
      this.state[key] = parseFloat(value);

      // Reglas agronómicas acopladas
      if (key === 'fermentationPh') {
        // Al descender pH, la fermentación genera calor metabólico leve
        if (value < 4.5) this.state.fermentationTemp = 21.8;
      }
      if (key === 'grainMoisture') {
        // Actividad de agua directamente correlacionada con humedad
        this.state.waterActivityAw = Number((0.45 + (this.state.grainMoisture - 9.0) * 0.03).toFixed(2));
      }

      this.recalculateSignature();
      this.notify();
    }
  }

  // Genera hash determinista simulando el microchip criptográfico ATECC608A
  recalculateSignature() {
    this.state.lastTimestamp = Date.now();
    this.state.lastNonce = 'nonc_' + Math.random().toString(36).substring(2, 10);
    this.state.driftSeconds = Number((Math.random() * 0.4).toFixed(2));

    // Hash pseudo-SHA256 para visualización fiel en el HUD
    const str = `${this.currentNode}:${this.state.lastTimestamp}:${this.state.lastNonce}:${JSON.stringify(this.state)}`;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    this.state.lastSignature = `${hex}a8f9c2...${hex.split('').reverse().join('')}4b21`;
  }

  // Simulación continua de micro-fluctuaciones naturales cada 3 segundos
  initAutoOscillation() {
    setInterval(() => {
      if (!this.autoOscillate) return;
      // Fluctuaciones sutiles naturales
      const deltaTemp = (Math.random() - 0.5) * 0.2;
      const deltaHum = (Math.random() - 0.5) * 0.4;
      const deltaRad = (Math.random() - 0.5) * 10;

      this.state.ambientTemp = Number((this.state.ambientTemp + deltaTemp).toFixed(1));
      this.state.humidityRh = Number(Math.min(100, Math.max(20, this.state.humidityRh + deltaHum)).toFixed(1));
      if (this.weatherPreset !== 'night') {
        this.state.solarRadiation = Math.max(0, Math.round(this.state.solarRadiation + deltaRad));
      }

      this.state.batteryLevel = Number(Math.max(90, this.state.batteryLevel - 0.001).toFixed(1));
      this.recalculateSignature();
      this.notify();
    }, 3500);
  }
}

// Instancia global
window.telemetry = new TelemetryEngine();
