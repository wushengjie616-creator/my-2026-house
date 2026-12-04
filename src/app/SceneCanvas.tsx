import { Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping } from 'three'
import { World, type WorldProps } from '../scene/World'

function SceneReady({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

export function SceneCanvas({ onReady, ...scene }: WorldProps & { onReady: () => void }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [5, 4.6, 26], fov: 40, near: 0.04, far: 160 }}
      gl={{ antialias: true, toneMapping: ACESFilmicToneMapping }}
      style={{ position: 'fixed', inset: 0, touchAction: 'none' }}
    >
      <Suspense fallback={null}>
        <World {...scene} />
        <SceneReady onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
