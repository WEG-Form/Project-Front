import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { format } from 'prettier'
import {
  Box2,
  Box3,
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  Scene,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  consolidate,
  drill,
  extrude,
  foil,
  rectangularProfile,
  revolution,
} from './motorGeometry.mjs'
import { validateGeneratedManifest } from './industrial-modeling/export.mjs'

const tau = 2 * Math.PI
const output = new URL(
  '../src/features/viewer-3d/educational/items/',
  import.meta.url,
)
const check = process.argv.includes('--check')
const finishes = {
  'ground-steel': [0xb9c2c9, 0.88, 0.24],
  'bearing-steel': [0xe5e8ec, 0.95, 0.14],
  'stamped-steel': [0xa3a5a2, 0.77, 0.32],
  'molded-insulator': [0x342c26, 0.06, 0.49],
  'terminal-brass': [0xc09a4e, 0.72, 0.33],
  'link-copper': [0xb67948, 0.76, 0.29],
  'case-polymer': [0xd0d2d0, 0.03, 0.48],
  'blue-polymer': [0x136da6, 0.07, 0.38],
  'graphite-polymer': [0x343840, 0.05, 0.53],
  'red-polymer': [0xc72621, 0.03, 0.38],
  'yellow-polymer': [0xe4b927, 0.03, 0.45],
}
const materials = Object.fromEntries(
  Object.entries(finishes).map(([name, [color, metalness, roughness]]) => [
    name,
    new MeshStandardMaterial({ name, color, metalness, roughness }),
  ]),
)
const box = (w, h, d, r = 0) =>
  r ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d)
const disc = (radius, height, sides = 48) =>
  new CylinderGeometry(radius, radius, height, sides)
const aboutZ = (points, segments = 80) =>
  revolution(points, segments).rotateY(-Math.PI / 2)
const aboutY = (points, segments = 64) =>
  revolution(points, segments).rotateZ(Math.PI / 2)
const endFace = (shape, depth, bevel = 0.012) =>
  extrude(shape, depth, bevel, 12).translate(0, 0, -depth / 2)
