/**
 * Chatbot Inteligente "Apu Páramo AI"
 * Integración con DeepSeek API + Motor de Conocimiento Agronómico Local
 * Cooperativa COOPAANP - Pacaipampa & Shilcaya (Piura, Perú)
 */

class ChatbotEngine {
  constructor() {
    this.apiKey = localStorage.getItem('deepseek_api_key') || '';
    this.model = 'deepseek-chat';
    this.messages = [
      {
        role: 'assistant',
        content: `¡Hola! Soy **Apu Páramo AI**, tu asesor técnico, agronómico y financiero de la Cooperativa COOPAANP. 🌿\n\nPuedo ayudarte con:\n- ☀️ **Proceso de Secado Solar y Fermentación**: Parámetros de humedad, pH y temperaturas.\n- 🏔️ **Coordenadas y Datos del Terroir**: Ecosistema de páramo a 2,150 msnm.\n- 🌱 **Parcelas Vecinas**: Saber qué han sembrado los socios Don Juan, Rosa Neyra, Carlos Maza, etc.\n- 💰 **Financiamiento Fintech**: Tasas de adelanto de cosecha al 0.95% mensual y Agro-Score.\n- 🎓 **Cursos LMS**: Fortalecimiento comercial, financiero y digital.\n- 🔗 **Trazabilidad QR GS1**: Información completa de lote y certificación EUDR.\n\n*Nota:* Si tienes una API Key de DeepSeek, puedes configurarla con el botón 🔑 para activar el modelo DeepSeek en vivo.`
      }
    ];
  }

  setApiKey(key) {
    this.apiKey = key.trim();
    if (this.apiKey) {
      localStorage.setItem('deepseek_api_key', this.apiKey);
    } else {
      localStorage.removeItem('deepseek_api_key');
    }
  }

  getSystemPrompt() {
    return `Eres "Apu Páramo AI", el asistente inteligente oficial de la Cooperativa COOPAANP (Cooperativa Agraria de Productores Agroecológicos del Norte del Perú - Páramos Andinos, ubicada en Pacaipampa y Shilcaya, Ayabaca, Piura, Perú).
Metodología: Proyecto APEC CTI 207 2023A y estándares GS1 (EPCIS 2.0 y 2D Digital Link).

DATOS CLAVE DEL TERRITORIO Y PROYECTO:
1. Ubicación y Terroir:
   - Coordenadas reales: Latitud -4.9518° S (-04°57'06.5"S), Longitud -79.7194° W (-79°43'09.8"W).
   - Altitud: 2,150 a 3,120 m.s.n.m. Ecosistema de Páramo Húmedo y Bosque de Neblina en la cuenca del Río Quiroz.
   - Variedades principales: Geisha, Bourbon Amarillo, Typica y Caturra bajo sombra de Romerillo (Nageia) y Aliso (Alnus).
   - Calidad SCA: Puntuación 87.50 pts (Jazmín, flor de azahar, miel de abeja de páramo, acidez málica brillante).

2. Puntos de Proceso e Infraestructura:
   - Secado Solar (Camas Africanas): Marquesinas solares con malla UV 200 micras. Humedad inicial 52% -> Humedad final 11.2%. Actividad de agua aw ≤ 0.58. Volteos cada 45 min. Duración 18 días.
   - Beneficio Húmedo y Fermentación: Biorreactores anaeróbicos de acero inoxidable con trampas airlock. 36 horas a 21.4°C. Inicio pH 6.1 -> Corte óptimo pH 4.15. Consumo de agua < 3.2 L/kg.
   - Cosecha Selectiva: Cerezas 100% maduras a 23.5° Brix.
   - Estación Meteorológica LoRaWAN (2,350 msnm): Monitoreo de radiación PAR, temperatura diurna/nocturna, humedad foliar y suelo.
   - Vivero Comunal: 15,500 plantones nativos al año para agroforestería y sombra.
   - Centro de Acopio y Catación: Muestreo ISO 4072, tueste de muestra Agtron 63, catación Q-Grader.

3. Parcelas Vecinas y Cultivos Sembrados:
   - Parcela El Mirador (Don Juan Huamán): 3.5 ha. Sembrado: 55% Café Geisha, 25% Bourbon Amarillo, 12% Maíz Amarillo Nativo & Fréjol, 8% árboles de sombra.
   - Finca La Esperanza (Doña Rosa Neyra): 2.8 ha. Sembrado: 60% Café Typica, 15% Caturra Rojo, 15% Granadilla Andina de exportación, 10% huerto de papas nativas.
   - Parcela Los Cedros (Ing. Carlos Maza): 4.2 ha. Sembrado: 75% Geisha, 15% Aguaymanto (Golden Berry), 10% barreras de Romerillo.
   - Parcela San Antonio (Don Segundo Calle): 3.1 ha. Sembrado: 65% Bourbon Rojo & Pacamara, 20% Caña panelera andina, 15% bosque de queñuales.
   - Parcela El Roble (Doña Luz Huamán): 2.4 ha. Sembrado: 70% Caturra/Catimor, 18% Frutales de sombra (plátano de isla), 12% plantas medicinales del páramo.
   - Reserva Comunal Shilcaya: 45 ha. Ecosistema de Pajonal y Frailejones. CERO intervención agrícola (100% conservación hídrica).

4. Sistema LMS (Capacitación):
   - Eje Comercial: Negociación directa con tostadores extranjeros (+15% a +25%), Contratos Forward, Normativa EUDR Cero Deforestación.
   - Eje Financiero: Costo de producción por quintal (S/ 280-340/qq), flujo de caja 60-25-15, microcréditos a tasa justa (0.95% mensual).
   - Eje Digital: Cuaderno de campo digital offline en celulares, sensores IoT en fermentación y secado, GS1 2D Digital Link.

5. Fintech (Financiamiento Agrícola):
   - Microcréditos de adelanto de cosecha al 0.95% mensual (11.4% TEA) vs 3.50% de la banca tradicional.
   - Agro-Score basado en calidad SCA (>86.5 pts), cumplimiento EUDR y registros IoT. Pre-aprobación en 24h.

6. Trazabilidad QR GS1 2D & EPCIS 2.0:
   - URL Digital Link estándar GS1 vinculada a eventos CTE con hash criptográfico SHA-256 y cumplimiento total EUDR.

Responde siempre en español con tono cálido, profesional, pedagógico y técnicamente preciso. Usa formato markdown para resaltar datos y números.`;
  }

