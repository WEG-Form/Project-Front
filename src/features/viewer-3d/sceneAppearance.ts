import {
  AlwaysStencilFunc,
  Box3,
  KeepStencilOp,
  Mesh,
  NotEqualStencilFunc,
  ReplaceStencilOp,
} from 'three'
import type { Material } from 'three'
import type { LocalModel } from './model'

export function isComponentShown(
  id: string,
  hidden: ReadonlySet<string>,
  isolated: string | null,
) {
  return isolated ? id === isolated : !hidden.has(id)
}

export function visibleBounds(
  asset: LocalModel,
  hidden: ReadonlySet<string>,
  isolated: string | null,
  targetId?: string,
) {
  const bounds = new Box3()
  const meshBounds = new Box3()
  asset.root.updateMatrixWorld(true)
  for (const [object, id] of asset.meshOwners) {
    if (!(object instanceof Mesh) || !isComponentShown(id, hidden, isolated))
      continue
    if (targetId && id !== targetId) continue
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox()
    const localBounds = object.geometry.boundingBox
    if (localBounds)
      bounds.union(
        meshBounds.copy(localBounds).applyMatrix4(object.matrixWorld),
      )
  }
  return bounds
}

export function applyComponentVisibility(
  asset: Pick<LocalModel, 'meshOwners'>,
  hidden: ReadonlySet<string>,
  isolated: string | null,
) {
  const restore: Array<() => void> = []
  for (const [mesh, id] of asset.meshOwners) {
    if (isComponentShown(id, hidden, isolated)) continue
    const { layers } = mesh
    const mask = layers.mask
    // Layer filtering excludes the mesh from rendering and picking without
    // hiding independently owned children in a local model.
    layers.disableAll()
    restore.push(() => {
      layers.mask = mask
    })
  }
  return () => restore.forEach((restoreMesh) => restoreMesh())
}

const contextOpacity = 0.15
const manualOpacity = 0.32
const fadeDuration = 0.16
const selectionStencilBit = 1

type Appearance = 'normal' | 'context' | 'manual' | 'selection'

export function createComponentAppearance(
  asset: Pick<LocalModel, 'meshOwners'>,
) {
  const tracks = [...asset.meshOwners].flatMap(([mesh, id]) =>
    mesh instanceof Mesh
      ? [
          {
            mesh,
            id,
            original: mesh.material,
            copies: {} as Partial<Record<Appearance, Mesh['material']>>,
            opacity: 1,
            target: 1,
            appearance: 'normal' as Appearance,
            active: 'normal' as Appearance,
          },
        ]
      : [],
  )
  const materials = new Map<
    string,
    Map<Material, Partial<Record<Appearance, Material>>>
  >()
  let animating = false

  function materialFor(id: string, original: Material, appearance: Appearance) {
    const partMaterials =
      materials.get(id) ??
      new Map<Material, Partial<Record<Appearance, Material>>>()
    const copies = partMaterials.get(original) ?? {}
    const existing = copies[appearance]
    if (existing) return existing
    const clone = original.clone()
    clone.onBeforeCompile = original.onBeforeCompile
    clone.customProgramCacheKey = original.customProgramCacheKey

    if (appearance !== 'selection') {
      clone.transparent = true
      clone.depthWrite = false
    }
    if (appearance === 'selection' || appearance === 'context') {
      const selected = appearance === 'selection'
      // Opaque selection marks its visible pixels. The translucent context
      // skips those pixels, including where the housing passes in front.
      clone.stencilWrite = true
      clone.stencilRef = selectionStencilBit
      clone.stencilFuncMask = selectionStencilBit
      clone.stencilWriteMask = selected ? selectionStencilBit : 0
      clone.stencilFunc = selected ? AlwaysStencilFunc : NotEqualStencilFunc
      clone.stencilFail = KeepStencilOp
      clone.stencilZFail = KeepStencilOp
      clone.stencilZPass = selected ? ReplaceStencilOp : KeepStencilOp
    }

    copies[appearance] = clone
    partMaterials.set(original, copies)
    materials.set(id, partMaterials)
    return clone
  }

  function show(track: (typeof tracks)[number], appearance: Appearance) {
    if (track.active === appearance) return
    const { original, copies, mesh } = track
    if (appearance === 'normal') mesh.material = original
    else {
      copies[appearance] ??= Array.isArray(original)
        ? original.map((material) =>
            materialFor(track.id, material, appearance),
          )
        : materialFor(track.id, original, appearance)
      mesh.material = copies[appearance]
    }
    track.active = appearance
  }

  return {
    update(
      selected: string | null,
      manual: ReadonlySet<string>,
      isolated: string | null,
      instant: boolean,
    ) {
      const focus = isolated ? null : selected
      for (const track of tracks) {
        const { id } = track
        track.appearance = focus
          ? focus === id
            ? 'selection'
            : 'context'
          : manual.has(id) && selected !== id
            ? 'manual'
            : 'normal'
        track.target =
          track.appearance === 'context'
            ? contextOpacity
            : track.appearance === 'manual'
              ? manualOpacity
              : 1
        if (instant || id === selected || isolated) track.opacity = track.target
      }
      this.advance(0)
    },

    advance(delta: number) {
      const step = delta / fadeDuration
      let pending = false
      for (const track of tracks) {
        const { target, appearance } = track
        const distance = target - track.opacity
        track.opacity =
          Math.abs(distance) <= step
            ? target
            : track.opacity + Math.sign(distance) * step
        pending ||= track.opacity !== target
        const display =
          appearance === 'normal' && track.opacity < 1 ? 'manual' : appearance
        show(track, display)
        if (display === 'normal' || display === 'selection') continue

        const originals = Array.isArray(track.original)
          ? track.original
          : [track.original]
        const clones = Array.isArray(track.mesh.material)
          ? track.mesh.material
          : [track.mesh.material]
        clones.forEach((material, index) => {
          material.opacity = originals[index].opacity * track.opacity
        })
      }
      animating = pending
      return animating
    },

    get animating() {
      return animating
    },

    dispose() {
      for (const track of tracks) {
        show(track, 'normal')
        track.copies = {}
        track.opacity = track.target = 1
        track.appearance = 'normal'
      }
      for (const partMaterials of materials.values())
        for (const copies of partMaterials.values())
          for (const material of Object.values(copies)) material.dispose()
      materials.clear()
      animating = false
    },
  }
}
