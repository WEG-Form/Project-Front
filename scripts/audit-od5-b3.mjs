import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Vector3 } from 'three'
import initializeOcct from 'occt-import-js'

const root = new URL('../../.harness/weg-cad/', import.meta.url)
const output = new URL('../../.harness/logs/asset-production/', import.meta.url)
const step = readFileSync(new URL('OD5_B3.stp', root))
const glb = readFileSync(new URL('converted/od5-b3.glb', root))
const archive = readFileSync(new URL('od5-b3.zip', root))
const record = JSON.parse(
  readFileSync(new URL('converted/index.json', root)),
).models.find(({ id }) => id === 'od5-b3')
const sha256 = (data) => createHash('sha256').update(data).digest('hex')
assert.equal(sha256(step), record.source.stepSha256)
assert.equal(sha256(archive), record.source.archiveSha256)
assert.equal(sha256(glb), record.glbSha256)

const cad = await initializeOcct()
const candidates = [
  [
    'baseline',
    record.conversion.linearDeflectionMm,
    record.conversion.angularDeflectionRad,
  ],
  ['medium', 0.04, 0.14],
  ['fine', 0.025, 0.11],
  ['very-fine', 0.01, 0.07],
]
mkdirSync(output, { recursive: true })

function inspectTriangles(positions, normals, indices, faces, unitsPerMm) {
  const a = new Vector3()
  const b = new Vector3()
  const c = new Vector3()
  const across = new Vector3()
  const normal = new Vector3()
  const midpoint = new Vector3()
  const samples = []
  let degenerate = 0
  let opposite = 0
  let maxNormalLengthError = 0
  let sampleFace = 0
  for (let i = 0; i < normals.length; i += 3) {
    maxNormalLengthError = Math.max(
      maxNormalLengthError,
      Math.abs(normal.fromArray(normals, i).length() - 1),
    )
  }
  for (let i = 0; i < indices.length; i += 3) {
    a.fromArray(positions, 3 * indices[i])
    b.fromArray(positions, 3 * indices[i + 1])
    c.fromArray(positions, 3 * indices[i + 2])
    const cross = across.subVectors(b, a).cross(normal.subVectors(c, a))
    if (cross.length() < 1e-6 * unitsPerMm ** 2) degenerate++
    else if (cross.dot(normal.fromArray(normals, 3 * indices[i])) < 0)
      opposite++
    const triangle = i / 3
    if (triangle === faces[sampleFace]?.first) {
      samples.push(
        midpoint
          .copy(a)
          .add(b)
          .add(c)
          .multiplyScalar(1 / (3 * unitsPerMm))
          .toArray(),
      )
      sampleFace++
    }
  }
  return {
    vertices: positions.length / 3,
    triangles: indices.length / 3,
    maxNormalLengthError,
    degenerate,
    opposite,
    samples,
  }
}

const reports = []
const jsonLength = glb.readUInt32LE(12)
const json = JSON.parse(glb.subarray(20, 20 + jsonLength))
const [primitive] = json.meshes[0].primitives
function readAttribute(index, width) {
  const accessor = json.accessors[index]
  const view = json.bufferViews[accessor.bufferView]
  const offset =
    28 + jsonLength + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  const readers = {
    5123: 'readUInt16LE',
    5125: 'readUInt32LE',
    5126: 'readFloatLE',
  }
  const size = accessor.componentType === 5123 ? 2 : 4
  return Array.from({ length: accessor.count * width }, (_, i) => {
    const byte =
      offset +
      Math.floor(i / width) * (view.byteStride ?? width * size) +
      (i % width) * size
    return glb[readers[accessor.componentType]](byte)
  })
}

let baseline
for (const [label, linearDeflection, angularDeflection] of candidates) {
  const baselineUnit = label === 'baseline' ? 1000 : 1
  const result = cad.ReadStepFile(step, {
    linearUnit: baselineUnit === 1000 ? 'meter' : 'millimeter',
    linearDeflectionType: 'absolute_value',
    linearDeflection: linearDeflection / baselineUnit,
    angularDeflection,
  })
  assert.equal(result.success, true)
  assert.equal(result.meshes.length, 1)
  const mesh = result.meshes[0]
  const positions =
    label === 'baseline'
      ? readAttribute(primitive.attributes.POSITION, 3).map(
          (value) => value * 1000,
        )
      : mesh.attributes.position.array
  const normals =
    label === 'baseline'
      ? readAttribute(primitive.attributes.NORMAL, 3)
      : mesh.attributes.normal.array
  const indices =
    label === 'baseline'
      ? readAttribute(primitive.indices, 1)
      : mesh.index.array
  assert.equal(indices.length, mesh.index.array.length)
  const faces = mesh.brep_faces
  const { samples, ...triangles } = inspectTriangles(
    positions,
    normals,
    indices,
    faces,
    1,
  )
  const covered = faces.reduce(
    (count, face) => count + face.last - face.first + 1,
    0,
  )
  assert.equal(covered, triangles.triangles)
  const bounds = [0, 1, 2].map((axis) => {
    let min = Infinity
    let max = -Infinity
    for (let i = axis; i < positions.length; i += 3) {
      min = Math.min(min, positions[i])
      max = Math.max(max, positions[i])
    }
    return [min, max]
  })
  reports.push({
    label,
    linearDeflection,
    angularDeflection,
    faces: faces.length,
    ...triangles,
    bounds,
  })
  writeFileSync(
    new URL(`${label}-samples.json`, output),
    JSON.stringify(samples),
  )
  if (label === 'baseline') baseline = triangles
  else {
    writeFileSync(
      new URL(`${label}-mesh.json`, output),
      JSON.stringify({ positions, normals, indices, faces }),
    )
  }
}

const report = {
  sourceHashes: {
    step: sha256(step),
    archive: sha256(archive),
    glb: sha256(glb),
  },
  current: {
    bytes: glb.length,
    ...baseline,
    nodeIds: json.nodes.flatMap((node) => node.extras?.cadComponentId ?? []),
    attributes: Object.keys(primitive.attributes),
    materials: json.materials.length,
    textures: json.textures?.length ?? 0,
  },
  reports,
}
writeFileSync(
  new URL('mesh-audit.json', output),
  JSON.stringify(report, null, 2) + '\n',
)
