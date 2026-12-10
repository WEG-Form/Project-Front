import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { format } from 'prettier'
import {
  Box2,
  Box3,
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Scene,
  Shape,
  Vector2,
  Vector3,
} from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { consolidate, drill, extrude, revolution } from '../motorGeometry.mjs'
import { validateGeneratedManifest } from './export.mjs'

const tau = 2 * Math.PI
const output = new URL(
  '../../src/features/viewer-3d/educational/items/',
  import.meta.url,
)
const check = process.argv.includes('--check')
const finishes = {
  'ground-steel': [0xb9c2c9, 0.88, 0.24],
  'bearing-steel': [0xe5e8ec, 0.95, 0.14],
  'stamped-steel': [0xa3a5a2, 0.77, 0.32],
  'molded-insulator': [0x342c26, 0.06, 0.49],
  'terminal-brass': [0xc09a4e, 0.72, 0.33],
  'link-copper': [0xb67948, 0.76, 0.29],
  'case-polymer': [0xd0d2d0, 0.03, 0.48],
  'blue-polymer': [0x136da6, 0.07, 0.38],
  'graphite-polymer': [0x343840, 0.05, 0.53],
  'red-polymer': [0xc72621, 0.03, 0.38],
  'yellow-polymer': [0xe4b927, 0.03, 0.45],
}
const createMaterials = (palette) =>
  Object.fromEntries(
    Object.entries(palette).map(([name, [color, metalness, roughness]]) => [
      name,
      new MeshStandardMaterial({ name, color, metalness, roughness }),
    ]),
  )
const box = (w, h, d, r = 0) =>
  r ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d)
const disc = (radius, height, sides = 48) =>
  new CylinderGeometry(radius, radius, height, sides)
const aboutZ = (points, segments = 80) =>
  revolution(points, segments).rotateY(-Math.PI / 2)
const aboutY = (points, segments = 64) =>
  revolution(points, segments).rotateZ(Math.PI / 2)
const endFace = (shape, depth, bevel = 0.012) =>
  extrude(shape, depth, bevel, 12).translate(0, 0, -depth / 2)
function washer(inner, outer, height, sides = 40) {
  const shape = new Shape()
  for (let i = 0; i <= sides; i++) {
    const x = Math.cos((tau * i) / sides) * outer,
      y = Math.sin((tau * i) / sides) * outer
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  drill(shape, 0, 0, inner)
  return endFace(shape, height, 0.003).rotateX(-Math.PI / 2)
}

function screwThread(core, depth, pitch, turns) {
  const steps = 36 * turns
  const vertices = [],
    indices = []
  for (let step = 0; step <= steps; step++) {
    const turn = step / 36,
      angle = turn * tau
    const relief = Math.min(1, step / 12, (steps - step) / 12)
    const crest = core + depth * relief
    for (const [radius, height] of [
      [core - 0.002, -0.45],
      [crest, -0.07],
      [crest, 0.07],
      [core - 0.002, 0.45],
    ])
      vertices.push(
        radius * Math.cos(angle),
        (turn + height) * pitch,
        radius * Math.sin(angle),
      )
    if (step < steps)
      for (let flank = 0; flank < 3; flank++) {
        const i = step * 4 + flank
        indices.push(i, i + 1, i + 4, i + 1, i + 5, i + 4)
      }
  }
  const thread = new BufferGeometry()
  thread.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  thread.setIndex(indices)
  thread.computeVertexNormals()
  return thread
}

const view = new Vector3(-7.1, 4.1, 9.3).normalize()
const right = new Vector3(0, 1, 0).cross(view).normalize()
const up = view.clone().cross(right)
class Assembly {
  constructor(
    id,
    name,
    { finishes: extraFinishes = {}, maxBytes = 1_800_000, maxMeshes = 16 } = {},
  ) {
    this.materials = createMaterials({ ...finishes, ...extraFinishes })
    this.maxBytes = maxBytes
    this.maxMeshes = maxMeshes
    this.id = id
    this.name = name
    this.root = new Group()
    this.root.name = id
    this.components = []
    this.projected = []
    this.triangles = 0
    this.meshes = 0
  }
  component(id, name, target, draw) {
    const group = new Group()
    group.name = id
    group.userData.cadComponentId = id
    const shapes = new Map()
    draw((finish, geometry, x = 0, y = 0, z = 0) => {
      assert.ok(this.materials[finish], `Unknown finish ${finish}`)
      if (!shapes.has(finish)) shapes.set(finish, [])
      shapes.get(finish).push(geometry.translate(x, y, z))
    })
    for (const [finish, geometries] of shapes) {
      const geometry = consolidate(geometries)
      group.add(new Mesh(geometry, this.materials[finish]))
      this.triangles += geometry.index.count / 3
      this.meshes++
    }
    const center = new Box3()
      .setFromObject(group, true)
      .getCenter(new Vector3())
    const displacement = right
      .clone()
      .multiplyScalar(target[0])
      .addScaledVector(up, target[1])
      .sub(center)
    const projected = new Box2()
    for (const { geometry } of group.children) {
      const p = new Vector3()
      const vertices = geometry.getAttribute('position')
      for (let i = 0; i < vertices.count; i++) {
        p.fromBufferAttribute(vertices, i).add(displacement)
        projected.expandByPoint(new Vector2(p.dot(right), p.dot(up)))
      }
    }
    projected.expandByScalar(0.04)
    for (const previous of this.projected)
      assert.ok(
        !projected.intersectsBox(previous),
        `${this.id}/${id} exploded bounds intersect`,
      )
    this.projected.push(projected)
    this.components.push({
      id,
      name,
      sourcePath: `0.${this.components.length}`,
      spread: displacement.toArray().map((n) => +n.toFixed(6)),
      concept: null,
      materials: [...shapes.keys()],
      originalTransform: {
        position: [0, 0, 0],
        quaternion: [0, 0, 0, 1],
        scale: [1, 1, 1],
      },
    })
    this.root.add(group)
  }
  async save() {
    const scene = new Scene()
    scene.add(this.root)
    const glb = Buffer.from(
      await new GLTFExporter().parseAsync(scene, { binary: true, trs: true }),
    )
    const manifest = {
      id: this.id,
      name: this.name,
      classification: 'EDUCATIONAL',
      revision: '1',
      glbSha256: createHash('sha256').update(glb).digest('hex'),
      bytes: glb.length,
      triangles: this.triangles,
      meshes: this.meshes,
      components: this.components,
      canExplode: this.components.length > 1,
    }
    validateGeneratedManifest(glb, manifest)
    assert.ok(
      glb.length < this.maxBytes && this.meshes <= this.maxMeshes,
      `${this.id} display budget`,
    )
    if (!check) mkdirSync(output, { recursive: true })
    for (const [ext, content] of [
      ['glb', glb],
      ['json', await format(JSON.stringify(manifest), { parser: 'json' })],
    ]) {
      const path = new URL(`${this.id}.${ext}`, output)
      if (check)
        assert.ok(
          readFileSync(path).equals(Buffer.from(content)),
          `Regenerate ${this.id}.${ext}`,
        )
      else writeFileSync(path, content)
    }
    console.log(
      `${this.id}: ${this.components.length} components, ${this.meshes} draws, ${this.triangles} triangles, ${glb.length} B, sha256=${manifest.glbSha256}`,
    )
  }
}

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}

export {
  Assembly,
  box,
  disc,
  aboutZ,
  aboutY,
  endFace,
  washer,
  screwThread,
  tau,
}
