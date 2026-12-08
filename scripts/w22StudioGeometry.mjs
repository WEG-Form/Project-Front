import { Path, Shape, TorusGeometry } from 'three'
import {
  circle,
  extrude,
  fastener,
  foil,
  radials,
  rectangularProfile,
  revolution,
  ring,
  steppedShaft,
} from './motorGeometry.mjs'

// The side banks run horizontally and the crown bank rises vertically.
export function castFins(add, count) {
  for (let i = 0; i < count; i++) {
    const angle = (circle * (i + 0.5)) / count
    const y = Math.cos(angle)
    const z = Math.sin(angle)
    const side = Math.abs(z) >= Math.abs(y)
    const offset = side ? y : z
    const direction = side ? Math.sign(z) : Math.sign(y)
    const root = Math.sqrt(0.985 ** 2 - offset ** 2)
    const tip = Math.sqrt(1.205 ** 2 - offset ** 2)
    const turn = side ? (direction * Math.PI) / 2 : direction < 0 ? Math.PI : 0
    // Interrupt the crown fins around the terminal saddle.
    const spans =
      !side && y > 0 && Math.abs(z - 0.1) < 0.35
        ? [
            [-1.14, -0.66],
            [0.32, 1.14],
          ]
        : [[-1.14, 1.14]]
    for (const [start, end] of spans) {
      const fin = foil(
        [
          [start, root],
          [start + 0.028, tip - 0.09],
          [start + 0.08, tip - 0.033],
          [start + 0.18, tip],
          [end - 0.12, tip],
          [end - 0.035, tip - 0.026],
          [end, tip - 0.077],
          [end, root],
        ],
        0.026,
        0.011,
      )
        .translate(0, 0, -0.013)
        .rotateX(turn)
      add('paint', fin.translate(0, side ? offset : 0, side ? 0 : offset))
    }
  }
  for (const angle of [-Math.PI / 4, Math.PI / 4]) {
    const rib = foil(
      [
        [-1.13, 0.98],
        [-1.09, 1.09],
        [-0.98, 1.147],
        [1.02, 1.147],
        [1.13, 1.09],
        [1.13, 0.98],
      ],
      0.034,
      0.012,
    ).translate(0, 0, -0.017)
    add('paint', rib.rotateX(angle))
  }
}

export function nameplateSeat(add) {
  const incline = Math.PI / 4
  const place = (surface, geometry) => add(surface, geometry.rotateX(incline))
  // The plate bridges two cast lands on the upper shoulder.
  for (const x of [-0.46, 0.2]) {
    place(
      'paint',
      extrude(rectangularProfile(0.14, 0.3, 0.035), 0.2, 0.02)
        .rotateX(-Math.PI / 2)
        .translate(x, 0.988, 0),
    )
  }
  place(
    'steel',
    extrude(rectangularProfile(0.84, 0.34, 0.025), 0.012, 0.004)
      .rotateX(-Math.PI / 2)
      .translate(-0.13, 1.195, 0),
  )
  for (const x of [-0.46, 0.2]) {
    place(
      'steel',
      steppedShaft(
        [
          [0.02, 0],
          [0.021, 0.004],
          [0.016, 0.012],
        ],
        12,
      )
        .rotateZ(Math.PI / 2)
        .translate(x, 1.209, 0),
    )
  }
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

// The compact W22 has a pressed steel cowl with a punched square intake.
export function compactFanCover(add) {
  add(
    'paint',
    revolution(
      [
        [1.198, -0.72],
        [1.221, -0.72],
        [1.231, -0.7],
        [1.229, -0.665],
        [1.214, -0.644],
        [1.205, -0.38],
        [1.189, -0.1],
        [1.168, 0.072],
        [1.143, 0.155],
        [1.098, 0.224],
        [1.031, 0.278],
        [0.948, 0.315],
        [0.872, 0.333],
        [0.837, 0.329],
        [0.837, 0.302],
        [0.938, 0.284],
        [1.011, 0.253],
        [1.071, 0.204],
        [1.111, 0.142],
        [1.137, 0.064],
        [1.158, -0.106],
        [1.175, -0.38],
        [1.186, -0.657],
        [1.198, -0.72],
      ],
      96,
    ),
  )
  const grille = new Shape()
  grille.absarc(0, 0, 0.882, 0, circle)
  const pitch = 0.145
  const half = 0.052
  const corner = 0.009
  for (let row = -5; row <= 5; row++) {
    for (let column = -5; column <= 5; column++) {
      const x = column * pitch
      const y = row * pitch
      if (Math.hypot(Math.abs(x) + half, Math.abs(y) + half) > 0.837) continue
      const hole = new Path()
      hole.moveTo(x - half + corner, y - half)
      hole.lineTo(x - half, y - half + corner)
      hole.lineTo(x - half, y + half - corner)
      hole.lineTo(x - half + corner, y + half)
      hole.lineTo(x + half - corner, y + half)
      hole.lineTo(x + half, y + half - corner)
      hole.lineTo(x + half, y - half + corner)
      hole.lineTo(x + half - corner, y - half)
      hole.closePath()
      grille.holes.push(hole)
    }
  }
  add(
    'paint',
    extrude(grille, 0.022, 0.002, 40)
      .rotateY(Math.PI / 2)
      .translate(0.301, 0, 0),
  )
  radials(
    4,
    fastener(0.043)
      .rotateZ(Math.PI / 2)
      .translate(-0.57, 1.211, 0),
    (bolt) => add('steel', bolt),
    Math.PI / 4,
  )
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
