import type { Locale } from '../app/preferences'
import {
  conceptModelIds,
  isVariantId,
  variantItem,
  variantMotorIds,
  type VariantId,
} from './catalogVariants'
import {
  catalogAssets,
  catalogItems,
  type CatalogAssetId,
} from './catalogLibrary'

export const itemIds = {
  motors: ['w12-w63', 'jet-pump-w56c', ...variantMotorIds],
  parts: [
    'open-ball-bearing',
    'six-terminal-block',
    'w22-cooling-fan',
    'w22-fan-cover',
    ...conceptModelIds,
  ],
  products: [
    'mdw-c16-breaker',
    'csw-emergency-button',
    'csw-green-pilot-light',
    'csw-no-contact-block',
  ],
} as const

export type ItemId = (typeof itemIds)[keyof typeof itemIds][number]

export function isItemId(id: string | null | undefined): id is ItemId {
  return (
    !!id &&
    (Object.hasOwn(itemSources, id) ||
      Object.hasOwn(catalogAssets, id) ||
      isVariantId(id))
  )
}

export function isCatalogAsset(id: ItemId): id is CatalogAssetId {
  return Object.hasOwn(catalogAssets, id)
}

export function libraryItem(locale: Locale, id: ItemId): LibraryItem {
  return isVariantId(id) ? variantItem(id, locale) : libraryItems[locale][id]
}

export const itemSources: Record<
  Exclude<ItemId, CatalogAssetId | VariantId>,
  string
> = {
  'open-ball-bearing':
    'https://cdn.skfmediahub.skf.com/api/public/0901d196802809de/pdf_preview_medium/Rolling_bearings_-_17000_1_EN_pdf_preview_medium.pdf',
  'six-terminal-block':
    'https://static.weg.net/medias/downloadcenter/he2/h18/WEG-WMO-W22-50023622-pt.pdf',
  'mdw-c16-breaker':
    'https://www.weg.net/catalog/weg/BR/pt/Automa%C3%A7%C3%A3o-e-Controle-Industrial/Controls/Prote%C3%A7%C3%A3o-de-Circuitos-El%C3%A9tricos/Disjuntores/Minidisjuntores/Minidisjuntores-MDW/MINIDISJUNTOR-TERMOMAGN-MDW-C16-Curva-C-16A-1-Polo/p/10076413',
  'csw-emergency-button':
    'https://www.weg.net/catalog/weg/BR/pt/Automa%C3%A7%C3%A3o-e-Controle-Industrial/Controls/Comando-e-Sinaliza%C3%A7%C3%A3o/Linha-CSW/Bot%C3%B5es/BOTAO-CSW-BESG-WH-Emerg%C3%AAncia-com-trava-Gira-solta-Vermelho/p/12882447',
}

export type LibraryItem = {
  name: string
  identify: string
  description: string
  reference: string
  parts: Record<string, readonly [name: string, description: string]>
}

export const libraryLabels = {
  'pt-BR': {
    categories: 'Tipo de item',
    motors: 'Motores',
    parts: 'Peças avulsas',
    products: 'Produtos',
    item: 'Item',
    identify: 'Como identificar',
    assembly: 'Conjunto',
    openModel: 'Examinar em 3D',
    catalogRecord: 'Ver ficha do catálogo',
    retry: 'Tentar novamente',
    visualInspection: 'Visualização 3D e referência',
    familyStudy:
      'Modelo educativo da família. A forma da versão comercial e suas medidas dependem da configuração.',
    educationalStudy:
      'Modelo educativo para identificação visual, com proporções ilustrativas.',
    showPreview: 'Abrir visualização nesta página',
    hidePreview: 'Fechar visualização',
    visualSource: 'Referência visual da WEG',
  },
  'en-US': {
    categories: 'Item type',
    motors: 'Motors',
    parts: 'Individual parts',
    products: 'Products',
    item: 'Item',
    identify: 'How to identify it',
    assembly: 'Assembly',
    openModel: 'Inspect in 3D',
    catalogRecord: 'View catalog record',
    retry: 'Try again',
    visualInspection: '3D view and reference',
    familyStudy:
      'Educational family model. The commercial shape and dimensions depend on the configuration.',
    educationalStudy:
      'Educational model for visual identification, with illustrative proportions.',
    showPreview: 'Open viewer on this page',
    hidePreview: 'Close viewer',
    visualSource: 'WEG visual reference',
  },
}

const libraryItems: Record<
  Locale,
  Record<Exclude<ItemId, VariantId>, LibraryItem>
