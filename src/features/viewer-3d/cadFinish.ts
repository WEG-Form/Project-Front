import { Mesh, MeshStandardMaterial } from 'three'
import type { Object3D, Vector3 } from 'three'
import type { CadEntry } from './model'
import { industrialFinishFor, industrialQuality } from './industrialMaterials'
import { applyIndustrialSurface } from './industrialSurface'

export function applyCadFinish(
  scene: Object3D,
  entry: CadEntry,
  modelSize: number,
  origin: Vector3,
) {
  const finish = industrialFinishFor(entry)
  if (!finish) return

  const quality = industrialQuality()
  const painted = new Set<MeshStandardMaterial>()
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material]
    for (const material of materials) {
      if (!(material instanceof MeshStandardMaterial) || painted.has(material))
        continue

      const { r, g, b } = material.color
      if (
        material.map ||
        material.vertexColors ||
        Math.max(r, g, b) - Math.min(r, g, b) > 0.02
      )
        continue

      applyIndustrialSurface(material, finish, quality, modelSize, origin)
      painted.add(material)
    }
  })
  return painted.size ? quality : undefined
}
