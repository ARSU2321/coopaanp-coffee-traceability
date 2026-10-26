/**
 * Catálogo Maestro de Fotografías Reales de Campo y Laboratorio
 * Cooperativa Agraria Andes del Norte del Perú (COOPAANP)
 * Carpeta: /img/
 */

const REAL_IMAGES_CATALOG = [
  {
    id: 'logo',
    file: 'img/img19.jpeg',
    title: 'Logotipo Oficial COOPAANP',
    category: 'Identidad Institucional',
    stage: 'COOPAANP Matriz',
    description: 'Emblema oficial de la Cooperativa Agraria Andes del Norte del Perú (COOPAANP), destacando las montañas del páramo andino, las hojas de cafeto y el grano de café de especialidad.'
  },
  {
    id: 'cupping-break',
    file: 'img/img1.jpeg',
    title: 'Rotura de Costra en Catación de Muestras',
    category: 'Control de Calidad & Catación SCA',
    stage: 'Laboratorio Q-Grader',
    description: 'Catador profesional rompiendo la costra de café en infusión para evaluar los aromas volátiles primarios (jazmín, miel y notas cítricas) con bandeja de muestra tostada y molino de laboratorio.'
  },
  {
    id: 'physical-analysis',
    file: 'img/img2.jpeg',
    title: 'Análisis Físico y Conteo de Defectos',
    category: 'Control de Calidad & Catación SCA',
    stage: 'Mesa de Selección Física',
    description: 'Técnicos de calidad de la cooperativa realizando el conteo manual de defectos primarios y secundarios sobre zarandas normalizadas para certificar café Grado 1 de exportación.'
  },
  {
    id: 'sensory-smell',
    file: 'img/img3.jpeg',
    title: 'Evaluación Sensorial con Rueda SCA',
    category: 'Control de Calidad & Catación SCA',
    stage: 'Mesa de Catación Protocolo SCA',
    description: 'Catador aspirando la fragancia de la muestra frente a la Rueda de Sabores y Aromas de la Specialty Coffee Association (SCA) y cartilla de fenología del cafeto.'
  },
  {
    id: 'sample-sheet',
    file: 'img/img4.jpeg',
    title: 'Boleta de Control de Muestras de Café Pergamino',
    category: 'Trazabilidad & Recepción',
    stage: 'Control de Materia Prima',
    description: 'Ficha oficial de recepción de muestra de café pergamino con datos del productor, número de lote, porcentaje de humedad verificado y tazas en cata.'
  },
  {
    id: 'cup-uniformity',
    file: 'img/img5.jpeg',
    title: 'Evaluación de Uniformidad en 5 Tazas',
    category: 'Control de Calidad & Catación SCA',
    stage: 'Protocolo de Calidad SCA',
    description: 'Inspección olfativa rigurosa de 5 tazas por cada lote para validar la consistencia, limpieza y ausencia de tazas defectuosas antes de la asignación del score organoléptico.'
  },
  {
    id: 'blind-cupping',
    file: 'img/img6.jpeg',
    title: 'Sesión de Catación a Ciegas Multi-Lote',
    category: 'Control de Calidad & Catación SCA',
    stage: 'Laboratorio de Calidad',
    description: 'Dos catadores evaluando simultáneamente múltiples lotes de café de diferentes parcelas de Pacaipampa y Shilcaya para determinar microlotes superiores a 86 puntos.'
  },
  {
    id: 'water-infusion',
    file: 'img/img7.jpeg',
    title: 'Infusión Estandarizada a 93°C',
    category: 'Control de Calidad & Catación SCA',
    stage: 'Preparación de Muestras',
    description: 'Vertido de agua purificada a temperatura constante sobre el café recién molido para iniciar los 4 minutos de extracción controlada antes de la evaluación sensorial.'
  },
  {
    id: 'seedbed-prep',
    file: 'img/img8.jpeg',
    title: 'Siembra en Camas Germinadoras de Bambú',
    category: 'Vivero & Propagación',
    stage: 'Semillero de Variedades de Altura',
    description: 'Técnico disponiendo semillas seleccionadas de café Geisha y Bourbon sobre camas de arena lavada de río confinadas con caña guadúa y bambú local.'
  },
  {
    id: 'seed-distribution',
    file: 'img/img9.jpeg',
    title: 'Distribución Homogénea de Semillas',
    category: 'Vivero & Propagación',
    stage: 'Germinador Comunitario',
    description: 'Socio caficultor sembrando con precisión las semillas pregerminadas en camas elevadas para asegurar raíces rectas y desarrollo radicular vigoroso.'
  },
  {
    id: 'community-work',
    file: 'img/img10.jpeg',
    title: 'Faena Comunitaria para Terrazas y Viveros',
    category: 'Comunidad & Relevo Generacional',
    stage: 'Trabajo Comunal de Terreno',
    description: 'Familias socias de COOPAANP trabajando cooperativamente en la nivelación del terreno andino con palas y postes de bambú para instalar nuevas camas de propagación.'
  },
  {
    id: 'group-farmers',
    file: 'img/img11.jpeg',
    title: 'Familias Productoras de COOPAANP',
    category: 'Comunidad & Relevo Generacional',
    stage: 'Socios Fundadores',
    description: 'Hombres y mujeres caficultores de Pacaipampa y Shilcaya tras culminar la faena comunitaria de conservación de suelos y construcción de bancales.'
  },
  {
    id: 'soil-terraces',
    file: 'img/img12.jpeg',
    title: 'Zanjas de Infiltración y Conservación de Laderas',
    category: 'Manejo Agronómico & EUDR',
    stage: 'Conservación de Suelos',
    description: 'Construcción de zanjas a nivel y terrazas en pendiente para captar agua de lluvia, frenar la erosión hídrica y proteger las raíces del café bajo árboles de sombra.'
  },
  {
    id: 'coffee-plot',
    file: 'img/img13.jpeg',
    title: 'Cafetal en Plena Maduración y Cosecha',
    category: 'Cosecha & Campo',
    stage: 'Parcela en Producción (2,165 msnm)',
    description: 'Productor socio junto a cafetos con abundante carga de cerezas rojas maduras listas para la recolección selectiva manual a más de 23° Brix en las laderas del páramo.'
  },
  {
    id: 'nursery-shade',
    file: 'img/img14.jpeg',
    title: 'Vivero Tecnificado bajo Malla Sombra',
    category: 'Vivero & Propagación',
    stage: 'Desarrollo de Plantones',
    description: 'Socios inspeccionando miles de plantones vigorosos de café de especialidad y especies nativas para agroforestería bajo cobertura de malla Rachel al 50%.'
  },
  {
    id: 'field-school',
    file: 'img/img15.jpeg',
    title: 'Escuela de Campo (ECA) y Capacitación en Vivero',
    category: 'LMS & Capacitación Agraria',
    stage: 'Fortalecimiento de Capacidades',
    description: 'Taller participativo en campo con productoras y productores de la cooperativa aprendiendo técnicas de biofertilización orgánica y trasplante de plantones.'
  },
  {
    id: 'youth-agronomists',
    file: 'img/img16.jpeg',
    title: 'Jóvenes Agrónomos Monitoreando Microtúneles',
    category: 'LMS & Capacitación Agraria',
    stage: 'Relevo Generacional Activo',
    description: 'Dos jóvenes agrarios certificados inspeccionando la sanidad y humedad de los plantones de café bajo arcos de protección en el bosque montano.'
  },
  {
    id: 'collection-weighing',
    file: 'img/img17.jpeg',
    title: 'Pesaje y Rotulación de Sacos en Acopio',
    category: 'Trazabilidad & Recepción',
    stage: 'Centro de Acopio Shilcaya',
    description: 'Recepción oficial de sacos de café pergamino en balanza digital electrónica con rotulado manual del código de lote y productor para ingreso al sistema EPCIS 2.0.'
  },
  {
    id: 'ficafe-delegation',
    file: 'img/img18.jpeg',
    title: 'Delegación de COOPAANP en FICAFE',
    category: 'Comercialización & Mercados',
    stage: 'Feria Internacional de Cafés Especiales',
    description: 'Directivos y productores de COOPAANP representando con orgullo a la sierra piurana en la feria internacional FICAFE, conectando directamente con compradores internacionales sin intermediarios.'
  }
];

window.REAL_IMAGES_CATALOG = REAL_IMAGES_CATALOG;