> = {
  'pt-BR': {
    ...catalogItems['pt-BR'],
    'open-ball-bearing': {
      name: 'Rolamento rígido de esferas',
      identify:
        'Procure os dois anéis concêntricos e a fileira de esferas visível entre eles.',
      description:
        'As esferas rolam nas pistas dos anéis e permitem o movimento relativo entre eixo e alojamento.',
      reference: 'SKF · Componentes de um rolamento',
      parts: {
        'outer-ring': [
          'Anel externo',
          'O anel de maior diâmetro envolve as esferas. A pista fica na sua face interna.',
        ],
        'inner-ring': [
          'Anel interno',
          'O furo central recebe o eixo. Na face externa do anel fica a pista das esferas.',
        ],
        'rolling-elements': [
          'Esferas',
          'Os elementos esféricos transmitem carga entre as duas pistas.',
        ],
        'ball-cage': [
          'Gaiola',
          'Cada alojamento mantém uma esfera espaçada das vizinhas ao longo da pista.',
        ],
      },
    },
    'six-terminal-block': {
      name: 'Placa de bornes de seis pinos',
      identify:
        'Observe as duas fileiras de três bornes e as pontes metálicas sobre a base isolante.',
      description:
        'Reúne os terminais dos enrolamentos do motor em pontos de conexão acessíveis.',
      reference: 'WEG · Placa de bornes, figura 3.9',
      parts: {
        'insulating-base': [
          'Base isolante',
          'O corpo da placa mantém os seis bornes separados e posicionados.',
        ],
        'terminal-studs': [
          'Bornes roscados',
          'Os pinos e as porcas formam os pontos de fixação dos terminais.',
        ],
        'bridge-links': [
          'Pontes de ligação',
          'As lâminas condutoras unem pares de bornes. Seus furos ficam alinhados com os pinos.',
        ],
      },
    },
    'mdw-c16-breaker': {
      name: 'Minidisjuntor MDW-C16',
      identify:
        'O corpo estreito tem uma alavanca frontal e um terminal de conexão em cada extremidade.',
      description:
        'Minidisjuntor termomagnético WEG de um polo, curva C e corrente nominal de 16 A.',
      reference: 'WEG · MDW-C16 · produto 10076413',
      parts: {
        'molded-case': [
          'Carcaça moldada',
          'O corpo isolante envolve o mecanismo e forma os rebaixos para acesso aos terminais.',
        ],
        'toggle-lever': [
          'Alavanca de manobra',
          'A peça móvel na face frontal permite a manobra manual do disjuntor.',
        ],
        'terminal-clamps': [
          'Bornes de conexão',
          'Os dois conjuntos metálicos de aperto ficam nas extremidades do polo.',
        ],
      },
    },
    'csw-emergency-button': {
      name: 'Botão de emergência CSW-BESG-WH',
      identify:
        'A cabeça vermelha larga, em formato de cogumelo, sobressai do corpo de montagem.',
      description:
        'Frontal de emergência WEG com trava mecânica e liberação por giro.',
      reference: 'WEG · CSW-BESG-WH · produto 12882447',
      parts: {
        'mushroom-head': [
          'Cabeça tipo cogumelo',
          'A superfície larga recebe o acionamento por pressão. O giro libera a trava.',
        ],
        'mounting-body': [
          'Corpo de montagem',
          'A parte sob a cabeça posiciona o frontal na abertura do painel.',
        ],
      },
    },
  },
  'en-US': {
    ...catalogItems['en-US'],
    'open-ball-bearing': {
      name: 'Deep groove ball bearing',
      identify:
        'Look for two concentric rings and the row of exposed balls between them.',
      description:
        'The balls roll along the raceways, allowing relative movement between the shaft and housing.',
      reference: 'SKF · Bearing components',
      parts: {
        'outer-ring': [
          'Outer ring',
          'The larger ring surrounds the balls. Its raceway runs along the inner face.',
        ],
        'inner-ring': [
          'Inner ring',
          'The shaft fits into the central bore. The raceway runs along the outer face.',
        ],
        'rolling-elements': [
          'Balls',
          'The spherical rolling elements transfer load between the two raceways.',
        ],
        'ball-cage': [
          'Cage',
          'Each pocket spaces one ball apart from its neighbors along the raceway.',
        ],
      },
    },
    'six-terminal-block': {
      name: 'Six-stud terminal board',
      identify:
        'Look for two rows of three studs and the metal links on the insulating base.',
      description:
        'Brings motor winding leads together at accessible connection points.',
      reference: 'WEG · Terminal board, figure 3.9',
      parts: {
        'insulating-base': [
          'Insulating base',
          'The board positions and separates all six studs.',
        ],
        'terminal-studs': [
          'Terminal studs',
          'The threaded studs and nuts provide attachment points for the lead terminals.',
        ],
        'bridge-links': [
          'Terminal links',
          'The conductive strips connect pairs of terminals. Their holes align with the studs.',
        ],
      },
    },
    'mdw-c16-breaker': {
      name: 'MDW-C16 miniature circuit breaker',
      identify:
        'The narrow body has a front toggle and a conductor terminal at each end.',
      description:
        'WEG single-pole thermal-magnetic circuit breaker with a C trip curve and a rated current of 16 A.',
      reference: 'WEG · MDW-C16 · product 10076413',
      parts: {
        'molded-case': [
          'Molded case',
          'The insulating body encloses the mechanism and provides recesses for terminal access.',
        ],
        'toggle-lever': [
          'Operating toggle',
          'The moving lever on the front face operates the breaker manually.',
        ],
        'terminal-clamps': [
          'Terminal clamps',
          'The metal clamping assemblies sit at opposite ends of the pole.',
        ],
      },
    },
    'csw-emergency-button': {
      name: 'CSW-BESG-WH emergency button',
      identify: 'The wide red mushroom head projects above the mounting body.',
      description: 'WEG latching emergency operator with twist release.',
      reference: 'WEG · CSW-BESG-WH · product 12882447',
      parts: {
        'mushroom-head': [
          'Mushroom head',
          'The broad face accepts a push. Twisting the head releases the latch.',
        ],
        'mounting-body': [
          'Mounting body',
          'The body below the head positions the operator in the panel opening.',
        ],
      },
    },
  },
}
