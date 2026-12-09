export const w60ModelId = 'w60-wpii-educational'

export const w60Sources = {
  assembly:
    'https://static.weg.net/medias/downloadcenter/he8/h18/WEG-WMO-W60-three-phase-electric-motor-nema-market-50084352-brochure-english-web.pdf#page=62',
  airflow:
    'https://static.weg.net/medias/downloadcenter/he8/h18/WEG-WMO-W60-three-phase-electric-motor-nema-market-50084352-brochure-english-web.pdf#page=9',
  catalog:
    'https://static.weg.net/medias/downloadcenter/h07/he0/WEG-w60-three-phase-induction-motor-50084225-brochure-english-web.pdf#page=10',
  manual:
    'https://static.weg.net/medias/downloadcenter/h5b/h53/WEG-three-phase-induction-motors-w60-line-squirrel-cage-rotor-horizontal-12868866-manual-english-dc.pdf',
  drawings:
    'https://ecatalog.weg.net/drawings_2d_3d/index.asp?empresa=WMO&language=EN&cm=IEC/W60_GENERAL_PURPOSE/WPII/01_FRAME_315G_F/II_POLE/IGS&shortcut=&path_relativo=&path_raiz=',
}

export const w60Messages = {
  'pt-BR': {
    assembly: 'Vista explodida da família W60 (WEG, pp. 62–63)',
    airflow: 'Corte da ventilação WPII (WEG, fig. 18)',
    type: 'Tipo de motor',
    frame: 'Carcaça de referência',
    cooling: 'Refrigeração',
    coolingValue: 'IC01 · Aberto autoventilado (WPII)',
    poles: 'Polos',
    mountingValue: 'IM B3 · Eixo horizontal, fixação pelos pés',
    terminal: 'Caixa principal',
    terminalValue: 'À direita, vista pelo lado de acionamento',
    provenance:
      'Exterior reconstruído a partir do desenho 2D 315G_F_RIGHT. Vista interna ilustrativa, sem dimensões industriais verificadas.',
    catalog: 'Catálogo técnico WEG W60',
    manual: 'Manual WEG W60 horizontal',
    drawings: 'Biblioteca de desenhos WEG',
    parts: {
      housing: [
        'Carcaça',
        'Apoia o estator e alinha as tampas de extremidade. Os pés fixam o motor a uma base.',
        'O corpo central azul tem pés de fixação e grandes aberturas nas extremidades.',
      ],
      'front-cover': [
        'Tampa dianteira',
        'Fecha a carcaça no lado de acionamento e dá apoio ao mancal dianteiro.',
        'Procure o disco com nervuras ao redor da ponta de eixo que sai do motor.',
      ],
      'rear-cover': [
        'Tampa traseira',
        'Fecha a extremidade oposta ao acionamento e dá apoio ao mancal traseiro.',
        'Fica na extremidade oposta à ponta de eixo que aciona a carga.',
      ],
      stator: [
        'Estator bobinado',
        'O núcleo laminado acomoda o enrolamento trifásico que gera o campo magnético girante.',
        'Os feixes de fio cor de cobre contornam as duas bocas do núcleo oco.',
      ],
      rotor: [
        'Rotor de gaiola',
        'As barras condutoras, ligadas por anéis nas extremidades, recebem correntes induzidas e produzem torque.',
        'O corpo cilíndrico ocupa o centro do estator. Os pacotes de chapas e os anéis ressaltam na vista explodida.',
      ],
      shaft: [
        'Eixo',
        'Transmite torque ao equipamento acionado. A ponta representa um encaixe com chaveta.',
        'A peça longa de metal tem trechos de diâmetros diferentes e uma ponta com chaveta.',
      ],
      'front-bearing': [
        'Rolamento dianteiro',
        'Apoia o eixo no lado de acionamento. A vista apresenta um exemplo de mancal de rolamento.',
        'É o anel pequeno entre o rotor e a tampa no lado da ponta de eixo.',
      ],
      'rear-bearing': [
        'Rolamento traseiro',
        'Apoia o eixo no lado oposto ao acionamento. A construção do mancal varia conforme a configuração.',
        'Na vista explodida, fica entre o rotor e a tampa do lado oposto ao acionamento.',
      ],
      fan: [
        'Ventilador interno',
        'Movimenta ar pelo motor durante o funcionamento. A geometria do impulsor é ilustrativa.',
        'As pás curvas se distribuem ao redor de um cubo central.',
      ],
      'ventilation-hood': [
        'Capô de ventilação WPII',
        'Conduz o ar de refrigeração pelo conjunto superior e ajuda a proteger as aberturas contra intempéries.',
        'A cobertura retangular acima da carcaça reúne os painéis de passagem de ar.',
      ],
      'terminal-box': [
        'Caixa de ligação principal',
        'Abriga os terminais de alimentação do estator. A disposição interna é ilustrativa.',
        'É o compartimento lateral maior. Ao afastar a tampa, os terminais ficam visíveis.',
      ],
      'terminal-lid': [
        'Tampa da caixa de ligação',
        'Fecha o compartimento dos terminais de alimentação.',
        'É o painel que se separa da abertura da caixa principal na vista explodida.',
      ],
      'auxiliary-box': [
        'Caixa auxiliar',
        'Abriga ligações auxiliares, como as de sensores, conforme a configuração fornecida.',
        'É a caixa menor fixada na lateral da carcaça.',
      ],
    },
  },
  'en-US': {
    assembly: 'W60 family exploded drawing (WEG, pp. 62–63)',
    airflow: 'WPII ventilation cutaway (WEG, fig. 18)',
    type: 'Motor type',
    frame: 'Reference frame',
    cooling: 'Cooling',
    coolingValue: 'IC01 · Open self-ventilated (WPII)',
    poles: 'Poles',
    mountingValue: 'IM B3 · Horizontal shaft, foot-mounted',
    terminal: 'Main terminal box',
    terminalValue: 'Right-hand side, viewed from the drive end',
    provenance:
      'Exterior reconstructed from the 315G_F_RIGHT 2D drawing. Internal view is illustrative, with no verified industrial dimensions.',
    catalog: 'WEG W60 technical catalog',
    manual: 'WEG horizontal W60 manual',
    drawings: 'WEG drawing library',
    parts: {
      housing: [
        'Frame',
        'Supports the stator and locates the end shields. The feet attach the motor to a base.',
        'The central blue casting has mounting feet and large openings at both ends.',
      ],
      'front-cover': [
        'Drive-end shield',
        'Closes the drive end of the frame and supports the drive-end bearing.',
        'Look for the ribbed disc around the shaft extension that projects from the motor.',
      ],
      'rear-cover': [
        'Non-drive-end shield',
        'Closes the opposite end of the frame and supports the non-drive-end bearing.',
        'It closes the end opposite the shaft extension that drives the load.',
      ],
      stator: [
        'Wound stator',
        'The laminated core carries the three-phase winding that creates the rotating magnetic field.',
        'Copper-colored bundles curve around both ends of the hollow core.',
      ],
      rotor: [
        'Squirrel-cage rotor',
        'Currents induced in the conductive bars and their end rings produce torque.',
        'The cylinder fits inside the stator. Its lamination stacks and end rings stand out in the exploded view.',
      ],
      shaft: [
        'Shaft',
        'Transmits torque to the driven machine. The shaft extension shows a keyed connection.',
        'The long metal shaft has stepped diameters and a keyed extension.',
      ],
      'front-bearing': [
        'Drive-end bearing',
        'Supports the shaft at the drive end. The view shows an example of a rolling bearing.',
        'Look for the small ring between the rotor and the shield on the shaft-extension side.',
      ],
      'rear-bearing': [
        'Non-drive-end bearing',
        'Supports the opposite end of the shaft. Bearing construction varies by configuration.',
        'In the exploded view it sits between the rotor and the shield opposite the drive end.',
      ],
      fan: [
        'Internal fan',
        'Moves air through the running motor. Impeller geometry is illustrative.',
        'Curved blades radiate from a central hub.',
      ],
      'ventilation-hood': [
        'WPII ventilation hood',
        'Routes cooling air through the upper assembly and helps shield the openings from weather.',
        'The rectangular enclosure above the frame has panels for airflow.',
      ],
      'terminal-box': [
        'Main terminal box',
        'Houses the stator supply terminals. The internal layout is illustrative.',
        'The larger side compartment exposes its terminals when the cover moves away.',
      ],
      'terminal-lid': [
        'Terminal box cover',
        'Closes the supply terminal compartment.',
        'This panel moves away from the main terminal box opening in the exploded view.',
      ],
      'auxiliary-box': [
        'Auxiliary terminal box',
        'Houses auxiliary connections, such as sensor connections, depending on the configuration.',
        'This is the smaller box mounted on the side of the frame.',
      ],
    },
  },
}

export function w60Part(locale: keyof typeof w60Messages, id: string) {
  const parts = w60Messages[locale].parts
  return Object.hasOwn(parts, id) ? parts[id as keyof typeof parts] : undefined
}
