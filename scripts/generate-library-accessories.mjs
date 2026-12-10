import { LatheGeometry, Path, Shape, Vector2 } from 'three'
import { drill, extrude, foil, rectangularProfile } from './motorGeometry.mjs'
import {
  aboutZ,
  Assembly,
  box,
  disc,
  endFace,
  screwThread,
  tau,
} from './industrial-modeling/inspectionAssembly.mjs'

// These are educational display proportions. FAN-E63 and FCO-E63 are US100
// catalog numbers. The control products follow the CSW catalog (50009820).
const finishes = {
  'fan-polymer': [0xb6b5a9, 0.035, 0.48],
  'blue-enamel': [0x225788, 0.3, 0.44],
  'diffuse-green': [0x269b63, 0.04, 0.34],
  'lens-rim': [0x117647, 0.035, 0.3],
  'plunger-green': [0x238355, 0.04, 0.43],
  'collar-polymer': [0x272e32, 0.03, 0.46],
  'module-polymer': [0x43494d, 0.04, 0.51],
}
function coolingFan() {
  const item = new Assembly('w22-cooling-fan', 'WEG W22 FAN-E63', { finishes })
  item.component('fan-wheel', 'Cooling fan wheel', [0, 0], (add) => {
    // The web joins the hub to the radial vanes in a single molded piece.
    add(
      'fan-polymer',
      aboutZ(
        [
          [0.123, -0.23],
          [0.248, -0.23],
          [0.276, -0.204],
          [0.285, -0.12],
          [0.67, -0.097],
          [1.21, -0.119],
          [1.268, -0.104],
          [1.29, -0.072],
          [1.284, -0.048],
          [1.257, -0.033],
          [0.664, -0.034],
          [0.299, 0.005],
          [0.267, 0.036],
          [0.259, 0.168],
          [0.242, 0.194],
          [0.13, 0.194],
          [0.123, 0.18],
          [0.123, -0.23],
        ],
        96,
      ),
    )
    for (let i = 0; i < 10; i++) {
      // Elevation tapers at both ends of each paddle to blend into the web.
      const paddle = foil(
        [
          [0.256, -0.009],
          [1.263, -0.058],
          [1.256, 0.095],
          [1.206, 0.148],
          [1.04, 0.184],
          [0.665, 0.232],
          [0.415, 0.225],
          [0.296, 0.171],
        ],
        0.039,
        0.014,
      )
        .translate(0, 0, -0.0195)
        .rotateX(Math.PI / 2)
        .rotateZ((i * tau) / 10)
      add('fan-polymer', paddle)
    }
  })
  return item
}

