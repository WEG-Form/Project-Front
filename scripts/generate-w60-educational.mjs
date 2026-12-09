import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { format } from 'prettier'
import {
  BoxGeometry,
  Box3,
  Box2,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Path,
  Scene,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  Vector2,
} from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  mergeGeometries,
  mergeVertices,
} from 'three/addons/utils/BufferGeometryUtils.js'
import { embedIndustrialMaps } from './industrialTexture.mjs'
import { validateGeneratedManifest } from './industrial-modeling/export.mjs'

// Proportions from the orthographic WPII 315G/F RIGHT drawing. Units are
// illustrative. Negative X is the drive end and positive Z is its right.
const finishes = {
  paint: [0x104d84, 0.32, 0.47],
  edge: [0x246a9e, 0.32, 0.4],
  recess: [0x101a23, 0.25, 0.76],
  steel: [0xbdc7cd, 0.86, 0.26],
  iron: [0x4c5862, 0.64, 0.49],
  lamination: [0x566470, 0.67, 0.43],
  copper: [0xb16837, 0.69, 0.32],
  varnish: [0x944b26, 0.45, 0.35],
  insulation: [0x857151, 0.08, 0.7],
}
const materials = Object.fromEntries(
  Object.entries(finishes).map(([name, [color, metalness, roughness]]) => [
    name,
    new MeshStandardMaterial({ name, color, metalness, roughness }),
  ]),
)

const scene = new Scene()
const motor = new Group()
motor.name = 'W60 WPII'
scene.add(motor)
const components = []
let triangles = 0
let meshes = 0

// Design the fully exploded pose in the opening isometric view. This keeps
// small parts individually visible while retaining free orbit around them.
const viewNormal = new Vector3(-7.1, 4.1, 9.3).normalize()
const viewRight = new Vector3(0, 1, 0).cross(viewNormal).normalize()
const viewUp = viewNormal.clone().cross(viewRight)
function component(id, [horizontal, vertical], draw) {
  const parts = new Map()
  const group = new Group()
  group.name = id
  group.userData.cadComponentId = id
  const add = (material, geometry, x, y, z) => {
    geometry.translate(x, y, z)
    if (!geometry.index) {
      geometry.setIndex(
        Array.from({ length: geometry.attributes.position.count }, (_, i) => i),
      )
    }
    if (!parts.has(material)) parts.set(material, [])
    parts.get(material).push(geometry)
  }
  const box = (material, size, at, radius = 0, rotation = 0) => {
    const shape = radius
      ? new RoundedBoxGeometry(...size, 1, radius)
      : new BoxGeometry(...size)
    add(material, shape.rotateX(rotation), ...at)
  }
  const cylinder = (material, ends, length, x, y = 0, z = 0, sides = 64) => {
    const shape = new CylinderGeometry(...ends, length, sides)
    add(material, shape.rotateZ(-Math.PI / 2), x, y, z)
  }
  const profile = (material, points, x = 0, segments = 80) => {
    const shape = new LatheGeometry(
      points.map(([axis, radius]) => new Vector2(radius, axis)),
      segments,
    )
    add(material, shape.rotateZ(-Math.PI / 2), x, 0, 0)
  }
  const ring = (material, outer, inner, width, x, segments) => {
    const a = width / 2
    const bevel = Math.min(0.018, width / 4, (outer - inner) / 4)
    profile(
      material,
      [
        [-a, inner],
        [-a, outer - bevel],
        [-a + bevel, outer],
        [a - bevel, outer],
        [a, outer - bevel],
        [a, inner],
        [-a, inner],
      ],
      x,
      segments,
    )
  }
  const loop = (material, radius, wire, x, y, z, aroundShaft = true) => {
    const shape = new TorusGeometry(radius, wire, 8, 28)
    if (aroundShaft) shape.rotateY(Math.PI / 2)
    add(material, shape, x, y, z)
  }
  draw({ add, box, cylinder, profile, ring, loop })
  for (const [material, geometries] of parts) {
    const merged = mergeGeometries(geometries)
    const geometry = mergeVertices(merged, 1e-6)
    merged.dispose()
    group.add(new Mesh(geometry, materials[material]))
    triangles += geometry.index.count / 3
    meshes++
    geometries.forEach((item) => item.dispose())
  }
  const center = new Box3().setFromObject(group, true).getCenter(new Vector3())
  const offset = viewRight
    .clone()
    .multiplyScalar(horizontal)
    .addScaledVector(viewUp, vertical)
    .sub(center)
  components.push({
    id,
    name: id,
    sourcePath: `0.${components.length}`,
    spread:
      id === 'housing'
        ? [0, 0, 0]
        : offset.toArray().map((value) => Number(value.toFixed(5))),
    concept: null,
    materials: [...parts.keys()],
    originalTransform: {
      position: [0, 0, 0],
      quaternion: [0, 0, 0, 1],
      scale: [1, 1, 1],
    },
  })
  motor.add(group)
}

