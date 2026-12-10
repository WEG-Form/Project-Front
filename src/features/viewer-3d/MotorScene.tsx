import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  Fragment,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react'
import {
  ACESFilmicToneMapping,
  AgXToneMapping,
  SRGBColorSpace,
  Box3,
  Group,
  Raycaster,
  Vector2,
  PMREMGenerator,
  Vector3,
} from 'three'
import type { RefObject } from 'react'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { setDisplayPose } from './localModel'
import type { CameraCommand, LocalModel, NavigationMode } from './model'
import {
  applyComponentVisibility,
  isComponentShown,
  createComponentAppearance,
} from './sceneAppearance'
import ViewerCamera from './ViewerCamera'
import { IndustrialEnvironment, IndustrialLights } from './IndustrialStudio'
import { GeometryContactShadow } from './GeometryContactShadow'

const localCamera: [number, number, number] = [6.8, 4.1, 9.5]
const catalogCamera: [number, number, number] = [-7.1, 4.1, 9.3]
const compactW22Camera: [number, number, number] = [-7.1, 4.1, -9.3]
const cameraFrustum = { fov: 25, near: 0.02, far: 100 }
const emptyComponents = new Set<string>()

type SceneProps = {
  frozen?: boolean
  asset: LocalModel
  selected: string | null
  theme: 'light' | 'dark'
  command: CameraCommand | null
  navigation: NavigationMode
  explosion: number
  hidden: ReadonlySet<string>
  isolated: string | null
  transparent: ReadonlySet<string>
  onSelect: (id: string | null) => void
  onReady: () => void
  onFailure: () => void
}

function Motor({
  asset,
  selected,
  explosion,
  hidden,
  isolated,
  transparent,
  onSelect,
  onReady,
  onFailure,
  pose,
}: Omit<SceneProps, 'theme' | 'command' | 'navigation'> & {
  pose: RefObject<number>
}) {
  const { gl, invalidate } = useThree()
  const animation = useRef({ from: 0, target: 0, elapsed: 0, duration: 0 })
  const appearance = useMemo(() => createComponentAppearance(asset), [asset])
  const visibleSelection =
    selected && isComponentShown(selected, hidden, isolated) ? selected : null

  useEffect(() => {
    const canvas = gl.domElement
    function handleContextLost(event: Event) {
      event.preventDefault()
      onFailure()
    }
    canvas.addEventListener('webglcontextlost', handleContextLost)
    onReady()
    return () =>
      canvas.removeEventListener('webglcontextlost', handleContextLost)
  }, [gl, onFailure, onReady])

  useLayoutEffect(() => () => appearance.dispose(), [appearance])

  useLayoutEffect(() => {
    const restore = applyComponentVisibility(asset, hidden, isolated)
    invalidate()
    return restore
  }, [asset, hidden, invalidate, isolated])

  useLayoutEffect(() => {
    appearance.update(
      asset.capabilities.componentSelection ? visibleSelection : null,
      transparent,
      isolated,
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    )
    invalidate()
  }, [appearance, asset, invalidate, isolated, visibleSelection, transparent])

  useLayoutEffect(() => () => setDisplayPose(asset, 0), [asset])

  useLayoutEffect(() => {
    const state = animation.current
    state.from = pose.current
    state.target = explosion
    state.elapsed = 0
    state.duration = window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
      ? 0
      : 0.12 + 1.13 * Math.abs(explosion - state.from)
    invalidate()
  }, [explosion, invalidate, pose])

  useFrame((_, delta) => {
    if (appearance.animating && appearance.advance(Math.min(delta, 1 / 30)))
      invalidate()
    const state = animation.current
    if (pose.current === state.target) return
    // The clock also includes time spent idle between demand-driven frames.
    state.elapsed += Math.min(delta, state.elapsed ? 0.1 : 1 / 60)
    const progress = state.duration
      ? Math.min(state.elapsed / state.duration, 1)
      : 1
    const eased = progress ** 3 * (10 + progress * (6 * progress - 15))
    pose.current =
      progress === 1
        ? state.target
        : state.from + eased * (state.target - state.from)
    setDisplayPose(asset, pose.current)
    if (progress < 1) invalidate()
  }, -1)

  return (
    <>
      <primitive object={asset.root} />
      {(asset.capabilities.componentSelection ||
        asset.capabilities.assemblySelection) && (
        <ComponentPicking
          asset={asset}
          selected={visibleSelection}
          isolated={isolated}
          hidden={hidden}
          transparent={transparent}
          onSelect={onSelect}
        />
      )}
    </>
  )
}

