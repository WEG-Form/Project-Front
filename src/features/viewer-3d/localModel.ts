import {
  Box3,
  BufferGeometry,
  Group,
  LoadingManager,
  Material,
  Mesh,
  Object3D,
  Quaternion,
  Texture,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { applyCadFinish } from './cadFinish'
import { applyW22Finish } from './educational/w22Finish'
import { verifyGlb } from './glbValidation'
import { industrialQuality } from './industrialMaterials'
import { maximumGlbBytes, validateCadEntry } from './manifest'
import type {
  AssemblyComponent,
  CadComponent,
  CadEntry,
  EducationalComponent,
  EducationalEntry,
  LocalModel,
  ModelComponent,
} from './model'

export { verifyGlb } from './glbValidation'

export function disposeModel(root: Group) {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  const bitmaps = new Set<ImageBitmap>()
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    geometries.add(object.geometry)
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
      materials.add(material)
    }
  })
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof Texture) textures.add(value)
    }
    material.dispose()
  }
  for (const texture of textures) {
    texture.dispose()
    if (
      typeof ImageBitmap !== 'undefined' &&
      texture.image instanceof ImageBitmap
    )
      bitmaps.add(texture.image)
  }
  for (const bitmap of bitmaps) bitmap.close()
  for (const geometry of geometries) geometry.dispose()
}

export function setDisplayPose(asset: LocalModel, level: number | boolean) {
  const fraction = typeof level === 'boolean' ? Number(level) : level
  const spread =
    asset.capabilities.explodedView && Number.isFinite(fraction)
      ? Math.min(Math.max(fraction, 0), 1)
      : 0
  for (const component of asset.components) {
    const { object, origin, orientation, scale, cad } = component
    const offset = component.spread ?? cad?.spread
    object.position.copy(origin)
    object.quaternion.copy(orientation)
    object.scale.copy(scale)
    if (spread && offset) {
      object.position.x += offset[0] * spread
      object.position.y += offset[1] * spread
      object.position.z += offset[2] * spread
    }
  }
  asset.root.updateMatrixWorld(true)
}

export async function openLocalModel(file: File): Promise<LocalModel> {
  if (
    !file.name.toLowerCase().endsWith('.glb') ||
    file.size > maximumGlbBytes
  ) {
    throw new Error('Select a GLB within the file size limit')
  }
  return parseModel(await file.arrayBuffer(), file.name)
}

export async function openCatalogModel(bytes: ArrayBuffer, entry: CadEntry) {
  const cad = validateCadEntry(entry)
  if (cad.engineering?.access === 'restricted')
    throw new Error('Restricted CAD asset')
  await verifyModelRevision(bytes, cad)
  return parseModel(bytes, cad.name, cad)
}

export async function openEducationalModel(
  bytes: ArrayBuffer,
  entry: EducationalEntry,
) {
  await verifyModelRevision(bytes, entry)
  return parseModel(bytes, entry.name, entry)
}

async function verifyModelRevision(
  bytes: ArrayBuffer,
  entry: Pick<CadEntry, 'bytes' | 'glbSha256'>,
) {
  if (bytes.byteLength !== entry.bytes)
    throw new Error('Invalid CAD revision length')
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    (byte) => byte.toString(16).padStart(2, '0'),
  ).join('')
  if (digest !== entry.glbSha256) throw new Error('Invalid CAD revision hash')
}

function captureComponent(
  id: string,
  object: Object3D,
  mapping?: CadComponent | EducationalComponent,
): ModelComponent {
  return {
    id,
    name: mapping?.name ?? object.name,
    object,
    origin: object.position.clone(),
    orientation: object.quaternion.clone(),
    scale: object.scale.clone(),
    spread: mapping?.spread,
    cad: mapping && 'dimensionsMm' in mapping ? mapping : undefined,
  }
}

function verifyTransform(
  object: Object3D,
  transform: AssemblyComponent['originalTransform'],
) {
  if (!transform) return
  const q = new Quaternion(...transform.quaternion)
  if (
    object.position.distanceTo(new Vector3(...transform.position)) > 1e-5 ||
    Math.abs(Math.abs(object.quaternion.dot(q)) - 1) > 1e-5 ||
    object.scale.distanceTo(new Vector3(...transform.scale)) > 1e-5
  ) {
    throw new Error(
      'CAD component transform does not match its assembly revision',
    )
  }
}

function verifyGeometry(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position')
  if (!position || position.count < 3)
    throw new Error('The file has no renderable surfaces')
  for (let i = 0; i < position.count; i++) {
    if (
      !Number.isFinite(position.getX(i)) ||
      !Number.isFinite(position.getY(i)) ||
      !Number.isFinite(position.getZ(i))
    )
      throw new Error('Non-finite GLB geometry')
  }
  const index = geometry.getIndex()
  if (index) {
    for (let i = 0; i < index.count; i++) {
      if (index.getX(i) >= position.count)
        throw new Error('Invalid GLB vertex index')
    }
  }
  // Derive the bounds from geometry instead of trusting accessor min/max metadata.
  geometry.computeBoundingBox()
}