function radial(count, callback, offset = 0) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + offset
    callback(Math.cos(angle), Math.sin(angle), angle, i)
  }
}

component('housing', [0, 0], ({ add, box, ring, loop }) => {
  ring('paint', 0.94, 0.79, 2.76, 0)
  for (const end of [-1, 1]) {
    ring('paint', 0.99, 0.77, 0.18, end * 1.38)
    box('paint', [0.34, 0.25, 1.83], [end * 1.25, 0.69, 0], 0.045)
  }
  for (const side of [-1, 1]) {
    // The frame drawing shows rectangular recesses and a central foot relief.
    const wall = new Shape()
    wall.moveTo(-1.37, -0.79)
    for (const [x, y] of [
      [-0.47, -0.79],
      [-0.29, -0.54],
      [0.29, -0.54],
      [0.47, -0.79],
      [1.37, -0.79],
      [1.37, 0.59],
      [-1.37, 0.59],
    ])
      wall.lineTo(x, y)
    wall.closePath()
    for (const [x, y, w, h] of [
      [-0.94, -0.58, 0.55, 0.2],
      [0.94, -0.58, 0.55, 0.2],
      [0, 0.38, 0.75, 0.23],
    ]) {
      const bay = new Path()
      bay.moveTo(x - w / 2, y - h / 2)
      bay.lineTo(x - w / 2, y + h / 2)
      bay.lineTo(x + w / 2, y + h / 2)
      bay.lineTo(x + w / 2, y - h / 2)
      bay.closePath()
      wall.holes.push(bay)
    }
    const casting = new ExtrudeGeometry(wall, {
      depth: 0.06,
      bevelSize: 0.023,
      bevelThickness: 0.018,
      bevelSegments: 2,
    })
    add('paint', casting, 0, 0, side * 0.858 - 0.03)
    const foot = new Shape([
      new Vector2(-1.4, -0.142),
      new Vector2(-1.372, -0.17),
      new Vector2(1.372, -0.17),
      new Vector2(1.4, -0.142),
      new Vector2(1.4, 0.142),
      new Vector2(1.372, 0.17),
      new Vector2(-1.372, 0.17),
      new Vector2(-1.4, 0.142),
    ])
    for (const x of [-1.15, 1.15]) {
      const hole = new Path()
      hole.absarc(x, -side * 0.043, 0.064, 0, 2 * Math.PI, true)
      foot.holes.push(hole)
    }
    const base = new ExtrudeGeometry(foot, {
      depth: 0.11,
      bevelSize: 0.012,
      bevelThickness: 0.014,
      bevelSegments: 2,
      curveSegments: 16,
    }).rotateX(-Math.PI / 2)
    add('paint', base, 0, -0.92, side * 0.755)
    box('paint', [2.73, 0.12, 0.13], [0, 0.53, side * 0.854], 0.022)
    box('paint', [2.73, 0.13, 0.13], [0, -0.64, side * 0.808], 0.025)
    for (const station of [-1.17, -0.61, 0.61, 1.17]) {
      box('paint', [0.14, 1.34, 0.13], [station, -0.12, side * 0.675], 0.036)
    }
    for (const x of [-0.52, 0.52]) {
      loop('paint', 0.077, 0.028, x, -0.31, side * 0.912, false)
    }
  }
  box('iron', [0.29, 0.127, 0.016], [0.33, -0.51, 0.918], 0.005)
  for (const y of [-0.48, -0.51, -0.54]) {
    box('steel', [0.222, 0.007, 0.006], [0.33, y, 0.928])
  }
})

