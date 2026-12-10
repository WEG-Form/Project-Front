import { Path, Shape } from 'three'
import { drill, fastener, rectangularProfile } from './motorGeometry.mjs'
import {
  Assembly,
  box,
  disc,
  endFace,
  screwThread,
  tau,
  washer,
} from './industrial-modeling/inspectionAssembly.mjs'

// Family outlines and mounting variants follow the public WEG catalog references
// in catalogVariants.ts. Viewer proportions are illustrative.
const finishes = {
  'cast-blue': [0x245779, 0.38, 0.48],
  'washdown-steel': [0xa9acad, 0.74, 0.31],
  'enamel-black': [0x31373b, 0.18, 0.49],
}
const variants = [
  ['w21xdb-b14', 'W21Xdb B14D', 'cast-blue', { flange: 'face' }],
  ['w21xdb-b3', 'W21Xdb B3D', 'cast-blue', { feet: true }],
  ['w21xdb-b34', 'W21Xdb B34D', 'cast-blue', { flange: 'face', feet: true }],
  ['w21xdb-b35', 'W21Xdb B35D', 'cast-blue', { flange: 'outer', feet: true }],
  ['w22-b5', 'W22 B5D', 'cast-blue', { flange: 'outer' }],
  ['w22-b3', 'W22 B3D', 'cast-blue', { feet: true }],
  [
    'w23-sync-b3',
    'W23 Sync+ B3T',
    'cast-blue',
    { feet: true, boxTop: true, length: 2.45 },
  ],
  [
    'w50-tefc',
    'W50 IC411',
    'cast-blue',
    { feet: true, length: 2.9, radius: 1.02 },
  ],
  [
    'w60-ic611',
    'W60 IC611',
    'cast-blue',
    { feet: true, length: 3.1, radius: 0.92, exchanger: true },
  ],
  [
    'w01-odp',
    'W01 IC01',
    'enamel-black',
    { feet: true, smooth: true, open: true, radius: 0.55 },
  ],
  [
    'w01-tefc',
    'W01 IC411',
    'enamel-black',
    { feet: true, smooth: true, radius: 0.55 },
  ],
  [
    'shark-washdown',
    'Shark TEFC',
    'washdown-steel',
    { feet: true, smooth: true, flange: 'face', radius: 0.78 },
  ],
  [
    'w22-brake-b5',
    'W22 Motofreio B5D',
    'cast-blue',
    { flange: 'outer', brake: true },
  ],
]

const around = (count, callback) => {
  for (let i = 0; i < count; i++) callback((i * tau) / count)
}
const axial = (geometry) => geometry.rotateZ(-Math.PI / 2)
const flange = (radius, bolts, boltCircle, thickness, vents = false) => {
  const shape = new Shape()
  shape.absarc(0, 0, radius, 0, tau, false)
  drill(shape, 0, 0, radius * 0.23)
  around(bolts, (a) =>
    drill(
      shape,
      Math.cos(a) * boltCircle,
      Math.sin(a) * boltCircle,
      radius * 0.055,
    ),
  )
  if (vents)
    around(6, (a) => {
      const slot = new Path()
      slot.absarc(0, 0, radius * 0.37, a - 0.23, a + 0.23, false)
      slot.absarc(0, 0, radius * 0.69, a + 0.23, a - 0.23, true)
      slot.closePath()
      shape.holes.push(slot)
    })
  return endFace(shape, thickness, 0.009).rotateY(Math.PI / 2)
}

