import {
  maximumAccessorElements,
  maximumGlbBytes,
  maximumTriangles,
} from './manifest'

type JsonObject = Record<string, unknown>
const objectLimit = 8_192
const metadataBytesLimit = 2 * 1024 * 1024
const geometryBytesLimit = 96 * 1024 * 1024
const texturePixelLimit = 16 * 1024 * 1024
const accessorLanes: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
}
const componentBytes: Record<number, number> = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4,
}
const supportedExtensions = new Set([
  'KHR_materials_clearcoat',
  'KHR_materials_emissive_strength',
  'KHR_materials_ior',
  'KHR_materials_iridescence',
  'KHR_materials_sheen',
  'KHR_materials_specular',
  'KHR_materials_transmission',
  'KHR_materials_unlit',
  'KHR_materials_volume',
  'KHR_mesh_quantization',
  'KHR_texture_transform',
])

function requireGlb(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function object(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function objects(value: unknown, limit = objectLimit): JsonObject[] {
  if (value === undefined) return []
  requireGlb(
    Array.isArray(value) && value.length <= limit && value.every(object),
    'Invalid GLB object count or structure',
  )
  return value
}

function at<T>(items: T[], index: unknown): T {
  requireGlb(integer(index) && index < items.length, 'Invalid GLB reference')
  return items[index]!
}

function chunkJson(bytes: ArrayBuffer) {
  requireGlb(
    bytes.byteLength >= 20 && bytes.byteLength <= maximumGlbBytes,
    'Invalid GLB size',
  )
  const header = new DataView(bytes)
  const jsonSize = header.getUint32(12, true)
  const jsonEnd = 20 + jsonSize
  requireGlb(
    header.getUint32(0, true) === 0x46546c67 &&
      header.getUint32(4, true) === 2 &&
      header.getUint32(8, true) === bytes.byteLength &&
      header.getUint32(16, true) === 0x4e4f534a &&
      jsonSize > 0 &&
      jsonSize <= metadataBytesLimit &&
      jsonSize % 4 === 0 &&
      jsonEnd <= bytes.byteLength,
    'Invalid GLB header',
  )
  let bin = new DataView(bytes, bytes.byteLength, 0)
  if (jsonEnd < bytes.byteLength) {
    requireGlb(
      bytes.byteLength - jsonEnd >= 8 &&
        header.getUint32(jsonEnd + 4, true) === 0x004e4942,
      'Invalid GLB binary chunk',
    )
    const binSize = header.getUint32(jsonEnd, true)
    requireGlb(
      binSize % 4 === 0 && jsonEnd + 8 + binSize === bytes.byteLength,
      'Invalid GLB binary length',
    )
    bin = new DataView(bytes, jsonEnd + 8, binSize)
  }
  const json: unknown = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(
      new Uint8Array(bytes, 20, jsonSize),
    ),
  )
  requireGlb(object(json), 'Invalid GLB JSON')
  return { json, bin }
}

function verifyExtensions(value: JsonObject) {
  const pending: unknown[] = [value]
  let count = 0
  while (pending.length) {
    requireGlb(++count <= 500_000, 'GLB exceeds metadata budget')
    const current = pending.pop()
    if (Array.isArray(current)) {
      for (const child of current) pending.push(child)
    } else if (object(current)) {
      requireGlb(
        !('uri' in current) && !Object.hasOwn(current, '__proto__'),
        'The GLB must be self-contained',
      )
      if (current.extensions !== undefined) {
        requireGlb(
          object(current.extensions) &&
            Object.keys(current.extensions).every((name) =>
              supportedExtensions.has(name),
            ),
          'Unsupported GLB extension',
        )
      }
      for (const child of Object.values(current)) pending.push(child)
    }
  }
  for (const list of [value.extensionsUsed, value.extensionsRequired]) {
    requireGlb(
      list === undefined ||
        (Array.isArray(list) &&
          list.every((name) => supportedExtensions.has(name))),
      'Unsupported GLB extension',
    )
  }
}

function imageSize(data: DataView, mimeType: unknown): [number, number] {
  if (mimeType === 'image/png') {
    requireGlb(
      data.byteLength >= 33 &&
        data.getUint32(0) === 0x89504e47 &&
        data.getUint32(4) === 0x0d0a1a0a &&
        data.getUint32(8) === 13 &&
        data.getUint32(12) === 0x49484452,
      'Invalid PNG texture',
    )
    for (let offset = 8; offset + 12 <= data.byteLength; ) {
      const length = data.getUint32(offset)
      const type = data.getUint32(offset + 4)
      requireGlb(offset + length + 12 <= data.byteLength, 'Invalid PNG texture')
      requireGlb(type !== 0x6163544c, 'Unsupported animated GLB texture')
      offset += length + 12
    }
    return [data.getUint32(16), data.getUint32(20)]
  }
  requireGlb(
    mimeType === 'image/jpeg' &&
      data.byteLength >= 4 &&
      data.getUint16(0) === 0xffd8,
    'Unsupported GLB texture encoding',
  )
  for (let offset = 2; offset + 4 <= data.byteLength; ) {
    const marker = data.getUint16(offset)
    if (marker === 0xffff) {
      offset++
      continue
    }
    const length = data.getUint16(offset + 2)
    requireGlb(
      marker >= 0xffc0 && length >= 2 && offset + 2 + length <= data.byteLength,
      'Invalid JPEG texture',
    )
    if (marker === 0xffc0 || marker === 0xffc1 || marker === 0xffc2) {
      requireGlb(length >= 8, 'Invalid JPEG frame')
      return [data.getUint16(offset + 7), data.getUint16(offset + 5)]
    }
    if (marker === 0xffda) break
    offset += 2 + length
  }
  throw new Error('Invalid JPEG texture')
}

function checkAccessors(accessors: JsonObject[], views: JsonObject[]) {
  let elements = 0
  let effectiveBytes = 0
  for (const accessor of accessors) {
    requireGlb(
      integer(accessor.count) && accessor.count > 0,
      'Invalid accessor',
    )
    elements += accessor.count
    requireGlb(
      elements <= maximumAccessorElements,
      'Model exceeds geometry budget',
    )
    const width =
      typeof accessor.type === 'string' &&
      Object.hasOwn(accessorLanes, accessor.type)
        ? accessorLanes[accessor.type]!
        : 0
    const elementBytes =
      typeof accessor.componentType === 'number'
        ? componentBytes[accessor.componentType]
        : undefined
    requireGlb(
      elementBytes && width && accessor.sparse === undefined,
      'Unsupported GLB accessor',
    )
    const itemBytes = width * elementBytes
    effectiveBytes += accessor.count * itemBytes
    requireGlb(
      effectiveBytes <= geometryBytesLimit,
      'Model exceeds geometry budget',
    )
    if (accessor.bufferView === undefined) continue
    const {
      byteLength,
      byteStride = itemBytes,
      byteOffset: viewOffset = 0,
    } = at(views, accessor.bufferView)
    const offset = accessor.byteOffset ?? 0
    requireGlb(
      integer(byteLength) &&
        integer(byteStride) &&
        integer(viewOffset) &&
        integer(offset) &&
        byteStride >= itemBytes &&
        byteStride % elementBytes === 0 &&
        (viewOffset + offset) % elementBytes === 0 &&
        offset + (accessor.count - 1) * byteStride + itemBytes <= byteLength,
      'Accessor exceeds its GLB buffer view',
    )
  }
}

function checkGeometry(meshes: JsonObject[], accessors: JsonObject[]) {
  let primitiveCount = 0
  return meshes.map((mesh) => {
    requireGlb(
      mesh.weights === undefined &&
        Array.isArray(mesh.primitives) &&
        mesh.primitives.length > 0,
      'Invalid GLB mesh',
    )
    let triangles = 0
    for (const primitive of mesh.primitives) {
      requireGlb(
        ++primitiveCount <= objectLimit &&
          object(primitive) &&
          (primitive.mode === undefined || primitive.mode === 4) &&
          primitive.targets === undefined &&
          object(primitive.attributes),
        'Unsupported GLB primitive',
      )
      const positions = at(accessors, primitive.attributes.POSITION)
      const count = positions.count as number
      requireGlb(
        positions.type === 'VEC3' &&
          Object.values(primitive.attributes).every(
            (index) => at(accessors, index).count === count,
          ),
        'Invalid GLB mesh attributes',
      )
      const indices =
        primitive.indices === undefined
          ? undefined
          : at(accessors, primitive.indices)
      requireGlb(
        !indices ||
          (indices.type === 'SCALAR' &&
            [5121, 5123, 5125].includes(Number(indices.componentType))),
        'Invalid GLB triangle indices',
      )
      const triangleCount =
        ((indices?.count as number | undefined) ?? count) / 3
      requireGlb(
        Number.isSafeInteger(triangleCount) && triangleCount > 0,
        'Invalid GLB triangle count',
      )
      triangles += triangleCount
    }
    return triangles
  })
}

type PartNode = { id: string; path: string }

function checkNodeTransform(node: JsonObject) {
  function finiteTuple(value: unknown, length: number): value is number[] {
    return (
      Array.isArray(value) &&
      value.length === length &&
      value.every(
        (item: unknown) => typeof item === 'number' && Number.isFinite(item),
      )
    )
  }
  const { matrix, translation, rotation, scale } = node
  requireGlb(
    matrix === undefined ||
      (finiteTuple(matrix, 16) &&
        matrix[3] === 0 &&
        matrix[7] === 0 &&
        matrix[11] === 0 &&
        matrix[15] === 1 &&
        translation === undefined &&
        rotation === undefined &&
        scale === undefined),
    'Invalid GLB node matrix',
  )
  requireGlb(
    translation === undefined || finiteTuple(translation, 3),
    'Invalid GLB node translation',
  )
  requireGlb(
    rotation === undefined ||
      (finiteTuple(rotation, 4) &&
        Math.abs(Math.hypot(...rotation) - 1) < 1e-4),
    'Invalid GLB node rotation',
  )
  requireGlb(
    scale === undefined ||
      (finiteTuple(scale, 3) && scale.every((axis) => axis !== 0)),
    'Invalid GLB node scale',
  )
}

function inspectScene(json: JsonObject, meshTriangles: number[]) {
  requireGlb(
    json.animations === undefined && json.skins === undefined,
    'Unsupported animated GLB',
  )
  const nodes = objects(json.nodes)
  const scenes = objects(json.scenes, 32)
  const childParents = new Set<number>()
  for (const node of nodes) {
    checkNodeTransform(node)
    requireGlb(
      node.skin === undefined && node.weights === undefined,
      'Unsupported animated GLB node',
    )
    if (node.mesh !== undefined) at(meshTriangles, node.mesh)
    if (node.children === undefined) continue
    requireGlb(Array.isArray(node.children), 'Invalid GLB node children')
    for (const index of node.children) {
      at(nodes, index)
      requireGlb(!childParents.has(index), 'Duplicate GLB node ownership')
      childParents.add(index)
    }
  }
  const defaultScene =
    scenes.length > 0 ? at(scenes, json.scene ?? 0) : undefined
  const partNodes: PartNode[] = []
  let renderedTriangles = 0
  let totalTriangles = 0
  const visitedNodes = new Set<number>()
  for (const scene of scenes) {
    requireGlb(
      scene.nodes === undefined || Array.isArray(scene.nodes),
      'Invalid GLB scene roots',
    )
    const visited = new Set<number>()
    function visit(index: number, path: string, depth: number): void {
      const node = at(nodes, index)
      requireGlb(
        depth < 64 && !visited.has(index),
        'Invalid GLB scene hierarchy',
      )
      visited.add(index)
      visitedNodes.add(index)
      if (node.mesh !== undefined) {
        const amount = at(meshTriangles, node.mesh)
        totalTriangles += amount
        requireGlb(
          totalTriangles <= maximumTriangles,
          'Model exceeds triangle budget',
        )
        if (scene === defaultScene) renderedTriangles += amount
      }
      if (
        scene === defaultScene &&
        object(node.extras) &&
        'cadComponentId' in node.extras
      ) {
        requireGlb(
          typeof node.extras.cadComponentId === 'string',
          'Invalid GLB component ID',
        )
        partNodes.push({ id: node.extras.cadComponentId, path })
      }
      if (Array.isArray(node.children)) {
        node.children.forEach((child, i) =>
          visit(child, `${path}.${i}`, depth + 1),
        )
      }
    }
    if (Array.isArray(scene.nodes)) {
      scene.nodes.forEach((index, i) => {
        requireGlb(!childParents.has(index), 'Invalid GLB scene root ownership')
        visit(index, String(i), 0)
      })
    }
  }
  requireGlb(
    visitedNodes.size === nodes.length,
    'Unreferenced GLB node or cycle',
  )
  return { partNodes, renderedTriangles }
}

export function verifyGlb(bytes: ArrayBuffer) {
  const { json, bin } = chunkJson(bytes)
  verifyExtensions(json)
  const buffers = objects(json.buffers, 1)
  const views = objects(json.bufferViews)
  const bufferLength = buffers[0]?.byteLength ?? 0
  requireGlb(
    integer(bufferLength) &&
      bin.byteLength >= bufferLength &&
      bin.byteLength - bufferLength <= 3,
    'Invalid GLB buffer length',
  )
  for (const view of views) {
    const { buffer, byteOffset = 0, byteLength, byteStride } = view
    requireGlb(
      buffers.length === 1 &&
        buffer === 0 &&
        integer(byteOffset) &&
        integer(byteLength) &&
        byteLength > 0 &&
        byteOffset + byteLength <= bufferLength &&
        (byteStride === undefined ||
          (integer(byteStride) &&
            byteStride >= 4 &&
            byteStride <= 252 &&
            byteStride % 4 === 0)),
      'Invalid GLB buffer view',
    )
  }
  const accessors = objects(json.accessors)
  checkAccessors(accessors, views)
  requireGlb(
    object(json.asset) &&
      json.asset.version === '2.0' &&
      (json.asset.minVersion === undefined || json.asset.minVersion === '2.0'),
    'Invalid GLB asset version',
  )
  const images = objects(json.images, 16)
  const textures = objects(json.textures, 32)
  objects(json.materials, 512)
  const samplers = objects(json.samplers, 32)
  let pixels = 0
  const imagePixels = images.map((image) => {
    const view = at(views, image.bufferView)
    const data = new DataView(
      bytes,
      bin.byteOffset + Number(view.byteOffset ?? 0),
      Number(view.byteLength),
    )
    const [width, height] = imageSize(data, image.mimeType)
    requireGlb(
      width > 0 && height > 0 && width <= 4096 && height <= 4096,
      'Model exceeds texture dimensions',
    )
    return width * height
  })
  for (const texture of textures) {
    pixels += at(imagePixels, texture.source)
    if (texture.sampler !== undefined) at(samplers, texture.sampler)
    requireGlb(pixels <= texturePixelLimit, 'Model exceeds texture budget')
  }
  return inspectScene(json, checkGeometry(objects(json.meshes), accessors))
}
