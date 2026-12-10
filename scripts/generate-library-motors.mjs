import { CylinderGeometry, Path, Shape } from 'three'
import {
  Assembly,
  box,
  endFace,
  tau,
} from './industrial-modeling/inspectionAssembly.mjs'
import {
  curvedTube,
  drill,
  fastener,
  foil,
  rectangularProfile,
  revolution,
  ring,
  steppedShaft,
} from './motorGeometry.mjs'

// WEG catalog 16771964 (W12 W63 B3T) and 14943531 (Jet Pump Type C W56C).
// The catalog photos and brochures establish the exterior arrangement. All
// sections, slots and windings use illustrative proportions in viewer units.
const finishes = {
  'cast-aluminum': [0xa6aaab, 0.66, 0.45],
  'satin-aluminum': [0xbfc1be, 0.71, 0.35],
  'cooling-polymer': [0x272b2c, 0.035, 0.43],
  'pump-enamel': [0x232a30, 0.22, 0.39],
  'punched-edge': [0x484c4d, 0.48, 0.48],
  'magnetic-steel': [0x535959, 0.62, 0.49],
  'sheet-edge': [0x363c40, 0.64, 0.47],
  'enamel-wire': [0xad592a, 0.55, 0.34],
  'slot-liner': [0xa99572, 0.06, 0.65],
  'run-cap-case': [0x2f3438, 0.04, 0.45],
}
const budgets = { finishes, maxBytes: 2_700_000, maxMeshes: 40 }
const radial = (count, fn, offset = 0) => {
  for (let i = 0; i < count; i++) {
    const angle = offset + (i * tau) / count
    fn(angle, Math.cos(angle), Math.sin(angle), i)
  }
}
const frontFace = (shape, depth, bevel = 0.008) =>
  endFace(shape, depth, bevel).rotateY(-Math.PI / 2)
const roundFace = (radius) => {
  const shape = new Shape()
  shape.absarc(0, 0, radius, 0, tau, false)
  return shape
}
function arcOpening(shape, inner, outer, start, end) {
  const hole = new Path()
  hole.absarc(0, 0, inner, start, end, false)
  hole.absarc(0, 0, outer, end, start, true)
  hole.closePath()
  shape.holes.push(hole)
}

function mountingFeet(add, halfWidth, span, finish) {
  for (const side of [-1, 1]) {
    const sole = rectangularProfile(span * 2 + 0.31, 0.31, 0.06)
    for (const x of [-span, span]) {
      drill(sole, x, 0, 0.063)
      const cheek = foil(
        [
          [-0.16, 0],
          [0.16, 0],
          [0.12, 0.39],
          [-0.105, 0.33],
        ],
        0.09,
        0.012,
      )
      add(finish, cheek.rotateX(side * 0.33), x, -1.017, side * halfWidth)
    }
    add(
      finish,
      endFace(sole, 0.11).rotateX(-Math.PI / 2),
      0,
      -1.03,
      side * halfWidth,
    )
  }
}

function stator(item, halfLength, phases) {
  item.component('stator', 'Wound stator', [-2.85, 2.02], (add) => {
    add('magnetic-steel', ring(0.445, 0.705, 2 * halfLength, 0.015, 64))
    for (let j = -12; j <= 12; j++)
      add(
        'sheet-edge',
        ring(0.702, 0.708, 0.008, 0.002, 48),
        (j / 13) * halfLength,
      )
    const slots = phases === 3 ? 30 : 24
    radial(slots, (angle, cos, sin, index) => {
      add(
        'magnetic-steel',
        box(2 * halfLength, 0.065, 0.057).rotateX(angle),
        0,
        cos * 0.44,
        sin * 0.44,
      )
      for (const end of [-1, 1]) {
        const pitch = phases === 1 && index % 3 === 0 ? 1.02 : 0.74
        const stations = [
          [0, 0.493, 0],
          [0.087, 0.513, 0.09],
          [0.166, 0.561, 0.34],
          [0.176, 0.599, 0.63],
          [0.068, 0.614, 0.91],
          [0, 0.612, 1],
        ]
        const points = stations.map(([d, r, t]) => [
          end * (halfLength + d),
          r * Math.cos(angle + t * pitch),
          r * Math.sin(angle + t * pitch),
        ])
        add('enamel-wire', curvedTube(points, 0.026, 12, 6))
        if (index % 5 === 0)
          add('slot-liner', curvedTube([points[2], points[3]], 0.029, 3, 6))
      }
    })
  })
}