component('ventilation-hood', [0, 3.45], ({ add, box, loop, cylinder }) => {
  // Perimeter rails leave a passage into the frame. The WPII cutaway
  // shows baffles that turn the air below the intake grilles.
  for (const side of [-1, 1]) {
    box('paint', [2.92, 0.16, 0.14], [0.04, 0.875, side * 0.79], 0.025)
    box('paint', [0.15, 0.16, 1.47], [0.04 + side * 1.38, 0.875, 0], 0.023)
    box(
      'iron',
      [2.55, 0.046, 0.64],
      [0.04, 1.71, side * 0.42],
      0.009,
      side * 0.64,
    )
  }
  box('edge', [2.98, 0.057, 1.76], [0.04, 2.33, 0], 0.02)
  box('paint', [2.84, 0.07, 1.64], [0.04, 2.28, 0], 0.019)
  for (const side of [-1, 1]) {
    box('paint', [2.84, 1.33, 0.085], [0.04, 1.57, side * 0.793], 0.022)
    box('paint', [0.085, 0.65, 1.56], [side * 1.38 + 0.04, 1.27, 0], 0.021)
    for (let i = 0; i < 9; i++) {
      const louver = new BoxGeometry(0.098, 0.022, 1.28).rotateZ(side * 0.34)
      add('edge', louver, side * 1.406 + 0.04, 1.64 + i * 0.063, 0)
    }
    for (const z of [-0.707, 0.707]) {
      box('paint', [0.096, 0.71, 0.083], [side * 1.385 + 0.04, 1.93, z], 0.009)
      for (const y of [1.62, 2.245]) {
        cylinder('steel', [0.021, 0.021], 0.017, side * 1.435 + 0.04, y, z, 8)
      }
      loop('paint', 0.071, 0.03, side * 1.15, 1.5, z * 1.23, false)
    }
    for (const x of [-1.27, 0, 1.34]) {
      box('edge', [0.029, 1.16, 0.023], [x, 1.62, side * 0.843], 0.007)
    }
    for (const x of [-1.24, -0.62, 0, 0.62, 1.24]) {
      box('iron', [0.033, 0.024, 0.017], [x, 0.91, side * 0.865], 0.004)
    }
    box('recess', [0.028, 0.23, 0.014], [side * 1.12, 1.3, 0.844], 0.004)
  }
})

for (const [id, end, spread] of [
  ['front-cover', -1, [-4.45, 0]],
  ['rear-cover', 1, [4.45, 0]],
]) {
  component(id, spread, ({ box, cylinder, ring, profile }) => {
    ring('paint', 0.955, 0.205, 0.097, end * 1.493)
    const points = [
      [1.544, 0.845],
      [1.58, 0.796],
      [1.62, 0.71],
      [1.7, 0.4],
      [1.721, 0.283],
      [1.71, 0.225],
      [1.59, 0.218],
      [1.544, 0.845],
    ]
    profile(
      'paint',
      end > 0 ? points : points.toReversed().map(([x, r]) => [-x, r]),
    )
    ring('iron', 0.226, 0.136, 0.066, end * 1.718)
    ring('steel', 0.181, 0.131, 0.03, end * 1.758)
    radial(12, (c, s, angle) => {
      box(
        'paint',
        [0.12, 0.43, 0.063],
        [end * 1.62, c * 0.546, s * 0.546],
        0.019,
        angle,
      )
    })
    radial(
      8,
      (c, s) => {
        cylinder(
          'iron',
          [0.05, 0.05],
          0.012,
          end * 1.556,
          c * 0.895,
          s * 0.895,
          20,
        )
        cylinder(
          'steel',
          [0.034, 0.034],
          0.031,
          end * 1.574,
          c * 0.895,
          s * 0.895,
          6,
        )
      },
      Math.PI / 8,
    )
  })
}

