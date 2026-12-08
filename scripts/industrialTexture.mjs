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

export function setFinishUv(geometry, material) {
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
      uv[vertex * 2] =
        material === 'polished' ? x * 1.8 : position[a](vertex) * 2.8
      uv[vertex * 2 + 1] =
        material === 'polished' ? angle : position[b](vertex) * 2.8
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
        128 + Math.round(17 * grain(u, v)),
        128 + Math.round(17 * grain(v, u)),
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
      png((u, v) => [255, 121 + Math.round(13 * grain(u, v)), 0]),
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
    const paint = ['paint', 'rim'].includes(material.name)
    if (!paint && material.name !== 'polished') continue
    material.normalTexture = {
      index: paint ? 0 : 1,
      scale: paint ? 0.54 : 0.34,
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
