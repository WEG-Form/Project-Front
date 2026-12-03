import {
  BoxGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import {
  mergeGeometries,
  mergeVertices,
} from 'three/addons/utils/BufferGeometryUtils.js'

export const circle = Math.PI * 2

// Profiles list [radius, axial] in order around the section, with the shaft on X.
export function revolution(profile, segments = 48) {
  return new LatheGeometry(
    profile.map(([r, x]) => new Vector2(r, x)),
    segments,
  ).rotateZ(-Math.PI / 2)
}

export function ring(inner, outer, width, bevel = 0.018, segments = 48) {
  const end = width / 2
  return revolution(
    [
      [inner, -end],
      [outer - bevel, -end],
      [outer, -end + bevel],
      [outer, end - bevel],
      [outer - bevel, end],
      [inner, end],
      [inner, -end],
    ],
    segments,
  )
}

export function steppedShaft(steps, segments = 40) {
  return revolution(
    [[0, steps[0][1]], ...steps, [0, steps.at(-1)[1]]],
    segments,
  )
}

export function rectangularProfile(width, height, corner) {
  const w = width / 2
  const h = height / 2
  return new Shape(
    [
      [-w + corner, -h],
      [w - corner, -h],
      [w, -h + corner],
      [w, h - corner],
      [w - corner, h],
      [-w + corner, h],
      [-w, h - corner],
      [-w, -h + corner],
    ].map(([x, y]) => new Vector2(x, y)),
  )
}

export function drill(shape, x, y, radius) {
  const hole = new Path()
  hole.absarc(x, y, radius, 0, circle, true)
  shape.holes.push(hole)
}

export function extrude(shape, depth, bevel = 0, curveSegments = 7) {
  return new ExtrudeGeometry(shape, {
    depth,
    curveSegments,
    bevelEnabled: bevel > 0,
    bevelSegments: 1,
    bevelThickness: bevel,
    bevelSize: bevel,
  })
}

export function foil(points, depth, bevel = 0.012) {
  return extrude(
    new Shape(points.map(([x, y]) => new Vector2(x, y))),
    depth,
    bevel,
  )
}

export function curvedTube(points, radius, pathSegments = 12, sides = 6) {
  return new TubeGeometry(
    new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    pathSegments,
    radius,
    sides,
  )
}

export function radials(count, shape, scene, offset = 0) {
  for (let i = 0; i < count; i++) {
    const angle = offset + (circle * i) / count
    scene(shape.clone().rotateX(angle), angle)
  }
  shape.dispose()
}

export function fastener(radius = 0.068) {
  return steppedShaft(
    [
      [radius * 0.82, -0.035],
      [radius, -0.023],
      [radius, 0.023],
      [radius * 0.83, 0.034],
    ],
    6,
  )
}

export function bearing(inner, outer, width, add) {
  add('steel', ring(outer - 0.047, outer, width, 0.009, 36))
  add('steel', ring(inner, inner + 0.038, width, 0.008, 36))
  add('seal', ring(inner + 0.035, outer - 0.045, width * 0.36, 0.004, 36))
  radials(
    9,
    new SphereGeometry(0.037, 8, 7).translate(0, (inner + outer) / 2, 0),
    (ball) => add('polished', ball),
  )
}

export function box(x, y, z, width, height, depth) {
  return new BoxGeometry(width, height, depth).translate(x, y, z)
}

// Consolidate draw calls within a selectable component, preserving its material boundaries.
export function consolidate(shapes, keepUv = false) {
  const normalized = shapes.map((geometry) => {
    for (const attribute of Object.keys(geometry.attributes)) {
      if (
        attribute !== 'position' &&
        attribute !== 'normal' &&
        !(keepUv && attribute === 'uv')
      )
        geometry.deleteAttribute(attribute)
    }
    if (geometry.index) return geometry
    const indexed = mergeVertices(geometry, 1e-6)
    geometry.dispose()
    return indexed
  })
  const merged = mergeGeometries(normalized)
  for (const geometry of normalized) geometry.dispose()
  if (!merged) throw new Error('Failed to combine procedural surfaces')
  return merged
}