component('stator', [-3.9, 3.2], ({ add, box, ring, loop, profile }) => {
  ring('lamination', 0.774, 0.575, 1.77, 0)
  for (let i = -17; i <= 17; i++) {
    profile(
      'iron',
      [
        [-0.004, 0.777],
        [0.004, 0.777],
      ],
      i * 0.05,
    )
  }
  radial(42, (c, s, angle, index) => {
    box(
      'lamination',
      [1.75, 0.075, 0.051],
      [0, c * 0.574, s * 0.574],
      0.004,
      angle,
    )
    for (const side of [-1, 1]) {
      // The formed end turn exits one slot and curves into another slot.
      const stations = [
        [0.86, 0.614, 0],
        [1.01, 0.626, 0.09],
        [1.16, 0.674, 0.4],
        [1.19, 0.697, 0.52],
        [1.05, 0.71, 0.77],
        [0.86, 0.71, 0.88],
      ]
      const points = stations.map(
        ([x, r, phase]) =>
          new Vector3(
            side * x,
            r * Math.cos(angle + side * phase),
            r * Math.sin(angle + side * phase),
          ),
      )
      const curve = new CatmullRomCurve3(points)
      add('varnish', new TubeGeometry(curve, 15, 0.032, 6, false), 0, 0, 0)
      if (index % 3 === 0) {
        const collar = new CatmullRomCurve3([
          curve.getPoint(0.46),
          curve.getPoint(0.51),
          curve.getPoint(0.56),
        ])
        add('insulation', new TubeGeometry(collar, 3, 0.035, 8, false), 0, 0, 0)
      }
    }
  })
  for (const x of [-0.906, 0.906]) {
    loop('insulation', 0.724, 0.016, x, 0, 0)
  }
})

component('rotor', [3.75, 3.2], ({ box, ring, profile }) => {
  for (const x of [-0.68, -0.23, 0.23, 0.68]) {
    ring('lamination', 0.505, 0.178, 0.412, x)
  }
  for (let i = -20; i <= 20; i++) {
    profile(
      'iron',
      [
        [-0.0025, 0.506],
        [0.0025, 0.506],
      ],
      i * 0.042,
    )
  }
  for (const x of [-0.928, 0.928]) ring('copper', 0.516, 0.422, 0.083, x)
  radial(34, (c, s, angle) => {
    box('copper', [1.84, 0.022, 0.017], [0, c * 0.496, s * 0.496], 0, angle)
  })
})

component('shaft', [-3.32, -2.62], ({ box, profile, cylinder }) => {
  profile('steel', [
    [-2.09, 0.102],
    [-2.06, 0.117],
    [-1.758, 0.117],
    [-1.74, 0.136],
    [-1.39, 0.136],
    [-1.36, 0.174],
    [1.29, 0.174],
    [1.31, 0.137],
    [1.68, 0.137],
    [1.7, 0.106],
    [1.78, 0.106],
  ])
  cylinder('steel', [0.101, 0.101], 0.008, -2.089)
  cylinder('recess', [0.026, 0.026], 0.002, -2.094)
  box('iron', [0.245, 0.008, 0.05], [-1.94, 0.116, 0], 0.003)
  box('steel', [0.219, 0.025, 0.04], [-1.94, 0.127, 0], 0.005)
})

for (const [id, end] of [
  ['front-bearing', -1],
  ['rear-bearing', 1],
]) {
  component(id, [end * 2.72, 0], ({ add, ring }) => {
    ring('steel', 0.28, 0.239, 0.155, end * 1.37)
    ring('steel', 0.173, 0.134, 0.155, end * 1.37)
    ring('iron', 0.238, 0.175, 0.018, end * 1.37)
    radial(11, (c, s) => {
      add(
        'steel',
        new SphereGeometry(0.034, 16, 10),
        end * 1.37,
        c * 0.206,
        s * 0.206,
      )
    })
  })
}

component('fan', [0, -2.67], ({ ring, add }) => {
  ring('iron', 0.224, 0.175, 0.13, -1.126)
  ring('iron', 0.538, 0.495, 0.062, -1.176)
  const vane = new Shape()
  vane.moveTo(0.19, 0)
  vane.quadraticCurveTo(0.34, 0.013, 0.485, 0.135)
  vane.lineTo(0.495, 0.11)
  vane.quadraticCurveTo(0.35, -0.018, 0.19, -0.028)
  vane.closePath()
  radial(11, (_c, _s, angle) => {
    const blade = new ExtrudeGeometry(vane, {
      depth: 0.093,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 1,
      curveSegments: 8,
    })
    add('iron', blade.rotateY(Math.PI / 2).rotateX(angle), -1.185, 0, 0)
  })
})

