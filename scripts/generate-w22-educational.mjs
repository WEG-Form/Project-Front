import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { format } from 'prettier'
import { Group, Mesh, MeshStandardMaterial, Scene, Shape } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { embedIndustrialMaps, setFinishUv } from './industrialTexture.mjs'
import {
  castFin,
  liftingEye,
  rearGrille,
  shield,
  terminalDetail,
} from './w22StudioGeometry.mjs'
import {
  bearing,
  box,
  circle,
  consolidate,
  curvedTube,
  drill,
  extrude,
  fastener,
  foil,
  radials,
  rectangularProfile,
  revolution,
  ring,
  steppedShaft,
} from './motorGeometry.mjs'

// Original, proportioned learning model. Coordinates and repetition counts are illustrative.
const studio = process.argv.includes('--studio')
const palettes = {
  paint: [studio ? 0x194366 : 0x1f5282, 0, 0.39],
  rim: [studio ? 0x1c3650 : 0x214364, 0, 0.45],
  steel: [0x95a4b1, 0.88, 0.32],
  polished: [studio ? 0x9aa8b4 : 0xafbbc5, 1, 0.2],
  core: [0x48515a, 0.62, 0.44],
  copper: [0xbe5d35, 0.73, 0.33],
  cage: [0x818b96, 0.75, 0.38],
  polymer: [0x242b34, 0, 0.52],
  seal: [0x1b2129, 0, 0.65],
  brass: [0xb89251, 0.8, 0.35],
}
const materials = Object.fromEntries(
  Object.entries(palettes).map(([name, [color, metalness, roughness]]) => [
    name,
    new MeshStandardMaterial({ name, color, metalness, roughness }),
  ]),
)

const root = new Group()
root.name = 'W22 educational assembly'
const components = []
let triangles = 0
let meshes = 0

function part(id, position, spread, concept, build) {
  const group = new Group()
  group.name = id
  group.position.set(...position)
  group.userData.cadComponentId = id
  const surfaces = new Map()
  build((finish, shape) => {
    const shapes = surfaces.get(finish) ?? []
    shapes.push(shape)
    surfaces.set(finish, shapes)
  })
  for (const [finish, shapes] of surfaces) {
    const geometry = consolidate(
      studio ? shapes.map((shape) => setFinishUv(shape, finish)) : shapes,
      studio,
    )
    triangles += geometry.index.count / 3
    meshes++
    const mesh = new Mesh(geometry, materials[finish])
    mesh.name = `${id}-${finish}`
    group.add(mesh)
  }
  components.push({
    id,
    sourcePath: `0.${root.children.length}`,
    name: id,
    spread,
    concept,
    materials: [...surfaces.keys()],
    originalTransform: {
      position,
      quaternion: [0, 0, 0, 1],
      scale: [1, 1, 1],
    },
  })
  root.add(group)
}

part('housing', [0, 0, 0], [0, 0, 0], 'w22-housing', (add) => {
  add(
    'paint',
    revolution(
      [
        [0.82, -1.23],
        [1.02, -1.23],
        [1.065, -1.18],
        [1.065, -1.06],
        [1, -0.99],
        [1, 0.96],
        [1.06, 1.03],
        [1.06, 1.15],
        [1.02, 1.21],
        [0.82, 1.21],
        [0.82, -1.23],
      ],
      64,
    ),
  )
  const fin = studio
    ? castFin()
    : foil(
        [
          [-1.08, 0.98],
          [-0.96, 1.105],
          [-0.65, 1.14],
          [0.69, 1.14],
          [1.04, 1.05],
          [1.09, 0.98],
        ],
        0.062,
        0.013,
      ).translate(0, 0, -0.031)
  const fins = studio ? 30 : 24
  for (let i = 0; i < fins; i++) {
    const angle = (circle * (i + 0.5)) / fins
    if (Math.cos(angle) > -0.84 && (!studio || Math.cos(angle) < 0.94))
      add('paint', fin.clone().rotateX(angle))
  }
  fin.dispose()
  for (const z of [-0.68, 0.68]) {
    const foot = rectangularProfile(2.15, 0.45, 0.08)
    for (const x of [-0.82, 0.82]) drill(foot, x, 0, 0.095)
    add(
      'paint',
      extrude(foot, 0.115, studio ? 0.026 : 0.015)
        .rotateX(-Math.PI / 2)
        .translate(0, -1.28, z),
    )
    for (const x of [-0.7, 0.7]) {
      add(
        'paint',
        foil(
          [
            [-0.2, -1.15],
            [0.22, -1.15],
            [0.13, -0.67],
            [-0.11, -0.71],
          ],
          0.17,
          studio ? 0.034 : 0.012,
        ).translate(x, 0, z - 0.085),
      )
    }
  }
  add(
    'paint',
    extrude(rectangularProfile(0.94, 0.54, 0.09), 0.12, 0.025)
      .rotateX(-Math.PI / 2)
      .translate(-0.18, 1.04, 0.1),
  )
  if (studio) {
    liftingEye(add)
    add('rim', ring(0.835, 1.044, 0.032, 0.007, 64).translate(-1.218, 0, 0))
    add('rim', ring(0.835, 1.044, 0.032, 0.007, 64).translate(1.188, 0, 0))
  }
})

