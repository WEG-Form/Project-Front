import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const source = new URL('../../.harness/weg-cad/converted/', import.meta.url)
const output = new URL('../../.harness/logs/asset-production/', import.meta.url)
const id = 'od5-b3'
const sha256 = (value) => createHash('sha256').update(value).digest('hex')
const catalog = JSON.parse(readFileSync(new URL('index.json', source)))
const current = catalog.models.find((record) => record.id === id)
const raster = JSON.parse(readFileSync(new URL('medium-mesh.json', output)))
const exact = JSON.parse(readFileSync(new URL('step-audit.json', output)))
const baseline = JSON.parse(readFileSync(new URL('mesh-audit.json', output)))
assert.equal(baseline.sourceHashes.glb, current.glbSha256)
assert.equal(baseline.sourceHashes.step, current.source.stepSha256)
assert.equal(exact.valid, true)
assert.equal(exact.solids, 1)
const tolerance = 0.04

function unpack(file) {
  const size = file.readUInt32LE(12)
  assert.equal(file.readUInt32LE(0), 0x46546c67)
  const json = JSON.parse(file.subarray(20, 20 + size))
  return { json, bin: file.subarray(28 + size) }
}

function attribute(json, bin, index, width) {
  const accessor = json.accessors[index]
  const view = json.bufferViews[accessor.bufferView]
  const offset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  const size = accessor.componentType === 5123 ? 2 : 4
  const readers = {
    5123: 'readUInt16LE',
    5125: 'readUInt32LE',
    5126: 'readFloatLE',
  }
  return Array.from({ length: accessor.count * width }, (_, i) => {
    const byte =
      offset +
      Math.floor(i / width) * (view.byteStride ?? width * size) +
      (i % width) * size
    return bin[readers[accessor.componentType]](byte)
  })
}

const quantizedVertex = ([x, y, z]) =>
  [x, y, z].map((v) => Math.round(v * 1e6)).join(',')
function orientedKey(a, b, c) {
  return [`${a}|${b}|${c}`, `${b}|${c}|${a}`, `${c}|${a}|${b}`].sort()[0]
}

function verifySurface(json, bin) {
  const expected = new Map()
  const sourceKeys = []
  const sourceNormals = new Map()
  for (let i = 0; i < raster.positions.length; i += 3) {
    const key = quantizedVertex(
      raster.positions.slice(i, i + 3).map((v) => Math.fround(v / 1000)),
    )
    sourceKeys.push(key)
    const normals = sourceNormals.get(key) ?? []
    normals.push(raster.normals.slice(i, i + 3))
    sourceNormals.set(key, normals)
  }
  for (let i = 0; i < raster.indices.length; i += 3) {
    const key = orientedKey(
      ...raster.indices.slice(i, i + 3).map((index) => sourceKeys[index]),
    )
    expected.set(key, (expected.get(key) ?? 0) + 1)
  }
  const bounds = Array.from({ length: 3 }, () => [Infinity, -Infinity])
  let triangles = 0
  let vertices = 0
  let maxNormalAngleDeg = 0
  assert.equal(json.meshes.length, 1)
  assert.equal(json.meshes[0].primitives.length, 4)
  for (const primitive of json.meshes[0].primitives) {
    const pos = attribute(json, bin, primitive.attributes.POSITION, 3)
    const normals = attribute(json, bin, primitive.attributes.NORMAL, 3)
    const indices = attribute(json, bin, primitive.indices, 1)
    assert.equal(pos.length, normals.length)
    assert.ok(primitive.attributes.TEXCOORD_0 !== undefined)
    vertices += pos.length / 3
    const pointKeys = []
    for (let i = 0; i < pos.length; i += 3) {
      const point = pos.slice(i, i + 3)
      for (const [axis, coordinate] of point.entries()) {
        bounds[axis][0] = Math.min(bounds[axis][0], coordinate * 1000)
        bounds[axis][1] = Math.max(bounds[axis][1], coordinate * 1000)
      }
      const normal = normals.slice(i, i + 3)
      const length = Math.hypot(...normal)
      assert.ok(Math.abs(length - 1) < 1e-5)
      const key = quantizedVertex(point)
      const authored = sourceNormals.get(key)
      assert.ok(
        authored,
        'Export contains a vertex absent from the source mesh',
      )
      const bestDot = Math.max(
        ...authored.map(
          (source) =>
            source.reduce((sum, v, axis) => sum + v * normal[axis], 0) / length,
        ),
      )
      maxNormalAngleDeg = Math.max(
        maxNormalAngleDeg,
        (Math.acos(Math.min(1, Math.max(-1, bestDot))) * 180) / Math.PI,
      )
      pointKeys.push(key)
    }
    for (let i = 0; i < indices.length; i += 3) {
      const key = orientedKey(
        ...indices.slice(i, i + 3).map((index) => pointKeys[index]),
      )
      const count = expected.get(key)
      assert.ok(count, 'Export altered triangle position or winding: ' + key)
      if (count === 1) expected.delete(key)
      else expected.set(key, count - 1)
    }
    triangles += indices.length / 3
  }
  assert.equal(expected.size, 0, 'Export lost source triangles')
  const maxBoundsDeviationMm = Math.max(
    ...bounds.flatMap((pair, axis) =>
      pair.map((coordinate, endpoint) =>
        Math.abs(coordinate - exact.bounds[axis][endpoint]),
      ),
    ),
  )
  assert.ok(maxBoundsDeviationMm <= tolerance)
  assert.ok(
    maxNormalAngleDeg < 1,
    `Export changed vertex normals by ${maxNormalAngleDeg} degrees`,
  )
  return {
    triangles,
    vertices,
    bounds,
    maxBoundsDeviationMm,
    maxNormalAngleDeg,
  }
}