// Bend a narrow punched tab between the rolled sectors of the open skirt.
const skirtRadius = 1.43
const tabWidth = 0.184
function mountingSkirt() {
  const radius = skirtRadius,
    height = 0.264,
    width = tabWidth
  const strip = new Shape()
  strip.moveTo(-width / 2, -height / 2)
  // Support bending by tessellating the sheet edges before extrusion.
  const segments = 6
  for (let i = 1; i <= segments; i++)
    strip.lineTo(-width / 2 + (width * i) / segments, -height / 2)
  for (let i = segments; i >= 0; i--)
    strip.lineTo(-width / 2 + (width * i) / segments, height / 2)
  strip.closePath()
  drill(strip, 0, 0, 0.055)
  const geometry = extrude(strip, 0.038, 0, 12)
  // Triangulation may bridge across several boundary segments on a planar
  // sheet. A small sector around the hole bounds the resulting chord error.
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / radius,
      r = radius + p.getZ(i),
      z = p.getY(i)
    p.setXYZ(i, r * Math.cos(a), r * Math.sin(a), z)
  }
  geometry.computeVertexNormals()
  return geometry
}
function rolledSkirt() {
  const halfAngle = tabWidth / (2 * skirtRadius)
  return new LatheGeometry(
    [
      [skirtRadius, -0.132],
      [skirtRadius + 0.038, -0.132],
      [skirtRadius + 0.038, 0.132],
      [skirtRadius, 0.132],
      [skirtRadius, -0.132],
    ].map(([r, z]) => new Vector2(r, z)),
    32,
    Math.PI / 2 + halfAngle,
    Math.PI / 2 - 2 * halfAngle,
  ).rotateX(Math.PI / 2)
}
function fanCover() {
  const item = new Assembly('w22-fan-cover', 'WEG W22 FCO-E63', { finishes })
  item.component('vented-cover', 'Vented fan cover', [0, 0], (add) => {
    // The wall leaves the underside open and rolls over into the intake face.
    add(
      'blue-enamel',
      aboutZ(
        [
          [1.429, -0.309],
          [1.47, -0.309],
          [1.464, -0.08],
          [1.425, 0.118],
          [1.375, 0.286],
          [1.299, 0.386],
          [1.197, 0.43],
          [1.045, 0.439],
          [1.04, 0.4],
          [1.182, 0.39],
          [1.263, 0.355],
          [1.335, 0.266],
          [1.381, 0.101],
          [1.42, -0.089],
          [1.429, -0.309],
        ],
        112,
      ),
    )
    for (let i = 0; i < 4; i++) {
      add(
        'blue-enamel',
        mountingSkirt().rotateZ((i * Math.PI) / 2),
        0,
        0,
        -0.438,
      )
      add('blue-enamel', rolledSkirt().rotateZ((i * Math.PI) / 2), 0, 0, -0.438)
    }
    // The square inlet perforations are through holes. Leave a central boss
    // and small round opening so both faces are recognizable when orbiting.
    const face = new Shape()
    face.absarc(0, 0, 1.07, 0, tau, false)
    drill(face, 0, 0, 0.041)
    const pitch = 0.158
    for (let ix = -6; ix <= 6; ix++)
      for (let iy = -6; iy <= 6; iy++) {
        const x = pitch * ix,
          y = pitch * iy
        if (
          Math.hypot(Math.abs(x) + 0.064, Math.abs(y) + 0.064) > 1.039 ||
          Math.hypot(x, y) < 0.198
        )
          continue
        const shape = rectangularProfile(0.115, 0.115, 0.016)
        face.holes.push(
          new Path(shape.getPoints().map((p) => p.set(p.x + x, p.y + y))),
        )
      }
    add('blue-enamel', endFace(face, 0.032, 0.003), 0, 0, 0.411)
  })
  return item
}

function screwHead(add, x, y, z, radius) {
  const cap = new Shape()
  const slot = Math.asin(0.12)
  cap.absarc(0, 0, radius, slot, Math.PI - slot, false)
  cap.closePath()
  for (const angle of [0, Math.PI]) {
    add(
      'ground-steel',
      endFace(cap, 0.042, 0.003).rotateZ(angle + 0.53),
      x,
      y,
      z,
    )
  }
}
function terminalPair(add, ys, z) {
  for (const y of ys) {
    const frame = rectangularProfile(0.35, 0.38, 0.035)
    frame.holes.push(
      new Path(rectangularProfile(0.224, 0.234, 0.022).getPoints()),
    )
    add(
      'terminal-brass',
      endFace(frame, 0.288, 0.006).rotateX(Math.PI / 2),
      0,
      y,
      z,
    )
    add(
      'ground-steel',
      disc(0.062, 0.12, 24).rotateX(Math.PI / 2),
      0,
      y,
      z + 0.22,
    )
    screwHead(add, 0, y, z + 0.296, 0.097)
  }
}
function pilotLight() {
  const item = new Assembly('csw-green-pilot-light', 'WEG CSW-SD2-FE26-3VF', {
    finishes,
  })
  item.component(
    'pilot-head',
    'Diffuse green pilot head',
    [-1.28, 0.83],
    (add) => {
      const body = [
        [0.29, -0.02],
        [0.456, -0.02],
        [0.476, 0.036],
        [0.476, 0.393],
        [0.611, 0.407],
        [0.638, 0.434],
        [0.638, 0.539],
        [0.61, 0.569],
        [0.533, 0.573],
        [0.516, 0.535],
        [0.506, 0.447],
        [0.301, 0.423],
        [0.29, 0.321],
        [0.29, -0.02],
      ]
      add('collar-polymer', aboutZ(body))
      add(
        'collar-polymer',
        screwThread(0.476, 0.024, 0.06, 5).rotateX(Math.PI / 2),
        0,
        0,
        0.058,
      )
      add(
        'lens-rim',
        aboutZ([
          [0.494, 0.515],
          [0.551, 0.515],
          [0.565, 0.556],
          [0.555, 0.587],
          [0.515, 0.602],
          [0.494, 0.591],
          [0.494, 0.515],
        ]),
      )
      add(
        'diffuse-green',
        aboutZ([
          [0, 0.54],
          [0.513, 0.54],
          [0.528, 0.558],
          [0.536, 0.584],
          [0.52, 0.602],
          [0.42, 0.622],
          [0.25, 0.634],
          [0, 0.64],
        ]),
      )
    },
  )
  item.component('mounting-flange', 'Mounting flange', [1.16, 0.77], (add) => {
    const plate = rectangularProfile(1.34, 1.27, 0.132)
    drill(plate, 0, 0, 0.469)
    for (const x of [-0.535, 0.535])
      for (const y of [-0.465, 0.465]) drill(plate, x, y, 0.052)
    add('module-polymer', endFace(plate, 0.16, 0.016), 0, 0, -0.018)
    for (const x of [-0.558, 0.558]) {
      add('module-polymer', box(0.104, 0.86, 0.18, 0.025), x, 0, -0.158)
      add('module-polymer', box(0.16, 0.44, 0.069, 0.018), x * 0.953, 0, -0.246)
    }
  })
  item.component('led-block', 'Green LED block', [0, -1.3], (add) => {
    add('module-polymer', box(0.5, 1.26, 0.67, 0.055), 0, 0, -0.535)
    for (const x of [-0.215, 0.215])
      for (const y of [-0.42, 0.42]) {
        add('collar-polymer', box(0.079, 0.42, 0.22, 0.015), x, y, -0.895)
      }
    const moduleFace = rectangularProfile(0.47, 1.22, 0.045)
    for (const y of [-0.415, 0.415]) drill(moduleFace, 0, y, 0.098)
    add('collar-polymer', endFace(moduleFace, 0.045, 0.008), 0, 0, -0.983)
    for (const y of [-0.415, 0.415]) {
      const screw = disc(0.079, 0.04, 24).rotateX(Math.PI / 2)
      add('ground-steel', screw, 0, y, -0.947)
    }
    add(
      'diffuse-green',
      aboutZ([
        [0, -0.243],
        [0.13, -0.243],
        [0.145, -0.204],
        [0.126, -0.1],
        [0.091, -0.062],
        [0, -0.051],
      ]),
    )
  })
  return item
}

