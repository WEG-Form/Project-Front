import { Shape } from 'three'
import {
  laminatedRotor,
  shieldedBearing,
  slottedStator,
} from '../w22InternalGeometry.mjs'
import {
  castFins,
  compactFanCover,
  liftingEye,
  nameplateSeat,
  shield,
  terminalDetail,
} from '../w22StudioGeometry.mjs'
import {
  bearing,
  box,
  circle,
  curvedTube,
  drill,
  extrude,
  fastener,
  foil,
  radials,
  rectangularProfile,
  revolution,
  ring,
  steppedShaft,
} from '../motorGeometry.mjs'
import { count, positive, requireValue } from './validation.mjs'

// Original educational recipes. Defaults preserve the approved W22, not industrial dimensions.
export function mountingBase(add, { detail = 'studio', spacing = 0.68 } = {}) {
  const studio = detail === 'studio'
  positive(spacing, 'base spacing')
  for (const z of [-spacing, spacing]) {
    const foot = rectangularProfile(2.15, 0.45, 0.08)
    for (const x of [-0.82, 0.82])
      drill(foot, x, studio ? -Math.sign(z) * 0.06 : 0, 0.095)
    add(
      'paint',
      extrude(foot, 0.115, studio ? 0.026 : 0.015)
        .rotateX(-Math.PI / 2)
        .translate(0, -1.28, z),
    )
    for (const x of [-0.7, 0.7]) {
      add(
        'paint',
        foil(
          [
            [-0.2, -1.15],
            [0.22, -1.15],
            [0.13, -0.67],
            [-0.11, -0.71],
          ],
          0.17,
          studio ? 0.034 : 0.012,
        ).translate(studio ? x * 0.75 : x, 0, z - 0.085),
      )
    }
  }
}
export function finnedHousing(
  add,
  { detail = 'studio', finCount, housingProfile, baseSpacing = 0.68 } = {},
) {
  const studio = detail === 'studio'

  add(
    'paint',
    revolution(
      housingProfile ?? [
        [0.82, -1.23],
        [1.02, -1.23],
        [1.065, -1.18],
        [1.065, -1.06],
        [1, -0.99],
        [1, 0.96],
        [1.06, 1.03],
        [1.06, 1.15],
        [1.02, 1.21],
        [0.82, 1.21],
        [0.82, -1.23],
      ],
      64,
    ),
  )
  const fins = count(finCount ?? (studio ? 44 : 24), 'fin count')
  if (studio) {
    castFins(add, fins)
  } else {
    const fin = foil(
      [
        [-1.08, 0.98],
        [-0.96, 1.105],
        [-0.65, 1.14],
        [0.69, 1.14],
        [1.04, 1.05],
        [1.09, 0.98],
      ],
      0.062,
      0.013,
    ).translate(0, 0, -0.031)
    for (let i = 0; i < fins; i++) {
      const angle = (circle * (i + 0.5)) / fins
      if (Math.cos(angle) > -0.84) add('paint', fin.clone().rotateX(angle))
    }
    fin.dispose()
  }
  mountingBase(add, { detail, spacing: baseSpacing })
  const saddle = (geometry) =>
    studio ? geometry.rotateX(-Math.PI / 2) : geometry
  add(
    'paint',
    saddle(
      extrude(rectangularProfile(0.94, 0.54, 0.09), 0.12, 0.025)
        .rotateX(-Math.PI / 2)
        .translate(-0.18, 1.04, 0.1),
    ),
  )
  if (studio) {
    // The cast pedestal bridges the barrel and the terminal saddle.
    add(
      'paint',
      saddle(
        extrude(rectangularProfile(1.02, 0.61, 0.09), 0.18, 0.035)
          .rotateX(-Math.PI / 2)
          .translate(-0.18, 0.91, 0.1),
      ),
    )
    liftingEye(add)
    nameplateSeat(add)
    add('rim', ring(0.835, 1.044, 0.032, 0.007, 64).translate(-1.218, 0, 0))
    add('rim', ring(0.835, 1.044, 0.032, 0.007, 64).translate(1.188, 0, 0))
  }
}
export function endWindings(add, { turnCount = 18, stranded = false } = {}) {
  count(turnCount, 'winding count')
  for (const end of [-1, 1]) {
    for (const layer of [0, 1]) {
      const turn = curvedTube(
        [
          [end * 0.77, 0.586 + layer * 0.056, -0.075],
          [end * (0.96 + layer * 0.04), 0.651 + layer * 0.049, -0.058],
          [end * (1.02 + layer * 0.035), 0.688 + layer * 0.041, 0],
          [end * (0.95 + layer * 0.04), 0.655 + layer * 0.046, 0.064],
          [end * 0.77, 0.583 + layer * 0.059, 0.076],
        ],
        0.029,
        9,
        6,
      )
      if (stranded) {
        radials(
          turnCount,
          turn.clone().scale(1.016, 1.009, 1).rotateX(0.067),
          (strand) => add('copper', strand),
          layer * 0.12,
        )
      }
      radials(
        turnCount,
        turn,
        (endTurn) => add('copper', endTurn),
        layer * 0.12,
      )
    }
  }
}
export function woundStator(
  add,
  {
    detail = 'studio',
    toothCount = 24,
    turnCount = detail === 'studio' ? toothCount : 18,
  } = {},
) {
  count(toothCount, 'stator teeth')
  count(turnCount, 'winding count')
  if (detail === 'studio') return slottedStator(add, toothCount, turnCount)

  add('core', ring(0.545, 0.803, 1.72, 0.02))
  for (const x of [-0.86, -0.76, -0.48, -0.18, 0.18, 0.48, 0.76, 0.86])
    add('steel', ring(0.569, 0.816, 0.026, 0.005, 40).translate(x, 0, 0))
  radials(toothCount, box(0, 0.557, 0, 1.62, 0.052, 0.058), (tooth) =>
    add('core', tooth),
  )
  endWindings(add, { turnCount })
}
export function cageRotor(add, { detail = 'studio', barCount = 22 } = {}) {
  count(barCount, 'rotor bar count')
  if (detail === 'studio') return laminatedRotor(add, barCount)

  add('core', ring(0.2, 0.494, 1.68, 0.02))
  for (const x of [-0.88, 0.88])
    add('cage', ring(0.2, 0.477, 0.15, 0.022).translate(x, 0, 0))
  const pole = curvedTube(
    [
      [-0.78, 0.481, -0.042],
      [0, 0.492, 0],
      [0.78, 0.481, 0.042],
    ],
    0.021,
    5,
    5,
  )
  radials(barCount, pole, (bar) => add('cage', bar))
  for (const x of [-0.64, -0.32, 0, 0.32, 0.64])
    add('steel', ring(0.479, 0.499, 0.018, 0.003).translate(x, 0, 0))
}
export function keyedShaft(add, { detail = 'studio', steps } = {}) {
  const studio = detail === 'studio'

  const section = steps ?? [
    [0.154, -2.13],
    [0.18, -2.085],
    [0.18, -1.46],
    [0.205, -1.43],
    [0.205, -1.09],
    [0.226, -1.06],
    [0.226, 1.04],
    [0.193, 1.1],
    [0.193, 1.4],
    [0.155, 1.46],
    [0.155, 1.73],
    [0.115, 1.77],
    [0.115, 1.88],
  ]
  if (studio && !steps) {
    // Chamfer and blind centre bore in the exposed shaft end.
    add(
      'polished',
      revolution(
        [
          [0, -1.99],
          [0.04, -2.016],
          [0.04, -2.109],
          [0.061, -2.13],
          ...section,
          [0, section.at(-1)[1]],
        ],
        64,
      ),
    )
  } else {
    add('polished', steppedShaft(section))
  }
  add(
    'steel',
    extrude(rectangularProfile(0.37, 0.062, 0.028), 0.036, 0.006)
      .rotateX(-Math.PI / 2)
      .translate(-1.86, 0.163, 0),
  )
}
export function radialFan(add, { detail = 'studio', bladeCount = 9 } = {}) {
  const studio = detail === 'studio'
  count(bladeCount, 'fan blade count', 2)

  add('polymer', ring(0.154, 0.293, 0.22, 0.022))
  if (studio) {
    add(
      'polymer',
      revolution(
        [
          [0.28, -0.083],
          [0.39, -0.096],
          [0.65, -0.072],
          [0.732, -0.05],
          [0.728, -0.025],
          [0.64, -0.037],
          [0.4, -0.062],
          [0.28, -0.041],
          [0.28, -0.083],
        ],
        48,
      ),
    )
  }
  const blade = foil(
    [
      [-0.1, 0.26],
      [-0.085, 0.61],
      [0.02, 0.767],
      [0.12, 0.81],
      [0.119, 0.69],
      [0.059, 0.49],
      [0.08, 0.265],
    ],
    0.075,
    0.012,
  )
  radials(bladeCount, blade.rotateY(-0.35).translate(0, 0, -0.031), (shape) =>
    add('polymer', shape),
  )
}
export function fanGuard(add, { detail = 'studio' } = {}) {
  if (detail === 'studio') {
    compactFanCover(add)
    return
  }
  add(
    'paint',
    revolution(
      [
        [0.886, -0.31],
        [1.025, -0.31],
        [1.053, -0.27],
        [1.06, 0.13],
        [1.018, 0.2],
        [0.958, 0.26],
        [0.872, 0.28],
        [0.872, 0.22],
        [0.921, 0.205],
        [0.984, 0.14],
        [0.991, -0.24],
        [0.886, -0.31],
      ],
      64,
    ),
  )
  const grill = new Shape()
  grill.absarc(0, 0, 0.91, 0, circle)
  for (const [count, radius, bore] of [
    [8, 0.293, 0.053],
    [16, 0.493, 0.064],
    [22, 0.72, 0.073],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = (circle * (i + 0.5)) / count
      drill(grill, radius * Math.cos(angle), radius * Math.sin(angle), bore)
    }
  }
  add(
    'rim',
    extrude(grill, 0.044, 0, 5)
      .rotateY(Math.PI / 2)
      .translate(0.223, 0, 0),
  )
  radials(5, fastener(0.047).translate(0.268, 0.973, 0), (bolt) =>
    add('steel', bolt),
  )
}
export function terminalBox(add, { detail = 'studio' } = {}) {
  const studio = detail === 'studio'

  const base = rectangularProfile(1.05, 0.69, 0.11)
  const cavity = new Shape(
    [
      [-0.432, -0.245],
      [-0.366, -0.274],
      [0.366, -0.274],
      [0.432, -0.245],
      [0.432, 0.245],
      [0.366, 0.274],
      [-0.366, 0.274],
      [-0.432, 0.245],
    ].map(([x, y]) => ({ x, y })),
  )
  base.holes.push(cavity)
  add('paint', extrude(base, 0.27, 0.025).rotateX(-Math.PI / 2))
  add(
    'rim',
    extrude(rectangularProfile(0.95, 0.63, 0.095), 0.059, 0.018).rotateX(
      -Math.PI / 2,
    ),
  )
  add('polymer', box(0, 0.079, 0, 0.72, 0.066, 0.37))
  if (studio) terminalDetail(add)
  for (const x of [-0.24, 0, 0.24]) {
    for (const z of [-0.099, 0.099])
      add(
        'brass',
        fastener(0.041)
          .rotateZ(Math.PI / 2)
          .translate(x, 0.138, z),
      )
  }
  for (const x of [-0.25, 0.11]) {
    if (studio) {
      add(
        'rim',
        steppedShaft(
          [
            [0.068, -0.016],
            [0.081, -0.01],
            [0.081, 0.016],
            [0.069, 0.023],
          ],
          6,
        )
          .rotateY(-Math.PI / 2)
          .translate(x, 0.135, 0.413),
      )
    }
    add(
      'polymer',
      ring(0.058, 0.092, 0.095, 0.01, 20)
        .rotateY(-Math.PI / 2)
        .translate(x, 0.135, 0.36),
    )
  }
}
export function terminalLid(add, { detail = 'studio' } = {}) {
  const studio = detail === 'studio'

  add(
    'seal',
    extrude(rectangularProfile(1.055, 0.699, 0.1), 0.024, 0)
      .rotateX(-Math.PI / 2)
      .translate(0, -0.018, 0),
  )
  add(
    'paint',
    extrude(
      rectangularProfile(1.1, 0.73, 0.115),
      0.095,
      studio ? 0.042 : 0.026,
    ).rotateX(-Math.PI / 2),
  )
  if (studio) {
    add(
      'paint',
      extrude(rectangularProfile(0.84, 0.51, 0.1), 0.042, 0.027)
        .rotateX(-Math.PI / 2)
        .translate(0, 0.11, 0),
    )
  }
  for (const x of [-0.421, 0.421]) {
    for (const z of [-0.24, 0.24])
      add(
        'steel',
        fastener(0.044)
          .rotateZ(Math.PI / 2)
          .translate(x, 0.126, z),
      )
  }
}