function shaftAndRotor(item, halfLength, ends) {
  item.component('rotor', 'Cage rotor and keyed shaft', [2.9, 2.03], (add) => {
    add(
      'ground-steel',
      steppedShaft(
        [
          [0.101, ends[0]],
          [0.116, ends[0] + 0.02],
          [0.116, -1.255],
          [0.145, -1.23],
          [0.145, -0.87],
          [0.169, -0.855],
          [0.169, 0.79],
          [0.126, 0.815],
          [0.126, ends[1] - 0.025],
          [0.109, ends[1]],
        ],
        64,
      ),
    )
    const keyLength = -1.34 - ends[0]
    add(
      'stamped-steel',
      box(keyLength, 0.047, 0.056, 0.011),
      ends[0] + keyLength / 2 + 0.055,
      0.115,
    )
    add('magnetic-steel', ring(0.167, 0.397, halfLength * 2, 0.012, 64))
    for (let i = -15; i <= 15; i++)
      add(
        'sheet-edge',
        ring(0.396, 0.4, 0.0065, 0.0015, 48),
        (halfLength * i) / 16,
      )
    radial(23, (angle) => {
      const points = [-1, 0, 1].map((t) => [
        t * halfLength,
        0.396 * Math.cos(angle + t * 0.08),
        0.396 * Math.sin(angle + t * 0.08),
      ])
      add('cast-aluminum', curvedTube(points, 0.0085, 6, 5))
    })
    for (const side of [-1, 1])
      add(
        'cast-aluminum',
        ring(0.273, 0.412, 0.072, 0.012, 64),
        side * (halfLength + 0.027),
      )
  })
}

