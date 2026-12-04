import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Material, Mesh, PointLight } from 'three'
import { InteractiveObject } from '../../../interactions/InteractiveObject'
import roomUrl from './Bedroom.glb?url'

interface BedroomProps {
  position?: [number, number, number]
}

export function Bedroom({ position = [0, 0, 0] }: BedroomProps) {
  const { scene } = useGLTF(roomUrl)
  const { furnishings, phone, pivot, phoneMaterials } = useMemo(() => {
    const furnishings = scene.clone(true)
    furnishings.traverse(part => {
      if (part instanceof Mesh) {
        part.castShadow = true
        part.receiveShadow = true
      }
    })
    const phone = furnishings.children.find(part => part.userData.interactionId === 'phone')
    if (!phone) throw new Error('Bedroom.glb is missing the phone interaction node')
    // The exporter keeps the phone as a room-local root. Hover scales around its stand.
    const pivot = phone.position.toArray()
    phone.removeFromParent()
    phone.position.set(0, 0, 0)
    // The stand and the furniture share oak in the GLB. Tint only the handheld assembly.
    const phoneMaterials = new Map<Material, Material>()
    function ownMaterial(material: Material) {
      const copy = phoneMaterials.get(material) ?? material.clone()
      phoneMaterials.set(material, copy)
      return copy
    }
    phone.traverse(part => {
      if (part instanceof Mesh) part.material = Array.isArray(part.material)
        ? part.material.map(ownMaterial)
        : ownMaterial(part.material)
    })
    const socket = furnishings.getObjectByName('Bedside_glow')
    if (socket) socket.add(new PointLight('#ffda9f', 5.2, 5, 2))
    return { furnishings, phone, pivot, phoneMaterials }
  }, [scene])

  useEffect(() => () => {
    for (const material of phoneMaterials.values()) material.dispose()
  }, [phoneMaterials])

  return (
    <group name="Bedroom" position={position} dispose={null}>
      <primitive object={furnishings} />
      <InteractiveObject id="phone" position={pivot}>
        <primitive object={phone} />
      </InteractiveObject>
    </group>
  )
}