function washer(inner, outer, height, sides = 40) {
  const shape = new Shape()
  for (let i = 0; i <= sides; i++) {
    const x = Math.cos((tau * i) / sides) * outer,
      y = Math.sin((tau * i) / sides) * outer
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  drill(shape, 0, 0, inner)
  return endFace(shape, height, 0.003).rotateX(-Math.PI / 2)
}

function screwThread(core, depth, pitch, turns) {
  const steps = 36 * turns
  const vertices = [],
    indices = []
  for (let step = 0; step <= steps; step++) {
    const turn = step / 36,
      angle = turn * tau
    const relief = Math.min(1, step / 12, (steps - step) / 12)
    const crest = core + depth * relief
    for (const [radius, height] of [
      [core - 0.002, -0.45],
      [crest, -0.07],
      [crest, 0.07],
      [core - 0.002, 0.45],
    ])
      vertices.push(
        radius * Math.cos(angle),
        (turn + height) * pitch,
        radius * Math.sin(angle),
      )
    if (step < steps)
      for (let flank = 0; flank < 3; flank++) {
        const i = step * 4 + flank
        indices.push(i, i + 1, i + 4, i + 1, i + 5, i + 4)
      }
  }
  const thread = new BufferGeometry()
  thread.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  thread.setIndex(indices)
  thread.computeVertexNormals()
  return thread
}

// Draw identifiers as original strokes. Only the reference and nominal current
// code are printed on the breaker, in proportion to the viewing model.
const glyphs = {
  M: [
    [
      [0, 0],
      [0, 1],
      [0.38, 0.42],
      [0.76, 1],
      [0.76, 0],
    ],
  ],
  D: [
    [
      [0, 0],
      [0, 1],
      [0.45, 1],
      [0.72, 0.8],
      [0.72, 0.2],
      [0.45, 0],
      [0, 0],
    ],
  ],
  W: [
    [
      [0, 1],
      [0.12, 0],
      [0.43, 0.58],
      [0.75, 0],
      [0.88, 1],
    ],
  ],
  C: [
    [
      [0.65, 0.88],
      [0.48, 1],
      [0.17, 1],
      [0, 0.81],
      [0, 0.19],
      [0.17, 0],
      [0.48, 0],
      [0.65, 0.12],
    ],
  ],
  1: [
    [
      [0.12, 0.79],
      [0.4, 1],
      [0.4, 0],
    ],
    [
      [0.16, 0],
      [0.65, 0],
    ],
  ],
  6: [
    [
      [0.65, 0.88],
      [0.49, 1],
      [0.19, 1],
      [0, 0.79],
      [0, 0.16],
      [0.16, 0],
      [0.52, 0],
      [0.67, 0.17],
      [0.67, 0.38],
      [0.52, 0.55],
      [0.17, 0.55],
      [0, 0.4],
    ],
  ],
}
function lettering(add, word, x, y, z, size) {
  for (const [index, char] of [...word].entries()) {
    for (const stroke of glyphs[char]) {
      for (let i = 1; i < stroke.length; i++) {
        const [a, b] = stroke[i - 1],
          [c, d] = stroke[i]
        const line = box(
          size * 0.088,
          Math.hypot(c - a, d - b) * size + size * 0.04,
          0.003,
        ).rotateZ(Math.atan2(d - b, c - a) - Math.PI / 2)
        add(
          'graphite-polymer',
          line,
          x + (index * 1.12 + (a + c) / 2) * size,
          y + ((b + d) / 2) * size,
          z,
        )
      }
    }
  }
}

const view = new Vector3(-7.1, 4.1, 9.3).normalize()
const right = new Vector3(0, 1, 0).cross(view).normalize()
const up = view.clone().cross(right)
class Assembly {
  constructor(id, name) {
    this.id = id
    this.name = name
    this.root = new Group()
    this.root.name = id
    this.components = []
    this.projected = []
    this.triangles = 0
    this.meshes = 0
  }
  component(id, name, target, draw) {
    const group = new Group()
    group.name = id
    group.userData.cadComponentId = id
    const shapes = new Map()
    draw((finish, geometry, x = 0, y = 0, z = 0) => {
      assert.ok(materials[finish], `Unknown finish ${finish}`)
      if (!shapes.has(finish)) shapes.set(finish, [])
      shapes.get(finish).push(geometry.translate(x, y, z))
    })
    for (const [finish, geometries] of shapes) {
      const geometry = consolidate(geometries)
      group.add(new Mesh(geometry, materials[finish]))
      this.triangles += geometry.index.count / 3
      this.meshes++
    }
    const center = new Box3()
      .setFromObject(group, true)
      .getCenter(new Vector3())
    const displacement = right
      .clone()
      .multiplyScalar(target[0])
      .addScaledVector(up, target[1])
      .sub(center)
    const projected = new Box2()
    for (const { geometry } of group.children) {
      const p = new Vector3()
      const vertices = geometry.getAttribute('position')
      for (let i = 0; i < vertices.count; i++) {
        p.fromBufferAttribute(vertices, i).add(displacement)
        projected.expandByPoint(new Vector2(p.dot(right), p.dot(up)))
      }
    }
    projected.expandByScalar(0.04)
    for (const previous of this.projected)
      assert.ok(
        !projected.intersectsBox(previous),
        `${this.id}/${id} exploded bounds intersect`,
      )
    this.projected.push(projected)
    this.components.push({
      id,
      name,
      sourcePath: `0.${this.components.length}`,
      spread: displacement.toArray().map((n) => +n.toFixed(6)),
      concept: null,
      materials: [...shapes.keys()],
      originalTransform: {
        position: [0, 0, 0],
        quaternion: [0, 0, 0, 1],
        scale: [1, 1, 1],
      },
    })
    this.root.add(group)
  }
  async save() {
    const scene = new Scene()
    scene.add(this.root)
    const glb = Buffer.from(
      await new GLTFExporter().parseAsync(scene, { binary: true, trs: true }),
    )
    const manifest = {
      id: this.id,
      name: this.name,
      classification: 'EDUCATIONAL',
      revision: '1',
      glbSha256: createHash('sha256').update(glb).digest('hex'),
      bytes: glb.length,
      triangles: this.triangles,
      meshes: this.meshes,
      components: this.components,
      canExplode: true,
    }
    validateGeneratedManifest(glb, manifest)
    assert.ok(
      glb.length < 1_800_000 && this.meshes <= 16,
      `${this.id} display budget`,
    )
    for (const [ext, content] of [
      ['glb', glb],
      ['json', await format(JSON.stringify(manifest), { parser: 'json' })],
    ]) {
      const path = new URL(`${this.id}.${ext}`, output)
      if (check)
        assert.ok(
          readFileSync(path).equals(Buffer.from(content)),
          `Regenerate ${this.id}.${ext}`,
        )
      else writeFileSync(path, content)
    }
    console.log(
      `${this.id}: ${this.components.length} components, ${this.meshes} draws, ${this.triangles} triangles, ${glb.length} B, sha256=${manifest.glbSha256}`,
    )
  }
}

// Two pressed retainer halves sweep around the balls with a pocket at each
// rolling element. Between pockets the halves meet at the retainer rivets.
function cageHalf(sign, count, pitch, radius) {
  const vertices = [],
    indices = []
  const samples = count * 28
  for (let i = 0; i <= samples; i++) {
    const angle = (i / samples) * tau
    const pocketDistance =
      pitch *
      Math.sin(
        Math.atan2(Math.sin(angle * count), Math.cos(angle * count)) / count,
      )
    const height =
      0.028 + Math.sqrt(Math.max(0, radius ** 2 - pocketDistance ** 2))
    for (const [r, z] of [
      [pitch - 0.049, height],
      [pitch + 0.049, height],
      [pitch + 0.049, height + 0.023],
      [pitch - 0.049, height + 0.023],
    ]) {
      vertices.push(r * Math.cos(angle), r * Math.sin(angle), sign * z)
    }
    if (i === samples) continue
    for (let side = 0; side < 4; side++) {
      const a = i * 4 + side,
        b = i * 4 + ((side + 1) % 4),
        c = a + 4,
        d = b + 4
      if (sign === 1) indices.push(a, c, b, b, c, d)
      else indices.push(a, b, c, b, d, c)
    }
  }
  const curve = new BufferGeometry()
  curve.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  curve.setIndex(indices)
  curve.computeVertexNormals()
  return curve
}
function bearing() {
  const item = new Assembly(
    'open-ball-bearing',
    'Open deep-groove ball bearing',
  )
  const pitch = 0.96,
    ball = 0.205,
    count = 10
  const groove = Array.from({ length: 17 }, (_, i) => 0.16 * (i / 8 - 1))
  item.component('outer-ring', 'Outer ring', [-1.48, 1.45], (add) => {
    const race = groove
      .slice()
      .reverse()
      .map((z) => [pitch + Math.sqrt(0.209 ** 2 - z ** 2), z])
    add(
      'ground-steel',
      aboutZ([
        [1.095, -0.225],
        [1.248, -0.225],
        [1.28, -0.192],
        [1.28, 0.192],
        [1.248, 0.225],
        [1.095, 0.225],
        ...race,
        [1.095, -0.225],
      ]),
    )
  })
  item.component('inner-ring', 'Inner ring', [1.48, -1.42], (add) => {
    const race = groove.map((z) => [pitch - Math.sqrt(0.209 ** 2 - z ** 2), z])
    add(
      'ground-steel',
      aboutZ([
        [0.528, -0.225],
        [0.82, -0.225],
        ...race,
        [0.82, 0.225],
        [0.528, 0.225],
        [0.5, 0.197],
        [0.5, -0.197],
        [0.528, -0.225],
      ]),
    )
  })
  item.component(
    'rolling-elements',
    'Rolling elements',
    [1.48, 1.45],
    (add) => {
      for (let i = 0; i < count; i++) {
        const a = (i * tau) / count
        add(
          'bearing-steel',
          new SphereGeometry(ball, 32, 22),
          pitch * Math.cos(a),
          pitch * Math.sin(a),
        )
      }
    },
  )
  item.component('ball-cage', 'Ball cage', [-1.48, -1.42], (add) => {
    for (const sign of [-1, 1])
      add('stamped-steel', cageHalf(sign, count, pitch, ball))
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) * tau) / count
      add(
        'ground-steel',
        disc(0.036, 0.115, 18).rotateX(Math.PI / 2),
        pitch * Math.cos(a),
        pitch * Math.sin(a),
      )
    }
  })
  return item
}

