import { createHash } from 'node:crypto'
import { Scene } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { embedIndustrialMaps } from '../industrialTexture.mjs'
import { buildMotor } from './assembly.mjs'
import { educationalBudgets, requireValue } from './validation.mjs'

export function validateGeneratedManifest(glb, manifest) {
  requireValue(
    manifest.classification === 'EDUCATIONAL',
    'export classification',
  )
  requireValue(
    glb.length === manifest.bytes &&
      createHash('sha256').update(glb).digest('hex') === manifest.glbSha256,
    'export checksum and length',
  )
  requireValue(
    glb.readUInt32LE(0) === 0x46546c67 &&
      glb.readUInt32LE(4) === 2 &&
      glb.readUInt32LE(8) === glb.length,
    'GLB header',
  )
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
  const root = json.scenes[json.scene ?? 0].nodes
  const ids = new Set()
  const seenNodes = new Set()
  const expected = new Map(
    manifest.components.map((component) => [component.id, component]),
  )
  requireValue(
    expected.size === manifest.components.length,
    'unique manifest identifiers',
  )
  let meshes = 0,
    triangles = 0
  const close = (a, b) =>
    a.length === b.length &&
    a.every(
      (value, axis) =>
        Number.isFinite(value) && Math.abs(value - b[axis]) < 1e-5,
    )
  const visit = (index, path, owner) => {
    requireValue(!seenNodes.has(index), 'GLB tree')
    seenNodes.add(index)
    const node = json.nodes[index]
    requireValue(node, 'GLB node')
    const id = node.extras?.cadComponentId
    if (id !== undefined) {
      const component = expected.get(id)
      requireValue(
        component && !ids.has(id) && !owner && component.sourcePath === path,
        'export component ownership and path',
      )
      const transform = component.originalTransform
      requireValue(
        close(node.translation ?? [0, 0, 0], transform.position) &&
          close(node.rotation ?? [0, 0, 0, 1], transform.quaternion) &&
          close(node.scale ?? [1, 1, 1], transform.scale),
        'export component transform',
      )
      ids.add(id)
      owner = id
    }
    if (node.mesh !== undefined) {
      requireValue(owner, 'owned export mesh')
      meshes++
      for (const primitive of json.meshes[node.mesh].primitives) {
        const accessor =
          json.accessors[primitive.indices ?? primitive.attributes.POSITION]
        requireValue(
          (primitive.mode ?? 4) === 4 && accessor.count % 3 === 0,
          'triangulated export',
        )
        triangles += accessor.count / 3
        requireValue(
          expected
            .get(owner)
            .materials.includes(json.materials[primitive.material].name),
          'export material boundary',
        )
      }
    }
    for (const [child, childIndex] of (node.children ?? []).entries())
      visit(childIndex, `${path}.${child}`, owner)
  }
  root.forEach((index, path) => visit(index, String(path)))
  requireValue(
    ids.size === expected.size &&
      meshes === manifest.meshes &&
      triangles === manifest.triangles,
    'export inventory',
  )
  return manifest
}

export async function generateMotor(definition) {
  const built = buildMotor(definition)
  try {
    globalThis.FileReader ??= class {
      readAsArrayBuffer(blob) {
        blob.arrayBuffer().then((buffer) => {
          this.result = buffer
          this.onloadend?.()
        })
      }
    }
    const scene = new Scene()
    scene.add(built.root)
    const exported = Buffer.from(
      await new GLTFExporter().parseAsync(scene, { binary: true, trs: true }),
    )
    const glb =
      definition.detail === 'studio'
        ? embedIndustrialMaps(exported, definition.materials)
        : exported
    requireValue(
      glb.length <= educationalBudgets[definition.detail].bytes,
      'educational export budget',
    )
    const manifest = {
      id: definition.id,
      name: definition.name,
      classification: definition.accuracy.classification,
      revision: definition.revision,
      glbSha256: createHash('sha256').update(glb).digest('hex'),
      bytes: glb.length,
      triangles: built.triangles,
      meshes: built.meshes,
      components: built.components,
      canExplode: definition.capabilities.explodedView,
    }
    validateGeneratedManifest(glb, manifest)
    return { glb, manifest }
  } finally {
    built.dispose()
  }
}
