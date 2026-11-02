/**
 * Puntos de Interés (POI), Procesos, Fotos Reales y Reportes Técnicos
 * Cooperativa COOPAANP - Páramo de Pacaipampa & Shilcaya (Piura, Perú)
 */

const POINTS_OF_INTEREST = [
  {
    id: 'drying',
    name: 'Secado Solar & Centro de Acopio',
    icon: '☀️',
    badge: 'Humedad 11.2%',
    color: '#d4a373',
    altitude: '2,165 m.s.n.m.',
    coords: { lat: -4.9528, lng: -79.7188, latStr: '04°57\'10.1"S', lngStr: '79°43\'07.7"W' },
    summary: 'Control de secado lento en camas elevadas y pesaje electrónico certificado para exportación.',
    panoImage: 'img/360/camas-360.jpg',
    photos: [
      {
        title: 'Pesaje Digital y Rotulado de Sacos en Acopio',
        caption: 'Recepción oficial de café pergamino con balanza electrónica digital y código de lote GS1.',
        src: 'img/img17.jpeg'
      },
      {
        title: 'Cosecha de Altura en Plena Maduración',
        caption: 'Cafeto cargado de frutos con 23.5° Brix antes de ingresar al proceso de secado solar controlado.',
        src: 'img/img13.jpeg'
      }
    ],
    process: {
      title: 'Protocolo de Secado Solar de Café de Especialidad (APEC CTI 207)',
      steps: [
        {
          num: 1,
          name: 'Escurrido Inicial y Oreado',
          desc: 'Tras el lavado ecológico, el café pergamino reposa 24 horas en bandejas de drenaje bajo sombra para remover el agua libre superficial, bajando la humedad del 52% al 40%.'
        },
        {
          num: 2,
          name: 'Disposición en Camas Africanas',
          desc: 'El grano se extiende en camas de malla plástica a 1 metro del suelo con un espesor controlado de 2.5 a 3.0 cm (aprox. 12 kg/m²) para facilitar el flujo ascendente de aire seco de montaña.'
        },
        {
          num: 3,
          name: 'Volteo y Rastrillado Periódico',
          desc: 'Se remueve suavemente con rastrillos de madera cada 45 minutos durante el día para asegurar secado uniforme y evitar fermentaciones secundarias no deseadas.'
        },
        {
          num: 4,
          name: 'Monitoreo de Radiación y Ventilación',
          desc: 'Las cortinas laterales de la marquesina se abren entre las 10:00 y las 16:00 horas según la radiación solar y la velocidad del viento, cerrándose al atardecer para proteger del frío del páramo.'
        },
        {
          num: 5,
          name: 'Punto de Corte y Ensacado GrainPro',
          desc: 'Al alcanzar 11.0% - 11.5% de humedad y actividad de agua (aw ≤ 0.60), el pergamino se traslada a sacos herméticos GrainPro para estabilización y reposo por 30 días.'
        }
      ]
    },
    report: {
      batchId: 'LOT-2026-PAC-SHIL-088',
      dryingDays: '18 días (Secado Lento)',
      initialMoisture: '52.4%',
      currentMoisture: '11.2% (Óptimo para Exportación)',
      waterActivity: '0.58 aw (Protección Total contra Hongos)',
      ambientTempAvg: '24.2 °C',
      nightTempAvg: '9.5 °C',
      relativeHumidityAvg: '54.0 %',
      operator: 'Don Juan Huamán Córdova (Socio #012 - Cert. Q-Processing Level 1)',
      conclusion: 'Grano con estructura celular intacta, color verde esmeralda uniforme, fragancia a flor de azahar y azúcar de caña. Aprobado para exportación directa.'
    }
  },

  {
    id: 'wet_mill',
    name: 'Beneficio Húmedo & Manejo de Suelos',
    icon: '🧪',
    badge: 'pH 4.15 Óptimo',
    color: '#10b981',
    altitude: '2,140 m.s.n.m.',
    coords: { lat: -4.9515, lng: -79.7202, latStr: '04°57\'05.4"S', lngStr: '79°43\'12.7"W' },
    summary: 'Despulpado ecológico con consumo mínimo de agua y fermentación anaeróbica controlada en biorreactores.',
    panoImage: 'img/360/germinador-360.jpg',
    photos: [
      {
        title: 'Zanjas de Infiltración y Manejo de Laderas',
        caption: 'Construcción comunal de terrazas para regulación de escorrentías y protección de fuentes hídricas.',
        src: 'img/img12.jpeg'
      },
      {
        title: 'Siembra en Germinador Comunitario',
        caption: 'Camas de arena lavada con semillas seleccionadas de alta viabilidad biológica.',
        src: 'img/img8.jpeg'
      }
    ],
    process: {
      title: 'Proceso de Eco-Beneficio y Fermentación Prolongada',
      steps: [
        {
          num: 1,
          name: 'Clasificación Gravimétrica por Flotación',
          desc: 'Las cerezas cosechadas ingresan a una tina sifón con agua de manantial de páramo. Se separan impurezas, hojas y granos vanos por densidad.'
        },
        {
          num: 2,
          name: 'Despulpado Ecológico sin Agua',
          desc: 'Se utiliza una despulpadora ecológica calibrada para la variedad Geisha y Bourbon que desmucilagina mecánicamente con un consumo ultra-reducido de 3.1 litros de agua por kg de pergamino.'
        },
        {
          num: 3,
          name: 'Inoculación y Sellado Anaeróbico',
          desc: 'El café en baba se introduce en tanques sellados. La atmósfera se satura de CO2 generado por las levaduras autóctonas, inhibiendo bacterias indeseables.'
        },
        {
          num: 4,
          name: 'Control Cinético de la Curva de pH',
          desc: 'La fermentación dura exactamente 36 horas a 21.4°C. El pH desciende de 6.10 a 4.15, maximizando precursores de acidez fosfórica y málica con notas a flor de jazmín.'
        },
        {
          num: 5,
          name: 'Lavado Ecológico y Tratamiento de Mieles',
          desc: 'Lavado final en una sola pasada con agua recirculada. Las aguas mieles se neutralizan biológicamente en vermifiltros antes de retornar al cauce natural.'
        }
      ]
    },
    report: {
      batchId: 'LOT-2026-PAC-SHIL-088',
      tankCode: 'TANQ-FERM-04-SHIL',
      fermentationHours: '36.0 horas',
      initialPh: '6.12 pH',
      targetPh: '4.15 pH (Alcanzado)',
      waterUsed: '3.1 Litros / kg pergamino (Meta EUDR cumplida)',
      brixJuice: '23.8 °Brix',
      operator: 'Ing. Carlos Maza (Joven Agrónomo Digital)',
      conclusion: 'Fermentación láctica anaeróbica limpia. Gran desarrollo de notas cítricas complejas sin notas avinagradas. Calificación organoléptica preliminar: 88.0 pts.'
    }
  },

  {
    id: 'harvest',
    name: 'Cosecha Selectiva (Parcela Principal)',
    icon: '🌱',
    badge: '23.5° Brix',
    color: '#a855f7',
    altitude: '2,210 m.s.n.m.',
    coords: { lat: -4.9532, lng: -79.7215, latStr: '04°57\'11.5"S', lngStr: '79°43\'17.4"W' },
    summary: 'Recolección grano a grano de cerezas 100% maduras bajo dosel de especies nativas de páramo.',
    panoImage: 'img/360/cosecha-360.jpg',
    photos: [
      {
        title: 'Cafetal Geisha en Plena Cosecha',
        caption: 'Productor socio Don Juan Huamán en su parcela a 2,165 msnm con frutos de maduración óptima.',
        src: 'img/img13.jpeg'
      },
      {
        title: 'Familias Socias y Relevo Generacional',
        caption: 'Hombres y mujeres de la cooperativa COOPAANP comprometidos con la cosecha ética y justa.',
        src: 'img/img11.jpeg'
      }
    ],
    process: {
      title: 'Protocolo de Recolección Selectiva y Trabajo Digno',
      steps: [
        {
          num: 1,
          name: 'Calibración con Refractómetro Óptico',
          desc: 'Al inicio de la jornada, los cosechadores verifican que las cerezas superen los 22° Brix de concentración de azúcares en la savia del fruto.'
        },
        {
          num: 2,
          name: 'Cosecha Manual "Cherry Picking"',
          desc: 'Recolección exclusiva de frutos en madurez óptima (color rojo cereza profundo). Queda prohibido el ordeño de ramas para preservar los nudos florales futuros.'
        },
        {
          num: 3,
          name: 'Remuneración Justa y Seguridad Social',
          desc: 'Pago de un sobreprecio del 25% por lata de cereza madura seleccionada a las familias recolectoras locales, garantizando cero mano de obra infantil.'
        },
        {
          num: 4,
          name: 'Transporte Inmediato al Beneficio',
          desc: 'El lote recolectado se transporta en menos de 3 horas hacia la despulpadora para evitar recalentamientos solares en sacos cerrados.'
        }
      ]
    },
    report: {
      batchId: 'LOT-2026-PAC-SHIL-088',
      plotName: 'Parcela El Mirador - Sector Shilcaya',
      varieties: '70% Geisha, 30% Bourbon Amarillo',
      sugarContent: '23.5 °Brix promedio',
      greenCherriesRate: '0.8 % (Excelente)',
      laborStandard: 'Certificado Comercio Justo Fairtrade FLO & Sello Pequeños Productores SPP',
      altitudeRange: '2,150 - 2,240 msnm',
      conclusion: 'Fruto con pulpa gruesa y maduración lenta por contraste térmico noche/día, ideal para cafés de altísima complejidad gustativa.'
    }
  },

  {
    id: 'iot',
    name: 'Estación LoRaWAN & Trabajo de Campo',
    icon: '📡',
    badge: 'LoRaWAN Activo',
    color: '#38bdf8',
    altitude: '2,350 m.s.n.m.',
    coords: { lat: -4.9490, lng: -79.7160, latStr: '04°56\'56.4"S', lngStr: '79°42\'57.6"W' },
    summary: 'Monitoreo ambiental en alta montaña y faena comunitaria de conservación de laderas.',
    panoImage: 'img/360/faena-360.jpg',
    photos: [
      {
        title: 'Jóvenes Agrónomos en Vivero de Altura',
        caption: 'Monitoreo de microtúneles y humedad relativa en la zona de bosque nublado.',
        src: 'img/img16.jpeg'
      },
      {
        title: 'Faena Comunitaria en Laderas Andinas',
        caption: 'Acondicionamiento de bancales y terrazas con bambú local en las faldas del páramo.',
        src: 'img/img10.jpeg'
      }
    ],
    process: {
      title: 'Captura y Transmisión Criptográfica de Telemetría IoT',
      steps: [
        {
          num: 1,
          name: 'Muestreo Multivariable Cada 15 Minutos',
          desc: 'El microcontrolador ESP32 de ultra-bajo consumo despierta del modo Deep-Sleep y toma lecturas de temperatura, humedad relativa, presión barométrica, radiación PAR y humedad foliar.'
        },
        {
          num: 2,
          name: 'Validación en el Dispositivo (Sanity Bounds)',
          desc: 'Los algoritmos locales descartan lecturas erráticas o picos eléctricos anómalos.'
        },
        {
          num: 3,
          name: 'Firma Digital ATECC608A / HMAC-SHA256',
          desc: 'El payload canónico se firma digitalmente con la clave privada almacenada en el módulo criptográfico de hardware para evitar cualquier falsificación.'
        },
        {
          num: 4,
          name: 'Difusión LoRaWAN 915 MHz',
          desc: 'El paquete encriptado viaja 8.5 km en línea de vista hasta el gateway central instalado en la sede comunal de Pacaipampa.'
        }
      ]
    },
    report: {
      deviceId: 'DEV-PAC-PARAMO-001',
      batteryLevel: '98.5% (Panel Solar Activo)',
      linkSignalRssi: '-82 dBm (Excelente)',
      tempNow: '18.6 °C (Oscilación diurna: 8.2°C a 23.4°C)',
      humidityNow: '82.0% RH',
      soilMoisture: '34.5% VWC',
      solarRadiation: '840 W/m²',
      conclusion: 'Condiciones bioclimáticas ideales de páramo húmedo. Ausencia de estrés hídrico en cafetales y nula alerta de helada en las próximas 48 horas.'
    }
  },

  {
    id: 'cupping_lab',
    name: 'Laboratorio de Catación Q-Grader',
    icon: '🏆',
    badge: 'SCA 87.50 pts',
    color: '#eab308',
    altitude: '2,110 m.s.n.m.',
    coords: { lat: -4.9505, lng: -79.7230, latStr: '04°57\'01.8"S', lngStr: '79°43\'22.8"W' },
    summary: 'Laboratorio oficial de análisis físico y organoléptico certificado bajo estándares internacionales SCA.',
    panoImage: null,
    photos: [
      {
        title: 'Evaluación Sensorial con Rueda SCA',
        caption: 'Catador evaluando notas de jazmín y lima con cuchara oficial y rueda de sabores.',
        src: 'img/img3.jpeg'
      },
      {
        title: 'Análisis Físico y Clasificación de Grano Verde',
        caption: 'Selección minuciosa y conteo de defectos para certificar café Grado 1 de exportación.',
        src: 'img/img2.jpeg'
      }
    ],
    process: {
      title: 'Protocolo de Catación y Certificación de Lote',
      steps: [
        {
          num: 1,
          name: 'Recepción y Muestreo Representativo',
          desc: 'Muestreo aleatorio con lanceta según norma ISO 4072 en el 100% de los sacos entregados por los productores.'
        },
        {
          num: 2,
          name: 'Análisis Físico de Rendimiento',
          desc: 'Determinación de porcentaje de humedad (11.0% - 11.5%), conteo de defectos primarios y secundarios sobre 350g de café verde.'
        },
        {
          num: 3,
          name: 'Tueste de Muestra Estandarizado',
          desc: 'Tueste ligero-medio entre 8 y 12 minutos hasta color Agtron 63 en café molido, enfriamiento rápido y reposo de 12 horas.'
        },
        {
          num: 4,
          name: 'Catación a Ciegas por Catadores Certificados',
          desc: 'Evaluación sensorial en 10 atributos de la ficha SCA (Fragancia/Aroma, Sabor, Posgusto, Acidez, Cuerpo, Balance, Uniformidad, Taza Limpia, Dulzor y Puntuación General).'
        }
      ]
    },
    report: {
      batchId: 'LOT-2026-PAC-SHIL-088',
      scoreSca: '87.50 / 100.0 (Café de Especialidad Extraordinario)',
      cupperLicense: 'Q-Grader CQI Lic. #88412 - Rosa Valdiviezo',
      tastingNotes: 'Aroma a flor de jazmín y miel de abeja de páramo. Sabor a melocotón, lima dulce y mora andina. Acidez cítrica brillante y cuerpo cremoso con final sedoso.',
      exportStatus: 'Asignado a Contrato Internacional Hamburgo / Tokio (Direct Trade)',
      conclusion: 'Lote sobresaliente con alta consistencia entre tazas y balance armónico. Cumple holgadamente con los requisitos para subasta internacional de microlotes.'
    }
  },

  {
    id: 'nursery',
    name: 'Vivero Comunal & Reforestación EUDR',
    icon: '🌲',
    badge: 'EUDR Cero Deforestación',
    color: '#06b6d4',
    altitude: '2,280 m.s.n.m.',
    coords: { lat: -4.9475, lng: -79.7180, latStr: '04°56\'51.0"S', lngStr: '79°43\'04.8"W' },
    summary: 'Centro de germinación y propagación de especies autóctonas de páramo para agroforestería y enriquecimiento de cuencas.',
    panoImage: 'img/360/vivero-360.jpg',
    photos: [
      {
        title: 'Vivero Tecnificado de Plantones de Café',
        caption: 'Plantones vigorosos bajo malla sombra con riego tecnificado para renovación de cafetales.',
        src: 'img/img14.jpeg'
      },
      {
        title: 'Escuela de Campo (ECA) con Familias Socias',
        caption: 'Taller participativo en vivero sobre biofertilización y manejo agroecológico.',
        src: 'img/img15.jpeg'
      }
    ],
    process: {
      title: 'Programa Comunitario de Conservación Forestal y Regulación Hídrica',
      steps: [
        {
          num: 1,
          name: 'Recolección de Semillas en Bosque Relicto',
          desc: 'Jóvenes agrónomos de la cooperativa recolectan semillas de árboles semilleros nativos adaptados al frío y la humedad de la sierra piurana.'
        },
        {
          num: 2,
          name: 'Producción en Sustrato Orgánico de Compost',
          desc: 'Germinación en camas con abono producido a partir de pulpa de café compostada y microorganismos eficientes de montaña (MM).'
        },
        {
          num: 3,
          name: 'Distribución Gratuita a Socios COOPAANP',
          desc: 'Cada productor recibe 200 plantones por hectárea para establecer barreras cortavientos y sombra permanente para sus cafetales.'
        },
        {
          num: 4,
          name: 'Certificación EUDR de Cero Deforestación',
          desc: 'Integración de los polígonos de siembra en el sistema satelital europeo para demostrar incremento neto de masa forestal desde el año 2020.'
        }
      ]
    },
    report: {
      annualSeedlings: '15,500 plantones nativos producidos en 2025/2026',
      treesSpecies: 'Aliso (Alnus acuminata), Romerillo (Nageia rospigliosii), Guaba (Inga edulis), Queñual (Polylepis)',
      carbonCapture: '12.4 toneladas de CO2 equivalente por hectárea al año',
      eudrAudit: 'Auditado con imágenes Sentinel-2 (Resolución 10m). Índice NDVI: 0.81 (Alta densidad vegetal)',
      conclusion: 'Zona de recarga hídrica de la subcuenca Quiroz protegida con participación directa de 75 familias cafetaleras.'
    }
  }
];

window.POINTS_OF_INTEREST = POINTS_OF_INTEREST;
