import {
  BufferGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
  Vector2,
} from 'three'
import {
  box,
  circle,
  curvedTube,
  extrude,
  foil,
  radials,
  revolution,
  ring,
} from './motorGeometry.mjs'
import { positive, requireValue } from './industrial-modeling/validation.mjs'

// Original visual proportions in assembly coordinates. The shaft runs along X.
const polar = (x, radius, angle) => [
  x,
  radius * Math.cos(angle),
  radius * Math.sin(angle),
]

function slottedCore(slots) {
  const outline = new Shape()
  outline.absarc(0, 0, 0.811, 0, circle)
  const pitch = circle / slots
  const bore = []
  // A narrow slot mouth opens into a wider pocket behind each tooth tip.
  for (let i = 0; i < slots; i++) {
    for (const [fraction, radius] of [
      [-0.5, 0.533],
      [-0.12, 0.533],
      [-0.12, 0.552],
      [-0.32, 0.59],
      [-0.31, 0.727],
      [-0.23, 0.746],
      [0.23, 0.746],
      [0.31, 0.727],
      [0.32, 0.59],
      [0.12, 0.552],
      [0.12, 0.533],
    ]) {
      const angle = (i + fraction) * pitch
      bore.push(
        new Vector2(-Math.sin(angle) * radius, Math.cos(angle) * radius),
      )
    }
  }
  outline.holes.push(new Path(bore))
  const stack = extrude(outline, 1.68, 0, 40)
    .rotateY(Math.PI / 2)
    .translate(-0.84, 0, 0)
  // The outer wall is turned as a cylinder. Keep the cut tooth faces sharp.
  const pos = stack.getAttribute('position'),
    normal = stack.getAttribute('normal')
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getY(i), pos.getZ(i))
    if (r > 0.81 && Math.abs(normal.getX(i)) < 0.1)
      normal.setXYZ(i, 0, pos.getY(i) / r, pos.getZ(i) / r)
  }
  return stack
}

export function slottedStator(add, slots, turns) {
  add('lamination', slottedCore(slots))
  const pitch = circle / slots
  const span = Math.max(1, Math.round(slots / 8)) * pitch
  radials(slots, box(0, 0.564, 0, 1.697, 0.012, 0.048), (wedge) =>
    add('insulation', wedge),
  )
  // Both coil sides continue down the stack, at different depths in the slots.
  for (const [radius, angle] of [
    [0.625, -span],
    [0.704, span],
  ]) {
    const side = curvedTube(
      [polar(-0.85, radius, angle), polar(0.85, radius, angle)],
      0.036,
      1,
      8,
    )
    radials(turns, side, (shape) => add('varnish', shape))
  }
  for (const end of [-1, 1]) {
    const path = [
      [0.837, 0.625, -1],
      [0.893, 0.629, -0.99],
      [0.968, 0.642, -0.72],
      [1.04, 0.669, -0.33],
      [1.087, 0.698, 0.03],
      [1.069, 0.725, 0.3],
      [0.995, 0.735, 0.67],
      [0.914, 0.715, 0.96],
      [0.837, 0.704, 1],
    ].map(([x, r, a]) => polar(x * end, r, a * span))
    radials(turns, curvedTube(path, 0.036, 18, 8), (coil) =>
      add('varnish', coil),
    )
    // Folded insulating cuffs around the two conductors emerging from each slot.
    const cuff = foil(
      [
        [-0.042, 0.589],
        [-0.042, 0.734],
        [0.042, 0.734],
        [0.042, 0.589],
        [0.035, 0.589],
        [0.035, 0.726],
        [-0.035, 0.726],
        [-0.035, 0.589],
      ],
      0.035,
      0,
    )
      .rotateY(Math.PI / 2)
      .translate(end > 0 ? 0.839 : -0.874, 0, 0)
    radials(slots, cuff, (shape) => add('insulation', shape))
    // Lacing follows the front, inner and outer shoulders of the winding head.
    const stitch = [
      [0.915, 0.634, -0.066],
      [1.002, 0.626, -0.044],
      [1.076, 0.65, -0.016],
      [1.117, 0.682, 0.012],
      [1.118, 0.708, 0.029],
      [1.081, 0.744, 0.049],
      [1.005, 0.767, 0.073],
      [0.943, 0.731, 0.102],
    ].map(([x, r, a]) => polar(end * x, r, a))
    for (const offset of [0.028, 0.056]) {
      radials(
        Math.max(3, Math.round(turns / 2)),
        curvedTube(stitch, 0.007, 12, 5),
        (shape) => add('insulation', shape),
        offset,
      )
    }
  }
}

