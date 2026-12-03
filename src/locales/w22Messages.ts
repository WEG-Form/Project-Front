export const w22ModelId = 'w22-educational'
export const w22FamilyPoster =
  'https://static.weg.net/medias/downloadcenter/he2/hd3/WEG-vista-explodida-do-motor-trifasico-w22-premium-efficiency-ie3-50009253-banner-portuguese-web.pdf'

export const w22Messages = {
  'pt-BR': {
    title: 'W22 · Modelo educativo',
    status:
      'Modelo educativo com proporções ilustrativas. O catálogo identifica conceitos da família W22.',
    concept: 'Conceito no catálogo',
    reference: 'Vista explodida oficial da família W22',
    parts: {
      housing: [
        'Carcaça',
        'Sustenta o conjunto e protege o estator. As aletas ampliam a superfície de troca de calor.',
      ],
      stator: [
        'Estator bobinado',
        'Os enrolamentos fixos produzem o campo magnético girante. As extremidades dos enrolamentos ficam visíveis na vista explodida.',
      ],
      rotor: [
        'Rotor',
        'O campo do estator induz correntes no rotor e produz torque no conjunto girante.',
      ],
      shaft: [
        'Eixo',
        'Transmite torque à carga. A chaveta mostra um exemplo de encaixe mecânico.',
      ],
      'front-bearing': [
        'Rolamento dianteiro',
        'Apoia o eixo no lado de acionamento e permite sua rotação.',
      ],
      'rear-bearing': [
        'Rolamento traseiro',
        'Apoia o eixo no lado da ventilação.',
      ],
      'front-cover': [
        'Tampa dianteira',
        'Fecha a carcaça e aloja o rolamento do lado de acionamento.',
      ],
      'rear-cover': [
        'Tampa traseira',
        'Fecha a carcaça no lado oposto ao acionamento e aloja o rolamento traseiro.',
      ],
      fan: [
        'Ventilador',
        'Movimenta o ar sobre a carcaça para ajudar a remover calor.',
      ],
      'fan-cover': [
        'Proteção do ventilador',
        'Protege a área das pás e ajuda a conduzir o fluxo de ar.',
      ],
      'terminal-box': [
        'Caixa de ligação',
        'Abriga a placa de bornes. A vista explodida permite localizar os terminais representados.',
      ],
      'terminal-lid': [
        'Tampa da caixa de ligação',
        'Fecha a caixa de ligação e protege o acesso aos terminais.',
      ],
    },
  },
  'en-US': {
    title: 'W22 · Educational model',
    status:
      'Educational model with illustrative proportions. Catalog links identify W22 family concepts.',
    concept: 'Catalog concept',
    reference: 'Official W22 family exploded view',
    parts: {
      housing: [
        'Housing',
        'Supports the assembly and protects the stator. Cooling fins increase the heat-transfer surface.',
      ],
      stator: [
        'Wound stator',
        'The stationary windings create a rotating magnetic field. The ends of the windings are visible in the exploded view.',
      ],
      rotor: [
        'Rotor',
        'The stator field induces currents in the rotor and produces torque in the rotating assembly.',
      ],
      shaft: [
        'Shaft',
        'Transmits torque to the load. The key shows an example of a mechanical fit.',
      ],
      'front-bearing': [
        'Front bearing',
        'Supports the shaft at the drive end and lets it rotate.',
      ],
      'rear-bearing': [
        'Rear bearing',
        'Supports the shaft at the cooling end.',
      ],
      'front-cover': [
        'Front end shield',
        'Closes the housing and supports the drive-end bearing.',
      ],
      'rear-cover': [
        'Rear end shield',
        'Closes the housing at the non-drive end and supports the rear bearing.',
      ],
      fan: ['Fan', 'Moves air over the housing to help remove heat.'],
      'fan-cover': ['Fan guard', 'Guards the blades and helps guide airflow.'],
      'terminal-box': [
        'Terminal box',
        'Houses the terminal board. The exploded view shows where the illustrated terminals sit.',
      ],
      'terminal-lid': [
        'Terminal box cover',
        'Closes the terminal box and protects access to the terminals.',
      ],
    },
  },
}

export function w22Part(locale: keyof typeof w22Messages, id: string) {
  const parts = w22Messages[locale].parts
  return Object.hasOwn(parts, id) ? parts[id as keyof typeof parts] : undefined
}