function terminalBlock() {
  const item = new Assembly(
    'six-terminal-block',
    'Six-stud motor terminal block',
  )
  const columns = [-0.84, 0, 0.84],
    rows = [-0.47, 0.47]
  item.component('insulating-base', 'Insulating base', [0, -1.28], (add) => {
    const plate = rectangularProfile(3.28, 1.76, 0.16)
    for (const x of [-1.43, 1.43]) drill(plate, x, 0, 0.106)
    for (const x of columns) for (const row of rows) drill(plate, x, row, 0.107)
    add('molded-insulator', endFace(plate, 0.22).rotateX(-Math.PI / 2))
    for (const x of columns)
      for (const z of rows) {
        add('molded-insulator', washer(0.108, 0.251, 0.128, 6), x, 0.16, z)
      }
    for (const x of [-0.42, 0.42])
      add('molded-insulator', box(0.067, 0.13, 1.58, 0.022), x, 0.165)
    for (const x of [-1.22, 1.22])
      add('molded-insulator', box(0.056, 0.11, 1.4, 0.018), x, 0.16)
  })
  item.component('terminal-studs', 'Terminal studs', [0, 1.8], (add) => {
    for (const x of columns)
      for (const z of rows) {
        add('terminal-brass', disc(0.104, 0.624, 48), x, 0.2, z)
        add('terminal-brass', screwThread(0.104, 0.01, 0.025, 6), x, 0.352, z)
        add('terminal-brass', washer(0.106, 0.184, 0.059, 6), x, 0.246, z)
        add('ground-steel', washer(0.116, 0.209, 0.028), x, 0.34, z)
        add('terminal-brass', washer(0.112, 0.176, 0.096, 6), x, 0.404, z)
      }
  })
  item.component('bridge-links', 'Bridge links', [0, 0.31], (add) => {
    for (const x of columns) {
      const bridge = rectangularProfile(0.325, 1.27, 0.11)
      for (const row of rows) drill(bridge, 0, row, 0.117)
      add(
        'link-copper',
        endFace(bridge, 0.047, 0.005).rotateX(-Math.PI / 2),
        x,
        0.302,
        0,
      )
    }
  })
  return item
}