part('stator', [0, 0, 0], [0.1, 2.3, 0], 'w22-wound-stator', (add) => {
  add('core', ring(0.545, 0.803, 1.72, 0.02))
  const stacks = studio
    ? Array.from({ length: 22 }, (_, i) => (i - 10.5) * 0.078)
    : [-0.86, -0.76, -0.48, -0.18, 0.18, 0.48, 0.76, 0.86]
  for (const x of stacks) {
    add(
      'steel',
      ring(
        studio ? 0.791 : 0.569,
        0.816,
        studio ? 0.012 : 0.026,
        0.005,
        studio ? 32 : 40,
      ).translate(x, 0, 0),
    )
  }
  radials(24, box(0, 0.557, 0, 1.62, 0.052, 0.058), (tooth) =>
    add('core', tooth),
  )
  for (const end of [-1, 1]) {
    for (const layer of [0, 1]) {
      const turn = curvedTube(
        [
          [end * 0.77, 0.586 + layer * 0.056, -0.075],
          [end * (0.96 + layer * 0.04), 0.651 + layer * 0.049, -0.058],
          [end * (1.02 + layer * 0.035), 0.688 + layer * 0.041, 0],
          [end * (0.95 + layer * 0.04), 0.655 + layer * 0.046, 0.064],
          [end * 0.77, 0.583 + layer * 0.059, 0.076],
        ],
        0.029,
        9,
        6,
      )
      radials(18, turn, (endTurn) => add('copper', endTurn), layer * 0.12)
    }
  }
})

part('rotor', [0, 0, 0], [0.1, 0.25, 2.45], 'w22-rotor', (add) => {
  add('core', ring(0.2, 0.494, 1.68, 0.02))
  for (const x of [-0.88, 0.88])
    add('cage', ring(0.2, 0.477, 0.15, 0.022).translate(x, 0, 0))
  const pole = curvedTube(
    [
      [-0.78, 0.481, -0.042],
      [0, 0.492, 0],
      [0.78, 0.481, 0.042],
    ],
    0.021,
    5,
    5,
  )
  radials(22, pole, (bar) => add('cage', bar))
  for (const x of [-0.64, -0.32, 0, 0.32, 0.64])
    add('steel', ring(0.479, 0.499, 0.018, 0.003).translate(x, 0, 0))
})

part('shaft', [0, 0, 0], [0, -0.4, 3.87], null, (add) => {
  add(
    'polished',
    steppedShaft([
      [0.154, -2.13],
      [0.18, -2.085],
      [0.18, -1.46],
      [0.205, -1.43],
      [0.205, -1.09],
      [0.226, -1.06],
      [0.226, 1.04],
      [0.193, 1.1],
      [0.193, 1.4],
      [0.155, 1.46],
      [0.155, 1.73],
      [0.115, 1.77],
      [0.115, 1.88],
    ]),
  )
  add(
    'steel',
    extrude(rectangularProfile(0.37, 0.062, 0.028), 0.036, 0.006)
      .rotateX(-Math.PI / 2)
      .translate(-1.86, 0.163, 0),
  )
})

