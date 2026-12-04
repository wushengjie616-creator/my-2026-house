import { useEffect, useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import { makeSnowDetail } from './snowDetail'
import { FRONT_Z, makeSnowGeometry, WINDOW_X } from './snowTerrain'

export function Snowfield() {
  const surface = useMemo(() => makeSnowGeometry(), [])
  const detail = useMemo(() => makeSnowDetail(), [])
  useEffect(() => () => {
    surface.dispose()
    detail.map.dispose()
    detail.normalMap.dispose()
  }, [surface, detail])
  return (
    <group>
      <mesh receiveShadow name="Snowfield">
        <primitive object={surface} attach="geometry" />
        <meshStandardMaterial vertexColors roughness={0.84} map={detail.map} normalMap={detail.normalMap} />
      </mesh>

      {/* The upper tread meets the doorway. Each lower tread extends towards +Z. */}
      {[{ z: FRONT_Z + 0.24, width: 2.16, top: -0.04 }, { z: FRONT_Z + 0.71, width: 2.38, top: -0.17 }].map((step) => (
        <group key={step.z} position={[0, 0, step.z]}>
          <mesh position={[0, (step.top - 0.4) / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[step.width, step.top + 0.4, 0.53]} />
            <meshStandardMaterial color="#674633" roughness={0.95} />
          </mesh>
          <RoundedBox position={[0, step.top + 0.005, 0.019]} args={[step.width, 0.05, 0.5]}
            radius={0.022} smoothness={2} receiveShadow>
            <meshStandardMaterial color="#ece8ed" roughness={1} />
          </RoundedBox>
        </group>
      ))}
      {[-WINDOW_X, WINDOW_X].map((x) => (
        <pointLight key={x} position={[x, 1.38, FRONT_Z + 0.58]} color="#ffb05e" intensity={5.3} distance={6.2} decay={2} />
      ))}
    </group>
  )
}