function breaker() {
  const item = new Assembly('mdw-c16-breaker', 'WEG MDW-C16')
  // Profile viewed from the left side of a DIN rail breaker. The two ends
  // have open conductor throats and countersunk access to the captive screws.
  const flank = [
    [-1.03, -1.46],
    [0.54, -1.46],
    [0.62, -1.34],
    [0.62, -0.86],
    [1.0, -0.7],
    [1.07, -0.62],
    [1.07, 0.64],
    [1.0, 0.73],
    [0.62, 0.88],
    [0.62, 1.34],
    [0.54, 1.46],
    [-1.03, 1.46],
    [-1.03, 0.6],
    [-0.87, 0.51],
    [-0.87, -0.5],
    [-1.03, -0.53],
  ]
  const side = (points, width) =>
    foil(
      points.map(([z, y]) => [-z, y]),
      width,
      0.012,
    )
      .translate(0, 0, -width / 2)
      .rotateY(Math.PI / 2)
  item.component('molded-case', 'Molded case', [0, 0], (add) => {
    for (const x of [-0.293, 0.293]) {
      add('case-polymer', side(flank, 0.082), x)
      for (const y of [-1.06, 1.06]) {
        add(
          'graphite-polymer',
          disc(0.047, 0.012, 20).rotateZ(-Math.PI / 2),
          Math.sign(x) * 0.344,
          y,
          -0.69,
        )
      }
    }
    const core = [
      [-1.0, -1.44],
      [-0.48, -1.44],
      [-0.48, -0.95],
      [0.44, -0.95],
      [0.57, -0.81],
      [0.9, -0.68],
      [0.92, -0.51],
      [0.86, -0.33],
      [0.86, 0.47],
      [0.91, 0.64],
      [0.6, 0.86],
      [0.44, 0.95],
      [-0.48, 0.95],
      [-0.48, 1.44],
      [-1.0, 1.44],
      [-1.0, 0.6],
      [-0.85, 0.51],
      [-0.85, -0.5],
      [-1.0, -0.55],
    ]
    add('case-polymer', side(core, 0.5))
    for (const sign of [-1, 1]) {
      const cover = rectangularProfile(0.5, 0.56, 0.025)
      drill(cover, 0, 0, 0.127)
      add('case-polymer', endFace(cover, 0.026, 0.004), 0, sign * 1.15, 0.6)
      add(
        'graphite-polymer',
        box(0.47, 0.039, 0.58, 0.005),
        0,
        sign * 0.951,
        -0.04,
      )
    }
    add('case-polymer', box(0.51, 0.53, 0.2, 0.02), 0, 0.405, 0.972)
    add('case-polymer', box(0.51, 0.32, 0.2, 0.02), 0, -0.49, 0.969)
    add('graphite-polymer', box(0.46, 0.46, 0.032, 0.02), 0, -0.094, 0.874)
    lettering(add, 'MDW', -0.197, 0.434, 1.075, 0.124)
    lettering(add, 'C16', -0.197, 0.227, 1.075, 0.125)
    for (const z of [-0.8, -0.67, -0.54, -0.41]) {
      add('case-polymer', box(0.016, 0.52, 0.029, 0.007), -0.34, 0, z)
    }
  })
  item.component('toggle-lever', 'Operating lever', [-2.19, 0.37], (add) => {
    add(
      'blue-polymer',
      disc(0.155, 0.429).rotateZ(Math.PI / 2),
      0,
      0.014,
      0.973,
    )
    const stem = box(0.39, 0.16, 0.35, 0.038).rotateX(0.43)
    add('blue-polymer', stem, 0, -0.059, 1.105)
    add(
      'blue-polymer',
      box(0.507, 0.142, 0.204, 0.04).rotateX(0.43),
      0,
      -0.118,
      1.225,
    )
    for (const n of [-1, 0, 1])
      add(
        'blue-polymer',
        box(0.393, 0.017, 0.025, 0.006).rotateX(0.43),
        0,
        -0.091 + n * 0.021,
        1.309 - n * 0.009,
      )
  })
  item.component('terminal-clamps', 'Terminal clamps', [2.18, 0], (add) => {
    for (const sign of [-1, 1]) {
      const frame = rectangularProfile(0.43, 0.72, 0.054)
      const throat = rectangularProfile(0.277, 0.47, 0.044)
      frame.holes.push(new Path(throat.getPoints()))
      add(
        'terminal-brass',
        endFace(frame, 0.397, 0.009).rotateX(Math.PI / 2),
        0,
        sign * 1.151,
        -0.019,
      )
      add(
        'ground-steel',
        box(0.257, 0.28, 0.058, 0.016),
        0,
        sign * 1.154,
        0.162,
      )
      add(
        'ground-steel',
        disc(0.073, 0.16).rotateX(Math.PI / 2),
        0,
        sign * 1.152,
        0.36,
      )
      // Slot through the screw crown leaves two steel faces at either side.
      const crownRadius = 0.119,
        gap = 0.016
      for (const half of [-1, 1]) {
        const crown = new Shape()
        const theta = Math.asin(gap / crownRadius)
        crown.absarc(0, 0, crownRadius, theta, Math.PI - theta, false)
        crown.closePath()
        add(
          'ground-steel',
          endFace(crown, 0.047, 0.002).rotateZ(
            (half === 1 ? 0 : Math.PI) + 0.47,
          ),
          0,
          sign * 1.15,
          0.492,
        )
      }
    }
  })
  return item
}

