export const educationalBudgets = Object.freeze({
  baseline: { triangles: 55_000, meshes: 45, bytes: 2_000_000 },
  studio: { triangles: 105_000, meshes: 45, bytes: 4_000_000 },
})

export function requireValue(condition, field) {
  if (!condition) throw new Error(`Invalid industrial model: ${field}`)
}

export function scalar(value, field, min = 0, max = 1_000) {
  requireValue(Number.isFinite(value) && value >= min && value <= max, field)
  return value
}

export function positive(value, field) {
  scalar(value, field)
  requireValue(value >= 1e-6, field)
  return value
}

export function count(value, field, min = 1, max = 512) {
  scalar(value, field, min, max)
  requireValue(Number.isInteger(value), field)
  return value
}

export function tuple(value, length, field) {
  requireValue(Array.isArray(value) && value.length === length, field)
  value.forEach((item) => scalar(item, field, -1_000, 1_000))
  return value
}

export function profile(points, field, radial = false) {
  requireValue(
    Array.isArray(points) && points.length >= 3 && points.length <= 512,
    field,
  )
  points.forEach((point) => {
    tuple(point, 2, field)
    if (radial) scalar(point[0], field)
  })
  let area = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length]
    area += a[0] * b[1] - b[0] * a[1]
  }
  requireValue(Math.abs(area) > 1e-10, `${field} area`)
  const polygon = points[0].every(
    (value, axis) => value === points.at(-1)[axis],
  )
    ? points.slice(0, -1)
    : points
  const cross = (a, b, c) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const on = (a, b, c) =>
    Math.abs(cross(a, b, c)) < 1e-10 &&
    c.every(
      (value, axis) =>
        value >= Math.min(a[axis], b[axis]) - 1e-10 &&
        value <= Math.max(a[axis], b[axis]) + 1e-10,
    )
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i],
      b = polygon[(i + 1) % polygon.length]
    requireValue(
      a.some((value, axis) => value !== b[axis]),
      `${field} duplicate point`,
    )
    for (let j = i + 2; j < polygon.length; j++) {
      if (i === 0 && j === polygon.length - 1) continue
      const c = polygon[j],
        d = polygon[(j + 1) % polygon.length]
      const crossing =
        cross(a, b, c) * cross(a, b, d) < 0 &&
        cross(c, d, a) * cross(c, d, b) < 0
      requireValue(
        !crossing &&
          !on(a, b, c) &&
          !on(a, b, d) &&
          !on(c, d, a) &&
          !on(c, d, b),
        `${field} self intersection`,
      )
    }
  }
  return points
}