export function endShield(add, { direction = -1, detail = 'studio' } = {}) {
  const studio = detail === 'studio'
  requireValue(direction === -1 || direction === 1, 'end shield direction')
  if (studio) {
    shield(add, direction > 0)
    return
  }
  const shell = revolution(
    [
      [0.213, -0.2],
      [0.32, -0.2],
      [0.4, -0.15],
      [0.72, -0.12],
      [0.884, -0.066],
      [1.01, 0.024],
      [1.061, 0.076],
      [1.061, 0.17],
      [1.0, 0.21],
      [0.826, 0.21],
      [0.826, 0.14],
      [0.683, 0.115],
      [0.3, 0.125],
      [0.213, 0.105],
      [0.213, -0.2],
    ],
    64,
  )
  const turn = (shape) => (direction > 0 ? shape.rotateY(Math.PI) : shape)
  add('paint', turn(shell))
  add('rim', turn(ring(0.99, 1.065, 0.03, 0.007).translate(0.17, 0, 0)))
  add('steel', turn(ring(0.193, 0.285, 0.043, 0.01).translate(-0.216, 0, 0)))
  radials(
    6,
    foil(
      [
        [-0.181, 0.39],
        [-0.094, 0.867],
        [-0.037, 0.924],
        [-0.071, 0.69],
        [-0.148, 0.426],
      ],
      0.052,
    ).translate(0, 0, -0.026),
    (rib) => add('paint', turn(rib)),
    0.26,
  )
  radials(
    6,
    steppedShaft(
      [
        [0.089, -0.068],
        [0.107, -0.051],
        [0.107, 0.031],
        [0.087, 0.055],
      ],
      16,
    ).translate(0, 0.955, 0),
    (boss) => add('paint', turn(boss)),
    0.26,
  )
  radials(
    6,
    fastener(0.064).translate(-0.109, 0.955, 0),
    (bolt) => add('steel', turn(bolt)),
    0.26,
  )
  radials(
    6,
    ring(0.04, 0.08, 0.02, 0.004, 14).translate(-0.073, 0.955, 0),
    (washer) => add('steel', turn(washer)),
    0.26,
  )
}
export function ballBearing(add, { detail = 'studio', inner, outer, width }) {
  if (detail === 'studio') return shieldedBearing(add, inner, outer, width)
  bearing(inner, outer, width, add)
}
export const componentBuilders = {
  finnedHousing,
  woundStator,
  cageRotor,
  keyedShaft,
  ballBearing,
  endShield,
  radialFan,
  fanGuard,
  terminalBox,
  terminalLid,
  mountingBase,
  endWindings,
}
export const componentParameters = {
  finnedHousing: ['finCount', 'housingProfile', 'baseSpacing'],
  woundStator: ['toothCount', 'turnCount'],
  cageRotor: ['barCount'],
  keyedShaft: ['steps'],
  ballBearing: ['inner', 'outer', 'width'],
  endShield: ['direction'],
  radialFan: ['bladeCount'],
  fanGuard: [],
  terminalBox: [],
  terminalLid: [],
  mountingBase: ['spacing'],
  endWindings: ['turnCount'],
}