part(
  'front-bearing',
  [-1.16, 0, 0],
  [-1.88, 0.22, 1.4],
  'w22-front-bearing',
  (add) => bearing(0.203, 0.33, 0.13, add),
)
part(
  'rear-bearing',
  [1.16, 0, 0],
  [1.82, -0.54, 1.55],
  'w22-rear-bearing',
  (add) => bearing(0.192, 0.32, 0.13, add),
)

function endCover(add, direction) {
  if (studio) {
    shield(add, direction > 0)
    return
  }
  const shell = revolution(
    [
      [0.213, -0.2],
      [0.32, -0.2],
      [0.4, -0.15],
      [0.72, -0.12],
      [0.884, -0.066],
      [1.01, 0.024],
      [1.061, 0.076],
      [1.061, 0.17],
      [1.0, 0.21],
      [0.826, 0.21],
      [0.826, 0.14],
      [0.683, 0.115],
      [0.3, 0.125],
      [0.213, 0.105],
      [0.213, -0.2],
    ],
    64,
  )
  const turn = (shape) => (direction > 0 ? shape.rotateY(Math.PI) : shape)
  add('paint', turn(shell))
  add('rim', turn(ring(0.99, 1.065, 0.03, 0.007).translate(0.17, 0, 0)))
  add('steel', turn(ring(0.193, 0.285, 0.043, 0.01).translate(-0.216, 0, 0)))
  radials(
    6,
    foil(
      [
        [-0.181, 0.39],
        [-0.094, 0.867],
        [-0.037, 0.924],
        [-0.071, 0.69],
        [-0.148, 0.426],
      ],
      0.052,
    ).translate(0, 0, -0.026),
    (rib) => add('paint', turn(rib)),
    0.26,
  )
  radials(
    6,
    steppedShaft(
      [
        [0.089, -0.068],
        [0.107, -0.051],
        [0.107, 0.031],
        [0.087, 0.055],
      ],
      16,
    ).translate(0, 0.955, 0),
    (boss) => add('paint', turn(boss)),
    0.26,
  )
  radials(
    6,
    fastener(0.064).translate(-0.109, 0.955, 0),
    (bolt) => add('steel', turn(bolt)),
    0.26,
  )
  radials(
    6,
    ring(0.04, 0.08, 0.02, 0.004, 14).translate(-0.073, 0.955, 0),
    (washer) => add('steel', turn(washer)),
    0.26,
  )
}

part('front-cover', [-1.41, 0, 0], [-2.25, 0, 0], 'w22-front-cover', (add) =>
  endCover(add, -1),
)
part('rear-cover', [1.39, 0, 0], [1.62, 0, 0], 'w22-rear-cover', (add) =>
  endCover(add, 1),
)

part('fan', [1.66, 0, 0], [2.47, 0.22, 0.21], 'w22-fan', (add) => {
  add('polymer', ring(0.154, 0.293, 0.22, 0.022))
  const blade = foil(
    [
      [-0.1, 0.26],
      [-0.085, 0.61],
      [0.02, 0.767],
      [0.12, 0.81],
      [0.119, 0.69],
      [0.059, 0.49],
      [0.08, 0.265],
    ],
    0.075,
    0.012,
  )
  radials(9, blade.rotateY(-0.35).translate(0, 0, -0.031), (shape) =>
    add('polymer', shape),
  )
})

part('fan-cover', [1.83, 0, 0], [3.25, 0, 0], 'w22-fan-cover', (add) => {
  add(
    'paint',
    revolution(
      [
        [0.886, -0.31],
        [1.025, -0.31],
        [1.053, -0.27],
        [1.06, 0.13],
        [1.018, 0.2],
        [0.958, 0.26],
        [0.872, 0.28],
        [0.872, 0.22],
        [0.921, 0.205],
        [0.984, 0.14],
        [0.991, -0.24],
        [0.886, -0.31],
      ],
      64,
    ),
  )
  if (studio) rearGrille(add)
  else {
    const grill = new Shape()
    grill.absarc(0, 0, 0.91, 0, circle)
    for (const [count, radius, bore] of [
      [8, 0.293, 0.053],
      [16, 0.493, 0.064],
      [22, 0.72, 0.073],
    ]) {
      for (let i = 0; i < count; i++) {
        const angle = (circle * (i + 0.5)) / count
        drill(grill, radius * Math.cos(angle), radius * Math.sin(angle), bore)
      }
    }
    add(
      'rim',
      extrude(grill, 0.044, 0, 5)
        .rotateY(Math.PI / 2)
        .translate(0.223, 0, 0),
    )
  }
  radials(5, fastener(0.047).translate(0.268, 0.973, 0), (bolt) =>
    add('steel', bolt),
  )
})

