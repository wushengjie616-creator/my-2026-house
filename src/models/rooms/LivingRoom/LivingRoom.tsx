import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Material, Mesh, Object3D } from 'three'
import { InteractiveObject } from '../../../interactions/InteractiveObject'
import { FloorLamp } from './FloorLamp'
import roomUrl from './LivingRoom.glb?url'

interface LivingRoomProps {
  position?: [number, number, number]
}

function prepareFurniture(source: Object3D) {
  const model = source.clone(true)
  const id = source.userData.interactionId
  const position = model.position.toArray()
  // InteractiveObject scales around the furniture pivot and places its label above it.
  if (id) model.position.set(0, 0, 0)
  const materials = new Map<Material, Material>()
  function forHover(material: Material) {
    let copy = materials.get(material)
    if (!copy) {
      copy = material.clone()
      materials.set(material, copy)
    }
    return copy
  }
  model.traverse(part => {
    if (!(part instanceof Mesh)) return
    part.castShadow = true
    part.receiveShadow = true
    if (id) part.material = Array.isArray(part.material)
      ? part.material.map(forHover)
      : forHover(part.material)
  })
  return { model, id, position, materials }
}

export function LivingRoom({ position = [0, 0, 0] }: LivingRoomProps) {
  const { scene } = useGLTF(roomUrl, false, false)
  const furniture = useMemo(() => scene.children.map(prepareFurniture), [scene])
  useEffect(() => () => {
    for (const item of furniture) {
      for (const material of item.materials.values()) material.dispose()
    }
  }, [furniture])

  return (
    <group position={position} name="LivingRoom">
      {furniture.map(({ model, id, position: pivot }) => {
        if (id === 'floor-lamp') return <FloorLamp key={id} model={model} position={pivot} />
        if (id === 'tv' || id === 'travel') return (
          <InteractiveObject key={id} id={id} position={pivot}>
            <primitive object={model} />
          </InteractiveObject>
        )
        return <primitive key={model.name} object={model} />
      })}
    </group>
  )
}
