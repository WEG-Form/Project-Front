import { MeshStandardMaterial } from 'three'
import { requireValue, scalar } from './validation.mjs'

// Illustrative PBR appearance; these values are not measured material properties.
export const industrialFinishes = Object.freeze({
  varnish: 'enamelled-copper',
  insulation: 'winding-insulation',
  shieldSteel: 'pressed-steel',
  lamination: 'laminated-steel',
  enamel: 'painted-sheet-steel',
  machinedFace: 'machined-steel',
  plate: 'printed-metal',
  paint: 'painted-metal',
  rim: 'painted-metal',
  steel: 'machined-steel',
  polished: 'machined-steel',
  core: 'laminated-steel',
  copper: 'copper',
  cage: 'aluminum',
  polymer: 'polymer',
  seal: 'rubber',
  brass: 'brass',
})

export function createIndustrialMaterials(detail = 'studio', overrides = {}) {
  requireValue(['baseline', 'studio'].includes(detail), 'material detail')
  const studio = detail === 'studio'
  const presets = {
    varnish: [0xca7141, 0.53, 0.31],
    insulation: [0xe2c99c, 0, 0.62],
    shieldSteel: [0xbebbb0, 0.85, 0.36],
    lamination: [0x777a77, 0.76, 0.37],
    enamel: [0x195478, 0, 0.33],
    machinedFace: [0xb3b6b5, 0.76, 0.44],
    plate: [0xffffff, 0.54, 0.41],
    paint: [studio ? 0x15486b : 0x1f5282, 0, 0.39],
    rim: [studio ? 0x1c3650 : 0x214364, 0, 0.45],
    steel: [0x95a4b1, 0.88, 0.32],
    polished: [studio ? 0x9aa8b4 : 0xafbbc5, 1, 0.2],
    core: [0x48515a, 0.62, 0.44],
    copper: [0xbe5d35, 0.73, 0.33],
    cage: [studio ? 0xb3b6b6 : 0x818b96, 0.75, 0.38],
    polymer: [0x242b34, 0, 0.52],
    seal: [0x1b2129, 0, 0.65],
    brass: [0xb89251, 0.8, 0.35],
  }
  requireValue(
    overrides &&
      typeof overrides === 'object' &&
      !Array.isArray(overrides) &&
      Object.keys(overrides).every((key) => Object.hasOwn(presets, key)),
    'material override key',
  )
  return Object.fromEntries(
    Object.entries(presets).map(([name, values]) => {
      requireValue(
        overrides[name] === undefined ||
          (overrides[name] &&
            typeof overrides[name] === 'object' &&
            !Array.isArray(overrides[name])),
        'material override',
      )
      const parameters = {
        color: values[0],
        metalness: values[1],
        roughness: values[2],
        ...overrides[name],
      }
      requireValue(
        Object.keys(parameters).every((key) =>
          ['color', 'metalness', 'roughness'].includes(key),
        ),
        'material properties',
      )
      requireValue(Number.isInteger(parameters.color), 'material color')
      scalar(parameters.color, 'material color', 0, 0xffffff)
      scalar(parameters.metalness, 'metalness', 0, 1)
      scalar(parameters.roughness, 'roughness', 0, 1)
      return [name, new MeshStandardMaterial({ name, ...parameters })]
    }),
  )
}
