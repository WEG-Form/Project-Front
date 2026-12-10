import type { Locale } from '../app/preferences'
import type { LibraryItem } from './libraryItems'

const spares =
  'https://static.weg.net/medias/downloadcenter/h1e/h9a/US100-Standard-Catalog-Drives-Parts-and-Modifications.pdf'
const controls =
  'https://static.weg.net/medias/downloadcenter/h5a/h37/WEG-comando-e-sinalizacao-CSW-50009820-catalogo-pt.pdf'

export const catalogAssets = {
  'w12-w63': {
    code: '16771964',
    path: '/catalog',
    source:
      'https://www.weg.net/catalog/weg/CL/es/W12/W12-IE1-0-25-HP-4P-W63-3F-220-380-V-50-Hz-IC411---TEFC---B3T/p/16771964',
  },
  'jet-pump-w56c': {
    code: '14943531',
    path: '/catalog',
    source:
      'https://www.weg.net/catalog/weg/BR/en/Electric-Motors/Single-Phase/Pumps/Jet-Pump-IP21/Jet-Pump-C-type-%28Key%29/PUMP-FILTER-Jet-Pump---C-type-Permanent-Capacitor-1-5-cv-2P-W56C-1Ph-110-127-220-254-110-220-V-60-Hz-IC01---ODP---Foot-mounted/p/14943531',
  },
  'w22-cooling-fan': {
    code: 'FAN-E63',
    path: '/parts',
    source: spares + '#page=113',
  },
  'w22-fan-cover': {
    code: 'FCO-E63',
    path: '/parts',
    source: spares + '#page=118',
  },
  'csw-green-pilot-light': {
    code: '12930830',
    path: '/catalog',
    source: controls + '#page=45',
  },
  'csw-no-contact-block': {
    code: '12891184',
    path: '/catalog',
    source: controls + '#page=34',
  },
} as const

export type CatalogAssetId = keyof typeof catalogAssets

export const catalogItems: Record<
  Locale,
  Record<CatalogAssetId, LibraryItem>
