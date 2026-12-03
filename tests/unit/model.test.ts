// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Mesh } from 'three'
import { expect, test, vi } from 'vitest'
import {
  disposeModel,
  openCatalogModel,
  openLocalModel,
  setDisplayPose,
  verifyGlb,
} from '../../src/features/viewer-3d/localModel'
import { parseCadIndex } from '../../src/features/viewer-3d/manifest'
import {
  engineeringFixtureManifest,
  fixtureManifest,
} from '../fixtures/assembly'

function embedJson(json: object) {
  const text = Buffer.from(JSON.stringify(json))
  const size = Math.ceil(text.length / 4) * 4
  const bytes = new ArrayBuffer(20 + size)
  const header = new DataView(bytes)
  header.setUint32(0, 0x46546c67, true)
  header.setUint32(4, 2, true)
  header.setUint32(8, bytes.byteLength, true)
  header.setUint32(12, size, true)
  header.setUint32(16, 0x4e4f534a, true)
  new Uint8Array(bytes, 20).fill(0x20)
  new Uint8Array(bytes, 20).set(text)
  return bytes
}

test('loads an actual self-contained GLB and retains the mesh names from the file', async () => {
  const bytes = readFileSync(resolve('tests/fixtures/selection.glb'))
  const model = await openLocalModel(new File([bytes], 'selection.glb'))
  expect(model.components.map(({ name }) => name)).toEqual([
    'Fixture_A',
    'Fixture_B',
  ])
  expect(new Set(model.components.map(({ id }) => id)).size).toBe(2)
  expect(model.root.scale.x).toBeGreaterThan(0)
  expect(model.capabilities).toMatchObject({
    componentSelection: true,
    explodedView: false,
    transparency: false,
    verifiedMeasurements: false,
  })
})

test('rejects unsupported extensions and non-tree GLB scene ownership', () => {
  const asset = { version: '2.0' }
  expect(() =>
    verifyGlb(
      embedJson({
        asset,
        extensions: {
          KHR_materials_unlit: { uri: 'data:text/plain,external' },
        },
      }),
    ),
  ).toThrow(/self-contained/)
  expect(() =>
    verifyGlb(
      embedJson({
        asset,
        extensionsUsed: ['EXT_meshopt_compression'],
      }),
    ),
  ).toThrow(/extension/)
  expect(() =>
    verifyGlb(
      embedJson({
        asset,
        scenes: [{ nodes: [0, 1] }],
        nodes: [{ children: [2] }, { children: [2] }, {}],
      }),
    ),
  ).toThrow(/ownership/)
  expect(() =>
    verifyGlb(
      embedJson({
        asset,
        scenes: [{ nodes: [0] }],
        nodes: [{ children: [1] }, { children: [0] }],
      }),
    ),
  ).toThrow(/ownership/)
})

test('rejects truncated GLBs, external resources and oversized geometry', () => {
  expect(() => verifyGlb(new ArrayBuffer(20))).toThrow(/header/)
  expect(() =>
    verifyGlb(
      embedJson({ images: [{ uri: 'https://example.com/texture.png' }] }),
    ),
  ).toThrow(/self-contained/)
  expect(() =>
    verifyGlb(embedJson({ accessors: [{ count: 5_000_001 }] })),
  ).toThrow(/geometry budget/)
})

test('verifies catalogue bytes and offsets CAD bodies without changing the assembled transforms', async () => {
  const bytes = new Uint8Array(
    readFileSync(resolve('tests/fixtures/selection.glb')),
  )
  const entry = fixtureManifest(bytes)
  await expect(
    openCatalogModel(bytes.buffer, { ...entry, glbSha256: 'wrong' }),
  ).rejects.toThrow(/revision/)
  const model = await openCatalogModel(bytes.buffer, entry)
  const origin = model.components.map(({ object }) => object.position.toArray())
  setDisplayPose(model, true)
  model.components.forEach(({ object, cad }, index) => {
    const assembledX = origin[index]?.[0]
    if (!cad || assembledX === undefined)
      throw new Error('Incomplete test assembly')
    expect(object.position.x).toBeCloseTo(assembledX + cad.spread[0])
  })
  setDisplayPose(model, false)
  expect(
    model.components.map(({ object }) => object.position.toArray()),
  ).toEqual(origin)
  disposeModel(model.root)
})

