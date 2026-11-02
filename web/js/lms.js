/**
 * Sistema de Gestión de Aprendizaje (LMS) - COOPAANP
 * Proyecto APEC CTI 207 2023A
 * Fortalecimiento de Capacidades: Comerciales, Financieras y Digitales
 */

const LMS_USERS = [
  {
    email: 'juan.huaman@coopaanp.org',
    pass: 'agro2026',
    name: 'Don Juan Huamán Córdova',
    role: 'Productor Socio • Parcela El Mirador',
    avatar: '👨‍🌾',
    progress: 72,
    xp: 1450,
    badges: ['Especialista en Secado Solar', 'Negociación Directa +15%', 'Cuaderno Digital Básico'],
    completedCourses: ['com-1', 'fin-1', 'dig-1']
  },
  {
    email: 'carmen.agronomo@coopaanp.org',
    pass: 'tecnico2026',
    name: 'Carmen Jiménez Rivera',
    role: 'Joven Agrónoma Digital • Sector Shilcaya',
    avatar: '👩‍🔬',
    progress: 94,
    xp: 2850,
    badges: ['Auditor Satelital EUDR', 'Operador Nodo LoRaWAN', 'Experto EPCIS 2.0 GS1', 'Scoring Financiero'],
    completedCourses: ['com-1', 'com-2', 'com-3', 'fin-1', 'fin-2', 'dig-1', 'dig-2']
  },
  {
    email: 'admin@coopaanp.org',
    pass: 'admin2026',
    name: 'Dirección Técnica COOPAANP',
    role: 'Administrador de Capacitación Agraria',
    avatar: '👔',
    progress: 100,
    xp: 4500,
    badges: ['Gestor Integral APEC', 'Master Q-Grader Trainer', 'Super Administrador LMS'],
    completedCourses: ['com-1', 'com-2', 'com-3', 'fin-1', 'fin-2', 'fin-3', 'dig-1', 'dig-2', 'dig-3']
  }
];

