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
import {
  count,
  positive,
  profile as validateProfile,
  requireValue,
  scalar,
  tuple,
} from './industrial-modeling/validation.mjs'

export const circle = Math.PI * 2

// Profiles list [radius, axial] in order around the section, with the shaft on X.
export function revolution(profile, segments = 48) {
  validateProfile(profile, 'revolution profile', true)
  count(segments, 'radial segments', 3)
  return new LatheGeometry(
    profile.map(([r, x]) => new Vector2(r, x)),
    segments,
  ).rotateZ(-Math.PI / 2)
}

export function ring(inner, outer, width, bevel = 0.018, segments = 48) {
  scalar(inner, 'inner radius')
  positive(outer, 'outer radius')
  positive(width, 'ring width')
  scalar(bevel, 'ring bevel')
  requireValue(
    outer - inner >= 1e-6 && bevel <= Math.min(width / 2, outer - inner),
    'ring section',
  )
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
  requireValue(
    Array.isArray(steps) && steps.length >= 2 && steps.length <= 510,
    'shaft steps',
  )
  steps.forEach((step, i) => {
    tuple(step, 2, 'shaft step')
    positive(step[0], 'shaft radius')
    if (i) requireValue(step[1] > steps[i - 1][1], 'shaft axial order')
  })
  return revolution(
    [[0, steps[0][1]], ...steps, [0, steps.at(-1)[1]]],
    segments,
  )
}

export function rectangularProfile(width, height, corner) {
  positive(width, 'profile width')
  positive(height, 'profile height')
  scalar(corner, 'profile corner')
  requireValue(corner <= Math.min(width, height) / 2, 'profile corner fit')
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
  tuple([x, y], 2, 'hole position')
  positive(radius, 'hole radius')
  const hole = new Path()
  hole.absarc(x, y, radius, 0, circle, true)
  shape.holes.push(hole)
}

export function extrude(shape, depth, bevel = 0, curveSegments = 7) {
  positive(depth, 'extrusion depth')
  scalar(bevel, 'extrusion bevel')
  count(curveSegments, 'curve segments', 1, 64)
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
  validateProfile(points, 'foil profile')
  return extrude(
    new Shape(points.map(([x, y]) => new Vector2(x, y))),
    depth,
    bevel,
  )
}

export function curvedTube(points, radius, pathSegments = 12, sides = 6) {
  requireValue(
    Array.isArray(points) && points.length >= 2 && points.length <= 512,
    'tube path',
  )
  points.forEach((point, i) => {
    tuple(point, 3, 'tube point')
    if (i)
      requireValue(
        point.some((value, axis) => value !== points[i - 1][axis]),
        'tube duplicate point',
      )
  })
  positive(radius, 'tube radius')
  count(pathSegments, 'tube path segments', 1)
  count(sides, 'tube sides', 3, 64)
  return new TubeGeometry(
    new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    pathSegments,
    radius,
    sides,
  )
}

export function radials(count, shape, scene, offset = 0) {
  requireValue(
    Number.isInteger(count) && count > 0 && count <= 512,
    'radial count',
  )
  scalar(offset, 'radial offset', -circle, circle)
  for (let i = 0; i < count; i++) {
    const angle = offset + (circle * i) / count
    scene(shape.clone().rotateX(angle), angle)
  }
  shape.dispose()
}

export function fastener(radius = 0.068) {
  positive(radius, 'fastener radius')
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
  positive(inner, 'bearing bore')
  positive(outer, 'bearing outer radius')
  positive(width, 'bearing width')
  requireValue(
    outer - inner > 0.1 && width >= 0.074,
    'educational ball bearing section',
  )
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
  tuple([x, y, z], 3, 'box position')
  for (const dimension of [width, height, depth])
    positive(dimension, 'box dimension')
  return new BoxGeometry(width, height, depth).translate(x, y, z)
}

// Consolidate draw calls within a selectable component, preserving its material boundaries.
export function consolidate(shapes, keepUv = false) {
  requireValue(Array.isArray(shapes) && shapes.length > 0, 'component surfaces')
  for (const geometry of shapes) {
    const position = geometry.getAttribute('position')
    requireValue(
      position &&
        position.count >= 3 &&
        position.count <= 1_000_000 &&
        position.array.every(Number.isFinite),
      'finite component geometry',
    )
  }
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