test('keeps hierarchical occurrences distinct and restores all authored transforms', async () => {
  const bytes = new Uint8Array(
    readFileSync(resolve('tests/fixtures/engineering-assembly.glb')),
  )
  const entry = engineeringFixtureManifest(bytes)
  const model = await openCatalogModel(bytes.buffer, entry)
  expect(model.capabilities).toMatchObject({
    componentSelection: true,
    explodedView: true,
    isolation: true,
    transparency: true,
    verifiedMeasurements: false,
  })
  const fasteners = model.components.filter(({ id }) => id.includes('fastener'))
  expect(fasteners).toHaveLength(2)
  const [left, right] = fasteners.map(({ object }) => object)
  if (!(left instanceof Mesh) || !(right instanceof Mesh))
    throw new Error('Missing test mesh occurrences')
  expect(left.geometry).toBe(right.geometry)
  expect(model.meshOwners.get(left)).not.toBe(model.meshOwners.get(right))
  expect(left.parent).toBe(right.parent)
  const snapshot = () =>
    model.components.map(({ object }) => ({
      position: object.position.toArray(),
      rotation: object.quaternion.toArray(),
      scale: object.scale.toArray(),
    }))
  const initial = snapshot()
  expect(right.scale.x).not.toBe(1)
  expect(right.quaternion.x).not.toBe(0)
  setDisplayPose(model, 0.5)
  snapshot().forEach(({ position, rotation, scale }, i) => {
    expect(rotation).toEqual(initial[i]?.rotation)
    expect(scale).toEqual(initial[i]?.scale)
    expect(position).toEqual(
      initial[i]?.position.map(
        (value, axis) => value + 0.5 * model.components[i]!.cad!.spread[axis]!,
      ),
    )
  })
  setDisplayPose(model, 0)
  expect(snapshot()).toEqual(initial)
  const dispose = vi.spyOn(left.geometry, 'dispose')
  disposeModel(model.root)
  expect(dispose).toHaveBeenCalledTimes(1)
})

test('blocks unsafe manifest routes, broken revisions and inconsistent assemblies', async () => {
  const bytes = new Uint8Array(
    readFileSync(resolve('tests/fixtures/engineering-assembly.glb')),
  )
  const entry = engineeringFixtureManifest(bytes)
  const validate = (candidate: unknown) =>
    parseCadIndex({ version: 1, models: [candidate] })
  expect(validate(entry).models[0]).toEqual(entry)
  expect(() => validate({ ...entry, id: '../outside' })).toThrow(/identity/)
  expect(() =>
    validate({
      ...entry,
      engineering: { ...entry.engineering!, assetRevision: 'unrelated' },
    }),
  ).toThrow(/engineering revision/)
  expect(() =>
    validate({
      ...entry,
      engineering: { ...entry.engineering!, scaleToMeters: 0.001 },
    }),
  ).toThrow(/units/)
  expect(() =>
    validate({
      ...entry,
      engineering: {
        ...entry.engineering!,
        groups: [{ id: 'loop', parentId: 'loop', name: 'Loop' }],
      },
    }),
  ).toThrow(/hierarchy/)
  const duplicate = structuredClone(entry)
  duplicate.components[1]!.instanceId = duplicate.components[0]!.instanceId
  expect(() => validate(duplicate)).toThrow(/instance/)
  const wrongPath = structuredClone(entry)
  wrongPath.components[0]!.sourcePath = '7.8'
  await expect(openCatalogModel(bytes.buffer, wrongPath)).rejects.toThrow(
    /component IDs/,
  )
  const wrongPose = structuredClone(entry)
  wrongPose.components[0]!.originalTransform!.position[0] = 0.3
  await expect(openCatalogModel(bytes.buffer, wrongPose)).rejects.toThrow(
    /transform/,
  )
  const restricted = structuredClone(entry)
  restricted.engineering = {
    ...entry.engineering!,
    accuracy: 'external-reference',
    validationStatus: 'PENDING_REVIEW',
    access: 'restricted',
  }
  await expect(openCatalogModel(bytes.buffer, restricted)).rejects.toThrow(
    /restricted/i,
  )
})
