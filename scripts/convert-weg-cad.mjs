import { createHash } from 'node:crypto'
import {
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import {
  Box3,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Scene,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import initializeOcct from 'occt-import-js'

globalThis.FileReader ??= class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}

const sources = JSON.parse(
  readFileSync(new URL('../../cad/sources.json', import.meta.url)),
)
const workspace = new URL('../../.harness/weg-cad/', import.meta.url)
const destination = new URL('converted/', workspace)
const conversion = { linearDeflectionMm: 0.06, angularDeflectionRad: 0.18 }
const occt = await initializeOcct()
const exporter = new GLTFExporter()
const sha256 = (value) => createHash('sha256').update(value).digest('hex')
const materials = new Map()

function materialFor(rgb) {
  const key = rgb.join(',')
  if (!materials.has(key)) {
    materials.set(
      key,
      new MeshStandardMaterial({
        color: new Color().setRGB(...rgb),
        metalness: 0.22,
        roughness: 0.44,
      }),
    )
  }
  return materials.get(key)
}

function makeMesh(source) {
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(source.attributes.position.array, 3),
  )
  if (
    source.attributes.normal?.array?.length ===
    source.attributes.position.array.length
  ) {
    geometry.setAttribute(
      'normal',
      new Float32BufferAttribute(source.attributes.normal.array, 3),
    )
  }
  const color = source.color ?? [0.32, 0.32, 0.32]
  const trianglesByMaterial = new Map()
  const faces = source.brep_faces ?? []
  const indices = source.index.array
  let faceIndex = 0
  for (let triangle = 0; triangle < indices.length / 3; triangle++) {
    while (faces[faceIndex] && triangle > faces[faceIndex].last) faceIndex++
    const face = faces[faceIndex]
    const material = materialFor(
      face && triangle >= face.first ? (face.color ?? color) : color,
    )
    if (!trianglesByMaterial.has(material))
      trianglesByMaterial.set(material, [])
    trianglesByMaterial
      .get(material)
      .push(
        indices[triangle * 3],
        indices[triangle * 3 + 1],
        indices[triangle * 3 + 2],
      )
  }
  const groupedIndices = []
  const palette = []
  for (const [material, triangles] of trianglesByMaterial) {
    geometry.addGroup(groupedIndices.length, triangles.length, palette.length)
    palette.push(material)
    for (const index of triangles) groupedIndices.push(index)
  }
  geometry.setIndex(groupedIndices)
  if (!geometry.getAttribute('normal')) geometry.computeVertexNormals()
  const mesh = new Mesh(
    mergeVertices(geometry, 1e-8),
    palette.length === 1 ? palette[0] : palette,
  )
  mesh.name = source.name ?? ''
  return mesh
}

function buildAssembly(data, attributes) {
  const parts = []
  function traverse(node, path) {
    const group = new Group()
    group.name = node.name ?? ''
    for (const [index, child] of node.children.entries())
      group.add(traverse(child, [...path, index]))
    if (node.meshes.length > 0) {
      const body = new Group()
      const sourcePath = path.join('.')
      const id = 'cad-' + (sourcePath.replaceAll('.', '-') || 'root')
      body.name = (node.name || data.meshes[node.meshes[0]].name || '').trim()
      body.userData.cadComponentId = id
      for (const meshIndex of node.meshes)
        body.add(makeMesh(data.meshes[meshIndex]))
      const technical = attributes?.[sourcePath]
      if (technical && technical.sourceName !== body.name)
        throw new Error('CAD name changed for ' + sourcePath)
      parts.push({
        id,
        sourcePath,
        name: body.name,
        body,
        technical: technical?.facts ?? [],
      })
      group.add(body)
    }
    return group
  }
  return { group: traverse(data.root, []), parts }
}

function importStep(contents, unit) {
  const result = occt.ReadStepFile(contents, {
    linearUnit: unit,
    linearDeflectionType: 'absolute_value',
    linearDeflection:
      conversion.linearDeflectionMm / (unit === 'meter' ? 1000 : 1),
    angularDeflection: conversion.angularDeflectionRad,
  })
  if (!result.success || result.meshes.length === 0)
    throw new Error('STEP contains no transferable geometry')
  return result
}

function sourceExtents(data) {
  const bounds = new Box3()
  const vector = new Vector3()
  for (const mesh of data.meshes) {
    const vertices = mesh.attributes.position.array
    for (let i = 0; i < vertices.length; i += 3)
      bounds.expandByPoint(vector.fromArray(vertices, i))
  }
  return bounds.getSize(vector).toArray()
}