// Narrow skewed traces lie on the rotor surface between the cast end rings.
function cageTrace() {
  const points = [],
    indices = []
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    for (const offset of [-0.016, 0.016])
      points.push(...polar(1.68 * t - 0.84, 0.495, 0.31 * t + offset))
    if (i) {
      const k = 2 * i
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function laminatedRotor(add, bars) {
  add('lamination', ring(0.227, 0.493, 1.68, 0.006, 72))
  radials(bars, cageTrace(), (trace) => add('cage', trace))
  for (const end of [-1, 1]) {
    const orient = (shape) => (end < 0 ? shape.rotateY(Math.PI) : shape)
    add(
      'cage',
      orient(
        revolution(
          [
            [0.331, 0.835],
            [0.476, 0.835],
            [0.487, 0.85],
            [0.482, 0.892],
            [0.473, 0.902],
            [0.37, 0.902],
            [0.356, 0.894],
            [0.331, 0.88],
            [0.331, 0.835],
          ],
          64,
        ),
      ),
    )
    const vane = foil(
      [
        [0.893, 0.37],
        [0.923, 0.371],
        [0.963, 0.426],
        [0.967, 0.45],
        [0.959, 0.459],
        [0.897, 0.466],
      ],
      0.028,
      0.005,
    ).translate(0, 0, -0.014)
    radials(
      11,
      vane,
      (shape) => add('cage', orient(shape)),
      end > 0 ? 0.145 : 0,
    )
  }
}

export function shieldedBearing(add, inner, outer, width) {
  positive(inner, 'bearing bore')
  positive(width, 'bearing width')
  const section = outer - inner
  requireValue(
    section > 0.1 && width >= 0.074,
    'educational ball bearing section',
  )
  const innerLand = inner + section * 0.28,
    outerLand = outer - section * 0.19
  add('polished', ring(inner, innerLand, width, 0.006, 64))
  add('steel', ring(outerLand, outer, width, 0.006, 64))
  // Pressed shields seat below the ground race faces. The rolled lips and
  // annular embossment produce actual parallax and highlights on either end.
  const face = width / 2
  const radial = (t) => inner + section * t
  const shield = revolution(
    [
      [radial(0.273), face - 0.022],
      [radial(0.819), face - 0.022],
      [radial(0.819), face - 0.008],
      [radial(0.778), face - 0.007],
      [radial(0.75), face - 0.012],
      [radial(0.714), face - 0.014],
      [radial(0.65), face - 0.014],
      [radial(0.626), face - 0.012],
      [radial(0.602), face - 0.012],
      [radial(0.578), face - 0.014],
      [radial(0.55), face - 0.014],
      [radial(0.38), face - 0.014],
      [radial(0.36), face - 0.014],
      [radial(0.326), face - 0.009],
      [radial(0.298), face - 0.009],
      [radial(0.273), face - 0.016],
      [radial(0.273), face - 0.022],
    ],
    60,
  )
  // Press stakes locally indent the rolled edge of each shield.
  const position = shield.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i),
      z = position.getZ(i)
    if (
      Math.hypot(y, z) > radial(0.75) &&
      Math.cos(10 * Math.atan2(z, y)) > 0.97
    )
      position.setX(i, position.getX(i) - 0.003)
  }
  shield.computeVertexNormals()
  add('shieldSteel', shield.clone().rotateY(Math.PI))
  add('shieldSteel', shield)
}
