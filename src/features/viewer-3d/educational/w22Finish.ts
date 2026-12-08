import { Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import type { Object3D } from 'three'

export function applyW22Finish(scene: Object3D) {
  const prepared = new Map<MeshStandardMaterial, MeshStandardMaterial>()

  function finish(material: MeshStandardMaterial) {
    const existing = prepared.get(material)
    if (existing) return existing
    let surface = material
    if (material.name === 'paint' || material.name === 'rim') {
      // The baked map already carries the texture of the casting under the paint.
      surface = new MeshPhysicalMaterial({
        name: material.name,
        color: material.color.clone().multiplyScalar(0.92),
        metalness: material.metalness,
        metalnessMap: material.metalnessMap,
        roughness: material.roughness * 0.9,
        roughnessMap: material.roughnessMap,
        normalMap: material.normalMap,
        normalScale: material.normalScale.clone().multiplyScalar(1.2),
        clearcoat: 0.22,
        clearcoatRoughness: 0.38,
      })
    } else if (material.name === 'polished') {
      surface.normalScale.multiplyScalar(1.36)
      surface.roughness *= 0.86
      surface.envMapIntensity = 1.12
    } else if (material.name === 'steel') {
      surface.roughness = 0.41
    } else if (material.name === 'copper') {
      surface.roughness = 0.4
    }
    prepared.set(material, surface)
    return surface
  }

  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.castShadow = true
    object.receiveShadow = true
    const replace = (material: unknown) =>
      material instanceof MeshStandardMaterial ? finish(material) : material
    object.material = Array.isArray(object.material)
      ? object.material.map(replace)
      : replace(object.material)
  })
  for (const [original, surface] of prepared) {
    if (original !== surface) original.dispose()
  }
}
