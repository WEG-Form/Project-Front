import type { Locale } from '../app/preferences'
import type { LibraryItem } from './libraryItems'

const industrial =
  'https://static.weg.net/medias/downloadcenter/h6f/heb/WEG-motores-aplicacoes-industriais-50009275-brochure-portuguese-web.pdf'
export const w22Reference =
  'https://static.weg.net/medias/downloadcenter/he2/h18/WEG-WMO-W22-50023622-pt.pdf'
const brake =
  'https://static.weg.net/medias/downloadcenter/hb1/hc0/WEG-WMO-w22-motofreio-motor-eletrico-trifasico-50048538-brochure-portuguese-web.pdf#page=2'
const rolledSteel =
  'https://static.weg.net/medias/downloadcenter/h9a/h9f/WEG-w01-rolled-steel-fractional-horsepower-motor-50009269-brochure-english-web.pdf'
const sync =
  'https://static.weg.net/medias/downloadcenter/hd6/h93/WEG-WMO-W23-sync-plus-iec-50137246-brochure-english-web.pdf'
const vendor = (market: string, code: string) =>
  'https://www.weg.net/catalog/weg/' + market + '/p/' + code

type Translation = readonly [pt: string, en: string]
type Variant = {
  name: string
  identify: Translation
  source: string
  extra?: 'brake' | 'heat-exchanger'
  open?: boolean
}
const xdb: Translation = [
  'Observe a caixa de ligação lateral, as aletas longitudinais e a interface de montagem na face dianteira.',
  'Look for the side terminal box, longitudinal fins and front mounting interface.',
]
const finned: Translation = [
  'Observe a carcaça aletada, os pés e a cobertura traseira que direciona o ar ao redor da carcaça.',
  'Look for the finned frame, mounting feet and rear cover that directs air around the frame.',
]
export const motorVariants = {
  'w21xdb-b14': {
    name: 'W21Xdb · B14D',
    identify: xdb,
    source: industrial + '#page=14',
  },
  'w21xdb-b3': {
    name: 'W21Xdb · B3D',
    identify: xdb,
    source: industrial + '#page=14',
  },
  'w21xdb-b34': {
    name: 'W21Xdb · B34D',
    identify: xdb,
    source: industrial + '#page=14',
  },
  'w21xdb-b35': {
    name: 'W21Xdb · B35D',
    identify: xdb,
    source: industrial + '#page=14',
  },
  'w22-b5': {
    name: 'W22 · B5D',
    identify: [
      'Localize a flange dianteira de montagem e a carcaça sem pés.',
      'Find the front mounting flange and the footless frame.',
    ],
    source: w22Reference,
  },
  'w22-b3': { name: 'W22 · B3D', identify: finned, source: w22Reference },
  'w23-sync-b3': { name: 'W23 Sync+ · B3T', identify: finned, source: sync },
  'w50-tefc': {
    name: 'W50 · IC411',
    identify: finned,
    source: industrial + '#page=5',
  },
  'w60-ic611': {
    name: 'W60 · IC611',
    identify: [
      'Procure o trocador ar-ar montado sobre a carcaça e a caixa principal de ligação lateral.',
      'Look for the air-to-air heat exchanger above the frame and the main side terminal box.',
    ],
    source:
      'https://static.weg.net/medias/downloadcenter/h07/he0/WEG-w60-three-phase-induction-motor-50084225-brochure-english-web.pdf#page=32',
    extra: 'heat-exchanger',
  },
  'w01-odp': {
    name: 'W01 · IC01',
    identify: [
      'Observe a carcaça de chapa e as aberturas nas tampas que permitem passagem de ar.',
      'Look for the rolled-steel shell and openings in the end shields for air passage.',
    ],
    source: rolledSteel + '#page=13',
    open: true,
  },
  'w01-tefc': {
    name: 'W01 · IC411',
    identify: [
      'Procure a carcaça de chapa, os pés e a tampa traseira do ventilador externo.',
      'Look for the rolled-steel shell, feet and rear cover around the external fan.',
    ],
    source: rolledSteel + '#page=12',
  },
  'shark-washdown': {
    name: 'Shark · TEFC',
    identify: [
      'Observe a carcaça lisa e a face circular de montagem ao redor do eixo.',
      'Look for the smooth frame and round mounting face around the shaft.',
    ],
    source: vendor('US/pt', '17731915'),
  },
  'w22-brake-b5': {
    name: 'W22 Motofreio · B5D',
    identify: [
      'A flange fica na frente. O freio eletromagnético fica no lado traseiro do motor.',
      'The flange sits at the front. The electromagnetic brake sits at the rear of the motor.',
    ],
    source: brake,
    extra: 'brake',
  },
} as const satisfies Record<string, Variant>