function emergencyButton() {
  const item = new Assembly('csw-emergency-button', 'WEG CSW-BESG-WH')
  item.component('mounting-body', 'Mounting body', [0, -1.05], (add) => {
    const body = [
      [0.4, -0.92],
      [0.47, -0.92],
      [0.52, -0.88],
      [0.52, -0.37],
      [0.57, -0.33],
      [0.57, -0.04],
      [0.67, -0.04],
      [0.662, 0],
      [0.662, 0.086],
      [0.634, 0.13],
      [0.465, 0.13],
      [0.4, 0.08],
      [0.4, -0.92],
    ]
    add('graphite-polymer', aboutY(body))
    add(
      'yellow-polymer',
      aboutY([
        [0.55, -0.02],
        [0.688, -0.02],
        [0.709, 0.015],
        [0.705, 0.073],
        [0.673, 0.106],
        [0.55, 0.106],
        [0.55, -0.02],
      ]),
    )
    add('graphite-polymer', screwThread(0.52, 0.031, 0.071, 7), 0, -0.85, 0)
    add('graphite-polymer', washer(0.513, 0.664, 0.12, 8), 0, -0.32)
  })
  item.component('mushroom-head', 'Mushroom actuator', [0, 1.0], (add) => {
    add(
      'red-polymer',
      aboutY(
        [
          [0, -0.13],
          [0.38, -0.13],
          [0.417, -0.084],
          [0.426, 0.19],
          [0.475, 0.29],
          [0.65, 0.36],
          [0.888, 0.466],
          [0.946, 0.533],
          [0.964, 0.63],
          [0.959, 0.68],
          [0.925, 0.735],
          [0.813, 0.768],
          [0.606, 0.796],
          [0.31, 0.81],
          [0, 0.813],
        ],
        96,
      ),
    )
    // Shallow traction ribs on the red skirt follow the twist-release motion.
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32
      const ridge = box(0.042, 0.1, 0.021, 0.009)
        .rotateX(0.16)
        .translate(0, 0.586, 0.953)
        .rotateY(a)
      add('red-polymer', ridge)
    }
  })
  return item
}

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}
if (!check) mkdirSync(output, { recursive: true })
for (const make of [bearing, terminalBlock, breaker, emergencyButton])
  await make().save()