function inspectModel(scene: Group, assembly?: CadEntry | EducationalEntry) {
  const components: ModelComponent[] = []
  const meshOwners: LocalModel['meshOwners'] = new Map()
  const parts = new Map(assembly?.components.map((part) => [part.id, part]))
  const marked = new Set<string>()
  const checkedGeometry = new Set<BufferGeometry>()
  const boundParts = new Set<string>()
  function visit(object: Object3D, owner?: string): void {
    if (!object.matrixWorld.elements.every(Number.isFinite))
      throw new Error('Non-finite GLB transform')
    if (assembly && 'cadComponentId' in object.userData) {
      const part = parts.get(object.userData.cadComponentId)
      if (!part || marked.has(part.id) || owner)
        throw new Error('Invalid or duplicate CAD node ownership')
      marked.add(part.id)
      owner = part.id
      verifyTransform(object, part.originalTransform)
      components.push(captureComponent(owner, object, part))
    }
    if (object instanceof Mesh) {
      if (!checkedGeometry.has(object.geometry)) {
        verifyGeometry(object.geometry)
        checkedGeometry.add(object.geometry)
      }
      if (!assembly) {
        owner = String(components.length + 1)
        components.push(captureComponent(owner, object))
      }
      if (!owner || meshOwners.has(object))
        throw new Error('Invalid CAD mesh ownership')
      meshOwners.set(object, owner)
      boundParts.add(owner)
    }
    for (const child of object.children) visit(child, owner)
  }
  scene.updateMatrixWorld(true)
  visit(scene)
  if (
    !components.length ||
    (assembly && (marked.size !== parts.size || boundParts.size !== parts.size))
  ) {
    throw new Error(
      'The file has no renderable surfaces or lacks mapped CAD components',
    )
  }
  return { components, meshOwners }
}

async function parseModel(
  bytes: ArrayBuffer,
  fileName: string,
  assembly?: CadEntry | EducationalEntry,
): Promise<LocalModel> {
  const educational =
    assembly && 'classification' in assembly ? assembly : undefined
  const cad = assembly && !('classification' in assembly) ? assembly : undefined
  const { renderedTriangles, partNodes } = verifyGlb(bytes)
  const mappedAssembly =
    Boolean(educational) ||
    cad?.engineering?.accuracy === 'synthetic' ||
    cad?.engineering?.accuracy === 'engineering-reviewed'
  if (assembly) {
    const expectedPaths = new Map(
      assembly.components.map(({ id, sourcePath }) => [id, sourcePath]),
    )
    if (
      assembly.triangles !== renderedTriangles ||
      partNodes.length !== assembly.components.length ||
      new Set(partNodes.map(({ id }) => id)).size !==
        assembly.components.length ||
      partNodes.some(
        ({ id, path }) =>
          !expectedPaths.has(id) ||
          (mappedAssembly && expectedPaths.get(id) !== path),
      )
    ) {
      throw new Error(
        'GLB geometry or component IDs do not match the CAD revision',
      )
    }
  }
  const manager = new LoadingManager()
  const urls = new Set<string>()
  manager.setURLModifier((url) => {
    if (!url.startsWith('blob:'))
      throw new Error('External resources are disabled')
    urls.add(url)
    return url
  })
  let scene: Group | undefined
  try {
    scene = (await new GLTFLoader(manager).parseAsync(bytes, '')).scene
    const { components, meshOwners } = inspectModel(scene, assembly)
    const bounds = new Box3().setFromObject(scene)
    const dimensions = bounds.getSize(new Vector3())
    const center = bounds.getCenter(new Vector3())
    const largest = Math.max(...dimensions.toArray())
    if (
      !Number.isFinite(largest) ||
      !Number.isFinite(4 / largest) ||
      largest <= 0 ||
      !center.toArray().every(Number.isFinite)
    )
      throw new Error('Invalid assembled GLB bounds')
    if (cad?.engineering?.accuracy === 'engineering-reviewed') {
      const tolerance = Math.max(
        cad.conversion.linearDeflectionMm,
        cad.conversion.maxScaleErrorMm,
      )
      if (
        dimensions
          .toArray()
          .some(
            (value, i) =>
              Math.abs(value * 1000 - cad.dimensionsMm[i]!) > tolerance,
          )
      ) {
        throw new Error('CAD dimensions do not match the reviewed geometry')
      }
    }
    if (
      educational?.id === 'w22-educational' &&
      ['2', '3', '4', '5'].includes(educational.revision)
    )
      applyW22Finish(scene)
    const quality = educational
      ? industrialQuality()
      : cad && !cad.engineering
        ? applyCadFinish(scene, cad, largest, bounds.min)
        : undefined
    if (
      educational &&
      educational.id !== 'w22-educational' &&
      quality === 'balanced'
    ) {
      for (const mesh of meshOwners.keys()) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    }
    const root = new Group()
    root.add(scene)
    root.scale.setScalar(4 / largest)
    root.position.copy(center.multiplyScalar(-4 / largest))
    if (!root.position.toArray().every(Number.isFinite))
      throw new Error('Invalid display bounds')
    const separateParts = components.length > 1 && (!assembly || mappedAssembly)
    return {
      root,
      components,
      meshOwners,
      fileName,
      industrialQuality: quality,
      cad,
      educational,
      capabilities: {
        rotation: true,
        zoom: true,
        assemblySelection: true,
        componentSelection: separateParts,
        explodedView:
          separateParts && mappedAssembly && Boolean(assembly?.canExplode),
        isolation: separateParts,
        visibility: separateParts,
        transparency: separateParts && mappedAssembly,
        sectionView: false,
        verifiedMeasurements: false,
      },
    }
  } catch (error) {
    if (scene) disposeModel(scene)
    throw error
  } finally {
    for (const url of urls) URL.revokeObjectURL(url)
  }
}
