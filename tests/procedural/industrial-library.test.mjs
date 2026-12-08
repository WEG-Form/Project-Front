import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import {
  buildMotor,
  validateMotorDefinition,
} from '../../scripts/industrial-modeling/assembly.mjs'
import {
  generateMotor,
  validateGeneratedManifest,
} from '../../scripts/industrial-modeling/export.mjs'
import { createIndustrialMaterials } from '../../scripts/industrial-modeling/materials.mjs'
import { w22Definition } from '../../scripts/industrial-modeling/w22.definition.mjs'
import {
  box,
  curvedTube,
  foil,
  radials,
  rectangularProfile,
  ring,
  steppedShaft,
} from '../../scripts/motorGeometry.mjs'

for (const detail of ['baseline', 'studio']) {
  test(`reproduces the approved ${detail} GLB and existing manifest exactly`, async () => {
    const result = await generateMotor(w22Definition(detail))
    const name = detail === 'studio' ? 'w22-studio' : 'w22'
    const root = new URL(
      '../../src/features/viewer-3d/educational/',
      import.meta.url,
    )
    assert.deepEqual(result.glb, readFileSync(new URL(`${name}.glb`, root)))
    assert.deepEqual(
      result.manifest,
      JSON.parse(readFileSync(new URL(`${name}.json`, root))),
    )
  })
}

test('keeps the shaft and rotor bores open and both bearing shields seated below their races', () => {
  const definition = w22Definition()
  definition.components = definition.components.filter((part) =>
    ['stator', 'rotor', 'front-bearing', 'rear-bearing'].includes(part.id),
  )
  const built = buildMotor(definition)
  try {
    built.root.updateMatrixWorld(true)
    const part = (name) => built.root.getObjectByName(name)
    for (const end of [-1, 1]) {
      const ray = new Raycaster(new Vector3(), new Vector3(-end, 0, 0))
      for (const id of ['front-bearing', 'rear-bearing']) {
        const bearing = part(id)
        const { inner, outer } = definition.components.find(
          (component) => component.id === id,
        ).parameters
        const shot = (r) => {
          ray.ray.origin.set(end * 4, r, 0)
          return ray.intersectObject(bearing)[0]
        }
        assert.equal(shot(inner - 0.002), undefined)
        const land = shot(outer - 0.014),
          shield = shot((inner + outer) / 2)
        assert.equal(shield.object.material.name, 'shieldSteel')
        assert.ok(
          shield.distance > land.distance &&
            shield.distance < land.distance + 0.025,
        )
      }
      ray.ray.origin.set(end * 4, 0.225, 0)
      assert.equal(ray.intersectObject(part('rotor')).length, 0)
      ray.ray.origin.set(end * 4, 0.512, 0)
      assert.equal(ray.intersectObject(part('stator')).length, 0)
      for (const finish of ['varnish', 'insulation']) {
        const bounds = new Box3().setFromObject(part('stator-' + finish))
        assert.ok(bounds.max.x > 1.08 && bounds.min.x < -1.08)
      }
    }
    for (const x of [-0.72, 0, 0.72]) {
      const barAngle = (x / 1.68 + 0.5) * 0.31
      for (const [angle, finish] of [
        [barAngle, 'cage'],
        [barAngle + 0.09, 'lamination'],
      ]) {
        const normal = new Vector3(0, Math.cos(angle), Math.sin(angle))
        const ray = new Raycaster(
          new Vector3(x, 0, 0).add(normal),
          normal.clone().negate(),
        )
        const hit = ray.intersectObject(part('rotor'))[0]
        assert.equal(hit.object.material.name, finish)
        assert.ok(Math.abs(1 - hit.distance - 0.493) < 0.003)
      }
    }
  } finally {
    built.dispose()
  }
})

test('leaves the compact fan intake open between the stamped webs', () => {
  const definition = w22Definition('studio')
  definition.components = definition.components.filter(
    (part) => part.id === 'fan-cover',
  )
  const built = buildMotor(definition)
  try {
    built.root.updateMatrixWorld(true)
    const ray = new Raycaster(new Vector3(4, 0, 0), new Vector3(-1, 0, 0))
    for (const [y, z] of [
      [0.248, -0.124],
      [-0.372, 0.248],
      [0.868, 0],
    ]) {
      ray.ray.origin.set(4, y, z)
      assert.equal(ray.intersectObject(built.root).length, 0)
    }
    for (const [y, z] of [
      [0, 0],
      [0.31, 0],
      [0, 0.31],
      [1.03, 0],
    ]) {
      ray.ray.origin.set(4, y, z)
      assert.ok(ray.intersectObject(built.root).length > 0)
    }
  } finally {
    built.dispose()
  }
})

test('keeps the four flange bores and the blind shaft centre visible from the drive end', () => {
  const definition = w22Definition('studio')
  definition.components = definition.components.filter((part) =>
    ['front-cover', 'shaft'].includes(part.id),
  )
  const built = buildMotor(definition)
  try {
    built.root.updateMatrixWorld(true)
    const ray = new Raycaster(new Vector3(-4, 0, 0), new Vector3(1, 0, 0))
    const depth = (y, z) => {
      ray.ray.origin.set(-4, y, z)
      const hit = ray.intersectObject(built.root)[0]
      assert.ok(hit, 'expected a drive end surface')
      return hit.point.x
    }
    const flangeFace = depth(0.83, 0)
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        assert.ok(
          depth(0.831 * Math.SQRT1_2 * y, 0.831 * Math.SQRT1_2 * z) >
            flangeFace + 0.05,
        )
      }
    }
    assert.ok(depth(0.008, 0.008) > depth(0.1, 0.01) + 0.09)
  } finally {
    built.dispose()
  }
})