function pack(json, bin) {
  const payload = Buffer.from(JSON.stringify(json))
  const padded = Buffer.alloc(Math.ceil(payload.length / 4) * 4, 0x20)
  payload.copy(padded)
  const header = Buffer.alloc(20)
  header.writeUInt32LE(0x46546c67, 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(header.length + padded.length + 8 + bin.length, 8)
  header.writeUInt32LE(padded.length, 12)
  header.writeUInt32LE(0x4e4f534a, 16)
  const binaryHeader = Buffer.alloc(8)
  binaryHeader.writeUInt32LE(bin.length, 0)
  binaryHeader.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, padded, binaryHeader, bin])
}

const raw = unpack(readFileSync(new URL('od5-b3-blender.glb', output)))
const [body] = raw.json.nodes
assert.equal(raw.json.nodes.length, 1)
assert.equal(body.mesh, 0)
assert.ok(!body.translation && !body.rotation && !body.scale && !body.matrix)
const audit = verifySurface(raw.json, raw.bin)
assert.ok(
  raw.json.materials.every(
    (material) =>
      material.normalTexture &&
      material.occlusionTexture &&
      material.pbrMetallicRoughness.metallicRoughnessTexture,
  ),
)
const original = readFileSync(new URL(id + '.glb', source))
assert.equal(sha256(original), current.glbSha256)
const hierarchy = unpack(original).json
raw.json.nodes = hierarchy.nodes
raw.json.nodes[0].extras = { formDisplayFinish: 'od5-b3-baked-v1' }
raw.json.scenes = hierarchy.scenes
raw.json.scene = hierarchy.scene ?? 0
const candidate = pack(raw.json, raw.bin)
assert.ok(
  candidate.length < 8 * 1024 * 1024,
  'Candidate exceeds pilot transfer budget',
)
const candidateHash = sha256(candidate)
const catalogDirectory = 'pilot-catalog-' + candidateHash.slice(0, 12)
const stage = new URL(catalogDirectory + '/', output)

mkdirSync(stage, { recursive: true })
for (const entry of catalog.models) {
  const format = entry.id + '.glb'
  const file = readFileSync(new URL(format, source))
  assert.equal(sha256(file), entry.glbSha256)
  writeFileSync(new URL(format, stage), entry.id === id ? candidate : file)
}
const pilot = {
  ...current,
  triangles: audit.triangles,
  bytes: candidate.length,
  glbSha256: candidateHash,
  conversion: {
    ...current.conversion,
    linearDeflectionMm: tolerance,
    angularDeflectionRad: 0.14,
    maxScaleErrorMm: audit.maxBoundsDeviationMm,
  },
}
catalog.models = catalog.models.map((entry) =>
  entry.id === id ? pilot : entry,
)
writeFileSync(
  new URL('index.json', stage),
  JSON.stringify(catalog, null, 2) + '\n',
)
writeFileSync(new URL('od5-b3-visual-v1.glb', output), candidate)
writeFileSync(
  new URL('compose.pilot.yml', output),
  `services:
  backend:
    volumes:
      - ./.harness/logs/asset-production/${catalogDirectory}:/opt/form-cad:ro
`,
)
writeFileSync(
  new URL('candidate-audit.json', output),
  JSON.stringify(
    {
      ...audit,
      model: pilot,
      images: raw.json.images.map((image) => ({
        name: image.name,
        mimeType: image.mimeType,
        bytes: raw.json.bufferViews[image.bufferView].byteLength,
      })),
    },
    null,
    2,
  ) + '\n',
)
console.log(
  `Staged only ${id} with ${audit.triangles} triangles and ${candidate.length} bytes. The original library remains intact.`,
)