async function motor([id, name, finish, options]) {
  const motor = new Assembly(id, name, { finishes, maxMeshes: 30 })
  const {
    length = 2.1,
    radius = 0.73,
    feet,
    smooth,
    open,
    exchanger,
    brake,
    boxTop,
  } = options
  const half = length / 2
  motor.component('housing', 'Frame', [0, 0], (add) => {
    add(finish, axial(disc(radius * 0.96, length)))
    if (!smooth && !exchanger)
      around(28, (a) => {
        add(
          finish,
          box(length - 0.2, 0.16, 0.045, 0.011).rotateX(a),
          0,
          Math.cos(a) * radius,
          Math.sin(a) * radius,
        )
      })
    if (exchanger)
      for (const side of [-1, 1]) {
        add(
          finish,
          box(length, radius * 1.25, 0.16, 0.026),
          0,
          -0.09,
          side * radius * 0.85,
        )
        add(
          finish,
          box(length - 0.18, 0.12, 0.22, 0.02),
          0,
          0.45,
          side * radius,
        )
      }
    if (feet)
      for (const side of [-1, 1]) {
        const sole = rectangularProfile(length * 0.84, radius * 0.57, 0.06)
        for (const x of [-half * 0.66, half * 0.66]) drill(sole, x, 0, 0.067)
        add(
          finish,
          endFace(sole, 0.12).rotateX(-Math.PI / 2),
          0,
          -radius * 1.17,
          side * radius * 0.8,
        )
        add(
          finish,
          box(length * 0.74, 0.3, 0.15, 0.02),
          0,
          -radius,
          side * radius * 0.8,
        )
      }
  })
  motor.component('drive-end', 'Drive-end shield', [-3.1, -0.55], (add) => {
    const factor = options.flange === 'outer' ? 1.23 : 1.0
    add(
      finish,
      flange(radius * factor, 4, radius * factor * 0.86, 0.16, open),
      -half - 0.06,
    )
    const rim = radius * (options.flange ? 0.71 : 0.44)
    add(finish, axial(washer(radius * 0.25, rim, 0.12)), -half - 0.165)
    if (!options.flange)
      around(8, (a) =>
        add(
          finish,
          box(0.11, radius * 0.41, 0.04, 0.007).rotateX(a),
          -half - 0.1,
          Math.cos(a) * radius * 0.59,
          Math.sin(a) * radius * 0.59,
        ),
      )
  })
  motor.component('shaft', 'Shaft', [-2.6, 1.65], (add) => {
    add('ground-steel', axial(disc(radius * 0.18, 0.76)), -half - 0.47)
    add('ground-steel', axial(disc(radius * 0.225, 0.12)), -half - 0.18)
    add(
      'bearing-steel',
      box(0.36, 0.032, radius * 0.11, 0.008),
      -half - 0.48,
      radius * 0.18,
    )
  })
  motor.component(
    'cooling',
    open ? 'Vented rear shield' : 'Fan cover',
    [3.0, -0.55],
    (add) => {
      add(finish, axial(washer(radius * 0.81, radius, 0.34)), half + 0.17)
      add(
        finish,
        flange(radius * 0.95, 4, radius * 0.83, 0.044, true),
        half + 0.33,
      )
      add(finish, axial(disc(radius * 0.26, 0.046)), half + 0.33)
    },
  )
  motor.component('terminal-box', 'Terminal box', [-0.4, 2.2], (add) => {
    const y = boxTop ? radius + 0.16 : radius * 0.39
    const z = boxTop ? 0 : radius * 0.94
    add(finish, box(radius * 1.05, 0.41, radius * 0.7, 0.043), 0.14, y, z)
    add(
      finish,
      box(radius * 1.12, 0.43, 0.11, 0.035),
      0.14,
      y,
      z + radius * 0.38,
    )
    for (const x of [-0.37, 0.37])
      for (const dy of [-0.14, 0.14])
        add(
          finish,
          fastener(0.04, 0.025).rotateX(Math.PI / 2),
          0.14 + x * radius,
          y + dy,
          z + radius * 0.38 + 0.062,
        )
  })
  if (brake)
    motor.component('brake', 'Brake pack', [3.65, 2.5], (add) => {
      add(finish, axial(washer(radius * 0.22, radius * 0.8, 0.16)), half + 0.06)
      add(
        'ground-steel',
        axial(washer(radius * 0.23, radius * 0.64, 0.047)),
        half + 0.14,
      )
    })
  if (exchanger)
    motor.component(
      'heat-exchanger',
      'Air-to-air heat exchanger',
      [0.1, 4.55],
      (add) => {
        add(
          finish,
          box(length * 1.03, 0.8, radius * 2.17, 0.045),
          0,
          radius + 0.24,
        )
        add(
          finish,
          box(length * 1.06, 0.045, radius * 2.22, 0.013),
          0,
          radius + 0.66,
        )
        for (const y of [-0.18, 0, 0.18])
          for (const z of [-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66])
            add(
              'graphite-polymer',
              axial(disc(0.05, 0.024, 20)),
              half * 1.035,
              radius + 0.24 + y,
              z,
            )
      },
    )
  await motor.save()
}

for (const variant of variants) await motor(variant)

const parts = [
  [
    'w22-bearing-retainer',
    'Bearing retainer',
    (add) => {
      add('ground-steel', flange(0.9, 4, 0.76, 0.14))
      add('ground-steel', axial(washer(0.21, 0.37, 0.22)))
    },
  ],
  [
    'w22-drain',
    'Drain plug',
    (add) => {
      add('ground-steel', disc(0.36, 0.19, 6), 0, -0.25)
      add('ground-steel', disc(0.22, 0.46))
      add('ground-steel', screwThread(0.215, 0.038, 0.09, 4), 0, -0.12)
    },
  ],
  [
    'w22-grease-fitting',
    'Grease fitting',
    (add) => {
      add('ground-steel', disc(0.25, 0.18, 6))
      add('ground-steel', disc(0.14, 0.56))
      add('ground-steel', screwThread(0.14, 0.024, 0.068, 3), 0, -0.29)
      add('ground-steel', disc(0.18, 0.085), 0, 0.3)
    },
  ],
  [
    'w22-shaft-key',
    'Parallel key',
    (add) => add('ground-steel', box(1.6, 0.21, 0.3, 0.08)),
  ],
  [
    'w22-shaft-seal',
    'Shaft seal',
    (add) => {
      add('graphite-polymer', washer(0.52, 0.88, 0.24))
      add('ground-steel', washer(0.69, 0.83, 0.035), 0, -0.118)
      add('graphite-polymer', washer(0.48, 0.59, 0.085), 0, 0.06)
    },
  ],
]

for (const [id, name, geometry] of parts) {
  const item = new Assembly(id, name)
  item.component(id, name, [0, 0], geometry)
  await item.save()
}