function w12() {
  const item = new Assembly('w12-w63', 'WEG W12 W63 B3T', budgets)
  item.component(
    'housing',
    'Aluminum frame and mounting feet',
    [0, 0],
    (add) => {
      add('cast-aluminum', ring(0.717, 0.81, 1.68, 0.026, 80))
      // Low, tapered longitudinal fins leave the top pad clear for the terminal box.
      radial(36, (angle, cos, sin) => {
        if (cos > 0.84 || cos < -0.87) return
        const fin = foil(
          [
            [-0.797, 0.78],
            [-0.768, 0.864],
            [-0.703, 0.913],
            [0.735, 0.913],
            [0.828, 0.87],
            [0.838, 0.78],
          ],
          0.028,
          0.005,
        )
        add(
          'cast-aluminum',
          fin.translate(0, 0, -0.014).rotateX(angle),
          0,
          0,
          0,
        )
        if (Math.abs(sin) > 0.97)
          add(
            'satin-aluminum',
            box(1.35, 0.008, 0.019).rotateX(angle),
            0.018,
            cos * 0.917,
            sin * 0.917,
          )
      })
      add('cast-aluminum', ring(0.701, 0.824, 0.095, 0.012), -0.827)
      add('cast-aluminum', ring(0.702, 0.824, 0.09, 0.012), 0.835)
      add('cast-aluminum', ring(0.137, 0.728, 0.073, 0.018), 0.882)
      mountingFeet(add, 0.611, 0.53, 'cooling-polymer')
      add('cast-aluminum', box(0.9, 0.15, 0.74, 0.038), -0.074, 0.77)
    },
  )
  item.component('front-cover', 'Drive-end shield', [-2.77, -0.38], (add) => {
    add(
      'cast-aluminum',
      revolution(
        [
          [0.136, -1.19],
          [0.233, -1.19],
          [0.263, -1.166],
          [0.274, -1.132],
          [0.577, -1.081],
          [0.707, -1.022],
          [0.81, -0.953],
          [0.836, -0.914],
          [0.836, -0.877],
          [0.77, -0.858],
          [0.69, -0.866],
          [0.185, -1.066],
          [0.136, -1.066],
          [0.136, -1.19],
        ],
        80,
      ),
    )
    add('satin-aluminum', ring(0.131, 0.223, 0.024, 0.006), -1.193)
    radial(8, (a) => {
      const rib = foil(
        [
          [-1.143, 0.268],
          [-1.16, 0.268],
          [-1.026, 0.716],
          [-0.984, 0.729],
        ],
        0.039,
        0.007,
      )
      add('cast-aluminum', rib.translate(0, 0, -0.019).rotateX(a))
    })
    radial(
      4,
      (_a, c, s) =>
        add('ground-steel', fastener(0.047), -0.998, c * 0.732, s * 0.732),
      Math.PI / 4,
    )
  })
  stator(item, 0.572, 3)
  shaftAndRotor(item, 0.545, [-1.715, 1.217])
  item.component('fan', 'External cooling fan', [-2.49, -2.14], (add) => {
    add('cooling-polymer', ring(0.128, 0.248, 0.154, 0.021), 1.068)
    add('cooling-polymer', ring(0.23, 0.594, 0.044, 0.01), 0.982)
    radial(11, (a) => {
      const vane = foil(
        [
          [0.22, -0.026],
          [0.37, -0.007],
          [0.6, 0.112],
          [0.686, 0.14],
          [0.671, 0.17],
          [0.58, 0.146],
          [0.368, 0.038],
          [0.22, 0.016],
        ],
        0.161,
        0.008,
      )
      add('cooling-polymer', vane.rotateY(Math.PI / 2).rotateX(a), 0.988)
    })
  })
  item.component('fan-cover', 'Ventilated fan guard', [2.62, -0.41], (add) => {
    add(
      'cooling-polymer',
      revolution(
        [
          [0.819, 0.77],
          [0.889, 0.77],
          [0.922, 0.808],
          [0.923, 1.086],
          [0.877, 1.226],
          [0.79, 1.331],
          [0.726, 1.359],
          [0.683, 1.346],
          [0.685, 1.311],
          [0.802, 1.234],
          [0.857, 1.079],
          [0.856, 0.809],
          [0.819, 0.77],
        ],
        80,
      ),
    )
    const grate = roundFace(0.736)
    for (const [inner, outer, spokes] of [
      [0.204, 0.316, 8],
      [0.357, 0.488, 10],
      [0.529, 0.685, 12],
    ]) {
      radial(spokes, (a) =>
        arcOpening(grate, inner, outer, a + 0.045, a + tau / spokes - 0.045),
      )
    }
    add('cooling-polymer', frontFace(grate, 0.046, 0.003), 1.339)
    radial(
      4,
      (a, c, s) =>
        add(
          'cooling-polymer',
          box(0.203, 0.05, 0.103, 0.01).rotateX(a),
          0.76,
          0.889 * c,
          0.889 * s,
        ),
      Math.PI / 4,
    )
  })
  item.component('terminal-box', 'Top terminal box', [0.06, -2.01], (add) => {
    add('cooling-polymer', box(0.86, 0.31, 0.72, 0.042), -0.078, 0.952)
    add('punched-edge', box(0.888, 0.026, 0.746, 0.035), -0.078, 1.098)
    add('cooling-polymer', box(0.934, 0.102, 0.8, 0.033), -0.078, 1.154)
    for (const z of [-0.294, 0.294])
      add('cooling-polymer', box(0.57, 0.015, 0.024, 0.005), -0.078, 1.208, z)
    for (const x of [-0.341, 0.185])
      add('cooling-polymer', box(0.111, 0.135, 0.047, 0.01), x, 1.058, 0.362)
    add(
      'cooling-polymer',
      new CylinderGeometry(0.118, 0.118, 0.093, 8).rotateZ(Math.PI / 2),
      -0.537,
      0.965,
      0,
    )
    add('punched-edge', ring(0.064, 0.089, 0.025, 0.006), -0.589, 0.965)
  })
  return item
}

