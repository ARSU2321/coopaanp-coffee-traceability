/**
 * Datos Georreferenciados de Parcelas Vecinas y Cultivos Sembrados
 * Cooperativa COOPAANP - Comunidad de Shilcaya & Pacaipampa
 */

const SURROUNDING_PARCELS = [
  {
    id: 'plot-mirador',
    name: 'Parcela El Mirador',
    producer: 'Don Juan Huamán Córdova',
    producerRole: 'Socio Fundador #012 • Productor Q-Processing',
    producerPhoto: '👨‍🌾',
    realPhoto: 'img/img13.jpeg',
    realPhotoDesc: 'Cafetal Geisha en maduración óptima a 2,165 m.s.n.m. en Parcela El Mirador',
    areaHa: 3.5,
    altitude: '2,165 m.s.n.m.',
    gln: '7751234501015',
    coords: { lat: -4.9528, lng: -79.7188, latStr: '04°57\'10.1"S', lngStr: '79°43\'07.7"W' },
    polygon: [
      [-4.9520, -79.7180],
      [-4.9522, -79.7198],
      [-4.9538, -79.7196],
      [-4.9535, -79.7179]
    ],
    color: '#10b981',
    certifications: ['Orgánico UE (Bio Suisse)', 'USDA Organic', 'Fairtrade FLO', 'EUDR Cero Deforestación'],
    soilType: 'Franco-arcilloso rico en materia orgánica (pH 5.4)',
    irrigationType: 'Secano favorecido por rocío y niebla de páramo',
    crops: [
      { name: 'Café Geisha Especial', variety: 'Geisha (Panamá T2722)', percentage: 55, areaHa: 1.92, status: 'Cosecha Selectiva Activa (23.5°Bx)' },
      { name: 'Café Bourbon Amarillo', variety: 'Bourbon Amarillo', percentage: 25, areaHa: 0.88, status: 'Maduración avanzada (15 días a corte)' },
      { name: 'Maíz Amarillo Nativo & Fréjol', variety: 'Variedades Criollas Andinas', percentage: 12, areaHa: 0.42, status: 'Seguridad alimentaria familiar' },
      { name: 'Agroforestería de Sombra', variety: 'Aliso (Alnus) y Guaba (Inga)', percentage: 8, areaHa: 0.28, status: 'Árboles de 6 a 12 años (Dosel continuo)' }
    ],
    harvestForecast: {
      expectedQuintals: 112,
      qualityTarget: '87.5+ SCA Microlote',
      harvestPeriod: 'Mayo - Septiembre 2026'
    }
  },

  {
    id: 'plot-esperanza',
    name: 'Finca La Esperanza',
    producer: 'Sra. Rosa Neyra García',
    producerRole: 'Socia Líder #027 • Coordinadora de Mujeres Cafetaleras',
    producerPhoto: '👩‍🌾',
    realPhoto: 'img/img11.jpeg',
    realPhotoDesc: 'Familias socias y productoras lideradas por la Sra. Rosa Neyra en labor comunal',
    areaHa: 2.8,
    altitude: '2,240 m.s.n.m.',
    gln: '7751234501022',
    coords: { lat: -4.9502, lng: -79.7175, latStr: '04°57\'00.7"S', lngStr: '79°43\'03.0"W' },
    polygon: [
      [-4.9495, -79.7168],
      [-4.9498, -79.7185],
      [-4.9512, -79.7182],
      [-4.9508, -79.7165]
    ],
    color: '#38bdf8',
    certifications: ['Orgánico Certificado', 'Sello SPP (Símbolo de Pequeños Productores)'],
    soilType: 'Andisol volcánico profundo con retención hídrica',
    irrigationType: 'Captación de agua de vertiente protegida',
    crops: [
      { name: 'Café Typica de Altura', variety: 'Typica Tradicional', percentage: 60, areaHa: 1.68, status: 'Llenado de grano y maduración media' },
      { name: 'Café Caturra Rojo', variety: 'Caturra', percentage: 15, areaHa: 0.42, status: 'Alta carga productiva' },
      { name: 'Granadilla Andina de Exportación', variety: 'Passiflora ligularis', percentage: 15, areaHa: 0.42, status: 'Cosecha semanal para mercado local y regional' },
      { name: 'Huerto Agroecológico Familiar', variety: 'Papas nativas, habas y hortalizas', percentage: 10, areaHa: 0.28, status: 'Autoconsumo y soberanía alimentaria' }
    ],
    harvestForecast: {
      expectedQuintals: 78,
      qualityTarget: '86.5+ SCA Perfil Cítrico Meloso',
      harvestPeriod: 'Junio - Octubre 2026'
    }
  },

  {
    id: 'plot-cedros',
    name: 'Parcela Los Cedros',
    producer: 'Ing. Carlos Maza',
    producerRole: 'Socio #058 • Joven Agrónomo Digital Certificado APEC',
    producerPhoto: '👨‍🔬',
    realPhoto: 'img/img16.jpeg',
    realPhotoDesc: 'Supervisión agronómica de microtúneles en Parcela Los Cedros',
    areaHa: 4.2,
    altitude: '2,120 m.s.n.m.',
    gln: '7751234501039',
    coords: { lat: -4.9540, lng: -79.7150, latStr: '04°57\'14.4"S', lngStr: '79°42\'54.0"W' },
    polygon: [
      [-4.9532, -79.7142],
      [-4.9536, -79.7160],
      [-4.9552, -79.7156],
      [-4.9548, -79.7138]
    ],
    color: '#a855f7',
    certifications: ['Orgánico UE', 'Rainforest Alliance', 'EUDR Cero Deforestación'],
    soilType: 'Franco limoso con alta mineralización andina',
    irrigationType: 'Microaspersión tecnificada con energía solar',
    crops: [
      { name: 'Café Geisha Selección Clonal', variety: 'Geisha Selección Piura', percentage: 75, areaHa: 3.15, status: 'Desarrollo vigoroso con biofertilización líquida' },
      { name: 'Aguaymanto / Golden Berry', variety: 'Physalis peruviana', percentage: 15, areaHa: 0.63, status: 'Cosecha continua en asocio agroecológico' },
      { name: 'Barreras Vivas & Romerillo', variety: 'Nageia rospigliosii & Vetiver', percentage: 10, areaHa: 0.42, status: 'Conservación de suelos contra erosión en laderas' }
    ],
    harvestForecast: {
      expectedQuintals: 145,
      qualityTarget: '88.0+ SCA Microlote Exótico',
      harvestPeriod: 'Mayo - Agosto 2026'
    }
  },

  {
    id: 'plot-sanantonio',
    name: 'Parcela San Antonio',
    producer: 'Don Segundo Calle',
    producerRole: 'Socio #004 • Maestro de Bioinsumos y Compostaje',
    producerPhoto: '👴',
    realPhoto: 'img/img10.jpeg',
    realPhotoDesc: 'Acondicionamiento de bancales y terrazas en Parcela San Antonio',
    areaHa: 3.1,
    altitude: '2,290 m.s.n.m.',
    gln: '7751234501046',
    coords: { lat: -4.9485, lng: -79.7230, latStr: '04°56\'54.6"S', lngStr: '79°43\'22.8"W' },
    polygon: [
      [-4.9478, -79.7220],
      [-4.9482, -79.7242],
      [-4.9498, -79.7238],
      [-4.9493, -79.7216]
    ],
    color: '#eab308',
    certifications: ['100% Orgánico Certificado', 'Fairtrade FLO'],
    soilType: 'Suelo pedregoso de alta permeabilidad',
    irrigationType: 'Secano con mulch orgánico permanente',
    crops: [
      { name: 'Café Bourbon Rojo & Pacamara', variety: 'Bourbon & Pacamara', percentage: 65, areaHa: 2.01, status: 'Floración y cuajado excelente' },
      { name: 'Caña Panelera Andina', variety: 'Caña Criolla de Altura', percentage: 20, areaHa: 0.62, status: 'Procesamiento artesanal de panela granulada' },
      { name: 'Bosque de Queñuales de Protección', variety: 'Polylepis racemosa', percentage: 15, areaHa: 0.47, status: 'Protección estricta de manantial comunal' }
    ],
    harvestForecast: {
      expectedQuintals: 82,
      qualityTarget: '86.0+ SCA Dulzor Panela Acentuado',
      harvestPeriod: 'Julio - Noviembre 2026'
    }
  },

  {
    id: 'plot-roble',
    name: 'Parcela El Roble',
    producer: 'Doña Luz Huamán',
    producerRole: 'Socia #041 • Promotora de Salud Comunitaria',
    producerPhoto: '👩',
    realPhoto: 'img/img15.jpeg',
    realPhotoDesc: 'Capacitación comunitaria en manejo fitosanitario agroecológico',
    areaHa: 2.4,
    altitude: '2,160 m.s.n.m.',
    gln: '7751234501053',
    coords: { lat: -4.9560, lng: -79.7225, latStr: '04°57\'21.6"S', lngStr: '79°43\'21.0"W' },
    polygon: [
      [-4.9552, -79.7215],
      [-4.9556, -79.7235],
      [-4.9570, -79.7230],
      [-4.9566, -79.7210]
    ],
    color: '#ec4899',
    certifications: ['Orgánico Participativo SPG', 'Sello SPP'],
    soilType: 'Franco arcilloso con alto contenido de potasio natural',
    irrigationType: 'Agua de lluvia y zanjas de infiltración',
    crops: [
      { name: 'Café Caturra & Catimor 28', variety: 'Caturra / Catimor Resistente', percentage: 70, areaHa: 1.68, status: 'Cosecha de media temporada' },
      { name: 'Frutales de Sombra Andinos', variety: 'Plátano de isla, naranja agria y lúcuma', percentage: 18, areaHa: 0.43, status: 'Frutos maduros para mercado local' },
      { name: 'Plantas Medicinales de Páramo', variety: 'Valeriana, Huamanpinta y Manzanilla', percentage: 12, areaHa: 0.29, status: 'Cosecha y secado solar artesanal' }
    ],
    harvestForecast: {
      expectedQuintals: 72,
      qualityTarget: '85.5+ SCA Taza Balanceada',
      harvestPeriod: 'Mayo - Septiembre 2026'
    }
  },

  {
    id: 'plot-reserve',
    name: 'Reserva Comunal Páramo Shilcaya',
    producer: 'Comunidad Campesina de Shilcaya & COOPAANP',
    producerRole: 'Área Comunal de Protección Hídrica y Biodiversidad',
    producerPhoto: '🏞️',
    realPhoto: 'img/img12.jpeg',
    realPhotoDesc: 'Zonas de amortiguamiento y conservación en la cuenca alta',
    areaHa: 45.0,
    altitude: '2,400 - 3,120 m.s.n.m.',
    gln: '7751234500099',
    coords: { lat: -4.9460, lng: -79.7120, latStr: '04°56\'45.6"S', lngStr: '79°42\'43.2"W' },
    polygon: [
      [-4.9440, -79.7100],
      [-4.9450, -79.7145],
      [-4.9485, -79.7135],
      [-4.9470, -79.7090]
    ],
    color: '#22c55e',
    certifications: ['Área de Conservación Ambiental Comunal', 'EUDR Bosque Primario Intacto'],
    soilType: 'Turbera altoandina húmeda y bofedales con 40% de retención acuífera',
    irrigationType: 'Fuente hídrica natural de la cuenca del Río Quiroz',
    crops: [
      { name: 'Pajonal de Alta Montaña', variety: 'Calamagrostis & Festuca', percentage: 50, areaHa: 22.5, status: 'Protección permanente del suelo contra erosión' },
      { name: 'Frailejones & Bromelias Andinas', variety: 'Espeletia & Puya ferruginea', percentage: 30, areaHa: 13.5, status: 'Especie clave captadora de neblina' },
      { name: 'Bosque Montano Relicto & Queñual', variety: 'Polylepis & Podocarpus', percentage: 20, areaHa: 9.0, status: 'Hábitat del Oso de Anteojos y Tapir de Montaña' }
    ],
    harvestForecast: {
      expectedQuintals: 0,
      qualityTarget: 'CERO ACTIVIDAD AGRÍCOLA • 100% CONSERVACIÓN HÍDRICA',
      harvestPeriod: 'Reserva Intocable (Certificación Carbono Negativo)'
    }
  }
];

// Exportación global para las vistas de la SPA (scripts clásicos).
window.SURROUNDING_PARCELS = SURROUNDING_PARCELS;
