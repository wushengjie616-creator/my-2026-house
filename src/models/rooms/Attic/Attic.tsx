import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Mesh } from 'three'
import atticUrl from './Attic.glb?url'

function useAtticPart(name: 'Loft' | 'Staircase') {
  const { scene } = useGLTF(atticUrl, false, false)
  return useMemo(() => {
    const source = scene.getObjectByName(name)
    if (!source) throw new Error(`Attic.glb is missing ${name}`)
    const model = source.clone(true)
    model.traverse(part => {
      if (part instanceof Mesh) {
        part.castShadow = true
        part.receiveShadow = true
      }
    })
    return model
  }, [name, scene])
}

export function Loft({ lit }: { lit: boolean }) {
  const model = useAtticPart('Loft')
  return (
    <group>
      <primitive object={model} dispose={null} />
      {lit && <pointLight position={[0, 6.6, -2.85]} color="#ffcc91" intensity={24} distance={7.4} decay={2} />}
    </group>
  )
}

export function Staircase({ onUse }: { onUse?: () => void }) {
  const model = useAtticPart('Staircase')
  return (
    <group name="Attic stair access" onClick={event => {
      if (!onUse || event.delta > 4) return
      event.stopPropagation()
      onUse()
    }}>
      <primitive object={model} dispose={null} />
    </group>
  )
}