> = {
  'pt-BR': {
    'w12-w63': {
      name: 'W12 · Trifásico · W63',
      identify:
        'Siga as aletas longitudinais até a tampa traseira perfurada. Ela envolve o ventilador externo. A caixa de ligação fica sobre a carcaça.',
      description:
        'Motor de indução W12 de 0,25 HP, quatro polos, 220/380 V e 50 Hz. A versão 16771964 tem refrigeração IC411 e montagem B3T com pés.',
      reference: 'WEG · Ficha do W12 16771964',
      parts: {
        housing: [
          'Carcaça aletada',
          'Os pés apoiam o motor. As aletas aumentam a superfície externa que troca calor com o ar.',
        ],
        'front-cover': [
          'Tampa dianteira',
          'A passagem central da tampa fica alinhada com a ponta do eixo.',
        ],
        stator: [
          'Estator bobinado',
          'Procure as cabeças de bobina nas extremidades do núcleo anular fixo.',
        ],
        rotor: [
          'Rotor e eixo',
          'O eixo atravessa o núcleo do rotor e transmite o movimento à carga.',
        ],
        fan: [
          'Ventilador externo',
          'As pás giram com o eixo e deslocam ar sobre as aletas da carcaça.',
        ],
        'fan-cover': [
          'Proteção do ventilador',
          'A grade traseira deixa o ar entrar e protege as pás.',
        ],
        'terminal-box': [
          'Caixa de ligação',
          'O compartimento externo abriga as conexões da alimentação trifásica.',
        ],
      },
    },
    'jet-pump-w56c': {
      name: 'Jet Pump C · Monofásico · W56C',
      identify:
        'Localize a ponta de eixo com rasgo de chaveta, a face circular de acoplamento da bomba e as aberturas de ventilação nas tampas.',
      description:
        'Motor monofásico para bombas, com capacitor permanente. A versão 14943531 tem 1,5 cv, dois polos, 60 Hz, ventilação aberta IC01 e proteção IP21.',
      reference: 'WEG · Ficha do Jet Pump C 14943531',
      parts: {
        housing: [
          'Carcaça',
          'O corpo cilíndrico sustenta o estator entre as tampas.',
        ],
        'front-flange': [
          'Flange de acoplamento',
          'Os furos ao redor da ponta de eixo permitem fixar a bomba à face dianteira.',
        ],
        'rear-cover': [
          'Tampa traseira ventilada',
          'As aberturas deixam o ar circular pelo interior do motor.',
        ],
        stator: [
          'Estator bobinado',
          'O núcleo fixo contém os enrolamentos que geram o campo magnético.',
        ],
        rotor: [
          'Rotor e eixo com chaveta',
          'O rasgo na ponta do eixo recebe a chaveta de transmissão.',
        ],
        'run-capacitor': [
          'Capacitor permanente',
          'O cilindro com terminais integra o circuito do enrolamento auxiliar.',
        ],
        'capacitor-cover': [
          'Capa do capacitor',
          'A capa externa envolve o capacitor e seus terminais.',
        ],
      },
    },
    'w22-cooling-fan': {
      name: 'Ventilador W22 · IEC 63',
      identify:
        'Observe as pás ao redor do cubo central. O furo do cubo recebe o eixo.',
      description:
        'Ventilador plástico de reposição FAN-E63, listado pela WEG para a linha W22, carcaça IEC 63.',
      reference: 'WEG · Catálogo de peças US100 · Ventiladores',
      parts: {
        'fan-wheel': [
          'Ventilador',
          'O cubo e as pás formam uma única peça que gira com o eixo.',
        ],
      },
    },
    'w22-fan-cover': {
      name: 'Tampa defletora W22 · IEC 63',
      identify:
        'A grade ocupa a face traseira. A borda curva cobre o contorno do ventilador.',
      description:
        'Tampa defletora de reposição FCO-E63, listada pela WEG para a linha W22, carcaça IEC 63.',
      reference: 'WEG · Catálogo de peças US100 · Tampas defletoras',
      parts: {
        'vented-cover': [
          'Tampa defletora',
          'A grade permite a entrada de ar e resguarda a área das pás.',
        ],
      },
    },
    'csw-green-pilot-light': {
      name: 'Sinalizador verde · CSW',
      identify:
        'A lente verde fica na face visível do painel. Atrás dela ficam a flange e o bloco de iluminação.',
      description:
        'Sinalizador de luz difusa CSW-SD2-FE26-3VF, verde, para 24 Vca/cc. Código WEG 12930830.',
      reference: 'WEG · Catálogo CSW · Sinalizadores',
      parts: {
        'pilot-head': [
          'Cabeçote com lente',
          'A lente verde distribui a luz na face do painel.',
        ],
        'mounting-flange': [
          'Flange de montagem',
          'A flange une o cabeçote e o bloco na parte traseira do painel.',
        ],
        'led-block': [
          'Bloco de iluminação',
          'O bloco de LED recebe a alimentação pelos bornes.',
        ],
      },
    },
    'csw-no-contact-block': {
      name: 'Bloco de contato 1NA · CSW',
      identify:
        'Procure o atuador verde saliente entre as duas posições de conexão.',
      description:
        'Bloco BC10F-CSW para montagem em flange. O contato normalmente aberto fecha quando acionado. Código WEG 12891184.',
      reference: 'WEG · Catálogo CSW · Blocos de contato',
      parts: {
        'contact-housing': [
          'Corpo isolante',
          'O corpo posiciona o atuador e os bornes na flange.',
        ],
        'green-plunger': [
          'Atuador verde',
          'O deslocamento do atuador aciona o contato.',
        ],
        'contact-terminals': [
          'Bornes de ligação',
          'Os dois bornes ligam o contato ao circuito de comando.',
        ],
      },
    },
  },
  'en-US': {
    'w12-w63': {
      name: 'W12 · Three-phase · W63',
      identify:
        'Follow the longitudinal fins to the perforated rear cover around the external fan. The terminal box sits above the frame.',
      description:
        'W12 induction motor rated 0.25 HP, four poles, 220/380 V and 50 Hz. Configuration 16771964 uses IC411 cooling and B3T foot mounting.',
      reference: 'WEG · W12 16771964 product sheet',
      parts: {
        housing: [
          'Finned frame',
          'The feet support the motor. The fins provide surface area for heat transfer to the air.',
        ],
        'front-cover': [
          'Drive-end shield',
          'The central opening lines up with the shaft extension.',
        ],
        stator: [
          'Wound stator',
          'Look for the winding overhangs at both ends of the stationary core.',
        ],
        rotor: [
          'Rotor and shaft',
          'The shaft runs through the rotor core and transmits torque to the load.',
        ],
        fan: [
          'External fan',
          'The blades rotate with the shaft and move air over the frame fins.',
        ],
        'fan-cover': [
          'Fan cover',
          'The rear grille admits air and guards the blades.',
        ],
        'terminal-box': [
          'Terminal box',
          'The external enclosure houses the three-phase supply connections.',
        ],
      },
    },
    'jet-pump-w56c': {
      name: 'Jet Pump C · Single-phase · W56C',
      identify:
        'Find the keyway in the shaft extension, the circular pump-mounting face and the openings in the end shields.',
      description:
        'Single-phase pump motor with a permanent capacitor. Configuration 14943531 is rated 1.5 metric hp, two poles and 60 Hz, with open IC01 cooling and IP21 protection.',
      reference: 'WEG · Jet Pump C 14943531 product sheet',
      parts: {
        housing: [
          'Frame',
          'The cylindrical shell supports the stator between the end shields.',
        ],
        'front-flange': [
          'Pump mounting flange',
          'The holes around the shaft extension attach the pump to the drive end.',
        ],
        'rear-cover': [
          'Vented rear shield',
          'Openings allow cooling air to pass through the motor.',
        ],
        stator: [
          'Wound stator',
          'The stationary core houses the windings that produce the magnetic field.',
        ],
        rotor: [
          'Rotor and keyed shaft',
          'The slot in the shaft extension receives the drive key.',
        ],
        'run-capacitor': [
          'Run capacitor',
          'The cylinder with electrical terminals forms part of the auxiliary winding circuit.',
        ],
        'capacitor-cover': [
          'Capacitor cover',
          'The outer cover encloses the capacitor and its terminals.',
        ],
      },
    },
    'w22-cooling-fan': {
      name: 'W22 cooling fan · IEC 63',
      identify:
        'Find the blades surrounding the central hub. Its bore receives the shaft.',
      description:
        'FAN-E63 plastic replacement fan listed by WEG for the IEC 63 W22 frame.',
      reference: 'WEG · US100 parts catalog · Fans',
      parts: {
        'fan-wheel': [
          'Fan wheel',
          'The hub and blades form a single part that rotates with the shaft.',
        ],
      },
    },
    'w22-fan-cover': {
      name: 'W22 fan cover · IEC 63',
      identify:
        'The grille spans the back face. The curved rim fits around the fan.',
      description:
        'FCO-E63 replacement fan cover listed by WEG for the IEC 63 W22 frame.',
      reference: 'WEG · US100 parts catalog · Fan covers',
      parts: {
        'vented-cover': [
          'Fan cover',
          'The grille admits cooling air and guards the blades.',
        ],
      },
    },
    'csw-green-pilot-light': {
      name: 'Green pilot light · CSW',
      identify:
        'The green lens faces the operator. The mounting flange and lamp block sit behind the panel.',
      description:
        'CSW-SD2-FE26-3VF green diffuse pilot light rated for 24 V AC/DC. WEG code 12930830.',
      reference: 'WEG · CSW catalog · Pilot lights',
      parts: {
        'pilot-head': [
          'Pilot head and lens',
          'The green lens spreads light across the front of the panel.',
        ],
        'mounting-flange': [
          'Mounting flange',
          'The flange connects the head to the block behind the panel.',
        ],
        'led-block': [
          'LED block',
          'The terminals supply power to the LED block.',
        ],
      },
    },
    'csw-no-contact-block': {
      name: 'Normally open contact block · CSW',
      identify:
        'Look for the projecting green plunger between the two terminal positions.',
      description:
        'BC10F-CSW flange-mounted contact block. Its normally open contact closes when actuated. WEG code 12891184.',
      reference: 'WEG · CSW catalog · Contact blocks',
      parts: {
        'contact-housing': [
          'Insulating housing',
          'The housing positions the plunger and terminals on the flange.',
        ],
        'green-plunger': [
          'Green plunger',
          'Movement of the plunger operates the contact.',
        ],
        'contact-terminals': [
          'Screw terminals',
          'These terminals connect the contact to the control circuit.',
        ],
      },
    },
  },
}