function roundMm(value) {
  return Math.round(value * 1000) / 1000
}

function writeAtomic(path, value) {
  const staging = new URL(path.href + '.' + process.pid + '.tmp')
  writeFileSync(staging, value)
  renameSync(staging, path)
}

mkdirSync(destination, { recursive: true })
const catalog = []
for (const source of sources) {
  if (
    !/^[a-z0-9-]{1,64}$/.test(source.id) ||
    !/^[a-z0-9_.-]+\.(stp|step)$/i.test(source.stepFile)
  )
    throw new Error('Invalid catalog file name')
  const stepPath = new URL(source.stepFile, workspace)
  const archivePath = new URL(source.id + '.zip', workspace)
  const bytes = readFileSync(stepPath)
  const hashes = JSON.parse(
    readFileSync(new URL(source.id + '.source.json', workspace)),
  )
  if (
    hashes.stepSha256 !== sha256(bytes) ||
    hashes.archiveSha256 !== sha256(readFileSync(archivePath))
  ) {
    throw new Error(
      source.id + ' source changed. Extract the STEP archive again.',
    )
  }
  const meterStep = importStep(bytes, 'meter')
  const expectedMm = sourceExtents(importStep(bytes, 'millimeter'))
  const { group, parts } = buildAssembly(meterStep, source.componentData)
  const scene = new Scene()
  scene.add(group)
  const glb = await exporter.parseAsync(scene, { binary: true, trs: true })
  const exported = await new GLTFLoader().parseAsync(glb, '')
  const actualMm = new Box3()
    .setFromObject(exported.scene, true)
    .getSize(new Vector3())
    .multiplyScalar(1000)
    .toArray()
  const maxScaleErrorMm = Math.max(
    ...actualMm.map((value, index) => Math.abs(value - expectedMm[index])),
  )
  if (
    !Number.isFinite(maxScaleErrorMm) ||
    maxScaleErrorMm > conversion.linearDeflectionMm
  ) {
    throw new Error(
      source.id +
        ' failed independent STEP-mm versus GLB-m bounds check: ' +
        maxScaleErrorMm,
    )
  }
  const rootBounds = new Box3().setFromObject(group, true)
  const origin = rootBounds.getCenter(new Vector3())
  const separation = (Math.max(...actualMm) / 1000) * 0.38
  const components = parts.map(({ body, ...part }) => {
    const bounds = new Box3().setFromObject(body, true)
    const vector = bounds.getCenter(new Vector3()).sub(origin)
    return {
      ...part,
      dimensionsMm: bounds
        .getSize(new Vector3())
        .multiplyScalar(1000)
        .toArray()
        .map(roundMm),
      spread: vector.normalize().multiplyScalar(separation).toArray(),
    }
  })
  const canExplode =
    components.length > 1 &&
    components.some(({ spread }) => spread.some((value) => value !== 0))
  writeAtomic(new URL(source.id + '.glb', destination), Buffer.from(glb))
  catalog.push({
    id: source.id,
    name: source.name,
    family: source.family,
    mounting: source.mounting,
    dimensionsMm: actualMm.map(roundMm),
    triangles: meterStep.meshes.reduce(
      (count, mesh) => count + mesh.index.array.length / 3,
      0,
    ),
    bytes: glb.byteLength,
    glbSha256: sha256(Buffer.from(glb)),
    source: {
      catalogUrl: source.catalogUrl,
      downloadUrl: source.downloadUrl,
      stepFile: source.stepFile,
      stepSha256: hashes.stepSha256,
      archiveSha256: hashes.archiveSha256,
      archiveRetrievedAt: statSync(archivePath).mtime.toISOString(),
      useStatus: 'internal-evaluation',
    },
    conversion: { ...conversion, unit: 'meter', maxScaleErrorMm },
    components,
    canExplode,
  })
  console.log(
    source.name +
      ': ' +
      glb.byteLength +
      ' bytes, ' +
      components.length +
      ' CAD bodies, maximum bounds deviation ' +
      maxScaleErrorMm.toFixed(5) +
      ' mm.',
  )
}

writeAtomic(
  new URL('index.json', destination),
  JSON.stringify({ version: 1, models: catalog }, null, 2) + '\n',
)