component('terminal-box', [2.38, -2.69], ({ box, cylinder }) => {
  box('paint', [0.66, 0.71, 0.247], [-0.71, 0.104, 0.961], 0.058)
  box('paint', [0.85, 1.37, 0.69], [-0.73, 0.177, 1.465], 0.056)
  box('edge', [0.91, 1.43, 0.047], [-0.73, 0.177, 1.806], 0.014)
  box('recess', [0.75, 1.25, 0.032], [-0.73, 0.177, 1.837], 0.011)
  box('insulation', [0.55, 0.82, 0.031], [-0.73, 0.15, 1.859], 0.028)
  for (const y of [-0.075, 0.375]) {
    for (const x of [-0.91, -0.73, -0.55]) {
      box('copper', [0.085, 0.15, 0.037], [x, y, 1.896], 0.015)
      cylinder('steel', [0.04, 0.04], 0.055, x, y, 1.912, 8)
    }
  }
})

component('terminal-lid', [4.5, -2.69], ({ add, box }) => {
  box('paint', [0.965, 1.5, 0.064], [-0.73, 0.177, 1.946], 0.025)
  box('edge', [0.88, 1.414, 0.031], [-0.73, 0.177, 1.983], 0.014)
  for (const x of [-1.15, -0.31]) {
    for (const y of [-0.485, 0.84]) {
      add(
        'steel',
        new CylinderGeometry(0.026, 0.026, 0.025, 6).rotateX(Math.PI / 2),
        x,
        y,
        1.997,
      )
    }
  }
  for (const x of [-1.04, -0.42]) {
    const path = new CatmullRomCurve3(
      [
        [x, -0.04, 1.997],
        [x, -0.025, 2.055],
        [x, 0.012, 2.074],
        [x, 0.17, 2.074],
        [x, 0.2, 2.055],
        [x, 0.215, 1.997],
      ].map(([x, y, z]) => new Vector3(x, y, z)),
    )
    add('iron', new TubeGeometry(path, 18, 0.016, 8, false), 0, 0, 0)
  }
})

component('auxiliary-box', [-5.92, -2.69], ({ box, loop }) => {
  box('paint', [0.48, 0.47, 0.13], [0.93, 0.42, -0.963], 0.04)
  box('edge', [0.51, 0.51, 0.048], [0.93, 0.42, -1.051], 0.025)
  for (const x of [0.73, 1.13]) {
    for (const y of [0.222, 0.618])
      loop('steel', 0.017, 0.006, x, y, -1.081, false)
  }
})

// Check the silhouettes at full travel in the default inspection view.
// Normalize perspective at the inspection plane so the gap is in model units.
const silhouettes = []
for (const [index, part] of motor.children.entries()) {
  const spread = new Vector3(...components[index].spread)
  const bounds = new Box2()
  const point = new Vector3()
  const projected = new Vector2()
  for (const mesh of part.children) {
    const vertices = mesh.geometry.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).add(spread)
      const perspective = 20 / (20 - point.dot(viewNormal))
      projected
        .set(point.dot(viewRight), point.dot(viewUp))
        .multiplyScalar(perspective)
      bounds.expandByPoint(projected)
    }
  }
  bounds.expandByScalar(0.07)
  for (const previous of silhouettes) {
    assert.ok(
      !bounds.intersectsBox(previous.bounds),
      `Exploded silhouettes overlap: ${previous.id}, ${part.name}`,
    )
  }
  silhouettes.push({ id: part.name, bounds })
}

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}
const exported = Buffer.from(
  await new GLTFExporter().parseAsync(scene, { binary: true, trs: true }),
)
const glb = embedIndustrialMaps(exported, { paint: { roughness: 0.79 } })
const manifest = {
  id: 'w60-wpii-educational',
  name: 'W60 WPII 315G/F',
  classification: 'EDUCATIONAL',
  revision: '2',
  glbSha256: createHash('sha256').update(glb).digest('hex'),
  bytes: glb.length,
  triangles,
  meshes,
  components,
  canExplode: true,
}
assert.ok(
  triangles <= 110_000 && glb.length <= 4_200_000,
  `W60 display budget: ${triangles} triangles, ${glb.length} bytes`,
)
validateGeneratedManifest(glb, manifest)
const out = new URL('../src/features/viewer-3d/educational/', import.meta.url)
for (const [suffix, content] of [
  ['glb', glb],
  ['json', await format(JSON.stringify(manifest), { parser: 'json' })],
]) {
  const file = new URL(`w60-wpii.${suffix}`, out)
  if (process.argv.includes('--check'))
    assert.deepEqual(readFileSync(file), Buffer.from(content))
  else writeFileSync(file, content)
}
console.log(
  `W60: ${components.length} components, ${meshes} draws, ${triangles} triangles, ${glb.length} bytes.`,
)
