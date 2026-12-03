import { Path, Shape, TorusGeometry } from 'three'
import {
  circle,
  drill,
  extrude,
  fastener,
  foil,
  radials,
  revolution,
  ring,
  steppedShaft,
} from './motorGeometry.mjs'

export function castFin() {
  return foil(
    [
      [-1.09, 0.983],
      [-1.035, 1.04],
      [-0.96, 1.116],
      [-0.8, 1.168],
      [-0.7, 1.177],
      [0.7, 1.177],
      [0.86, 1.155],
      [0.98, 1.105],
      [1.055, 1.03],
      [1.08, 0.983],
    ],
    0.026,
    0.018,
  ).translate(0, 0, -0.013)
}

export function shield(add, rear) {
  const turn = (shape) => (rear ? shape.rotateY(Math.PI) : shape)
  const addFace = (material, mesh) => add(material, turn(mesh))
  addFace(
    'paint',
    revolution(
      [
        [0.214, -0.277],
        [0.263, -0.277],
        [0.292, -0.264],
        [0.315, -0.243],
        [0.354, -0.222],
        [0.388, -0.173],
        [0.426, -0.135],
        [0.52, -0.114],
        [0.69, -0.093],
        [0.795, -0.071],
        [0.859, -0.047],
        [0.922, -0.06],
        [0.969, -0.033],
        [1.015, 0.014],
        [1.057, 0.073],
        [1.065, 0.112],
        [1.044, 0.161],
        [1.005, 0.2],
        [0.827, 0.2],
        [0.804, 0.158],
        [0.752, 0.125],
        [0.434, 0.09],
        [0.328, 0.061],
        [0.278, 0.03],
        [0.215, 0.04],
        [0.214, -0.277],
      ],
      84,
    ),
  )
  addFace('rim', ring(0.973, 1.057, 0.035, 0.007, 72).translate(0.161, 0, 0))
  addFace('seal', ring(0.187, 0.239, 0.047, 0.008, 56).translate(-0.28, 0, 0))
  addFace('steel', ring(0.197, 0.226, 0.014, 0.003, 52).translate(-0.303, 0, 0))
  const rib = foil(
    [
      [-0.227, 0.356],
      [-0.22, 0.441],
      [-0.201, 0.506],
      [-0.141, 0.677],
      [-0.076, 0.831],
      [-0.041, 0.882],
      [0.018, 0.877],
      [0.013, 0.686],
      [-0.044, 0.536],
      [-0.132, 0.403],
    ],
    0.045,
    0.015,
  ).translate(0, 0, -0.023)
  radials(rear ? 14 : 22, rib, (shape) => addFace('paint', shape), 0.06)
  radials(
    4,
    steppedShaft(
      [
        [0.072, -0.07],
        [0.097, -0.054],
        [0.108, -0.013],
        [0.08, 0.107],
      ],
      16,
    ).translate(0, 0.941, 0),
    (shape) => addFace('paint', shape),
    0.78,
  )
  radials(
    4,
    fastener(0.057).translate(-0.092, 0.941, 0),
    (shape) => addFace('steel', shape),
    0.78,
  )
  radials(
    4,
    ring(0.041, 0.069, 0.017, 0.003, 16).translate(-0.064, 0.941, 0),
    (shape) => addFace('steel', shape),
    0.78,
  )
}

function slot(shape, radius, length, width, angle) {
  const path = new Path()
  const point = (x, y) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle),
  ]
  const near = radius - length / 2
  const far = radius + length / 2
  path.moveTo(...point(near, -width / 2))
  path.lineTo(...point(far, -width / 2))
  path.quadraticCurveTo(
    ...point(far + width * 0.65, 0),
    ...point(far, width / 2),
  )
  path.lineTo(...point(near, width / 2))
  path.quadraticCurveTo(
    ...point(near - width * 0.65, 0),
    ...point(near, -width / 2),
  )
  shape.holes.push(path)
}

export function rearGrille(add) {
  const face = new Shape()
  face.absarc(0, 0, 0.94, 0, circle)
  for (let i = 0; i < 24; i++) slot(face, 0.66, 0.27, 0.087, (circle * i) / 24)
  for (let i = 0; i < 12; i++)
    slot(face, 0.374, 0.172, 0.074, (circle * (i + 0.5)) / 12)
  for (let i = 0; i < 6; i++)
    drill(
      face,
      0.174 * Math.sin((circle * i) / 6),
      0.174 * Math.cos((circle * i) / 6),
      0.043,
    )
  add(
    'rim',
    extrude(face, 0.037, 0, 5)
      .rotateY(Math.PI / 2)
      .translate(0.238, 0, 0),
  )
  add('paint', ring(0.911, 0.98, 0.043, 0.01, 66).translate(0.266, 0, 0))
  add('paint', ring(0.814, 0.844, 0.032, 0.008, 66).translate(0.26, 0, 0))
}

export function terminalDetail(add) {
  for (const x of [-0.24, 0, 0.24]) {
    for (const z of [-0.099, 0.099]) {
      add(
        'seal',
        ring(0.036, 0.068, 0.072, 0.008, 16)
          .rotateZ(Math.PI / 2)
          .translate(x, 0.111, z),
      )
      add(
        'brass',
        ring(0.023, 0.044, 0.022, 0.004, 14)
          .rotateZ(Math.PI / 2)
          .translate(x, 0.15, z),
      )
    }
  }
  for (const x of [-0.25, 0.11]) {
    add(
      'rim',
      ring(0.057, 0.113, 0.07, 0.013, 22)
        .rotateY(-Math.PI / 2)
        .translate(x, 0.135, 0.328),
    )
    add(
      'seal',
      ring(0.049, 0.078, 0.058, 0.009, 22)
        .rotateY(-Math.PI / 2)
        .translate(x, 0.135, 0.396),
    )
  }
}

export function liftingEye(add) {
  add('paint', new TorusGeometry(0.117, 0.042, 10, 24).translate(0.71, 1.2, 0))
  add(
    'paint',
    steppedShaft(
      [
        [0.081, -0.048],
        [0.104, -0.026],
        [0.104, 0.026],
        [0.081, 0.05],
      ],
      16,
    )
      .rotateZ(Math.PI / 2)
      .translate(0.71, 1.06, 0),
  )
}