function jetPump() {
  const item = new Assembly(
    'jet-pump-w56c',
    'WEG Jet Pump W56C Type C',
    budgets,
  )
  item.component('housing', 'Rolled frame and mounting base', [0, 0], (add) => {
    add('pump-enamel', ring(0.741, 0.823, 1.89, 0.024, 80))
    for (const x of [-0.907, 0.907])
      add('pump-enamel', ring(0.802, 0.838, 0.066, 0.011, 80), x)
    mountingFeet(add, 0.625, 0.565, 'pump-enamel')
    // A formed saddle joins the rolled frame to the pierced mounting shoes.
    for (const x of [-0.57, 0.57]) {
      const saddle = foil(
        [
          [-0.674, -0.945],
          [0.674, -0.945],
          [0.674, -0.566],
          [0.547, -0.6],
          [0.285, -0.772],
          [0, -0.825],
          [-0.285, -0.772],
          [-0.547, -0.6],
          [-0.674, -0.566],
        ],
        0.075,
        0.011,
      )
      add('pump-enamel', saddle.rotateY(Math.PI / 2), x)
    }
    const plate = box(0.606, 0.205, 0.013, 0.006).rotateX(-0.25)
    add('stamped-steel', plate, 0.064, 0.195, 0.794)
    for (const x of [-0.211, 0.337])
      add(
        'ground-steel',
        new CylinderGeometry(0.015, 0.015, 0.016, 12).rotateX(
          Math.PI / 2 - 0.25,
        ),
        x,
        0.195,
        0.808,
      )
  })
  item.component('front-flange', 'C-face drive end', [-2.93, -0.21], (add) => {
    const flange = roundFace(0.926)
    drill(flange, 0, 0, 0.242)
    radial(
      4,
      (angle, cos, sin) => {
        drill(flange, 0.774 * cos, 0.774 * sin, 0.057)
        arcOpening(flange, 0.471, 0.626, angle + 0.19, angle + 1.075)
      },
      Math.PI / 4,
    )
    add('cast-aluminum', frontFace(flange, 0.111), -1.107)
    add('satin-aluminum', ring(0.255, 0.572, 0.042, 0.008, 80), -1.184)
    add('cast-aluminum', ring(0.726, 0.823, 0.086, 0.014), -0.967)
    add('ground-steel', ring(0.126, 0.252, 0.073, 0.011), -1.188)
    radial(
      8,
      (a) => {
        add(
          'cast-aluminum',
          box(0.144, 0.176, 0.077, 0.014).translate(0, 0.757, 0).rotateX(a),
          -1.019,
        )
      },
      Math.PI / 8,
    )
  })
  item.component('rear-cover', 'Open rear end shield', [2.82, -0.21], (add) => {
    add('pump-enamel', ring(0.743, 0.832, 0.114, 0.016, 64), 0.983)
    const shield = roundFace(0.771)
    for (const [inner, outer, count] of [
      [0.227, 0.386, 7],
      [0.425, 0.638, 9],
    ]) {
      radial(count, (angle) =>
        arcOpening(
          shield,
          inner,
          outer,
          angle + 0.074,
          angle + tau / count - 0.074,
        ),
      )
    }
    add('pump-enamel', frontFace(shield, 0.078, 0.007), 1.224)
    add(
      'pump-enamel',
      revolution(
        [
          [0.729, 1.177],
          [0.779, 1.174],
          [0.807, 1.147],
          [0.819, 1.155],
          [0.813, 1.204],
          [0.776, 1.246],
          [0.729, 1.251],
          [0.729, 1.177],
        ],
        64,
      ),
    )
    radial(14, (angle) => {
      const post = foil(
        [
          [0.993, 0.769],
          [1.008, 0.825],
          [1.159, 0.811],
          [1.2, 0.771],
          [1.156, 0.753],
        ],
        0.062,
        0.006,
      )
      add('pump-enamel', post.translate(0, 0, -0.031).rotateX(angle))
    })
    radial(
      4,
      (_a, c, s) =>
        add('stamped-steel', fastener(0.038), 1.281, 0.697 * c, 0.697 * s),
      Math.PI / 4,
    )
    add('pump-enamel', ring(0.016, 0.213, 0.043, 0.01), 1.278)
  })
  stator(item, 0.643, 1)
  shaftAndRotor(item, 0.618, [-1.684, 1.14])
  item.component('run-capacitor', 'Permanent capacitor', [0, -2.02], (add) => {
    add(
      'stamped-steel',
      steppedShaft([
        [0.139, -0.442],
        [0.166, -0.421],
        [0.166, 0.389],
        [0.151, 0.406],
      ]),
      0.023,
      0.955,
    )
    add('molded-insulator', ring(0.01, 0.151, 0.036, 0.008), 0.44, 0.955)
    for (const side of [-1, 1]) {
      add(
        'terminal-brass',
        box(0.089, 0.016, 0.047, 0.003),
        0.492,
        0.961,
        side * 0.07,
      )
      add(
        'cooling-polymer',
        curvedTube(
          [
            [0.533, 0.959, side * 0.07],
            [0.563, 0.932, side * 0.093],
            [0.553, 0.869, side * 0.11],
            [0.499, 0.824, side * 0.14],
          ],
          0.012,
          8,
          6,
        ),
      )
    }
  })
  item.component('capacitor-cover', 'Capacitor cover', [2.72, -2.13], (add) => {
    const profile = new Shape()
    profile.moveTo(-0.272, 0)
    profile.lineTo(-0.272, 0.195)
    profile.bezierCurveTo(-0.269, 0.32, -0.187, 0.385, 0, 0.385)
    profile.bezierCurveTo(0.187, 0.385, 0.269, 0.32, 0.272, 0.195)
    profile.lineTo(0.272, 0)
    profile.lineTo(0.246, 0)
    profile.lineTo(0.246, 0.192)
    profile.bezierCurveTo(0.246, 0.295, 0.173, 0.355, 0, 0.355)
    profile.bezierCurveTo(-0.173, 0.355, -0.246, 0.295, -0.246, 0.192)
    profile.lineTo(-0.246, 0)
    profile.closePath()
    add('run-cap-case', frontFace(profile, 1.169, 0.008), 0.051, 0.78)
    for (const side of [-1, 1]) {
      const cap = new Shape()
      cap.moveTo(-0.27, 0)
      cap.lineTo(-0.27, 0.192)
      cap.bezierCurveTo(-0.266, 0.328, -0.158, 0.384, 0, 0.384)
      cap.bezierCurveTo(0.158, 0.384, 0.266, 0.328, 0.27, 0.192)
      cap.lineTo(0.27, 0)
      cap.closePath()
      add(
        'run-cap-case',
        frontFace(cap, 0.028, 0.005),
        0.051 + side * 0.576,
        0.78,
      )
      add(
        'pump-enamel',
        box(0.165, 0.045, 0.23, 0.01),
        0.051 + side * 0.635,
        0.818,
      )
      add(
        'ground-steel',
        new CylinderGeometry(0.039, 0.039, 0.025, 6),
        0.051 + side * 0.662,
        0.852,
      )
    }
  })
  return item
}

for (const create of [w12, jetPump]) await create().save()
