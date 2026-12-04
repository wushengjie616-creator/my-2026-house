import { useMemo } from 'react'
import { ExtrudeGeometry, Path, Shape, type Texture } from 'three'
import { ATTIC } from './atticLayout'
import { HOUSE } from './houseLayout'

function floorWithStairwell() {
  const x = HOUSE.width / 2, z = HOUSE.depth / 2
  const outline = new Shape()
  outline.moveTo(-x, -z)
  outline.lineTo(x, -z)
  outline.lineTo(x, z)
  outline.lineTo(-x, z)
  outline.closePath()

  const { left, right, back, front } = ATTIC.opening
  const opening = new Path()
  opening.moveTo(left, back)
  opening.lineTo(left, front)
  opening.lineTo(right, front)
  opening.lineTo(right, back)
  opening.closePath()
  outline.holes.push(opening)
  const slab = new ExtrudeGeometry(outline, { depth: HOUSE.atticFloorThickness, bevelEnabled: false })
  return slab.rotateX(Math.PI / 2)
}

export function AtticFloor({ timber }: { timber: Texture }) {
  const geometry = useMemo(() => floorWithStairwell(), [])
  return (
    <mesh name="Attic floor" position-y={ATTIC.floorY} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color="#cfa77d" map={timber} bumpMap={timber} bumpScale={0.014} roughness={0.86} />
    </mesh>
  )
}