function contactBlock() {
  const item = new Assembly('csw-no-contact-block', 'WEG BC10F-CSW', {
    finishes,
  })
  item.component(
    'contact-housing',
    'Contact block housing',
    [0, -1.31],
    (add) => {
      const core = rectangularProfile(0.536, 1.7, 0.072)
      for (const y of [-0.598, 0.598]) {
        const window = rectangularProfile(0.36, 0.326, 0.03)
        core.holes.push(
          new Path(window.getPoints().map((p) => p.set(p.x, p.y + y))),
        )
      }
      add('module-polymer', endFace(core, 0.55, 0.014), 0, 0, -0.043)
      for (const y of [-0.598, 0.598]) {
        const face = rectangularProfile(0.515, 0.449, 0.033)
        drill(face, 0, 0, 0.108)
        add('collar-polymer', endFace(face, 0.028, 0.005), 0, y, 0.257)
      }
      const top = rectangularProfile(0.47, 0.74, 0.065)
      top.holes.push(
        new Path(rectangularProfile(0.267, 0.44, 0.03).getPoints()),
      )
      add('collar-polymer', endFace(top, 0.108, 0.008), 0, 0, 0.235)
      for (const x of [-0.245, 0.245]) {
        const rail = box(0.079, 0.46, 0.117, 0.018)
        add('collar-polymer', rail, x, 0.024, -0.348)
        add('collar-polymer', box(0.094, 0.12, 0.078, 0.012), x, -0.203, -0.37)
      }
    },
  )
  item.component('green-plunger', 'Green actuator', [-1.27, 0.67], (add) => {
    add('plunger-green', box(0.232, 0.39, 0.302, 0.025), 0, 0, 0.254)
    add('plunger-green', box(0.254, 0.416, 0.117, 0.027), 0, 0, 0.436)
    for (const y of [-0.11, 0, 0.11])
      add('plunger-green', box(0.194, 0.019, 0.015, 0.005), 0, y, 0.494)
  })
  item.component('contact-terminals', 'Screw terminals', [1.23, 0.6], (add) => {
    terminalPair(add, [-0.598, 0.598], -0.101)
  })
  return item
}

for (const build of [coolingFan, fanCover, pilotLight, contactBlock])
  await build().save()