part(
  'terminal-box',
  [-0.18, 1.18, 0.1],
  [2.0, 1.48, 0.24],
  'w22-terminal-box',
  (add) => {
    const base = rectangularProfile(1.05, 0.69, 0.11)
    const cavity = new Shape(
      [
        [-0.432, -0.245],
        [-0.366, -0.274],
        [0.366, -0.274],
        [0.432, -0.245],
        [0.432, 0.245],
        [0.366, 0.274],
        [-0.366, 0.274],
        [-0.432, 0.245],
      ].map(([x, y]) => ({ x, y })),
    )
    base.holes.push(cavity)
    add('paint', extrude(base, 0.27, 0.025).rotateX(-Math.PI / 2))
    add(
      'rim',
      extrude(rectangularProfile(0.95, 0.63, 0.095), 0.059, 0.018).rotateX(
        -Math.PI / 2,
      ),
    )
    add('polymer', box(0, 0.079, 0, 0.72, 0.066, 0.37))
    if (studio) terminalDetail(add)
    for (const x of [-0.24, 0, 0.24]) {
      for (const z of [-0.099, 0.099])
        add(
          'brass',
          fastener(0.041)
            .rotateZ(Math.PI / 2)
            .translate(x, 0.138, z),
        )
    }
    for (const x of [-0.25, 0.11]) {
      add(
        'polymer',
        ring(0.058, 0.092, 0.095, 0.01, 20)
          .rotateY(-Math.PI / 2)
          .translate(x, 0.135, 0.36),
      )
    }
  },
)

part(
  'terminal-lid',
  [-0.18, 1.48, 0.1],
  [2.05, 1.94, 0.24],
  'w22-terminal-box',
  (add) => {
    add(
      'seal',
      extrude(rectangularProfile(1.055, 0.699, 0.1), 0.024, 0)
        .rotateX(-Math.PI / 2)
        .translate(0, -0.018, 0),
    )
    add(
      'paint',
      extrude(
        rectangularProfile(1.1, 0.73, 0.115),
        0.095,
        studio ? 0.042 : 0.026,
      ).rotateX(-Math.PI / 2),
    )
    for (const x of [-0.421, 0.421]) {
      for (const z of [-0.24, 0.24])
        add(
          'steel',
          fastener(0.044)
            .rotateZ(Math.PI / 2)
            .translate(x, 0.126, z),
        )
    }
  },
)

const out = new URL('../src/features/viewer-3d/educational/', import.meta.url)
const save = (name, value) => {
  const path = new URL(name, out)
  if (process.argv.includes('--check'))
    assert.deepEqual(readFileSync(path), Buffer.from(value), name)
  else writeFileSync(path, value)
}
mkdirSync(out, { recursive: true })
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}
const scene = new Scene()
scene.add(root)
const exported = Buffer.from(
  await new GLTFExporter().parseAsync(scene, { binary: true, trs: true }),
)
const glb = studio ? embedIndustrialMaps(exported) : exported
assert.ok(
  triangles <= (studio ? 105_000 : 55_000) &&
    meshes <= 45 &&
    glb.length <= (studio ? 4_000_000 : 2_000_000),
)
const manifest = {
  id: 'w22-educational',
  name: 'W22',
  classification: 'EDUCATIONAL',
  revision: studio ? '2' : '1',
  glbSha256: createHash('sha256').update(glb).digest('hex'),
  bytes: glb.length,
  triangles,
  meshes,
  components,
  canExplode: true,
}
const file = studio ? 'w22-studio' : 'w22'
save(file + '.glb', glb)
save(file + '.json', await format(JSON.stringify(manifest), { parser: 'json' }))
console.log(
  `W22: ${components.length} components, ${meshes} draws, ${triangles} triangles, ${glb.length} bytes.`,
)