const LMS_TRACKS = [
  {
    id: 'comercial',
    title: 'Eje 1: Capacidades Comerciales & Mercados',
    icon: '💼',
    color: '#10b981',
    description: 'Estrategias de negociación directa, contratos diferenciales SCA y posicionamiento del café de páramo en mercados exigentes (EE.UU., UE y Japón).',
    courses: [
      {
        id: 'com-1',
        title: 'Negociación Directa y Contratos con Diferencial SCA (+15%)',
        duration: '4 horas • 3 lecciones',
        level: 'Intermedio',
        summary: 'Aprende a negociar directamente con compradores internacionales eliminando intermediarios locales y capturando el sobreprecio por calidad.',
        lessons: [
          {
            title: '1. Estructura de la Cadena de Café y Desintermediación',
            content: `El café comercial tradicional pasa por 3 a 5 intermediarios locales en Piura y Lima antes de ser exportado, quedándose con hasta el 40% del valor total. Mediante el modelo de la cooperativa COOPAANP, el lote viaja directamente del centro de acopio comunal al tostador en el extranjero. Esto permite recuperar una prima directa de +15.2% para las familias cafetaleras, transferida directamente a sus cuentas de ahorro.`
          },
          {
            title: '2. Comprensión de los Diferenciales SCA y Precio C',
            content: `El precio internacional del café cotiza en la Bolsa de NY (Contrato C), pero los cafés de especialidad de más de 86 puntos SCA cotizan con diferenciales positivos fijos o pactados (+60 a +120 USD/qq). Dominar estos términos permite blindar los ingresos frente a las caídas del mercado bursátil.`
          },
          {
            title: '3. Redacción de Contratos Forward y Compromisos de Entrega',
            content: `Asegura tu cosecha mediante contratos futuros donde se define volumen, ventana de humedad (10.5%-11.5%) y cronograma de desembolso adelantado para financiar la recolección.`
          }
        ],
        quiz: {
          question: '¿Cuál es la principal ventaja de la negociación directa con el tostador internacional?',
          options: [
            'Permite vender café verde con alta humedad sin penalidades.',
            'Elimina los intermediarios locales y transfiere una prima de al menos +15% a las familias socias.',
            'Permite no registrar las coordenadas de la parcela en la cooperativa.'
          ],
          correct: 1
        }
      },
      {
        id: 'com-2',
        title: 'Storytelling Territorial y Valor de Conservación del Páramo',
        duration: '3 horas • 2 lecciones',
        level: 'Básico',
        summary: 'Cómo comunicar la riqueza ecológica del páramo andino, los frailejones y la recarga hídrica en la narrativa de marca.',
        lessons: [
          {
            title: '1. El Terroir de Alta Montaña como Activo Inmaterial',
            content: `Los consumidores globales no compran solo cafeína; compran la historia de un ecosistema único. El páramo de Pacaipampa actúa como esponja natural que alimenta la cuenca del Río Quiroz. Este valor ecosistémico debe comunicarse en cada empaque.`
          },
          {
            title: '2. Integración del QR GS1 Digital Link en la Experiencia de Consumo',
            content: `Al escanear el código 2D en Tokio o Berlín, el consumidor ve el rostro de la familia productora, las fotos del secador solar y la huella de carbono negativa.`
          }
        ],
        quiz: {
          question: '¿Qué elemento clave diferencia al café de páramo frente a cafés convencionales?',
          options: [
            'Su cultivo a baja altitud en climas cálidos y planos.',
            'Su maduración lenta por oscilación térmica andina y su rol en la conservación hídrica.',
            'El uso intensivo de fertilizantes sintéticos.'
          ],
          correct: 1
        }
      },
      {
        id: 'com-3',
        title: 'Cumplimiento Normativo EUDR 2023/1115 (Unión Europea)',
        duration: '5 horas • 3 lecciones',
        level: 'Avanzado',
        summary: 'Requisitos obligatorios para ingresar al mercado europeo: polígonos satelitales, cero deforestación posterior a diciembre 2020 y Due Diligence.',
        lessons: [
          {
            title: '1. El Reglamento UE de Cero Deforestación en Detalle',
            content: `A partir del 2025, ningún grano de café puede entrar a los 27 países de la UE si proviene de parcelas deforestadas después del 31 de diciembre de 2020. COOPAANP cuenta con el 100% de parcelas auditadas con satélites Sentinel-2.`
          },
          {
            title: '2. Trazabilidad Poligonal y Cruce con Mapas de Bosques',
            content: `Toda parcela de más de 4 hectáreas requiere un polígono cerrado en formato GeoJSON o Shapefile georreferenciado en WGS84.`
          }
        ],
        quiz: {
          question: '¿Cuál es la fecha límite de corte de no deforestación establecida por el reglamento EUDR?',
          options: [
            '1 de enero de 2010',
            '31 de diciembre de 2020',
            '15 de agosto de 2024'
          ],
          correct: 1
        }
      }
    ]
  },

  {
    id: 'financiero',
    title: 'Eje 2: Capacidades Financieras & Gestión de Costos',
    icon: '💰',
    color: '#38bdf8',
    description: 'Estructuración del costo de producción por quintal, administración del flujo de caja agrícola familiar y acceso a microcréditos de cosecha.',
    courses: [
      {
        id: 'fin-1',
        title: 'Estructura de Costos por Quintal de Café Pergamino',
        duration: '4 horas • 3 lecciones',
        level: 'Básico',
        summary: 'Identificación de costos directos (jornales, abonamiento) e indirectos (depreciación de despulpadoras) para determinar el punto de equilibrio.',
        lessons: [
          {
            title: '1. Desglose del Costo por Hectárea y por Quintal',
            content: `En la sierra piurana, el costo promedio de producir un quintal de café orgánico de altura oscila entre S/ 280 y S/ 340, considerando jornales éticos de recolección selectiva. Conocer este piso evita aceptar ofertas desfavorables.`
          },
          {
            title: '2. Valorización de la Mano de Obra Familiar',
            content: `Un error común es no computar el trabajo de los miembros del hogar. Al incluirlo en la contabilidad agrícola, se reconoce el ingreso real de la unidad productiva familiar.`
          }
        ],
        quiz: {
          question: '¿Por qué es indispensable incluir la mano de obra familiar en el cálculo de costos?',
          options: [
            'Para pagar más impuestos al municipio.',
            'Para conocer la rentabilidad real de la finca y no vender por debajo del costo de vida digno.',
            'Para transferir la propiedad de la parcela a un banco.'
          ],
          correct: 1
        }
      },
      {
        id: 'fin-2',
        title: 'Planificación del Flujo de Caja y Fondo de Contingencia Familiar',
        duration: '3 horas • 2 lecciones',
        level: 'Intermedio',
        summary: 'Cómo distribuir los ingresos concentrados en los 4 meses de cosecha a lo largo de los 12 meses del año sin caer en endeudamiento informal.',
        lessons: [
          {
            title: '1. El Ciclo de Estacionalidad de la Caficultura',
            content: `Los ingresos se generan entre mayo y septiembre, pero los gastos de mantenimiento y vida se extienden todo el año. Se enseña la regla del 60-25-15: 60% manutención distribuida, 25% reinversión en bioinsumos y 15% fondo de ahorro intocable.`
          },
          {
            title: '2. Fondos de Ahorro Colectivo en la Cooperativa',
            content: `La cooperativa gestiona cuentas de ahorro con rendimiento preferencial respaldadas por las ventas conjuntas de exportación.`
          }
        ],
        quiz: {
          question: '¿Qué porcentaje del ingreso de cosecha se recomienda destinar como fondo de ahorro y contingencia?',
          options: [
            '0% (gastar todo inmediatamente)',
            'Al menos 15% para protegerse de fluctuaciones climáticas y gastos médicos',
            '80% dejando a la familia sin recursos'
          ],
          correct: 1
        }
      },
      {
        id: 'fin-3',
        title: 'Acceso a Microcréditos Verdes & Trazabilidad como Garantía',
        duration: '4 horas • 3 lecciones',
        level: 'Avanzado',
        summary: 'Aprende a utilizar tu historial de calidad de cata, cumplimiento EUDR y registros IoT como respaldo crediticio sin necesidad de hipotecar la tierra.',
        lessons: [
          {
            title: '1. El Agro-Score Digital de COOPAANP',
            content: `La cooperativa evalúa a los socios no solo por sus posesiones materiales, sino por su Agro-Score: consistencia de entregas en 86+ SCA, datos de humedad en secadores solares y cero deforestación.`
          },
          {
            title: '2. Adelanto de Cosecha a Tasa Cooperativa Justa (0.95% mensual)',
            content: `Comparativa directa: mientras los prestamistas informales cobran hasta 10% mensual (120% anual), el crédito cooperativo se liquida automáticamente al entregar el café pergamino con un interés mínimo del 0.95%.`
          }
        ],
        quiz: {
          question: '¿Qué información digital sirve como garantía reputacional para acceder al crédito verde?',
          options: [
            'Solo títulos de propiedad urbanos.',
            'El historial de calidad de cata SCA, cumplimiento EUDR y registros de telemetría IoT.',
            'Ninguna, solo avales en efectivo.'
          ],
          correct: 1
        }
      }
    ]
  },

  {
    id: 'digital',
    title: 'Eje 3: Capacidades Digitales & Trazabilidad IoT',
    icon: '📱',
    color: '#a855f7',
    description: 'Manejo del cuaderno de campo digital en smartphones, monitoreo de telemetría LoRaWAN y generación de códigos GS1 2D Digital Link.',
    courses: [
      {
        id: 'dig-1',
        title: 'Cuaderno de Campo Digital Offline en Smartphones',
        duration: '3 horas • 2 lecciones',
        level: 'Básico',
        summary: 'Cómo registrar labores culturales, aplicaciones de compost y fechas de cosecha sin depender de cobertura de señal celular.',
        lessons: [
          {
            title: '1. Registro Sin Conexión (Offline-First)',
            content: `En las quebradas de Shilcaya la señal celular es intermitente. La aplicación almacena los eventos localmente en la memoria del teléfono y se sincroniza automáticamente al llegar a la sede con WiFi comunitario.`
          },
          {
            title: '2. Fotografía Georreferenciada de Evidencias Agronómicas',
            content: `Captura de imágenes con metadatos EXIF de latitud, longitud y timestamp para validar el abonamiento orgánico ante auditores internacionales.`
          }
        ],
        quiz: {
          question: '¿Qué sucede si un socio registra labores en su parcela sin cobertura de internet?',
          options: [
            'Se pierden todos los datos registrados.',
            'La aplicación guarda los datos localmente y los sincroniza de forma segura al detectar señal.',
            'Se bloquea el teléfono del agricultor.'
          ],
          correct: 1
        }
      },
      {
        id: 'dig-2',
        title: 'Monitoreo de Sensores IoT en Fermentación y Secado',
        duration: '4 horas • 3 lecciones',
        level: 'Intermedio',
        summary: 'Lectura e interpretación de curvas de pH, humedad relativa y radiación solar para asegurar lotes consistentes de café de especialidad.',
        lessons: [
          {
            title: '1. El Punto Óptimo de Lavado según la Curva de pH',
            content: `El café Geisha alcanza su máxima expresión aromática cuando el pH del biorreactor llega a 4.15. Si se lava antes (pH > 4.6), el sabor queda plano; si se pasa (pH < 3.8), adquiere notas acéticas.`
          },
          {
            title: '2. Prevención de Daño Térmico en Marquesinas Solares',
            content: `Temperaturas superiores a 38°C en las camas de secado cristalizan el embrión del grano, reduciendo la vida útil del café verde a menos de 4 meses.`
          }
        ],
        quiz: {
          question: '¿Cuál es el valor óptimo de pH para finalizar la fermentación anaeróbica en COOPAANP?',
          options: [
            'pH 7.00 (Neutro)',
            'pH 4.15 (Máxima complejidad aromática)',
            'pH 2.10 (Extremadamente ácido)'
          ],
          correct: 1
        }
      },
      {
        id: 'dig-3',
        title: 'Estándar GS1 2D Digital Link y EPCIS 2.0 Inmutable',
        duration: '5 horas • 3 lecciones',
        level: 'Avanzado',
        summary: 'Aprende cómo cada saco de 69kg se vincula con un código 2D que los importadores y aduanas pueden verificar instantáneamente en la web.',
        lessons: [
          {
            title: '1. Diferencia entre un Código de Barras Clásico y el GS1 Digital Link',
            content: `El código de barras lineal 1D solo contiene números. El estándar GS1 2D es una URL web completa que conecta tanto a los escáneres de almacén aduanero como a los smartphones de los consumidores finales.`
          },
          {
            title: '2. Cadena Criptográfica de Eventos Críticos (CTE)',
            content: `Cada paso (Cosecha, Despulpado, Secado, Trilla, Catación) genera un hash inmutable. Si alguien intenta alterar un dato, la cadena se rompe y el sistema emite una alerta de manipulación.`
          }
        ],
        quiz: {
          question: '¿Qué ventaja ofrece el estándar GS1 Digital Link sobre los códigos de barras tradicionales?',
          options: [
            'Es solo para empresas petroleras.',
            'Es un estándar internacional que resuelve a una dirección web universal con datos ricos para clientes y aduanas.',
            'Requiere cambiar de empaque cada semana.'
          ],
          correct: 1
        }
      }
    ]
  }
];