  async sendMessage(userText) {
    this.messages.push({ role: 'user', content: userText });

    // Si tiene API Key de DeepSeek, llamamos a la API de DeepSeek
    if (this.apiKey) {
      try {
        const payload = {
          model: this.model,
          messages: [
            { role: 'system', content: this.getSystemPrompt() },
            ...this.messages.slice(-8) // Últimos turnos de contexto
          ],
          temperature: 0.7,
          max_tokens: 1024
        };

        let response = null;
        try {
          // Intentar llamada directa o a través del proxy local /api/chat
          response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, apiKey: this.apiKey })
          });
        } catch (e) {
          // Si falla el proxy, intentar fetch directo
          response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify(payload)
          });
        }

        if (response && response.ok) {
          const data = await response.json();
          const assistantReply = data.choices[0].message.content;
          this.messages.push({ role: 'assistant', content: assistantReply });
          return assistantReply;
        } else {
          const errData = await response.text();
          console.warn('DeepSeek API error, falling back to local engine:', errData);
        }
      } catch (err) {
        console.warn('Network error reaching DeepSeek, using local expert engine:', err);
      }
    }

    // Motor de Respuesta Inteligente Local (Fallback Agronómico de Alto Nivel)
    const localReply = this.generateLocalExpertResponse(userText);
    this.messages.push({ role: 'assistant', content: localReply });
    return localReply;
  }

  generateLocalExpertResponse(text) {
    const q = text.toLowerCase();

    if (q.includes('foto') || q.includes('imagen') || q.includes('img') || q.includes('galeria') || q.includes('evidencia')) {
      return `📷 **Fototeca y Evidencias Reales de Campo (Carpeta /img/):**\n\nContamos con **19 fotografías reales** documentando todo el ciclo productivo de COOPAANP:\n\n1. **Catación SCA y Laboratorio:**\n   - \`img1.jpeg\` y \`img3.jpeg\`: Rotura de costra y evaluación con la Rueda de Sabores SCA.\n   - \`img2.jpeg\`: Clasificación física y conteo manual de defectos en grano verde.\n   - \`img4.jpeg\`: Boleta oficial de recepción de muestra de café pergamino.\n   - \`img5.jpeg\`, \`img6.jpeg\`, \`img7.jpeg\`: Evaluación en 5 tazas e infusión a 93°C.\n\n2. **Viveros, Propagación y Conservación:**\n   - \`img8.jpeg\` y \`img9.jpeg\`: Preparación de camas germinadoras con caña de bambú y siembra de semillas.\n   - \`img14.jpeg\`: Vivero tecnificado bajo malla sombra con miles de plantones.\n   - \`img16.jpeg\`: Jóvenes agrónomos supervisando microtúneles en el bosque nublado.\n\n3. **Cosecha, Suelos y Comunidad:**\n   - \`img10.jpeg\` y \`img12.jpeg\`: Faena comunitaria y construcción de zanjas de infiltración en ladera.\n   - \`img11.jpeg\`: Familias socias de COOPAANP reunidas en el terreno.\n   - \`img13.jpeg\`: Productor en su parcela con cafetos cargados de cerezas rojas maduras.\n   - \`img15.jpeg\`: Escuela de Campo (ECA) capacitando a socias y socios.\n\n4. **Acopio y Comercio Internacional:**\n   - \`img17.jpeg\`: Pesaje en balanza digital electrónica y rotulado de sacos de lote.\n   - \`img18.jpeg\`: Delegación oficial de COOPAANP en la feria internacional **FICAFE**.\n   - \`img19.jpeg\`: Logotipo oficial de la cooperativa.\n\n💡 *Puedes ingresar a la sección '📷 Fototeca de Campo' en la barra lateral para verlas todas en alta resolución.*`;
    }

    if (q.includes('secado') || q.includes('solar') || q.includes('cama')) {
      return `☀️ **Proceso de Secado Solar en Camas Africanas (COOPAANP):**\n\n- **Ubicación:** Marquesina Solar Shilcaya (Lat -4.9528° S, Long -79.7188° W, 2,165 msnm).\n- **Humedad Actual del Lote:** **11.2%** (rango meta de exportación: 10.5% - 11.5%).\n- **Actividad de Agua ($a_w$):** **0.58**, lo que garantiza estabilidad microbiológica y previene hongos u ocratoxinas.\n- **Protocolo de Trabajo:** Capa de 2.5 a 3.0 cm sobre malla plástica elevada a 1m del suelo, con **volteo manual cada 45 minutos** con rastrillos de madera.\n- **Duración:** 18 días de secado lento bajo sombra difusa UV (200 micras).\n\n💡 *Puedes hacer clic en el punto 'Secado Solar' del mapa 3D para ver las fotografías del proceso y el informe técnico descargable.*`;
    }

    if (q.includes('fermenta') || q.includes('ph') || q.includes('beneficio') || q.includes('tanque')) {
      return `🧪 **Beneficio Húmedo y Fermentación Anaeróbica:**\n\n- **Instalación:** Biorreactor hermético B-04 de acero inoxidable con trampa de purga de CO2 (Airlock).\n- **Cinética de pH:** Inicio a **pH 6.12** y corte óptimo a **pH 4.15** tras **36 horas** a 21.4°C.\n- **Sustentabilidad Hídrica:** Despulpado ecológico en seco con un consumo de apenas **3.1 litros de agua por kg de café pergamino**, cumpliendo con la exigencia europea de eco-eficiencia.\n- **Resultado Sensorial:** Potenciación de precursores aromáticos a jazmín silvestre y acidez cítrica brillante (87.50 puntos SCA).`;
    }

    if (q.includes('parcela') || q.includes('sembrado') || q.includes('cultivo') || q.includes('al rededor') || q.includes('alrededor') || q.includes('huaman') || q.includes('neyra')) {
      return `🌱 **Información de las Parcelas Alrededor y Qué Han Sembrado:**\n\n1. **Parcela El Mirador (Don Juan Huamán - 3.5 ha):**\n   - **55% Café Geisha Especial** (en cosecha selectiva activa a 23.5°Bx).\n   - **25% Café Bourbon Amarillo** (maduración avanzada).\n   - **12% Maíz Amarillo Nativo & Fréjol** (seguridad alimentaria).\n   - **8% Agroforestería** con Alisos y Guabas centenarias.\n\n2. **Finca La Esperanza (Doña Rosa Neyra - 2.8 ha):**\n   - **60% Café Typica de Altura** y **15% Caturra Rojo**.\n   - **15% Granadilla Andina de Exportación** (*Passiflora ligularis*).\n   - **10% Huerto agroecológico** con papas nativas.\n\n3. **Parcela Los Cedros (Ing. Carlos Maza - 4.2 ha):**\n   - **75% Geisha Clonal**.\n   - **15% Aguaymanto / Golden Berry** intercalado.\n   - **10% Romerillo nativo** para fijación de laderas.\n\n4. **Reserva Comunal Páramo Shilcaya (45.0 ha):**\n   - **100% Pajonal y Frailejones** (Cero agricultura, reserva hídrica intacta).\n\n💡 *En el panel izquierdo puedes activar la capa 'Parcelas Vecinas' para ver los polígonos delimitados en 3D.*`;
    }

    if (q.includes('coord') || q.includes('donde') || q.includes('lugar') || q.includes('altitud') || q.includes('ubicacion')) {
      return `🏔️ **Datos Geográficos y Coordenadas Reales de COOPAANP:**\n\n- **País / Región:** Perú • Departamento de Piura • Provincia de Ayabaca.\n- **Distrito / Sector:** Pacaipampa • Caserío de Shilcaya.\n- **Coordenadas Satelitales WGS84:** **Latitud -4.9518° S** (04°57'06.5"S), **Longitud -79.7194° W** (79°43'09.8"W).\n- **Altitud Promedio:** **2,150 m.s.n.m.** (rango de fincas: 1,950m a 2,850m; cumbres del páramo hasta 3,120m).\n- **Ecosistema:** Páramo Húmedo Altoandino y Bosque de Neblina de la Cordillera de Huancabamba.\n- **Cuenca Hidrográfica:** Zona de recarga de la subcuenca Quiroz (que abastece de agua a los valles agrícolas de Piura).`;
    }

    if (q.includes('credito') || q.includes('financ') || q.includes('tasa') || q.includes('fintech') || q.includes('dinero') || q.includes('prestamo')) {
      return `💰 **Fintech COOPAANP: Crédito Cosecha Segura:**\n\n- **Tasa Cooperativa:** **0.95% mensual (11.4% TEA)** frente al 3.5% mensual (42% TEA) de la banca tradicional o prestamistas usureros.\n- **Adelanto Verde:** Puedes solicitar desde **S/ 2,000 hasta S/ 50,000** para jornales de cosecha, compostaje o secadores solares.\n- **Modalidad de Pago Único:** El crédito se liquida automáticamente al entregar el café pergamino en el centro de acopio de Shilcaya.\n- **Agro-Score Digital:** No requiere hipotecar la parcela. Tu garantía es tu historial de calidad de cata (>86.5 SCA), tu polígono EUDR Cero Deforestación y tu participación en el LMS.\n\n💡 *Ingresa a la pestaña 'Fintech Cosecha' para probar el simulador interactivo y calcular tu cuota al instante.*`;
    }

    if (q.includes('lms') || q.includes('curso') || q.includes('aprender') || q.includes('capacita') || q.includes('usuario') || q.includes('clave')) {
      return `🎓 **Sistema de Aprendizaje LMS (COOPAANP):**\n\nEstá diseñado para fortalecer 3 ejes estratégicos:\n1. **Comercial:** Negociación directa con importadores (+15% prima), contratos forward y cumplimiento EUDR.\n2. **Financiero:** Costos por quintal (S/ 280-340/qq), flujo de caja anual y microfinanzas justas.\n3. **Digital:** Cuaderno de campo digital offline, sensores IoT de fermentación y GS1 Digital Link.\n\n🔑 **Forma de Ingreso:**\nPuedes ingresar desde la sección LMS con tu correo y clave. Cuentas demo pre-configuradas:\n- **Don Juan Huamán (Productor):** \`juan.huaman@coopaanp.org\` / clave: \`agro2026\`\n- **Carmen Jiménez (Agrónoma):** \`carmen.agronomo@coopaanp.org\` / clave: \`tecnico2026\`\n- **Admin:** \`admin@coopaanp.org\` / clave: \`admin2026\``;
    }

    if (q.includes('qr') || q.includes('trazab') || q.includes('gs1') || q.includes('eudr') || q.includes('lote')) {
      return `🔗 **Trazabilidad QR GS1 2D & EPCIS 2.0:**\n\n- **Identificador de Lote:** \`LOT-2026-PAC-SHIL-088\` (GTIN \`07751234560100\`).\n- **Enlace Digital Link:** Resuelve a \`https://id.coopaanp.org.pe/01/07751234560100/21/SER-042\`.\n- **Cadena de Eventos Críticos (CTE):** Cada paso (Cosecha, Despulpado, Secado, Trilla, Catación y Ensacado) está encadenado con un **hash SHA-256 inmutable** y firma de hardware LoRaWAN.\n- **Validación EUDR:** Incluye el polígono satelital que certifica cero deforestación en la franja de páramo desde el año 2020.\n\n💡 *Haz clic en la pestaña 'GS1 2D Trace' para ver el código QR interactivo y el simulador de escaneo en smartphone.*`;
    }

    if (q.includes('deepseek') || q.includes('apikey') || q.includes('api key')) {
      return `🔑 **Configuración de DeepSeek API:**\n\n¡Excelente! Puedes ingresar tu API Key de DeepSeek en cualquier momento haciendo clic en el botón de la llave **🔑** ubicado en la cabecera de este chat.\n\nUna vez guardada, todas tus preguntas serán procesadas directamente por el modelo **DeepSeek V3 / DeepSeek Reasoner**, combinando el razonamiento avanzado de DeepSeek con todo el contexto territorial de COOPAANP.`;
    }

    return `Entendido. En la Cooperativa COOPAANP velamos por la trazabilidad total, la justicia económica y la sostenibilidad del páramo andino de Pacaipampa.\n\n¿Deseas conocer más sobre el **secado solar**, las **parcelas sembradas al rededor**, las **coordenadas del lugar**, los **créditos de cosecha**, los **cursos LMS** o el **código QR GS1**?\n\n*(Recuerda que puedes ingresar tu DeepSeek API Key con el botón 🔑 para habilitar consultas avanzadas en vivo).*`;
  }
}

window.chatbot = new ChatbotEngine();
