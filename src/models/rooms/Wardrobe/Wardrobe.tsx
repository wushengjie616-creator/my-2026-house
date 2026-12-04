import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Material, Mesh, MeshStandardMaterial, type Object3D } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { InteractiveObject } from '../../../interactions/InteractiveObject'
import wardrobeUrl from './Wardrobe.glb?url'

interface WardrobeProps {
  position?: [number, number, number]
}

// glTF stores the face of this Blender pane along local +Y. Reflector expects +Z.
function installMirror(glass: Mesh) {
  if (!(glass.material instanceof MeshStandardMaterial) || !glass.parent) return
  const geometry = glass.geometry.clone().rotateX(Math.PI / 2)
  const mirror = new Reflector(geometry, {
    color: glass.material.color.clone().multiplyScalar(0.62),
    textureWidth: 512,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.001,
  })
  mirror.position.copy(glass.position)
  mirror.quaternion.copy(glass.quaternion)
  mirror.rotateX(-Math.PI / 2)
  mirror.scale.copy(glass.scale)
  mirror.name = 'Wardrobe mirror reflection'
  glass.parent.add(mirror)
  glass.visible = false
  return () => {
    glass.visible = true
    mirror.removeFromParent()
    mirror.dispose()
    geometry.dispose()
  }
}

function prepareWardrobe(scene: Object3D) {
  const furniture = scene.clone(true)
  let glass: Mesh | undefined
  furniture.traverse(part => {
    if (part instanceof Mesh) {
      if (part.userData.surface === 'wardrobeMirror') glass = part
      part.castShadow = true
      part.receiveShadow = true
    }
  })
  const cabinet = furniture.children.find(part => part.userData.interactionId === 'wardrobe')
  if (!cabinet) throw new Error('Wardrobe.glb is missing the wardrobe interaction node')
  const pivot = cabinet.position.toArray()
  cabinet.removeFromParent()
  cabinet.position.set(0, 0, 0)

  // Hover changes emissive values. Keep shared oak on the bench and rail independent.
  const copies = new Map<Material, Material>()
  function forCabinet(source: Material) {
    let copy = copies.get(source)
    if (!copy) {
      copy = source.clone()
      copies.set(source, copy)
    }
    return copy
  }
  cabinet.traverse(part => {
    if (part instanceof Mesh) part.material = Array.isArray(part.material)
      ? part.material.map(forCabinet) : forCabinet(part.material)
  })
  return { furniture, cabinet, pivot, glass, copies }
}

export function Wardrobe({ position = [0, 0, 0] }: WardrobeProps) {
  const { scene } = useGLTF(wardrobeUrl)
  const { furniture, cabinet, pivot, glass, copies } = useMemo(() => prepareWardrobe(scene), [scene])
  useEffect(() => glass && installMirror(glass), [glass])

  useEffect(() => () => {
    for (const material of copies.values()) material.dispose()
  }, [copies])

  return (
    <group name="Wardrobe" position={position}>
      <primitive object={furniture} />
      <InteractiveObject id="wardrobe" position={pivot}>
        <primitive object={cabinet} />
      </InteractiveObject>
    </group>
  )
}
