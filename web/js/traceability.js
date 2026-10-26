/**
 * Módulo de Trazabilidad GS1 2D Digital Link & EPCIS 2.0 Completa
 * Cooperativa COOPAANP - Lote LOT-2026-PAC-SHIL-088
 */

const BATCH_DOSSIER = {
  lotNumber: 'LOT-2026-PAC-SHIL-088',
  gtin: '07751234560100',
  serialNumber: 'SER-042-EXPORT-2026',
  glnPlot: '7751234501015',
  glnFacility: '7751234500018',
  digitalLinkUri: 'https://id.coopaanp.org.pe/01/07751234560100/21/SER-042?lot=LOT-2026-PAC-SHIL-088',

  producer: {
    name: 'Don Juan Huamán Córdova',
    farmName: 'Parcela El Mirador',
    community: 'Shilcaya, Distrito de Pacaipampa, Ayabaca, Piura, Perú',
    coords: { lat: -4.9528, lng: -79.7188, latStr: '04°57\'10.1"S', lngStr: '79°43\'07.7"W' },
    altitude: '2,165 m.s.n.m.',
    totalAreaHa: 3.5,
    coffeeAreaHa: 2.8,
    certifications: ['Orgánico UE (Bio Suisse)', 'USDA Organic', 'Fairtrade FLO', 'SPP', 'EUDR Cero Deforestación']
  },

  botany: {
    varieties: '70% Geisha, 30% Bourbon Amarillo',
    shadeCanopy: 'Romerillo (Nageia rospigliosii), Aliso (Alnus acuminata) y Guaba (Inga)',
    soil: 'Andisol volcánico franco-arcilloso (pH 5.4, materia orgánica 6.2%)',
    harvestDate: '12 de Mayo de 2026 (Cosecha Selectiva a 23.5° Brix)',
    harvestersEthicalWage: 'S/ 65.00 por jornal (+25% sobre jornal regional)'
  },

  processing: {
    method: 'Eco-Beneficio Anaeróbico Controlado',
    pulping: 'Mecánico sin agua en despulpadora ecológica',
    waterConsumption: '3.1 Litros / kg pergamino seco',
    fermentationHours: 36.0,
    startingPh: 6.12,
    endingPh: 4.15,
    fermentationTempAvg: '21.4 °C',
    dryingMethod: 'Secado solar lento en camas africanas elevadas bajo marquesina UV 200µm',
    dryingDays: 18,
    finalMoisture: '11.2 % (Meta: 10.5% - 11.5%)',
    waterActivity: '0.58 aw (Cero micotoxinas)',
    storage: 'Sacos herméticos GrainPro de 69 kg multicapa con trazabilidad RFID'
  },

  cupping: {
    score: 87.50,
    descriptor: 'Extraordinario (Specialty Grade 1)',
    qGrader: 'Rosa Valdiviezo (Licencia CQI Q-Grader #88412)',
    roastProfile: 'Agtron 63 / 78 (Tueste ligero-medio protocolo SCA)',
    attributes: {
      fragrance: 8.75,
      flavor: 8.80,
      aftertaste: 8.70,
      acidity: 8.85,
      body: 8.65,
      balance: 8.75,
      uniformity: 10.0,
      cleanCup: 10.0,
      sweetness: 9.0,
      overall: 8.75
    },
    tastingNotes: 'Intensa flor de jazmín de altura, melocotón maduro, lima dulce andina, miel de abeja silvestre de páramo, cuerpo sedoso y posgusto dulce a panela orgánica.'
  },

  eudrAndEsg: {
    eudrCompliance: 'COMPLIANT_ZERO_DEFORESTATION (Reglamento UE 2023/1115)',
    satelliteAuditor: 'Monitoreo Multiespectral Sentinel-2 (Resolución 10m)',
    historicalBaseline: '31 de Diciembre de 2020 (Cero pérdida de bosque)',
    polygonWkt: 'POLYGON((-79.7180 -4.9520, -79.7198 -4.9522, -79.7196 -4.9538, -79.7179 -4.9535, -79.7180 -4.9520))',
    carbonFootprint: '-12.4 tCO2e/ha/año (Sumidero neto de carbono)',
    waterProtection: 'Zona de recarga hídrica de la subcuenca Quiroz (Vertiente del Pacífico)'
  },

  blockchainTimeline: [
    {
      step: 1,
      title: 'Cosecha Selectiva (23.5° Bx)',
      gln: 'GLN 7751234501015 • Parcela El Mirador',
      date: '12-MAY-2026 09:30 UTC-5',
      hash: '8a4f103b9c7d41f02e88a913de894170c2e35a71dfa4891b0c99e31d87f54b12',
      operator: 'Don Juan Huamán Córdova (Socio #012)'
    },
    {
      step: 2,
      title: 'Eco-Beneficio & Fermentación Anaeróbica 36h',
      gln: 'GLN 7751234500018 • Biorreactor B-04 Shilcaya',
      date: '14-MAY-2026 18:45 UTC-5',
      hash: 'c712e409aa518b76df49a150bc892341e0f81d99ab5401347890efcd1234a567',
      operator: 'Ing. Carlos Maza (Joven Agrónomo Digital)'
    },
    {
      step: 3,
      title: 'Secado Solar en Camas Africanas (11.2% H)',
      gln: 'GLN 7751234500018 • Marquesina Solar Shilcaya',
      date: '02-JUN-2026 16:00 UTC-5',
      hash: 'df414685f401923bc651289ae098dca73891456102be83749210abcd5678ef90',
      operator: 'Don Juan Huamán Córdova'
    },
    {
      step: 4,
      title: 'Acopio Comunal & Control de Rendimiento Físico',
      gln: 'GLN 7751234500018 • Centro Acopio Pacaipampa',
      date: '04-JUN-2026 11:20 UTC-5',
      hash: '1e902b48cd719034e8912341fa098234bc56712390ef1234ab890123cdef4567',
      operator: 'Dirección Técnica COOPAANP'
    },
    {
      step: 5,
      title: 'Certificación Sensorial SCA (87.50 pts)',
      gln: 'GLN 7751234500018 • Laboratorio Q-Grader',
      date: '06-JUN-2026 15:30 UTC-5',
      hash: '3a789f11ea982341bc56712390ef1234ab890123cdef45678a4f103b9c7d41f0',
      operator: 'Rosa Valdiviezo (Q-Grader #88412)'
    },
    {
      step: 6,
      title: 'Ensacado GrainPro & Grabado GS1 2D Digital Link',
      gln: 'GLN 7751234500018 • Muelle de Despacho Pacaipampa',
      date: '08-JUN-2026 10:15 UTC-5',
      hash: 'f84c599102ab3412cd785634ef901278bc563412de789012fa34567890bcde12',
      operator: 'Operador de Exportación COOPAANP'
    }
  ]
};

window.batchDossier = BATCH_DOSSIER;