function ComponentPicking({
  asset,
  selected,
  isolated,
  hidden,
  transparent,
  onSelect,
}: Pick<
  SceneProps,
  'asset' | 'selected' | 'isolated' | 'hidden' | 'transparent' | 'onSelect'
>) {
  const { gl, camera } = useThree()
  const picker = useMemo(
    () => ({
      ray: new Raycaster(),
      point: new Vector2(),
      meshes: [...asset.meshOwners.keys()],
    }),
    [asset],
  )

  const selectAt = useEffectEvent((x: number, y: number) => {
    const bounds = gl.domElement.getBoundingClientRect()
    const u = (x - bounds.left) / bounds.width
    const v = (y - bounds.top) / bounds.height
    if (u < 0 || u > 1 || v < 0 || v > 1) return
    picker.point.set(u * 2 - 1, 1 - v * 2)
    picker.ray.layers.mask = camera.layers.mask
    picker.ray.setFromCamera(picker.point, camera)
    let enclosure: string | null = null
    let component: string | null = null
    for (const hit of picker.ray.intersectObjects(picker.meshes, false)) {
      const id = asset.meshOwners.get(hit.object)
      if (!id || !isComponentShown(id, hidden, isolated)) continue
      // In contextual mode the selected part renders in front of ghosted
      // geometry at this pixel, so give its ray hit the same priority.
      if (id === selected) {
        onSelect(id)
        return
      }
      const passThrough =
        !isolated &&
        (transparent.has(id) ||
          (asset.educational && selected && id === 'housing'))
      if (passThrough) enclosure ??= id
      else if (selected && asset.capabilities.componentSelection)
        component ??= id
      else {
        onSelect(id)
        return
      }
    }
    onSelect(component ?? enclosure)
  })

  useEffect(() => {
    const canvas = gl.domElement
    let tap: { id: number; x: number; y: number } | null = null
    const pointers = new Set<number>()

    function down(event: PointerEvent) {
      pointers.add(event.pointerId)
      tap =
        pointers.size === 1 && event.isPrimary && event.button === 0
          ? { id: event.pointerId, x: event.clientX, y: event.clientY }
          : null
    }

    function move(event: PointerEvent) {
      if (
        tap?.id === event.pointerId &&
        Math.hypot(tap.x - event.clientX, tap.y - event.clientY) > 5
      )
        tap = null
    }

    function end(event: PointerEvent) {
      pointers.delete(event.pointerId)
      if (tap?.id !== event.pointerId) return
      tap = null
    }

    function up(event: PointerEvent) {
      move(event)
      const clicked = tap?.id === event.pointerId
      end(event)
      if (clicked) selectAt(event.clientX, event.clientY)
    }

    function reset() {
      pointers.clear()
      tap = null
    }

    canvas.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', end)
    window.addEventListener('blur', reset)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('blur', reset)
    }
  }, [gl])

  return null
}

function StudioEnvironment() {
  const { gl, scene, invalidate } = useThree()
  useEffect(() => {
    const room = new RoomEnvironment()
    const generator = new PMREMGenerator(gl)
    try {
      const target = generator.fromScene(room, 0.04)
      scene.environment = target.texture
      scene.environmentIntensity = 0.82
      invalidate()
      return () => {
        scene.environment = null
        target.dispose()
      }
    } finally {
      room.dispose()
      generator.dispose()
    }
  }, [gl, invalidate, scene])
  return null
}

const shadowVertex = /* glsl */ `
  varying vec2 shadowUv;
  void main() {
    shadowUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const shadowFragment = /* glsl */ `
  varying vec2 shadowUv;
  void main() {
    float edge = 1.0 - smoothstep(0.1, 1.0, length(2.0 * shadowUv - 1.0));
    gl_FragColor = vec4(0.02, 0.03, 0.05, 0.30 * edge * edge);
  }