class LmsEngine {
  constructor() {
    this.currentUser = null;
    this.initSession();
  }

  initSession() {
    const saved = localStorage.getItem('coopaanp_lms_user');
    if (saved) {
      try { this.currentUser = JSON.parse(saved); } catch (e) { this.currentUser = null; }
    }
  }

  login(email, pass) {
    const user = LMS_USERS.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.pass === pass.trim());
    if (user) {
      this.currentUser = { ...user };
      localStorage.setItem('coopaanp_lms_user', JSON.stringify(this.currentUser));
      return { success: true, user: this.currentUser };
    }
    return { success: false, message: 'Credenciales inválidas. Usa una de las cuentas demostrativas configuradas.' };
  }

  logout() {
    this.currentUser = null;
    localStorage.removeItem('coopaanp_lms_user');
  }

  completeCourse(courseId) {
    if (!this.currentUser) return;
    if (!this.currentUser.completedCourses.includes(courseId)) {
      this.currentUser.completedCourses.push(courseId);
      this.currentUser.xp += 300;
      this.currentUser.progress = Math.min(100, Math.round((this.currentUser.completedCourses.length / 9) * 100));
      localStorage.setItem('coopaanp_lms_user', JSON.stringify(this.currentUser));
    }
  }
}

window.lms = new LmsEngine();
// Exportación global para el renderizado de cursos de la SPA.
window.LMS_TRACKS = LMS_TRACKS;
