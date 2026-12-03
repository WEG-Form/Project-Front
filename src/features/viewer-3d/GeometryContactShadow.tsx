import { useEffect, useMemo } from 'react'
import {
  Box3,
  DataTexture,
  LinearFilter,
  Mesh,
  RGBAFormat,
  Vector3,
} from 'three'
import type { LocalModel } from './model'

const resolution = 80
const weights = [1, 4, 6, 4, 1] as const

function soften(input: Float32Array, horizontal: boolean) {
  const output = new Float32Array(input.length)
  for (let y = 2; y < resolution - 2; y++) {
    for (let x = 2; x < resolution - 2; x++) {
      const pixel = y * resolution + x
      let sum = 0
      for (let tap = 0; tap < weights.length; tap++) {
        const offset = (tap - 2) * (horizontal ? 1 : resolution)
        sum += input[pixel + offset]! * weights[tap]!
      }
      output[pixel] = sum / 16
    }
  }
  return output
}

function projectTriangle(
  a: Vector3,
  b: Vector3,
  c: Vector3,
  image: Float32Array,
) {
  const denominator = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
  if (Math.abs(denominator) < 0.00001) return
  const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)))
  const maxX = Math.min(resolution - 1, Math.ceil(Math.max(a.x, b.x, c.x)))
  const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)))
  const maxY = Math.min(resolution - 1, Math.ceil(Math.max(a.y, b.y, c.y)))

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const u =
        ((b.y - c.y) * (x + 0.5 - c.x) + (c.x - b.x) * (y + 0.5 - c.y)) /
        denominator
      const v =
        ((c.y - a.y) * (x + 0.5 - c.x) + (a.x - c.x) * (y + 0.5 - c.y)) /
        denominator
      const w = 1 - u - v
      if (Math.min(u, v, w) < 0) continue
      const height = Math.max(0, u * a.z + v * b.z + w * c.z)
      const pixel = y * resolution + x
      const opacity = 0.26 + 0.74 * Math.exp(-height * 3.25)
      image[pixel] = Math.max(opacity, image[pixel]!)
    }
  }
}

function contactMap(asset: LocalModel) {
  asset.root.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(asset.root)
  const center = bounds.getCenter(new Vector3())
  const footprint = bounds.getSize(new Vector3())
  const width = Math.max(0.1, footprint.x * 1.35)
  const depth = Math.max(0.1, footprint.z * 1.35)
  const image = new Float32Array(resolution ** 2)
  const vertex = new Vector3()
  const points = [new Vector3(), new Vector3(), new Vector3()] as const

  for (const object of asset.meshOwners.keys()) {
    if (!(object instanceof Mesh)) continue
    const positions = object.geometry.getAttribute('position')
    const indices = object.geometry.index
    if (!positions || !indices) continue
    for (let i = 0; i + 2 < indices.count; i += 3) {
      for (let corner = 0; corner < 3; corner++) {
        const index = indices.getX(i + corner)
        vertex
          .set(
            positions.getX(index),
            positions.getY(index),
            positions.getZ(index),
          )
          .applyMatrix4(object.matrixWorld)
        points[corner]!.set(
          ((vertex.x - center.x) / width + 0.5) * resolution,
          (0.5 - (vertex.z - center.z) / depth) * resolution,
          vertex.y - bounds.min.y,
        )
      }
      projectTriangle(...points, image)
    }
  }

  const close = soften(soften(image, true), false)
  const diffuse = soften(
    soften(soften(soften(close, true), false), true),
    false,
  )
  const pixels = new Uint8Array(resolution ** 2 * 4)
  for (let i = 0; i < image.length; i++) {
    pixels[i * 4 + 3] = Math.round(
      255 * (0.52 * close[i]! + 0.48 * diffuse[i]!),
    )
  }
  const texture = new DataTexture(pixels, resolution, resolution, RGBAFormat)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return { center, width, depth, height: bounds.min.y, texture }
}

export function GeometryContactShadow({
  asset,
  dark,
}: {
  asset: LocalModel
  dark: boolean
}) {
  const surface = useMemo(() => contactMap(asset), [asset])
  useEffect(() => () => surface.texture.dispose(), [surface])
  return (
    <mesh
      position={[surface.center.x, surface.height - 0.006, surface.center.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={() => null}
    >
      <planeGeometry args={[surface.width, surface.depth]} />
      <meshBasicMaterial
        map={surface.texture}
        opacity={dark ? 0.68 : 0.51}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}
