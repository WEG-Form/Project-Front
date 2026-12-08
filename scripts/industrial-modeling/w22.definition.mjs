// Build input for the existing educational manifests; not an industrial configuration record.
export function w22Definition(detail = 'studio') {
  return {
    id: 'w22-educational',
    name: 'W22',
    family: 'w22',
    rootName: 'W22 educational assembly',
    detail,
    revision: detail === 'studio' ? '3' : '1',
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
        parameters: {},
        position: [0, 0, 0],
        spread: [0.1, 2.3, 0],
        concept: 'w22-wound-stator',
      },
      {
        id: 'rotor',
        builder: 'cageRotor',
        parameters: {},
        position: [0, 0, 0],
        spread: [0.1, 0.25, 2.45],
        concept: 'w22-rotor',
      },
      {
        id: 'shaft',
        builder: 'keyedShaft',
        parameters: {},
        position: [0, 0, 0],
        spread: [0, -0.4, 3.87],
        concept: null,
      },
      {
        id: 'front-bearing',
        builder: 'ballBearing',
        parameters: {
          inner: 0.203,
          outer: 0.33,
          width: 0.13,
        },
        position: [-1.16, 0, 0],
        spread: [-1.88, 0.22, 1.4],
        concept: 'w22-front-bearing',
      },
      {
        id: 'rear-bearing',
        builder: 'ballBearing',
        parameters: {
          inner: 0.192,
          outer: 0.32,
          width: 0.13,
        },
        position: [1.16, 0, 0],
        spread: [1.82, -0.54, 1.55],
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
        position: [-0.18, 1.18, 0.1],
        spread: [2, 1.48, 0.24],
        concept: 'w22-terminal-box',
      },
      {
        id: 'terminal-lid',
        builder: 'terminalLid',
        parameters: {},
        position: [-0.18, 1.48, 0.1],
        spread: [2.05, 1.94, 0.24],
        concept: 'w22-terminal-box',
      },
    ],
  }
}
