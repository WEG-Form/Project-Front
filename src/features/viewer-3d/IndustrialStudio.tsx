import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import {
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
} from 'three'

const panels = [
  {
    position: [-1.9, 5.4, 4.2],
    size: [4.6, 2.65],
    color: '#fff3e0',
    energy: 4.9,
  },
  {
    position: [4.0, 2.0, 4.5],
    size: [4.0, 5.0],
    color: '#d7e5ff',
    energy: 1.25,
  },
  {
    position: [-2.4, 4.1, -4.2],
    size: [4.6, 1.15],
    color: '#ecf4ff',
    energy: 5.2,
  },
  {
    position: [-6.0, 0.8, 0.7],
    size: [1.25, 4.6],
    color: '#fbfdff',
    energy: 3.1,
  },
  {
    position: [-5.0, -1.6, -4.4],
    size: [4.4, 3.5],
    color: '#e9eef3',
    energy: 2.25,
  },
] as const

export function IndustrialEnvironment({
  compact = false,
}: {
  compact?: boolean
}) {
  const { scene, gl, invalidate } = useThree()
  useEffect(() => {
    const studio = new Scene()
    studio.background = new Color('#313844')
    const lamps = panels.map(({ position, size, color, energy }) => {
      const panel = new Mesh(
        new PlaneGeometry(...size),
        new MeshBasicMaterial({
          color: new Color(color).multiplyScalar(energy),
          toneMapped: false,
        }),
      )
      panel.position.set(
        position[0],
        position[1],
        compact ? -position[2] : position[2],
      )
      panel.lookAt(0, 0, 0)
      studio.add(panel)
      return panel
    })
    const generator = new PMREMGenerator(gl)
    try {
      const target = generator.fromScene(studio, 0, 0.1, 30, { size: 128 })
      const previous = scene.environment
      const previousIntensity = scene.environmentIntensity
      scene.environment = target.texture
      scene.environmentIntensity = 0.95
      invalidate()
      return () => {
        scene.environment = previous
        scene.environmentIntensity = previousIntensity
        target.dispose()
      }
    } finally {
      for (const panel of lamps) {
        panel.material.dispose()
        panel.geometry.dispose()
      }
      generator.dispose()
    }
  }, [gl, scene, invalidate, compact])
  return null
}

export function IndustrialLights({
  dark,
  shadows,
  compact,
}: {
  dark: boolean
  shadows: boolean
  compact: boolean
}) {
  return (
    <>
      <hemisphereLight args={['#edf2fa', '#8b807a', dark ? 0.09 : 0.15]} />
      <directionalLight
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.9}
        shadow-camera-right={2.9}
        shadow-camera-top={2.9}
        shadow-camera-bottom={-2.9}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
        shadow-normalBias={0.008}
        shadow-bias={-0.0002}
        color="#fff1dc"
        position={compact ? [-3.2, 4.5, -4.8] : [-1.9, 5.4, 4.2]}
        intensity={compact ? 1.8 : 2.6}
      />
      <directionalLight
        color="#e9efff"
        position={[4.0, 2.0, 4.5]}
        intensity={0.48}
      />
      <directionalLight
        color="#e2edff"
        position={[-2.4, 4.1, compact ? 4.2 : -4.2]}
        intensity={compact ? 0.85 : 1.85}
      />
    </>
  )
}