test('rejects invalid geometry before mesh allocation', () => {
  for (const operation of [
    () => ring(1, 0.5, 0.2),
    () => ring(0.2, 0.4, 0.01, 0.03),
    () => ring(-1, 1, 0.1),
    () => ring(0, 1e-300, 0.1),
    () => ring(0.1, 1, Infinity),
    () =>
      steppedShaft([
        [0.2, 1],
        [0.3, 0],
      ]),
    () => rectangularProfile(1, 1, 0.6),
    () =>
      curvedTube(
        [
          [0, 0, 0],
          [0, 0, 0],
        ],
        0.1,
      ),
    () => box(0, 0, NaN, 1, 1, 1),
    () =>
      foil(
        [
          [0, 0],
          [2, 2],
          [0, 2],
          [1, 0],
        ],
        0.1,
      ),
    () => radials(0, null, () => {}),
  ])
    assert.throws(operation, /Invalid industrial model/)
})

test('rejects invalid identity, hierarchy, transforms, parameters and accuracy claims', () => {
  for (const mutate of [
    (d) => {
      d.components[1].id = d.components[0].id
    },
    (d) => {
      d.components[0].parentId = 'missing'
    },
    (d) => {
      d.groups = [
        { id: 'a', parentId: 'b' },
        { id: 'b', parentId: 'a' },
      ]
    },
    (d) => {
      d.components[0].quaternion = [0, 0, 0, 0]
    },
    (d) => {
      d.components[0].scale = [1, 0, 1]
    },
    (d) => {
      d.components[0].parameters = { fins: 12 }
    },
    (d) => {
      d.accuracy.dimensions = 'verified'
    },
    (d) => {
      d.capabilities.verifiedMeasurements = true
    },
    (d) => {
      d.references[0].url = 'http://example.org/source'
    },
  ]) {
    const definition = w22Definition()
    mutate(definition)
    assert.throws(
      () => validateMotorDefinition(definition),
      /Invalid industrial model/,
    )
  }
})

test('varies repetition independently without changing the approved default recipe', () => {
  const definition = w22Definition('baseline')
  const original = structuredClone(definition)
  const approved = buildMotor(definition)
  definition.components.find(
    (node) => node.id === 'fan',
  ).parameters.bladeCount = 6
  const variant = buildMotor(definition)
  try {
    assert.ok(variant.triangles < approved.triangles)
    assert.deepEqual(
      variant.components.map((node) => node.id),
      approved.components.map((node) => node.id),
    )
    assert.deepEqual(w22Definition('baseline'), original)
    definition.components[0].parameters.finCount = 0
    assert.throws(() => buildMotor(definition), /fin count/)
  } finally {
    approved.dispose()
    variant.dispose()
  }
})

test('exports nested groups, component pivots, proportions, poses and material mappings', async () => {
  const definition = w22Definition('baseline')
  definition.groups = [
    { id: 'outer', position: [2, 0, 0] },
    { id: 'inner', parentId: 'outer' },
  ]
  definition.components = [
    {
      ...definition.components[4],
      parentId: 'inner',
      position: [0, 1, 0],
      pivot: [0.1, 0, 0],
      scale: [2, 1, 1],
      quaternion: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
      materials: { steel: 'brass' },
    },
  ]
  const result = await generateMotor(definition)
  assert.equal(result.manifest.components[0].sourcePath, '0.0.0.0')
  assert.deepEqual(
    result.manifest.components[0].originalTransform.scale,
    [2, 1, 1],
  )
  assert.ok(result.manifest.components[0].materials.includes('brass'))
  const built = buildMotor(definition)
  try {
    built.root.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(built.root)
    assert.ok(!bounds.isEmpty() && Number.isFinite(bounds.max.x))
  } finally {
    built.dispose()
  }
})

test('rejects a roundtrip which strips component metadata or changes material ownership', async () => {
  const { glb, manifest } = await generateMotor(w22Definition('baseline'))
  const stripped = structuredClone(manifest)
  stripped.components[0].id = 'lost-by-exporter'
  assert.throws(() => validateGeneratedManifest(glb, stripped), /ownership/)
  const changed = structuredClone(manifest)
  changed.components[0].materials = []
  assert.throws(
    () => validateGeneratedManifest(glb, changed),
    /material boundary/,
  )
  assert.throws(
    () => validateGeneratedManifest(glb.subarray(0, -4), manifest),
    /checksum and length/,
  )
})

test('validates PBR variants and preserves studio roughness overrides through export', async () => {
  for (const override of [
    { paint: { roughness: 2 } },
    { typo: {} },
    { steel: { metalness: NaN } },
    { paint: { color: -1 } },
  ])
    assert.throws(
      () => createIndustrialMaterials('studio', override),
      /Invalid industrial model/,
    )
  const definition = w22Definition()
  definition.components = [definition.components[4]]
  definition.materials = { polished: { color: 0x8899aa, roughness: 0.7 } }
  const { glb } = await generateMotor(definition)
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
  assert.equal(
    json.materials.find((m) => m.name === 'polished').pbrMetallicRoughness
      .roughnessFactor,
    0.7,
  )
  definition.components[0].materials = { steel: 'missing' }
  assert.throws(() => buildMotor(definition), /component material/)
})

test('stops over-budget assemblies and rejects unused material mapping typos', () => {
  const definition = w22Definition('baseline')
  const bearing = definition.components[4]
  definition.components = Array.from({ length: 24 }, (_, i) => ({
    ...bearing,
    id: `bearing-${i}`,
  }))
  assert.throws(() => buildMotor(definition), /assembly budget/)
  definition.components = [{ ...bearing, materials: { typo: 'steel' } }]
  assert.throws(() => buildMotor(definition), /component material mapping/)
})
