import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useLayoutEffect, useRef } from 'react'
import type { ComponentRef, RefObject } from 'react'
import { MathUtils, MOUSE, PerspectiveCamera, TOUCH, Vector3 } from 'three'
import type { Box3 } from 'three'
import type {
  CameraCommand,
  Coordinates,
  LocalModel,
  NavigationMode,
} from './model'
import { visibleBounds } from './sceneAppearance'
import { setDisplayPose } from './localModel'

const minDistance = 0.2
const maxDistance = 60
const fitMargin = 1.25
const studioMargin = 1.13
const orbitMouse = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }
const panMouse = { ...orbitMouse, LEFT: MOUSE.PAN }
const orbitTouch = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }
const panTouch = { ...orbitTouch, ONE: TOUCH.PAN }

const views = {
  front: [0, 0, 1],
  side: [1, 0, 0],
  top: [0, 1, 0.00001],
  isometric: [1, 1, 1],
} satisfies Record<string, Coordinates>

function fitBounds(
  camera: PerspectiveCamera,
  orbit: ComponentRef<typeof OrbitControls>,
  bounds: Box3,
  direction: Vector3,
  defaultDistance = 0,
  margin = fitMargin,
) {
  if (bounds.isEmpty() || !Number.isFinite(camera.aspect) || camera.aspect <= 0)
    return
  const center = bounds.getCenter(new Vector3())
  const backward = direction.normalize()
  const right = new Vector3().crossVectors(camera.up, backward).normalize()
  if (!right.lengthSq()) right.set(1, 0, 0)
  const up = new Vector3().crossVectors(backward, right)
  const halfHeight = Math.tan(MathUtils.degToRad(camera.fov / 2))
  const halfWidth = halfHeight * camera.aspect
  const offset = new Vector3()
  let distance = defaultDistance
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        offset.set(x, y, z).sub(center)
        const depth = offset.dot(backward)
        const width = Math.abs(offset.dot(right)) / halfWidth
        const height = Math.abs(offset.dot(up)) / halfHeight
        distance = Math.max(distance, depth + margin * Math.max(width, height))
      }
    }
  }
  orbit.target.copy(center)
  camera.position
    .copy(center)
    .addScaledVector(
      backward,
      MathUtils.clamp(distance, minDistance, maxDistance),
    )
}

type Props = {
  asset: LocalModel
  command: CameraCommand | null
  hidden: ReadonlySet<string>
  isolated: string | null
  position: Coordinates
  explosion: number
  pose: RefObject<number>
  navigation: NavigationMode
}

