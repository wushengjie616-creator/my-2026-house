import { useLayoutEffect, useState } from 'react'
import { Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D } from 'three'
import { InteractiveObject } from '../../../interactions/InteractiveObject'
import { palette } from '../../palette'

interface FloorLampProps {
  model: Object3D
  position: [number, number, number]
}

export function FloorLamp({ model, position }: FloorLampProps) {
  const [lightOn, setLightOn] = useState(true)
  const socket = model.getObjectByName('BulbSocket')!

  // Keep the shade's glow independent from the brass and oak hover highlight.
  useLayoutEffect(() => {
    const surface = model.getObjectByName('LampShade')
    if (!(surface instanceof Mesh) || !(surface.material instanceof MeshStandardMaterial)) return
    const original = surface.material
    const fabric = new MeshBasicMaterial({
      map: original.map, side: original.side, color: lightOn ? '#fff2cf' : '#978b76',
    })
    surface.material = fabric
    return () => {
      surface.material = original
      fabric.dispose()
    }
  }, [model, lightOn])

  return (
    <group position={position}>
      <pointLight position={socket.position} color={palette.lampGlow} intensity={lightOn ? 16 : 0} distance={8} decay={2} />
      <InteractiveObject id="floor-lamp" label="Light" onInteract={() => setLightOn(on => !on)}>
        <primitive object={model} />
      </InteractiveObject>
    </group>
  )
}