const conceptParts = {
  'w22-bearing-retainer': [
    ['Anel de fixação do rolamento', 'Bearing retainer'],
    [
      'Superfície anular que retém o rolamento axialmente. A forma e as furações variam com a montagem.',
      'An annular surface retains the bearing axially. The profile and holes vary with the assembly.',
    ],
  ],
  'w22-drain': [
    ['Dreno', 'Drain'],
    [
      'Localize o ponto de drenagem na parte inferior do motor, por onde o condensado pode sair.',
      'Look for the drain point at the lower part of the motor, where condensate can exit.',
    ],
  ],
  'w22-grease-fitting': [
    ['Pino graxeiro', 'Grease fitting'],
    [
      'O bico em relevo recebe a conexão usada para repor graxa no mancal.',
      'The raised fitting accepts the connection used to replenish bearing grease.',
    ],
  ],
  'w22-shaft-key': [
    ['Chaveta', 'Shaft key'],
    [
      'Peça alongada alojada no rasgo da ponta de eixo para transmitir torque ao acoplamento.',
      'The elongated piece sits in the shaft keyway and transmits torque to the coupling.',
    ],
  ],
  'w22-shaft-seal': [
    ['Vedação do eixo', 'Shaft seal'],
    [
      'Anel montado na passagem do eixo para reduzir a entrada de contaminantes.',
      'The ring at the shaft opening helps limit the entry of contaminants.',
    ],
  ],
} as const

export const conceptModelIds = Object.keys(
  conceptParts,
) as (keyof typeof conceptParts)[]
export const variantMotorIds = Object.keys(
  motorVariants,
) as (keyof typeof motorVariants)[]
export type VariantId = keyof typeof motorVariants | keyof typeof conceptParts

const motorComponents = {
  housing: [
    ['Carcaça', 'Frame'],
    [
      'Abriga os componentes internos e serve de base estrutural.',
      'Houses the internal components and provides structural support.',
    ],
  ],
  'drive-end': [
    ['Tampa dianteira', 'Drive-end shield'],
    [
      'Circunda a passagem do eixo. Em versões flangeadas, a face incorpora a interface de montagem.',
      'Surrounds the shaft opening. Flanged variants incorporate the mounting interface.',
    ],
  ],
  shaft: [
    ['Eixo', 'Shaft'],
    [
      'A ponta do eixo transmite torque à máquina acionada.',
      'The shaft extension transmits torque to the driven machine.',
    ],
  ],
  'terminal-box': [
    ['Caixa de ligação', 'Terminal box'],
    [
      'Abriga as conexões de alimentação do motor.',
      'Houses the motor supply connections.',
    ],
  ],
  brake: [
    ['Conjunto de freio', 'Brake assembly'],
    [
      'O disco e o eletroímã fazem parte do conjunto de frenagem.',
      'The disc and electromagnet are part of the braking assembly.',
    ],
  ],
  'heat-exchanger': [
    ['Trocador de calor ar-ar', 'Air-to-air heat exchanger'],
    [
      'Transfere calor entre o ar interno do motor e o ar ambiente.',
      'Transfers heat between the air inside the motor and ambient air.',
    ],
  ],
} as const

export function isVariantId(id: string): id is VariantId {
  return Object.hasOwn(motorVariants, id) || Object.hasOwn(conceptParts, id)
}

export function variantSource(id: VariantId) {
  if (Object.hasOwn(motorVariants, id))
    return motorVariants[id as keyof typeof motorVariants].source
  const page =
    id === 'w22-bearing-retainer' || id === 'w22-grease-fitting' ? 50 : 48
  return w22Reference + '#page=' + page
}

export function variantItem(id: VariantId, locale: Locale): LibraryItem {
  const lang = locale === 'pt-BR' ? 0 : 1
  const concept = conceptParts[id as keyof typeof conceptParts]
  const reference =
    lang === 0 ? 'WEG · Referência da família' : 'WEG · Family reference'
  if (concept)
    return {
      name: concept[0][lang],
      identify: concept[1][lang],
      description: '',
      reference,
      parts: { [id]: [concept[0][lang], concept[1][lang]] },
    }
  const variant: Variant = motorVariants[id as keyof typeof motorVariants]
  const parts: LibraryItem['parts'] = {
    cooling: variant.open
      ? lang === 0
        ? [
            'Tampa ventilada',
            'As aberturas deixam o ar circular pelo interior.',
          ]
        : [
            'Vented shield',
            'The openings let air circulate through the interior.',
          ]
      : lang === 0
        ? [
            'Proteção da ventilação',
            'A cobertura protege o conjunto de refrigeração.',
          ]
        : ['Cooling cover', 'The cover guards the cooling assembly.'],
  }
  for (const key of [
    'housing',
    'drive-end',
    'shaft',
    'terminal-box',
    variant.extra,
  ] as const) {
    if (key)
      parts[key] = [
        motorComponents[key][0][lang],
        motorComponents[key][1][lang],
      ]
  }
  return {
    name: variant.name,
    identify: variant.identify[lang],
    parts,
    reference,
    description:
      lang === 0
        ? 'Estudo visual externo da família com proporções ilustrativas.'
        : 'Exterior family study with illustrative proportions.',
  }
}