export default function ViewerCamera({
  asset,
  command,
  hidden,
  isolated,
  position,
  explosion,
  pose,
  navigation,
}: Props) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const previousPose = useRef<{ position: Vector3; target: Vector3 } | null>(
    null,
  )
  const lastExplosion = useRef(0)
  const lastIsolation = useRef<string | null>(null)
  const lastSequence = useRef<number | null>(null)
  const adjusted = useRef(false)
  const lastSize = useRef<{ width: number; height: number } | null>(null)
  const framing = useRef<{
    fromLevel: number
    toLevel: number
    fromPosition: Vector3
    toPosition: Vector3
    fromTarget: Vector3
    toTarget: Vector3
  } | null>(null)
  const { camera, invalidate, size } = useThree()
  const markAdjusted = useCallback(() => {
    adjusted.current = true
    framing.current = null
  }, [])

  useFrame(() => {
    const orbit = controls.current
    const transition = framing.current
    if (!orbit || !transition) return
    const progress = MathUtils.clamp(
      (pose.current - transition.fromLevel) /
        (transition.toLevel - transition.fromLevel),
      0,
      1,
    )
    camera.position.lerpVectors(
      transition.fromPosition,
      transition.toPosition,
      progress,
    )
    orbit.target.lerpVectors(
      transition.fromTarget,
      transition.toTarget,
      progress,
    )
    orbit.update()
    if (progress === 1) framing.current = null
  })

  useLayoutEffect(() => {
    const orbit = controls.current
    if (!orbit || !(camera instanceof PerspectiveCamera)) return
    const defaultDirection = new Vector3(...position)
    const currentDirection = camera.position.clone().sub(orbit.target)

    const sizeChanged =
      size.width !== lastSize.current?.width ||
      size.height !== lastSize.current?.height
    const poseChanged = explosion !== lastExplosion.current
    const initialFraming = {
      distance: asset.cad || asset.educational ? 0 : defaultDirection.length(),
      margin: asset.industrialQuality === 'balanced' ? studioMargin : fitMargin,
    }

    const fit = (
      direction: Vector3,
      {
        distance,
        margin,
        targetId,
      }: {
        distance?: number
        margin?: number
        targetId?: string
      } = {},
    ) => {
      const current = pose.current
      if (current !== explosion) setDisplayPose(asset, explosion)
      const bounds = visibleBounds(asset, hidden, isolated, targetId)
      if (current !== explosion) setDisplayPose(asset, current)
      fitBounds(camera, orbit, bounds, direction, distance, margin)
    }

    if (isolated !== lastIsolation.current) {
      framing.current = null
      if (isolated) {
        if (!previousPose.current) {
          previousPose.current = {
            position: camera.position.clone(),
            target: orbit.target.clone(),
          }
          fit(currentDirection)
        }
      } else if (previousPose.current) {
        camera.position.copy(previousPose.current.position)
        orbit.target.copy(previousPose.current.target)
        previousPose.current = null
        if (poseChanged) fit(camera.position.clone().sub(orbit.target))
      }
      adjusted.current = true
      lastIsolation.current = isolated
    } else if (command && command.sequence !== lastSequence.current) {
      framing.current = null
      lastSequence.current = command.sequence
      adjusted.current = true
      const { action } = command
      if (action === 'zoomIn' || action === 'zoomOut') {
        if (!asset.capabilities.zoom) return
        const distance =
          currentDirection.length() * (action === 'zoomIn' ? 0.82 : 1.22)
        camera.position
          .copy(orbit.target)
          .add(
            currentDirection.setLength(
              MathUtils.clamp(distance, minDistance, maxDistance),
            ),
          )
      } else if (action === 'reset') {
        fit(defaultDirection, isolated ? undefined : initialFraming)
        adjusted.current = Boolean(isolated)
      } else {
        const direction =
          action === 'fit' ? currentDirection : new Vector3(...views[action])
        fit(direction, { targetId: command.targetId })
      }
    } else if (poseChanged) {
      const fromLevel = pose.current
      const fromPosition = camera.position.clone()
      const fromTarget = orbit.target.clone()
      fit(currentDirection)
      framing.current = null
      if (
        fromLevel !== explosion &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        framing.current = {
          fromLevel,
          toLevel: explosion,
          fromPosition,
          fromTarget,
          toPosition: camera.position.clone(),
          toTarget: orbit.target.clone(),
        }
        camera.position.copy(fromPosition)
        orbit.target.copy(fromTarget)
      }
    } else if (sizeChanged && (!adjusted.current || explosion > 0)) {
      framing.current = null
      fit(
        adjusted.current ? currentDirection : defaultDirection,
        explosion ? undefined : initialFraming,
      )
    }
    lastExplosion.current = explosion
    lastSize.current = size
    orbit.update()
    invalidate()
  }, [
    asset,
    camera,
    command,
    explosion,
    hidden,
    invalidate,
    isolated,
    pose,
    position,
    size,
  ])

  return (
    <OrbitControls
      ref={controls}
      minDistance={minDistance}
      maxDistance={maxDistance}
      enableDamping={false}
      mouseButtons={navigation === 'pan' ? panMouse : orbitMouse}
      touches={navigation === 'pan' ? panTouch : orbitTouch}
      enableRotate={asset.capabilities.rotation}
      enableZoom={asset.capabilities.zoom}
      onStart={markAdjusted}
    />
  )
}
