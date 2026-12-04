import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Material, Mesh, Object3D } from 'three'
import { InteractiveObject } from '../../../interactions/InteractiveObject'
import studyUrl from './Study.glb?url'

type StudyId = 'computer' | 'study-journal' | 'work-badge' | 'bookshelf'

function isStudyId(value: unknown): value is StudyId {
  return value === 'computer' || value === 'study-journal' || value === 'work-badge' || value === 'bookshelf'
}

function preparePiece(source: Object3D) {
  const object = source.clone(true)
  const value: unknown = object.userData.interactionId
  const id = isStudyId(value) ? value : undefined
  const pivot = object.position.toArray()
  const materials = new Map<Material, Material>()
  function hoverMaterial(sourceMaterial: Material) {
    let material = materials.get(sourceMaterial)
    if (!material) {
      material = sourceMaterial.clone()
      materials.set(sourceMaterial, material)
    }
    return material
  }
  if (id) object.position.set(0, 0, 0)
  object.traverse(part => {
    if (!(part instanceof Mesh)) return
    part.castShadow = true
    part.receiveShadow = true
    // Hover changes emissive values. Isolate the finishes shared with other furniture.
    if (id) part.material = Array.isArray(part.material)
      ? part.material.map(hoverMaterial)
      : hoverMaterial(part.material)
  })
  return { object, pivot, id, materials }
}

export function Study({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  const { scene } = useGLTF(studyUrl, false, false)
  const furniture = useMemo(() => scene.children.map(preparePiece), [scene])
  useEffect(() => () => {
    for (const piece of furniture) {
      for (const material of piece.materials.values()) material.dispose()
    }
  }, [furniture])

  return (
    <group name="Study" position={position}>
      {furniture.map(({ object, pivot, id }) => id ? (
        <InteractiveObject key={id} id={id} position={pivot}>
          <primitive object={object} />
        </InteractiveObject>
      ) : <primitive key={object.name} object={object} />)}
    </group>
  )
}
