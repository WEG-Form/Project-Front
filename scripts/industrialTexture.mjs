import { readFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { Float32BufferAttribute } from 'three'

// Grain is periodic, generated in linear data space, and carries no lighting.
const size = 128
const tau = Math.PI * 2
const crcTable = Array.from({ length: 256 }, (_, i) => {
  let value = i
  for (let bit = 0; bit < 8; bit++)
    value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  return value >>> 0
})

function chunk(name, data) {
  const type = Buffer.from(name)
  const result = Buffer.alloc(data.length + 12)
  result.writeUInt32BE(data.length)
  type.copy(result, 4)
  data.copy(result, 8)
  let crc = 0xffffffff
  for (const byte of result.subarray(4, -4))
    crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]
  result.writeUInt32BE((crc ^ 0xffffffff) >>> 0, result.length - 4)
  return result
}

function png(pixel) {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(size, 0)
  head.writeUInt32BE(size, 4)
  head[8] = 8
  head[9] = 2
  const rows = Buffer.alloc(size * (1 + size * 3))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const bytes = pixel((x * tau) / size, (y * tau) / size)
      const offset = y * (1 + size * 3) + 1 + 3 * x
      rows.set(bytes, offset)
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function grain(u, v) {
  return (
    0.33 * Math.sin(13 * u + 17 * v) +
    0.22 * Math.cos(31 * u - 19 * v) +
    0.24 * Math.sin(29 * u + 37 * v) +
    0.21 * Math.sin(7 * u - 12 * v)
  )
}

// Periodic value noise gives the casting irregular pits at two scales.
function castingHeight(u, v, cells) {
  const x = (u * cells) / tau
  const y = (v * cells) / tau
  const hash = (i, j) => {
    const wrap = (n) => ((n % cells) + cells) % cells
    let bits =
      Math.imul(wrap(i) + 1, 374761393) ^ Math.imul(wrap(j) + 11, 668265263)
    bits = Math.imul(bits ^ (bits >>> 13), 1274126177)
    return (bits >>> 0) / 4294967296
  }
  const i = Math.floor(x),
    j = Math.floor(y)
  const smooth = (t) => t * t * (3 - 2 * t)
  const a = smooth(x - i),
    b = smooth(y - j)
  return (
    (1 - b) * ((1 - a) * hash(i, j) + a * hash(i + 1, j)) +
    b * ((1 - a) * hash(i, j + 1) + a * hash(i + 1, j + 1))
  )
}
function relief(u, v) {
  return castingHeight(u, v, 15) + 0.53 * castingHeight(u, v, 38)
}

export function setFinishUv(geometry, material) {
  // Tube UVs follow a conductor from slot to slot and around its section.
  if (material === 'varnish') return geometry
  if (material === 'plate') {
    const uv = geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
    return geometry
  }
  // Projection is selected per triangle and kept coherent across its corners.
  const faceGeometry = geometry.index ? geometry.toNonIndexed() : geometry
  if (faceGeometry !== geometry) geometry.dispose()
  const position = faceGeometry.getAttribute('position')
  const normal = faceGeometry.getAttribute('normal')
  const uv = new Float32Array(position.count * 2)
  const axes = ['getX', 'getY', 'getZ']
  for (let i = 0; i < position.count; i += 3) {
    const abs = axes.map((axis) =>
      Math.abs(normal[axis](i) + normal[axis](i + 1) + normal[axis](i + 2)),
    )
    const omit = abs.indexOf(Math.max(...abs))
    const [a, b] = axes.filter((_, index) => index !== omit)
    for (let vertex = i; vertex < i + 3; vertex++) {
      const x = position.getX(vertex)
      const angle =
        Math.atan2(position.getZ(vertex), position.getY(vertex)) / tau
      if (material === 'lamination') {
        uv[vertex * 2] = Math.abs(normal.getX(vertex)) > 0.9 ? 0.04 : x * 4
        uv[vertex * 2 + 1] = position[a](vertex) + position[b](vertex)
      } else if (material === 'shieldSteel') {
        uv[vertex * 2] =
          Math.hypot(position.getY(vertex), position.getZ(vertex)) * 6
        uv[vertex * 2 + 1] = angle
      } else if (material === 'machinedFace') {
        uv[vertex * 2] = 0.5 + position.getY(vertex) * 0.5
        uv[vertex * 2 + 1] = 0.5 + position.getZ(vertex) * 0.5
      } else if (material === 'polished') {
        uv[vertex * 2] = x * 1.8
        uv[vertex * 2 + 1] = angle
      } else {
        uv[vertex * 2] = position[a](vertex) * 2.8
        uv[vertex * 2 + 1] = position[b](vertex) * 2.8
      }
    }
  }
  faceGeometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  faceGeometry.normalizeNormals()
  return faceGeometry
}

export function embedIndustrialMaps(file, overrides = {}) {
  const length = file.readUInt32LE(12)
  const content = JSON.parse(file.subarray(20, 20 + length))
  const source = file.subarray(28 + length)
  const resources = [source]
  let offset = source.length
  const textures = [
    [
      'Cast finish normal',
      png((u, v) => [
        128 +
          Math.round(
            19 * (relief(u + tau / 128, v) - relief(u - tau / 128, v)),
          ),
        128 +
          Math.round(
            19 * (relief(u, v + tau / 128) - relief(u, v - tau / 128)),
          ),
        254,
      ]),
    ],
    [
      'Turning marks normal',
      png((u, v) => [
        128 + Math.round(5 * Math.sin(53 * u) + 3 * grain(u, v)),
        128 + Math.round(3 * grain(v, u)),
        254,
      ]),
    ],
    [
      'Paint roughness',
      png((u, v) => [255, 133 + Math.round(14 * (relief(u, v) - 0.75)), 0]),
    ],
    [
      'Machined roughness and metalness',
      png((u, v) => [
        255,
        73 + Math.round(4 * Math.sin(53 * u) + 6 * grain(u, v)),
        255,
      ]),
    ],
  ]
  const flangeIndex = textures.length
  if (content.materials.some((material) => material.name === 'machinedFace')) {
    textures.push([
      'Face turning roughness',
      png((u, v) => [
        255,
        111 +
          Math.round(
            14 * Math.cos(66 * Math.hypot(u - Math.PI, v - Math.PI)) +
              3 * grain(u, v),
          ),
        255,
      ]),
    ])
  }
  const plateIndex = textures.length
  if (content.materials.some((material) => material.name === 'plate')) {
    textures.push([
      'Educational identification plate',
      readFileSync(
        new URL('./industrial-modeling/w22-study-plate.png', import.meta.url),
      ),
    ])
  }
  // Base colour carries the oxide between sheets and the darker valleys
  // between adjacent enamelled wires. Both patterns tile at their UV seams.
  const finishTextures = new Map()
  for (const [name, label, pixel] of [
    [
      'lamination',
      'Stacked electrical steel',
      (u, v) => {
        const seam = Math.pow(0.5 + 0.5 * Math.cos(16 * u), 4)
        const luma = Math.round(
          237 - 51 * seam + 4 * Math.cos(3 * u) + 3 * grain(u, v),
        )
        return [luma, luma, luma]
      },
    ],
    [
      'varnish',
      'Parallel enamelled conductors',
      (u, v) => {
        const wire = 0.5 + 0.5 * Math.cos(14 * v + 0.36 * Math.sin(2 * u + v))
        const luma = Math.round(246 - 76 * wire ** 3 + 4 * Math.sin(3 * v))
        return [luma, luma - 6, luma - 12]
      },
    ],
  ]) {
    if (content.materials.some((material) => material.name === name)) {
      finishTextures.set(name, textures.length)
      textures.push([label, png(pixel)])
    }
  }
  content.images = []
  content.textures = []
  for (const [name, bytes] of textures) {
    const index = content.images.length
    content.images.push({
      name,
      mimeType: 'image/png',
      bufferView: content.bufferViews.length,
    })
    content.textures.push({ source: index })
    content.bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: bytes.length,
    })
    const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4)
    resources.push(bytes, padding)
    offset += bytes.length + padding.length
  }
  for (const material of content.materials) {
    if (finishTextures.has(material.name)) {
      material.pbrMetallicRoughness.baseColorTexture = {
        index: finishTextures.get(material.name),
      }
      continue
    }
    if (material.name === 'shieldSteel') {
      material.normalTexture = { index: 1, scale: 0.28 }
      continue
    }
    if (material.name === 'plate') {
      material.pbrMetallicRoughness.baseColorTexture = { index: plateIndex }
      continue
    }
    if (material.name === 'machinedFace') {
      material.pbrMetallicRoughness.roughnessFactor =
        overrides.machinedFace?.roughness ?? 1
      material.pbrMetallicRoughness.metallicRoughnessTexture = {
        index: flangeIndex,
      }
      continue
    }
    const paint = ['paint', 'rim'].includes(material.name)
    if (!paint && material.name !== 'polished') continue
    material.normalTexture = {
      index: paint ? 0 : 1,
      scale: paint ? 0.62 : 0.34,
    }
    material.pbrMetallicRoughness.roughnessFactor =
      overrides[material.name]?.roughness ?? 1
    material.pbrMetallicRoughness.metallicRoughnessTexture = {
      index: paint ? 2 : 3,
    }
  }
  content.buffers[0].byteLength = offset
  const json = Buffer.from(JSON.stringify(content))
  const encoded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20)
  json.copy(encoded)
  const header = Buffer.alloc(20)
  for (const [i, value] of [
    0x46546c67,
    2,
    28 + encoded.length + offset,
    encoded.length,
    0x4e4f534a,
  ].entries())
    header.writeUInt32LE(value, 4 * i)
  const bin = Buffer.alloc(8)
  bin.writeUInt32LE(offset)
  bin.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, encoded, bin, ...resources])
}
