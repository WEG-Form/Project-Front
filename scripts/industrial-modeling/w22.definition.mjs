// Build input for the existing educational manifests; not an industrial configuration record.
export function w22Definition(detail = 'studio') {
  const studio = detail === 'studio'
  // Move internals toward the inspection side of the frame in the exploded view.
  const inspectionSide = studio ? -1 : 1
  const sideBox = studio
    ? { quaternion: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] }
    : {}
  return {
    id: 'w22-educational',
    name: 'W22',
    family: 'w22',
    rootName: 'W22 educational assembly',
    detail,
    revision: studio ? '5' : '1',
    construction: 'illustrative-foot-mounted-induction-motor',
    accuracy: {
      classification: 'EDUCATIONAL',
      dimensions: 'illustrative',
      measurementEligible: false,
    },
    references: [
      {
        id: 'w22-family-poster',
        scope: 'family-arrangement-only',
        url: 'https://static.weg.net/medias/downloadcenter/he2/hd3/WEG-vista-explodida-do-motor-trifasico-w22-premium-efficiency-ie3-50009253-banner-portuguese-web.pdf',
        document: '50009253 rev. 06',
      },
      ...(detail === 'studio'
        ? [
            {
              id: 'cage-rotor-photo',
              scope: 'surface-and-cast-end-ring-appearance-only',
              document:
                'InspectAPedia induction motor guide, squirrel cage rotor photograph',
              url: 'https://inspectapedia.com/electric/3-Phase-Motor-Selection.php',
            },
            {
              id: 'stator-rewinding-photos',
              scope: 'coil-head-and-insulation-appearance-only',
              document:
                'Metabricoleur three-phase motor rewinding, workshop photographs',
              url: 'https://www.metabricoleur.com/t14414-rebobinage-d-un-moteur-triphase',
            },
            {
              id: 'shielded-bearing-photo',
              scope: 'metal-shield-and-race-face-appearance-only',
              document: 'Aquip, SKF 6205 ZZ product photograph',
              url: 'https://www.aquipthai.com/product/203561-205255/6205zz-skf-deep-groove-ball-bearings-shield-type-%E0%B8%82%E0%B8%99%E0%B8%B2%E0%B8%94-25x52x15-mm',
            },
            {
              id: 'w22-b34d-exterior',
              scope: 'visual-configuration-only',
              document: 'SPDrivers product view, W22 B34D 12218852',
              url: 'https://www.loja.spdrivers.com.br/w22-ir3-premium-3-cv-4p-l90l-3f-220380440-v-60-hz-ic411-tfve-b34d',
            },
            {
              id: 'w22-frame-photo',
              scope: 'exterior-shape-only',
              url: 'https://static.weg.net/medias/downloadcenter/h11/hdc/WEG-w22-drehstrommotor-europaischer-markt-50032712-brochure-german-web.pdf',
              document: 'WEG W22 family brochure 50032712, cover photograph',
            },
            {
              id: 'w22-compact-cover-photo',
              scope: 'vent-pattern-only',
              url: 'https://www.eletrishop.com.br/partes-e-pecas/tampa-defletora-original-weg-para-carcaca-90-motor-eletrico-w21-e-w22',
              document:
                'Eletrishop product photographs of the WEG frame 90 fan cover',
            },
          ]
        : []),
    ],
    limitations: [
      'No controlled drawing, BOM, tolerances or verified dimensions.',
      'Catalog associations identify family concepts only; they assert no compatibility.',
      'Disassembly vectors are illustrative, not a service procedure.',
    ],
    capabilities: {
      componentSelection: true,
      explodedView: true,
      isolation: true,
      transparency: true,
      verifiedMeasurements: false,
    },
    components: [
      {
        id: 'housing',
        builder: 'finnedHousing',
        parameters:
          detail === 'studio'
            ? {
                housingProfile: [
                  [0.82, -1.23],
                  [1.015, -1.23],
                  [1.049, -1.209],
                  [1.076, -1.16],
                  [1.076, -1.104],
                  [1.055, -1.065],
                  [1.017, -1.008],
                  [0.997, -0.94],
                  [0.997, 0.87],
                  [1.003, 0.95],
                  [1.036, 1.012],
                  [1.068, 1.061],
                  [1.073, 1.127],
                  [1.058, 1.172],
                  [1.02, 1.21],
                  [0.82, 1.21],
                  [0.82, -1.23],
                ],
              }
            : {},
        position: [0, 0, 0],
        spread: [0, 0, 0],
        concept: 'w22-housing',
      },
      {
        id: 'stator',
        builder: 'woundStator',
        parameters: studio ? { toothCount: 24, turnCount: 24 } : {},
        position: [0, 0, 0],
        spread: [0.1, 2.3, 0],
        concept: 'w22-wound-stator',
      },
      {
        id: 'rotor',
        builder: 'cageRotor',
        parameters: {},
        position: [0, 0, 0],
        spread: [0.1, 0.25, 2.45 * inspectionSide],
        concept: 'w22-rotor',
      },
      {
        id: 'shaft',
        builder: 'keyedShaft',
        parameters: {},
        position: [0, 0, 0],
        spread: [0, -0.4, 3.87 * inspectionSide],
        concept: null,
      },
      {
        id: 'front-bearing',
        builder: 'ballBearing',
        parameters: {
          inner: studio ? 0.206 : 0.203,
          outer: 0.33,
          width: 0.13,
        },
        position: [-1.16, 0, 0],
        spread: [-1.88, 0.22, 1.4 * inspectionSide],
        concept: 'w22-front-bearing',
      },
      {
        id: 'rear-bearing',
        builder: 'ballBearing',
        parameters: {
          inner: studio ? 0.194 : 0.192,
          outer: 0.32,
          width: 0.13,
        },
        position: [1.16, 0, 0],
        spread: [1.82, -0.54, 1.55 * inspectionSide],
        concept: 'w22-rear-bearing',
      },
      {
        id: 'front-cover',
        builder: 'endShield',
        parameters: {
          direction: -1,
        },
        position: [-1.41, 0, 0],
        spread: [-2.25, 0, 0],
        concept: 'w22-front-cover',
      },
      {
        id: 'rear-cover',
        builder: 'endShield',
        parameters: {
          direction: 1,
        },
        position: [1.39, 0, 0],
        spread: [1.62, 0, 0],
        concept: 'w22-rear-cover',
      },
      {
        id: 'fan',
        builder: 'radialFan',
        parameters: {},
        position: [1.66, 0, 0],
        spread: [2.47, 0.22, 0.21],
        concept: 'w22-fan',
      },
      {
        id: 'fan-cover',
        builder: 'fanGuard',
        parameters: {},
        position: [1.83, 0, 0],
        spread: [3.25, 0, 0],
        concept: 'w22-fan-cover',
      },
      {
        id: 'terminal-box',
        builder: 'terminalBox',
        parameters: {},
        ...sideBox,
        position: studio ? [-0.18, 0.1, -1.18] : [-0.18, 1.18, 0.1],
        spread: studio ? [1.72, 2.52, -0.26] : [2, 1.48, 0.24],
        concept: 'w22-terminal-box',
      },
      {
        id: 'terminal-lid',
        builder: 'terminalLid',
        parameters: {},
        ...sideBox,
        position: studio ? [-0.18, 0.1, -1.48] : [-0.18, 1.48, 0.1],
        spread: studio ? [1.89, 3.15, -0.71] : [2.05, 1.94, 0.24],
        concept: 'w22-terminal-box',
      },
    ],
  }
}
