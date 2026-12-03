// @vitest-environment node
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  NotEqualStencilFunc,
  ReplaceStencilOp,
  Texture,
} from 'three'
import { expect, test } from 'vitest'
import {
  applyComponentVisibility,
  createComponentAppearance,
} from '../../src/features/viewer-3d/sceneAppearance'

function assembly() {
  const texture = new Texture()
  const shared = new MeshStandardMaterial({
    color: '#856643',
    map: texture,
    roughness: 0.37,
  })
  const authored = new MeshStandardMaterial({
    opacity: 0.72,
    transparent: true,
    depthWrite: false,
  })
  const root = new Group()
  const geometry = new BoxGeometry()
  const housing = new Mesh(geometry, shared)
  const rotor = new Mesh(geometry, [shared, authored])
  const cover = new Mesh(geometry, shared)
  root.add(housing, rotor, cover)
  const meshOwners = new Map<Object3D, string>([
    [housing, 'housing'],
    [rotor, 'rotor'],
    [cover, 'cover'],
  ])
  return { meshOwners, housing, rotor, cover, shared, authored, texture }
}

test('uses stencil instead of outlines, keeping the selected material and ghost opacity independent', () => {
  const model = assembly()
  const { rotor, housing, cover, shared, authored, texture } = model
  const original = rotor.material
  const appearance = createComponentAppearance(model)
  const manual = new Set<string>()

  appearance.update('rotor', manual, null, false)
  expect(appearance.animating).toBe(true)
  expect(rotor.material[0]).toMatchObject({
    opacity: 1,
    transparent: false,
    map: texture,
    roughness: shared.roughness,
    stencilZPass: ReplaceStencilOp,
  })
  expect(rotor.material[0]?.color.equals(shared.color)).toBe(true)
  expect(rotor.material[1]).toMatchObject({
    opacity: authored.opacity,
    transparent: true,
  })
  expect(appearance.advance(0.08)).toBe(true)
  expect(housing.material.opacity).toBeGreaterThan(0.15)
  expect(housing.material.opacity).toBeLessThan(1)
  expect(appearance.advance(0.08)).toBe(false)
  expect(housing.material).toMatchObject({
    opacity: 0.15,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    stencilFunc: NotEqualStencilFunc,
    stencilWriteMask: 0,
  })
  expect(cover.material.opacity).toBe(0.15)

  appearance.update('housing', manual, null, true)
  expect(housing.material.opacity).toBe(1)
  expect(rotor.material[0]?.opacity).toBe(0.15)
  expect(rotor.material[1]?.opacity).toBeCloseTo(0.72 * 0.15)
  expect(shared).toMatchObject({
    opacity: 1,
    transparent: false,
    stencilWrite: false,
  })
  expect(authored).toMatchObject({
    opacity: 0.72,
    transparent: true,
    depthWrite: false,
  })

  appearance.update(null, manual, null, false)
  expect(appearance.advance(0.16)).toBe(false)
  expect(rotor.material).toBe(original)
  expect(housing.material).toBe(shared)
  expect(cover.material).toBe(shared)
  appearance.dispose()
})

test('restores manual transparency and keeps isolation independent of selection', () => {
  const model = assembly()
  const { housing, rotor, shared } = model
  const asset = model
  const manual = new Set(['housing'])
  const appearance = createComponentAppearance(asset)

  appearance.update(null, manual, null, true)
  const previous = housing.material
  expect(previous).toMatchObject({ opacity: 0.32, stencilWrite: false })
  appearance.update('housing', manual, null, true)
  expect(housing.material.opacity).toBe(1)
  appearance.update(null, manual, null, true)
  expect(housing.material).toBe(previous)

  const restoreVisibility = applyComponentVisibility(asset, new Set(), 'rotor')
  appearance.update('rotor', manual, 'rotor', true)
  appearance.update(null, manual, 'rotor', true)
  expect(housing.layers.mask).toBe(0)
  expect(rotor.layers.mask).toBe(1)
  expect(rotor.material[0]).toBe(shared)
  restoreVisibility()
  expect(housing.layers.mask).toBe(1)

  appearance.update('rotor', manual, null, true)
  expect(housing.material.opacity).toBe(0.15)
  appearance.dispose()
  expect(housing.material).toBe(shared)
})
