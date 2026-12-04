import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Mesh, type Texture } from 'three'
import roofSnowUrl from './assets/roof-snow.glb?url'
import { HOUSE } from './houseLayout'
import { joinPieces, type TimberPiece } from './joinery'

const halfWall = HOUSE.width / 2 + HOUSE.wallThickness
const slope = (HOUSE.ridgeHeight - HOUSE.eaveHeight) / halfWall
const halfSpan = halfWall + 0.49
const halfDepth = HOUSE.depth / 2 + HOUSE.wallThickness + 0.48

function roofJoinery() {
  const pitch = Math.atan(slope)
  const length = Math.hypot(halfSpan, slope * halfSpan)
  const baseY = HOUSE.ridgeHeight - (slope * halfSpan) / 2
  const parts: TimberPiece[] = []
  for (const side of [-1, 1]) {
    const tilt: [number, number, number] = [0, 0, -side * pitch]
    parts.push({
      size: [length + 0.08, 0.17, halfDepth * 2], at: [side * halfSpan / 2, baseY + 0.03, 0],
      tilt, color: '#805842', radius: 0.04,
    })
    for (const end of [-1, 1]) {
      parts.push({
        size: [length + 0.14, 0.23, 0.19], at: [side * halfSpan / 2, baseY - 0.06, end * halfDepth],
        tilt, color: '#aa744c', radius: 0.055,
      })
    }
    for (let i = 0; i < 13; i++) {
      const z = -halfDepth + 0.26 + i * (2 * halfDepth - 0.52) / 12
      const x = halfSpan - 0.34
      parts.push({
        size: [0.83, 0.18, 0.13], at: [side * x, HOUSE.ridgeHeight - slope * x - 0.095, z],
        tilt, color: '#805138', radius: 0.03,
      })
    }
  }
  const geometry = joinPieces(parts)
  const { position, normal, uv } = geometry.attributes
  // Grain runs along the rake. Measure across the slope for decking and across
  // the thickness for the fascia, so the exposed timber reads at the same scale as the walls.
  for (let i = 0; i < position.count; i++) {
    const run = Math.abs(position.getX(i))
    const across = Math.abs(normal.getZ(i)) > 0.65
      ? position.getY(i) + run * slope : position.getZ(i)
    uv.setXY(i, run * Math.hypot(1, slope), across)
  }
  return geometry
}

export function CabinRoof({ timber }: { timber: Texture }) {
  const { scene } = useGLTF(roofSnowUrl, false, false)
  const wood = useMemo(() => roofJoinery(), [])
  const snow = useMemo(() => {
    const instance = scene.clone(true)
    instance.traverse(object => {
      if (object instanceof Mesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
    return instance
  }, [scene])
  return (
    <group name="Snow-covered gable roof">
      <mesh geometry={wood} castShadow receiveShadow>
        <meshStandardMaterial vertexColors map={timber} bumpMap={timber} bumpScale={0.014} roughness={0.9} />
      </mesh>
      <primitive object={snow} dispose={null} />
    </group>
  )
}
