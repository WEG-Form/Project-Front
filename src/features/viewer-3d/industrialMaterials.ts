import type { CadEntry } from './model'

export type IndustrialQuality = 'balanced' | 'performance'

const surfaces = {
  shaft: { color: '#a4abb3', metalness: 1, roughness: 0.24 },
  machinedFace: { color: '#a2aab4', metalness: 0.93, roughness: 0.36 },
  enclosure: { color: '#23282f', metalness: 0, roughness: 0.56 },
} as const

export const industrialMaterials = {
  ...surfaces,
  odPaint: { color: '#273c78', metalness: 0, roughness: 0.43, grainMm: 0.5 },
  epPaint: { color: '#242b2d', metalness: 0, roughness: 0.46, grainMm: 0.39 },
  odgPaint: { color: '#2c407c', metalness: 0, roughness: 0.47, grainMm: 0.55 },
} as const

type Tuple4 = readonly [number, number, number, number]
type Finish = {
  glb: string
  paint: {
    color: string
    metalness: number
    roughness: number
    grainMm: number
  }
  metal: Tuple4
  shaftDepth: number
  terminal?: Tuple4
}

// Masks in model-space millimetres, relative to the minimum of each verified mesh.
// Metal uses axial depth, Y/Z centre and radius. Terminal uses the X interval, minimum Z and minimum Y.
const finishes: Readonly<Record<string, Finish>> = {
  '687e3390811fac7918158fd311c6e0b2bcfa394b3ddf708acb0283ee58b78a13': {
    paint: industrialMaterials.odPaint,
    glb: 'e401febcdfdeae5d344320d7e474a603c32a9b6d86ad95925916761cb9674dc1',
    metal: [32.1, 56, 56, 17],
    shaftDepth: 23,
    terminal: [51, 122, 112, 24],
  },
  '5e2319b4d4961c4d10bfe55fd56ca257c872adc780191f43b5fc59261ac23f09': {
    paint: industrialMaterials.odPaint,
    glb: '8bb19b3122ce49fdd0dcb09f1f2ea40eb3d4973bb01769162a15d8163a86f818',
    metal: [25, 55.25, 55.25, 37],
    shaftDepth: 20,
    terminal: [51, 122, 111, 24],
  },
  '632999180c1296f61e0d53455cb23cc5f2c0d08c4a10f3963528ae01d9bb178c': {
    paint: industrialMaterials.epPaint,
    glb: 'caa4853175292106d5aa0156cc0cab79913a9ba4a1a84bc671efe0bf7fb1226d',
    metal: [26.5, 50, 49.5, 33],
    shaftDepth: 20,
  },
  '45d609d3306bfdef1c9ab68f30307ee300e1dbfca9c51b1ddc481921af99cd3c': {
    paint: industrialMaterials.odgPaint,
    glb: 'f87bae217076f95bfeab855b8184ff8d7b8f9159b41142cbc5a67d07c1c1c38c',
    metal: [3.7, 63.5, 67.5, 33],
    shaftDepth: -2, // Recessed output with no protruding shaft at the front.
    terminal: [109, 181, 123, 95],
  },
}

export function industrialFinishFor(entry: CadEntry) {
  const preset = finishes[entry.source.stepSha256]
  return preset?.glb === entry.glbSha256 ? preset : undefined
}

export function industrialQuality(): IndustrialQuality {
  return typeof window !== 'undefined' &&
    window.matchMedia('(max-width: 700px), (pointer: coarse)').matches
    ? 'performance'
    : 'balanced'
}
