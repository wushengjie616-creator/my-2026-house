import { useEffect, useMemo } from 'react'
import { Staircase } from '../rooms/Attic/Attic'
import { Bedroom } from '../rooms/Bedroom/Bedroom'
import { LivingRoom } from '../rooms/LivingRoom/LivingRoom'
import { Study } from '../rooms/Study/Study'
import { Wardrobe } from '../rooms/Wardrobe/Wardrobe'
import { Kitchen } from '../rooms/Kitchen/Kitchen'
import { CabinShell } from './CabinShell'
import { HOUSE, PARTITIONS, ROOMS } from './houseLayout'
import { makeTimberTexture } from './timber'

interface HouseProps {
  atticLit: boolean
  onStairClick?: () => void
  doorOpen: boolean
  onDoorClick: () => void
}

export function House({ doorOpen, onDoorClick, atticLit, onStairClick }: HouseProps) {
  const floorboards = useMemo(() => {
    const map = makeTimberTexture()
    map.repeat.set(2, 3)
    return map
  }, [])
  useEffect(() => () => floorboards.dispose(), [floorboards])

  return (
    <group name="cabin" onPointerOver={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
      <CabinShell doorOpen={doorOpen} onDoorClick={onDoorClick} atticLit={atticLit} />
      <Staircase onUse={onStairClick} />
      <mesh name="cabin-floor" position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[HOUSE.width, 0.4, HOUSE.depth]} />
        <meshStandardMaterial map={floorboards} color="#dcbb92" roughness={0.84} />
      </mesh>
      <group name="partitions">
        {PARTITIONS.map(({ x, z, width, depth }) => (
          <group key={x + '/' + z} position={[x, 0, z]}>
            <mesh position-y={HOUSE.dividerHeight / 2} castShadow receiveShadow>
              <boxGeometry args={[width, HOUSE.dividerHeight, depth]} />
              <meshStandardMaterial color="#ecd3aa" roughness={0.94} />
            </mesh>
            <mesh position-y={HOUSE.dividerHeight - 0.04} receiveShadow>
              <boxGeometry args={[width + 0.012, 0.08, depth + 0.012]} />
              <meshStandardMaterial color="#ad7950" roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>
      <group name="room-furnishings">
        <Bedroom position={ROOMS.bedroom.center} />
        <Study position={ROOMS.study.center} />
        <Kitchen position={ROOMS.kitchen.center} />
        <Wardrobe position={ROOMS.wardrobe.center} />
        <LivingRoom position={ROOMS.livingRoom.center} />
      </group>
    </group>
  )
}
