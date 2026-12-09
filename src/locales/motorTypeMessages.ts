export const componentTypes = {
  housing: 'structure',
  'front-cover': 'structure',
  'rear-cover': 'structure',
  stator: 'electromagnetic',
  rotor: 'electromagnetic',
  shaft: 'rotation',
  'front-bearing': 'rotation',
  'rear-bearing': 'rotation',
  fan: 'cooling',
  'fan-cover': 'cooling',
  'ventilation-hood': 'cooling',
  'terminal-box': 'connections',
  'terminal-lid': 'connections',
  'auxiliary-box': 'connections',
} as const

export function componentType(id: string) {
  return Object.hasOwn(componentTypes, id)
    ? componentTypes[id as keyof typeof componentTypes]
    : undefined
}

export const motorTypeMessages = {
  'pt-BR': {
    configuration: 'Configuração',
    induction: 'Indução trifásica',
    w22: 'IC411 · Fechado com ventilador · W22',
    w60: 'IC01 · Aberto WPII · W60',
    groups: {
      structure: 'Estrutura e montagem',
      electromagnetic: 'Conjunto eletromagnético',
      rotation: 'Eixo e mancais',
      cooling: 'Refrigeração',
      connections: 'Ligações elétricas',
    },
  },
  'en-US': {
    configuration: 'Configuration',
    induction: 'Three-phase induction',
    w22: 'IC411 · Enclosed fan-cooled · W22',
    w60: 'IC01 · Open WPII · W60',
    groups: {
      structure: 'Structure and mounting',
      electromagnetic: 'Electromagnetic assembly',
      rotation: 'Shaft and bearings',
      cooling: 'Cooling',
      connections: 'Electrical connections',
    },
  },
}
