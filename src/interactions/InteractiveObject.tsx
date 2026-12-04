import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import * as THREE from 'three'
import type { Group, Mesh, MeshStandardMaterial } from 'three'
import { useFrame } from '@react-three/fiber'
import { Html, useCursor } from '@react-three/drei'
import { useInteraction } from './interactionContext'
import { houseObjects, type HouseObjectId } from './houseObjects'
import { getHouseContent } from '../content/houseContent2026'

const HOVER_EMISSIVE = new THREE.Color('#6a4a26')
const HOVER_EMISSIVE_INTENSITY = 0.45
const HOVER_SCALE = 1.04
const SCALE_SPEED = 8

type ObjectAction =
  | { id: HouseObjectId; label?: never; onInteract?: never }
  | { id: string; label: string; onInteract: () => void }

type InteractiveObjectProps = ObjectAction & {
  position?: [number, number, number]
  children?: ReactNode
}

/**
 * 把任意一组几何体包装成「可交互对象」。
 * 统一提供：hover 光标变化 + 材质轻微发光 + 轻微放大 + 悬浮标签 + 点击回调。
 *
 * 内容入口使用稳定 ID，例如 <InteractiveObject id="computer">…</InteractiveObject>。
 * 落地灯等场景内开关可直接传入 label 和 onInteract。
 */
export function InteractiveObject({
  id,
  label,
  onInteract,
  position,
  children,
}: InteractiveObjectProps) {
  const groupRef = useRef<Group>(null)
  const [hovered, setHovered] = useState(false)
  const [labelY, setLabelY] = useState(1.5)
  const { canExplore, select, openPanel } = useInteraction()
  const originals = useRef(
    new Map<MeshStandardMaterial, { emissive: THREE.Color; intensity: number }>(),
  )

  useCursor(canExplore && hovered)

  const setTint = (on: boolean) => {
    const group = groupRef.current
    if (!group) return
    group.traverse((object) => {
      if (!(object as Mesh).isMesh) return
      const mesh = object as Mesh
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const material of materials) {
        if (!(material instanceof THREE.MeshStandardMaterial)) continue
        if (on) {
          if (!originals.current.has(material)) {
            originals.current.set(material, {
              emissive: material.emissive.clone(),
              intensity: material.emissiveIntensity,
            })
            material.emissive.copy(HOVER_EMISSIVE)
            material.emissiveIntensity = HOVER_EMISSIVE_INTENSITY
          }
        } else {
          const original = originals.current.get(material)
          if (original) {
            material.emissive.copy(original.emissive)
            material.emissiveIntensity = original.intensity
            originals.current.delete(material)
          }
        }
      }
    })
  }

  useFrame((_, delta) => {
    const group = groupRef.current
    if (!group) return
    const target = hovered ? HOVER_SCALE : 1
    const next = THREE.MathUtils.damp(group.scale.x, target, SCALE_SPEED, delta)
    group.scale.setScalar(next)
  })

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(event) => {
        if (!canExplore) return
        event.stopPropagation()
        setHovered(true)
        setTint(true)
        const group = groupRef.current
        if (group) {
          const box = new THREE.Box3().setFromObject(group)
          setLabelY(box.getSize(new THREE.Vector3()).y + 0.25)
        }
      }}
      onPointerOut={() => {
        setHovered(false)
        setTint(false)
      }}
      onClick={(event) => {
        if (!canExplore || event.delta > 4) return
        event.stopPropagation()
        if (onInteract) {
          onInteract()
          return
        }
        const object = houseObjects[id]
        if ('panel' in object) openPanel(object.panel)
        else select(getHouseContent(id))
      }}
    >
      {children}
      {canExplore && hovered && (
        <Html
          position={[0, labelY, 0]}
          center
          zIndexRange={[30, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <span className="interact-tooltip__label">{onInteract ? label : houseObjects[id].label}</span>
        </Html>
      )}
    </group>
  )
}
