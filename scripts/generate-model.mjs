import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Scene,
} from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

globalThis.FileReader ??= class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}

const scene = new Scene()
const material = new MeshStandardMaterial({ color: '#1477bf' })
const center = new Mesh(new BoxGeometry(1.6, 1.25, 1.2), material)
center.name = 'Fixture_A'
center.userData.cadComponentId = 'test-a'
scene.add(center)
const left = new Mesh(new BoxGeometry(0.9, 0.65, 0.8), material)
left.name = 'Fixture_B'
left.userData.cadComponentId = 'test-b'
left.position.set(-1.65, 0.05, 0)
scene.add(left)

const assembly = new Scene()
const root = new Group()
root.name = 'Test assembly'
assembly.add(root)

const housing = mergeGeometries([
  new BoxGeometry(1.6, 0.15, 1.2).translate(0, 0.55, 0),
  new BoxGeometry(1.6, 0.15, 1.2).translate(0, -0.55, 0),
  new BoxGeometry(1.6, 0.95, 0.15).translate(0, 0, 0.525),
  new BoxGeometry(1.6, 0.95, 0.15).translate(0, 0, -0.525),
  new BoxGeometry(0.15, 0.95, 0.9).translate(-0.725, 0, 0),
])
const internal = new Group()
internal.name = 'Internal test group'
internal.position.set(0.12, 0, 0)
internal.rotation.x = Math.PI / 12
const fasteners = new Group()
fasteners.name = 'Repeated fasteners'
fasteners.position.set(0.82, 0, 0)
const rotorMaterial = new MeshStandardMaterial({ color: '#c97d36' })
const steelMaterial = new MeshStandardMaterial({ color: '#b4bbc0' })
const fastenerGeometry = new CylinderGeometry(0.09, 0.09, 0.18, 12).rotateZ(
  Math.PI / 2,
)

function addOccurrence(parent, geometry, appearance, name, id, position) {
  const occurrence = new Mesh(geometry, appearance)
  occurrence.name = name
  occurrence.userData.cadComponentId = id
  occurrence.position.fromArray(position)
  parent.add(occurrence)
  return occurrence
}

addOccurrence(
  root,
  housing,
  material,
  'Test housing',
  'test-housing',
  [0, 0, 0],
)
root.add(internal, fasteners)
addOccurrence(
  internal,
  new CylinderGeometry(0.31, 0.31, 0.92, 24).rotateZ(Math.PI / 2),
  rotorMaterial,
  'Test rotor',
  'test-rotor',
  [0, 0, 0],
)
addOccurrence(
  internal,
  new CylinderGeometry(0.11, 0.11, 1.9, 24).rotateZ(Math.PI / 2),
  steelMaterial,
  'Test shaft',
  'test-shaft',
  [0.25, 0, 0],
)
addOccurrence(
  fasteners,
  fastenerGeometry,
  steelMaterial,
  'Test fastener left',
  'test-fastener-left',
  [0, 0.4, -0.46],
)
const rightFastener = addOccurrence(
  fasteners,
  fastenerGeometry,
  steelMaterial,
  'Test fastener right',
  'test-fastener-right',
  [0, -0.4, 0.46],
)
rightFastener.rotation.x = Math.PI / 6
rightFastener.scale.x = 1.2

for (const [filename, fixture] of [
  ['selection.glb', scene],
  ['engineering-assembly.glb', assembly],
]) {
  const glb = Buffer.from(
    await new GLTFExporter().parseAsync(fixture, { binary: true, trs: true }),
  )
  const file = new URL('../tests/fixtures/' + filename, import.meta.url)
  if (process.argv.includes('--check')) {
    if (!readFileSync(file).equals(glb))
      throw new Error(filename + ' is out of date.')
  } else {
    mkdirSync(new URL('./', file), { recursive: true })
    writeFileSync(file, glb)
  }
  console.log(filename + ' verified by generation: ' + glb.length + ' bytes.')
}