`

function AssemblyShadow({ asset }: { asset: LocalModel }) {
  const floor = useMemo(() => {
    const bounds = new Box3().setFromObject(asset.root)
    return {
      center: bounds.getCenter(new Vector3()),
      width: bounds.max.x - bounds.min.x,
      depth: bounds.max.z - bounds.min.z,
      height: bounds.min.y,
    }
  }, [asset])
  return (
    <mesh
      position={[floor.center.x, floor.height - 0.01, floor.center.z]}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={() => null}
    >
      <planeGeometry args={[floor.width * 1.65, floor.depth * 1.65]} />
      <shaderMaterial
        vertexShader={shadowVertex}
        fragmentShader={shadowFragment}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}

function MotorShadow({
  asset,
  dark,
  pose,
  enabled,
}: {
  asset: LocalModel
  dark: boolean
  pose: RefObject<number>
  enabled: boolean
}) {
  const shadow = useRef<Group>(null)
  useFrame(() => {
    if (shadow.current) shadow.current.visible = enabled && pose.current === 0
  })
  return (
    <group ref={shadow}>
      {asset.industrialQuality === 'balanced' ? (
        <GeometryContactShadow asset={asset} dark={dark} />
      ) : (
        <AssemblyShadow asset={asset} />
      )}
    </group>
  )
}

export default function MotorScene({
  frozen = false,
  theme,
  command,
  navigation,
  explosion,
  hidden,
  isolated,
  transparent,
  ...props
}: SceneProps) {
  const cad = Boolean(props.asset.cad || props.asset.educational)
  const quality = props.asset.industrialQuality
  const compactW22 =
    props.asset.educational?.id === 'w22-educational' &&
    ['4', '5'].includes(props.asset.educational.revision)
  const position = compactW22
    ? compactW22Camera
    : cad
      ? catalogCamera
      : localCamera
  const { capabilities } = props.asset
  const pose = useRef(0)
  const level = capabilities.explodedView ? explosion : 0
  const effectiveHidden = capabilities.visibility ? hidden : emptyComponents
  const effectiveIsolation = capabilities.isolation ? isolated : null
  const assemblyShadows =
    Boolean(props.asset.educational) && quality === 'balanced'
  return (
    <Canvas
      shadows={assemblyShadows}
      camera={{ position, ...cameraFrustum }}
      dpr={[1, quality === 'performance' ? 1.2 : 1.5]}
      frameloop={frozen ? 'never' : 'demand'}
      gl={{
        alpha: true,
        antialias: true,
        stencil: capabilities.componentSelection,
        toneMapping: quality ? AgXToneMapping : ACESFilmicToneMapping,
        outputColorSpace: SRGBColorSpace,
        toneMappingExposure: quality ? 1.12 : 1,
      }}
      style={{ touchAction: 'none' }}
    >
      {quality ? (
        <>
          <IndustrialLights
            dark={theme === 'dark'}
            compact={compactW22}
            shadows={
              assemblyShadows &&
              !props.selected &&
              !transparent.size &&
              !effectiveIsolation &&
              !level
            }
          />
          <IndustrialEnvironment compact={compactW22} />
        </>
      ) : (
        <>
          <ambientLight
            intensity={
              cad
                ? theme === 'dark'
                  ? 0.22
                  : 0.36
                : theme === 'dark'
                  ? 1.34
                  : 1.52
            }
          />
          <hemisphereLight
            args={
              cad ? ['#e9f2ff', '#7b7d80', 0.38] : ['#dcefff', '#55728f', 1.12]
            }
          />
          <directionalLight
            color="#edf7ff"
            position={cad ? [-3, 5, 7] : [4, 6, 7]}
            intensity={cad ? 1.8 : 2.8}
          />
          <directionalLight
            color={cad ? '#e4e8ed' : '#93c7ff'}
            position={[-4, 3, -5]}
            intensity={cad ? 1.28 : 2.55}
          />
          {cad && <StudioEnvironment />}
        </>
      )}
      {cad && (
        <MotorShadow
          asset={props.asset}
          dark={theme === 'dark'}
          pose={pose}
          enabled={!effectiveIsolation && !effectiveHidden.size}
        />
      )}
      <Fragment key={props.asset.root.uuid}>
        <Motor
          {...props}
          explosion={level}
          pose={pose}
          hidden={effectiveHidden}
          isolated={effectiveIsolation}
          transparent={
            capabilities.transparency ? transparent : emptyComponents
          }
        />
        <ViewerCamera
          asset={props.asset}
          command={command}
          navigation={navigation}
          explosion={level}
          pose={pose}
          hidden={effectiveHidden}
          isolated={effectiveIsolation}
          position={position}
        />
      </Fragment>
    </Canvas>
  )
}
